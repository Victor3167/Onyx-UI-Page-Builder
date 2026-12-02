import React from 'react';
import { Eye, RotateCcw, Sparkles } from 'lucide-react';
import type {
  InteractiveStateStyle,
  InteractiveStatesConfig,
  VisualInteractionState,
} from '../store/types';
import type { CanvasSimulateState } from '../layout/canvas/canvasTypes';

interface InteractiveStateControlProps {
  activeState: VisualInteractionState;
  onChangeActiveState: (state: VisualInteractionState) => void;
  states?: InteractiveStatesConfig;
  onChangeStates: (next: InteractiveStatesConfig | undefined) => void;
  simulatedState: CanvasSimulateState;
  onToggleSimulate: (enabled: boolean) => void;
}

const STATE_TABS: readonly { id: VisualInteractionState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'hover', label: 'Hover' },
  { id: 'active', label: 'Active' },
  { id: 'focus', label: 'Focus' },
];

const SHADOW_QUICK_PRESETS: readonly { label: string; value: string }[] = [
  { label: 'Sutil', value: '0 4px 14px rgba(0,0,0,0.12)' },
  { label: 'Elevada', value: '0 18px 40px -10px rgba(0,0,0,0.32)' },
  { label: 'Glow', value: '0 0 24px rgba(22,163,74,0.45)' },
];

function hasStateOverrides(style?: InteractiveStateStyle): boolean {
  if (!style) return false;
  return Boolean(
    style.backgroundColor ||
      style.textColor ||
      style.borderColor ||
      style.boxShadow ||
      typeof style.opacity === 'number' ||
      typeof style.scale === 'number' ||
      typeof style.translateY === 'number' ||
      typeof style.rotate === 'number'
  );
}

