// meomaybe-hook.dll — True Native In-Explorer Taskbar Hook (x64)
// Architecture modeled on Open-Shell-Menu (WM_PAINT / WM_PRINTCLIENT / SHFillRectClr / StretchDIBits / SWCA),
// ExplorerPatcher (GetClientRect hook on MSTaskListWClass + in-process MSAA), and RoundedTB (SetWindowRgn).
// ZERO separate WS_POPUP overlay window, ZERO UIA polling, clean self-unload on unhook or engine exit.

#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <commctrl.h>
#include <dwmapi.h>
#include <uxtheme.h>
#include <oleacc.h>
#include <objbase.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
#include <algorithm>
#include <map>
#include <set>
#include <vector>

#include "shared_protocol.h"

#pragma comment(lib, "user32.lib")
#pragma comment(lib, "gdi32.lib")
#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "dwmapi.lib")
#pragma comment(lib, "uxtheme.lib")
#pragma comment(lib, "oleacc.lib")
#pragma comment(lib, "oleaut32.lib")
#pragma comment(lib, "msimg32.lib")
#pragma comment(lib, "shlwapi.lib")

// ============================================================================
// Constants & Undocumented Win32 Composition Structs
// ============================================================================

static const UINT_PTR SUBCLASS_ID_MAIN = 0x4D454F34u;
static const UINT_PTR TIMER_ENGINE_WATCHDOG = 0x4D454F35u;
#define MEOMAYBE_TIMER_SPAN_CHECK 0x4D45u
static const int WCA_ACCENT_POLICY = 19;

struct ACCENT_POLICY
{
    int AccentState;
    int AccentFlags;
    DWORD GradientColor;
    int AnimationId;
};

struct WINDOWCOMPOSITIONATTRIBDATA
{
    int Attribute;
    PVOID Data;
    SIZE_T SizeOfData;
};

typedef BOOL (WINAPI *PFN_SetWindowCompositionAttribute)(HWND, WINDOWCOMPOSITIONATTRIBDATA*);
typedef void (WINAPI *PFN_SHFillRectClr)(HDC, const RECT*, COLORREF);

struct ImgDelayDescr
{
    DWORD grAttrs;
    DWORD rvaDLLName;
    DWORD rvaHmod;
    DWORD rvaIAT;
    DWORD rvaINT;
    DWORD rvaBoundIAT;
    DWORD rvaUnloadIAT;
    DWORD dwTimeStamp;
};

struct IatHookData
{
    BYTE jump[4];      // 0x90 0x90 0xFF 0x25
    INT32 jumpOffs;    // 0 => RIP-relative jump to newProc
    void* newProc;
    void* oldProc;
    IMAGE_THUNK_DATA* thunk;
    volatile LONG active; // 1 = IAT points to trampoline, 0 = restored (NEVER zero jump[0]!)
};

// ============================================================================
// Element Group Enumeration
// ============================================================================

enum ElementGroup
{
    EG_NONE = -1,
    EG_START = 0,
    EG_SEARCH = 1,
    EG_TASKVIEW = 2,
    EG_WEATHER = 3,
    EG_TRAY = 4,
    EG_CLOCK = 5,
    EG_ACTIONCENTER = 6,
    EG_SHOWDESKTOP = 7,
    EG_COUNT = 8
};

struct SavedChildInfo
{
    bool hasOriginalRect;
    RECT origLocalRect; // relative to Shell_TrayWnd
    bool hasInitialVis;
    bool initialVis;
    bool isCollapsedDummy;
    ElementGroup group;
};

struct PinnedPos
{
    int x;
    int y;
};

// ============================================================================
// Global State (Taskbar Thread Owned)
// ============================================================================

static HMODULE g_hSelfModule = nullptr;
static DWORD g_TaskbarThreadId = 0;
static volatile LONG g_ActiveHookCalls = 0;
static volatile LONG g_Initialized = 0;
static volatile LONG g_Unloading = 0;

// Extern C helpers from protocol_info.cpp (plain-C SEH)
extern "C" int MeomaybeSafeReadHeader(const MeomaybeSharedHeaderV5* src, MeomaybeSharedHeaderV5* dst);
extern "C" int MeomaybeSafeReadSlot(const uint8_t* basePtr, const MeomaybeSharedHeaderV5* hdr, int slotIndex, MeomaybeMonitorSlotV5* dst);
extern "C" int MeomaybeSafeCopySurfaceBytes(const uint8_t* src, void* dst, size_t bytes, size_t maxBytes);
extern "C" MeomaybeMonitorSlotV5* MeomaybeGetSlotPtr(uint8_t* basePtr, uint32_t headerSize, uint32_t slotSize, uint32_t totalSize, int slotIndex);
extern "C" void MeomaybeSafeWriteSlotActive(MeomaybeMonitorSlotV5* slot, int32_t active);
extern "C" void MeomaybeSafeWriteSlotTelemetry(
    MeomaybeMonitorSlotV5* slot,
    int32_t iconsCount, int32_t iconsLeft, int32_t iconsTop, int32_t iconsRight, int32_t iconsBottom,
    int32_t leftGroupStart, int32_t leftGroupEnd, int32_t rightGroupStart, int32_t rightGroupEnd,
    int32_t dockStart, int32_t dockEnd, int32_t islandCount, const int32_t* islands16);
extern "C" void MeomaybeSafeWriteSlotCursor(MeomaybeMonitorSlotV5* slot, int32_t inside, int32_t x, int32_t y);
extern "C" void MeomaybeSafeWriteSlotDraggedCluster(MeomaybeMonitorSlotV5* slot, int32_t clusterIdx, int32_t anchor, int32_t offsetDip, uint32_t dirtySeq);

static UINT g_MsgInit = 0;
static UINT g_MsgSync = 0;
static UINT g_MsgPaint = 0;
static UINT g_MsgUnhook = 0;
static UINT g_MsgLiveEdit = 0;
static UINT g_MsgNotifyEngine = 0;
static UINT g_MsgShellHook = 0;

static HANDLE g_hEngineProc = nullptr;
static HANDLE g_hStateMap = nullptr;
static HANDLE g_hSurfaceMap = nullptr;
static uint8_t* g_pStateRaw = nullptr;
static MeomaybeSharedHeaderV5* g_pHeader = nullptr;
static MeomaybeMonitorSlotV5* g_pSlot = nullptr;
static const uint8_t* g_pSurface = nullptr;
static uint32_t g_MappedSurfGen = 0;
static size_t g_MappedSurfBytes = 0;
static int g_SlotIndex = 0;

// Cached taskbar state snapshot (copied from shared memory v5)
static MeomaybeSharedHeaderV5 g_Header = {};
static MeomaybeMonitorSlotV5 g_Cfg = {};
static bool g_HasValidCfg = false;
static bool g_Enabled = false;
static bool g_TrackingMouse = false;
static uint32_t g_LiveEditDirtySeq = 0;
static int g_DragCluster = -1;
static int g_DragStartPos = 0;
static int g_DragOrigOffset = 0;

// Core taskbar handles
static HWND g_ShellTrayWnd = nullptr;
static HWND g_RebarHwnd = nullptr;
static HWND g_TaskSwHwnd = nullptr;
static HWND g_TaskListHwnd = nullptr;
static HWND g_TrayNotifyHwnd = nullptr;

static std::map<HWND, SavedChildInfo> g_SavedChildren;
static std::map<HWND, PinnedPos> g_PinnedPos;
static std::set<HWND> g_SubclassedMain;
static std::set<HWND> g_SubclassedDirect;
static std::set<HWND> g_SubclassedNotify;
static std::set<HWND> g_SubclassedRebar;
static std::set<HWND> g_SubclassedTaskSw;
static std::set<HWND> g_SubclassedTaskList;
static std::set<HWND> g_SubclassedButton;

// Paint state flags (re-entrancy safe on taskbar thread)
static int g_InTaskListPaint = 0;
static int g_InButtonPaint = 0;
static bool g_InGetClientRect = false;
static bool g_InInternalMove = false;
static bool g_InLayoutUpdate = false;
static bool g_InAccentWrite = false;

// Cached icon span (measured via in-process MSAA)
static int g_CachedIconsCount = 0;
static int g_CachedIconsSpan = 0;
// Screen position of the first button as Explorer really laid it out; INT_MIN when it could not be measured.
static int g_IconsFirstPos = INT_MIN;
// Explorer asks for the client rectangle far more often than it lays its buttons out, so a new offset is only a wish
// until the buttons are seen there.
static bool g_IconsMisplaced = false;
static int g_MisplacedTarget = INT_MIN;
static int g_MisplacedTries = 0;
// Room for the buttons between Start and the tray of a dock at its widest; 0 = no limit.
static int g_TaskListMaxWidth = 0;
static int g_LastTaskListOffset = 0;
static int g_LastRegionW = 0;
static int g_LastRegionH = 0;
static int g_LastRegionShape = -1;
static int g_LastRegionRadius = -1;
static int g_LastRegionIslandCount = -1;
static int g_LastRegionIslands[16] = {};
static bool g_HasCustomRegion = false;
static int g_CachedRightGroupW = 0;
static int g_LastNotifiedIslandCount = -1;
static int g_LastNotifiedIslands[16] = {};
static int g_LastNotifiedIconsCount = -1;
static ULONGLONG g_LastIslandsNotifyTick = 0;

// Cached in-process 32bpp premultiplied DIBSection mirroring shared surface
static HDC g_SurfaceDc = nullptr;
static HBITMAP g_SurfaceBmp = nullptr;
static HGDIOBJ g_OldSurfaceBmp = nullptr;
static void* g_SurfaceBits = nullptr;
static int g_SurfaceW = 0;
static int g_SurfaceH = 0;
static uint32_t g_LastSurfaceSeq = 0;

// Real API pointers & IAT hooks
static PFN_SetWindowCompositionAttribute g_RealSWCA = nullptr;
static PFN_SHFillRectClr g_RealSHFillRectClr = nullptr;

static IatHookData* g_IatPool = nullptr;
static int g_IatCount = 0;
static const int MAX_IAT_HOOKS = 16;

static IatHookData* g_HookSHFillRectClr = nullptr;
static IatHookData* g_HookSWCA = nullptr;
static IatHookData* g_HookGetClientRect = nullptr;
static IatHookData* g_HookStretchDIBits = nullptr;

// Forward declarations
static void DoUnhookAndRestore();
static void ApplySyncFromSharedState(bool allowLayoutUpdate);
static void ApplyAccentNow(HWND hwndTray);
static void ScanAndAttachAll(HWND hwndTray);
static bool IsGroupVisible(ElementGroup g);
static void ReleaseSurfaceDib();
static void TriggerTaskListRelayout();
static void EnforceVisibilityOnAllSaved();
static void EnsurePinnedAboveRebar();
static bool IsTaskbarHorizontal(HWND hTray);

static int ClampInt(int v, int lo, int hi)
{
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
}

static bool EnsureSurfaceMappingForSlot()
{
    if (!g_pHeader) return false;
    int maxW = ClampInt(g_Cfg.surfMaxW, 64, 8192);
    int maxH = ClampInt(g_Cfg.surfMaxH, 32, 4096);
    size_t needed = static_cast<size_t>(maxW) * static_cast<size_t>(maxH) * 4u;
    if (g_pSurface && g_MappedSurfGen == g_Cfg.surfGeneration && g_MappedSurfBytes == needed)
    {
        return true;
    }
    if (g_pSurface) { UnmapViewOfFile(g_pSurface); g_pSurface = nullptr; }
    if (g_hSurfaceMap) { CloseHandle(g_hSurfaceMap); g_hSurfaceMap = nullptr; }
    g_MappedSurfGen = 0;
    g_MappedSurfBytes = 0;

    wchar_t surfName[128] = {};
    swprintf_s(surfName, MEOMAYBE_SHM_SURFACE_FMT, g_SlotIndex);
    g_hSurfaceMap = OpenFileMappingW(FILE_MAP_READ, FALSE, surfName);
    if (!g_hSurfaceMap) return false;
    g_pSurface = static_cast<const uint8_t*>(MapViewOfFile(g_hSurfaceMap, FILE_MAP_READ, 0, 0, needed));
    if (!g_pSurface)
    {
        CloseHandle(g_hSurfaceMap);
        g_hSurfaceMap = nullptr;
        return false;
    }
    g_MappedSurfGen = g_Cfg.surfGeneration;
    g_MappedSurfBytes = needed;
    return true;
}

static bool SafeCopySharedState(MeomaybeMonitorSlotV5* dst)
{
    if (!g_pHeader || !g_pStateRaw || !dst) return false;
    MeomaybeSharedHeaderV5 hdr = {};
    if (!MeomaybeSafeReadHeader(g_pHeader, &hdr))
    {
        return false;
    }
    g_Header = hdr;

    int foundIdx = -1;
    uint64_t myHwnd = static_cast<uint64_t>(reinterpret_cast<uintptr_t>(g_ShellTrayWnd));
    int count = ClampInt(hdr.monitorCount, 1, MEOMAYBE_MAX_MONITORS);
    for (int i = 0; i < count; ++i)
    {
        MeomaybeMonitorSlotV5 tmp = {};
        if (MeomaybeSafeReadSlot(g_pStateRaw, &hdr, i, &tmp))
        {
            if (tmp.trayHwnd == myHwnd)
            {
                foundIdx = i;
                break;
            }
        }
    }
    if (foundIdx < 0) foundIdx = 0;
    g_SlotIndex = foundIdx;
    g_pSlot = MeomaybeGetSlotPtr(g_pStateRaw, hdr.headerSize, hdr.slotSize, hdr.totalSize, g_SlotIndex);
    if (!MeomaybeSafeReadSlot(g_pStateRaw, &hdr, g_SlotIndex, dst))
    {
        return false;
    }
    EnsureSurfaceMappingForSlot();
    return true;
}

static bool SafeCopySurfaceBytes(void* dst, size_t bytes)
{
    if (!g_pSurface || !dst || bytes == 0 || bytes > g_MappedSurfBytes) return false;
    return MeomaybeSafeCopySurfaceBytes(g_pSurface, dst, bytes, g_MappedSurfBytes) != 0;
}

static bool SafeReadSurfaceMeta(int32_t* outW, int32_t* outH, uint32_t* outSeq)
{
    if (!g_pStateRaw || !g_pHeader || !outW || !outH || !outSeq) return false;
    MeomaybeSharedHeaderV5 hdr = {};
    MeomaybeMonitorSlotV5 slot = {};
    if (!MeomaybeSafeReadHeader(g_pHeader, &hdr)) return false;
    if (!MeomaybeSafeReadSlot(g_pStateRaw, &hdr, g_SlotIndex, &slot)) return false;
    *outW = slot.surfW;
    *outH = slot.surfH;
    *outSeq = slot.surfSeq;
    return true;
}

static bool IsSupportedWin10Build()
{
    typedef LONG (WINAPI *PFN_RtlGetVersion)(PRTL_OSVERSIONINFOW);
    HMODULE hNt = GetModuleHandleW(L"ntdll.dll");
    if (!hNt) return false;
    PFN_RtlGetVersion fn = reinterpret_cast<PFN_RtlGetVersion>(GetProcAddress(hNt, "RtlGetVersion"));
    if (!fn) return false;
    RTL_OSVERSIONINFOW vi = {};
    vi.dwOSVersionInfoSize = sizeof(vi);
    if (fn(&vi) != 0) return false;
    return (vi.dwMajorVersion == 10 && vi.dwBuildNumber >= 19041 && vi.dwBuildNumber < 22000);
}

static void EnsureWindowMessagesRegistered()
{
    if (g_MsgInit == 0)
    {
        g_MsgInit = RegisterWindowMessageW(MEOMAYBE_MSG_INIT_NAME);
        g_MsgSync = RegisterWindowMessageW(MEOMAYBE_MSG_SYNC_NAME);
        g_MsgPaint = RegisterWindowMessageW(MEOMAYBE_MSG_PAINT_NAME);
        g_MsgUnhook = RegisterWindowMessageW(MEOMAYBE_MSG_UNHOOK_NAME);
        g_MsgLiveEdit = RegisterWindowMessageW(MEOMAYBE_MSG_LIVEEDIT_NAME);
        g_MsgNotifyEngine = RegisterWindowMessageW(MEOMAYBE_MSG_NOTIFY_ENGINE_NAME);
        g_MsgShellHook = RegisterWindowMessageW(L"SHELLHOOK");
    }
}

static void SafeWriteHookActive(int32_t active)
{
    MeomaybeSafeWriteSlotActive(g_pSlot, active);
}

static void SafeWriteTelemetry(
    int32_t iconsCount,
    int32_t iconsLeft,
    int32_t iconsRight,
    int32_t leftGroupLeft,
    int32_t leftGroupRight,
    int32_t rightGroupLeft,
    int32_t rightGroupRight,
    int32_t dockLeft,
    int32_t dockRight,
    int32_t islandCount,
    const int32_t* islands16)
{
    MeomaybeSafeWriteSlotTelemetry(
        g_pSlot,
        iconsCount,
        iconsLeft, 0, iconsRight, 0,
        leftGroupLeft, leftGroupRight,
        rightGroupLeft, rightGroupRight,
        dockLeft, dockRight,
        islandCount, islands16);
}

