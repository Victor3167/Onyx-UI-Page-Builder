import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignHorizontalSpaceBetween,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Grid2x2,
  LayoutList,
  Square,
  StretchHorizontal,
  WrapText,
} from 'lucide-react';
import type { CanvasDisplay, CanvasFrameNode } from './canvasTypes';

interface FrameLayoutControlsProps {
  frame: CanvasFrameNode;
  onPatchFrame: (patch: Partial<CanvasFrameNode>) => void;
}

export const FrameLayoutControls = ({
  frame,
  onPatchFrame,
}: FrameLayoutControlsProps) => {
  const isFlex = frame.display === 'flex';
  const isGrid = frame.display === 'grid';
  const currentColsMode = frame.gridColumns === 'auto-fit' ? 'auto-fit' : 'fixed';

  return (
    <div
      className="flex flex-col gap-3 p-3 rounded-xl border"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          Layout do Frame
        </span>
        <span
          className="text-[10px] font-mono"
          style={{ color: 'var(--studio-text-muted)' }}
        >
          {frame.display}
        </span>
      </div>

      {/* Display Switcher */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-lg border"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
        }}
      >
        {(
          [
            { id: 'flex', label: 'Flex', icon: LayoutList },
            { id: 'grid', label: 'Grid', icon: Grid2x2 },
            { id: 'block', label: 'Block', icon: Square },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = frame.display === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                const patch: Partial<CanvasFrameNode> = {
                  display: item.id as CanvasDisplay,
                };
                if (item.id === 'flex') {
                  patch.flexDirection = frame.flexDirection ?? 'column';
                  patch.gap = frame.gap ?? 16;
                } else if (item.id === 'grid') {
                  patch.gridColumns = frame.gridColumns ?? 2;
                  patch.gap = frame.gap ?? 20;
                }
                onPatchFrame(patch);
              }}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Flex Controls */}
      {isFlex && (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <span
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Direção Flex
            </span>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'row', label: 'Linha', icon: ArrowRight },
                  { id: 'column', label: 'Coluna', icon: ArrowDown },
                  { id: 'row-reverse', label: 'Linha Inv.', icon: ArrowLeft },
                  { id: 'column-reverse', label: 'Col. Inv.', icon: ArrowUp },
                ] as const
              ).map((dir) => {
                const Icon = dir.icon;
                const active = (frame.flexDirection ?? 'column') === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => onPatchFrame({ flexDirection: dir.id })}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-medium cursor-pointer"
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
                    title={dir.label}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Justificar (Eixo Principal)
            </span>
            <div className="grid grid-cols-6 gap-1">
              {(
                [
                  { id: 'flex-start', label: 'Início', icon: AlignStartHorizontal },
                  { id: 'center', label: 'Centro', icon: AlignCenterHorizontal },
                  { id: 'flex-end', label: 'Fim', icon: AlignEndHorizontal },
                  { id: 'space-between', label: 'Between', icon: AlignHorizontalSpaceBetween },
                  { id: 'space-around', label: 'Around', icon: AlignHorizontalSpaceAround },
                  { id: 'space-evenly', label: 'Evenly', icon: StretchHorizontal },
                ] as const
              ).map((j) => {
                const Icon = j.icon;
                const active = (frame.justifyContent ?? 'flex-start') === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => onPatchFrame({ justifyContent: j.id })}
                    className="flex items-center justify-center py-1.5 rounded-lg border cursor-pointer"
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
                    title={j.label}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span
              className="text-[10px] font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Alinhar (Eixo Cruzado)
            </span>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'stretch', label: 'Esticar', icon: StretchHorizontal },
                  { id: 'flex-start', label: 'Início', icon: AlignStartVertical },
                  { id: 'center', label: 'Centro', icon: AlignCenterVertical },
                  { id: 'flex-end', label: 'Fim', icon: AlignEndVertical },
                ] as const
              ).map((al) => {
                const Icon = al.icon;
                const active = (frame.alignItems ?? 'stretch') === al.id;
                return (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => onPatchFrame({ alignItems: al.id })}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-medium cursor-pointer"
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
                    title={al.label}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Gap (px)
              </span>
              <input
                type="number"
                min={0}
                max={96}
                step={2}
                value={frame.gap ?? 12}
                onChange={(e) =>
                  onPatchFrame({ gap: Math.max(0, Number(e.target.value) || 0) })
                }
                className="px-2 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Quebra de Linha
              </span>
              <button
                type="button"
                onClick={() =>
                  onPatchFrame({
                    flexWrap: frame.flexWrap === 'wrap' ? 'nowrap' : 'wrap',
                  })
                }
                className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-medium cursor-pointer"
                style={
                  frame.flexWrap === 'wrap'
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
                <WrapText className="w-3.5 h-3.5" />
                <span>{frame.flexWrap === 'wrap' ? 'Wrap' : 'No Wrap'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid Controls */}
      {isGrid && (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onPatchFrame({
                  gridColumns:
                    typeof frame.gridColumns === 'number' ? frame.gridColumns : 2,
                })
              }
              className="py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
              style={
                currentColsMode === 'fixed'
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
              Colunas Fixas
            </button>
            <button
              type="button"
              onClick={() =>
                onPatchFrame({
                  gridColumns: 'auto-fit',
                  gridAutoMinWidthPx: frame.gridAutoMinWidthPx ?? 240,
                })
              }
              className="py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
              style={
                currentColsMode === 'auto-fit'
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
              Auto-Fit
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {currentColsMode === 'fixed' ? (
              <div className="flex flex-col gap-1">
                <label
                  className="text-[10px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Colunas (1–12)
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={typeof frame.gridColumns === 'number' ? frame.gridColumns : 2}
                  onChange={(e) => {
                    const next = Math.max(
                      1,
                      Math.min(12, Math.round(Number(e.target.value) || 1))
                    );
                    onPatchFrame({
                      gridColumns: next,
                      gridTemplateColumns: `repeat(${next}, minmax(0, 1fr))`,
                    });
                  }}
                  className="px-2 py-1 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label
                  className="text-[10px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Larg. Mínima (px)
                </label>
                <input
                  type="number"
                  min={80}
                  max={640}
                  step={20}
                  value={frame.gridAutoMinWidthPx ?? 240}
                  onChange={(e) =>
                    onPatchFrame({
                      gridColumns: 'auto-fit',
                      gridAutoMinWidthPx: Math.max(
                        80,
                        Math.round(Number(e.target.value) || 240)
                      ),
                    })
                  }
                  className="px-2 py-1 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Linhas
              </label>
              <select
                value={frame.gridRows === undefined ? 'auto' : String(frame.gridRows)}
                onChange={(e) =>
                  onPatchFrame({
                    gridRows:
                      e.target.value === 'auto' ? 'auto' : Number(e.target.value),
                  })
                }
                className="px-2 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="auto">Automático</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'linha' : 'linhas'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Gap Coluna (px)
              </label>
              <input
                type="number"
                min={0}
                max={96}
                step={2}
                value={frame.columnGap ?? frame.gap ?? 20}
                onChange={(e) =>
                  onPatchFrame({
                    columnGap: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-2 py-1 rounded-lg border text-xs"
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
                Gap Linha (px)
              </label>
              <input
                type="number"
                min={0}
                max={96}
                step={2}
                value={frame.rowGap ?? frame.gap ?? 20}
                onChange={(e) =>
                  onPatchFrame({
                    rowGap: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="px-2 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