export const InteractiveStateControl = ({
  activeState,
  onChangeActiveState,
  states,
  onChangeStates,
  simulatedState,
  onToggleSimulate,
}: InteractiveStateControlProps) => {
  const isNonDefault = activeState !== 'default';
  const stateKey = isNonDefault ? activeState : null;
  const activeOverrides: InteractiveStateStyle = stateKey
    ? (states?.[stateKey] ?? {})
    : {};
  const isSimulatingCurrent = isNonDefault && simulatedState === activeState;

  const patchCurrentState = (patch: Partial<InteractiveStateStyle>) => {
    if (!stateKey) return;
    const baseStates: InteractiveStatesConfig = states ? { ...states } : {};
    const prevEntry: InteractiveStateStyle = baseStates[stateKey]
      ? { ...baseStates[stateKey] }
      : {};
    const nextEntry: InteractiveStateStyle = { ...prevEntry, ...patch };
    onChangeStates({
      ...baseStates,
      [stateKey]: nextEntry,
    });
  };

  const resetCurrentState = () => {
    if (!stateKey || !states) return;
    const nextStates: InteractiveStatesConfig = { ...states };
    delete nextStates[stateKey];
    const hasAnyLeft =
      hasStateOverrides(nextStates.hover) ||
      hasStateOverrides(nextStates.active) ||
      hasStateOverrides(nextStates.focus);
    onChangeStates(hasAnyLeft ? nextStates : undefined);
    if (isSimulatingCurrent) onToggleSimulate(false);
  };

  return (
    <div
      className="p-3 rounded-xl border flex flex-col gap-2.5"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: isNonDefault
          ? 'var(--studio-accent)'
          : 'var(--studio-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Estado Interativo</span>
        </span>
        {isNonDefault && (
          <button
            type="button"
            onClick={resetCurrentState}
            className="inline-flex items-center gap-1 text-[10px] font-semibold hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Resetar overrides deste estado"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Resetar</span>
          </button>
        )}
      </div>

      {/* State Tabs */}
      <div
        className="grid grid-cols-4 gap-1 p-1 rounded-lg border"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
        }}
      >
        {STATE_TABS.map((tab) => {
          const selected = activeState === tab.id;
          const hasDot =
            tab.id !== 'default' && hasStateOverrides(states?.[tab.id]);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeActiveState(tab.id)}
              className="flex items-center justify-center gap-1 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors"
              style={
                selected
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              <span>{tab.label}</span>
              {hasDot && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: '#16A34A' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {isNonDefault && (
        <div className="flex flex-col gap-2.5 pt-1">
          {/* Simulate State Toggle (Edit Mode only) */}
          <button
            type="button"
            onClick={() => onToggleSimulate(!isSimulatingCurrent)}
            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={
              isSimulatingCurrent
                ? {
                    backgroundColor: '#16A34A',
                    borderColor: '#16A34A',
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-primary)',
                  }
            }
          >
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <span>Simular estado no canvas</span>
            </span>
            <span className="text-[10px] opacity-85">
              {isSimulatingCurrent ? 'Ativo' : 'Off'}
            </span>
          </button>

          {/* State Colors */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Fundo ({activeState})
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(activeOverrides.backgroundColor || '')
                      ? activeOverrides.backgroundColor
                      : '#16A34A'
                  }
                  onChange={(e) =>
                    patchCurrentState({ backgroundColor: e.target.value })
                  }
                  className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--studio-border)' }}
                />
                <input
                  type="text"
                  placeholder="Herdar"
                  value={activeOverrides.backgroundColor ?? ''}
                  onChange={(e) =>
                    patchCurrentState({
                      backgroundColor: e.target.value.trim() || undefined,
                    })
                  }
                  className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Texto ({activeState})
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(activeOverrides.textColor || '')
                      ? activeOverrides.textColor
                      : '#FFFFFF'
                  }
                  onChange={(e) =>
                    patchCurrentState({ textColor: e.target.value })
                  }
                  className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--studio-border)' }}
                />
                <input
                  type="text"
                  placeholder="Herdar"
                  value={activeOverrides.textColor ?? ''}
                  onChange={(e) =>
                    patchCurrentState({
                      textColor: e.target.value.trim() || undefined,
                    })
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

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Cor da Borda
              </label>
              <input
                type="text"
                placeholder="Ex: #16A34A"
                value={activeOverrides.borderColor ?? ''}
                onChange={(e) =>
                  patchCurrentState({
                    borderColor: e.target.value.trim() || undefined,
                  })
                }
                className="px-2 py-1 rounded border text-[11px] font-mono"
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
                Opacidade (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="100"
                value={activeOverrides.opacity ?? ''}
                onChange={(e) =>
                  patchCurrentState({
                    opacity:
                      e.target.value === ''
                        ? undefined
                        : Math.max(0, Math.min(100, Number(e.target.value))),
                  })
                }
                className="px-2 py-1 rounded border text-[11px]"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>

          {/* Transform in State */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="flex flex-col gap-0.5">
              <label
                className="text-[10px]"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Escala
              </label>
              <input
                type="number"
                step={0.01}
                min={0.5}
                max={1.5}
                placeholder="1.00"
                value={activeOverrides.scale ?? ''}
                onChange={(e) =>
                  patchCurrentState({
                    scale:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="px-2 py-1 rounded border text-[11px]"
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
                Move Y (px)
              </label>
              <input
                type="number"
                step={1}
                placeholder="0"
                value={activeOverrides.translateY ?? ''}
                onChange={(e) =>
                  patchCurrentState({
                    translateY:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="px-2 py-1 rounded border text-[11px]"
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
                Rotação (°)
              </label>
              <input
                type="number"
                step={1}
                placeholder="0"
                value={activeOverrides.rotate ?? ''}
                onChange={(e) =>
                  patchCurrentState({
                    rotate:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                className="px-2 py-1 rounded border text-[11px]"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>

          {/* Box Shadow in State */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Sombra ({activeState})
              </label>
              <div className="flex gap-1">
                {SHADOW_QUICK_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => patchCurrentState({ boxShadow: p.value })}
                    className="px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="Ex: 0 12px 28px rgba(0,0,0,0.25)"
              value={activeOverrides.boxShadow ?? ''}
              onChange={(e) =>
                patchCurrentState({
                  boxShadow: e.target.value.trim() || undefined,
                })
              }
              className="px-2 py-1 rounded border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          {/* Transition Timing */}
          <div
            className="grid grid-cols-2 gap-2 pt-2 border-t"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <div className="flex flex-col gap-0.5">
              <label
                className="text-[10px]"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Transição (ms)
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                step={25}
                value={states?.transitionDurationMs ?? 200}
                onChange={(e) => {
                  const baseStates: InteractiveStatesConfig = states
                    ? { ...states }
                    : {};
                  onChangeStates({
                    ...baseStates,
                    transitionDurationMs: Math.max(
                      0,
                      Math.round(Number(e.target.value) || 0)
                    ),
                  });
                }}
                className="px-2 py-1 rounded border text-[11px]"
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
                Easing
              </label>
              <select
                value={states?.transitionEasing ?? 'ease'}
                onChange={(e) => {
                  const baseStates: InteractiveStatesConfig = states
                    ? { ...states }
                    : {};
                  onChangeStates({
                    ...baseStates,
                    transitionEasing: e.target.value,
                  });
                }}
                className="px-2 py-1 rounded border text-[11px]"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="ease">ease</option>
                <option value="ease-in-out">ease-in-out</option>
                <option value="ease-out">ease-out</option>
                <option value="linear">linear</option>
                <option value="cubic-bezier(0.22, 1, 0.36, 1)">Framer Spring</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
