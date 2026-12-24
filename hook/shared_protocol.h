#pragma once
#include <stdint.h>
#include <stddef.h>

#define MEOMAYBE_MAGIC 0x4D454F35u // 'MEO5'
#define MEOMAYBE_VERSION 5u
#define MEOMAYBE_MAX_MONITORS 8

#define MEOMAYBE_SHM_STATE_NAME       L"Local\\MeomaybeTaskbarState_v5"
#define MEOMAYBE_SHM_SURFACE_FMT      L"Local\\MeomaybeTaskbarSurface_v5_%d"
#define MEOMAYBE_READY_EVENT_NAME     L"Local\\MeomaybeHookReady_v5"

#define MEOMAYBE_MSG_INIT_NAME          L"Meomaybe_Taskbar_Init_v5"
#define MEOMAYBE_MSG_SYNC_NAME          L"Meomaybe_Taskbar_Sync_v5"
#define MEOMAYBE_MSG_PAINT_NAME         L"Meomaybe_Taskbar_Paint_v5"
#define MEOMAYBE_MSG_UNHOOK_NAME        L"Meomaybe_Taskbar_Unhook_v5"
#define MEOMAYBE_MSG_LIVEEDIT_NAME      L"Meomaybe_Taskbar_LiveEdit_v5"
#define MEOMAYBE_MSG_NOTIFY_ENGINE_NAME L"Meomaybe_Taskbar_NotifyEngine_v5"

// Dynamic per-slot upper bounds (supports ultrawide 5120px, 2-row @ 150-200% DPI, vertical bars)
#define MEOMAYBE_HORIZ_DEFAULT_MAX_W 5120
#define MEOMAYBE_HORIZ_DEFAULT_MAX_H 192
#define MEOMAYBE_VERT_DEFAULT_MAX_W  192
#define MEOMAYBE_VERT_DEFAULT_MAX_H  2880

// Element visibility bitmask
#define MEOMAYBE_EL_START         (1u << 0)
#define MEOMAYBE_EL_SEARCH        (1u << 1)
#define MEOMAYBE_EL_TASKVIEW      (1u << 2)
#define MEOMAYBE_EL_WEATHER       (1u << 3)
#define MEOMAYBE_EL_TRAY          (1u << 4)
#define MEOMAYBE_EL_CLOCK         (1u << 5)
#define MEOMAYBE_EL_ACTIONCENTER  (1u << 6)
#define MEOMAYBE_EL_SHOWDESKTOP   (1u << 7)

// Edge enum
#define MEOMAYBE_EDGE_BOTTOM 0
#define MEOMAYBE_EDGE_TOP    1
#define MEOMAYBE_EDGE_LEFT   2
#define MEOMAYBE_EDGE_RIGHT  3

// Alignment enum
#define MEOMAYBE_ALIGN_LEFT   0
#define MEOMAYBE_ALIGN_CENTER 1
#define MEOMAYBE_ALIGN_RIGHT  2
#define MEOMAYBE_ALIGN_CUSTOM 3

// Start position enum
#define MEOMAYBE_START_LEFT              0
#define MEOMAYBE_START_CENTER_WITH_ICONS 1

// Bar shape enum
#define MEOMAYBE_SHAPE_FULL         0
#define MEOMAYBE_SHAPE_ROUNDED      1
#define MEOMAYBE_SHAPE_FLOATING     2
#define MEOMAYBE_SHAPE_ISLANDS      3
#define MEOMAYBE_SHAPE_TRIPLE_PILL  4
#define MEOMAYBE_SHAPE_ATTACHED_TOP 5
#define MEOMAYBE_SHAPE_BEVEL        6

// Paint mode enum
#define MEOMAYBE_PAINT_NONE          0
#define MEOMAYBE_PAINT_HOLLOW_BORDER 1
#define MEOMAYBE_PAINT_IMAGE_BLEND   2

// Indicator style enum
#define MEOMAYBE_INDICATOR_DEFAULT   0
#define MEOMAYBE_INDICATOR_UNDERLINE 1
#define MEOMAYBE_INDICATOR_DOT       2
#define MEOMAYBE_INDICATOR_NEON_BAR  3
#define MEOMAYBE_INDICATOR_NONE      4

// Layout mode enum
#define MEOMAYBE_LAYOUT_PRESET 0
#define MEOMAYBE_LAYOUT_FREE   1

// Cluster indices
#define MEOMAYBE_CLUSTER_START   0
#define MEOMAYBE_CLUSTER_APPS    1
#define MEOMAYBE_CLUSTER_WIDGETS 2
#define MEOMAYBE_CLUSTER_TRAY    3
#define MEOMAYBE_CLUSTER_COUNT   4

// Cluster anchor enum
#define MEOMAYBE_ANCHOR_START  0
#define MEOMAYBE_ANCHOR_CENTER 1
#define MEOMAYBE_ANCHOR_END    2

