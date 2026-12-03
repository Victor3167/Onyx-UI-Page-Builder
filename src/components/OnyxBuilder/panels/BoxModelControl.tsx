import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import type { BlockWrapperStyle } from '../store/types';

export type BoxSpacingSide = 'top' | 'right' | 'bottom' | 'left';
export type BoxScrubPhase = 'start' | 'move' | 'end';
type BoxType = 'margin' | 'padding';
type EdgeVisualState = 'idle' | 'hover' | 'active';

const OPPOSITE_SIDE: Record<BoxSpacingSide, BoxSpacingSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const ALL_SIDES: readonly BoxSpacingSide[] = ['top', 'right', 'bottom', 'left'];

export function clampSpacingValue(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function computeBoxEdgeTargetSides(
  side: BoxSpacingSide,
  modifiers: { altKey: boolean; shiftKey: boolean }
): BoxSpacingSide[] {
  if (modifiers.shiftKey) {
    return [...ALL_SIDES];
  }
  if (modifiers.altKey) {
    return [side, OPPOSITE_SIDE[side]];
  }
  return [side];
}

interface SpacingInputProps {
  value: number | undefined;
  min: number;
  max: number;
  ariaLabel: string;
  onChange: (val: number | undefined) => void;
}

const SpacingInput = ({
  value,
  min,
  max,
  ariaLabel,
  onChange,
}: SpacingInputProps) => {
  const [editingText, setEditingText] = useState<string | null>(null);
  const displayValue =
    editingText !== null
      ? editingText
      : typeof value === 'number'
      ? String(value)
      : '';

  const commit = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange(undefined);
    } else {
      const parsed = Number.parseInt(trimmed, 10);
      if (!Number.isNaN(parsed)) {
        onChange(clampSpacingValue(parsed, min, max));
      }
    }
    setEditingText(null);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      value={displayValue}
      placeholder="0"
      onFocus={(e) => {
        setEditingText(typeof value === 'number' ? String(value) : '');
        e.currentTarget.select();
      }}
      onChange={(e) => {
        setEditingText(e.target.value);
      }}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(e.currentTarget.value);
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setEditingText(null);
          e.currentTarget.blur();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const step = e.shiftKey ? 8 : 1;
          const base = typeof value === 'number' ? value : 0;
          const next = clampSpacingValue(
            base + (e.key === 'ArrowUp' ? step : -step),
            min,
            max
          );
          onChange(next);
          setEditingText(String(next));
        }
      }}
      className="h-5 w-8 rounded text-center text-[10px] font-mono transition-colors focus:outline-none focus:ring-1 focus:ring-[#3B82F6] bg-transparent hover:bg-white/10"
      style={{
        color:
          typeof value === 'number'
            ? 'var(--studio-text-primary)'
            : 'var(--studio-text-muted)',
      }}
    />
  );
};

interface BoxEdgeProps {
  side: BoxSpacingSide;
  isDashed?: boolean;
  edgeState: EdgeVisualState;
  isAnyDragActive: boolean;
  onDragDelta: (
    deltaPx: number,
    modifiers: { altKey: boolean; shiftKey: boolean },
    phase: BoxScrubPhase
  ) => void;
  onHoverEnter: () => void;
  onHoverLeave: () => void;
}

