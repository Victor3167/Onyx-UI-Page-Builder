import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Link2, RotateCcw, Square, Unlink2 } from 'lucide-react';
import type { BorderLineStyle, BorderStyle } from '../store/types';

interface BorderControlProps {
  border?: BorderStyle;
  onChange: (next: BorderStyle | undefined) => void;
  defaultOpen?: boolean;
}

const BORDER_STYLES: readonly { id: BorderLineStyle; label: string }[] = [
  { id: 'none', label: 'Sem borda' },
  { id: 'solid', label: 'Sólida' },
  { id: 'dashed', label: 'Tracejada' },
  { id: 'dotted', label: 'Pontilhada' },
];

export const BorderControl = ({
  border,
  onChange,
  defaultOpen = false,
}: BorderControlProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const current: BorderStyle = border ?? {};
  const isLinked = current.linked ?? true;
  const isRadiusLinked = current.radiusLinked ?? true;
  const hasActive = Boolean(
    (current.style && current.style !== 'none') ||
      current.radiusTopLeft != null ||
      current.radiusTopRight != null ||
      current.radiusBottomRight != null ||
      current.radiusBottomLeft != null
  );

  const patchBorder = (patch: Partial<BorderStyle>) => {
    onChange({
      ...current,
      ...patch,
    });
  };

  const setSideWidth = (
    side: 'top' | 'right' | 'bottom' | 'left',
    px: number
  ) => {
    const clean = Math.max(0, Math.min(32, Math.round(px || 0)));
    const nextStyle =
      clean > 0 && (!current.style || current.style === 'none')
        ? 'solid'
        : current.style;

    if (isLinked) {
      patchBorder({
        top: clean,
        right: clean,
        bottom: clean,
        left: clean,
        style: nextStyle,
        linked: true,
      });
    } else {
      patchBorder({
        [side]: clean,
        style: nextStyle,
        linked: false,
      });
    }
  };

  const setCornerRadius = (
    corner:
      | 'radiusTopLeft'
      | 'radiusTopRight'
      | 'radiusBottomRight'
      | 'radiusBottomLeft',
    px: number
  ) => {
    const clean = Math.max(0, Math.min(120, Math.round(px || 0)));
    if (isRadiusLinked) {
      patchBorder({
        radiusTopLeft: clean,
        radiusTopRight: clean,
        radiusBottomRight: clean,
        radiusBottomLeft: clean,
        radiusLinked: true,
      });
    } else {
      patchBorder({
        [corner]: clean,
        radiusLinked: false,
      });
    }
  };

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 text-left flex-1 cursor-pointer"
        >
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <Square className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            Bordas & Cantos
          </span>
          {hasActive && (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: '#16A34A' }}
            />
          )}
        </button>
        {hasActive && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Resetar bordas"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className="p-3 border-t flex flex-col gap-3"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          {/* Line style & Color */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Estilo
              </label>
              <select
                value={current.style ?? 'none'}
                onChange={(e) => {
                  const st = e.target.value as BorderLineStyle;
                  const needsWidth =
                    st !== 'none' &&
                    current.top == null &&
                    current.right == null &&
                    current.bottom == null &&
                    current.left == null;
                  patchBorder({
                    style: st,
                    ...(needsWidth
                      ? { top: 1, right: 1, bottom: 1, left: 1, linked: true }
                      : {}),
                  });
                }}
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                {BORDER_STYLES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Cor da Borda
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(current.color || '')
                      ? current.color
                      : '#3f3f46'
                  }
                  onChange={(e) => patchBorder({ color: e.target.value })}
                  className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--studio-border)' }}
                />
                <input
                  type="text"
                  placeholder="Auto"
                  value={current.color ?? ''}
                  onChange={(e) =>
                    patchBorder({ color: e.target.value.trim() || undefined })
                  }
                  className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* 4-Side Widths */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Espessura por Lado (px)
              </span>
              <button
                type="button"
                onClick={() => patchBorder({ linked: !isLinked })}
                className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
                style={{
                  color: isLinked
                    ? 'var(--studio-accent-text)'
                    : 'var(--studio-text-muted)',
                }}
              >
                {isLinked ? (
                  <>
                    <Link2 className="w-3 h-3" />
                    <span>Vinculado</span>
                  </>
                ) : (
                  <>
                    <Unlink2 className="w-3 h-3" />
                    <span>Por lado</span>
                  </>
                )}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { key: 'top', label: 'Top' },
                  { key: 'right', label: 'Right' },
                  { key: 'bottom', label: 'Bottom' },
                  { key: 'left', label: 'Left' },
                ] as const
              ).map((side) => (
                <div key={side.key} className="flex flex-col gap-0.5">
                  <span
                    className="text-[9px] text-center"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    {side.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={32}
                    value={current[side.key] ?? 0}
                    onChange={(e) =>
                      setSideWidth(side.key, Number(e.target.value))
                    }
                    className="px-1.5 py-1 rounded border text-[11px] text-center"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Per-Corner Radius */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Arredondamento por Canto (px)
              </span>
              <button
                type="button"
                onClick={() => patchBorder({ radiusLinked: !isRadiusLinked })}
                className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
                style={{
                  color: isRadiusLinked
                    ? 'var(--studio-accent-text)'
                    : 'var(--studio-text-muted)',
                }}
              >
                {isRadiusLinked ? (
                  <>
                    <Link2 className="w-3 h-3" />
                    <span>Igual</span>
                  </>
                ) : (
                  <>
                    <Unlink2 className="w-3 h-3" />
                    <span>Individual</span>
                  </>
                )}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { key: 'radiusTopLeft', label: 'Sup E' },
                  { key: 'radiusTopRight', label: 'Sup D' },
                  { key: 'radiusBottomRight', label: 'Inf D' },
                  { key: 'radiusBottomLeft', label: 'Inf E' },
                ] as const
              ).map((corner) => (
                <div key={corner.key} className="flex flex-col gap-0.5">
                  <span
                    className="text-[9px] text-center"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    {corner.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    placeholder="-"
                    value={current[corner.key] ?? ''}
                    onChange={(e) =>
                      e.target.value === ''
                        ? patchBorder({ [corner.key]: undefined })
                        : setCornerRadius(corner.key, Number(e.target.value))
                    }
                    className="px-1.5 py-1 rounded border text-[11px] text-center"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
