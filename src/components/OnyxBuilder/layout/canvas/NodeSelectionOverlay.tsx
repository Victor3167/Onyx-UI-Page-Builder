import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import type { BuilderBlock } from '../../store/types';
import { normalizeLayoutContainerProps } from '../layoutTypes';
import {
  buildCanvasRootFromColumns,
  type CanvasSimulateState,
} from './canvasTypes';
import {
  canMoveCanvasNode,
  findCanvasNodeAncestors,
  getCanvasNodeDisplayLabel,
  isRootCanvasNode,
} from './nodeTreeUtils';

interface NodeSelectionOverlayProps {
  sheetRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  activeBlockId: string | null;
  activeNodeId: string | null;
  activeBlock: BuilderBlock | null;
  simulateState: CanvasSimulateState;
  scale: number;
  panX?: number;
  panY?: number;
  isHidden: boolean;
  isDragging?: boolean;
  onSelectNode: (blockId: string, nodeId: string | null) => void;
  onMoveNodeUp?: (blockId: string, nodeId: string) => void;
  onMoveNodeDown?: (blockId: string, nodeId: string) => void;
  onDuplicateNode?: (blockId: string, nodeId: string) => void;
  onDeleteNode?: (blockId: string, nodeId: string) => void;
}

function positionBoxFromElement(
  box: HTMLDivElement | null,
  targetEl: Element | null,
  overlayRect: DOMRect
): DOMRect | null {
  if (!box) return null;
  if (!targetEl) {
    box.style.display = 'none';
    return null;
  }
  const rect = targetEl.getBoundingClientRect();
  if (rect.width <= 0 && rect.height <= 0) {
    box.style.display = 'none';
    return null;
  }
  box.style.display = 'block';
  box.style.top = `${Math.round(rect.top - overlayRect.top)}px`;
  box.style.left = `${Math.round(rect.left - overlayRect.left)}px`;
  box.style.width = `${Math.round(rect.width)}px`;
  box.style.height = `${Math.round(rect.height)}px`;
  return rect;
}

