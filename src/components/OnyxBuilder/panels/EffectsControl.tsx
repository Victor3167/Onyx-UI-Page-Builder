import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Layers, RotateCcw } from 'lucide-react';
import type {
  BoxShadowConfig,
  BoxShadowPreset,
  EffectsStyle,
  OverflowMode,
} from '../store/types';

interface EffectsControlProps {
  effects?: EffectsStyle;
  onChange: (next: EffectsStyle | undefined) => void;
  defaultOpen?: boolean;
}

const SHADOW_PRESETS: readonly { id: BoxShadowPreset; label: string }[] = [
  { id: 'none', label: 'Nenhuma' },
  { id: 'subtle', label: 'Sutil' },
  { id: 'medium', label: 'Média' },
  { id: 'elevated', label: 'Elevada' },
  { id: 'glow', label: 'Glow' },
  { id: 'custom', label: 'Custom' },
];

const OVERFLOW_OPTIONS: readonly { id: OverflowMode; label: string }[] = [
  { id: 'visible', label: 'visible' },
  { id: 'hidden', label: 'hidden' },
  { id: 'clip', label: 'clip' },
  { id: 'auto', label: 'auto' },
];

export const EffectsControl = ({
  effects,
  onChange,
  defaultOpen = false,
}: EffectsControlProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const current: EffectsStyle = effects ?? {};
  const shadow: BoxShadowConfig = current.shadow ?? { preset: 'none' };
  const hasActive = Boolean(
    (typeof current.opacity === 'number' && current.opacity < 100) ||
      (shadow.preset && shadow.preset !== 'none') ||
      (typeof current.backdropBlur === 'number' && current.backdropBlur > 0) ||
      (current.overflow && current.overflow !== 'visible')
  );

  const patchEffects = (patch: Partial<EffectsStyle>) => {
    onChange({
      ...current,
      ...patch,
    });
  };

  const patchShadow = (patch: Partial<BoxShadowConfig>) => {
    patchEffects({
      shadow: {
        ...shadow,
        ...patch,
      },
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
          <Layers className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            Efeitos & Vidro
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
            title="Resetar efeitos"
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
          {/* Opacity */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--studio-text-secondary)' }}>
                Opacidade
              </span>
              <strong>{current.opacity ?? 100}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={current.opacity ?? 100}
              onChange={(e) => {
                const v = Number(e.target.value);
                patchEffects({ opacity: v === 100 ? undefined : v });
              }}
              className="w-full accent-[#16A34A] cursor-pointer"
            />
          </div>

          {/* Backdrop Blur (Glassmorphism) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: 'var(--studio-text-secondary)' }}>
                Backdrop Blur (Glassmorphism)
              </span>
              <strong>{current.backdropBlur ?? 0}px</strong>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={current.backdropBlur ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                patchEffects({ backdropBlur: v === 0 ? undefined : v });
              }}
              className="w-full accent-[#16A34A] cursor-pointer"
            />
          </div>

          {/* Box Shadow Presets + Custom */}
          <div className="flex flex-col gap-1.5">
            <span
              className="text-[11px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Sombra (Box Shadow)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {SHADOW_PRESETS.map((p) => {
                const active = (shadow.preset ?? 'none') === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patchShadow({ preset: p.id })}
                    className="py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--studio-accent-soft)',
                            borderColor: 'var(--studio-accent)',
                            color: 'var(--studio-accent-text)',
                          }
                        : {
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                            color: 'var(--studio-text-secondary)',
                          }
                    }
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {shadow.preset === 'custom' && (
              <div className="flex flex-col gap-2 pt-1.5">
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { key: 'x', label: 'X', fallback: 0 },
                      { key: 'y', label: 'Y', fallback: 10 },
                      { key: 'blur', label: 'Blur', fallback: 24 },
                      { key: 'spread', label: 'Spread', fallback: 0 },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="flex flex-col gap-0.5">
                      <span
                        className="text-[9px] text-center"
                        style={{ color: 'var(--studio-text-muted)' }}
                      >
                        {item.label}
                      </span>
                      <input
                        type="number"
                        value={shadow[item.key] ?? item.fallback}
                        onChange={(e) =>
                          patchShadow({
                            [item.key]: Number(e.target.value) || 0,
                          })
                        }
                        className="px-1.5 py-1 rounded border text-[10px] text-center"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    placeholder="rgba(0,0,0,0.22)"
                    value={shadow.color ?? 'rgba(0,0,0,0.22)'}
                    onChange={(e) => patchShadow({ color: e.target.value })}
                    className="flex-1 px-2 py-1 rounded border text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                  <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(shadow.inset)}
                      onChange={(e) =>
                        patchShadow({ inset: e.target.checked })
                      }
                      className="accent-[#16A34A]"
                    />
                    <span>Inset</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Overflow */}
          <div className="flex flex-col gap-1">
            <span
              className="text-[11px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Overflow
            </span>
            <div className="grid grid-cols-4 gap-1">
              {OVERFLOW_OPTIONS.map((opt) => {
                const active = (current.overflow ?? 'visible') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      patchEffects({
                        overflow: opt.id === 'visible' ? undefined : opt.id,
                      })
                    }
                    className="py-1 rounded border text-[10px] font-mono cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--studio-accent-soft)',
                            borderColor: 'var(--studio-accent)',
                            color: 'var(--studio-accent-text)',
                          }
                        : {
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                            color: 'var(--studio-text-secondary)',
                          }
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
