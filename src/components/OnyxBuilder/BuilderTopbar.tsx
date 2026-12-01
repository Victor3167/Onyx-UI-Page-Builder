import React, { useState, useEffect } from 'react';
import {
  Code,
  Eye,
  EyeOff,
  Laptop,
  Moon,
  PanelLeftOpen,
  Redo2,
  Rocket,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tablet,
  Undo2,
} from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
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
    isLeftPanelOpen,
    setIsLeftPanelOpen,
    setIsJsonModalOpen,
  } = useBuilder();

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
    return (
      <header
        className="flex-none h-14 px-4 flex items-center justify-between border-b z-30 transition-colors"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            Modo Preview
          </span>
          <span className="text-xs hidden sm:inline" style={{ color: 'var(--studio-text-secondary)' }}>
            Visualização interativa sem controles de edição (Esc para sair)
          </span>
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
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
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
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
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
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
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
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'var(--studio-primary)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--studio-primary-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--studio-primary)';
          }}
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Voltar ao Editor</span>
        </button>
      </header>
    );
  }

  return (
    <header
      className="flex-none h-14 px-3 sm:px-4 flex items-center justify-between gap-2 border-b z-30 transition-colors"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Left: Brand & Sidebar Toggle */}
      <div className="flex items-center gap-2.5 min-w-0">
        {!isLeftPanelOpen && (
          <button
            type="button"
            onClick={() => setIsLeftPanelOpen(true)}
            className="p-2 rounded-lg border transition-colors cursor-pointer"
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

        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0"
            style={{
              background: 'linear-gradient(135deg, #065F46 0%, #16A34A 100%)',
            }}
          >
            O
          </div>
          <div className="hidden md:flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight">Onyx Studio</span>
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }}
              >
                v2.0
              </span>
            </div>
          </div>
        </div>

        {/* Undo / Redo */}
        <div
          className="flex items-center gap-0.5 ml-1 sm:ml-2 p-1 rounded-lg border"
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
              canUndo ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5' : 'opacity-35 cursor-not-allowed'
            )}
            style={{ color: 'var(--studio-text-primary)' }}
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className={cn(
              'p-1.5 rounded-md transition-colors',
              canRedo ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5' : 'opacity-35 cursor-not-allowed'
            )}
            style={{ color: 'var(--studio-text-primary)' }}
            title="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Responsive Viewport + Custom Width + Zoom */}
      <div className="flex items-center gap-2 overflow-x-auto">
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
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Desktop (100%)"
          >
            <Laptop className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tablet')}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'tablet'
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Tablet (768px)"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mobile')}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={
              viewMode === 'mobile'
                ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
                : { color: 'var(--studio-text-secondary)' }
            }
            title="Mobile (375px)"
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <div
            className="hidden sm:flex items-center gap-1 pl-1.5 ml-1 border-l"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            <button
              type="button"
              onClick={() => setViewMode('custom')}
              className="p-1 rounded transition-colors cursor-pointer"
              style={
                viewMode === 'custom'
                  ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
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
                  const base = viewMode === 'tablet' ? 768 : viewMode === 'mobile' ? 375 : 1280;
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
              className="w-14 px-1.5 py-0.5 text-xs font-mono rounded border focus:outline-none"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: viewMode === 'custom' ? 'var(--studio-accent)' : 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
              title="Largura do viewport em px (320 - 1920)"
            />
            <span className="text-[11px] pr-1" style={{ color: 'var(--studio-text-muted)' }}>
              px
            </span>
          </div>
        </div>

        {/* Zoom Controls */}
        <div
          className="hidden lg:flex items-center gap-0.5 p-1 rounded-lg border"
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
                className="px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
                style={
                  isActive
                    ? { backgroundColor: 'var(--studio-accent-soft)', color: 'var(--studio-accent-text)' }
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

      {/* Right: Studio Theme, Preview, JSON, Publish */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsPreviewMode(true)}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
          title="Visualizar página (Preview)"
        >
          <Eye className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span className="hidden sm:inline">Preview</span>
        </button>

        <button
          type="button"
          onClick={() => setIsJsonModalOpen(true)}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
          title="Inspecionar JSON e Schema"
        >
          <Code className="w-3.5 h-3.5" />
          <span>JSON</span>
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
          <Rocket className="w-3.5 h-3.5" />
          <span>Publicar</span>
        </button>
      </div>
    </header>
  );
};
