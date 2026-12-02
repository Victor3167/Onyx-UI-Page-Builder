import React, { useEffect, useRef, useState } from 'react';
import { Link2, Lock, RotateCcw, Unlink2 } from 'lucide-react';
import type { BlockWrapperStyle } from '../store/types';

type LockMode = 'all' | 'axis' | 'independent';
type ScrubPhase = 'start' | 'move' | 'end';

function cycleLockMode(current: LockMode): LockMode {
  if (current === 'all') return 'axis';
  if (current === 'axis') return 'independent';
  return 'all';
}

function getLockLabel(mode: LockMode): string {
  if (mode === 'all') return 'Todos os 4 lados ligados';
  if (mode === 'axis') return 'Opostos ligados (Vertical / Horizontal)';
  return 'Lados independentes';
}

interface FourSideValues {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

interface FourSideRowProps {
  title: string;
  values: FourSideValues;
  minValue: number;
  maxValue: number;
  lockMode: LockMode;
  onToggleLock: () => void;
  onChangeSide: (side: 'top' | 'right' | 'bottom' | 'left', val: number | undefined) => void;
  onScrubSide: (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number,
    baseValues: FourSideValues,
    modifiers: { altKey: boolean; shiftKey: boolean },
    phase: ScrubPhase
  ) => void;
  accentTint: string;
}

const FourSideRow = ({
  title,
  values,
  minValue,
  maxValue,
  lockMode,
  onToggleLock,
  onChangeSide,
  onScrubSide,
  accentTint,
}: FourSideRowProps) => {
  const [scrubbingSide, setScrubbingSide] = useState<string | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const sides: readonly { key: 'top' | 'right' | 'bottom' | 'left'; label: string }[] = [
    { key: 'top', label: 'Topo' },
    { key: 'right', label: 'Dir.' },
    { key: 'bottom', label: 'Base' },
    { key: 'left', label: 'Esq.' },
  ];

  const startScrub = (
    e: React.PointerEvent<HTMLElement>,
    side: 'top' | 'right' | 'bottom' | 'left'
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();

    const startX = e.clientX;
    const startY = e.clientY;
    const initialVal = typeof values[side] === 'number' ? values[side] : 0;
    const baseSnapshot: FourSideValues = {
      top: values.top,
      right: values.right,
      bottom: values.bottom,
      left: values.left,
    };
    const prevUserSelect = document.body.style.userSelect;
    let started = false;
    let lastVal = initialVal;
    let lastMods = { altKey: e.altKey, shiftKey: e.shiftKey };

    const cleanup = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      document.body.style.userSelect = prevUserSelect;
      setScrubbingSide(null);
      cleanupRef.current = null;
    };

    const computeVal = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const raw =
        (side === 'top' || side === 'bottom') && Math.abs(dy) > Math.abs(dx)
          ? side === 'top'
            ? -dy
            : dy
          : dx;
      const deltaPx = Math.round(raw / 2);
      return Math.max(minValue, Math.min(maxValue, initialVal + deltaPx));
    };

