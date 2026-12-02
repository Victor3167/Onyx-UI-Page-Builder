import React from 'react';
import { AlertTriangle, Maximize2 } from 'lucide-react';
import type {
  CanvasFrameNode,
  CanvasNode,
  CanvasPosition,
  CanvasSizing,
  CanvasSizingMode,
} from './canvasTypes';

interface NodeSizingControlsProps {
  node: CanvasNode;
  parentFrame: CanvasFrameNode | null;
  onPatchNode: (patch: Partial<CanvasNode>) => void;
  onMakeParentRelative?: (parentId: string) => void;
}

const SIZE_MODES: readonly { id: CanvasSizingMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'fill', label: 'Fill' },
  { id: 'fixed', label: 'Px' },
  { id: 'percent', label: '%' },
];

export const NodeSizingControls = ({
  node,
  parentFrame,
  onPatchNode,
  onMakeParentRelative,
}: NodeSizingControlsProps) => {
  const sizing: CanvasSizing = node.sizing ?? {};
  const position: CanvasPosition = node.position ?? 'relative';
  const parentIsFlex = parentFrame?.display === 'flex';
  const parentIsGrid = parentFrame?.display === 'grid';
  const isRoot = node.kind === 'frame' && node.id === 'layout-root';

  const parentNeedsRelative =
    !isRoot &&
    position === 'absolute' &&
    parentFrame !== null &&
    (parentFrame.position ?? 'static') === 'static';

  const patchSizing = (patch: Partial<CanvasSizing>) => {
    onPatchNode({
      sizing: { ...sizing, ...patch },
    });
  };

  return (
    <div
      className="flex flex-col gap-3 p-3 rounded-xl border"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="flex items-center gap-1.5">
        <Maximize2 className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          Dimensionamento & Posição
        </span>
      </div>

      {/* Width Mode */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Largura (Width)
          </span>
          {(sizing.widthMode === 'fixed' || sizing.widthMode === 'percent') && (
            <input
              type="number"
              min={0}
              max={sizing.widthMode === 'percent' ? 100 : 2400}
              value={
                sizing.widthMode === 'fixed'
                  ? (sizing.widthPx ?? 320)
                  : (sizing.widthPercent ?? 100)
              }
              onChange={(e) => {
                const n = Math.max(0, Number(e.target.value) || 0);
                patchSizing(
                  sizing.widthMode === 'fixed'
                    ? { widthPx: n }
                    : { widthPercent: Math.min(100, n) }
                );
              }}
              className="w-20 px-2 py-0.5 rounded border text-xs text-right font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          )}
        </div>
        <div
          className="grid grid-cols-4 gap-1 p-0.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {SIZE_MODES.map((m) => {
            const active = (sizing.widthMode ?? 'fill') === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  patchSizing({
                    widthMode: m.id,
                    ...(m.id === 'fixed' && sizing.widthPx == null ? { widthPx: 320 } : {}),
                    ...(m.id === 'percent' && sizing.widthPercent == null
                      ? { widthPercent: 50 }
                      : {}),
                  })
                }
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
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Height Mode */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Altura (Height)
          </span>
          {(sizing.heightMode === 'fixed' || sizing.heightMode === 'percent') && (
            <input
              type="number"
              min={0}
              max={sizing.heightMode === 'percent' ? 100 : 2400}
              value={
                sizing.heightMode === 'fixed'
                  ? (sizing.heightPx ?? 240)
                  : (sizing.heightPercent ?? 100)
              }
              onChange={(e) => {
                const n = Math.max(0, Number(e.target.value) || 0);
                patchSizing(
                  sizing.heightMode === 'fixed'
                    ? { heightPx: n }
                    : { heightPercent: Math.min(100, n) }
                );
              }}
              className="w-20 px-2 py-0.5 rounded border text-xs text-right font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          )}
        </div>
        <div
          className="grid grid-cols-4 gap-1 p-0.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {SIZE_MODES.map((m) => {
            const active = (sizing.heightMode ?? 'auto') === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  patchSizing({
                    heightMode: m.id,
                    ...(m.id === 'fixed' && sizing.heightPx == null
                      ? { heightPx: 240 }
                      : {}),
                    ...(m.id === 'percent' && sizing.heightPercent == null
                      ? { heightPercent: 100 }
                      : {}),
                  })
                }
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
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Min / Max constraints */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="flex flex-col gap-0.5">
          <label
            className="text-[10px]"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Min W (px)
          </label>
          <input
            type="number"
            min={0}
            placeholder="Auto"
            value={sizing.minWidthPx ?? ''}
            onChange={(e) =>
              patchSizing({
                minWidthPx:
                  e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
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
            Max W (px)
          </label>
          <input
            type="number"
            min={0}
            placeholder="Auto"
            value={sizing.maxWidthPx ?? ''}
            onChange={(e) =>
              patchSizing({
                maxWidthPx:
                  e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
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
            Min H (px)
          </label>
          <input
            type="number"
            min={0}
            placeholder="Auto"
            value={sizing.minHeightPx ?? ''}
            onChange={(e) =>
              patchSizing({
                minHeightPx:
                  e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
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

      {/* Contextual Flex Child Controls */}
      {parentIsFlex && !isRoot && (
        <div
          className="pt-2 border-t flex flex-col gap-2"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Item no Pai Flex
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={sizing.flexGrow === 1 ? '1' : '0'}
              onChange={(e) => patchSizing({ flexGrow: Number(e.target.value) })}
              className="px-1.5 py-1 rounded border text-[11px]"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
              title="Flex Grow"
            >
              <option value="0">Grow: 0</option>
              <option value="1">Grow: 1 (Expandir)</option>
            </select>
            <select
              value={sizing.flexShrink === 0 ? '0' : '1'}
              onChange={(e) => patchSizing({ flexShrink: Number(e.target.value) })}
              className="px-1.5 py-1 rounded border text-[11px]"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
              title="Flex Shrink"
            >
              <option value="1">Shrink: 1</option>
              <option value="0">Shrink: 0 (Fixo)</option>
            </select>
            <select
              value={sizing.alignSelf ?? 'auto'}
              onChange={(e) =>
                patchSizing({
                  alignSelf: e.target.value as CanvasSizing['alignSelf'],
                })
              }
              className="px-1.5 py-1 rounded border text-[11px]"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
              title="Align Self"
            >
              <option value="auto">Self: Auto</option>
              <option value="flex-start">Self: Início</option>
              <option value="center">Self: Centro</option>
              <option value="flex-end">Self: Fim</option>
              <option value="stretch">Self: Esticar</option>
            </select>
          </div>
        </div>
      )}

      {/* Contextual Grid Child Span */}
      {parentIsGrid && !isRoot && (
        <div
          className="pt-2 border-t flex flex-col gap-2"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Span no Grid Pai
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={
                sizing.gridColSpan === undefined ? '1' : String(sizing.gridColSpan)
              }
              onChange={(e) =>
                patchSizing({
                  gridColSpan:
                    e.target.value === 'full'
                      ? 'full'
                      : Number(e.target.value) || 1,
                })
              }
              className="px-2 py-1 rounded border text-[11px]"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <option value="1">1 Coluna</option>
              <option value="2">Ocupar 2 Cols</option>
              <option value="3">Ocupar 3 Cols</option>
              <option value="4">Ocupar 4 Cols</option>
              <option value="full">Linha Inteira</option>
            </select>

            <select
              value={
                sizing.gridRowSpan === undefined ? '1' : String(sizing.gridRowSpan)
              }
              onChange={(e) =>
                patchSizing({ gridRowSpan: Number(e.target.value) || 1 })
              }
              className="px-2 py-1 rounded border text-[11px]"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <option value="1">1 Linha</option>
              <option value="2">Ocupar 2 Linhas</option>
              <option value="3">Ocupar 3 Linhas</option>
              <option value="4">Ocupar 4 Linhas</option>
            </select>
          </div>
        </div>
      )}

      {/* Node Positioning (with Guardrail #2 containment for position: absolute) */}
      {!isRoot && (
        <div
          className="pt-2 border-t flex flex-col gap-2"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Posicionamento
            </span>
            <select
              value={position}
              onChange={(e) =>
                onPatchNode({
                  position: e.target.value as CanvasPosition,
                })
              }
              className="px-2 py-1 rounded border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <option value="relative">Relative</option>
              <option value="static">Static</option>
              <option value="sticky">Sticky</option>
              <option value="absolute">Absolute</option>
            </select>
          </div>

          {parentNeedsRelative && parentFrame && onMakeParentRelative && (
            <div className="p-2 rounded-lg border border-amber-500/40 bg-amber-500/10 flex flex-col gap-1.5 text-[11px]">
              <div className="flex items-start gap-1.5 text-amber-600 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  O Frame pai está <strong>static</strong>. Aplique{' '}
                  <code>relative</code> nele para conter este elemento.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onMakeParentRelative(parentFrame.id)}
                className="self-start px-2 py-1 rounded-md text-[10px] font-semibold bg-amber-500 text-white cursor-pointer hover:opacity-90"
              >
                Aplicar relative no Frame pai
              </button>
            </div>
          )}

          {position !== 'static' && (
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
                    type="number"
                    placeholder="-"
                    value={node.inset?.[side.key] ?? ''}
                    onChange={(e) => {
                      const val =
                        e.target.value === '' ? undefined : Number(e.target.value);
                      const nextInset = node.inset ? { ...node.inset } : {};
                      nextInset[side.key] = val;
                      onPatchNode({
                        inset: nextInset,
                      });
                    }}
                    className="px-1 py-1 rounded border text-[10px] text-center"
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
                  Z
                </span>
                <input
                  type="number"
                  placeholder="auto"
                  value={node.zIndex ?? ''}
                  onChange={(e) =>
                    onPatchNode({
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
