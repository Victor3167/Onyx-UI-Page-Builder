import React from 'react';
import { Moon, Palette, RotateCcw, Sparkles, Sun, Type } from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { RadiusPickerControl } from './RadiusPickerControl';
import { buildAvailableFontOptions } from '../utils/googleFontsLoader';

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

const PAGE_BG_SWATCHES = [
  '#09090B',
  '#2A0A10',
  '#450A0A',
  '#0B1120',
  '#052E16',
  '#1B0F2E',
  '#111827',
  '#FFFFFF',
  '#F6F8F7',
  '#FAF8F5',
  '#FFF1F2',
  '#F0FDF4',
] as const;

const PAGE_GRADIENT_PRESETS = [
  { label: 'Vinho Dark', from: '#2A0A10', to: '#09090B', angle: 135 },
  { label: 'Esmeralda', from: '#052E16', to: '#09090B', angle: 135 },
  { label: 'Marinho', from: '#0B1120', to: '#1E293B', angle: 135 },
  { label: 'Suave Light', from: '#F6F8F7', to: '#DCFCE7', angle: 135 },
] as const;

export const SiteThemePanel = () => {
  const {
    siteTheme,
    updateSiteTheme,
    resetSiteTheme,
    setIsGoogleFontsModalOpen,
  } = useBuilder();
  const activeBgType = siteTheme.backgroundType ?? 'default';
  const importedFontsCount = siteTheme.importedGoogleFonts?.length ?? 0;
  const availableFonts = buildAvailableFontOptions(
    siteTheme.importedGoogleFonts
  );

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
        <span className="text-[10px] leading-snug" style={{ color: 'var(--studio-text-muted)' }}>
          Define o contraste dos textos e cards. Abaixo você pode escolher qualquer cor ou gradiente para o fundo.
        </span>
      </div>

      {/* Custom Page Background Color / Gradient */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Cor de Fundo da Página
        </label>
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {(
            [
              { id: 'default', label: 'Padrão' },
              { id: 'solid', label: 'Cor sólida' },
              { id: 'gradient', label: 'Gradiente' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (opt.id === 'default') {
                  updateSiteTheme({ backgroundType: 'default' });
                } else if (opt.id === 'solid') {
                  updateSiteTheme({
                    backgroundType: 'solid',
                    backgroundColor:
                      siteTheme.backgroundColor ||
                      (siteTheme.mode === 'light' ? '#F6F8F7' : '#2A0A10'),
                  });
                } else {
                  updateSiteTheme({
                    backgroundType: 'gradient',
                    backgroundGradientFrom:
                      siteTheme.backgroundGradientFrom || '#2A0A10',
                    backgroundGradientTo:
                      siteTheme.backgroundGradientTo || '#09090B',
                    backgroundGradientAngle:
                      siteTheme.backgroundGradientAngle ?? 135,
                  });
                }
              }}
              className="py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              style={
                activeBgType === opt.id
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
        </div>

        {activeBgType === 'solid' && (
          <div className="flex flex-col gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(siteTheme.backgroundColor || '')
                    ? siteTheme.backgroundColor
                    : '#2A0A10'
                }
                onChange={(e) =>
                  updateSiteTheme({
                    backgroundType: 'solid',
                    backgroundColor: e.target.value,
                  })
                }
                className="w-9 h-9 rounded-lg border cursor-pointer p-0.5 shrink-0"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
              <input
                type="text"
                value={siteTheme.backgroundColor || ''}
                placeholder={siteTheme.mode === 'light' ? '#FFFFFF' : '#2A0A10'}
                onChange={(e) =>
                  updateSiteTheme({
                    backgroundType: 'solid',
                    backgroundColor: e.target.value,
                  })
                }
                className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PAGE_BG_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    updateSiteTheme({
                      backgroundType: 'solid',
                      backgroundColor: hex,
                    })
                  }
                  className="w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    borderColor:
                      (siteTheme.backgroundColor || '').toLowerCase() ===
                      hex.toLowerCase()
                        ? '#16A34A'
                        : 'var(--studio-border)',
                  }}
                  title={hex}
                />
              ))}
            </div>
          </div>
        )}

        {activeBgType === 'gradient' && (
          <div className="flex flex-col gap-2.5 pt-0.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <span
                  className="text-[10px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Cor Inicial
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(
                        siteTheme.backgroundGradientFrom || ''
                      )
                        ? siteTheme.backgroundGradientFrom
                        : '#2A0A10'
                    }
                    onChange={(e) =>
                      updateSiteTheme({
                        backgroundType: 'gradient',
                        backgroundGradientFrom: e.target.value,
                      })
                    }
                    className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--studio-border)' }}
                  />
                  <input
                    type="text"
                    value={siteTheme.backgroundGradientFrom ?? '#2A0A10'}
                    onChange={(e) =>
                      updateSiteTheme({
                        backgroundType: 'gradient',
                        backgroundGradientFrom: e.target.value,
                      })
                    }
                    className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span
                  className="text-[10px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Cor Final
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(
                        siteTheme.backgroundGradientTo || ''
                      )
                        ? siteTheme.backgroundGradientTo
                        : '#09090B'
                    }
                    onChange={(e) =>
                      updateSiteTheme({
                        backgroundType: 'gradient',
                        backgroundGradientTo: e.target.value,
                      })
                    }
                    className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--studio-border)' }}
                  />
                  <input
                    type="text"
                    value={siteTheme.backgroundGradientTo ?? '#09090B'}
                    onChange={(e) =>
                      updateSiteTheme({
                        backgroundType: 'gradient',
                        backgroundGradientTo: e.target.value,
                      })
                    }
                    className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px]"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Ângulo: <strong>{siteTheme.backgroundGradientAngle ?? 135}°</strong>
              </span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={siteTheme.backgroundGradientAngle ?? 135}
                onChange={(e) =>
                  updateSiteTheme({
                    backgroundType: 'gradient',
                    backgroundGradientAngle: Number(e.target.value),
                  })
                }
                className="w-36 accent-[#16A34A] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-4 gap-1">
              {PAGE_GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    updateSiteTheme({
                      backgroundType: 'gradient',
                      backgroundGradientFrom: preset.from,
                      backgroundGradientTo: preset.to,
                      backgroundGradientAngle: preset.angle,
                      mode: preset.from === '#F6F8F7' ? 'light' : 'dark',
                    })
                  }
                  className="h-6 rounded-md border text-[9px] font-semibold cursor-pointer"
                  style={{
                    backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                    borderColor: 'var(--studio-border)',
                    color: preset.from === '#F6F8F7' ? '#065F46' : '#FFFFFF',
                  }}
                  title={preset.label}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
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

      {/* Global Typography & Google Fonts */}
      <div
        className="flex flex-col gap-3 pt-3 border-t"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--studio-text-primary)' }}
          >
            <Type className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
            Tipografia Global
          </span>
          <button
            type="button"
            onClick={() => setIsGoogleFontsModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <Sparkles className="w-3 h-3" />
            <span>Google Fonts ({importedFontsCount})</span>
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Fonte dos Títulos (Headings)
          </label>
          <select
            value={siteTheme.headingFont ?? ''}
            onChange={(e) => updateSiteTheme({ headingFont: e.target.value })}
            className="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            <option value="">Usar mesma fonte do corpo</option>
            {availableFonts.map((font) => (
              <option key={`head-${font.value}`} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Fonte do Corpo / Textos
          </label>
          <select
            value={siteTheme.bodyFont || siteTheme.fontFamily}
            onChange={(e) =>
              updateSiteTheme({
                bodyFont: e.target.value,
                fontFamily: e.target.value,
              })
            }
            className="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {availableFonts.map((font) => (
              <option key={`body-${font.value}`} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Fonte dos Botões / CTAs
          </label>
          <select
            value={siteTheme.buttonFont ?? ''}
            onChange={(e) => updateSiteTheme({ buttonFont: e.target.value })}
            className="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            <option value="">Usar mesma fonte do corpo</option>
            {availableFonts.map((font) => (
              <option key={`btn-${font.value}`} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Granular Border Radius Tokens */}
      <div
        className="flex flex-col gap-4 pt-3 border-t"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="flex flex-col gap-0.5">
          <span
            className="text-xs font-semibold"
            style={{ color: 'var(--studio-text-primary)' }}
          >
            Arredondamento Granular (Border Radius)
          </span>
          <span
            className="text-[11px]"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Cada categoria de elemento possui seu próprio raio independente.
          </span>
        </div>

        <RadiusPickerControl
          label="Botões e CTAs"
          value={siteTheme.buttonRadius}
          onChange={(next) => updateSiteTheme({ buttonRadius: next })}
        />

        <RadiusPickerControl
          label="Cards e Containers"
          value={siteTheme.cardRadius}
          onChange={(next) => updateSiteTheme({ cardRadius: next })}
        />

        <RadiusPickerControl
          label="Imagens e Banners"
          value={siteTheme.imageRadius}
          onChange={(next) => updateSiteTheme({ imageRadius: next })}
        />

        <RadiusPickerControl
          label="Inputs e Pesquisa"
          value={siteTheme.inputRadius}
          onChange={(next) => updateSiteTheme({ inputRadius: next })}
        />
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
