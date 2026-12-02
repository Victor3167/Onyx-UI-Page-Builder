import React, { useState, useEffect, useMemo } from 'react';
import {
  Archive,
  Check,
  Code,
  Database,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  Globe,
  History,
  Image as ImageIcon,
  Inbox,
  Laptop,
  MonitorPlay,
  Moon,
  PanelLeftOpen,
  Puzzle,
  Redo2,
  Rocket,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Undo2,
} from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
import { buildStandalonePreviewUrl } from './StandaloneSitePreview';
import { runPageAudit } from './audit/pageAuditEngine';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface BuilderTopbarProps {
  onExport: () => void;
  fitScalePercent?: number;
}

export const BuilderTopbar = ({
  onExport,
  fitScalePercent,
}: BuilderTopbarProps) => {
  const {
    pages,
    activePage,
    selectPage,
    setIsPagesModalOpen,
    setIsCollectionsModalOpen,
    setIsReleasesModalOpen,
    setIsPluginsModalOpen,
    setIsAiCopilotOpen,
    openMediaManager,
    blocks,
    previewVariantMode,
    setPreviewVariantMode,
    rerollPreviewVariants,
    collectionItems,
    previewItemId,
    viewMode,
    setViewMode,
    customViewportWidth,
    setCustomViewportWidth,
    zoom,
    setZoom,
    canUndo,
    canRedo,
    undo,
    redo,
    studioTheme,
    toggleStudioTheme,
    isPreviewMode,
    setIsPreviewMode,
    previewSource,
    setPreviewSource,
    flushSaveNow,
    isLeftPanelOpen,
    setIsLeftPanelOpen,
    setIsJsonModalOpen,
    setIsCommandPaletteOpen,
    setIsAuditModalOpen,
    setIsBackupModalOpen,
    setIsLeadsModalOpen,
    setIsApiConnectionsModalOpen,
    apiConnections,
    leads,
    siteTheme,
    globalHeader,
    media,
    isSaving,
  } = useBuilder();

  const auditReport = useMemo(
    () =>
      runPageAudit({
        page: activePage,
        siteTheme,
        globalHeader,
        media,
      }),
    [activePage, siteTheme, globalHeader, media]
  );
  const auditIssuesCount = auditReport.errorsCount + auditReport.warningsCount;

  const [widthDraft, setWidthDraft] = useState(String(customViewportWidth));

  useEffect(() => {
    setWidthDraft(String(customViewportWidth));
  }, [customViewportWidth]);

  const commitCustomWidth = () => {
    const parsed = Number.parseInt(widthDraft, 10);
    if (!Number.isNaN(parsed)) {
      setCustomViewportWidth(parsed);
      setViewMode('custom');
    } else {
      setWidthDraft(String(customViewportWidth));
    }
  };

  if (isPreviewMode) {
    const activePreviewItem =
      activePage.kind === 'collection-template'
        ? collectionItems.find((i) => i.id === previewItemId)
        : null;
    const simulatedRoute = activePreviewItem
      ? activePage.slug.replace('[slug]', activePreviewItem.slug)
      : activePage.slug;
    const hasPublished = activePage.publishedContent !== null;

    return (
      <header
        className="flex-none h-14 px-4 flex items-center justify-between gap-2 border-b z-30 transition-colors"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </span>

          <span
            className="text-xs font-mono px-2 py-1 rounded-md border truncate max-w-[220px]"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-secondary)',
            }}
          >
            {simulatedRoute}
          </span>

          {/* Draft vs Published Source Switcher */}
          <div
            className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setPreviewSource('draft')}
              className="px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
              style={
                previewSource === 'draft'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Rascunho
            </button>
            <button
              type="button"
              disabled={!hasPublished}
              onClick={() => setPreviewSource('published')}
              className="px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              style={
                previewSource === 'published'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
              title={
                hasPublished
                  ? 'Visualizar última versão publicada'
                  : 'Esta página ainda não foi publicada'
              }
            >
              Publicado
            </button>
          </div>

          {blocks.some((b) => b.variants && b.variants.length > 1) && (
            <div
              className="hidden lg:flex items-center gap-0.5 p-0.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
              }}
              title="Visualização de Variantes A/B"
            >
              <FlaskConical
                className="w-3.5 h-3.5 mx-1.5"
                style={{ color: 'var(--studio-accent)' }}
              />
              {(
                [
                  { id: 'active', label: 'Ativa' },
                  { id: 'A', label: 'Var A' },
                  { id: 'B', label: 'Var B' },
                  { id: 'weighted', label: 'Sortear %' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreviewVariantMode(opt.id)}
                  className="px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  style={
                    previewVariantMode === opt.id
                      ? {
                          backgroundColor: 'var(--studio-surface)',
                          color: 'var(--studio-accent-text)',
                          boxShadow: 'var(--studio-shadow-sm)',
                        }
                      : { color: 'var(--studio-text-secondary)' }
                  }
                >
                  {opt.label}
                </button>
              ))}
              {previewVariantMode === 'weighted' && (
                <button
                  type="button"
                  onClick={rerollPreviewVariants}
                  className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--studio-accent-text)' }}
                  title="Sortear variantes novamente conforme % de tráfego"
                >
                  <Dices className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            className={cn(
              'p-1.5 rounded-md transition-colors cursor-pointer',
              viewMode === 'desktop' ? 'shadow-xs' : 'hover:opacity-80'
            )}
            style={
              viewMode === 'desktop'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Desktop"
          >
            <Laptop className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tablet')}
            className={cn(
              'p-1.5 rounded-md transition-colors cursor-pointer',
              viewMode === 'tablet' ? 'shadow-xs' : 'hover:opacity-80'
            )}
            style={
              viewMode === 'tablet'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Tablet (768px)"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mobile')}
            className={cn(
              'p-1.5 rounded-md transition-colors cursor-pointer',
              viewMode === 'mobile' ? 'shadow-xs' : 'hover:opacity-80'
            )}
            style={
              viewMode === 'mobile'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Mobile (375px)"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsPreviewMode(false)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
          style={{ backgroundColor: 'var(--studio-primary)' }}
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Voltar ao Editor</span>
        </button>
      </header>
    );
  }

  const isPublishedClean =
    activePage.status === 'published' && !activePage.hasUnpublishedChanges;

  return (
    <header
      className="flex-none h-14 px-3 sm:px-4 flex items-center justify-between gap-2 border-b z-30 transition-colors"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Left: Brand, Page Switcher & Undo/Redo */}
      <div className="flex items-center gap-2 min-w-0">
        {!isLeftPanelOpen && (
          <button
            type="button"
            onClick={() => setIsLeftPanelOpen(true)}
            className="p-2 rounded-lg border transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-accent-text)',
            }}
            title="Abrir painel lateral"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-xs"
            style={{
              background: 'linear-gradient(135deg, #065F46 0%, #16A34A 100%)',
            }}
          >
            O
          </div>
          <span className="hidden xl:inline font-semibold text-sm tracking-tight">
            Onyx CMS
          </span>
        </div>

        {/* Active Page Selector + Pages Manager */}
        <div
          className="flex items-center rounded-lg border p-0.5 ml-1"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <div className="flex items-center gap-1.5 pl-2">
            <FileText
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--studio-accent)' }}
            />
            <select
              value={activePage.id}
              onChange={(e) => selectPage(e.target.value)}
              className="bg-transparent text-xs font-medium py-1 pr-1 focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[170px]"
              style={{ color: 'var(--studio-text-primary)' }}
              title="Trocar página ativa"
            >
              {pages.map((p) => (
                <option
                  key={p.id}
                  value={p.id}
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    color: 'var(--studio-text-primary)',
                  }}
                >
                  {p.title} ({p.slug})
                </option>
              ))}
            </select>
          </div>

          <span
            className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 mx-1 rounded text-[10px] font-semibold"
            style={
              isPublishedClean
                ? { backgroundColor: '#DCFCE7', color: '#065F46' }
                : {
                    backgroundColor: 'var(--studio-surface)',
                    color: activePage.hasUnpublishedChanges
                      ? '#D97706'
                      : 'var(--studio-text-secondary)',
                  }
            }
            title={
              isPublishedClean
                ? 'Versão atual publicada'
                : activePage.hasUnpublishedChanges
                ? 'Possui alterações não publicadas'
                : 'Rascunho'
            }
          >
            {isPublishedClean
              ? 'Publicado'
              : activePage.hasUnpublishedChanges
              ? '● Rascunho'
              : 'Rascunho'}
          </span>

          <button
            type="button"
            onClick={() => setIsPagesModalOpen(true)}
            className="p-1.5 rounded-md hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Gerenciar Páginas"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CMS Modules: Collections, Media, Plugins, Releases, AI Copilot */}
        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsCollectionsModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Gerenciar Coleções Dinâmicas"
          >
            <Database className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden xl:inline">Coleções</span>
          </button>

          <button
            type="button"
            onClick={openMediaManager}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Abrir Biblioteca de Mídia"
          >
            <ImageIcon className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden 2xl:inline">Mídia</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPluginsModalOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Gerenciar Plugins & Extensões"
          >
            <Puzzle className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden 2xl:inline">Plugins</span>
          </button>

          <button
            type="button"
            onClick={() => setIsApiConnectionsModalOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Central de APIs Externas"
          >
            <Globe className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden 2xl:inline">APIs</span>
            {apiConnections.length > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
                style={{
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }}
              >
                {apiConnections.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsReleasesModalOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Histórico de Releases & Rollback"
          >
            <History className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden 2xl:inline">Releases</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLeadsModalOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Leads captados em formulários e newsletters"
          >
            <Inbox className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            <span className="hidden 2xl:inline">Leads</span>
            {leads.length > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
                style={{
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }}
              >
                {leads.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsAiCopilotOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
              color: 'var(--studio-accent-text)',
            }}
            title="Abrir Copiloto de IA"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">IA</span>
          </button>
        </div>

        {/* Undo / Redo */}
        <div
          className="hidden sm:flex items-center gap-0.5 p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className={cn(
              'p-1.5 rounded-md transition-colors',
              canUndo
                ? 'cursor-pointer hover:bg-black/5'
                : 'opacity-35 cursor-not-allowed'
            )}
            style={{ color: 'var(--studio-text-primary)' }}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className={cn(
              'p-1.5 rounded-md transition-colors',
              canRedo
                ? 'cursor-pointer hover:bg-black/5'
                : 'opacity-35 cursor-not-allowed'
            )}
            style={{ color: 'var(--studio-text-primary)' }}
            title="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center: Responsive Viewport + Custom Width + Zoom */}
      <div className="flex items-center gap-1.5">
        <div
          className="flex items-center gap-0.5 p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'desktop'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Desktop (100%)"
          >
            <Laptop className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tablet')}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'tablet'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Tablet (768px)"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mobile')}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'mobile'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Mobile (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>

          <div
            className="hidden 2xl:flex items-center gap-1 pl-1.5 ml-1 border-l"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <button
              type="button"
              onClick={() => setViewMode('custom')}
              className="p-1 rounded transition-colors cursor-pointer"
              style={
                viewMode === 'custom'
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
              title="Largura customizada"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              min={320}
              max={1920}
              value={
                viewMode === 'tablet'
                  ? 768
                  : viewMode === 'mobile'
                  ? 375
                  : viewMode === 'custom'
                  ? widthDraft
                  : ''
              }
              placeholder="Auto"
              onFocus={() => {
                if (viewMode !== 'custom') {
                  const base =
                    viewMode === 'tablet'
                      ? 768
                      : viewMode === 'mobile'
                      ? 375
                      : 1280;
                  setWidthDraft(String(base));
                  setCustomViewportWidth(base);
                  setViewMode('custom');
                }
              }}
              onChange={(e) => setWidthDraft(e.target.value)}
              onBlur={commitCustomWidth}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitCustomWidth();
                  e.currentTarget.blur();
                }
              }}
              className="w-12 px-1 py-0.5 text-[11px] font-mono rounded border focus:outline-none"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor:
                  viewMode === 'custom'
                    ? 'var(--studio-accent)'
                    : 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            />
          </div>
        </div>

        {/* Zoom Controls */}
        <div
          className="hidden xl:flex items-center gap-0.5 p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {([75, 100, 'fit'] as const).map((z) => {
            const isActive = zoom === z;
            const label =
              z === 'fit'
                ? fitScalePercent && fitScalePercent < 100
                  ? `Fit (${fitScalePercent}%)`
                  : 'Fit'
                : `${z}%`;
            return (
              <button
                key={String(z)}
                type="button"
                onClick={() => setZoom(z)}
                className="px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--studio-accent-soft)',
                        color: 'var(--studio-accent-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
                title={`Zoom ${label}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Saving Indicator, Command Palette, Audit, Backup, Theme, Preview, JSON, Publish */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span
          className="hidden 2xl:inline text-[10px] mr-0.5"
          style={{ color: 'var(--studio-text-muted)' }}
        >
          {isSaving ? 'Salvando...' : 'Salvo'}
        </span>

        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title="Abrir Command Palette (Ctrl+K / Cmd+K)"
        >
          <Search className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <kbd className="text-[10px] font-mono opacity-80">⌘K</kbd>
        </button>

        <button
          type="button"
          onClick={() => setIsAuditModalOpen(true)}
          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor:
              auditReport.errorsCount > 0
                ? 'rgba(239, 68, 68, 0.45)'
                : auditReport.warningsCount > 0
                ? 'rgba(245, 158, 11, 0.45)'
                : 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
          title={`Auditoria Pré-Publicação (Score ${auditReport.score}/100 · ${auditIssuesCount} pendência(s))`}
        >
          <ShieldCheck
            className="w-3.5 h-3.5"
            style={{
              color:
                auditReport.errorsCount > 0
                  ? '#EF4444'
                  : auditReport.warningsCount > 0
                  ? '#F59E0B'
                  : 'var(--studio-accent)',
            }}
          />
          <span
            className="px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
            style={
              auditReport.errorsCount > 0
                ? { backgroundColor: 'rgba(239, 68, 68, 0.14)', color: '#DC2626' }
                : auditReport.warningsCount > 0
                ? { backgroundColor: 'rgba(245, 158, 11, 0.16)', color: '#D97706' }
                : {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
            }
          >
            {auditIssuesCount === 0 ? 'OK' : auditIssuesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsBackupModalOpen(true)}
          className="p-2 rounded-lg border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title="Backup & Restauração (.onyx.json)"
        >
          <Archive className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleStudioTheme}
          className="p-2 rounded-lg border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title={
            studioTheme === 'light'
              ? 'Alternar estúdio para Dark Mode'
              : 'Alternar estúdio para Light Mode'
          }
        >
          {studioTheme === 'light' ? (
            <Moon className="w-3.5 h-3.5" />
          ) : (
            <Sun className="w-3.5 h-3.5" />
          )}
        </button>

        <div
          className="flex items-center rounded-lg border overflow-hidden"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              flushSaveNow();
              const url = buildStandalonePreviewUrl({
                pageSlug: activePage.slug,
                source: previewSource,
                itemId:
                  activePage.kind === 'collection-template'
                    ? previewItemId ?? undefined
                    : undefined,
              });
              window.open(url, '_blank');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer hover:bg-black/5"
            style={{ color: 'var(--studio-text-primary)' }}
            title="Visualizar projeto em nova aba (Fullscreen)"
          >
            <ExternalLink
              className="w-3.5 h-3.5"
              style={{ color: 'var(--studio-accent)' }}
            />
            <span className="hidden lg:inline">Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPreviewMode(true)}
            className="px-1.5 py-1.5 border-l transition-colors cursor-pointer hover:bg-black/5"
            style={{
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-secondary)',
            }}
            title="Preview rápido no estúdio (inline)"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsJsonModalOpen(true)}
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title="Exportar TSX Limpo / JSON Headless"
        >
          <Code className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Exportar</span>
        </button>

        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
          style={{ backgroundColor: 'var(--studio-primary)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--studio-primary-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--studio-primary)';
          }}
        >
          {isPublishedClean ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Rocket className="w-3.5 h-3.5" />
          )}
          <span>{isPublishedClean ? 'Publicado' : 'Publicar'}</span>
        </button>
      </div>
    </header>
  );
};
