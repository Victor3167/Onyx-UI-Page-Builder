import React, { useState } from 'react';
import { Link2, Lock, RotateCcw, Unlink2 } from 'lucide-react';
import type { BlockWrapperStyle } from '../store/types';

type LockMode = 'all' | 'axis' | 'independent';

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

interface FourSideRowProps {
  title: string;
  values: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
  lockMode: LockMode;
  onToggleLock: () => void;
  onChangeSide: (side: 'top' | 'right' | 'bottom' | 'left', val: number | undefined) => void;
  accentTint: string;
}

const FourSideRow = ({
  title,
  values,
  lockMode,
  onToggleLock,
  onChangeSide,
  accentTint,
}: FourSideRowProps) => {
  const sides: readonly { key: 'top' | 'right' | 'bottom' | 'left'; label: string }[] = [
    { key: 'top', label: 'Topo' },
    { key: 'right', label: 'Dir.' },
    { key: 'bottom', label: 'Base' },
    { key: 'left', label: 'Esq.' },
  ];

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
          return (
            <div key={s.key} className="flex flex-col gap-0.5">
              <span
                className="text-[9px] text-center font-medium"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                {s.label}
              </span>
              <input
                type="number"
                min={0}
                max={240}
                step={2}
                value={typeof val === 'number' ? val : ''}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  const parsed = raw === '' ? undefined : Math.max(0, Number(raw));
                  onChangeSide(s.key, Number.isNaN(parsed as number) ? undefined : parsed);
                }}
                className="w-full px-1.5 py-1 rounded-lg border text-[11px] font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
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
}

export const BoxModelControl = ({ wrapperStyle, onPatch }: BoxModelControlProps) => {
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

  const handlePaddingSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined
  ) => {
    const base: Partial<BlockWrapperStyle> = {
      paddingY: undefined,
      paddingX: undefined,
      paddingTop: resolvedPadding.top,
      paddingRight: resolvedPadding.right,
      paddingBottom: resolvedPadding.bottom,
      paddingLeft: resolvedPadding.left,
    };

    if (paddingLock === 'all') {
      base.paddingTop = val;
      base.paddingRight = val;
      base.paddingBottom = val;
      base.paddingLeft = val;
    } else if (paddingLock === 'axis') {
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

    onPatch(base, `box-padding-${side}`);
  };

  const handleMarginSide = (
    side: 'top' | 'right' | 'bottom' | 'left',
    val: number | undefined
  ) => {
    const base: Partial<BlockWrapperStyle> = {
      marginTop: resolvedMargin.top,
      marginRight: resolvedMargin.right,
      marginBottom: resolvedMargin.bottom,
      marginLeft: resolvedMargin.left,
    };

    if (marginLock === 'all') {
      base.marginTop = val;
      base.marginRight = val;
      base.marginBottom = val;
      base.marginLeft = val;
    } else if (marginLock === 'axis') {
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

    onPatch(base, `box-margin-${side}`);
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
        lockMode={marginLock}
        onToggleLock={() => setMarginLock((m) => cycleLockMode(m))}
        onChangeSide={handleMarginSide}
        accentTint="var(--studio-surface-subtle)"
      />

      {/* Padding Box */}
      <FourSideRow
        title="Padding (Interno da Seção · px)"
        values={resolvedPadding}
        lockMode={paddingLock}
        onToggleLock={() => setPaddingLock((m) => cycleLockMode(m))}
        onChangeSide={handlePaddingSide}
        accentTint="color-mix(in srgb, var(--studio-accent-soft) 45%, var(--studio-surface-subtle))"
      />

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
