import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  Boxes,
  ChevronLeft,
  Database,
  Globe,
  GripVertical,
  Layers,
  LayoutGrid,
  MessageSquare,
  Palette,
  Plus,
  Puzzle,
  Search,
  ShoppingBag,
  Sparkles,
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

const LEFT_TABS: readonly {
  id: LeftPanelTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'blocks', label: 'Blocos', shortLabel: 'Blocos', icon: Boxes },
  { id: 'layers', label: 'Camadas', shortLabel: 'Camadas', icon: Layers },
  { id: 'symbols', label: 'Símbolos', shortLabel: 'Símbolos', icon: Bookmark },
  { id: 'seo', label: 'SEO & Metadados', shortLabel: 'SEO', icon: Globe },
  { id: 'theme', label: 'Tema do Site', shortLabel: 'Tema', icon: Palette },
];

export const BlockPaletteSidebar = ({
  isOpen: propIsOpen,
  onToggle: propOnToggle,
  onAddBlock: propOnAddBlock,
}: BlockPaletteSidebarProps) => {
  const ctx = useOptionalBuilder();
  useRegisteredPlugins();
  const [searchTerm, setSearchTerm] = useState('');
  const [fallbackTab, setFallbackTab] = useState<LeftPanelTab>('blocks');

  const isOpen = propIsOpen ?? ctx?.isLeftPanelOpen ?? true;
  const onToggle =
    propOnToggle ?? (() => ctx?.setIsLeftPanelOpen(!ctx.isLeftPanelOpen));
  const onAddBlock =
    propOnAddBlock ?? ((type: BuilderBlockType) => ctx?.addBlock(type));
  const activeTab = ctx?.leftPanelTab ?? fallbackTab;
  const setActiveTab = ctx?.setLeftPanelTab ?? setFallbackTab;

  const handleDragStart = (e: React.DragEvent, type: BuilderBlockType) => {
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.setData('application/x-onyx-block', type);
    e.dataTransfer.effectAllowed = 'copy';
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

  const filteredPalette = dynamicPalette.map((cat) => ({
    ...cat,
    blocks: cat.blocks.filter(
      (b) =>
        b.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.desc.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((cat) => cat.blocks.length > 0);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="border-r flex flex-col shrink-0 overflow-hidden select-none z-20"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <div className="w-[320px] h-full flex flex-col">
            {/* Header + Close */}
            <div
              className="px-3.5 py-2.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                {LEFT_TABS.find((t) => t.id === activeTab)?.label}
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

            {/* Navigation Tabs */}
            <div
              className="grid grid-cols-5 gap-1 p-1.5 border-b"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
              }}
            >
              {LEFT_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const disabled = !ctx && tab.id !== 'blocks';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-40"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--studio-accent-soft)',
                            color: 'var(--studio-accent-text)',
                          }
                        : {
                            color: 'var(--studio-text-secondary)',
                          }
                    }
                    title={tab.label}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="truncate max-w-full">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Search (only on Blocks tab) */}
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
                    placeholder="Buscar bloco..."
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
                  {filteredPalette.length === 0 ? (
                    <div
                      className="text-center text-xs py-8"
                      style={{ color: 'var(--studio-text-muted)' }}
                    >
                      Nenhum bloco encontrado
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
                                  handleDragStart(e, block.type)
                                }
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
              className="px-3 py-2 border-t text-[11px] flex items-center justify-center"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
                color: 'var(--studio-text-secondary)',
              }}
            >
              {activeTab === 'blocks' && 'Arraste um bloco para o canvas ou clique'}
              {activeTab === 'layers' && 'Arraste seções para reordenar ou oculte'}
              {activeTab === 'symbols' && 'Edições em símbolos propagam entre páginas'}
              {activeTab === 'seo' && 'Metadados e Open Graph salvos por página'}
              {activeTab === 'theme' && 'Tema isolado aplicado apenas ao site'}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