static bool g_InRelayout = false;

static void ArmSpanCheckTimer()
{
    if (g_Unloading || !g_Enabled || !g_HasValidCfg || g_InRelayout || g_InInternalMove) return;
    if (g_ShellTrayWnd && IsWindow(g_ShellTrayWnd))
    {
        SetTimer(g_ShellTrayWnd, MEOMAYBE_TIMER_SPAN_CHECK, 120, nullptr);
    }
}

static void TriggerTaskListRelayout()
{
    if (g_InRelayout || !g_ShellTrayWnd || !IsWindow(g_ShellTrayWnd)) return;
    g_InRelayout = true;
    SendMessageW(g_ShellTrayWnd, WM_SETTINGCHANGE, 0, reinterpret_cast<LPARAM>(L"TraySettings"));
    // Measured on 22H2: of size changes, setting changes and this, only this makes the list lay its buttons out again.
    bool ask = g_IconsMisplaced || !g_Enabled;
    if (g_TaskListHwnd && IsWindow(g_TaskListHwnd) && ask)
    {
        g_IconsMisplaced = false;
        SendMessageW(g_TaskListHwnd, WM_THEMECHANGED, 0, 0);
    }
    if (g_Enabled && g_HasValidCfg)
    {
        ApplyAccentNow(g_ShellTrayWnd);
        EnforceVisibilityOnAllSaved();
        EnsurePinnedAboveRebar();
    }
    if (g_TaskListHwnd && IsWindow(g_TaskListHwnd))
    {
        InvalidateRect(g_TaskListHwnd, nullptr, TRUE);
    }
    g_InRelayout = false;
    if (ask) ArmSpanCheckTimer();
}

// ============================================================================
// Small Utility Helpers
// ============================================================================

static bool IsClassName(HWND h, const wchar_t* expected)
{
    if (!h) return false;
    wchar_t buf[128];
    buf[0] = 0;
    if (GetClassNameW(h, buf, 127) <= 0) return false;
    return _wcsicmp(buf, expected) == 0;
}

static bool TitleContainsLower(HWND h, const wchar_t* needleLower)
{
    if (!h) return false;
    wchar_t buf[128];
    buf[0] = 0;
    if (GetWindowTextW(h, buf, 127) <= 0) return false;
    _wcslwr_s(buf, 128);
    return wcsstr(buf, needleLower) != nullptr;
}

static bool IsTaskbarHorizontal(HWND hTray)
{
    if (!hTray) return true;
    RECT rc = {};
    ::GetWindowRect(hTray, &rc);
    return (rc.right - rc.left) >= (rc.bottom - rc.top);
}

static bool IsBottomEdge(HWND hTray)
{
    RECT rc = {};
    ::GetWindowRect(hTray, &rc);
    HMONITOR hMon = MonitorFromWindow(hTray, MONITOR_DEFAULTTONEAREST);
    MONITORINFO mi = {};
    mi.cbSize = sizeof(mi);
    if (!GetMonitorInfoW(hMon, &mi)) return true;
    int midMon = (mi.rcMonitor.top + mi.rcMonitor.bottom) / 2;
    int midTb = (rc.top + rc.bottom) / 2;
    return midTb >= midMon;
}

static bool IsRightEdge(HWND hTray)
{
    RECT rc = {};
    ::GetWindowRect(hTray, &rc);
    HMONITOR hMon = MonitorFromWindow(hTray, MONITOR_DEFAULTTONEAREST);
    MONITORINFO mi = {};
    mi.cbSize = sizeof(mi);
    if (!GetMonitorInfoW(hMon, &mi)) return true;
    int midMon = (mi.rcMonitor.left + mi.rcMonitor.right) / 2;
    int midTb = (rc.left + rc.right) / 2;
    return midTb >= midMon;
}

static bool IsGroupVisible(ElementGroup g)
{
    if (g == EG_NONE) return true;
    return (g_Cfg.elementsMask & (1u << (int)g)) != 0;
}

static bool IsCollapsedDummyClass(HWND h)
{
    return IsClassName(h, L"TrayDummySearchControl") ||
           IsClassName(h, L"DynamicContent1") ||
           IsClassName(h, L"TrayInputIndicatorWClass");
}

static ElementGroup ClassifyChild(HWND h, HWND rootTray)
{
    if (!h || !rootTray) return EG_NONE;
    wchar_t cls[128] = {};
    if (GetClassNameW(h, cls, 127) <= 0) return EG_NONE;

    HWND parent = GetParent(h);
    wchar_t parentCls[128] = {};
    if (parent) GetClassNameW(parent, parentCls, 127);

    if (_wcsicmp(cls, L"Start") == 0 && parent == rootTray) return EG_START;
    if (_wcsicmp(cls, L"TrayButton") == 0 && parent == rootTray)
    {
        if (TitleContainsLower(h, L"task view")) return EG_TASKVIEW;
        if (TitleContainsLower(h, L"search")) return EG_SEARCH;
        // Fallback: if x is near 48 it's search, else taskView
        RECT rc = {}, rootRc = {};
        ::GetWindowRect(h, &rc);
        ::GetWindowRect(rootTray, &rootRc);
        return (rc.left - rootRc.left <= 64) ? EG_SEARCH : EG_TASKVIEW;
    }
    if (_wcsicmp(cls, L"TrayDummySearchControl") == 0 && parent == rootTray) return EG_SEARCH;
    if (_wcsicmp(cls, L"DynamicContent1") == 0) return EG_SEARCH;
    if (_wcsicmp(cls, L"DynamicContent2") == 0) return EG_WEATHER;
    if (_wcsicmp(cls, L"TrayClockWClass") == 0) return EG_CLOCK;
    if (_wcsicmp(cls, L"TrayShowDesktopButtonWClass") == 0) return EG_SHOWDESKTOP;

    if (_wcsicmp(parentCls, L"TrayNotifyWnd") == 0)
    {
        if (_wcsicmp(cls, L"TrayButton") == 0) return EG_ACTIONCENTER;
        if (_wcsicmp(cls, L"SysPager") == 0 ||
            _wcsicmp(cls, L"ToolbarWindow32") == 0 ||
            _wcsicmp(cls, L"PenWorkspaceButton") == 0 ||
            _wcsicmp(cls, L"TrayInputIndicatorWClass") == 0)
        {
            return EG_TRAY;
        }
        if (_wcsicmp(cls, L"Button") == 0)
        {
            wchar_t title[32] = {};
            GetWindowTextW(h, title, 31);
            if (title[0] == 0) return EG_TRAY;
        }
    }
    return EG_NONE;
}

static void RecordChildIfNew(HWND h, HWND rootTray)
{
    if (!h || !rootTray || !IsWindow(h)) return;
    if (g_SavedChildren.find(h) != g_SavedChildren.end()) return;

    SavedChildInfo info = {};
    RECT rc = {}, rootRc = {};
    if (::GetWindowRect(h, &rc) && ::GetWindowRect(rootTray, &rootRc))
    {
        info.hasOriginalRect = true;
        info.origLocalRect.left = rc.left - rootRc.left;
        info.origLocalRect.top = rc.top - rootRc.top;
        info.origLocalRect.right = rc.right - rootRc.left;
        info.origLocalRect.bottom = rc.bottom - rootRc.top;
    }
    info.hasInitialVis = true;
    info.initialVis = IsWindowVisible(h) != FALSE;
    info.isCollapsedDummy = IsCollapsedDummyClass(h);
    info.group = ClassifyChild(h, rootTray);
    g_SavedChildren[h] = info;
}

// ============================================================================
// Safe IAT Hooking (Regular + Delay-Load Imports, Open-Shell pattern)
// ============================================================================

static void* PtrFromRva(IMAGE_DOS_HEADER* dos, size_t rva)
{
    return reinterpret_cast<BYTE*>(dos) + rva;
}

static bool InitIatPool()
{
    if (g_IatPool) return true;
    g_IatPool = static_cast<IatHookData*>(VirtualAlloc(nullptr, 4096, MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE));
    g_IatCount = 0;
    return g_IatPool != nullptr;
}

static IatHookData* InstallThunkHook(IMAGE_DOS_HEADER* dos, DWORD iatRva, DWORD intRva, const char* targetProc, void* newProc)
{
    IMAGE_THUNK_DATA* thunk = static_cast<IMAGE_THUNK_DATA*>(PtrFromRva(dos, iatRva));
    IMAGE_THUNK_DATA* origThunk = static_cast<IMAGE_THUNK_DATA*>(PtrFromRva(dos, intRva));

    for (; origThunk->u1.Function; ++origThunk, ++thunk)
    {
        bool match = false;
        if (origThunk->u1.Ordinal & IMAGE_ORDINAL_FLAG)
        {
            if (IS_INTRESOURCE(targetProc) && IMAGE_ORDINAL(origThunk->u1.Ordinal) == reinterpret_cast<uintptr_t>(targetProc))
            {
                match = true;
            }
        }
        else if (!IS_INTRESOURCE(targetProc))
        {
            IMAGE_IMPORT_BY_NAME* ibn = static_cast<IMAGE_IMPORT_BY_NAME*>(PtrFromRva(dos, origThunk->u1.AddressOfData));
            if (strcmp(targetProc, reinterpret_cast<const char*>(ibn->Name)) == 0)
            {
                match = true;
            }
        }
        if (!match) continue;

        if (g_IatCount >= MAX_IAT_HOOKS) return nullptr;
        IatHookData* hook = &g_IatPool[g_IatCount++];
        hook->jump[0] = 0x90;
        hook->jump[1] = 0x90;
        hook->jump[2] = 0xFF;
        hook->jump[3] = 0x25;
        hook->jumpOffs = 0;
        hook->newProc = newProc;
        hook->oldProc = reinterpret_cast<void*>(thunk->u1.Function);
        hook->thunk = thunk;
        InterlockedExchange(&hook->active, 1);

        DWORD oldProt = 0;
        if (!VirtualProtect(&thunk->u1.Function, sizeof(void*), PAGE_READWRITE, &oldProt))
        {
            return nullptr;
        }
        InterlockedExchangePointer(reinterpret_cast<PVOID*>(&thunk->u1.Function), hook);
        VirtualProtect(&thunk->u1.Function, sizeof(void*), oldProt, &oldProt);
        FlushInstructionCache(GetCurrentProcess(), hook, sizeof(IatHookData));
        return hook;
    }
    return nullptr;
}

static IatHookData* SetIatHook(HMODULE hMod, const char* targetDll, const char* targetProc, void* newProc)
{
    if (!hMod || !InitIatPool()) return nullptr;
    IMAGE_DOS_HEADER* dos = reinterpret_cast<IMAGE_DOS_HEADER*>(hMod);
    if (dos->e_magic != IMAGE_DOS_SIGNATURE) return nullptr;
    IMAGE_NT_HEADERS* nt = static_cast<IMAGE_NT_HEADERS*>(PtrFromRva(dos, static_cast<size_t>(dos->e_lfanew)));
    if (nt->Signature != IMAGE_NT_SIGNATURE) return nullptr;

    // 1. Regular imports
    IMAGE_DATA_DIRECTORY impDir = nt->OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_IMPORT];
    if (impDir.VirtualAddress && impDir.Size)
    {
        IMAGE_IMPORT_DESCRIPTOR* desc = static_cast<IMAGE_IMPORT_DESCRIPTOR*>(PtrFromRva(dos, impDir.VirtualAddress));
        for (; desc->Name; ++desc)
        {
            const char* name = static_cast<const char*>(PtrFromRva(dos, desc->Name));
            if (_stricmp(name, targetDll) != 0) continue;
            if (!desc->FirstThunk || !desc->OriginalFirstThunk) break;
            IatHookData* h = InstallThunkHook(dos, desc->FirstThunk, desc->OriginalFirstThunk, targetProc, newProc);
            if (h) return h;
        }
    }

    // 2. Delay-load imports
    IMAGE_DATA_DIRECTORY delayDir = nt->OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_DELAY_IMPORT];
    if (delayDir.VirtualAddress && delayDir.Size)
    {
        ImgDelayDescr* dd = static_cast<ImgDelayDescr*>(PtrFromRva(dos, delayDir.VirtualAddress));
        for (; dd->rvaDLLName; ++dd)
        {
            const char* name = static_cast<const char*>(PtrFromRva(dos, dd->rvaDLLName));
            if (_stricmp(name, targetDll) != 0) continue;
            if (!dd->rvaIAT || !dd->rvaINT) break;
            IatHookData* h = InstallThunkHook(dos, dd->rvaIAT, dd->rvaINT, targetProc, newProc);
            if (h) return h;
        }
    }
    return nullptr;
}

static bool ClearIatHook(IatHookData* hook)
{
    if (!hook || !hook->thunk || InterlockedCompareExchange(&hook->active, 1, 1) == 0) return true;
    if (hook->thunk->u1.Function == reinterpret_cast<ULONG_PTR>(hook))
    {
        DWORD oldProt = 0;
        if (VirtualProtect(&hook->thunk->u1.Function, sizeof(void*), PAGE_READWRITE, &oldProt))
        {
            PVOID prev = InterlockedCompareExchangePointer(
                reinterpret_cast<PVOID*>(&hook->thunk->u1.Function),
                hook->oldProc,
                hook);
            VirtualProtect(&hook->thunk->u1.Function, sizeof(void*), oldProt, &oldProt);
            if (prev == hook)
            {
                // NEVER overwrite hook->jump[0] = 0 on live RWX trampoline memory (in-flight callers could crash!)
                InterlockedExchange(&hook->active, 0);
                return true;
            }
        }
    }
    // Someone else chained on top of our thunk — keep trampoline alive forwarding to oldProc
    hook->newProc = hook->oldProc;
    return false;
}

// ============================================================================
// In-Process Surface DIB Sync & Direct Painting Inside Shell_TrayWnd
// ============================================================================

static void ReleaseSurfaceDib()
{
    if (g_SurfaceDc)
    {
        if (g_OldSurfaceBmp)
        {
            SelectObject(g_SurfaceDc, g_OldSurfaceBmp);
            g_OldSurfaceBmp = nullptr;
        }
        if (g_SurfaceBmp)
        {
            DeleteObject(g_SurfaceBmp);
            g_SurfaceBmp = nullptr;
        }
        DeleteDC(g_SurfaceDc);
        g_SurfaceDc = nullptr;
    }
    g_SurfaceBits = nullptr;
    g_SurfaceW = 0;
    g_SurfaceH = 0;
    g_LastSurfaceSeq = 0;
}

static bool SyncSurfaceDibFromShared()
{
    if (!g_pHeader || !g_pSurface) return false;
    int32_t w = 0;
    int32_t h = 0;
    uint32_t seq = 0;
    if (!SafeReadSurfaceMeta(&w, &h, &seq))
    {
        return false;
    }
    int maxW = ClampInt(g_Cfg.surfMaxW, 64, 8192);
    int maxH = ClampInt(g_Cfg.surfMaxH, 32, 4096);
    if (w <= 0 || h <= 0 || w > maxW || h > maxH)
    {
        return false;
    }
    if (g_SurfaceBmp && g_SurfaceW == w && g_SurfaceH == h && g_LastSurfaceSeq == seq)
    {
        return true;
    }

    if (!g_SurfaceBmp || g_SurfaceW != w || g_SurfaceH != h)
    {
        ReleaseSurfaceDib();
        HDC screenDc = GetDC(nullptr);
        if (!screenDc) return false;
        g_SurfaceDc = CreateCompatibleDC(screenDc);
        if (g_SurfaceDc)
        {
            BITMAPINFO bmi = {};
            bmi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
            bmi.bmiHeader.biWidth = w;
            bmi.bmiHeader.biHeight = -h; // top-down 32bpp premultiplied BGRA
            bmi.bmiHeader.biPlanes = 1;
            bmi.bmiHeader.biBitCount = 32;
            bmi.bmiHeader.biCompression = BI_RGB;
            g_SurfaceBmp = CreateDIBSection(g_SurfaceDc, &bmi, DIB_RGB_COLORS, &g_SurfaceBits, nullptr, 0);
            if (g_SurfaceBmp && g_SurfaceBits)
            {
                g_OldSurfaceBmp = SelectObject(g_SurfaceDc, g_SurfaceBmp);
                g_SurfaceW = w;
                g_SurfaceH = h;
            }
            else
            {
                ReleaseSurfaceDib();
            }
        }
        ReleaseDC(nullptr, screenDc);
    }

    if (!g_SurfaceBmp || !g_SurfaceBits) return false;

    size_t bytes = static_cast<size_t>(w) * static_cast<size_t>(h) * 4u;
    if (bytes > g_MappedSurfBytes) return false;

    if (!SafeCopySurfaceBytes(g_SurfaceBits, bytes))
    {
        return false;
    }
    GdiFlush();
    g_LastSurfaceSeq = seq;
    return true;
}

