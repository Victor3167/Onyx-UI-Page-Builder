import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  Columns2,
  Database,
  Frame,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  MessageSquare,
  MousePointerClick,
  Plus,
  Puzzle,
  Search,
  ShoppingBag,
  Sparkles,
  Type,
} from 'lucide-react';
import { useOptionalBuilder } from './store/BuilderContext';
import type { BuilderBlockType, LeftPanelTab } from './store/types';
import {
  BLOCK_CATEGORIES,
  BLOCK_REGISTRY_LIST,
  getAllBlockSchemas,
} from './registry/blockRegistry';
import type { BlockCategory } from './registry/schemaTypes';
import { useRegisteredPlugins } from './plugins/pluginRegistry';
import { LayerNavigator } from './panels/LayerNavigator';
import { SymbolsPanel } from './panels/SymbolsPanel';
import { SiteThemePanel } from './panels/SiteThemePanel';
import { PageSeoPanel } from './panels/PageSeoPanel';
import {
  FREE_ATOMIC_PRESETS,
  FREE_CANVAS_PRESETS,
  type FreeAtomicPresetType,
  type FreeCanvasPresetId,
} from './layout/canvas/freeElementPresets';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
} from './layout/canvas/canvasTypes';
import { normalizeLayoutContainerProps } from './layout/layoutTypes';
import {
  findCanvasParentFrame,
  getCanvasNodeDisplayLabel,
  resolveDefaultContainerFrameId,
} from './layout/canvas/nodeTreeUtils';

const CATEGORY_ICONS: Record<
  BlockCategory,
  React.ComponentType<{ className?: string }>
> = {
  'E-commerce': ShoppingBag,
  'Layout & Hero': LayoutGrid,
  'Social Proof': MessageSquare,
  Conversion: Sparkles,
  'CMS & Dinâmico': Database,
  Plugins: Puzzle,
};

const FREE_PRESET_ICONS: Record<
  FreeCanvasPresetId,
  React.ComponentType<{ className?: string }>
> = {
  'section-frame': Frame,
  'flex-row-2': Columns2,
  'grid-3-cards': LayoutGrid,
  'hero-free': LayoutTemplate,
};

const FREE_ATOMIC_ICONS: Record<
  FreeAtomicPresetType,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  heading: Heading2,
  paragraph: Type,
  button: MousePointerClick,
  image: ImageIcon,
};

const TAB_TITLES: Record<LeftPanelTab, string> = {
  layers: 'Camadas',
  blocks: 'Inserir',
  symbols: 'Símbolos',
  theme: 'Tema & Fontes',
  seo: 'SEO & Metadados',
};

export const BLOCK_PALETTE = BLOCK_CATEGORIES.map((category) => ({
  category,
  icon: CATEGORY_ICONS[category],
  blocks: BLOCK_REGISTRY_LIST.filter((b) => b.category === category).map((b) => ({
    type: b.type,
    label: b.label,
    desc: b.description,
  })),
}));

export interface BlockPaletteSidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
  onAddBlock?: (type: BuilderBlockType) => void;
}

