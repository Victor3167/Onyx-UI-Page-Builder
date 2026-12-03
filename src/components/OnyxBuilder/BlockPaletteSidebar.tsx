import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  Database,
  FileText,
  History,
  Home,
  LayoutGrid,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Plus,
  Puzzle,
  RotateCcw,
  SearchCode,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useOptionalBuilder } from './store/BuilderContext';
import type { BuilderBlockType, LeftPanelTab } from './store/types';
import { BLOCK_CATEGORIES, BLOCK_REGISTRY_LIST } from './registry/blockRegistry';
import type { BlockCategory } from './registry/schemaTypes';
import { LayerNavigator } from './panels/LayerNavigator';
import { SymbolsPanel } from './panels/SymbolsPanel';
import { SiteThemePanel } from './panels/SiteThemePanel';
import { PageSeoPanel } from './panels/PageSeoPanel';
import { QuickInsertPopover } from './panels/QuickInsertPopover';
import { runPageAudit } from './audit/pageAuditEngine';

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

const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 380;
const DEFAULT_SIDEBAR_WIDTH = 256;

export const BlockPaletteSidebar = ({
  isOpen: propIsOpen,
  onToggle: propOnToggle,
  onAddBlock: _propOnAddBlock,
}: BlockPaletteSidebarProps) => {
  const ctx = useOptionalBuilder();
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const [isProjectMenuOpen, setIsProjectMenuOpen] = useState(false);
  const resizeStartXRef = useRef(0);
  const resizeStartWidthRef = useRef(DEFAULT_SIDEBAR_WIDTH);

  const isOpen = propIsOpen ?? ctx?.isLeftPanelOpen ?? true;
  const onToggle =
    propOnToggle ?? (() => ctx?.setIsLeftPanelOpen(!ctx.isLeftPanelOpen));
  const activeTab: LeftPanelTab = ctx?.leftPanelTab ?? 'layers';

  const auditReport = useMemo(() => {
    if (!ctx) return null;
    return runPageAudit({
      page: ctx.activePage,
      siteTheme: ctx.siteTheme,
      globalHeader: ctx.globalHeader,
      media: ctx.media,
    });
  }, [ctx]);

  const auditIssues =
    (auditReport?.errorsCount ?? 0) + (auditReport?.warningsCount ?? 0);

  const handleResizeMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    resizeStartXRef.current = e.clientX;
    resizeStartWidthRef.current = sidebarWidth;
    setIsResizing(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - resizeStartXRef.current;
      const next = Math.max(
        MIN_SIDEBAR_WIDTH,
        Math.min(MAX_SIDEBAR_WIDTH, resizeStartWidthRef.current + delta)
      );
      setSidebarWidth(next);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  if (!isOpen) {
    return (
      <>
        <div
          className="shrink-0 border-r flex flex-col items-center py-2 w-10 z-20"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={onToggle}
            className="p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Abrir painel Layers & Pages"
          >
            <ChevronLeft className="w-4 h-4 rotate-180" />
          </button>
          {ctx && (
            <button
              type="button"
              onClick={() => ctx.setIsQuickInsertOpen((prev) => !prev)}
              className="mt-2 p-1.5 rounded-md transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-selection-soft)',
                color: 'var(--studio-selection-text)',
              }}
              title="Adicionar elemento (+)"
            >
              <Plus
                className={`w-4 h-4 transition-transform duration-150 ${
                  ctx.isQuickInsertOpen ? 'rotate-45' : ''
                }`}
              />
            </button>
          )}
        </div>
        {ctx && (
          <QuickInsertPopover
            isOpen={ctx.isQuickInsertOpen}
            leftOffsetPx={48}
            onClose={() => ctx.setIsQuickInsertOpen(false)}
          />
        )}
      </>
    );
  }

  const isPrimaryTreeMode = activeTab === 'layers' || activeTab === 'blocks';
  const isPagesTab = activeTab === 'pages';
  const isUtilityTab =
    activeTab === 'theme' || activeTab === 'symbols' || activeTab === 'seo';

  const handleSelectUtilityTab = (tab: 'theme' | 'symbols' | 'seo') => {
    if (!ctx) return;
    ctx.setIsQuickInsertOpen(false);
    setIsProjectMenuOpen(false);
    if (ctx.leftPanelTab === tab) {
      ctx.setLeftPanelTab('layers');
    } else {
      ctx.setLeftPanelTab(tab);
    }
  };

  return (
    <>
      <aside
        className="relative shrink-0 border-r flex flex-col select-none z-20 h-full"
        style={{
          width: `${sidebarWidth}px`,
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
        }}
      >
        {/* Top Segmented Tabs: Layers | Pages (Ycode LeftSidebar Pattern) */}
        <div
          className="px-2.5 pt-2.5 pb-2 border-b flex items-center gap-1.5 shrink-0"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div
            className="flex-1 grid grid-cols-2 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                ctx?.setLeftPanelTab('layers');
              }}
              className="py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
              style={
                !isPagesTab && !isUtilityTab
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-text-primary)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Layers
            </button>
            <button
              type="button"
              onClick={() => {
                ctx?.setIsQuickInsertOpen(false);
                ctx?.setLeftPanelTab('pages');
              }}
              className="py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
              style={
                isPagesTab
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-text-primary)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Pages
            </button>
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            style={{ color: 'var(--studio-text-muted)' }}
            title="Recolher painel esquerdo"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sub-header for Active Section */}
        {isPrimaryTreeMode && (
          <div
            className="px-3 py-2 flex items-center justify-between shrink-0 border-b"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-primary)' }}
            >
              Layers
            </span>
            {ctx && (
              <button
                type="button"
                onClick={() => ctx.setIsQuickInsertOpen((prev) => !prev)}
                className="w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer border"
                style={
                  ctx.isQuickInsertOpen
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        borderColor: '#3B82F6',
                        color: 'var(--studio-selection-text)',
                      }
                    : {
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-primary)',
                      }
                }
                title="Adicionar elemento, frame ou componente Onyx"
              >
                <Plus
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    ctx.isQuickInsertOpen ? 'rotate-45' : 'rotate-0'
                  }`}
                />
              </button>
            )}
          </div>
        )}

        {isPagesTab && (
          <div
            className="px-3 py-2 flex items-center justify-between shrink-0 border-b"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-primary)' }}
            >
              Páginas ({ctx?.pages.length ?? 0})
            </span>
            {ctx && (
              <button
                type="button"
                onClick={() => ctx.setIsPagesModalOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border hover:bg-white/5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
                title="Abrir gerenciador de páginas"
              >
                <Settings2 className="w-3 h-3" />
                <span>Gerenciar</span>
              </button>
            )}
          </div>
        )}

        {isUtilityTab && (
          <div
            className="px-3 py-2 flex items-center justify-between shrink-0 border-b"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <button
              type="button"
              onClick={() => ctx?.setLeftPanelTab('layers')}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--studio-selection-text)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Layers</span>
            </button>
            <span
              className="text-[11px] font-semibold"
              style={{ color: 'var(--studio-text-primary)' }}
            >
              {activeTab === 'theme'
                ? 'Tema & Fontes'
                : activeTab === 'symbols'
                ? 'Símbolos'
                : 'SEO & Metadados'}
            </span>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-2 py-2 studio-scrollbar">
          {isPrimaryTreeMode && ctx && <LayerNavigator />}

          {isPagesTab && ctx && (
            <div className="flex flex-col gap-1">
              {ctx.pages.map((page) => {
                const isActive = page.id === ctx.activePage.id;
                const isPublished =
                  page.status === 'published' && !page.hasUnpublishedChanges;
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => ctx.selectPage(page.id)}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--studio-selection-soft)'
                        : 'transparent',
                      color: isActive
                        ? 'var(--studio-selection-text)'
                        : 'var(--studio-text-primary)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {page.isHome ? (
                        <Home className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">
                          {page.title}
                        </div>
                        <div
                          className="text-[10px] font-mono truncate"
                          style={{ color: 'var(--studio-text-muted)' }}
                        >
                          {page.slug}
                        </div>
                      </div>
                    </div>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: isPublished ? '#16A34A' : '#F59E0B',
                      }}
                      title={
                        isPublished
                          ? 'Publicada'
                          : page.hasUnpublishedChanges
                          ? 'Alterações não publicadas'
                          : 'Rascunho'
                      }
                    />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => ctx.setIsPagesModalOpen(true)}
                className="mt-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium hover:bg-white/5 cursor-pointer"
                style={{
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-secondary)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Página / Template</span>
              </button>
            </div>
          )}

          {activeTab === 'symbols' && ctx && (
            <div className="p-1">
              <SymbolsPanel />
            </div>
          )}
          {activeTab === 'seo' && ctx && (
            <div className="p-1">
              <PageSeoPanel />
            </div>
          )}
          {activeTab === 'theme' && ctx && (
            <div className="p-1">
              <SiteThemePanel />
            </div>
          )}
        </div>

        {/* Compact Studio Utility Footer (zero feature loss without rail clutter) */}
        {ctx && (
          <div
            className="relative h-10 px-2 border-t flex items-center justify-between shrink-0"
            style={{
              borderColor: 'var(--studio-border)',
              backgroundColor: 'var(--studio-surface-subtle)',
            }}
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleSelectUtilityTab('theme')}
                className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-white/10"
                style={
                  activeTab === 'theme'
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        color: 'var(--studio-selection-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
                title="Tema & Fontes do Site"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectUtilityTab('symbols')}
                className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-white/10"
                style={
                  activeTab === 'symbols'
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        color: 'var(--studio-selection-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
                title="Símbolos Reutilizáveis"
              >
                <Bookmark className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectUtilityTab('seo')}
                className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-white/10"
                style={
                  activeTab === 'seo'
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        color: 'var(--studio-selection-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
                title="SEO & Metadados"
              >
                <SearchCode className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsProjectMenuOpen(false);
                  ctx.setIsAiCopilotOpen(true);
                }}
                className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-white/10"
                style={{ color: 'var(--studio-accent-text)' }}
                title="Copiloto de IA"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsProjectMenuOpen((prev) => !prev)}
              className="relative inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium hover:bg-white/10 cursor-pointer"
              style={{ color: 'var(--studio-text-secondary)' }}
              title="Auditoria, Releases, Backup & Reset"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
              <span>Projeto</span>
              {auditIssues > 0 && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      (auditReport?.errorsCount ?? 0) > 0
                        ? '#EF4444'
                        : '#F59E0B',
                  }}
                />
              )}
            </button>

            {isProjectMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-11 right-2 w-56 rounded-xl border shadow-2xl p-1.5 z-50 flex flex-col gap-0.5"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border-strong)',
                  color: 'var(--studio-text-primary)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsProjectMenuOpen(false);
                    ctx.setIsAuditModalOpen(true);
                  }}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck
                      className="w-3.5 h-3.5"
                      style={{
                        color:
                          (auditReport?.errorsCount ?? 0) > 0
                            ? '#EF4444'
                            : (auditReport?.warningsCount ?? 0) > 0
                            ? '#F59E0B'
                            : '#16A34A',
                      }}
                    />
                    Auditoria Pré-Publicação
                  </span>
                  <span className="text-[10px] font-mono opacity-75">
                    {auditReport?.score ?? 100}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsProjectMenuOpen(false);
                    ctx.setIsReleasesModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
                >
                  <History className="w-3.5 h-3.5 opacity-80" />
                  Histórico de Releases
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsProjectMenuOpen(false);
                    ctx.setIsBackupModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
                >
                  <Archive className="w-3.5 h-3.5 opacity-80" />
                  Backup (.onyx.json)
                </button>
                <div
                  className="h-px my-1"
                  style={{ backgroundColor: 'var(--studio-border)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsProjectMenuOpen(false);
                    if (
                      window.confirm(
                        'Restaurar o projeto demo inicial? Alterações locais não exportadas serão substituídas.'
                      )
                    ) {
                      void ctx.resetDemoProject();
                    }
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5 opacity-80" />
                  Resetar Demo
                </button>
              </div>
            )}
          </div>
        )}

        {/* Ycode-style Drag Resize Handle */}
        <div
          onMouseDown={handleResizeMouseDown}
          className="absolute top-0 -right-1 w-2 h-full cursor-col-resize z-30 flex items-center justify-center group/resize"
          title="Redimensionar painel"
        >
          <div className="w-0.5 h-full bg-transparent group-hover/resize:bg-[#3B82F6]/60 transition-colors" />
        </div>
      </aside>

      {isResizing && (
        <div className="fixed inset-0 z-50 cursor-col-resize" />
      )}

      {ctx && (
        <QuickInsertPopover
          isOpen={ctx.isQuickInsertOpen}
          leftOffsetPx={sidebarWidth + 8}
          onClose={() => ctx.setIsQuickInsertOpen(false)}
        />
      )}
    </>
  );
};