export const NodeSelectionOverlay = ({
  sheetRef,
  scrollContainerRef,
  activeBlockId,
  activeNodeId,
  activeBlock,
  simulateState,
  scale,
  panX = 0,
  panY = 0,
  isHidden,
  isDragging = false,
  onSelectNode,
  onMoveNodeUp,
  onMoveNodeDown,
  onDuplicateNode,
  onDeleteNode,
}: NodeSelectionOverlayProps) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const selectedBoxRef = useRef<HTMLDivElement | null>(null);
  const hoverBoxRef = useRef<HTMLDivElement | null>(null);
  const parentBoxRef = useRef<HTMLDivElement | null>(null);
  const breadcrumbRef = useRef<HTMLDivElement | null>(null);

  const hoveredNodeIdRef = useRef<string | null>(null);
  const hoverRafRef = useRef<number | null>(null);
  const allRafRef = useRef<number | null>(null);

  const isSimulating = simulateState !== 'none';

  const { canvasRoot, breadcrumbChain, isSelectedRoot, moveState } = useMemo(() => {
    if (!activeBlock || !activeNodeId || activeBlock.type !== 'LayoutContainer') {
      return {
        canvasRoot: null,
        breadcrumbChain: [],
        isSelectedRoot: true,
        moveState: { canMoveUp: false, canMoveDown: false },
      };
    }
    const cfg = normalizeLayoutContainerProps(activeBlock.props);
    const root = cfg.canvasRoot ?? buildCanvasRootFromColumns(cfg);
    const selectedRoot = isRootCanvasNode(root, activeNodeId);
    return {
      canvasRoot: root,
      breadcrumbChain: findCanvasNodeAncestors(root, activeNodeId),
      isSelectedRoot: selectedRoot,
      moveState: selectedRoot
        ? { canMoveUp: false, canMoveDown: false }
        : canMoveCanvasNode(root, activeNodeId),
    };
  }, [activeBlock, activeNodeId]);

  const parentNodeId =
    breadcrumbChain.length >= 2
      ? breadcrumbChain[breadcrumbChain.length - 2].id
      : null;

  const findNodeElement = useCallback(
    (nodeId: string | null): Element | null => {
      const sheet = sheetRef.current;
      if (!sheet || !nodeId) return null;
      const safeId = nodeId.replace(/"/g, '\\"');
      if (activeBlockId) {
        const safeBlock = activeBlockId.replace(/"/g, '\\"');
        const scoped = sheet.querySelector(
          `[data-block-id="${safeBlock}"] [data-canvas-node-id="${safeId}"]`
        );
        if (scoped) return scoped;
      }
      return sheet.querySelector(`[data-canvas-node-id="${safeId}"]`);
    },
    [sheetRef, activeBlockId]
  );

  const syncHoverBox = useCallback(() => {
    const overlay = overlayRef.current;
    const sheet = sheetRef.current;
    if (!overlay || !sheet || isHidden) {
      if (hoverBoxRef.current) hoverBoxRef.current.style.display = 'none';
      return;
    }
    const hoveredId = hoveredNodeIdRef.current;
    if (!hoveredId || hoveredId === activeNodeId || hoveredId === 'layout-root') {
      if (hoverBoxRef.current) hoverBoxRef.current.style.display = 'none';
      return;
    }
    const overlayRect = overlay.getBoundingClientRect();
    const hoveredEl = sheet.querySelector(
      `[data-canvas-node-id="${hoveredId.replace(/"/g, '\\"')}"]`
    );
    positionBoxFromElement(hoverBoxRef.current, hoveredEl, overlayRect);
  }, [sheetRef, activeNodeId, isHidden]);

  const syncAllBoxes = useCallback(() => {
    const overlay = overlayRef.current;
    const sheet = sheetRef.current;
    if (!overlay || !sheet || isHidden) {
      if (selectedBoxRef.current) selectedBoxRef.current.style.display = 'none';
      if (parentBoxRef.current) parentBoxRef.current.style.display = 'none';
      if (hoverBoxRef.current) hoverBoxRef.current.style.display = 'none';
      if (breadcrumbRef.current) breadcrumbRef.current.style.display = 'none';
      return;
    }

    const overlayRect = overlay.getBoundingClientRect();
    const isRootTarget =
      activeNodeId && canvasRoot
        ? isRootCanvasNode(canvasRoot, activeNodeId)
        : activeNodeId === 'layout-root';
    const selEl =
      activeNodeId && !isRootTarget ? findNodeElement(activeNodeId) : null;
    const selRect = positionBoxFromElement(
      selectedBoxRef.current,
      selEl,
      overlayRect
    );

    const parentEl =
      parentNodeId && parentNodeId !== activeNodeId
        ? findNodeElement(parentNodeId)
        : null;
    positionBoxFromElement(parentBoxRef.current, parentEl, overlayRect);

    if (breadcrumbRef.current) {
      if (selRect && breadcrumbChain.length > 0) {
        const topOffset = Math.max(2, Math.round(selRect.top - overlayRect.top) - 24);
        const leftOffset = Math.max(0, Math.round(selRect.left - overlayRect.left));
        breadcrumbRef.current.style.display = 'inline-flex';
        breadcrumbRef.current.style.top = `${topOffset}px`;
        breadcrumbRef.current.style.left = `${leftOffset}px`;
      } else {
        breadcrumbRef.current.style.display = 'none';
      }
    }

    syncHoverBox();
  }, [
    sheetRef,
    isHidden,
    activeNodeId,
    parentNodeId,
    breadcrumbChain.length,
    canvasRoot,
    findNodeElement,
    syncHoverBox,
  ]);

  // Passive mousemove tracking via DOM refs + rAF (0 React re-renders)
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || isHidden) return;

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const nodeEl = target?.closest('[data-canvas-node-id]') as HTMLElement | null;
      const nextId = nodeEl?.getAttribute('data-canvas-node-id') ?? null;
      if (nextId === hoveredNodeIdRef.current) return;
      hoveredNodeIdRef.current = nextId;

      if (hoverRafRef.current !== null) {
        cancelAnimationFrame(hoverRafRef.current);
      }
      hoverRafRef.current = requestAnimationFrame(() => {
        hoverRafRef.current = null;
        syncHoverBox();
      });
    };

    const handleMouseLeave = () => {
      hoveredNodeIdRef.current = null;
      if (hoverBoxRef.current) hoverBoxRef.current.style.display = 'none';
    };

    sheet.addEventListener('mousemove', handleMouseMove, { passive: true });
    sheet.addEventListener('mouseleave', handleMouseLeave, { passive: true });

    return () => {
      sheet.removeEventListener('mousemove', handleMouseMove);
      sheet.removeEventListener('mouseleave', handleMouseLeave);
      if (hoverRafRef.current !== null) {
        cancelAnimationFrame(hoverRafRef.current);
      }
    };
  }, [sheetRef, isHidden, syncHoverBox]);

  // Sync selected/parent outlines on layout resize, scroll, zoom, and selection changes
  useEffect(() => {
    const scheduleAll = () => {
      if (allRafRef.current !== null) cancelAnimationFrame(allRafRef.current);
      allRafRef.current = requestAnimationFrame(() => {
        allRafRef.current = null;
        syncAllBoxes();
      });
    };

    scheduleAll();

    const sheet = sheetRef.current;
    const scroller = scrollContainerRef.current;

    let observer: ResizeObserver | null = null;
    if (sheet && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleAll);
      observer.observe(sheet);
    }
    scroller?.addEventListener('scroll', scheduleAll, { passive: true });
    window.addEventListener('resize', scheduleAll, { passive: true });

    return () => {
      observer?.disconnect();
      scroller?.removeEventListener('scroll', scheduleAll);
      window.removeEventListener('resize', scheduleAll);
      if (allRafRef.current !== null) cancelAnimationFrame(allRafRef.current);
    };
  }, [sheetRef, scrollContainerRef, syncAllBoxes, scale, panX, panY, activeBlock?.props]);

  if (isHidden) return null;

  const selectedColor = isSimulating ? '#16A34A' : '#3B82F6';
  const parentColor = isSimulating
    ? 'rgba(22, 163, 74, 0.55)'
    : 'rgba(59, 130, 246, 0.45)';
  const hoverColor = isSimulating
    ? 'rgba(22, 163, 74, 0.5)'
    : 'rgba(59, 130, 246, 0.55)';
  const hoverBgColor = isSimulating
    ? 'rgba(22, 163, 74, 0.05)'
    : 'rgba(59, 130, 246, 0.04)';

  return (
    <div
      ref={overlayRef}
      data-builder-ui="true"
      data-inline-ignore="true"
      className="pointer-events-none absolute inset-0 z-40 overflow-visible"
    >
      {/* Parent Container Dashed Outline */}
      <div
        ref={parentBoxRef}
        className="pointer-events-none absolute hidden rounded-[2px]"
        style={{
          border: `1px dashed ${parentColor}`,
        }}
      />

      {/* Hovered Node Translucent Outline */}
      <div
        ref={hoverBoxRef}
        className="pointer-events-none absolute hidden rounded-[2px]"
        style={{
          border: `1px solid ${hoverColor}`,
          backgroundColor: hoverBgColor,
        }}
      />

      {/* Selected Node Solid Outline */}
      <div
        ref={selectedBoxRef}
        className="pointer-events-none absolute hidden rounded-[2px]"
        style={{
          border: `${isSimulating ? '1.5px' : '1px'} solid ${selectedColor}`,
          boxShadow: isSimulating
            ? '0 0 0 2px rgba(22, 163, 74, 0.22)'
            : '0 0 0 1px rgba(59, 130, 246, 0.14)',
        }}
      />

      {/* Compact Floating Breadcrumb Pill (pointer-events only on pill buttons, disabled during drag) */}
      <div
        ref={breadcrumbRef}
        data-inline-ignore="true"
        data-builder-ui="true"
        className={`${
          isDragging ? 'pointer-events-none opacity-0' : 'pointer-events-auto'
        } hidden absolute items-center gap-1 px-1.5 py-0.5 rounded shadow-md text-[10px] font-medium leading-none whitespace-nowrap z-50`}
        style={{
          backgroundColor: isSimulating ? '#15803D' : '#2563EB',
          color: '#FFFFFF',
          border: `1px solid ${selectedColor}`,
        }}
      >
        {activeBlockId && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectNode(activeBlockId, null);
            }}
            className="opacity-80 hover:opacity-100 hover:underline cursor-pointer"
          >
            Seção
          </button>
        )}
        {breadcrumbChain.map((item, idx) => {
          const isLast = idx === breadcrumbChain.length - 1;
          return (
            <React.Fragment key={item.id}>
              <span className="opacity-50">›</span>
              <button
                type="button"
                disabled={isLast || !activeBlockId}
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeBlockId && !isLast) {
                    onSelectNode(activeBlockId, item.id);
                  }
                }}
                className={
                  isLast
                    ? 'font-bold cursor-default'
                    : 'opacity-85 hover:opacity-100 hover:underline cursor-pointer'
                }
              >
                {getCanvasNodeDisplayLabel(item)}
              </button>
            </React.Fragment>
          );
        })}

        {activeBlockId && activeNodeId && !isSelectedRoot && (
          <>
            <span className="mx-0.5 h-3 w-px bg-white/25 shrink-0" />
            {onMoveNodeUp && (
              <button
                type="button"
                disabled={!moveState.canMoveUp}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveNodeUp(activeBlockId, activeNodeId);
                }}
                title="Mover elemento acima"
                className="p-0.5 rounded hover:bg-white/20 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ArrowUp className="w-2.5 h-2.5" />
              </button>
            )}
            {onMoveNodeDown && (
              <button
                type="button"
                disabled={!moveState.canMoveDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveNodeDown(activeBlockId, activeNodeId);
                }}
                title="Mover elemento abaixo"
                className="p-0.5 rounded hover:bg-white/20 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ArrowDown className="w-2.5 h-2.5" />
              </button>
            )}
            {onDuplicateNode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicateNode(activeBlockId, activeNodeId);
                }}
                title="Duplicar elemento"
                className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
              >
                <Copy className="w-2.5 h-2.5" />
              </button>
            )}
            {onDeleteNode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNode(activeBlockId, activeNodeId);
                }}
                title="Excluir elemento (Delete)"
                className="p-0.5 rounded text-red-200 hover:bg-red-500/80 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