static void PaintLiveEditGuides(HDC hdc, HWND hTray)
{
    if (!g_Header.liveEditActive || !hTray || !IsWindow(hTray)) return;
    RECT rc = {};
    if (!::GetClientRect(hTray, &rc)) return;
    HPEN pen = CreatePen(PS_DASH, 1, RGB(56, 189, 248));
    HGDIOBJ oldPen = SelectObject(hdc, pen);
    HGDIOBJ oldBrush = SelectObject(hdc, GetStockObject(NULL_BRUSH));
    int cnt = ClampInt(g_Cfg.outIslandCount, 0, 4);
    for (int i = 0; i < cnt; ++i)
    {
        int x1 = g_Cfg.outIslands[i * 4 + 0];
        int y1 = g_Cfg.outIslands[i * 4 + 1];
        int x2 = g_Cfg.outIslands[i * 4 + 2];
        int y2 = g_Cfg.outIslands[i * 4 + 3];
        if (x2 > x1 && y2 > y1)
        {
            Rectangle(hdc, x1 + 1, y1 + 1, x2 - 1, y2 - 1);
        }
    }
    if (cnt == 0)
    {
        Rectangle(hdc, rc.left + 2, rc.top + 2, rc.right - 2, rc.bottom - 2);
    }
    SelectObject(hdc, oldBrush);
    SelectObject(hdc, oldPen);
    DeleteObject(pen);
}

static void PaintSurfaceRect(HDC hdc, const RECT& rcPaint)
{
    FillRect(hdc, &rcPaint, static_cast<HBRUSH>(GetStockObject(BLACK_BRUSH)));

    if (!g_Enabled || !g_HasValidCfg || g_Cfg.isFullscreen)
    {
        return;
    }
    if (g_Cfg.paintMode != MEOMAYBE_PAINT_NONE && SyncSurfaceDibFromShared() && g_SurfaceDc)
    {
        int x1 = ClampInt(rcPaint.left, 0, g_SurfaceW);
        int y1 = ClampInt(rcPaint.top, 0, g_SurfaceH);
        int x2 = ClampInt(rcPaint.right, 0, g_SurfaceW);
        int y2 = ClampInt(rcPaint.bottom, 0, g_SurfaceH);
        int w = x2 - x1;
        int h = y2 - y1;
        if (w > 0 && h > 0)
        {
            BLENDFUNCTION bf = { AC_SRC_OVER, 0, 255, AC_SRC_ALPHA };
            GdiAlphaBlend(hdc, x1, y1, w, h, g_SurfaceDc, x1, y1, w, h, bf);
        }
    }
    if (g_Header.liveEditActive)
    {
        PaintLiveEditGuides(hdc, g_ShellTrayWnd);
    }
}

// ============================================================================
// Fast In-Process MSAA Icon Measurement (ExplorerPatcher pattern, <0.1ms!)
// ============================================================================

static bool MeasureToolbarAccessible(IAccessible* pToolbar, bool horiz, int& outSpan, int& outCount)
{
    outSpan = 0;
    outCount = 0;
    if (!pToolbar) return false;

    long btnTotal = 0;
    if (FAILED(pToolbar->get_accChildCount(&btnTotal)) || btnTotal < 1) return false;

    long minPos = LONG_MAX;
    long maxPos = LONG_MIN;
    int visBtns = 0;
    for (long b = 1; b <= btnTotal; ++b)
    {
        VARIANT vtBtn, vtBtnRole;
        VariantInit(&vtBtn);
        VariantInit(&vtBtnRole);
        vtBtn.vt = VT_I4;
        vtBtn.lVal = b;
        if (SUCCEEDED(pToolbar->get_accRole(vtBtn, &vtBtnRole)) && vtBtnRole.vt == VT_I4)
        {
            if (vtBtnRole.lVal == ROLE_SYSTEM_WHITESPACE || vtBtnRole.lVal == ROLE_SYSTEM_SEPARATOR)
            {
                VariantClear(&vtBtnRole);
                continue;
            }
        }
        VariantClear(&vtBtnRole);

        long x = 0, y = 0, w = 0, h = 0;
        if (SUCCEEDED(pToolbar->accLocation(&x, &y, &w, &h, vtBtn)))
        {
            long size = horiz ? w : h;
            long pos = horiz ? x : y;
            // Filter out zero-size placeholder / hidden overflow items
            if (size >= 16 && pos >= -4 && pos < 16000)
            {
                visBtns++;
                if (pos < minPos) minPos = pos;
                if (pos + size > maxPos) maxPos = pos + size;
            }
        }
    }
    if (visBtns > 0 && maxPos > minPos)
    {
        g_IconsFirstPos = static_cast<int>(minPos);
        outSpan = static_cast<int>(maxPos - minPos);
        outCount = visBtns;
        return true;
    }
    return false;
}

static bool MeasureTaskListIconsMsaa(HWND hList, HWND hTray, bool horiz, int& outSpan, int& outCount)
{
    outSpan = 0;
    outCount = 0;
    if (!hList || !IsWindow(hList)) return false;

    // Pause measurement while user is dragging an icon to reorder it
    if ((GetKeyState(VK_LBUTTON) < 0) && (GetForegroundWindow() == hTray))
    {
        return false;
    }

    IAccessible* pAcc = nullptr;
    HRESULT hr = AccessibleObjectFromWindow(hList, static_cast<DWORD>(OBJID_CLIENT), IID_IAccessible, reinterpret_cast<void**>(&pAcc));
    if (FAILED(hr) || !pAcc) return false;

    // On Windows 10 22H2, MSTaskListWClass OBJID_CLIENT is ROLE_SYSTEM_TOOLBAR directly with VT_I4 children
    VARIANT vtSelf, vtRootRole;
    VariantInit(&vtSelf);
    VariantInit(&vtRootRole);
    vtSelf.vt = VT_I4;
    vtSelf.lVal = CHILDID_SELF;
    bool rootIsToolbar = SUCCEEDED(pAcc->get_accRole(vtSelf, &vtRootRole)) &&
                         vtRootRole.vt == VT_I4 &&
                         vtRootRole.lVal == ROLE_SYSTEM_TOOLBAR;
    VariantClear(&vtRootRole);

    if (rootIsToolbar)
    {
        bool ok = MeasureToolbarAccessible(pAcc, horiz, outSpan, outCount);
        pAcc->Release();
        return ok;
    }

    long childCount = 0;
    pAcc->get_accChildCount(&childCount);
    if (childCount <= 0 || childCount > 16)
    {
        pAcc->Release();
        return false;
    }

    VARIANT vtChildren[16];
    for (int i = 0; i < 16; ++i) VariantInit(&vtChildren[i]);
    long obtained = 0;
    hr = AccessibleChildren(pAcc, 0, childCount, vtChildren, &obtained);
    if (SUCCEEDED(hr))
    {
        for (long i = 0; i < obtained; ++i)
        {
            if (vtChildren[i].vt != VT_DISPATCH || !vtChildren[i].pdispVal) continue;
            IAccessible* pChild = nullptr;
            if (SUCCEEDED(vtChildren[i].pdispVal->QueryInterface(IID_IAccessible, reinterpret_cast<void**>(&pChild))) && pChild)
            {
                VARIANT vtRole;
                VariantInit(&vtRole);
                if (SUCCEEDED(pChild->get_accRole(vtSelf, &vtRole)) && vtRole.vt == VT_I4 && vtRole.lVal == ROLE_SYSTEM_TOOLBAR)
                {
                    MeasureToolbarAccessible(pChild, horiz, outSpan, outCount);
                    VariantClear(&vtRole);
                    pChild->Release();
                    break;
                }
                VariantClear(&vtRole);
                pChild->Release();
            }
        }
    }

    for (long i = 0; i < obtained; ++i) VariantClear(&vtChildren[i]);
    pAcc->Release();
    return outCount > 0 && outSpan > 0;
}

// ============================================================================
// Region Computation (All 7 Shapes, 38px Unclipped Floating Pill on 40px Bar)
// ============================================================================

static HRGN CreateRegionForShape(int x1, int y1, int x2, int y2, int barShape, bool horiz, bool isBottom, bool isRight, int cornerRadius)
{
    int w = x2 - x1;
    int h = y2 - y1;
    if (w <= 0 || h <= 0) return nullptr;

    if (barShape == MEOMAYBE_SHAPE_BEVEL)
    {
        int maxChamfer = static_cast<int>((std::min)(w, h) * 0.45f);
        int c = ClampInt(cornerRadius, 6, (std::max)(6, maxChamfer));
        POINT pts[8] = {
            { x1 + c, y1 }, { x2 - c, y1 },
            { x2, y1 + c }, { x2, y2 - c },
            { x2 - c, y2 }, { x1 + c, y2 },
            { x1, y2 - c }, { x1, y1 + c }
        };
        return CreatePolygonRgn(pts, 8, ALTERNATE);
    }

    int maxR = (std::min)(w, h) / 2;
    int r = ClampInt(cornerRadius, 0, maxR);
    if (r <= 0)
    {
        return CreateRectRgn(x1, y1, x2 + 1, y2 + 1);
    }

    int d = r * 2;
    HRGN roundRgn = CreateRoundRectRgn(x1, y1, x2 + 1, y2 + 1, d, d);
    if (barShape != MEOMAYBE_SHAPE_ATTACHED_TOP || !roundRgn)
    {
        return roundRgn;
    }

    HRGN edgeFill = nullptr;
    if (horiz)
    {
        edgeFill = isBottom
            ? CreateRectRgn(x1, y1 + h / 2, x2 + 1, y2 + 1)
            : CreateRectRgn(x1, y1, x2 + 1, y1 + h / 2 + 1);
    }
    else
    {
        edgeFill = isRight
            ? CreateRectRgn(x1 + w / 2, y1, x2 + 1, y2 + 1)
            : CreateRectRgn(x1, y1, x1 + w / 2 + 1, y2 + 1);
    }

    HRGN merged = CreateRectRgn(0, 0, 0, 0);
    CombineRgn(merged, roundRgn, edgeFill, RGN_OR);
    DeleteObject(roundRgn);
    DeleteObject(edgeFill);
    return merged;
}

static RECT MakeAxisRect(bool horiz, int pStart, int pLen, int cStart, int cLen)
{
    RECT rc;
    int plen = (std::max)(4, pLen);
    int clen = (std::max)(4, cLen);
    if (horiz)
    {
        rc.left = pStart;
        rc.top = cStart;
        rc.right = pStart + plen;
        rc.bottom = cStart + clen;
    }
    else
    {
        rc.left = cStart;
        rc.top = pStart;
        rc.right = cStart + clen;
        rc.bottom = pStart + plen;
    }
    return rc;
}

// One piece that stands free of the bar's ends: the floating shapes, and those resting on the edge when they hug.
static bool IsDockShape()
{
    int s = g_Cfg.barShape;
    return s == MEOMAYBE_SHAPE_FLOATING || s == MEOMAYBE_SHAPE_BEVEL ||
           (g_Cfg.autoShrink != 0 && (s == MEOMAYBE_SHAPE_ROUNDED || s == MEOMAYBE_SHAPE_ATTACHED_TOP));
}

static void ComputeIslands(
    HWND hTray,
    int winW,
    int winH,
    bool horiz,
    bool hasLeft, int leftStart, int leftEnd,
    bool hasIcons, int iconsStart, int iconsEnd,
    bool hasRight, int rightStart, int rightEnd,
    std::vector<RECT>& outIslands)
{
    outIslands.clear();
    if (winW <= 0 || winH <= 0) return;

    int barShape = g_Cfg.barShape;
    int margin = ClampInt(g_Cfg.floatingMargin, 0, 28);
    int islandGap = ClampInt(g_Cfg.islandGap, 8, 28);
    int totalLen = horiz ? winW : winH;
    int bandStart = 0;
    int bandThick = horiz ? winH : winW;
    bool isBottom = IsBottomEdge(hTray);
    bool isRight = IsRightEdge(hTray);

    if (barShape == MEOMAYBE_SHAPE_FLOATING ||
        barShape == MEOMAYBE_SHAPE_ISLANDS ||
        barShape == MEOMAYBE_SHAPE_TRIPLE_PILL ||
        barShape == MEOMAYBE_SHAPE_BEVEL)
    {
        int lift = 0;
        int innerTrim = 0;
        if (bandThick <= 44)
        {
            innerTrim = 0;
            lift = (std::min)(margin, 2);
        }
        else if (bandThick < 52)
        {
            innerTrim = 1;
            lift = (std::min)(margin, 4);
        }
        else
        {
            lift = (std::min)(margin, (std::max)(0, (std::min)(6, (bandThick - 28) / 2)));
            innerTrim = (std::min)(2, (std::max)(0, (bandThick - 30) / 4));
        }

        if ((horiz && isBottom) || (!horiz && isRight))
        {
            bandStart += innerTrim;
        }
        else
        {
            bandStart += lift;
        }
        bandThick = (std::max)(26, bandThick - lift - innerTrim);
    }

    if (!IsDockShape() &&
        (barShape == MEOMAYBE_SHAPE_FULL ||
         barShape == MEOMAYBE_SHAPE_ATTACHED_TOP ||
         barShape == MEOMAYBE_SHAPE_ROUNDED))
    {
        outIslands.push_back(MakeAxisRect(horiz, 0, totalLen, bandStart, bandThick));
        return;
    }

    if (IsDockShape())
    {
        int dockA = 0;
        int dockB = totalLen;
        if (g_Cfg.autoShrink != 0 && g_Cfg.dockCurrentEnd > g_Cfg.dockCurrentStart)
        {
            dockA = ClampInt(g_Cfg.dockCurrentStart, 0, totalLen - 60);
            dockB = ClampInt(g_Cfg.dockCurrentEnd, dockA + 60, totalLen);
        }
        else if (g_Cfg.autoShrink != 0)
        {
            int minA = INT_MAX;
            int maxB = INT_MIN;
            if (hasLeft)
            {
                if (leftStart < minA) minA = leftStart;
                if (leftEnd > maxB) maxB = leftEnd;
            }
            if (hasIcons)
            {
                if (iconsStart < minA) minA = iconsStart;
                if (iconsEnd > maxB) maxB = iconsEnd;
            }
            if (hasRight)
            {
                if (rightStart < minA) minA = rightStart;
                if (rightEnd > maxB) maxB = rightEnd;
            }
            const int autoPad = 12;
            if (minA < maxB)
            {
                dockA = (std::max)(0, minA - autoPad);
                dockB = (std::min)(totalLen, maxB + autoPad);
            }
            else
            {
                int fallbackLen = (std::min)(totalLen, 140);
                dockA = (totalLen - fallbackLen) / 2;
                dockB = dockA + fallbackLen;
            }
        }
        else
        {
            double frac = ClampInt(g_Cfg.dockWidthPercent, 35, 100) / 100.0;
            int dockLen = (std::max)(140, static_cast<int>(totalLen * frac + 0.5));
            int maxLen = (std::max)(140, totalLen - margin * 2);
            if (dockLen > maxLen) dockLen = maxLen;
            dockA = (totalLen - dockLen) / 2;
            dockB = dockA + dockLen;
        }

        int pad = (g_Cfg.autoShrink != 0) ? 12 : 6;
        if (hasLeft)
        {
            if (leftStart - pad < dockA) dockA = (std::max)(0, leftStart - pad);
            if (leftEnd + pad > dockB) dockB = (std::min)(totalLen, leftEnd + pad);
        }
        if (hasIcons)
        {
            if (iconsStart - pad < dockA) dockA = (std::max)(0, iconsStart - pad);
            if (iconsEnd + pad > dockB) dockB = (std::min)(totalLen, iconsEnd + pad);
        }
        if (hasRight)
        {
            if (rightStart - pad < dockA) dockA = (std::max)(0, rightStart - pad);
            if (rightEnd + pad > dockB) dockB = (std::min)(totalLen, rightEnd + pad);
        }
        outIslands.push_back(MakeAxisRect(horiz, dockA, (std::max)(40, dockB - dockA), bandStart, bandThick));
        return;
    }

    if (barShape == MEOMAYBE_SHAPE_ISLANDS)
    {
        int isl1A = INT_MAX, isl1B = INT_MIN;
        if (hasLeft) { isl1A = (std::min)(isl1A, leftStart); isl1B = (std::max)(isl1B, leftEnd); }
        if (hasIcons) { isl1A = (std::min)(isl1A, iconsStart); isl1B = (std::max)(isl1B, iconsEnd); }
        bool hasIsl1 = isl1A < isl1B;
        if (hasIsl1) { isl1A = (std::max)(0, isl1A - 14); isl1B = (std::min)(totalLen, isl1B + 14); }

        int isl2A = hasRight ? (std::max)(0, rightStart - 12) : 0;
        int isl2B = hasRight ? (std::min)(totalLen, rightEnd + 12) : 0;
        bool hasIsl2 = hasRight && (isl2B > isl2A);

        if (hasIsl1 && hasIsl2)
        {
            int desiredMax1 = isl2A - islandGap;
            if (isl1B > desiredMax1)
            {
                if (isl1B <= isl2A - 4)
                {
                }
                else if (hasIcons && iconsEnd + 4 <= isl2A - 4)
                {
                    isl1B = (std::max)(iconsEnd + 4, isl2A - islandGap);
                    if (isl1B > isl2A - 4) isl1B = isl2A - 4;
                }
                else
                {
                    outIslands.push_back(MakeAxisRect(horiz, (std::min)(isl1A, isl2A), (std::max)(isl1B, isl2B) - (std::min)(isl1A, isl2A), bandStart, bandThick));
                    return;
                }
            }
            outIslands.push_back(MakeAxisRect(horiz, isl1A, (std::max)(24, isl1B - isl1A), bandStart, bandThick));
            outIslands.push_back(MakeAxisRect(horiz, isl2A, (std::max)(24, isl2B - isl2A), bandStart, bandThick));
            return;
        }
        if (hasIsl1) { outIslands.push_back(MakeAxisRect(horiz, isl1A, (std::max)(24, isl1B - isl1A), bandStart, bandThick)); return; }
        if (hasIsl2) { outIslands.push_back(MakeAxisRect(horiz, isl2A, (std::max)(24, isl2B - isl2A), bandStart, bandThick)); return; }
        outIslands.push_back(MakeAxisRect(horiz, 0, totalLen, bandStart, bandThick));
        return;
    }

    if (barShape == MEOMAYBE_SHAPE_TRIPLE_PILL)
    {
        struct Span { int a; int b; };
        std::vector<Span> spans;
        if (hasLeft) spans.push_back({ (std::max)(0, leftStart - 8), (std::min)(totalLen, leftEnd + 8) });
        if (hasIcons) spans.push_back({ (std::max)(0, iconsStart - 10), (std::min)(totalLen, iconsEnd + 10) });
        if (hasRight) spans.push_back({ (std::max)(0, rightStart - 8), (std::min)(totalLen, rightEnd + 8) });
        if (spans.empty())
        {
            outIslands.push_back(MakeAxisRect(horiz, 0, totalLen, bandStart, bandThick));
            return;
        }
        std::sort(spans.begin(), spans.end(), [](const Span& x, const Span& y) { return x.a < y.a; });
        std::vector<Span> merged;
        merged.push_back(spans[0]);
        for (size_t i = 1; i < spans.size(); ++i)
        {
            Span& prev = merged.back();
            Span cur = spans[i];
            if (prev.b + islandGap > cur.a)
            {
                int mid = (prev.b + cur.a) / 2;
                if (prev.b < cur.a - 2)
                {
                    merged.push_back(cur);
                }
                else if (cur.a - prev.b >= -10 && (mid - 2) > prev.a + 16 && (mid + 2) < cur.b - 16)
                {
                    prev.b = mid - 2;
                    cur.a = mid + 2;
                    merged.push_back(cur);
                }
                else
                {
                    prev.b = (std::max)(prev.b, cur.b);
                }
            }
            else
            {
                merged.push_back(cur);
            }
        }
        for (size_t i = 0; i < merged.size(); ++i)
        {
            if (merged[i].b > merged[i].a)
            {
                outIslands.push_back(MakeAxisRect(horiz, merged[i].a, (std::max)(24, merged[i].b - merged[i].a), bandStart, bandThick));
            }
        }
        return;
    }

    outIslands.push_back(MakeAxisRect(horiz, 0, totalLen, bandStart, bandThick));
}

