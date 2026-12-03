import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Code,
  Database,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Inbox,
  Laptop,
  Moon,
  Paintbrush,
  Play,
  Puzzle,
  Redo2,
  Rocket,
  Search,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tablet,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
import { buildStandalonePreviewUrl } from './StandaloneSitePreview';
import {
  ZOOM_PRESETS,
  clampZoomPercent,
  stepZoomPercent,
} from './hooks/useCanvasViewport';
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
  fitScalePercent = 100,
}: BuilderTopbarProps) => {
  const {
    pages,
    activePage,
    selectPage,
    setIsPagesModalOpen,
    blocks,
    previewVariantMode,
    setPreviewVariantMode,
    rerollPreviewVariants,
    collectionItems,
    collections,
    media,
    apiConnections,
    leads,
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
    studioMode,
    setStudioMode,
    isPreviewMode,
    setIsPreviewMode,
    previewSource,
    setPreviewSource,
    flushSaveNow,
    setIsJsonModalOpen,
    setIsCommandPaletteOpen,
    setIsCollectionsModalOpen,
    openMediaManager,
    setIsApiConnectionsModalOpen,
    setIsLeadsModalOpen,
    setIsPluginsModalOpen,
    isSaving,
  } = useBuilder();

  const [widthDraft, setWidthDraft] = useState(String(customViewportWidth));
  const [isZoomMenuOpen, setIsZoomMenuOpen] = useState(false);
  const [isCmsMenuOpen, setIsCmsMenuOpen] = useState(false);
  const [isWidthMenuOpen, setIsWidthMenuOpen] = useState(false);
  const zoomTriggerRef = useRef<HTMLButtonElement | null>(null);
  const topbarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setWidthDraft(String(customViewportWidth));
  }, [customViewportWidth]);

  useEffect(() => {
    if (!isZoomMenuOpen && !isCmsMenuOpen && !isWidthMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setIsZoomMenuOpen(false);
        setIsCmsMenuOpen(false);
        setIsWidthMenuOpen(false);
        zoomTriggerRef.current?.blur();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsZoomMenuOpen(false);
        setIsCmsMenuOpen(false);
        setIsWidthMenuOpen(false);
        zoomTriggerRef.current?.blur();
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isZoomMenuOpen, isCmsMenuOpen, isWidthMenuOpen]);

  const closeZoomMenuSafely = () => {
    setIsZoomMenuOpen(false);
    // Blur trigger so pressing Space for canvas panning never re-opens dropdown
    window.requestAnimationFrame(() => {
      zoomTriggerRef.current?.blur();
    });
  };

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
        className="flex-none h-11 px-3 flex items-center justify-between gap-2 border-b z-30 transition-colors"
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
              className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
              style={
                previewSource === 'draft'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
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
              className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              style={
                previewSource === 'published'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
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
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  style={
                    previewVariantMode === opt.id
                      ? {
                          backgroundColor: 'var(--studio-surface)',
                          color: 'var(--studio-accent-text)',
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
                  className="p-1 rounded-md hover:bg-white/10 cursor-pointer"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  <Dices className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-1 p-0.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            className="p-1 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'desktop'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Desktop"
          >
            <Laptop className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tablet')}
            className="p-1 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'tablet'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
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
            className="p-1 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'mobile'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Mobile (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsPreviewMode(false)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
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

  const effectiveZoomPercent =
    zoom === 'fit'
      ? clampZoomPercent(fitScalePercent)
      : clampZoomPercent(zoom);

  return (
    <header
      ref={topbarRef}
      className="flex-none h-11 px-3 flex items-center justify-between gap-2 border-b z-30 transition-colors select-none"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Left: Brand + Work Mode Switcher (Design | CMS | Forms | Plugins) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center text-white font-bold text-[11px] shadow-xs"
            style={{
              background: 'linear-gradient(135deg, #15803D 0%, #16A34A 100%)',
            }}
          >
            O
          </div>
          <span className="hidden lg:inline font-semibold text-xs tracking-tight">
            Onyx
          </span>
        </div>

        <div
          className="h-4 w-px hidden sm:block"
          style={{ backgroundColor: 'var(--studio-border)' }}
        />

        {/* Mode Switcher */}
        <div className="relative flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              setStudioMode('design');
              setIsCmsMenuOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
            style={
              studioMode === 'design'
                ? {
                    backgroundColor: 'var(--studio-surface-subtle)',
                    color: 'var(--studio-text-primary)',
                    boxShadow: 'inset 0 0 0 1px var(--studio-border)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Paintbrush className="w-3 h-3" />
            <span>Design</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStudioMode('cms');
              setIsCmsMenuOpen((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer hover:bg-white/5"
            style={
              studioMode === 'cms' || isCmsMenuOpen
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Database className="w-3 h-3" />
            <span>CMS</span>
            <ChevronDown className="w-2.5 h-2.5 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCmsMenuOpen(false);
              setStudioMode('forms');
              setIsLeadsModalOpen(true);
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer hover:bg-white/5"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            <Inbox className="w-3 h-3" />
            <span>Forms</span>
            {leads.length > 0 && (
              <span
                className="px-1 rounded text-[9px] font-semibold"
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
            onClick={() => {
              setIsCmsMenuOpen(false);
              setStudioMode('plugins');
              setIsPluginsModalOpen(true);
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer hover:bg-white/5"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            <Puzzle className="w-3 h-3" />
            <span>Plugins</span>
          </button>

          {isCmsMenuOpen && (
            <div
              className="absolute left-0 top-9 w-56 rounded-xl border shadow-2xl p-1.5 z-50 flex flex-col gap-0.5"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border-strong)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setIsCmsMenuOpen(false);
                  setIsCollectionsModalOpen(true);
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
              >
                <span className="flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Coleções Dinâmicas
                </span>
                <span className="text-[10px] font-mono opacity-60">
                  {collections.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCmsMenuOpen(false);
                  openMediaManager();
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
              >
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Biblioteca de Mídia
                </span>
                <span className="text-[10px] font-mono opacity-60">
                  {media.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCmsMenuOpen(false);
                  setIsApiConnectionsModalOpen(true);
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/10 cursor-pointer text-left"
              >
                <span className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Central de APIs
                </span>
                <span className="text-[10px] font-mono opacity-60">
                  {apiConnections.length}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center: Page Selector (Homepage ▾) + Breakpoints + Zoom Dropdown */}
      <div className="flex items-center gap-1.5">
        {/* Page Selector */}
        <div
          className="flex items-center rounded-md border px-1.5 h-7"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full mr-1.5 shrink-0"
            style={{
              backgroundColor: isPublishedClean ? '#16A34A' : '#F59E0B',
            }}
            title={
              isPublishedClean
                ? 'Publicada'
                : activePage.hasUnpublishedChanges
                ? 'Alterações não publicadas'
                : 'Rascunho'
            }
          />
          <FileText
            className="w-3 h-3 mr-1 shrink-0"
            style={{ color: 'var(--studio-text-secondary)' }}
          />
          <select
            value={activePage.id}
            onChange={(e) => selectPage(e.target.value)}
            className="bg-transparent text-[11px] font-medium pr-1 focus:outline-none cursor-pointer max-w-[115px] sm:max-w-[155px]"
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
          <button
            type="button"
            onClick={() => setIsPagesModalOpen(true)}
            className="p-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
            style={{ color: 'var(--studio-text-muted)' }}
            title="Gerenciar Páginas & SEO"
          >
            <Settings2 className="w-3 h-3" />
          </button>
        </div>

        {/* Breakpoints (Desktop | Tablet | Phone + Custom Width Popover) */}
        <div
          className="relative flex items-center gap-0.5 p-0.5 rounded-md border h-7"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            className="p-1 rounded transition-colors cursor-pointer"
            style={
              viewMode === 'desktop'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Desktop (1280px)"
          >
            <Laptop className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tablet')}
            className="p-1 rounded transition-colors cursor-pointer"
            style={
              viewMode === 'tablet'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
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
            className="p-1 rounded transition-colors cursor-pointer"
            style={
              viewMode === 'mobile'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Mobile (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsWidthMenuOpen((prev) => !prev)}
            className="hidden xl:inline-flex items-center gap-0.5 px-1 rounded transition-colors cursor-pointer text-[10px] font-mono"
            style={
              viewMode === 'custom'
                ? {
                    backgroundColor: 'var(--studio-selection-soft)',
                    color: 'var(--studio-selection-text)',
                  }
                : { color: 'var(--studio-text-muted)' }
            }
            title="Largura customizada"
          >
            <SlidersHorizontal className="w-3 h-3" />
          </button>

          {isWidthMenuOpen && (
            <div
              className="absolute left-0 top-8 w-44 rounded-xl border shadow-2xl p-2.5 z-50 flex flex-col gap-1.5"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border-strong)',
              }}
            >
              <label
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Largura da prancheta (px)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={320}
                  max={1920}
                  value={widthDraft}
                  onChange={(e) => setWidthDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitCustomWidth();
                      setIsWidthMenuOpen(false);
                    }
                  }}
                  className="w-full px-2 py-1 text-xs font-mono rounded border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    commitCustomWidth();
                    setIsWidthMenuOpen(false);
                  }}
                  className="px-2 py-1 rounded text-[11px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: '#3B82F6' }}
                >
                  OK
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Zoom Dropdown (Ycode ViewportZoomControls pattern) */}
        <div className="relative">
          <button
            ref={zoomTriggerRef}
            type="button"
            onClick={() => {
              if (isZoomMenuOpen) {
                closeZoomMenuSafely();
              } else {
                setIsZoomMenuOpen(true);
              }
            }}
            className="flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] font-mono transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
            title="Zoom da prancheta (Ctrl+Scroll ou Ctrl+/-)"
          >
            <span>
              {zoom === 'fit'
                ? `${effectiveZoomPercent}%`
                : `${effectiveZoomPercent}%`}
            </span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {isZoomMenuOpen && (
            <div
              className="absolute right-0 top-8 w-44 rounded-xl border shadow-2xl p-1 z-50 flex flex-col gap-0.5 text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border-strong)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setZoom(stepZoomPercent(effectiveZoomPercent, 'in'));
                  closeZoomMenuSafely();
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ZoomIn className="w-3.5 h-3.5 opacity-75" />
                  Zoom in
                </span>
                <kbd className="text-[10px] font-mono opacity-55">⌘+</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(stepZoomPercent(effectiveZoomPercent, 'out'));
                  closeZoomMenuSafely();
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ZoomOut className="w-3.5 h-3.5 opacity-75" />
                  Zoom out
                </span>
                <kbd className="text-[10px] font-mono opacity-55">⌘-</kbd>
              </button>

              <div
                className="h-px my-1"
                style={{ backgroundColor: 'var(--studio-border)' }}
              />

              <button
                type="button"
                onClick={() => {
                  setZoom('fit');
                  closeZoomMenuSafely();
                }}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                style={
                  zoom === 'fit'
                    ? { color: 'var(--studio-selection-text)' }
                    : undefined
                }
              >
                <span>Fit ({fitScalePercent}%)</span>
                <kbd className="text-[10px] font-mono opacity-55">⌘1</kbd>
              </button>

              {ZOOM_PRESETS.map((preset) => {
                const isSelected = zoom !== 'fit' && zoom === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setZoom(preset);
                      closeZoomMenuSafely();
                    }}
                    className="flex items-center justify-between px-2.5 py-1 rounded-lg hover:bg-white/10 cursor-pointer"
                    style={
                      isSelected
                        ? { color: 'var(--studio-selection-text)' }
                        : undefined
                    }
                  >
                    <span className="font-mono">{preset}%</span>
                    {preset === 100 && (
                      <kbd className="text-[10px] font-mono opacity-55">⌘0</kbd>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Undo/Redo, Ctrl+K, Play Preview, Export </>, Theme, Publish */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span
          className="hidden 2xl:inline text-[10px] mr-0.5"
          style={{ color: 'var(--studio-text-muted)' }}
        >
          {isSaving ? 'Salvando...' : 'Salvo'}
        </span>

        {/* Undo / Redo */}
        <div
          className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-md border h-7"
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
              'p-1 rounded transition-colors',
              canUndo
                ? 'cursor-pointer hover:bg-white/10'
                : 'opacity-30 cursor-not-allowed'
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
              'p-1 rounded transition-colors',
              canRedo
                ? 'cursor-pointer hover:bg-white/10'
                : 'opacity-30 cursor-not-allowed'
            )}
            style={{ color: 'var(--studio-text-primary)' }}
            title="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          className="hidden xl:flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] transition-colors cursor-pointer hover:bg-white/5"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title="Busca Rápida (Ctrl+K)"
        >
          <Search className="w-3 h-3" />
          <kbd className="text-[10px] font-mono opacity-80">⌘K</kbd>
        </button>

        {/* Play / Preview */}
        <div
          className="flex items-center rounded-md border overflow-hidden h-7"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setIsPreviewMode(true)}
            className="p-1.5 transition-colors cursor-pointer hover:bg-white/10"
            style={{ color: 'var(--studio-text-primary)' }}
            title="Play · Preview inline no estúdio"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>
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
            className="p-1.5 border-l transition-colors cursor-pointer hover:bg-white/10"
            style={{
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-secondary)',
            }}
            title="Abrir Preview em nova aba"
          >
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsJsonModalOpen(true)}
          className="hidden lg:flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] font-medium transition-colors cursor-pointer hover:bg-white/5"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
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
          onClick={toggleStudioTheme}
          className="h-7 w-7 flex items-center justify-center rounded-md border transition-colors cursor-pointer hover:bg-white/5"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title={
            studioTheme === 'light'
              ? 'Alternar estúdio para Dark Grafite'
              : 'Alternar estúdio para Light Mode'
          }
        >
          {studioTheme === 'light' ? (
            <Moon className="w-3.5 h-3.5" />
          ) : (
            <Sun className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-semibold text-white transition-colors shadow-xs cursor-pointer"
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
