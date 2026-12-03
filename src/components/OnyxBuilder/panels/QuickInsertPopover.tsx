import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Box,
  Code2,
  Columns2,
  Database,
  Frame,
  Heading2,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  Minus,
  MousePointerClick,
  Plus,
  Puzzle,
  Rows3,
  Search,
  ShoppingBag,
  Sparkles,
  Square,
  Type,
  Video,
  X,
} from 'lucide-react';
import { useOptionalBuilder } from '../store/BuilderContext';
import type { BuilderBlockType } from '../store/types';
import {
  BLOCK_CATEGORIES,
  getAllBlockSchemas,
} from '../registry/blockRegistry';
import type { BlockCategory } from '../registry/schemaTypes';
import {
  STUDIO_ELEMENT_PRESETS,
  STUDIO_STRUCTURE_PRESETS,
  type FreeAtomicPresetType,
  type FreeCanvasPresetId,
} from '../layout/canvas/freeElementPresets';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
} from '../layout/canvas/canvasTypes';
import { normalizeLayoutContainerProps } from '../layout/layoutTypes';
import {
  findCanvasParentFrame,
  getCanvasNodeDisplayLabel,
  resolveDefaultContainerFrameId,
} from '../layout/canvas/nodeTreeUtils';

type InsertFilterTab = 'all' | 'structure' | 'elements' | 'components';

const STRUCTURE_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  'section-frame': Frame,
  container: LayoutTemplate,
  rows: Rows3,
  columns: Columns2,
  grid: LayoutGrid,
  block: Square,
  separator: Minus,
};

const ELEMENT_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  heading: Heading2,
  paragraph: Type,
  button: MousePointerClick,
  image: ImageIcon,
  video: Video,
  embed: Code2,
};

const CATEGORY_ICONS: Record<
  BlockCategory,
  React.ComponentType<{ className?: string }>
> = {
  'E-commerce': ShoppingBag,
  'Layout & Hero': LayoutGrid,
  'Social Proof': Sparkles,
  Conversion: Sparkles,
  'CMS & Dinâmico': Database,
  Plugins: Puzzle,
};

export interface QuickInsertPopoverProps {
  isOpen: boolean;
  leftOffsetPx: number;
  onClose: () => void;
}