static void ApplyRegionIfChanged(HWND hTray, int winW, int winH, bool horiz, const std::vector<RECT>& islands)
{
    int barShape = g_Cfg.barShape;
    int radius = g_Cfg.cornerRadius;

    if (barShape == MEOMAYBE_SHAPE_FULL && radius == 0)
    {
        if (g_HasCustomRegion)
        {
            SetWindowRgn(hTray, nullptr, FALSE);
            g_HasCustomRegion = false;
            g_LastRegionShape = barShape;
            g_LastRegionRadius = radius;
            g_LastRegionIslandCount = 0;
            RedrawWindow(hTray, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_FRAME);
        }
        return;
    }

    int count = static_cast<int>((std::min)(islands.size(), static_cast<size_t>(4)));
    int arr[16] = {};
    for (int i = 0; i < count; ++i)
    {
        arr[i * 4 + 0] = (std::max)(0, static_cast<int>(islands[i].left));
        arr[i * 4 + 1] = (std::max)(0, static_cast<int>(islands[i].top));
        arr[i * 4 + 2] = (std::min)(winW, static_cast<int>(islands[i].right));
        arr[i * 4 + 3] = (std::min)(winH, static_cast<int>(islands[i].bottom));
    }

    bool same = g_HasCustomRegion &&
                g_LastRegionW == winW &&
                g_LastRegionH == winH &&
                g_LastRegionShape == barShape &&
                g_LastRegionRadius == radius &&
                g_LastRegionIslandCount == count &&
                memcmp(g_LastRegionIslands, arr, static_cast<size_t>(count * 4) * sizeof(int)) == 0;
    if (same) return;

    bool isBottom = IsBottomEdge(hTray);
    bool isRight = IsRightEdge(hTray);
    HRGN combined = nullptr;
    for (int i = 0; i < count; ++i)
    {
        int x1 = arr[i * 4 + 0], y1 = arr[i * 4 + 1], x2 = arr[i * 4 + 2], y2 = arr[i * 4 + 3];
        if (x2 <= x1 || y2 <= y1) continue;
        HRGN rgn = CreateRegionForShape(x1, y1, x2, y2, barShape, horiz, isBottom, isRight, radius);
        if (!rgn) continue;
        if (!combined)
        {
            combined = rgn;
        }
        else
        {
            HRGN next = CreateRectRgn(0, 0, 0, 0);
            CombineRgn(next, combined, rgn, RGN_OR);
            DeleteObject(combined);
            DeleteObject(rgn);
            combined = next;
        }
    }

    if (combined)
    {
        if (SetWindowRgn(hTray, combined, FALSE) == 0)
        {
            DeleteObject(combined);
        }
        g_HasCustomRegion = true;
    }
    else
    {
        SetWindowRgn(hTray, nullptr, FALSE);
        g_HasCustomRegion = false;
    }

    g_LastRegionW = winW;
    g_LastRegionH = winH;
    g_LastRegionShape = barShape;
    g_LastRegionRadius = radius;
    g_LastRegionIslandCount = count;
    memcpy(g_LastRegionIslands, arr, sizeof(arr));
    RedrawWindow(hTray, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_FRAME);
}

// ============================================================================
// Native Composition Attribute Helper
// ============================================================================