export const BlockPaletteSidebar = ({
  isOpen: propIsOpen,
  onToggle: propOnToggle,
  onAddBlock: propOnAddBlock,
}: BlockPaletteSidebarProps) => {
  const ctx = useOptionalBuilder();
  useRegisteredPlugins();
  const [searchTerm, setSearchTerm] = useState('');
  const [fallbackTab] = useState<LeftPanelTab>('blocks');

  const isOpen = propIsOpen ?? ctx?.isLeftPanelOpen ?? true;
  const onToggle =
    propOnToggle ?? (() => ctx?.setIsLeftPanelOpen(!ctx.isLeftPanelOpen));
  const onAddBlock =
    propOnAddBlock ?? ((type: BuilderBlockType) => ctx?.addBlock(type));
  const activeTab = ctx?.leftPanelTab ?? fallbackTab;

  const normalizedQuery = searchTerm.toLowerCase().trim();

  const filteredFreePresets = FREE_CANVAS_PRESETS.filter(
    (p) =>
      !normalizedQuery ||
      p.label.toLowerCase().includes(normalizedQuery) ||
      p.desc.toLowerCase().includes(normalizedQuery)
  );

  const filteredFreeAtomics = FREE_ATOMIC_PRESETS.filter(
    (a) =>
      !normalizedQuery ||
      a.label.toLowerCase().includes(normalizedQuery) ||
      a.desc.toLowerCase().includes(normalizedQuery)
  );

  let activeTargetFrameLabel: string | null = null;
  if (ctx?.selectedBlock?.type === 'LayoutContainer') {
    const layoutCfg = normalizeLayoutContainerProps(ctx.selectedBlock.props);
    const root = layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
    if (ctx.activeLayoutNodeId) {
      const hit = findCanvasNode(root, ctx.activeLayoutNodeId);
      const targetFrame =
        hit?.node.kind === 'frame'
          ? hit.node
          : findCanvasParentFrame(root, ctx.activeLayoutNodeId);
      if (targetFrame) {
        activeTargetFrameLabel = getCanvasNodeDisplayLabel(targetFrame);
      }
    } else {
      const defaultFrameId = resolveDefaultContainerFrameId(root);
      const defaultHit = findCanvasNode(root, defaultFrameId);
      activeTargetFrameLabel = defaultHit
        ? getCanvasNodeDisplayLabel(defaultHit.node)
        : ctx.selectedBlock.customLabel || 'Layout Container';
    }
  }
  const closedSectionLabel =
    ctx?.selectedBlock && ctx.selectedBlock.type !== 'LayoutContainer'
      ? ctx.selectedBlock.customLabel ||
        getAllBlockSchemas(ctx.enabledPluginIds).find(
          (s) => s.type === ctx.selectedBlock?.type
        )?.label ||
        String(ctx.selectedBlock.type)
      : null;

  const handleDragStartBlock = (e: React.DragEvent, type: BuilderBlockType) => {
    ctx?.setDraggingPaletteItem({ kind: 'block', value: String(type) });
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.setData('application/x-onyx-block', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragStartFreePreset = (
    e: React.DragEvent,
    presetId: FreeCanvasPresetId
  ) => {
    ctx?.setDraggingPaletteItem({ kind: 'free-preset', value: presetId });
    e.dataTransfer.setData('application/x-onyx-free-preset', presetId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragStartFreeAtomic = (
    e: React.DragEvent,
    atomicType: FreeAtomicPresetType
  ) => {
    ctx?.setDraggingPaletteItem({ kind: 'free-atomic', value: atomicType });
    e.dataTransfer.setData('application/x-onyx-free-atomic', atomicType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handlePaletteDragEnd = () => {
    ctx?.setDraggingPaletteItem(null);
  };

  const allSchemas = getAllBlockSchemas(ctx?.enabledPluginIds);
  const dynamicPalette = BLOCK_CATEGORIES.map((category) => ({
    category,
    icon: CATEGORY_ICONS[category],
    blocks: allSchemas
      .filter((b) => b.category === category)
      .map((b) => ({
        type: b.type,
        label: b.label,
        desc: b.description,
      })),
  })).filter((cat) => cat.blocks.length > 0);

  const filteredPalette = dynamicPalette
    .map((cat) => ({
      ...cat,
      blocks: cat.blocks.filter(
        (b) =>
          !normalizedQuery ||
          b.label.toLowerCase().includes(normalizedQuery) ||
          b.desc.toLowerCase().includes(normalizedQuery)
      ),
    }))
    .filter((cat) => cat.blocks.length > 0);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 288, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="border-r flex flex-col shrink-0 overflow-hidden select-none z-20"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <div className="w-[288px] h-full flex flex-col">
            {/* Compact Header + Collapse */}
            <div
              className="px-3.5 py-2.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                {TAB_TITLES[activeTab]}
              </span>
              <button
                type="button"
                onClick={onToggle}
                className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-black/5"
                style={{ color: 'var(--studio-text-secondary)' }}
                title="Recolher painel"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Search (only on Inserir / Blocks tab) */}
            {activeTab === 'blocks' && (
              <div
                className="p-3 border-b"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--studio-text-muted)' }}
                  />
                  <input
                    type="text"
                    placeholder="Buscar elemento ou bloco..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-lg pl-8 pr-3 py-1.5 text-xs border focus:outline-none transition-all"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-primary)',
                    }}
                  />
                </div>
              </div>
            )}

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-3 studio-scrollbar">
              {activeTab === 'blocks' && (
                <div className="flex flex-col gap-5">
                  {/* TOP SECTION: ELEMENTOS LIVRES (CANVAS) */}
                  {(filteredFreePresets.length > 0 ||
                    filteredFreeAtomics.length > 0) && (
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div
                            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                            style={{ color: 'var(--studio-accent-text)' }}
                          >
                            <Frame className="w-3.5 h-3.5" />
                            <span>Elementos Livres (Canvas)</span>
                          </div>
                        </div>

                        {activeTargetFrameLabel ? (
                          <div
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold leading-snug border"
                            style={{
                              backgroundColor: 'var(--studio-accent-soft)',
                              borderColor: 'var(--studio-accent)',
                              color: 'var(--studio-accent-text)',
                            }}
                            title={`Clique insere dentro de "${activeTargetFrameLabel}"`}
                          >
                            Clique insere dentro de: {activeTargetFrameLabel}
                          </div>
                        ) : closedSectionLabel ? (
                          <div
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold leading-snug border"
                            style={{
                              backgroundColor: 'var(--studio-accent-soft)',
                              borderColor: 'var(--studio-accent)',
                              color: 'var(--studio-accent-text)',
                            }}
                            title={`Clique ou arraste converte esta seção em container livre mantendo "${closedSectionLabel}"`}
                          >
                            Clique ou arraste insere dentro de: {closedSectionLabel}
                          </div>
                        ) : (
                          <div
                            className="px-2.5 py-1.5 rounded-lg text-[10px] leading-snug border"
                            style={{
                              backgroundColor: 'var(--studio-surface-subtle)',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-text-secondary)',
                            }}
                          >
                            Selecione uma seção ou arraste sobre qualquer bloco
                            para inserir dentro dele
                          </div>
                        )}
                      </div>

                      {filteredFreePresets.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {filteredFreePresets.map((preset) => {
                            const PresetIcon = FREE_PRESET_ICONS[preset.id];
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                draggable
                                onMouseDown={(e) => {
                                  // Keep canvas selection intact when clicking palette buttons
                                  if (!e.currentTarget.draggable) {
                                    e.preventDefault();
                                  }
                                }}
                                onDragStart={(e) =>
                                  handleDragStartFreePreset(e, preset.id)
                                }
                                onDragEnd={handlePaletteDragEnd}
                                onClick={() => {
                                  if (ctx) ctx.insertFreePreset(preset.id);
                                  else onAddBlock('LayoutContainer');
                                }}
                                className="group flex flex-col items-start gap-1 p-2.5 rounded-xl border text-left transition-all cursor-grab active:cursor-grabbing hover:shadow-xs"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                                title={`${preset.label} — ${preset.desc}`}
                              >
                                <div
                                  className="w-6 h-6 rounded-md flex items-center justify-center"
                                  style={{
                                    backgroundColor: 'var(--studio-accent-soft)',
                                    color: 'var(--studio-accent-text)',
                                  }}
                                >
                                  <PresetIcon className="w-3.5 h-3.5" />
                                </div>
                                <span
                                  className="text-[11px] font-semibold leading-tight truncate w-full"
                                  style={{ color: 'var(--studio-text-primary)' }}
                                >
                                  {preset.label}
                                </span>
                                <span
                                  className="text-[10px] leading-tight line-clamp-1 w-full"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  {preset.desc}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {filteredFreeAtomics.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                          <div className="grid grid-cols-2 gap-1.5">
                            {filteredFreeAtomics.map((atom) => {
                              const AtomIcon = FREE_ATOMIC_ICONS[atom.type];
                              return (
                                <button
                                  key={atom.type}
                                  type="button"
                                  draggable
                                  onDragStart={(e) =>
                                    handleDragStartFreeAtomic(e, atom.type)
                                  }
                                  onDragEnd={handlePaletteDragEnd}
                                  onClick={() => {
                                    if (ctx) {
                                      ctx.insertFreeAtomicElement(atom.type);
                                    } else {
                                      onAddBlock('LayoutContainer');
                                    }
                                  }}
                                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-grab active:cursor-grabbing hover:shadow-xs"
                                  style={{
                                    backgroundColor: 'var(--studio-surface-subtle)',
                                    borderColor: 'var(--studio-border)',
                                  }}
                                  title={
                                    activeTargetFrameLabel
                                      ? `Inserir ${atom.label} dentro de ${activeTargetFrameLabel}`
                                      : `Criar seção livre com ${atom.label}`
                                  }
                                >
                                  <AtomIcon
                                    className="w-3.5 h-3.5 shrink-0"
                                    style={{ color: 'var(--studio-accent-text)' }}
                                  />
                                  <div className="min-w-0">
                                    <div
                                      className="text-[11px] font-semibold truncate"
                                      style={{ color: 'var(--studio-text-primary)' }}
                                    >
                                      {atom.label}
                                    </div>
                                    <div
                                      className="text-[9px] truncate"
                                      style={{
                                        color: 'var(--studio-text-secondary)',
                                      }}
                                    >
                                      {atom.desc}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* READY-MADE LIBRARY BLOCKS */}
                  {filteredPalette.length === 0 &&
                  filteredFreePresets.length === 0 &&
                  filteredFreeAtomics.length === 0 ? (
                    <div
                      className="text-center text-xs py-8"
                      style={{ color: 'var(--studio-text-muted)' }}
                    >
                      Nenhum elemento ou bloco encontrado
                    </div>
                  ) : (
                    filteredPalette.map((category) => {
                      const CatIcon = category.icon;
                      return (
                        <div key={category.category} className="flex flex-col gap-2">
                          <div
                            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-1"
                            style={{ color: 'var(--studio-accent-text)' }}
                          >
                            <CatIcon className="w-3.5 h-3.5" />
                            <span>{category.category}</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {category.blocks.map((block) => (
                              <div
                                key={block.type}
                                draggable
                                onDragStart={(e) =>
                                  handleDragStartBlock(e, block.type)
                                }
                                onDragEnd={handlePaletteDragEnd}
                                onClick={() => onAddBlock(block.type)}
                                className="group flex items-center justify-between p-2.5 rounded-xl border cursor-grab active:cursor-grabbing transition-all hover:shadow-xs"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor =
                                    'var(--studio-accent)';
                                  e.currentTarget.style.backgroundColor =
                                    'var(--studio-surface-subtle)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor =
                                    'var(--studio-border)';
                                  e.currentTarget.style.backgroundColor =
                                    'var(--studio-surface)';
                                }}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div
                                    className="p-1.5 rounded-lg shrink-0 transition-colors"
                                    style={{
                                      backgroundColor:
                                        'var(--studio-surface-subtle)',
                                      color: 'var(--studio-text-secondary)',
                                    }}
                                  >
                                    <GripVertical className="w-3.5 h-3.5" />
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <span
                                      className="text-xs font-semibold truncate"
                                      style={{ color: 'var(--studio-text-primary)' }}
                                    >
                                      {block.label}
                                    </span>
                                    <span
                                      className="text-[11px] line-clamp-1"
                                      style={{
                                        color: 'var(--studio-text-secondary)',
                                      }}
                                    >
                                      {block.desc}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddBlock(block.type);
                                  }}
                                  className="p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                                  style={{
                                    backgroundColor: 'var(--studio-accent-soft)',
                                    color: 'var(--studio-accent-text)',
                                  }}
                                  title="Adicionar ao canvas"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === 'layers' && ctx && <LayerNavigator />}
              {activeTab === 'symbols' && ctx && <SymbolsPanel />}
              {activeTab === 'seo' && ctx && <PageSeoPanel />}
              {activeTab === 'theme' && ctx && <SiteThemePanel />}
            </div>

            {/* Footer Tip */}
            <div
              className="px-3 py-2 border-t text-[11px] flex items-center justify-center text-center"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
                color: 'var(--studio-text-secondary)',
              }}
            >
              {activeTab === 'blocks' &&
                'Arraste ou clique para inserir no canvas'}
              {activeTab === 'layers' &&
                'Arraste camadas/nós para aninhar ou reordenar'}
              {activeTab === 'symbols' &&
                'Edições em símbolos propagam entre páginas'}
              {activeTab === 'seo' &&
                'Metadados e Open Graph salvos por página'}
              {activeTab === 'theme' && 'Tema isolado aplicado apenas ao site'}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