const BoxEdge = ({
  side,
  isDashed = false,
  edgeState,
  isAnyDragActive,
  onDragDelta,
  onHoverEnter,
  onHoverLeave,
}: BoxEdgeProps) => {
  const isVertical = side === 'top' || side === 'bottom';
  const isActive = edgeState === 'active';
  const isHovered = edgeState === 'hover';
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const lineColor = isActive
    ? '#3B82F6'
    : isHovered
    ? 'rgba(59, 130, 246, 0.7)'
    : 'var(--studio-border-strong)';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;
    let lastDelta = 0;

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      cleanupRef.current = null;
    };

    const computeDelta = (ev: PointerEvent): number => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const raw =
        side === 'top'
          ? -dy
          : side === 'bottom'
          ? dy
          : side === 'left'
          ? -dx
          : dx;
      return Math.round(raw / 2);
    };

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!started && dist < 2) return;
      const mods = { altKey: ev.altKey, shiftKey: ev.shiftKey };
      lastDelta = computeDelta(ev);
      if (!started) {
        started = true;
        onDragDelta(lastDelta, mods, 'start');
      } else {
        onDragDelta(lastDelta, mods, 'move');
      }
    };

    const onUp = (ev: PointerEvent) => {
      const mods = { altKey: ev.altKey, shiftKey: ev.shiftKey };
      if (started) {
        onDragDelta(lastDelta, mods, 'end');
      }
      cleanup();
    };

    cleanupRef.current?.();
    cleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const posClass =
    side === 'top'
      ? 'top-0 left-0 right-0 h-3 -translate-y-1/2 cursor-ns-resize'
      : side === 'bottom'
      ? 'bottom-0 left-0 right-0 h-3 translate-y-1/2 cursor-ns-resize'
      : side === 'left'
      ? 'left-0 top-0 bottom-0 w-3 -translate-x-1/2 cursor-ew-resize'
      : 'right-0 top-0 bottom-0 w-3 translate-x-1/2 cursor-ew-resize';

  return (
    <>
      {/* Visible Border Line */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          borderTopWidth: side === 'top' ? '1px' : 0,
          borderRightWidth: side === 'right' ? '1px' : 0,
          borderBottomWidth: side === 'bottom' ? '1px' : 0,
          borderLeftWidth: side === 'left' ? '1px' : 0,
          borderStyle: isDashed ? 'dashed' : 'solid',
          borderColor: lineColor,
          borderRadius: '6px',
        }}
      />

      {/* Interactive Scrub Edge Zone + Center Knob */}
      <div
        role="slider"
        aria-label={`Ajustar ${side}`}
        aria-valuenow={0}
        tabIndex={-1}
        onPointerDown={handlePointerDown}
        onMouseEnter={onHoverEnter}
        onMouseLeave={onHoverLeave}
        className={`group/edge absolute flex items-center justify-center z-10 ${posClass}`}
        title="Arraste para ajustar · Alt: opostos · Shift: 4 lados"
      >
        <div
          className={`transition-all rounded-[2px] ${
            isVertical ? 'w-3 h-1' : 'h-3 w-1'
          } ${
            isActive
              ? 'opacity-100 scale-110'
              : isHovered
              ? 'opacity-90'
              : isAnyDragActive
              ? 'opacity-0'
              : 'opacity-0 group-hover/edge:opacity-80'
          }`}
          style={{
            backgroundColor: isActive ? '#3B82F6' : 'rgba(59, 130, 246, 0.8)',
          }}
        />
      </div>

      {/* Fullscreen Cursor Lock Portal While Scrubbing */}
      {isActive &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[9999] select-none ${
              isVertical ? 'cursor-ns-resize' : 'cursor-ew-resize'
            }`}
          />,
          document.body
        )}
    </>
  );
};

export interface BoxModelControlProps {
  wrapperStyle: BlockWrapperStyle;
  onPatch: (patch: Partial<BlockWrapperStyle>, coalesceSuffix: string) => void;
  onScrubPatch?: (patch: Partial<BlockWrapperStyle>, phase: BoxScrubPhase) => void;
  showInternalSpacing?: boolean;
}

export const BoxModelControl = ({
  wrapperStyle,
  onPatch,
  onScrubPatch,
  showInternalSpacing = true,
}: BoxModelControlProps) => {
  const [hoveredEdge, setHoveredEdge] = useState<{
    box: BoxType;
    side: BoxSpacingSide;
  } | null>(null);
  const [draggingEdge, setDraggingEdge] = useState<{
    box: BoxType;
    side: BoxSpacingSide;
  } | null>(null);
  const [dragMods, setDragMods] = useState<{ altKey: boolean; shiftKey: boolean }>({
    altKey: false,
    shiftKey: false,
  });
  const [isInternalOpen, setIsInternalOpen] = useState(false);

  const scrubSnapshotRef = useRef<{
    marginTop?: number;
    marginRight?: number;
    marginBottom?: number;
    marginLeft?: number;
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
  } | null>(null);

  const resolvedPadding = {
    top: wrapperStyle.paddingTop ?? wrapperStyle.paddingY,
    right: wrapperStyle.paddingRight ?? wrapperStyle.paddingX,
    bottom: wrapperStyle.paddingBottom ?? wrapperStyle.paddingY,
    left: wrapperStyle.paddingLeft ?? wrapperStyle.paddingX,
  };

  const resolvedMargin = {
    top: wrapperStyle.marginTop,
    right: wrapperStyle.marginRight,
    bottom: wrapperStyle.marginBottom,
    left: wrapperStyle.marginLeft,
  };

  useEffect(() => {
    const updateMods = (e: KeyboardEvent) => {
      setDragMods((prev) =>
        prev.altKey === e.altKey && prev.shiftKey === e.shiftKey
          ? prev
          : { altKey: e.altKey, shiftKey: e.shiftKey }
      );
    };
    window.addEventListener('keydown', updateMods);
    window.addEventListener('keyup', updateMods);
    return () => {
      window.removeEventListener('keydown', updateMods);
      window.removeEventListener('keyup', updateMods);
    };
  }, []);

  const hasAnySpacing = Boolean(
    typeof wrapperStyle.paddingTop === 'number' ||
      typeof wrapperStyle.paddingRight === 'number' ||
      typeof wrapperStyle.paddingBottom === 'number' ||
      typeof wrapperStyle.paddingLeft === 'number' ||
      typeof wrapperStyle.paddingY === 'number' ||
      typeof wrapperStyle.paddingX === 'number' ||
      typeof wrapperStyle.marginTop === 'number' ||
      typeof wrapperStyle.marginRight === 'number' ||
      typeof wrapperStyle.marginBottom === 'number' ||
      typeof wrapperStyle.marginLeft === 'number' ||
      (showInternalSpacing &&
        (typeof wrapperStyle.contentGap === 'number' ||
          typeof wrapperStyle.cardPadding === 'number' ||
          typeof wrapperStyle.buttonPaddingX === 'number' ||
          typeof wrapperStyle.buttonPaddingY === 'number'))
  );

  const getEdgeState = useCallback(
    (box: BoxType, side: BoxSpacingSide): EdgeVisualState => {
      const targetRef = draggingEdge ?? hoveredEdge;
      if (!targetRef || targetRef.box !== box) return 'idle';
      const activeSides = computeBoxEdgeTargetSides(targetRef.side, dragMods);
      if (!activeSides.includes(side)) return 'idle';
      return draggingEdge ? 'active' : 'hover';
    },
    [draggingEdge, hoveredEdge, dragMods]
  );

  const handleSingleChange = (
    box: BoxType,
    side: BoxSpacingSide,
    val: number | undefined
  ) => {
    if (box === 'margin') {
      const key =
        side === 'top'
          ? 'marginTop'
          : side === 'right'
          ? 'marginRight'
          : side === 'bottom'
          ? 'marginBottom'
          : 'marginLeft';
      onPatch({ [key]: val }, key);
      return;
    }

    const base: Partial<BlockWrapperStyle> = {
      paddingY: undefined,
      paddingX: undefined,
      paddingTop: resolvedPadding.top,
      paddingRight: resolvedPadding.right,
      paddingBottom: resolvedPadding.bottom,
      paddingLeft: resolvedPadding.left,
    };
    if (side === 'top') base.paddingTop = val;
    if (side === 'right') base.paddingRight = val;
    if (side === 'bottom') base.paddingBottom = val;
    if (side === 'left') base.paddingLeft = val;
    onPatch(base, `padding-${side}`);
  };

  const handleEdgeScrub = (
    box: BoxType,
    side: BoxSpacingSide,
    deltaPx: number,
    mods: { altKey: boolean; shiftKey: boolean },
    phase: BoxScrubPhase
  ) => {
    setDragMods(mods);
    if (phase === 'start') {
      setDraggingEdge({ box, side });
      scrubSnapshotRef.current = {
        marginTop: resolvedMargin.top,
        marginRight: resolvedMargin.right,
        marginBottom: resolvedMargin.bottom,
        marginLeft: resolvedMargin.left,
        paddingTop: resolvedPadding.top,
        paddingRight: resolvedPadding.right,
        paddingBottom: resolvedPadding.bottom,
        paddingLeft: resolvedPadding.left,
      };
    }

    const snap = scrubSnapshotRef.current ?? {
      marginTop: resolvedMargin.top,
      marginRight: resolvedMargin.right,
      marginBottom: resolvedMargin.bottom,
      marginLeft: resolvedMargin.left,
      paddingTop: resolvedPadding.top,
      paddingRight: resolvedPadding.right,
      paddingBottom: resolvedPadding.bottom,
      paddingLeft: resolvedPadding.left,
    };

    const minVal = box === 'margin' ? -120 : 0;
    const maxVal = 240;
    const targetSides = computeBoxEdgeTargetSides(side, mods);

    let patch: Partial<BlockWrapperStyle>;
    if (box === 'margin') {
      const originVal = snap[
        side === 'top'
          ? 'marginTop'
          : side === 'right'
          ? 'marginRight'
          : side === 'bottom'
          ? 'marginBottom'
          : 'marginLeft'
      ] ?? 0;
      const nextVal = clampSpacingValue(originVal + deltaPx, minVal, maxVal);
      patch = {
        marginTop: targetSides.includes('top') ? nextVal : snap.marginTop,
        marginRight: targetSides.includes('right') ? nextVal : snap.marginRight,
        marginBottom: targetSides.includes('bottom')
          ? nextVal
          : snap.marginBottom,
        marginLeft: targetSides.includes('left') ? nextVal : snap.marginLeft,
      };
    } else {
      const originVal = snap[
        side === 'top'
          ? 'paddingTop'
          : side === 'right'
          ? 'paddingRight'
          : side === 'bottom'
          ? 'paddingBottom'
          : 'paddingLeft'
      ] ?? 0;
      const nextVal = clampSpacingValue(originVal + deltaPx, minVal, maxVal);
      patch = {
        paddingY: undefined,
        paddingX: undefined,
        paddingTop: targetSides.includes('top') ? nextVal : snap.paddingTop,
        paddingRight: targetSides.includes('right')
          ? nextVal
          : snap.paddingRight,
        paddingBottom: targetSides.includes('bottom')
          ? nextVal
          : snap.paddingBottom,
        paddingLeft: targetSides.includes('left') ? nextVal : snap.paddingLeft,
      };
    }

    if (onScrubPatch) {
      onScrubPatch(patch, phase);
    } else {
      onPatch(patch, `${box}-scrub`);
    }

    if (phase === 'end') {
      setDraggingEdge(null);
      scrubSnapshotRef.current = null;
    }
  };

  const resetSpacing = () => {
    onPatch(
      {
        paddingY: undefined,
        paddingX: undefined,
        paddingTop: undefined,
        paddingRight: undefined,
        paddingBottom: undefined,
        paddingLeft: undefined,
        marginTop: undefined,
        marginRight: undefined,
        marginBottom: undefined,
        marginLeft: undefined,
        ...(showInternalSpacing
          ? {
              contentGap: undefined,
              cardPadding: undefined,
              buttonPaddingX: undefined,
              buttonPaddingY: undefined,
            }
          : {}),
      },
      'reset-spacing'
    );
  };

  const isAnyDragActive = draggingEdge !== null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-medium"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          Spacing (Margin &amp; Padding)
        </span>
        {hasAnySpacing && (
          <button
            type="button"
            onClick={resetSpacing}
            className="inline-flex items-center gap-1 text-[10px] hover:underline cursor-pointer"
            style={{ color: 'var(--studio-text-muted)' }}
            title="Restaurar espaçamentos padrão"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Reset
          </button>
        )}
      </div>

      {/* Concentric 5x5 Ycode-style Box Model */}
      <div
        className="w-full max-w-[236px] mx-auto grid grid-cols-[44px_44px_1fr_44px_44px] grid-rows-[auto_auto_auto_auto_auto] rounded-lg p-0.5 select-none"
        style={{ backgroundColor: 'var(--studio-surface-subtle)' }}
      >
        {/* Outer Margin Box (Dashed) */}
        <div className="relative col-span-5 row-span-5 col-start-1 row-start-1">
          {ALL_SIDES.map((side) => (
            <BoxEdge
              key={`m-${side}`}
              side={side}
              isDashed
              edgeState={getEdgeState('margin', side)}
              isAnyDragActive={isAnyDragActive}
              onDragDelta={(delta, mods, phase) =>
                handleEdgeScrub('margin', side, delta, mods, phase)
              }
              onHoverEnter={() => setHoveredEdge({ box: 'margin', side })}
              onHoverLeave={() => setHoveredEdge(null)}
            />
          ))}
          <span
            className="pointer-events-none absolute bottom-1 right-1.5 text-[8px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Margin
          </span>
        </div>

        {/* Inner Padding Box (Solid) */}
        <div
          className="relative col-start-2 row-start-2 col-span-3 row-span-3 rounded-[6px]"
          style={{ backgroundColor: 'var(--studio-surface)' }}
        >
          {ALL_SIDES.map((side) => (
            <BoxEdge
              key={`p-${side}`}
              side={side}
              edgeState={getEdgeState('padding', side)}
              isAnyDragActive={isAnyDragActive}
              onDragDelta={(delta, mods, phase) =>
                handleEdgeScrub('padding', side, delta, mods, phase)
              }
              onHoverEnter={() => setHoveredEdge({ box: 'padding', side })}
              onHoverLeave={() => setHoveredEdge(null)}
            />
          ))}
          <span
            className="pointer-events-none absolute bottom-1 right-1.5 text-[8px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Padding
          </span>
        </div>

        {/* Margin Inputs */}
        <div className="col-start-3 row-start-1 justify-self-center self-center my-1 z-20">
          <SpacingInput
            ariaLabel="Margin Top"
            value={resolvedMargin.top}
            min={-120}
            max={240}
            onChange={(v) => handleSingleChange('margin', 'top', v)}
          />
        </div>
        <div className="col-start-5 row-start-3 justify-self-center self-center mx-0.5 z-20">
          <SpacingInput
            ariaLabel="Margin Right"
            value={resolvedMargin.right}
            min={-120}
            max={240}
            onChange={(v) => handleSingleChange('margin', 'right', v)}
          />
        </div>
        <div className="col-start-3 row-start-5 justify-self-center self-center my-1 z-20">
          <SpacingInput
            ariaLabel="Margin Bottom"
            value={resolvedMargin.bottom}
            min={-120}
            max={240}
            onChange={(v) => handleSingleChange('margin', 'bottom', v)}
          />
        </div>
        <div className="col-start-1 row-start-3 justify-self-center self-center mx-0.5 z-20">
          <SpacingInput
            ariaLabel="Margin Left"
            value={resolvedMargin.left}
            min={-120}
            max={240}
            onChange={(v) => handleSingleChange('margin', 'left', v)}
          />
        </div>

        {/* Padding Inputs */}
        <div className="col-start-3 row-start-2 justify-self-center self-center mt-1 z-20">
          <SpacingInput
            ariaLabel="Padding Top"
            value={resolvedPadding.top}
            min={0}
            max={240}
            onChange={(v) => handleSingleChange('padding', 'top', v)}
          />
        </div>
        <div className="col-start-4 row-start-3 justify-self-center self-center mr-1 z-20">
          <SpacingInput
            ariaLabel="Padding Right"
            value={resolvedPadding.right}
            min={0}
            max={240}
            onChange={(v) => handleSingleChange('padding', 'right', v)}
          />
        </div>
        <div className="col-start-3 row-start-4 justify-self-center self-center mb-1 z-20">
          <SpacingInput
            ariaLabel="Padding Bottom"
            value={resolvedPadding.bottom}
            min={0}
            max={240}
            onChange={(v) => handleSingleChange('padding', 'bottom', v)}
          />
        </div>
        <div className="col-start-2 row-start-3 justify-self-center self-center ml-1 z-20">
          <SpacingInput
            ariaLabel="Padding Left"
            value={resolvedPadding.left}
            min={0}
            max={240}
            onChange={(v) => handleSingleChange('padding', 'left', v)}
          />
        </div>

        {/* Center Core Block */}
        <div className="col-start-3 row-start-3 h-full p-1 flex items-center justify-center">
          <div
            className="w-full h-full min-h-4 min-w-4 rounded-[4px] border"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>
      </div>

      <p
        className="text-[9px] text-center"
        style={{ color: 'var(--studio-text-muted)' }}
      >
        Arraste as bordas · Alt: opostos · Shift: 4 lados
      </p>

      {/* Collapsible Section Internal Spacing */}
      {showInternalSpacing && (
        <div
          className="rounded-lg border overflow-hidden"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setIsInternalOpen((prev) => !prev)}
            className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10px] font-medium cursor-pointer hover:bg-white/5"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            <span>Espaçamento Interno (Gap / Cards / Botões)</span>
            {isInternalOpen ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </button>

          {isInternalOpen && (
            <div className="px-2.5 pb-2.5 pt-1 grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-0.5">
                <label
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Gap Conteúdo (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={64}
                  step={2}
                  value={
                    typeof wrapperStyle.contentGap === 'number'
                      ? wrapperStyle.contentGap
                      : ''
                  }
                  placeholder="Auto"
                  onChange={(e) =>
                    onPatch(
                      {
                        contentGap:
                          e.target.value === ''
                            ? undefined
                            : Math.max(0, Number(e.target.value)),
                      },
                      'contentGap'
                    )
                  }
                  className="px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Padding Cards (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={64}
                  step={2}
                  value={
                    typeof wrapperStyle.cardPadding === 'number'
                      ? wrapperStyle.cardPadding
                      : ''
                  }
                  placeholder="Auto"
                  onChange={(e) =>
                    onPatch(
                      {
                        cardPadding:
                          e.target.value === ''
                            ? undefined
                            : Math.max(0, Number(e.target.value)),
                      },
                      'cardPadding'
                    )
                  }
                  className="px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Botão Horiz. X (px)
                </label>
                <input
                  type="number"
                  min={4}
                  max={64}
                  step={2}
                  value={
                    typeof wrapperStyle.buttonPaddingX === 'number'
                      ? wrapperStyle.buttonPaddingX
                      : ''
                  }
                  placeholder="Auto"
                  onChange={(e) =>
                    onPatch(
                      {
                        buttonPaddingX:
                          e.target.value === ''
                            ? undefined
                            : Math.max(0, Number(e.target.value)),
                      },
                      'buttonPaddingX'
                    )
                  }
                  className="px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Botão Vert. Y (px)
                </label>
                <input
                  type="number"
                  min={2}
                  max={32}
                  step={1}
                  value={
                    typeof wrapperStyle.buttonPaddingY === 'number'
                      ? wrapperStyle.buttonPaddingY
                      : ''
                  }
                  placeholder="Auto"
                  onChange={(e) =>
                    onPatch(
                      {
                        buttonPaddingY:
                          e.target.value === ''
                            ? undefined
                            : Math.max(0, Number(e.target.value)),
                      },
                      'buttonPaddingY'
                    )
                  }
                  className="px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
