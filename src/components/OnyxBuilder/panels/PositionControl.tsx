import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Move,
  RotateCcw,
} from 'lucide-react';
import type { PositionMode, PositionStyle } from '../store/types';

interface PositionControlProps {
  positionStyle?: PositionStyle;
  onChange: (next: PositionStyle | undefined) => void;
  parentNeedsRelative?: boolean;
  onMakeParentRelative?: () => void;
  defaultOpen?: boolean;
}

const POSITION_MODES: readonly { id: PositionMode; label: string }[] = [
  { id: 'static', label: 'Static' },
  { id: 'relative', label: 'Relative' },
  { id: 'sticky', label: 'Sticky' },
  { id: 'absolute', label: 'Absolute' },
];

export const PositionControl = ({
  positionStyle,
  onChange,
  parentNeedsRelative = false,
  onMakeParentRelative,
  defaultOpen = false,
}: PositionControlProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const current: PositionStyle = positionStyle ?? {};
  const mode: PositionMode = current.position ?? 'static';
  const hasActive = mode !== 'static' || typeof current.zIndex === 'number';

  const patchPosition = (patch: Partial<PositionStyle>) => {
    onChange({
      ...current,
      ...patch,
    });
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
          <Move className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            Posicionamento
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
            title="Resetar posição"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className="p-3 border-t flex flex-col gap-2.5"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div
            className="grid grid-cols-4 gap-1 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            {POSITION_MODES.map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchPosition({ position: opt.id })}
                  className="py-1 rounded text-[10px] font-semibold cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--studio-accent-soft)',
                          color: 'var(--studio-accent-text)',
                        }
                      : { color: 'var(--studio-text-secondary)' }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {parentNeedsRelative && mode === 'absolute' && onMakeParentRelative && (
            <div className="p-2 rounded-lg border border-amber-500/40 bg-amber-500/10 flex flex-col gap-1.5 text-[11px]">
              <div className="flex items-start gap-1.5 text-amber-600 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  O Frame pai está <code>static</code>. Aplique{' '}
                  <code>relative</code> nele para manter este elemento contido.
                </span>
              </div>
              <button
                type="button"
                onClick={onMakeParentRelative}
                className="self-start px-2 py-1 rounded text-[10px] font-semibold bg-amber-500 text-white cursor-pointer hover:opacity-90"
              >
                Aplicar relative no Frame pai
              </button>
            </div>
          )}

          {mode === 'sticky' && (
            <p
              className="text-[10px] leading-snug"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Dica: para <code>sticky</code> funcionar, evite{' '}
              <code>overflow: hidden</code> nos containers ancestrais.
            </p>
          )}

          {mode !== 'static' && (
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { key: 'top', label: 'Top' },
                  { key: 'right', label: 'Right' },
                  { key: 'bottom', label: 'Bot' },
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
                    type="text"
                    placeholder="auto"
                    value={current[side.key] ?? ''}
                    onChange={(e) =>
                      patchPosition({
                        [side.key]: e.target.value.trim() || undefined,
                      })
                    }
                    className="px-1 py-1 rounded border text-[10px] text-center font-mono"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
              ))}
              <div className="flex flex-col gap-0.5">
                <span
                  className="text-[9px] text-center"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Z-Index
                </span>
                <input
                  type="number"
                  placeholder="auto"
                  value={current.zIndex ?? ''}
                  onChange={(e) =>
                    patchPosition({
                      zIndex:
                        e.target.value === ''
                          ? undefined
                          : Math.round(Number(e.target.value)),
                    })
                  }
                  className="px-1 py-1 rounded border text-[10px] text-center"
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