static void ApplyAccentNow(HWND hwndTray)
{
    if (!hwndTray || !IsWindow(hwndTray) || !g_HasValidCfg) return;

    g_InAccentWrite = true;
    if (!g_Enabled || g_Cfg.useNativeDefaultAccent)
    {
        MARGINS m = { 0, 0, 0, 0 };
        DwmExtendFrameIntoClientArea(hwndTray, &m);
        PostMessageW(hwndTray, WM_DWMCOMPOSITIONCHANGED, 1, 0);
    }
    else
    {
        if (g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
        {
            MARGINS m = { -1, -1, -1, -1 };
            DwmExtendFrameIntoClientArea(hwndTray, &m);
        }
        if (g_RealSWCA)
        {
            ACCENT_POLICY ap = {};
            ap.AccentState = g_Cfg.accentState;
            ap.AccentFlags = g_Cfg.accentFlags;
            ap.GradientColor = g_Cfg.accentAbgr;
            ap.AnimationId = 0;

            WINDOWCOMPOSITIONATTRIBDATA data = {};
            data.Attribute = WCA_ACCENT_POLICY;
            data.Data = &ap;
            data.SizeOfData = sizeof(ap);
            g_RealSWCA(hwndTray, &data);
        }
    }
    g_InAccentWrite = false;
}

// ============================================================================
// Atomic Native Layout Computation (ExplorerPatcher GetClientRect + Pinned Direct Children)
// ============================================================================

static void EnsurePinnedAboveRebar()
{
    if (!g_Enabled || g_PinnedPos.empty() || !g_ShellTrayWnd || !IsWindow(g_ShellTrayWnd)) return;
    bool prevMove = g_InInternalMove;
    g_InInternalMove = true;
    if (g_RebarHwnd && IsWindow(g_RebarHwnd))
    {
        SetWindowPos(g_RebarHwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
    }
    for (auto it = g_PinnedPos.begin(); it != g_PinnedPos.end(); ++it)
    {
        HWND h = it->first;
        if (!h || !IsWindow(h) || GetParent(h) != g_ShellTrayWnd || !IsWindowVisible(h)) continue;
        SetWindowPos(h, HWND_TOP, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
        InvalidateRect(h, nullptr, TRUE);
    }
    g_InInternalMove = prevMove;
}

static void PinChild(HWND h, int x, int y, bool bringToTop)
{
    if (!h || !IsWindow(h) || !g_ShellTrayWnd) return;
    PinnedPos pp = { x, y };
    g_PinnedPos[h] = pp;

    RECT cur = {}, rootRc = {};
    if (!::GetWindowRect(h, &cur) || !::GetWindowRect(g_ShellTrayWnd, &rootRc)) return;
    int curX = cur.left - rootRc.left;
    int curY = cur.top - rootRc.top;

    g_InInternalMove = true;
    if (abs(curX - x) <= 1 && abs(curY - y) <= 1)
    {
        if (bringToTop)
        {
            SetWindowPos(h, HWND_TOP, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
        }
    }
    else
    {
        UINT flags = SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOSENDCHANGING | (bringToTop ? 0u : SWP_NOZORDER);
        SetWindowPos(h, bringToTop ? HWND_TOP : nullptr, x, y, 0, 0, flags);
        RedrawWindow(h, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE);
    }
    g_InInternalMove = false;
}

// Where Explorer itself would put a child now. The tray grows and shrinks with its icons, so its old left edge is no
// use once that happened; what stays is that it touches the end of the bar, with the weather button right before it.
static int HomeLeft(HWND h, const SavedChildInfo& info)
{
    RECT root = {}, r = {}, tray = {};
    if ((h != g_TrayNotifyHwnd && info.group != EG_WEATHER) || !g_TrayNotifyHwnd || !IsWindow(g_TrayNotifyHwnd) ||
        !::GetWindowRect(g_ShellTrayWnd, &root) || !::GetWindowRect(h, &r) || !::GetWindowRect(g_TrayNotifyHwnd, &tray) ||
        root.right - root.left < root.bottom - root.top)
    {
        return info.origLocalRect.left;
    }
    int end = (root.right - root.left) - (tray.right - tray.left);
    return h == g_TrayNotifyHwnd ? end : end - (r.right - r.left);
}

static void UnpinAndRestoreChild(HWND h)
{
    g_PinnedPos.erase(h);
    if (!h || !IsWindow(h) || !g_ShellTrayWnd) return;
    auto it = g_SavedChildren.find(h);
    if (it == g_SavedChildren.end() || !it->second.hasOriginalRect) return;

    RECT cur = {}, rootRc = {};
    if (!::GetWindowRect(h, &cur) || !::GetWindowRect(g_ShellTrayWnd, &rootRc)) return;
    int targetX = HomeLeft(h, it->second);
    int targetY = it->second.origLocalRect.top;
    if (abs((cur.left - rootRc.left) - targetX) <= 1 && abs((cur.top - rootRc.top) - targetY) <= 1) return;

    g_InInternalMove = true;
    SetWindowPos(h, nullptr, targetX, targetY, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
    g_InInternalMove = false;
}

static void EnforceVisibilityOnAllSaved()
{
    for (auto it = g_SavedChildren.begin(); it != g_SavedChildren.end(); ++it)
    {
        HWND h = it->first;
        const SavedChildInfo& info = it->second;
        if (!h || !IsWindow(h) || info.group == EG_NONE) continue;

        bool wantShow = IsGroupVisible(info.group);
        bool isVis = IsWindowVisible(h) != FALSE;
        if (wantShow)
        {
            if (info.initialVis && !isVis)
            {
                ShowWindow(h, SW_SHOW);
            }
        }
        else
        {
            if (isVis)
            {
                ShowWindow(h, SW_HIDE);
            }
        }
    }
}

static int ComputeAndApplyNativeLayout(bool updateRegionAndTelemetry, int* outTaskListLeftOffset)
{
    if (!g_ShellTrayWnd || !IsWindow(g_ShellTrayWnd) || !g_Enabled || !g_HasValidCfg)
    {
        if (outTaskListLeftOffset) *outTaskListLeftOffset = 0;
        return 0;
    }
    if (g_InLayoutUpdate)
    {
        if (outTaskListLeftOffset) *outTaskListLeftOffset = g_LastTaskListOffset;
        return g_LastTaskListOffset;
    }
    g_InLayoutUpdate = true;

    RECT rootRc = {};
    ::GetWindowRect(g_ShellTrayWnd, &rootRc);
    int winW = rootRc.right - rootRc.left;
    int winH = rootRc.bottom - rootRc.top;
    if (winW <= 0 || winH <= 0)
    {
        g_InLayoutUpdate = false;
        return 0;
    }

    bool horiz = winW >= winH;

    // 1. Measure app icons via fast in-process MSAA
    int prevIconsSpan = g_CachedIconsSpan;
    int prevIconsCount = g_CachedIconsCount;
    int iconsSpan = 0, iconsCount = 0;
    g_IconsFirstPos = INT_MIN;
    if (g_TaskListHwnd && IsWindow(g_TaskListHwnd))
    {
        if (MeasureTaskListIconsMsaa(g_TaskListHwnd, g_ShellTrayWnd, horiz, iconsSpan, iconsCount))
        {
            g_CachedIconsSpan = iconsSpan;
            g_CachedIconsCount = iconsCount;
        }
        else
        {
            iconsSpan = g_CachedIconsSpan;
            iconsCount = g_CachedIconsCount;
        }
    }

    // 2. Collect visible direct left & right controls (ordered by saved original X)
    std::vector<HWND> leftCtrls;
    std::vector<HWND> rightCtrls;
    for (auto it = g_SavedChildren.begin(); it != g_SavedChildren.end(); ++it)
    {
        HWND h = it->first;
        const SavedChildInfo& info = it->second;
        if (!h || !IsWindow(h) || GetParent(h) != g_ShellTrayWnd) continue;
        if (!IsWindowVisible(h) || !IsGroupVisible(info.group)) continue;

        RECT r = {};
        if (!::GetWindowRect(h, &r)) continue;
        if ((r.right - r.left) <= 0 || (r.bottom - r.top) <= 0) continue;

        if (info.group == EG_START || info.group == EG_SEARCH || info.group == EG_TASKVIEW)
        {
            leftCtrls.push_back(h);
        }
        else if (info.group == EG_WEATHER)
        {
            rightCtrls.push_back(h);
        }
    }
    if (g_TrayNotifyHwnd && IsWindow(g_TrayNotifyHwnd) && IsWindowVisible(g_TrayNotifyHwnd))
    {
        RECT tr = {};
        if (::GetWindowRect(g_TrayNotifyHwnd, &tr) && (tr.right - tr.left) > 0 && (tr.bottom - tr.top) > 0)
        {
            rightCtrls.push_back(g_TrayNotifyHwnd);
        }
    }

    auto sortByOrig = [&](HWND a, HWND b)
    {
        auto ia = g_SavedChildren.find(a);
        auto ib = g_SavedChildren.find(b);
        int pa = (ia != g_SavedChildren.end() && ia->second.hasOriginalRect) ? (horiz ? ia->second.origLocalRect.left : ia->second.origLocalRect.top) : 0;
        int pb = (ib != g_SavedChildren.end() && ib->second.hasOriginalRect) ? (horiz ? ib->second.origLocalRect.left : ib->second.origLocalRect.top) : 0;
        return pa < pb;
    };
    std::sort(leftCtrls.begin(), leftCtrls.end(), sortByOrig);
    std::sort(rightCtrls.begin(), rightCtrls.end(), sortByOrig);

    int leftGroupW = 0;
    for (HWND h : leftCtrls)
    {
        RECT r = {};
        if (::GetWindowRect(h, &r)) leftGroupW += (horiz ? (r.right - r.left) : (r.bottom - r.top));
    }
    int rightGroupW = 0;
    for (HWND h : rightCtrls)
    {
        RECT r = {};
        if (::GetWindowRect(h, &r)) rightGroupW += (horiz ? (r.right - r.left) : (r.bottom - r.top));
    }
    if (rightCtrls.size() > 1) rightGroupW += static_cast<int>(rightCtrls.size() - 1) * 4;

    bool spanOrCountChanged =
        (iconsSpan != prevIconsSpan) ||
        (iconsCount != prevIconsCount) ||
        (rightGroupW != g_CachedRightGroupW);
    g_CachedRightGroupW = rightGroupW;

    // Every shape, also those whose outline stays: the picture keeps clear of the icons by what is reported here.
    bool needRegionFromSpanChange = spanOrCountChanged;

    int totalLen = horiz ? winW : winH;
    int margin = ClampInt(g_Cfg.floatingMargin, 0, 28);
    int innerPad = (std::max)(6, (std::min)(12, g_Cfg.cornerRadius / 2));

    bool narrowedDock = horiz && IsDockShape() &&
                        (g_Cfg.autoShrink != 0 || g_Cfg.dockWidthPercent < 100 || g_Cfg.floatingMargin > 0);
    int dockLeft = 0;
    int dockRight = totalLen;
    if (narrowedDock)
    {
        int maxAllowed = (std::max)(160, totalLen - margin * 2);
        if (g_Cfg.autoShrink != 0)
        {
            int minNeeded = leftGroupW + iconsSpan + rightGroupW + innerPad * 2 + 32;
            int dockW = ClampInt(minNeeded, 140, maxAllowed);
            dockLeft = (totalLen - dockW) / 2;
            dockRight = dockLeft + dockW;
        }
        else
        {
            int minNeeded = leftGroupW + rightGroupW + (std::max)(iconsSpan, 72) + innerPad * 2 + 24;
            int requested = static_cast<int>(totalLen * (ClampInt(g_Cfg.dockWidthPercent, 35, 100) / 100.0) + 0.5);
            int dockW = ClampInt(requested, (std::min)(maxAllowed, minNeeded), maxAllowed);
            dockLeft = (totalLen - dockW) / 2;
            dockRight = dockLeft + dockW;
        }
    }

    // 3. Position right controls (Weather + TrayNotifyWnd)
    int rightControlsMin = totalLen;
    int rightGroupLeftOut = totalLen, rightGroupRightOut = 0;
    if (horiz)
    {
        if (narrowedDock)
        {
            int curRight = dockRight - innerPad;
            for (int i = static_cast<int>(rightCtrls.size()) - 1; i >= 0; --i)
            {
                HWND h = rightCtrls[i];
                RECT r = {};
                if (!::GetWindowRect(h, &r)) continue;
                int w = r.right - r.left;
                int minSafe = (g_Cfg.autoShrink != 0)
                    ? (dockLeft + innerPad + leftGroupW + (std::min)(iconsSpan, 48) + 8)
                    : (std::max)(totalLen / 2, dockLeft + innerPad + leftGroupW + 64);
                int targetX = (std::max)(minSafe, curRight - w);
                auto it = g_SavedChildren.find(h);
                int origY = (it != g_SavedChildren.end() && it->second.hasOriginalRect) ? it->second.origLocalRect.top : (r.top - rootRc.top);
                PinChild(h, targetX, origY, true);
                if (targetX < rightControlsMin) rightControlsMin = targetX;
                if (targetX < rightGroupLeftOut) rightGroupLeftOut = targetX;
                if (targetX + w > rightGroupRightOut) rightGroupRightOut = targetX + w;
                curRight = targetX - 4;
            }
        }
        else
        {
            // Keep right controls flush-right cleanly (self-heal if TrayNotifyWnd was stranded)
            for (int i = static_cast<int>(rightCtrls.size()) - 1; i >= 0; --i)
            {
                HWND h = rightCtrls[i];
                RECT r = {};
                if (!::GetWindowRect(h, &r)) continue;
                int w = r.right - r.left;
                if (h == g_TrayNotifyHwnd && (r.left - rootRc.left) < totalLen / 2)
                {
                    auto it = g_SavedChildren.find(h);
                    int origY = (it != g_SavedChildren.end() && it->second.hasOriginalRect) ? it->second.origLocalRect.top : 0;
                    int safeX = (std::max)(totalLen / 2, totalLen - w);
                    PinChild(h, safeX, origY, false);
                    if (safeX < rightControlsMin) rightControlsMin = safeX;
                    if (safeX < rightGroupLeftOut) rightGroupLeftOut = safeX;
                    if (safeX + w > rightGroupRightOut) rightGroupRightOut = safeX + w;
                }
                else
                {
                    UnpinAndRestoreChild(h);
                    ::GetWindowRect(h, &r);
                    int lx = r.left - rootRc.left;
                    int rx = r.right - rootRc.left;
                    if (lx < rightControlsMin) rightControlsMin = lx;
                    if (lx < rightGroupLeftOut) rightGroupLeftOut = lx;
                    if (rx > rightGroupRightOut) rightGroupRightOut = rx;
                }
            }
        }
    }
    else
    {
        for (HWND h : rightCtrls)
        {
            RECT r = {};
            if (::GetWindowRect(h, &r))
            {
                int ty = r.top - rootRc.top;
                int by = r.bottom - rootRc.top;
                if (ty < rightControlsMin) rightControlsMin = ty;
                if (ty < rightGroupLeftOut) rightGroupLeftOut = ty;
                if (by > rightGroupRightOut || rightGroupRightOut == totalLen) rightGroupRightOut = by;
            }
        }
    }

    // 4. Determine MSTaskListWClass base rect inside Shell_TrayWnd (UNHOOKED!)
    RECT listRc = {};
    int listLocalLeft = 0;
    int listNaturalW = totalLen;
    if (g_TaskListHwnd && IsWindow(g_TaskListHwnd) && ::GetWindowRect(g_TaskListHwnd, &listRc))
    {
        listLocalLeft = horiz ? (listRc.left - rootRc.left) : (listRc.top - rootRc.top);
        listNaturalW = horiz ? (listRc.right - listRc.left) : (listRc.bottom - listRc.top);
    }
    int listLocalRight = listLocalLeft + listNaturalW;
    int safeMaxIconsRight = (std::min)(rightControlsMin - 8, listLocalRight - 4);
    g_TaskListMaxWidth = 0;
    if (horiz)
    {
        // The dock grows evenly from the middle, but the buttons can never start left of their own window.
        int widest = narrowedDock ? (std::max)(160, totalLen - margin * 2) : totalLen;
        int pad = narrowedDock ? innerPad : 0;
        int gap = (g_Cfg.barShape == MEOMAYBE_SHAPE_TRIPLE_PILL) ? (std::max)(12, g_Cfg.islandGap) : 4;
        int from = (std::max)((totalLen - widest) / 2 + pad + leftGroupW + gap, listLocalLeft);
        int to = (totalLen + widest) / 2 - pad - rightGroupW - 8;
        // The list keeps up to 3 pixels before its first button.
        g_TaskListMaxWidth = (std::max)(48, to - from - 4);
    }

    // 5. Branch A (Win11 unified Start+Search+TaskView+Icons) vs Branch B (Classic left Start)
    int leftGroupLeftOut = 0, leftGroupRightOut = 0;
    int taskListOffset = 0;
    int iconsLocalStart = listLocalLeft;
    int iconsLocalEnd = listLocalLeft + iconsSpan;

    if (horiz && g_Cfg.startPosition == MEOMAYBE_START_CENTER_WITH_ICONS && g_Cfg.barShape != MEOMAYBE_SHAPE_TRIPLE_PILL)
    {
        int gap = (leftGroupW > 0 && iconsSpan > 0) ? 4 : 0;
        int totalClusterW = leftGroupW + gap + iconsSpan;

        int clusterStart = 0;
        if (g_Cfg.alignment == MEOMAYBE_ALIGN_LEFT)
        {
            clusterStart = dockLeft + innerPad;
        }
        else if (g_Cfg.alignment == MEOMAYBE_ALIGN_RIGHT)
        {
            clusterStart = safeMaxIconsRight - totalClusterW;
        }
        else if (g_Cfg.alignment == MEOMAYBE_ALIGN_CUSTOM)
        {
            clusterStart = (totalLen - totalClusterW) / 2 + ClampInt(g_Cfg.customOffsetX, -800, 800);
        }
        else if (narrowedDock && g_Cfg.autoShrink != 0)
        {
            clusterStart = dockLeft + innerPad;
        }
        else
        {
            clusterStart = (totalLen - totalClusterW) / 2;
        }

        // Clamp so MSTaskListWClass offset >= 0 (never clips left icons behind ReBar!)
        int minClusterStart = (std::max)(dockLeft + innerPad, listLocalLeft - leftGroupW - gap);
        int maxClusterStart = (std::max)(minClusterStart, safeMaxIconsRight - totalClusterW);
        clusterStart = ClampInt(clusterStart, minClusterStart, maxClusterStart);

        int curX = clusterStart;
        leftGroupLeftOut = curX;
        for (HWND h : leftCtrls)
        {
            RECT r = {};
            if (!::GetWindowRect(h, &r)) continue;
            int w = r.right - r.left;
            auto it = g_SavedChildren.find(h);
            int origY = (it != g_SavedChildren.end() && it->second.hasOriginalRect) ? it->second.origLocalRect.top : (r.top - rootRc.top);
            PinChild(h, curX, origY, true);
            curX += w;
        }
        leftGroupRightOut = curX;

        taskListOffset = (std::max)(0, (clusterStart + leftGroupW + gap) - listLocalLeft);
        int maxOffset = (std::max)(0, (safeMaxIconsRight - (std::max)(iconsSpan, 48)) - listLocalLeft);
        if (taskListOffset > maxOffset) taskListOffset = maxOffset;

        iconsLocalStart = listLocalLeft + taskListOffset;
        iconsLocalEnd = iconsLocalStart + iconsSpan;
    }
    else if (horiz)
    {
        int leftCtrlsRight = 0;
        if (narrowedDock)
        {
            int curX = dockLeft + innerPad;
            leftGroupLeftOut = curX;
            for (HWND h : leftCtrls)
            {
                RECT r = {};
                if (!::GetWindowRect(h, &r)) continue;
                int w = r.right - r.left;
                auto it = g_SavedChildren.find(h);
                int origY = (it != g_SavedChildren.end() && it->second.hasOriginalRect) ? it->second.origLocalRect.top : (r.top - rootRc.top);
                PinChild(h, curX, origY, true);
                curX += w;
            }
            leftCtrlsRight = curX;
            leftGroupRightOut = curX;
        }
        else
        {
            int minL = INT_MAX, maxR = 0;
            for (HWND h : leftCtrls)
            {
                UnpinAndRestoreChild(h);
                RECT r = {};
                if (::GetWindowRect(h, &r))
                {
                    int lx = r.left - rootRc.left;
                    int rx = r.right - rootRc.left;
                    if (lx < minL) minL = lx;
                    if (rx > maxR) maxR = rx;
                    if (rx > leftCtrlsRight) leftCtrlsRight = rx;
                }
            }
            leftGroupLeftOut = (minL < INT_MAX) ? minL : 0;
            leftGroupRightOut = maxR;
        }

        int leftPad = (g_Cfg.barShape == MEOMAYBE_SHAPE_TRIPLE_PILL) ? (std::max)(12, g_Cfg.islandGap) : 4;
        int safeMinIcons = (std::max)(listLocalLeft, leftCtrlsRight + leftPad);
        int targetIcons = safeMinIcons;

        if (g_Cfg.alignment == MEOMAYBE_ALIGN_LEFT)
        {
            targetIcons = safeMinIcons;
        }
        else if (iconsSpan > 0)
        {
            int desired = (totalLen - iconsSpan) / 2;
            if (g_Cfg.alignment == MEOMAYBE_ALIGN_RIGHT) desired = safeMaxIconsRight - iconsSpan;
            else if (g_Cfg.alignment == MEOMAYBE_ALIGN_CUSTOM) desired = (totalLen - iconsSpan) / 2 + ClampInt(g_Cfg.customOffsetX, -800, 800);
            int maxStart = (std::max)(safeMinIcons, safeMaxIconsRight - iconsSpan);
            targetIcons = ClampInt(desired, safeMinIcons, maxStart);
        }

        taskListOffset = (std::max)(0, targetIcons - listLocalLeft);
        iconsLocalStart = listLocalLeft + taskListOffset;
        iconsLocalEnd = iconsLocalStart + iconsSpan;
    }
    else
    {
        int minT = INT_MAX, maxB = 0;
        for (HWND h : leftCtrls)
        {
            RECT r = {};
            if (::GetWindowRect(h, &r))
            {
                int ty = r.top - rootRc.top;
                int by = r.bottom - rootRc.top;
                if (ty < minT) minT = ty;
                if (by > maxB) maxB = by;
            }
        }
        leftGroupLeftOut = (minT < INT_MAX) ? minT : 0;
        leftGroupRightOut = maxB;
    }

    EnsurePinnedAboveRebar();

    int prevOffset = g_LastTaskListOffset;
    g_LastTaskListOffset = taskListOffset;

    // The list keeps a few pixels before its first button.
    g_IconsMisplaced = horiz && iconsCount > 0 && g_IconsFirstPos != INT_MIN &&
                       abs(g_IconsFirstPos - (rootRc.left + iconsLocalStart)) > 6;
    if (!g_IconsMisplaced || g_MisplacedTarget != iconsLocalStart)
    {
        g_MisplacedTarget = iconsLocalStart;
        g_MisplacedTries = 0;
    }
    if (outTaskListLeftOffset) *outTaskListLeftOffset = taskListOffset;

    if (updateRegionAndTelemetry || needRegionFromSpanChange)
    {
        bool hasLeft = !leftCtrls.empty() && leftGroupRightOut > leftGroupLeftOut;
        bool hasIcons = iconsCount > 0 && iconsSpan > 0;
        bool hasRight = !rightCtrls.empty() && rightGroupRightOut > rightGroupLeftOut;

        std::vector<RECT> islands;
        ComputeIslands(
            g_ShellTrayWnd, winW, winH, horiz,
            hasLeft, leftGroupLeftOut, leftGroupRightOut,
            hasIcons, iconsLocalStart, iconsLocalEnd,
            hasRight, rightGroupLeftOut, rightGroupRightOut,
            islands);

        ApplyRegionIfChanged(g_ShellTrayWnd, winW, winH, horiz, islands);

        int cnt = static_cast<int>((std::min)(islands.size(), static_cast<size_t>(4)));
        int islArr[16] = {};
        for (int i = 0; i < cnt; ++i)
        {
            islArr[i * 4 + 0] = islands[i].left;
            islArr[i * 4 + 1] = islands[i].top;
            islArr[i * 4 + 2] = islands[i].right;
            islArr[i * 4 + 3] = islands[i].bottom;
        }
        SafeWriteTelemetry(
            iconsCount,
            iconsLocalStart, iconsLocalEnd,
            leftGroupLeftOut, leftGroupRightOut,
            rightGroupLeftOut, rightGroupRightOut,
            dockLeft, dockRight,
            cnt, islArr);

        if (updateRegionAndTelemetry)
        {
            g_LastNotifiedIslandCount = cnt;
            memcpy(g_LastNotifiedIslands, islArr, sizeof(islArr));
            g_LastNotifiedIconsCount = iconsCount;

            if (prevOffset != taskListOffset)
            {
                TriggerTaskListRelayout();
                RedrawWindow(g_ShellTrayWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE);
                ArmSpanCheckTimer();
            }
        }
        else
        {
            bool islandsChanged =
                (cnt != g_LastNotifiedIslandCount) ||
                (memcmp(islArr, g_LastNotifiedIslands, sizeof(islArr)) != 0) ||
                (iconsCount != g_LastNotifiedIconsCount);
            if (islandsChanged)
            {
                ULONGLONG now = GetTickCount64();
                if (now - g_LastIslandsNotifyTick >= 25)
                {
                    g_LastNotifiedIslandCount = cnt;
                    memcpy(g_LastNotifiedIslands, islArr, sizeof(islArr));
                    g_LastNotifiedIconsCount = iconsCount;
                    g_LastIslandsNotifyTick = now;
                    if (g_Header.engineNotifyHwnd != 0 && g_MsgNotifyEngine != 0)
                    {
                        PostMessageW(
                            reinterpret_cast<HWND>(static_cast<uintptr_t>(g_Header.engineNotifyHwnd)),
                            g_MsgNotifyEngine,
                            MEOMAYBE_NOTIFY_ISLANDS_CHANGED,
                            static_cast<LPARAM>(g_SlotIndex));
                    }
                }
                else
                {
                    ArmSpanCheckTimer();
                }
            }
        }
    }

    // A few tries only: should Explorer insist on another place, asking for ever would just burn time.
    // No icons at all: a new Explorer fills its list late, and a bar cut to nothing paints nothing that would tell us.
    if ((!updateRegionAndTelemetry && spanOrCountChanged) || (g_IconsMisplaced && g_MisplacedTries < 8) || iconsCount == 0)
    {
        ArmSpanCheckTimer();
    }

    g_InLayoutUpdate = false;
    return taskListOffset;
}

// ============================================================================
// IAT Hook Implementations
// ============================================================================

static BOOL WINAPI Hooked_GetClientRect(HWND hWnd, LPRECT lpRect)
{
    typedef BOOL (WINAPI *PFN_GetClientRect)(HWND, LPRECT);
    PFN_GetClientRect realFn = (g_HookGetClientRect && g_HookGetClientRect->oldProc)
        ? reinterpret_cast<PFN_GetClientRect>(g_HookGetClientRect->oldProc)
        : ::GetClientRect;

    if (GetCurrentThreadId() != g_TaskbarThreadId)
    {
        return realFn(hWnd, lpRect);
    }

    InterlockedIncrement(&g_ActiveHookCalls);
    BOOL res = realFn(hWnd, lpRect);

    if (res && lpRect && !g_Unloading && g_Enabled && g_HasValidCfg &&
        !g_InGetClientRect && hWnd == g_TaskListHwnd)
    {
        g_InGetClientRect = true;
        int offset = ComputeAndApplyNativeLayout(false, nullptr);
        bool horiz = IsTaskbarHorizontal(g_ShellTrayWnd);
        if (horiz)
        {
            int maxLeft = (std::max)(0, static_cast<int>(lpRect->right - lpRect->left) - 48);
            lpRect->left = ClampInt(offset, 0, maxLeft);
            // What does not fit is paged by Explorer instead of sliding under the tray.
            if (g_TaskListMaxWidth > 0 && lpRect->right - lpRect->left > g_TaskListMaxWidth)
            {
                lpRect->right = lpRect->left + g_TaskListMaxWidth;
            }
        }
        else
        {
            int maxTop = (std::max)(0, static_cast<int>(lpRect->bottom - lpRect->top) - 48);
            lpRect->top = ClampInt(offset, 0, maxTop);
        }
        g_InGetClientRect = false;
    }

    InterlockedDecrement(&g_ActiveHookCalls);
    return res;
}

static void WINAPI Hooked_SHFillRectClr(HDC hdc, const RECT* pRect, COLORREF color)
{
    PFN_SHFillRectClr realFn = (g_HookSHFillRectClr && g_HookSHFillRectClr->oldProc)
        ? reinterpret_cast<PFN_SHFillRectClr>(g_HookSHFillRectClr->oldProc)
        : g_RealSHFillRectClr;

    if (GetCurrentThreadId() != g_TaskbarThreadId)
    {
        if (realFn) realFn(hdc, pRect, color);
        return;
    }

    InterlockedIncrement(&g_ActiveHookCalls);
    bool suppress = !g_Unloading && g_Enabled && g_HasValidCfg && !g_Cfg.isFullscreen &&
                    g_Cfg.paintMode != MEOMAYBE_PAINT_NONE && g_InTaskListPaint > 0;
    if (!suppress && realFn)
    {
        realFn(hdc, pRect, color);
    }
    InterlockedDecrement(&g_ActiveHookCalls);
}

static int WINAPI Hooked_StretchDIBits(
    HDC hdc, int xDest, int yDest, int DestWidth, int DestHeight,
    int xSrc, int ySrc, int SrcWidth, int SrcHeight,
    CONST VOID* lpBits, CONST BITMAPINFO* lpbmi, UINT iUsage, DWORD rop)
{
    typedef int (WINAPI *PFN_StretchDIBits)(HDC, int, int, int, int, int, int, int, int, CONST VOID*, CONST BITMAPINFO*, UINT, DWORD);
    PFN_StretchDIBits realFn = (g_HookStretchDIBits && g_HookStretchDIBits->oldProc)
        ? reinterpret_cast<PFN_StretchDIBits>(g_HookStretchDIBits->oldProc)
        : ::StretchDIBits;

    if (GetCurrentThreadId() != g_TaskbarThreadId)
    {
        return realFn(hdc, xDest, yDest, DestWidth, DestHeight, xSrc, ySrc, SrcWidth, SrcHeight, lpBits, lpbmi, iUsage, rop);
    }

    InterlockedIncrement(&g_ActiveHookCalls);
    bool is32bpp = (lpbmi && lpbmi->bmiHeader.biBitCount == 32);
    bool blend = is32bpp && !g_Unloading && g_Enabled && g_HasValidCfg && !g_Cfg.isFullscreen &&
                 g_Cfg.paintMode != MEOMAYBE_PAINT_NONE && g_InButtonPaint > 0 &&
                 DestWidth > 0 && DestHeight > 0;
    int res;
    if (blend)
    {
        HDC hsrc = CreateCompatibleDC(hdc);
        BITMAPINFO bi = {};
        bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
        bi.bmiHeader.biWidth = DestWidth;
        bi.bmiHeader.biHeight = DestHeight;
        bi.bmiHeader.biPlanes = 1;
        bi.bmiHeader.biBitCount = 32;
        HBITMAP bmp = CreateDIBSection(hsrc, &bi, DIB_RGB_COLORS, nullptr, nullptr, 0);
        if (hsrc && bmp)
        {
            HGDIOBJ old = SelectObject(hsrc, bmp);
            res = realFn(hsrc, 0, 0, DestWidth, DestHeight, xSrc, ySrc, SrcWidth, SrcHeight, lpBits, lpbmi, iUsage, SRCCOPY);
            BLENDFUNCTION bf = { AC_SRC_OVER, 0, 255, AC_SRC_ALPHA };
            GdiAlphaBlend(hdc, xDest, yDest, DestWidth, DestHeight, hsrc, 0, 0, DestWidth, DestHeight, bf);
            SelectObject(hsrc, old);
            DeleteObject(bmp);
            DeleteDC(hsrc);
        }
        else
        {
            if (bmp) DeleteObject(bmp);
            if (hsrc) DeleteDC(hsrc);
            res = realFn(hdc, xDest, yDest, DestWidth, DestHeight, xSrc, ySrc, SrcWidth, SrcHeight, lpBits, lpbmi, iUsage, rop);
        }
    }
    else
    {
        res = realFn(hdc, xDest, yDest, DestWidth, DestHeight, xSrc, ySrc, SrcWidth, SrcHeight, lpBits, lpbmi, iUsage, rop);
    }
    InterlockedDecrement(&g_ActiveHookCalls);
    return res;
}

static BOOL WINAPI Hooked_SetWindowCompositionAttribute(HWND hwnd, WINDOWCOMPOSITIONATTRIBDATA* pData)
{
    PFN_SetWindowCompositionAttribute realFn = (g_HookSWCA && g_HookSWCA->oldProc)
        ? reinterpret_cast<PFN_SetWindowCompositionAttribute>(g_HookSWCA->oldProc)
        : g_RealSWCA;

    if (GetCurrentThreadId() != g_TaskbarThreadId)
    {
        return realFn ? realFn(hwnd, pData) : FALSE;
    }

    InterlockedIncrement(&g_ActiveHookCalls);
    BOOL res = FALSE;
    if (!g_Unloading && !g_InAccentWrite && g_Enabled && g_HasValidCfg &&
        !g_Cfg.useNativeDefaultAccent && hwnd == g_ShellTrayWnd &&
        pData && pData->Attribute == WCA_ACCENT_POLICY && realFn)
    {
        ACCENT_POLICY ap = {};
        ap.AccentState = g_Cfg.accentState;
        ap.AccentFlags = g_Cfg.accentFlags;
        ap.GradientColor = g_Cfg.accentAbgr;
        ap.AnimationId = 0;

        WINDOWCOMPOSITIONATTRIBDATA ourData = {};
        ourData.Attribute = WCA_ACCENT_POLICY;
        ourData.Data = &ap;
        ourData.SizeOfData = sizeof(ap);
        res = realFn(hwnd, &ourData);
    }
    else if (realFn)
    {
        res = realFn(hwnd, pData);
    }
    InterlockedDecrement(&g_ActiveHookCalls);
    return res;
}

// ============================================================================
// Subclass Window Procedures (Run directly on explorer.exe taskbar thread!)
// ============================================================================

static LRESULT CALLBACK SubclassDirectChildProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassDirectChildProc, SUBCLASS_ID_MAIN);
        g_SubclassedDirect.erase(hWnd);
        g_PinnedPos.erase(hWnd);
        g_SavedChildren.erase(hWnd);
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && uMsg == WM_WINDOWPOSCHANGING && !g_InInternalMove)
    {
        WINDOWPOS* pPos = reinterpret_cast<WINDOWPOS*>(lParam);
        auto itInfo = g_SavedChildren.find(hWnd);
        if (itInfo != g_SavedChildren.end() && itInfo->second.group != EG_NONE && !IsGroupVisible(itInfo->second.group))
        {
            pPos->flags &= ~SWP_SHOWWINDOW;
            pPos->flags |= SWP_HIDEWINDOW;
        }
        else
        {
            auto itPin = g_PinnedPos.find(hWnd);
            if (itPin != g_PinnedPos.end() && GetParent(hWnd) == g_ShellTrayWnd)
            {
                pPos->x = itPin->second.x;
                pPos->y = itPin->second.y;
                pPos->hwndInsertAfter = HWND_TOP;
                pPos->flags &= ~(SWP_NOMOVE | SWP_NOZORDER);
            }
        }
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && uMsg == WM_PAINT && g_SubclassedButton.count(hWnd))
    {
        g_InButtonPaint++;
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        g_InButtonPaint--;
        return res;
    }

    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static LRESULT CALLBACK SubclassButtonProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassButtonProc, SUBCLASS_ID_MAIN);
        g_SubclassedButton.erase(hWnd);
        g_SavedChildren.erase(hWnd);
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && uMsg == WM_WINDOWPOSCHANGING)
    {
        auto itInfo = g_SavedChildren.find(hWnd);
        if (itInfo != g_SavedChildren.end() && itInfo->second.group != EG_NONE && !IsGroupVisible(itInfo->second.group))
        {
            WINDOWPOS* pPos = reinterpret_cast<WINDOWPOS*>(lParam);
            pPos->flags &= ~SWP_SHOWWINDOW;
            pPos->flags |= SWP_HIDEWINDOW;
        }
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && (uMsg == WM_PAINT || uMsg == WM_PRINT || uMsg == WM_PRINTCLIENT))
    {
        g_InButtonPaint++;
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        g_InButtonPaint--;
        return res;
    }
    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static LRESULT CALLBACK SubclassRebarProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassRebarProc, SUBCLASS_ID_MAIN);
        g_SubclassedRebar.erase(hWnd);
        if (g_RebarHwnd == hWnd) g_RebarHwnd = nullptr;
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && uMsg == WM_WINDOWPOSCHANGING && !g_InInternalMove && !g_PinnedPos.empty())
    {
        WINDOWPOS* pPos = reinterpret_cast<WINDOWPOS*>(lParam);
        pPos->hwndInsertAfter = HWND_BOTTOM;
        pPos->flags &= ~SWP_NOZORDER;
    }

    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static LRESULT CALLBACK SubclassTaskSwProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassTaskSwProc, SUBCLASS_ID_MAIN);
        g_SubclassedTaskSw.erase(hWnd);
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && !g_Cfg.isFullscreen && g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
    {
        if (uMsg == WM_ERASEBKGND)
        {
            return 1;
        }
        if (uMsg == WM_PAINT)
        {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hWnd, &ps);
            DrawThemeParentBackground(hWnd, hdc, &ps.rcPaint);
            EndPaint(hWnd, &ps);
            return 0;
        }
    }
    if (!g_Unloading && g_Enabled && g_HasValidCfg && g_MsgShellHook != 0 && uMsg == g_MsgShellHook &&
        (wParam == HSHELL_WINDOWCREATED || wParam == HSHELL_WINDOWDESTROYED || wParam == HSHELL_REDRAW))
    {
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        ArmSpanCheckTimer();
        return res;
    }
    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static bool IsSpacer(IAccessible* acc, const VARIANT& child)
{
    VARIANT role;
    VariantInit(&role);
    bool spacer = SUCCEEDED(acc->get_accRole(child, &role)) && role.vt == VT_I4 &&
                  (role.lVal == ROLE_SYSTEM_WHITESPACE || role.lVal == ROLE_SYSTEM_SEPARATOR);
    VariantClear(&role);
    return spacer;
}