export const QuickInsertPopover = ({
  isOpen,
  leftOffsetPx,
  onClose,
}: QuickInsertPopoverProps) => {
  const ctx = useOptionalBuilder();
  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<InsertFilterTab>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !ctx) return null;

  const isDragging = Boolean(ctx.draggingPaletteItem);
  const q = query.trim().toLowerCase();

  let targetLabel = 'Body (Raiz da Página)';
  if (ctx.selectedBlock?.type === 'LayoutContainer') {
    const cfg = normalizeLayoutContainerProps(ctx.selectedBlock.props);
    const root = cfg.canvasRoot ?? buildCanvasRootFromColumns(cfg);
    if (ctx.activeLayoutNodeId) {
      const hit = findCanvasNode(root, ctx.activeLayoutNodeId);
      const targetFrame =
        hit?.node.kind === 'frame'
          ? hit.node
          : findCanvasParentFrame(root, ctx.activeLayoutNodeId);
      if (targetFrame) {
        targetLabel = getCanvasNodeDisplayLabel(targetFrame);
      }
    } else {
      const defId = resolveDefaultContainerFrameId(root);
      const defHit = findCanvasNode(root, defId);
      targetLabel = defHit
        ? getCanvasNodeDisplayLabel(defHit.node)
        : ctx.selectedBlock.customLabel || 'Layout Container';
    }
  } else if (ctx.selectedBlock) {
    targetLabel =
      ctx.selectedBlock.customLabel || String(ctx.selectedBlock.type);
  }

  const filteredStructures = STUDIO_STRUCTURE_PRESETS.filter(
    (s) =>
      !q ||
      s.label.toLowerCase().includes(q) ||
      s.desc.toLowerCase().includes(q)
  );

  const filteredElements = STUDIO_ELEMENT_PRESETS.filter(
    (el) =>
      !q ||
      el.label.toLowerCase().includes(q) ||
      el.desc.toLowerCase().includes(q)
  );

  const allSchemas = getAllBlockSchemas(ctx.enabledPluginIds);
  const filteredCategories = BLOCK_CATEGORIES.map((category) => ({
    category,
    icon: CATEGORY_ICONS[category],
    blocks: allSchemas.filter(
      (b) =>
        b.category === category &&
        (!q ||
          b.label.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q))
    ),
  })).filter((c) => c.blocks.length > 0);

  const filteredSymbols = ctx.symbols.filter(
    (s) => !q || s.name.toLowerCase().includes(q)
  );

  const handleInsertStructure = (presetId: FreeCanvasPresetId) => {
    ctx.insertFreePreset(presetId);
    onClose();
  };

  const handleInsertElement = (atomicType: FreeAtomicPresetType) => {
    ctx.insertFreeAtomicElement(atomicType);
    onClose();
  };

  const handleInsertBlock = (type: BuilderBlockType) => {
    ctx.addBlock(type);
    onClose();
  };

  const handleInsertSymbol = (symbolId: string) => {
    ctx.insertSymbol(symbolId);
    onClose();
  };

  const showStructure = filterTab === 'all' || filterTab === 'structure';
  const showElements = filterTab === 'all' || filterTab === 'elements';
  const showComponents = filterTab === 'all' || filterTab === 'components';

  return (
    <div
      data-builder-ui="true"
      onClick={(e) => e.stopPropagation()}
      className={`fixed top-12 bottom-3 w-[304px] z-50 rounded-xl border shadow-2xl flex flex-col overflow-hidden transition-opacity duration-100 ${
        isDragging ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        left: `${leftOffsetPx}px`,
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border-strong)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Header */}
      <div
        className="px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold leading-tight">
            Adicionar Elemento
          </div>
          <div
            className="text-[10px] truncate mt-0.5"
            style={{ color: 'var(--studio-selection-text)' }}
            title={`Destino ao clicar: ${targetLabel}`}
          >
            Em: {targetLabel}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          style={{ color: 'var(--studio-text-secondary)' }}
          title="Fechar (Esc)"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search & Group Filter */}
      <div
        className="p-2.5 border-b flex flex-col gap-2 shrink-0"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--studio-text-muted)' }}
          />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar Section, Grid, Heading, Produto..."
            className="w-full rounded-lg pl-8 pr-3 py-1.5 text-xs border focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'structure', label: 'Estrutura' },
              { id: 'elements', label: 'Elementos' },
              { id: 'components', label: 'Onyx UI' },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className="flex-1 py-1 px-1.5 rounded-md text-[10px] font-medium transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        color: 'var(--studio-selection-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Catalog */}
      <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-4 studio-scrollbar">
        {showStructure && filteredStructures.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider px-1"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Estrutura
            </h4>
            <div className="grid grid-cols-2 gap-1.5">
              {filteredStructures.map((item) => {
                const Icon = STRUCTURE_ICONS[item.id] ?? Frame;
                return (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      ctx.setDraggingPaletteItem({
                        kind: 'free-preset',
                        value: item.id,
                      });
                      e.dataTransfer.setData(
                        'application/x-onyx-free-preset',
                        item.id
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onDragEnd={() => {
                      ctx.setDraggingPaletteItem(null);
                      onClose();
                    }}
                    onClick={() => handleInsertStructure(item.id)}
                    className="flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-grab active:cursor-grabbing hover:border-[#3B82F6]/60"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                    title={item.desc}
                  >
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--studio-selection-text)' }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium truncate">
                        {item.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {showElements && filteredElements.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider px-1"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Elementos
            </h4>
            <div className="grid grid-cols-2 gap-1.5">
              {filteredElements.map((item) => {
                const Icon = ELEMENT_ICONS[item.type] ?? Type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      ctx.setDraggingPaletteItem({
                        kind: 'free-atomic',
                        value: item.type,
                      });
                      e.dataTransfer.setData(
                        'application/x-onyx-free-atomic',
                        item.type
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onDragEnd={() => {
                      ctx.setDraggingPaletteItem(null);
                      onClose();
                    }}
                    onClick={() => handleInsertElement(item.type)}
                    className="flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-grab active:cursor-grabbing hover:border-[#3B82F6]/60"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                    title={item.desc}
                  >
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--studio-selection-text)' }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium truncate">
                        {item.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {showComponents && filteredSymbols.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider px-1 flex items-center gap-1"
              style={{ color: 'var(--studio-accent-text)' }}
            >
              <Bookmark className="w-3 h-3" />
              Símbolos Salvos
            </h4>
            <div className="flex flex-col gap-1">
              {filteredSymbols.map((sym) => (
                <button
                  key={sym.id}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-onyx-symbol', sym.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onDragEnd={() => onClose()}
                  onClick={() => handleInsertSymbol(sym.id)}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors cursor-pointer hover:border-[#16A34A]/60"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <span className="truncate font-medium">{sym.name}</span>
                  <Plus className="w-3 h-3 shrink-0 opacity-60" />
                </button>
              ))}
            </div>
          </section>
        )}

        {showComponents &&
          filteredCategories.map((cat) => {
            const CatIcon = cat.icon;
            return (
              <section key={cat.category} className="flex flex-col gap-1.5">
                <h4
                  className="text-[10px] font-semibold uppercase tracking-wider px-1 flex items-center gap-1.5"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  <CatIcon className="w-3 h-3" />
                  <span>{cat.category}</span>
                </h4>
                <div className="flex flex-col gap-1">
                  {cat.blocks.map((blk) => (
                    <button
                      key={blk.type}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        ctx.setDraggingPaletteItem({
                          kind: 'block',
                          value: String(blk.type),
                        });
                        e.dataTransfer.setData('text/plain', String(blk.type));
                        e.dataTransfer.setData(
                          'application/x-onyx-block',
                          String(blk.type)
                        );
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onDragEnd={() => {
                        ctx.setDraggingPaletteItem(null);
                        onClose();
                      }}
                      onClick={() => handleInsertBlock(blk.type)}
                      className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-grab active:cursor-grabbing hover:border-[#3B82F6]/60"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                      title={blk.description}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Box
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium truncate">
                            {blk.label}
                          </div>
                          <div
                            className="text-[10px] truncate"
                            style={{ color: 'var(--studio-text-muted)' }}
                          >
                            {blk.description}
                          </div>
                        </div>
                      </div>
                      <Plus className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-80 transition-opacity" />
                    </button>
                  ))}
                </div>
              </section>
            );
          })}

        {filteredStructures.length === 0 &&
          filteredElements.length === 0 &&
          filteredCategories.length === 0 &&
          filteredSymbols.length === 0 && (
            <div
              className="py-10 text-center text-xs"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Nenhum item encontrado para &ldquo;{query}&rdquo;
            </div>
          )}
      </div>
    </div>
  );
};