// Cluster flags
#define MEOMAYBE_CLUSTER_FLAG_LOCKED  (1u << 0)
#define MEOMAYBE_CLUSTER_FLAG_VISIBLE (1u << 1)

// Snap point flags
#define MEOMAYBE_SNAP_EDGE     (1u << 0)
#define MEOMAYBE_SNAP_QUARTER  (1u << 1)
#define MEOMAYBE_SNAP_CENTER   (1u << 2)
#define MEOMAYBE_SNAP_NEIGHBOR (1u << 3)

// Header globalFlags
#define MEOMAYBE_GFLAG_PROTECTED_PAUSE (1u << 0)

// NotifyEngine wParam codes
#define MEOMAYBE_NOTIFY_CLUSTER_MOVED 1
#define MEOMAYBE_NOTIFY_LIVEEDIT_EXIT 2
#define MEOMAYBE_NOTIFY_CURSOR_UPDATE 3
#define MEOMAYBE_NOTIFY_ISLANDS_CHANGED 4

#pragma pack(push, 4)
struct MeomaybeSharedHeaderV5
{
    uint32_t magic;
    uint32_t protoVersion;
    uint32_t headerSize;
    uint32_t slotSize;
    uint32_t totalSize;
    uint32_t generation;
    uint32_t seq;
    uint32_t enginePid;

    uint64_t engineNotifyHwnd;

    int32_t monitorCount;
    int32_t liveEditActive;
    int32_t liveEditMonitorSlot;
    int32_t snapEnabled;
    uint32_t snapPointsMask;
    int32_t snapThresholdPx;
    uint32_t globalFlags;
    uint32_t reserved0;
};

struct MeomaybeMonitorSlotV5
{
    // Identity & dynamic surface descriptor
    uint64_t trayHwnd;
    uint32_t monitorKeyHash;
    int32_t edge;
    int32_t isVertical;
    int32_t dpi;
    int32_t surfMaxW;
    int32_t surfMaxH;
    int32_t surfW;
    int32_t surfH;
    uint32_t surfSeq;
    uint32_t surfGeneration;

    // Taskbar core config
    int32_t enabled;
    int32_t isFullscreen;
    int32_t alignment;
    int32_t startPosition;
    int32_t customOffsetX;

    int32_t barShape;
    int32_t cornerRadius;
    int32_t floatingMargin;
    int32_t dockWidthPercent;
    int32_t islandGap;

    uint32_t elementsMask;

    int32_t useNativeDefaultAccent;
    int32_t accentState;
    int32_t accentFlags;
    uint32_t accentAbgr;

    int32_t paintMode;

    // Phase 1 features
    int32_t autoShrink;
    int32_t dockCurrentStart;
    int32_t dockCurrentEnd;
    int32_t indicatorStyle;
    uint32_t indicatorColorAbgr;
    int32_t cursorSpotlight;
    int32_t spotlightRadius;
    int32_t layoutMode;

    // 4 clusters: start, apps, widgetsNews, tray
    int32_t clusterAnchor[MEOMAYBE_CLUSTER_COUNT];
    int32_t clusterOffset[MEOMAYBE_CLUSTER_COUNT];
    uint32_t clusterFlags[MEOMAYBE_CLUSTER_COUNT];

    // 4 islands material overrides
    uint32_t islandTintAbgr[4];
    uint32_t islandBorderAbgr[4];
    int32_t islandBorderWidth[4];
    int32_t islandHasOverride[4];

    // Telemetry written back by meomaybe-hook.dll
    int32_t outHookActive;
    int32_t outIconsCount;
    int32_t outIconsLeft;
    int32_t outIconsTop;
    int32_t outIconsRight;
    int32_t outIconsBottom;
    int32_t outLeftGroupStart;
    int32_t outLeftGroupEnd;
    int32_t outRightGroupStart;
    int32_t outRightGroupEnd;
    int32_t outDockStart;
    int32_t outDockEnd;
    int32_t outIslandCount;
    int32_t outIslands[16]; // up to 4 rects: left, top, right, bottom (local to tray HWND)
    int32_t outCursorInside;
    int32_t outCursorX;
    int32_t outCursorY;
    uint32_t outLiveEditDirtySeq;
    int32_t outDraggedCluster;
    int32_t outDraggedAnchor;
    int32_t outDraggedOffset;
};
#pragma pack(pop)

// Exact sizes verified across C++ (MSVC x64) and C# 5 (Marshal.SizeOf)
static_assert(sizeof(MeomaybeSharedHeaderV5) == 72, "MeomaybeSharedHeaderV5 must be 72 bytes");
static_assert(sizeof(MeomaybeMonitorSlotV5) == 400, "MeomaybeMonitorSlotV5 must be 400 bytes");
