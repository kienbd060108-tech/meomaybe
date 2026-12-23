#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>

#include "shared_protocol.h"

// Exported protocol layout reflection for C# --self-test parity verification (ADR-0003)
extern "C" __declspec(dllexport) int __stdcall MeomaybeGetProtocolInfo(uint32_t* outBuf, int maxCount)
{
    if (!outBuf || maxCount < 16) return 0;
    outBuf[0] = MEOMAYBE_VERSION;
    outBuf[1] = static_cast<uint32_t>(sizeof(MeomaybeSharedHeaderV5));
    outBuf[2] = static_cast<uint32_t>(sizeof(MeomaybeMonitorSlotV5));
    outBuf[3] = static_cast<uint32_t>(offsetof(MeomaybeSharedHeaderV5, magic));
    outBuf[4] = static_cast<uint32_t>(offsetof(MeomaybeSharedHeaderV5, protoVersion));
    outBuf[5] = static_cast<uint32_t>(offsetof(MeomaybeSharedHeaderV5, engineNotifyHwnd));
    outBuf[6] = static_cast<uint32_t>(offsetof(MeomaybeSharedHeaderV5, liveEditActive));
    outBuf[7] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, trayHwnd));
    outBuf[8] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, edge));
    outBuf[9] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, surfMaxW));
    outBuf[10] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, enabled));
    outBuf[11] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, autoShrink));
    outBuf[12] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, clusterAnchor));
    outBuf[13] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, islandTintAbgr));
    outBuf[14] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, outHookActive));
    outBuf[15] = static_cast<uint32_t>(offsetof(MeomaybeMonitorSlotV5, outDraggedOffset));
    return 16;
}

// Plain-C SEH helpers (no C++ objects with destructors => avoids MSVC C2712)
extern "C" int MeomaybeSafeReadHeader(
    const MeomaybeSharedHeaderV5* src,
    MeomaybeSharedHeaderV5* dst)
{
    if (!src || !dst) return 0;
    __try
    {
        if (src->magic != MEOMAYBE_MAGIC ||
            src->protoVersion != MEOMAYBE_VERSION ||
            src->headerSize != sizeof(MeomaybeSharedHeaderV5) ||
            src->slotSize != sizeof(MeomaybeMonitorSlotV5))
        {
            return 0;
        }
        *dst = *src;
        return 1;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
        return 0;
    }
}

extern "C" int MeomaybeSafeReadSlot(
    const uint8_t* basePtr,
    const MeomaybeSharedHeaderV5* hdr,
    int slotIndex,
    MeomaybeMonitorSlotV5* dst)
{
    if (!basePtr || !hdr || !dst) return 0;
    if (slotIndex < 0 || slotIndex >= MEOMAYBE_MAX_MONITORS) return 0;
    size_t offset = static_cast<size_t>(hdr->headerSize) +
                    static_cast<size_t>(slotIndex) * static_cast<size_t>(hdr->slotSize);
    if (offset + sizeof(MeomaybeMonitorSlotV5) > static_cast<size_t>(hdr->totalSize)) return 0;
    const MeomaybeMonitorSlotV5* src =
        reinterpret_cast<const MeomaybeMonitorSlotV5*>(basePtr + offset);
    __try
    {
        *dst = *src;
        return 1;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
        return 0;
    }
}

extern "C" int MeomaybeSafeCopySurfaceBytes(
    const uint8_t* src,
    void* dst,
    size_t bytes,
    size_t maxBytes)
{
    if (!src || !dst || bytes == 0 || bytes > maxBytes) return 0;
    __try
    {
        memcpy(dst, src, bytes);
        return 1;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
        return 0;
    }
}

extern "C" MeomaybeMonitorSlotV5* MeomaybeGetSlotPtr(
    uint8_t* basePtr,
    uint32_t headerSize,
    uint32_t slotSize,
    uint32_t totalSize,
    int slotIndex)
{
    if (!basePtr || slotIndex < 0 || slotIndex >= MEOMAYBE_MAX_MONITORS) return nullptr;
    size_t offset = static_cast<size_t>(headerSize) +
                    static_cast<size_t>(slotIndex) * static_cast<size_t>(slotSize);
    if (offset + sizeof(MeomaybeMonitorSlotV5) > static_cast<size_t>(totalSize)) return nullptr;
    return reinterpret_cast<MeomaybeMonitorSlotV5*>(basePtr + offset);
}

extern "C" void MeomaybeSafeWriteSlotActive(
    MeomaybeMonitorSlotV5* slot,
    int32_t active)
{
    if (!slot) return;
    __try
    {
        slot->outHookActive = active;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
    }
}

extern "C" void MeomaybeSafeWriteSlotTelemetry(
    MeomaybeMonitorSlotV5* slot,
    int32_t iconsCount,
    int32_t iconsLeft,
    int32_t iconsTop,
    int32_t iconsRight,
    int32_t iconsBottom,
    int32_t leftGroupStart,
    int32_t leftGroupEnd,
    int32_t rightGroupStart,
    int32_t rightGroupEnd,
    int32_t dockStart,
    int32_t dockEnd,
    int32_t islandCount,
    const int32_t* islands16)
{
    if (!slot) return;
    __try
    {
        slot->outIconsCount = iconsCount;
        slot->outIconsLeft = iconsLeft;
        slot->outIconsTop = iconsTop;
        slot->outIconsRight = iconsRight;
        slot->outIconsBottom = iconsBottom;
        slot->outLeftGroupStart = leftGroupStart;
        slot->outLeftGroupEnd = leftGroupEnd;
        slot->outRightGroupStart = rightGroupStart;
        slot->outRightGroupEnd = rightGroupEnd;
        slot->outDockStart = dockStart;
        slot->outDockEnd = dockEnd;
        slot->outIslandCount = islandCount;
        if (islands16)
        {
            for (int i = 0; i < islandCount * 4 && i < 16; ++i)
            {
                slot->outIslands[i] = islands16[i];
            }
        }
        slot->outHookActive = 1;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
    }
}

extern "C" void MeomaybeSafeWriteSlotCursor(
    MeomaybeMonitorSlotV5* slot,
    int32_t inside,
    int32_t x,
    int32_t y)
{
    if (!slot) return;
    __try
    {
        slot->outCursorInside = inside;
        slot->outCursorX = x;
        slot->outCursorY = y;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
    }
}

extern "C" void MeomaybeSafeWriteSlotDraggedCluster(
    MeomaybeMonitorSlotV5* slot,
    int32_t clusterIdx,
    int32_t anchor,
    int32_t offsetDip,
    uint32_t dirtySeq)
{
    if (!slot) return;
    __try
    {
        slot->outDraggedCluster = clusterIdx;
        slot->outDraggedAnchor = anchor;
        slot->outDraggedOffset = offsetDip;
        slot->outLiveEditDirtySeq = dirtySeq;
    }
    __except (EXCEPTION_EXECUTE_HANDLER)
    {
    }
}
