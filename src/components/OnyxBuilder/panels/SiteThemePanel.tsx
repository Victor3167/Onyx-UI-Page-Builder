import React from 'react';
import { Moon, Palette, RotateCcw, Sun } from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';

const COLOR_SWATCHES = [
  '#16A34A',
  '#065F46',
  '#10B981',
  '#2563EB',
  '#7C3AED',
  '#E11D48',
  '#D97706',
  '#111827',
] as const;

const FONT_OPTIONS = [
  { label: 'Inter (Padrão Moderno)', value: 'Inter, system-ui, -apple-system, sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'DM Sans', value: '"DM Sans", system-ui, sans-serif' },
  { label: 'Playfair Display (Editorial)', value: '"Playfair Display", Georgia, serif' },
  { label: 'JetBrains Mono (Tech)', value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: 'System UI', value: 'system-ui, -apple-system, sans-serif' },
] as const;

const RADIUS_OPTIONS = [
  { label: 'Reto', value: '0px' },
  { label: 'Sutil', value: '4px' },
  { label: 'Suave', value: '8px' },
  { label: 'Padrão', value: '12px' },
  { label: 'Arredondado', value: '16px' },
  { label: 'Pílula', value: '24px' },
] as const;

export const SiteThemePanel = () => {
  const { siteTheme, updateSiteTheme, resetSiteTheme } = useBuilder();

  return (
    <div className="flex flex-col gap-5">
      <div
        className="p-3 rounded-xl border text-[11px] leading-relaxed"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-secondary)',
        }}
      >
        Estes tokens isolam o visual da página publicada sem alterar as cores do estúdio.
      </div>

      {/* Site Background Mode */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Modo da Página
        </label>
        <div
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => updateSiteTheme({ mode: 'light' })}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            style={
              siteTheme.mode === 'light'
                ? {
                    backgroundColor: 'var(--studio-surface)',
                    color: 'var(--studio-accent-text)',
                    boxShadow: 'var(--studio-shadow-sm)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Página Clara</span>
          </button>
          <button
            type="button"
            onClick={() => updateSiteTheme({ mode: 'dark' })}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            style={
              siteTheme.mode === 'dark'
                ? {
                    backgroundColor: 'var(--studio-surface)',
                    color: 'var(--studio-accent-text)',
                    boxShadow: 'var(--studio-shadow-sm)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Página Escura</span>
          </button>
        </div>
      </div>

      {/* Primary Color */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Cor Primária
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={siteTheme.primaryColor}
            onChange={(e) => updateSiteTheme({ primaryColor: e.target.value })}
            className="w-9 h-9 rounded-lg border cursor-pointer p-0.5 shrink-0"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
          <input
            type="text"
            value={siteTheme.primaryColor}
            onChange={(e) => updateSiteTheme({ primaryColor: e.target.value })}
            className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={`primary-${hex}`}
              type="button"
              onClick={() => updateSiteTheme({ primaryColor: hex })}
              className="w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer"
              style={{
                backgroundColor: hex,
                borderColor:
                  siteTheme.primaryColor.toLowerCase() === hex.toLowerCase()
                    ? 'var(--studio-text-primary)'
                    : 'var(--studio-border)',
                boxShadow:
                  siteTheme.primaryColor.toLowerCase() === hex.toLowerCase()
                    ? '0 0 0 2px var(--studio-accent)'
                    : 'none',
              }}
              title={hex}
            />
          ))}
        </div>
      </div>

      {/* Secondary Color */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Cor Secundária
        </label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={siteTheme.secondaryColor}
            onChange={(e) => updateSiteTheme({ secondaryColor: e.target.value })}
            className="w-9 h-9 rounded-lg border cursor-pointer p-0.5 shrink-0"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
          <input
            type="text"
            value={siteTheme.secondaryColor}
            onChange={(e) => updateSiteTheme({ secondaryColor: e.target.value })}
            className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
        </div>
      </div>

      {/* Font Family */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Tipografia (Fonte)
        </label>
        <select
          value={siteTheme.fontFamily}
          onChange={(e) => updateSiteTheme({ fontFamily: e.target.value })}
          className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        >
          {FONT_OPTIONS.map((font) => (
            <option key={font.value} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </div>

      {/* Border Radius */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
            Border Radius
          </label>
          <span
            className="text-[11px] font-mono px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              color: 'var(--studio-text-secondary)',
            }}
          >
            {siteTheme.borderRadius}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {RADIUS_OPTIONS.map((opt) => {
            const active = siteTheme.borderRadius === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateSiteTheme({ borderRadius: opt.value })}
                className="py-1.5 px-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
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
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset */}
      <button
        type="button"
        onClick={resetSiteTheme}
        className="mt-2 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-secondary)',
        }}
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Restaurar Tema Padrão</span>
      </button>

      <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--studio-text-muted)' }}>
        <Palette className="w-3.5 h-3.5" />
        <span>Tokens injetados em tempo real via CSS Variables</span>
      </div>
    </div>
  );
};