// Windows names a button "Chrome pinned" or "Chrome - 2 running windows", in its own language but always with the number.
static bool SaysRunning(IAccessible* acc, const VARIANT& child)
{
    BSTR name = nullptr;
    if (FAILED(acc->get_accName(child, &name)) || !name) return false;
    const wchar_t* last = nullptr;
    for (const wchar_t* p = wcsstr(name, L" - "); p; p = wcsstr(p + 3, L" - ")) last = p + 3;
    bool running = last && wcspbrk(last, L"0123456789") != nullptr;
    SysFreeString(name);
    return running;
}

// Explorer draws its running marks itself in the last two rows next to the screen's edge. The bar's own picture goes back over them.
static void WipeNativeIndicators(HWND hList)
{
    if (!g_Enabled || !g_HasValidCfg || g_Cfg.isFullscreen || g_Cfg.paintMode == MEOMAYBE_PAINT_NONE) return;
    HDC hdc = GetDC(hList);
    if (!hdc) return;
    RECT rc = {};
    ::GetClientRect(hList, &rc);
    int px = MulDiv(2, GetDeviceCaps(hdc, LOGPIXELSY), 96);
    if (IsTaskbarHorizontal(g_ShellTrayWnd))
    {
        if (IsBottomEdge(g_ShellTrayWnd)) rc.top = rc.bottom - px; else rc.bottom = rc.top + px;
    }
    else
    {
        if (IsRightEdge(g_ShellTrayWnd)) rc.left = rc.right - px; else rc.right = rc.left + px;
    }
    DrawThemeParentBackground(hList, hdc, &rc);
    ReleaseDC(hList, hdc);
}

static void PaintCustomIndicators(HWND hList)
{
    if (!g_Enabled || !g_HasValidCfg || g_Cfg.isFullscreen || g_Cfg.indicatorStyle == MEOMAYBE_INDICATOR_DEFAULT || g_Cfg.indicatorStyle == MEOMAYBE_INDICATOR_NONE)
    {
        return;
    }
    if (!hList || !IsWindow(hList)) return;

    IAccessible* pAcc = nullptr;
    HRESULT hr = AccessibleObjectFromWindow(hList, static_cast<DWORD>(OBJID_CLIENT), IID_IAccessible, reinterpret_cast<void**>(&pAcc));
    if (FAILED(hr) || !pAcc) return;

    LONG count = 0;
    pAcc->get_accChildCount(&count);
    if (count <= 0 || count > 64) { pAcc->Release(); return; }

    VARIANT* children = new VARIANT[static_cast<size_t>(count)];
    for (LONG i = 0; i < count; ++i) VariantInit(&children[i]);
    LONG obtained = 0;
    hr = AccessibleChildren(pAcc, 0, count, children, &obtained);
    if (SUCCEEDED(hr) && obtained > 0)
    {
        HDC hdc = GetDC(hList);
        if (hdc)
        {
            uint32_t abgr = g_Cfg.indicatorColorAbgr;
            COLORREF col = (abgr != 0)
                ? RGB(abgr & 0xFF, (abgr >> 8) & 0xFF, (abgr >> 16) & 0xFF)
                : RGB(56, 189, 248);
            bool horiz = IsTaskbarHorizontal(g_ShellTrayWnd);
            bool isBottom = IsBottomEdge(g_ShellTrayWnd);
            bool isRight = IsRightEdge(g_ShellTrayWnd);
            HBRUSH br = CreateSolidBrush(col);
            RECT listClient = {};
            ::GetClientRect(hList, &listClient);

            // Should this Windows word it differently, every app gets its mark rather than none.
            bool worded = false;
            for (LONG i = 0; i < obtained && !worded; ++i) worded = children[i].vt == VT_I4 && SaysRunning(pAcc, children[i]);

            for (LONG i = 0; i < obtained; ++i)
            {
                if (children[i].vt != VT_I4 || IsSpacer(pAcc, children[i])) continue;
                if (worded && !SaysRunning(pAcc, children[i])) continue;
                VARIANT stateVar;
                VariantInit(&stateVar);
                pAcc->get_accState(children[i], &stateVar);
                LONG st = (stateVar.vt == VT_I4) ? stateVar.lVal : 0;
                VariantClear(&stateVar);

                LONG x = 0, y = 0, w = 0, h = 0;
                if (FAILED(pAcc->accLocation(&x, &y, &w, &h, children[i])) || w < 12 || h < 12) continue;

                POINT pt1 = { x, y };
                POINT pt2 = { x + w, y + h };
                ScreenToClient(hList, &pt1);
                ScreenToClient(hList, &pt2);
                bool active = (st & (STATE_SYSTEM_PRESSED | STATE_SYSTEM_FOCUSED | STATE_SYSTEM_CHECKED | STATE_SYSTEM_SELECTED)) != 0;

                RECT ind = {};
                int barThick = 3;
                int halfSpan = (g_Cfg.indicatorStyle == MEOMAYBE_INDICATOR_DOT) ? 3 : (active ? 10 : 5);
                if (horiz)
                {
                    int cx = (pt1.x + pt2.x) / 2;
                    ind.left = cx - halfSpan;
                    ind.right = cx + halfSpan;
                    ind.top = isBottom ? (pt2.y - barThick - 1) : (pt1.y + 1);
                    ind.bottom = ind.top + barThick;
                }
                else
                {
                    int cy = (pt1.y + pt2.y) / 2;
                    ind.top = cy - halfSpan;
                    ind.bottom = cy + halfSpan;
                    ind.left = isRight ? (pt2.x - barThick - 1) : (pt1.x + 1);
                    ind.right = ind.left + barThick;
                }

                if (ind.right > listClient.left && ind.left < listClient.right &&
                    ind.bottom > listClient.top && ind.top < listClient.bottom)
                {
                    FillRect(hdc, &ind, br);
                }
            }
            DeleteObject(br);
            ReleaseDC(hList, hdc);
        }
    }
    for (LONG i = 0; i < count; ++i) VariantClear(&children[i]);
    delete[] children;
    pAcc->Release();
}