    const handleMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!started && dist < 3) return;

      lastMods = { altKey: ev.altKey, shiftKey: ev.shiftKey };
      lastVal = computeVal(ev);

      if (!started) {
        started = true;
        document.body.style.userSelect = 'none';
        setScrubbingSide(side);
        onScrubSide(side, lastVal, baseSnapshot, lastMods, 'start');
      } else {
        onScrubSide(side, lastVal, baseSnapshot, lastMods, 'move');
      }
    };

    const handleUp = (ev: PointerEvent) => {
      const finalMods = { altKey: ev.altKey, shiftKey: ev.shiftKey };
      if (started) {
        onScrubSide(side, lastVal, baseSnapshot, finalMods, 'end');
      }
      cleanup();
    };

    cleanupRef.current?.();
    cleanupRef.current = cleanup;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  return (
    <div
      className="p-2.5 rounded-xl border flex flex-col gap-2"
      style={{
        backgroundColor: accentTint,
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          {title}
        </span>
        <button
          type="button"
          onClick={onToggleLock}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor:
              lockMode !== 'independent'
                ? 'var(--studio-accent-soft)'
                : 'var(--studio-surface)',
            borderColor:
              lockMode !== 'independent'
                ? 'var(--studio-accent)'
                : 'var(--studio-border)',
            color:
              lockMode !== 'independent'
                ? 'var(--studio-accent-text)'
                : 'var(--studio-text-secondary)',
          }}
          title={`${getLockLabel(lockMode)} — Clique para alternar`}
        >
          {lockMode === 'all' ? (
            <Lock className="w-2.5 h-2.5" />
          ) : lockMode === 'axis' ? (
            <Link2 className="w-2.5 h-2.5" />
          ) : (
            <Unlink2 className="w-2.5 h-2.5" />
          )}
          <span>
            {lockMode === 'all' ? '4 Lados' : lockMode === 'axis' ? 'V/H' : 'Livre'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {sides.map((s) => {
          const val = values[s.key];
          const isVertical = s.key === 'top' || s.key === 'bottom';
          const isActiveScrub = scrubbingSide === s.key;
          return (
            <div key={s.key} className="flex flex-col gap-0.5">
              <span
                onPointerDown={(e) => startScrub(e, s.key)}
                className={`text-[9px] text-center font-semibold select-none rounded py-0.5 transition-colors ${
                  isVertical ? 'cursor-ns-resize' : 'cursor-ew-resize'
                }`}
                style={{
                  color: isActiveScrub
                    ? 'var(--studio-accent-text)'
                    : 'var(--studio-text-muted)',
                  backgroundColor: isActiveScrub
                    ? 'var(--studio-accent-soft)'
                    : 'transparent',
                }}
                title="Arraste para ajustar · Alt: opostos · Shift: 4 lados"
              >
                {s.label}
              </span>
              <input
                type="number"
                min={minValue}
                max={maxValue}
                step={2}
                value={typeof val === 'number' ? val : ''}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  const parsed =
                    raw === ''
                      ? undefined
                      : Math.max(minValue, Math.min(maxValue, Number(raw)));
                  onChangeSide(
                    s.key,
                    Number.isNaN(parsed as number) ? undefined : parsed
                  );
                }}
                className="w-full px-1.5 py-1 rounded-lg border text-[11px] font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: isActiveScrub
                    ? '#16A34A'
                    : 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface BoxModelControlProps {
  wrapperStyle: BlockWrapperStyle;
  onPatch: (patch: Partial<BlockWrapperStyle>, coalesceSuffix: string) => void;
  onScrubPatch?: (patch: Partial<BlockWrapperStyle>, phase: ScrubPhase) => void;
}

export const BoxModelControl = ({
  wrapperStyle,
  onPatch,
  onScrubPatch,
}: BoxModelControlProps) => {
  const [marginLock, setMarginLock] = useState<LockMode>('axis');
  const [paddingLock, setPaddingLock] = useState<LockMode>('axis');

  // Backward-compatible read of legacy paddingY / paddingX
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
      typeof wrapperStyle.contentGap === 'number' ||
      typeof wrapperStyle.cardPadding === 'number' ||
      typeof wrapperStyle.buttonPaddingX === 'number' ||
      typeof wrapperStyle.buttonPaddingY === 'number'
  );

  const buildPaddingPatch = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined,
    baseValues: FourSideValues,
    effectiveMode: LockMode
  ): Partial<BlockWrapperStyle> => {
    const base: Partial<BlockWrapperStyle> = {
      paddingY: undefined,
      paddingX: undefined,
      paddingTop: baseValues.top,
      paddingRight: baseValues.right,
      paddingBottom: baseValues.bottom,
      paddingLeft: baseValues.left,
    };

    if (effectiveMode === 'all') {
      base.paddingTop = val;
      base.paddingRight = val;
      base.paddingBottom = val;
      base.paddingLeft = val;
    } else if (effectiveMode === 'axis') {
      if (side === 'top' || side === 'bottom') {
        base.paddingTop = val;
        base.paddingBottom = val;
      } else {
        base.paddingLeft = val;
        base.paddingRight = val;
      }
    } else {
      if (side === 'top') base.paddingTop = val;
      if (side === 'right') base.paddingRight = val;
      if (side === 'bottom') base.paddingBottom = val;
      if (side === 'left') base.paddingLeft = val;
    }
    return base;
  };

  const buildMarginPatch = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined,
    baseValues: FourSideValues,
    effectiveMode: LockMode
  ): Partial<BlockWrapperStyle> => {
    const base: Partial<BlockWrapperStyle> = {
      marginTop: baseValues.top,
      marginRight: baseValues.right,
      marginBottom: baseValues.bottom,
      marginLeft: baseValues.left,
    };

    if (effectiveMode === 'all') {
      base.marginTop = val;
      base.marginRight = val;
      base.marginBottom = val;
      base.marginLeft = val;
    } else if (effectiveMode === 'axis') {
      if (side === 'top' || side === 'bottom') {
        base.marginTop = val;
        base.marginBottom = val;
      } else {
        base.marginLeft = val;
        base.marginRight = val;
      }
    } else {
      if (side === 'top') base.marginTop = val;
      if (side === 'right') base.marginRight = val;
      if (side === 'bottom') base.marginBottom = val;
      if (side === 'left') base.marginLeft = val;
    }
    return base;
  };

  const handlePaddingSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined
  ) => {
    onPatch(
      buildPaddingPatch(side, val, resolvedPadding, paddingLock),
      `box-padding-${side}`
    );
  };

  const handleMarginSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined
  ) => {
    onPatch(
      buildMarginPatch(side, val, resolvedMargin, marginLock),
      `box-margin-${side}`
    );
  };

  const emitScrub = (
    patch: Partial<BlockWrapperStyle>,
    phase: ScrubPhase,
    suffix: string
  ) => {
    if (onScrubPatch) {
      onScrubPatch(patch, phase);
    } else {
      onPatch(patch, suffix);
    }
  };

  const handleScrubPaddingSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number,
    baseValues: FourSideValues,
    mods: { altKey: boolean; shiftKey: boolean },
    phase: ScrubPhase
  ) => {
    const mode: LockMode = mods.shiftKey
      ? 'all'
      : mods.altKey
      ? 'axis'
      : paddingLock;
    emitScrub(buildPaddingPatch(side, val, baseValues, mode), phase, `scrub-pad-${side}`);
  };

  const handleScrubMarginSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number,
    baseValues: FourSideValues,
    mods: { altKey: boolean; shiftKey: boolean },
    phase: ScrubPhase
  ) => {
    const mode: LockMode = mods.shiftKey
      ? 'all'
      : mods.altKey
      ? 'axis'
      : marginLock;
    emitScrub(buildMarginPatch(side, val, baseValues, mode), phase, `scrub-mar-${side}`);
  };

  const handleResetAll = () => {
    onPatch(
      {
        paddingTop: undefined,
        paddingRight: undefined,
        paddingBottom: undefined,
        paddingLeft: undefined,
        paddingY: undefined,
        paddingX: undefined,
        marginTop: undefined,
        marginRight: undefined,
        marginBottom: undefined,
        marginLeft: undefined,
        contentGap: undefined,
        cardPadding: undefined,
        buttonPaddingX: undefined,
        buttonPaddingY: undefined,
      },
      'box-reset'
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          Box Model &amp; Espaçamento Interno
        </span>
        {hasAnySpacing && (
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Resetar margens, padding e espaçamentos internos"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Resetar
          </button>
        )}
      </div>

      {/* Margin Box */}
      <FourSideRow
        title="Margin (Externo · px)"
        values={resolvedMargin}
        minValue={-120}
        maxValue={240}
        lockMode={marginLock}
        onToggleLock={() => setMarginLock((m) => cycleLockMode(m))}
        onChangeSide={handleMarginSide}
        onScrubSide={handleScrubMarginSide}
        accentTint="var(--studio-surface-subtle)"
      />

      {/* Padding Box */}
      <FourSideRow
        title="Padding (Interno da Seção · px)"
        values={resolvedPadding}
        minValue={0}
        maxValue={240}
        lockMode={paddingLock}
        onToggleLock={() => setPaddingLock((m) => cycleLockMode(m))}
        onChangeSide={handlePaddingSide}
        onScrubSide={handleScrubPaddingSide}
        accentTint="color-mix(in srgb, var(--studio-accent-soft) 45%, var(--studio-surface-subtle))"
      />

      <p
        className="text-[10px] px-0.5"
        style={{ color: 'var(--studio-text-muted)' }}
      >
        Arraste os rótulos Topo/Dir./Base/Esq. para ajustar · Alt: opostos · Shift: 4 lados
      </p>

      {/* Element Internal Spacing */}
      <div
        className="p-2.5 rounded-xl border flex flex-col gap-2.5"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
        }}
      >
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          Espaçamento Interno de Elementos
        </span>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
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
              className="px-2 py-1 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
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
              className="px-2 py-1 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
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
              className="px-2 py-1 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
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
              className="px-2 py-1 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