static LRESULT CALLBACK SubclassTaskListProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassTaskListProc, SUBCLASS_ID_MAIN);
        g_SubclassedTaskList.erase(hWnd);
        if (g_TaskListHwnd == hWnd) g_TaskListHwnd = nullptr;
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && (uMsg == WM_PAINT || uMsg == WM_PRINT || uMsg == WM_PRINTCLIENT))
    {
        g_InTaskListPaint++;
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        g_InTaskListPaint--;
        if (uMsg == WM_PAINT && g_Cfg.indicatorStyle != MEOMAYBE_INDICATOR_DEFAULT)
        {
            WipeNativeIndicators(hWnd);
            PaintCustomIndicators(hWnd);
        }
        return res;
    }
    if (!g_Unloading && g_Enabled && g_HasValidCfg &&
        (uMsg == WM_SIZE || uMsg == WM_WINDOWPOSCHANGED ||
         uMsg == TB_INSERTBUTTONA || uMsg == TB_INSERTBUTTONW || uMsg == TB_DELETEBUTTON))
    {
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        ArmSpanCheckTimer();
        return res;
    }
    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static LRESULT CALLBACK SubclassTrayNotifyProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;
    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassTrayNotifyProc, SUBCLASS_ID_MAIN);
        g_SubclassedNotify.erase(hWnd);
        g_PinnedPos.erase(hWnd);
        return DefSubclassProc(hWnd, uMsg, wParam, lParam);
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && uMsg == WM_WINDOWPOSCHANGING && !g_InInternalMove)
    {
        auto itPin = g_PinnedPos.find(hWnd);
        if (itPin != g_PinnedPos.end())
        {
            WINDOWPOS* pPos = reinterpret_cast<WINDOWPOS*>(lParam);
            pPos->x = itPin->second.x;
            pPos->y = itPin->second.y;
            pPos->hwndInsertAfter = HWND_TOP;
            pPos->flags &= ~(SWP_NOMOVE | SWP_NOZORDER);
        }
    }

    if (!g_Unloading && uMsg == WM_PARENTNOTIFY && LOWORD(wParam) == WM_CREATE)
    {
        HWND child = reinterpret_cast<HWND>(lParam);
        if (child && IsWindow(child))
        {
            RecordChildIfNew(child, g_ShellTrayWnd);
            auto it = g_SavedChildren.find(child);
            if (it != g_SavedChildren.end() && it->second.group != EG_NONE)
            {
                if (g_SubclassedButton.insert(child).second)
                {
                    SetWindowSubclass(child, SubclassButtonProc, SUBCLASS_ID_MAIN, 0);
                }
                if (g_Enabled && !IsGroupVisible(it->second.group))
                {
                    ShowWindow(child, SW_HIDE);
                }
            }
        }
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg && !g_InInternalMove &&
        (uMsg == WM_SIZE || uMsg == WM_WINDOWPOSCHANGED))
    {
        LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
        ArmSpanCheckTimer();
        return res;
    }

    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

static LRESULT CALLBACK SubclassShellTrayProc(HWND hWnd, UINT uMsg, WPARAM wParam, LPARAM lParam, UINT_PTR uIdSubclass, DWORD_PTR dwRefData)
{
    (void)uIdSubclass;
    (void)dwRefData;

    if (uMsg == g_MsgSync)
    {
        ApplySyncFromSharedState(true);
        return 1;
    }
    if (uMsg == g_MsgLiveEdit)
    {
        ApplySyncFromSharedState(true);
        RedrawWindow(hWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_NOERASE);
        return 1;
    }
    if (uMsg == g_MsgPaint)
    {
        if (g_Enabled && g_HasValidCfg && !g_Cfg.isFullscreen && g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
        {
            SyncSurfaceDibFromShared();
            RedrawWindow(hWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_NOERASE);
        }
        return 1;
    }
    if (uMsg == g_MsgUnhook)
    {
        DoUnhookAndRestore();
        return 1;
    }
    if (uMsg == WM_MOUSEMOVE && g_Enabled && g_HasValidCfg && (g_Cfg.cursorSpotlight != 0 || g_Header.liveEditActive != 0))
    {
        if (!g_TrackingMouse)
        {
            TRACKMOUSEEVENT tme = {};
            tme.cbSize = sizeof(tme);
            tme.dwFlags = TME_LEAVE;
            tme.hwndTrack = hWnd;
            if (TrackMouseEvent(&tme)) g_TrackingMouse = true;
        }
        int mx = static_cast<int>(static_cast<short>(LOWORD(lParam)));
        int my = static_cast<int>(static_cast<short>(HIWORD(lParam)));
        MeomaybeSafeWriteSlotCursor(g_pSlot, 1, mx, my);
        if (g_Cfg.cursorSpotlight != 0 && g_Header.engineNotifyHwnd != 0)
        {
            PostMessageW(reinterpret_cast<HWND>(static_cast<uintptr_t>(g_Header.engineNotifyHwnd)), g_MsgNotifyEngine, MEOMAYBE_NOTIFY_CURSOR_UPDATE, static_cast<LPARAM>(g_SlotIndex));
        }
        if (g_Header.liveEditActive != 0 && g_DragCluster >= 0)
        {
            bool horiz = IsTaskbarHorizontal(hWnd);
            int curPos = horiz ? mx : my;
            int delta = curPos - g_DragStartPos;
            int newOff = ClampInt(g_DragOrigOffset + delta, -1200, 1200);
            g_LiveEditDirtySeq++;
            MeomaybeSafeWriteSlotDraggedCluster(g_pSlot, g_DragCluster, g_Cfg.clusterAnchor[g_DragCluster], newOff, g_LiveEditDirtySeq);
            if (g_Header.engineNotifyHwnd != 0)
            {
                PostMessageW(reinterpret_cast<HWND>(static_cast<uintptr_t>(g_Header.engineNotifyHwnd)), g_MsgNotifyEngine, MEOMAYBE_NOTIFY_CLUSTER_MOVED, static_cast<LPARAM>(g_SlotIndex));
            }
            InvalidateRect(hWnd, nullptr, FALSE);
            return 0;
        }
    }
    if (uMsg == WM_MOUSELEAVE)
    {
        g_TrackingMouse = false;
        MeomaybeSafeWriteSlotCursor(g_pSlot, 0, -1, -1);
        if (g_Cfg.cursorSpotlight != 0 && g_Header.engineNotifyHwnd != 0)
        {
            PostMessageW(reinterpret_cast<HWND>(static_cast<uintptr_t>(g_Header.engineNotifyHwnd)), g_MsgNotifyEngine, MEOMAYBE_NOTIFY_CURSOR_UPDATE, static_cast<LPARAM>(g_SlotIndex));
        }
    }
    if (g_Header.liveEditActive != 0)
    {
        if (uMsg == WM_LBUTTONDOWN)
        {
            int mx = static_cast<int>(static_cast<short>(LOWORD(lParam)));
            int my = static_cast<int>(static_cast<short>(HIWORD(lParam)));
            bool horiz = IsTaskbarHorizontal(hWnd);
            int pos = horiz ? mx : my;
            int cnt = ClampInt(g_Cfg.outIslandCount, 0, 4);
            for (int i = 0; i < cnt; ++i)
            {
                int x1 = g_Cfg.outIslands[i * 4 + 0];
                int y1 = g_Cfg.outIslands[i * 4 + 1];
                int x2 = g_Cfg.outIslands[i * 4 + 2];
                int y2 = g_Cfg.outIslands[i * 4 + 3];
                if (mx >= x1 && mx <= x2 && my >= y1 && my <= y2)
                {
                    g_DragCluster = (cnt == 3 && i == 2) ? MEOMAYBE_CLUSTER_TRAY : ClampInt(i, 0, 3);
                    g_DragStartPos = pos;
                    g_DragOrigOffset = g_Cfg.clusterOffset[g_DragCluster];
                    SetCapture(hWnd);
                    return 0;
                }
            }
        }
        else if (uMsg == WM_LBUTTONUP || uMsg == WM_CAPTURECHANGED)
        {
            if (g_DragCluster >= 0)
            {
                g_DragCluster = -1;
                if (uMsg == WM_LBUTTONUP) ReleaseCapture();
                return 0;
            }
        }
        else if (uMsg == WM_KEYDOWN && wParam == VK_ESCAPE)
        {
            g_DragCluster = -1;
            if (g_Header.engineNotifyHwnd != 0)
            {
                PostMessageW(reinterpret_cast<HWND>(static_cast<uintptr_t>(g_Header.engineNotifyHwnd)), g_MsgNotifyEngine, MEOMAYBE_NOTIFY_LIVEEDIT_EXIT, static_cast<LPARAM>(g_SlotIndex));
            }
            return 0;
        }
    }
    if (uMsg == WM_TIMER && wParam == TIMER_ENGINE_WATCHDOG)
    {
        if (g_hEngineProc && WaitForSingleObject(g_hEngineProc, 0) == WAIT_OBJECT_0)
        {
            DoUnhookAndRestore();
        }
        return 0;
    }
    if (uMsg == WM_TIMER && wParam == MEOMAYBE_TIMER_SPAN_CHECK)
    {
        KillTimer(hWnd, MEOMAYBE_TIMER_SPAN_CHECK);
        if (!g_Unloading && g_Enabled && g_HasValidCfg)
        {
            int prevOff = g_LastTaskListOffset;
            ComputeAndApplyNativeLayout(false, nullptr);
            // A tray that lost an icon leaves its old clock behind on a picture that does not move.
            static int shownRightGroupW = 0;
            if (g_CachedRightGroupW != shownRightGroupW)
            {
                shownRightGroupW = g_CachedRightGroupW;
                RedrawWindow(hWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE);
            }
            if (g_IconsMisplaced) g_MisplacedTries++;
            if (g_LastTaskListOffset != prevOff || g_IconsMisplaced)
            {
                TriggerTaskListRelayout();
                RedrawWindow(hWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE);
            }
        }
        return 0;
    }

    if (uMsg == WM_PARENTNOTIFY && LOWORD(wParam) == WM_CREATE && !g_Unloading)
    {
        HWND child = reinterpret_cast<HWND>(lParam);
        if (child && IsWindow(child))
        {
            ScanAndAttachAll(hWnd);
            if (g_Enabled && g_HasValidCfg)
            {
                EnforceVisibilityOnAllSaved();
                ComputeAndApplyNativeLayout(true, nullptr);
            }
        }
    }

    if (!g_Unloading && g_Enabled && g_HasValidCfg)
    {
        if (uMsg == WM_ERASEBKGND && !g_Cfg.isFullscreen && g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
        {
            return 1;
        }
        if (uMsg == WM_PAINT && !g_Cfg.isFullscreen && g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
        {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hWnd, &ps);
            PaintSurfaceRect(hdc, ps.rcPaint);
            EndPaint(hWnd, &ps);
            return 0;
        }
        if (uMsg == WM_PRINTCLIENT && !g_Cfg.isFullscreen && g_Cfg.paintMode != MEOMAYBE_PAINT_NONE)
        {
            RECT rc = {};
            ::GetClientRect(hWnd, &rc);
            PaintSurfaceRect(reinterpret_cast<HDC>(wParam), rc);
            return 0;
        }
        if (uMsg == WM_SETTINGCHANGE && g_InRelayout)
        {
            return DefSubclassProc(hWnd, uMsg, wParam, lParam);
        }
        if (uMsg == WM_DWMCOLORIZATIONCOLORCHANGED || uMsg == WM_SETTINGCHANGE || uMsg == WM_THEMECHANGED || uMsg == 0x5CB || uMsg == 0x5BB)
        {
            LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
            ApplyAccentNow(hWnd);
            EnforceVisibilityOnAllSaved();
            ComputeAndApplyNativeLayout(true, nullptr);
            InvalidateRect(hWnd, nullptr, TRUE);
            return res;
        }
        if (uMsg == WM_SIZE || uMsg == WM_DISPLAYCHANGE)
        {
            LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
            ComputeAndApplyNativeLayout(true, nullptr);
            return res;
        }
        if ((g_MsgShellHook != 0 && uMsg == g_MsgShellHook &&
             (wParam == HSHELL_WINDOWCREATED || wParam == HSHELL_WINDOWDESTROYED || wParam == HSHELL_REDRAW)) ||
            (!g_InInternalMove && uMsg == WM_WINDOWPOSCHANGED) ||
            uMsg == TB_INSERTBUTTONA || uMsg == TB_INSERTBUTTONW || uMsg == TB_DELETEBUTTON)
        {
            LRESULT res = DefSubclassProc(hWnd, uMsg, wParam, lParam);
            ArmSpanCheckTimer();
            return res;
        }
    }

    if (uMsg == WM_NCDESTROY)
    {
        RemoveWindowSubclass(hWnd, SubclassShellTrayProc, SUBCLASS_ID_MAIN);
        g_SubclassedMain.erase(hWnd);
        g_PinnedPos.clear();
        g_SavedChildren.clear();
        if (g_ShellTrayWnd == hWnd)
        {
            g_ShellTrayWnd = nullptr;
        }
    }

    return DefSubclassProc(hWnd, uMsg, wParam, lParam);
}

// ============================================================================
// Child Discovery & Subclass Attachment
// ============================================================================

static BOOL CALLBACK EnumChildAttachProc(HWND h, LPARAM lParam)
{
    HWND rootTray = reinterpret_cast<HWND>(lParam);
    if (!h || !IsWindow(h)) return TRUE;

    RecordChildIfNew(h, rootTray);
    HWND parent = GetParent(h);

    if (IsClassName(h, L"ReBarWindow32") && parent == rootTray)
    {
        g_RebarHwnd = h;
        if (g_SubclassedRebar.insert(h).second)
        {
            SetWindowSubclass(h, SubclassRebarProc, SUBCLASS_ID_MAIN, 0);
        }
    }
    else if (IsClassName(h, L"MSTaskSwWClass"))
    {
        g_TaskSwHwnd = h;
        if (g_SubclassedTaskSw.insert(h).second)
        {
            SetWindowSubclass(h, SubclassTaskSwProc, SUBCLASS_ID_MAIN, 0);
        }
    }
    else if (IsClassName(h, L"MSTaskListWClass"))
    {
        g_TaskListHwnd = h;
        if (g_SubclassedTaskList.insert(h).second)
        {
            SetWindowSubclass(h, SubclassTaskListProc, SUBCLASS_ID_MAIN, 0);
        }
    }
    else if (IsClassName(h, L"TrayNotifyWnd") && parent == rootTray)
    {
        g_TrayNotifyHwnd = h;
        if (g_SubclassedNotify.insert(h).second)
        {
            SetWindowSubclass(h, SubclassTrayNotifyProc, SUBCLASS_ID_MAIN, 0);
        }
    }
    else if (parent == rootTray)
    {
        auto it = g_SavedChildren.find(h);
        if (it != g_SavedChildren.end() &&
            (it->second.group == EG_START ||
             it->second.group == EG_SEARCH ||
             it->second.group == EG_TASKVIEW ||
             it->second.group == EG_WEATHER))
        {
            if (it->second.group == EG_START || it->second.group == EG_SEARCH || it->second.group == EG_TASKVIEW)
            {
                g_SubclassedButton.insert(h);
            }
            if (g_SubclassedDirect.insert(h).second)
            {
                SetWindowSubclass(h, SubclassDirectChildProc, SUBCLASS_ID_MAIN, 0);
            }
        }
    }
    else if (parent && IsClassName(parent, L"TrayNotifyWnd"))
    {
        auto it = g_SavedChildren.find(h);
        if (it != g_SavedChildren.end() && it->second.group != EG_NONE)
        {
            if (g_SubclassedButton.insert(h).second)
            {
                SetWindowSubclass(h, SubclassButtonProc, SUBCLASS_ID_MAIN, 0);
            }
        }
    }

    return TRUE;
}

static void ScanAndAttachAll(HWND hwndTray)
{
    if (!hwndTray || !IsWindow(hwndTray)) return;
    g_ShellTrayWnd = hwndTray;
    if (g_SubclassedMain.insert(hwndTray).second)
    {
        SetWindowSubclass(hwndTray, SubclassShellTrayProc, SUBCLASS_ID_MAIN, 0);
    }
    EnumChildWindows(hwndTray, EnumChildAttachProc, reinterpret_cast<LPARAM>(hwndTray));
}

// ============================================================================
// Sync & Clean Unhook / Full Windows 10 Taskbar Restore
// ============================================================================

static void ApplySyncFromSharedState(bool allowLayoutUpdate)
{
    if (!g_pHeader || !g_ShellTrayWnd || !IsWindow(g_ShellTrayWnd)) return;

    if (!SafeCopySharedState(&g_Cfg)) return;
    g_HasValidCfg = true;

    g_Enabled = (g_Cfg.enabled != 0);
    if (!g_Enabled)
    {
        KillTimer(g_ShellTrayWnd, MEOMAYBE_TIMER_SPAN_CHECK);
        g_PinnedPos.clear();
        ApplyAccentNow(g_ShellTrayWnd);
        if (g_HasCustomRegion)
        {
            SetWindowRgn(g_ShellTrayWnd, nullptr, FALSE);
            g_HasCustomRegion = false;
        }
        for (auto it = g_SavedChildren.begin(); it != g_SavedChildren.end(); ++it)
        {
            HWND h = it->first;
            if (!h || !IsWindow(h)) continue;
            // Respect user's original Windows visibility; NEVER force-show elements that started hidden!
            if (it->second.initialVis)
            {
                ShowWindow(h, SW_SHOW);
            }
        }
        TriggerTaskListRelayout();
        RedrawWindow(g_ShellTrayWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE | RDW_FRAME);
        return;
    }

    ScanAndAttachAll(g_ShellTrayWnd);
    EnforceVisibilityOnAllSaved();
    if (allowLayoutUpdate)
    {
        ComputeAndApplyNativeLayout(true, nullptr);
        TriggerTaskListRelayout();
    }
    ApplyAccentNow(g_ShellTrayWnd);
    SyncSurfaceDibFromShared();
    RedrawWindow(g_ShellTrayWnd, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE);
}

static DWORD WINAPI DelayedUnloadThread(LPVOID param)
{
    (void)param;
    Sleep(80);
    int waited = 0;
    // Wait up to 2000ms for in-flight IAT hook calls to drain
    while (g_ActiveHookCalls > 0 && waited < 200)
    {
        Sleep(10);
        waited++;
    }
    if (g_ActiveHookCalls > 0)
    {
        // Safety first: NEVER VirtualFree trampolines or unload module while a thread is still inside!
        return 0;
    }
    if (g_IatPool)
    {
        bool anyLive = false;
        for (int i = 0; i < g_IatCount; ++i)
        {
            if (InterlockedCompareExchange(&g_IatPool[i].active, 0, 0) != 0)
            {
                anyLive = true;
                break;
            }
        }
        if (!anyLive)
        {
            VirtualFree(g_IatPool, 0, MEM_RELEASE);
            g_IatPool = nullptr;
            g_IatCount = 0;
        }
    }
    if (g_hSelfModule)
    {
        HMODULE mod = g_hSelfModule;
        g_hSelfModule = nullptr;
        FreeLibraryAndExitThread(mod, 0);
    }
    return 0;
}

static void DoUnhookAndRestore()
{
    if (InterlockedExchange(&g_Unloading, 1) != 0) return;

    g_Enabled = false;
    g_HasValidCfg = false;

    HWND hTray = g_ShellTrayWnd;
    if (hTray && IsWindow(hTray))
    {
        KillTimer(hTray, TIMER_ENGINE_WATCHDOG);
        KillTimer(hTray, MEOMAYBE_TIMER_SPAN_CHECK);
    }

    // 1. Restore all IAT hooks first
    bool allIatRestored = true;
    allIatRestored = ClearIatHook(g_HookSHFillRectClr) && allIatRestored;
    allIatRestored = ClearIatHook(g_HookSWCA) && allIatRestored;
    allIatRestored = ClearIatHook(g_HookGetClientRect) && allIatRestored;
    allIatRestored = ClearIatHook(g_HookStretchDIBits) && allIatRestored;
    g_HookSHFillRectClr = nullptr;
    g_HookSWCA = nullptr;
    g_HookGetClientRect = nullptr;
    g_HookStretchDIBits = nullptr;

    // 2. Remove all window subclasses
    for (HWND h : g_SubclassedDirect)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassDirectChildProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedButton)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassButtonProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedNotify)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassTrayNotifyProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedRebar)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassRebarProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedTaskSw)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassTaskSwProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedTaskList)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassTaskListProc, SUBCLASS_ID_MAIN);
    }
    for (HWND h : g_SubclassedMain)
    {
        if (IsWindow(h)) RemoveWindowSubclass(h, SubclassShellTrayProc, SUBCLASS_ID_MAIN);
    }
    g_SubclassedDirect.clear();
    g_SubclassedButton.clear();
    g_SubclassedNotify.clear();
    g_SubclassedRebar.clear();
    g_SubclassedTaskSw.clear();
    g_SubclassedTaskList.clear();
    g_SubclassedMain.clear();

    // 3. Restore original taskbar region, composition, element visibility & positions
    if (hTray && IsWindow(hTray))
    {
        SetWindowRgn(hTray, nullptr, FALSE);
        g_HasCustomRegion = false;

        MARGINS m = { 0, 0, 0, 0 };
        DwmExtendFrameIntoClientArea(hTray, &m);

        // Restore element visibility strictly respecting original Windows state
        for (auto it = g_SavedChildren.begin(); it != g_SavedChildren.end(); ++it)
        {
            HWND h = it->first;
            if (!h || !IsWindow(h)) continue;
            if (it->second.initialVis)
            {
                ShowWindow(h, SW_SHOW);
            }
        }

        // Restore original direct-child positions
        g_InInternalMove = true;
        for (auto it = g_SavedChildren.begin(); it != g_SavedChildren.end(); ++it)
        {
            HWND h = it->first;
            if (!h || !IsWindow(h) || !it->second.hasOriginalRect) continue;
            if (GetParent(h) != hTray) continue;
            if (it->second.group == EG_START || it->second.group == EG_SEARCH ||
                it->second.group == EG_TASKVIEW || it->second.group == EG_WEATHER ||
                h == g_TrayNotifyHwnd)
            {
                SetWindowPos(
                    h, nullptr,
                    HomeLeft(h, it->second),
                    it->second.origLocalRect.top,
                    0, 0,
                    SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
            }
        }
        if (g_TaskListHwnd && IsWindow(g_TaskListHwnd))
        {
            SetWindowPos(g_TaskListHwnd, nullptr, 0, 0, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOSENDCHANGING);
            TriggerTaskListRelayout();
        }
        g_InInternalMove = false;

        PostMessageW(hTray, WM_DWMCOMPOSITIONCHANGED, 1, 0);
        SendNotifyMessageW(HWND_BROADCAST, WM_SETTINGCHANGE, 0, reinterpret_cast<LPARAM>(L"TraySettings"));
        RedrawWindow(hTray, nullptr, nullptr, RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_ERASE | RDW_FRAME);
    }

    SafeWriteHookActive(0);

    ReleaseSurfaceDib();
    g_PinnedPos.clear();
    g_SavedChildren.clear();

    if (g_pSurface) { UnmapViewOfFile(g_pSurface); g_pSurface = nullptr; }
    if (g_hSurfaceMap) { CloseHandle(g_hSurfaceMap); g_hSurfaceMap = nullptr; }
    g_MappedSurfGen = 0;
    g_MappedSurfBytes = 0;
    g_pSlot = nullptr;
    g_pHeader = nullptr;
    if (g_pStateRaw) { UnmapViewOfFile(g_pStateRaw); g_pStateRaw = nullptr; }
    if (g_hStateMap) { CloseHandle(g_hStateMap); g_hStateMap = nullptr; }
    if (g_hEngineProc) { CloseHandle(g_hEngineProc); g_hEngineProc = nullptr; }

    if (allIatRestored && g_hSelfModule)
    {
        HANDLE hThread = CreateThread(nullptr, 0, DelayedUnloadThread, nullptr, 0, nullptr);
        if (hThread) CloseHandle(hThread);
    }
}

// ============================================================================
// Hook Initialization on explorer.exe Taskbar Thread
// ============================================================================

static void InitializeOnTaskbarThread(HWND hwndTray, DWORD enginePid)
{
    if (InterlockedCompareExchange(&g_Initialized, 1, 0) != 0)
    {
        // Refresh watchdog handle when a new engine instance attaches quickly
        if (enginePid != 0)
        {
            if (g_hEngineProc) { CloseHandle(g_hEngineProc); g_hEngineProc = nullptr; }
            g_hEngineProc = OpenProcess(SYNCHRONIZE, FALSE, enginePid);
        }
        ApplySyncFromSharedState(true);
        HANDLE hReady = OpenEventW(EVENT_MODIFY_STATE, FALSE, MEOMAYBE_READY_EVENT_NAME);
        if (hReady) { SetEvent(hReady); CloseHandle(hReady); }
        return;
    }

    if (!IsSupportedWin10Build())
    {
        g_hStateMap = OpenFileMappingW(FILE_MAP_ALL_ACCESS, FALSE, MEOMAYBE_SHM_STATE_NAME);
        if (g_hStateMap)
        {
            uint32_t totalBytes = static_cast<uint32_t>(sizeof(MeomaybeSharedHeaderV5) + MEOMAYBE_MAX_MONITORS * sizeof(MeomaybeMonitorSlotV5));
            g_pStateRaw = static_cast<uint8_t*>(MapViewOfFile(g_hStateMap, FILE_MAP_ALL_ACCESS, 0, 0, totalBytes));
            if (g_pStateRaw)
            {
                g_pHeader = reinterpret_cast<MeomaybeSharedHeaderV5*>(g_pStateRaw);
                g_pSlot = MeomaybeGetSlotPtr(g_pStateRaw, g_pHeader->headerSize, g_pHeader->slotSize, g_pHeader->totalSize, 0);
                SafeWriteHookActive(2);
                UnmapViewOfFile(g_pStateRaw);
                g_pStateRaw = nullptr;
                g_pHeader = nullptr;
                g_pSlot = nullptr;
            }
            CloseHandle(g_hStateMap);
            g_hStateMap = nullptr;
        }
        HANDLE hReady = OpenEventW(EVENT_MODIFY_STATE, FALSE, MEOMAYBE_READY_EVENT_NAME);
        if (hReady) { SetEvent(hReady); CloseHandle(hReady); }
        return;
    }

    g_TaskbarThreadId = GetCurrentThreadId();
    g_ShellTrayWnd = hwndTray;

    GetModuleHandleExW(
        GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS,
        reinterpret_cast<LPCWSTR>(InitializeOnTaskbarThread),
        &g_hSelfModule);

    if (enginePid != 0)
    {
        g_hEngineProc = OpenProcess(SYNCHRONIZE, FALSE, enginePid);
    }

    uint32_t totalBytes = static_cast<uint32_t>(sizeof(MeomaybeSharedHeaderV5) + MEOMAYBE_MAX_MONITORS * sizeof(MeomaybeMonitorSlotV5));
    g_hStateMap = OpenFileMappingW(FILE_MAP_ALL_ACCESS, FALSE, MEOMAYBE_SHM_STATE_NAME);
    if (g_hStateMap)
    {
        g_pStateRaw = static_cast<uint8_t*>(MapViewOfFile(g_hStateMap, FILE_MAP_ALL_ACCESS, 0, 0, totalBytes));
        if (g_pStateRaw)
        {
            g_pHeader = reinterpret_cast<MeomaybeSharedHeaderV5*>(g_pStateRaw);
            MeomaybeSharedHeaderV5 hdr = {};
            if (!MeomaybeSafeReadHeader(g_pHeader, &hdr))
            {
                UnmapViewOfFile(g_pStateRaw);
                g_pStateRaw = nullptr;
                g_pHeader = nullptr;
                CloseHandle(g_hStateMap);
                g_hStateMap = nullptr;
                HANDLE hReadyBad = OpenEventW(EVENT_MODIFY_STATE, FALSE, MEOMAYBE_READY_EVENT_NAME);
                if (hReadyBad) { SetEvent(hReadyBad); CloseHandle(hReadyBad); }
                return;
            }
            g_Header = hdr;
            g_pSlot = MeomaybeGetSlotPtr(g_pStateRaw, hdr.headerSize, hdr.slotSize, hdr.totalSize, 0);
        }
    }

    // Resolve real Win32 functions BEFORE hooking IAT
    HMODULE hUser32 = GetModuleHandleW(L"user32.dll");
    if (hUser32)
    {
        g_RealSWCA = reinterpret_cast<PFN_SetWindowCompositionAttribute>(GetProcAddress(hUser32, "SetWindowCompositionAttribute"));
    }
    HMODULE hShlwapi = GetModuleHandleW(L"shlwapi.dll");
    if (!hShlwapi) hShlwapi = LoadLibraryW(L"shlwapi.dll");
    if (hShlwapi)
    {
        g_RealSHFillRectClr = reinterpret_cast<PFN_SHFillRectClr>(GetProcAddress(hShlwapi, MAKEINTRESOURCEA(197)));
    }

    // Install IAT hooks into explorer.exe (regular + delay-load imports verified by dumpbin)
    HMODULE hExplorer = GetModuleHandleW(nullptr);
    g_HookSHFillRectClr = SetIatHook(hExplorer, "api-ms-win-shlwapi-winrt-storage-l1-1-1.dll", MAKEINTRESOURCEA(197), reinterpret_cast<void*>(Hooked_SHFillRectClr));
    if (!g_HookSHFillRectClr)
    {
        g_HookSHFillRectClr = SetIatHook(hExplorer, "shlwapi.dll", MAKEINTRESOURCEA(197), reinterpret_cast<void*>(Hooked_SHFillRectClr));
    }

    g_HookSWCA = SetIatHook(hExplorer, "USER32.dll", "SetWindowCompositionAttribute", reinterpret_cast<void*>(Hooked_SetWindowCompositionAttribute));

    g_HookGetClientRect = SetIatHook(hExplorer, "ext-ms-win-rtcore-ntuser-window-ext-l1-1-0.dll", "GetClientRect", reinterpret_cast<void*>(Hooked_GetClientRect));
    if (!g_HookGetClientRect)
    {
        g_HookGetClientRect = SetIatHook(hExplorer, "USER32.dll", "GetClientRect", reinterpret_cast<void*>(Hooked_GetClientRect));
    }

    g_HookStretchDIBits = SetIatHook(hExplorer, "ext-ms-win-gdi-draw-l1-1-0.dll", "StretchDIBits", reinterpret_cast<void*>(Hooked_StretchDIBits));
    if (!g_HookStretchDIBits)
    {
        g_HookStretchDIBits = SetIatHook(hExplorer, "GDI32.dll", "StretchDIBits", reinterpret_cast<void*>(Hooked_StretchDIBits));
    }

    ScanAndAttachAll(hwndTray);
    SetTimer(hwndTray, TIMER_ENGINE_WATCHDOG, 1000, nullptr);

    SafeWriteHookActive(1);

    ApplySyncFromSharedState(true);

    HANDLE hReady = OpenEventW(EVENT_MODIFY_STATE, FALSE, MEOMAYBE_READY_EVENT_NAME);
    if (hReady) { SetEvent(hReady); CloseHandle(hReady); }
}

// ============================================================================
// Exported WH_GETMESSAGE Bootstrap Hook & DllMain
// ============================================================================

extern "C" __declspec(dllexport) LRESULT CALLBACK MeomaybeGetMsgProc(int code, WPARAM wParam, LPARAM lParam)
{
    if (code == HC_ACTION && lParam)
    {
        MSG* msg = reinterpret_cast<MSG*>(lParam);
        EnsureWindowMessagesRegistered();
        if (msg->message == g_MsgInit)
        {
            DWORD protoVer = static_cast<DWORD>(msg->lParam);
            if (protoVer != 0 && protoVer != MEOMAYBE_VERSION)
            {
                return CallNextHookEx(nullptr, code, wParam, lParam);
            }
            HWND hTray = FindWindowW(L"Shell_TrayWnd", nullptr);
            if (hTray && GetWindowThreadProcessId(hTray, nullptr) == GetCurrentThreadId())
            {
                InitializeOnTaskbarThread(hTray, static_cast<DWORD>(msg->wParam));
            }
            else
            {
                HWND hSec = FindWindowExW(nullptr, nullptr, L"Shell_SecondaryTrayWnd", nullptr);
                while (hSec)
                {
                    if (GetWindowThreadProcessId(hSec, nullptr) == GetCurrentThreadId())
                    {
                        InitializeOnTaskbarThread(hSec, static_cast<DWORD>(msg->wParam));
                        break;
                    }
                    hSec = FindWindowExW(nullptr, hSec, L"Shell_SecondaryTrayWnd", nullptr);
                }
            }
        }
    }
    return CallNextHookEx(nullptr, code, wParam, lParam);
}

BOOL APIENTRY DllMain(HMODULE hModule, DWORD ul_reason_for_call, LPVOID lpReserved)
{
    (void)lpReserved;
    if (ul_reason_for_call == DLL_PROCESS_ATTACH)
    {
        // Keep DllMain loader-lock safe: NO user32 RegisterWindowMessageW calls here!
        DisableThreadLibraryCalls(hModule);
    }
    return TRUE;
}
