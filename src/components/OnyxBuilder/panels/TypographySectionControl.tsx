import React, { useState } from 'react';
import { RotateCcw, Sparkles, Type } from 'lucide-react';
import type {
  BlockWrapperStyle,
  SectionTypographyStyle,
  TextTransformValue,
} from '../store/types';

export interface TypographySectionControlProps {
  wrapperStyle: BlockWrapperStyle;
  availableFonts: readonly { label: string; value: string }[];
  onPatch: (patch: Partial<BlockWrapperStyle>, coalesceSuffix: string) => void;
  onOpenGoogleFonts: () => void;
}

type TypographyTarget = 'heading' | 'body';

function hasTypographyOverrides(typo?: SectionTypographyStyle): boolean {
  if (!typo) return false;
  return Boolean(
    typo.fontFamily ||
      typo.fontSize ||
      typo.fontWeight ||
      typeof typo.lineHeight === 'number' ||
      typeof typo.letterSpacing === 'number' ||
      typeof typo.paragraphSpacing === 'number' ||
      (typo.textTransform && typo.textTransform !== 'none')
  );
}

const FONT_WEIGHT_OPTIONS = [
  { label: 'Herdar', value: '' },
  { label: '300 (Light)', value: '300' },
  { label: '400 (Regular)', value: '400' },
  { label: '500 (Medium)', value: '500' },
  { label: '600 (SemiBold)', value: '600' },
  { label: '700 (Bold)', value: '700' },
  { label: '800 (ExtraBold)', value: '800' },
] as const;

export const TypographySectionControl = ({
  wrapperStyle,
  availableFonts,
  onPatch,
  onOpenGoogleFonts,
}: TypographySectionControlProps) => {
  const [target, setTarget] = useState<TypographyTarget>('heading');

  const keyName =
    target === 'heading' ? 'headingTypography' : 'bodyTypography';
  const currentTypo: SectionTypographyStyle = wrapperStyle[keyName] ?? {};
  const hasAnyOverride =
    hasTypographyOverrides(wrapperStyle.headingTypography) ||
    hasTypographyOverrides(wrapperStyle.bodyTypography);

  const patchTarget = (
    patch: Partial<SectionTypographyStyle>,
    suffix: string
  ) => {
    const nextTypo: SectionTypographyStyle = {
      ...currentTypo,
      ...patch,
    };
    onPatch(
      { [keyName]: nextTypo } as Partial<BlockWrapperStyle>,
      `typo-${target}-${suffix}`
    );
  };

  const handleResetTarget = () => {
    onPatch(
      {
        headingTypography: undefined,
        bodyTypography: undefined,
      },
      'typo-reset'
    );
  };

  return (
    <div
      className="flex flex-col gap-3 pt-3 border-t"
      style={{ borderColor: 'var(--studio-border)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          <Type className="w-3.5 h-3.5" />
          <span>Tipografia da Seção</span>
        </span>
        {hasAnyOverride && (
          <button
            type="button"
            onClick={handleResetTarget}
            className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Limpar todos os overrides tipográficos e herdar do Tema"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Resetar
          </button>
        )}
      </div>

      {/* Sub-tabs: Títulos | Textos */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
        }}
      >
        {(
          [
            {
              id: 'heading',
              label: 'Títulos',
              hasDot: hasTypographyOverrides(wrapperStyle.headingTypography),
            },
            {
              id: 'body',
              label: 'Textos',
              hasDot: hasTypographyOverrides(wrapperStyle.bodyTypography),
            },
          ] as const
        ).map((tab) => {
          const isActive = target === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTarget(tab.id)}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              <span>{tab.label}</span>
              {tab.hasDot && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: '#16A34A' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Font Family */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Família da Fonte
          </label>
          <button
            type="button"
            onClick={onOpenGoogleFonts}
            className="inline-flex items-center gap-1 text-[10px] font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            <Sparkles className="w-2.5 h-2.5" />
            Google Fonts
          </button>
        </div>
        <select
          value={currentTypo.fontFamily ?? ''}
          onChange={(e) =>
            patchTarget(
              { fontFamily: e.target.value || undefined },
              'fontFamily'
            )
          }
          className="w-full px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer focus:outline-none"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        >
          <option value="">Herdar do Tema Global</option>
          {availableFonts.map((font) => (
            <option key={font.value} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </div>

      {/* Font Size & Font Weight */}
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Tamanho (px/rem)
          </label>
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={currentTypo.fontSize ?? ''}
              placeholder="Herdar"
              onChange={(e) =>
                patchTarget(
                  { fontSize: e.target.value.trim() || undefined },
                  'fontSize'
                )
              }
              className="w-full min-w-0 px-2 py-1 rounded-lg border text-xs font-mono focus:outline-none"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Peso
          </label>
          <select
            value={currentTypo.fontWeight ?? ''}
            onChange={(e) =>
              patchTarget(
                { fontWeight: e.target.value || undefined },
                'fontWeight'
              )
            }
            className="w-full px-2 py-1 rounded-lg border text-xs cursor-pointer focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {FONT_WEIGHT_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Line Height */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--studio-text-secondary)' }}>
            Altura da Linha (line-height)
          </span>
          <span className="font-mono font-semibold">
            {typeof currentTypo.lineHeight === 'number'
              ? currentTypo.lineHeight.toFixed(2)
              : 'Auto'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0.9}
            max={2.4}
            step={0.05}
            value={currentTypo.lineHeight ?? (target === 'heading' ? 1.15 : 1.6)}
            onChange={(e) =>
              patchTarget(
                { lineHeight: Number(e.target.value) },
                'lineHeight'
              )
            }
            className="flex-1 accent-[#16A34A] cursor-pointer"
          />
          <input
            type="number"
            min={0.8}
            max={3}
            step={0.05}
            value={
              typeof currentTypo.lineHeight === 'number'
                ? currentTypo.lineHeight
                : ''
            }
            placeholder="Auto"
            onChange={(e) =>
              patchTarget(
                {
                  lineHeight:
                    e.target.value === '' ? undefined : Number(e.target.value),
                },
                'lineHeight'
              )
            }
            className="w-16 px-1.5 py-1 rounded-lg border text-[11px] font-mono text-center"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>
      </div>

      {/* Letter Spacing */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--studio-text-secondary)' }}>
            Espaço entre Letras (em)
          </span>
          <span className="font-mono font-semibold">
            {typeof currentTypo.letterSpacing === 'number'
              ? `${currentTypo.letterSpacing.toFixed(2)}em`
              : 'Auto'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={-0.05}
            max={0.3}
            step={0.01}
            value={currentTypo.letterSpacing ?? 0}
            onChange={(e) =>
              patchTarget(
                { letterSpacing: Number(e.target.value) },
                'letterSpacing'
              )
            }
            className="flex-1 accent-[#16A34A] cursor-pointer"
          />
          <input
            type="number"
            min={-0.1}
            max={0.5}
            step={0.01}
            value={
              typeof currentTypo.letterSpacing === 'number'
                ? currentTypo.letterSpacing
                : ''
            }
            placeholder="Auto"
            onChange={(e) =>
              patchTarget(
                {
                  letterSpacing:
                    e.target.value === '' ? undefined : Number(e.target.value),
                },
                'letterSpacing'
              )
            }
            className="w-16 px-1.5 py-1 rounded-lg border text-[11px] font-mono text-center"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>
      </div>

      {/* Paragraph Spacing (for Body texts) */}
      {target === 'body' && (
        <div className="flex items-center justify-between gap-2">
          <label
            className="text-[11px] font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Espaço entre Parágrafos (px)
          </label>
          <input
            type="number"
            min={0}
            max={64}
            step={2}
            value={
              typeof currentTypo.paragraphSpacing === 'number'
                ? currentTypo.paragraphSpacing
                : ''
            }
            placeholder="Auto"
            onChange={(e) =>
              patchTarget(
                {
                  paragraphSpacing:
                    e.target.value === ''
                      ? undefined
                      : Math.max(0, Number(e.target.value)),
                },
                'paragraphSpacing'
              )
            }
            className="w-20 px-2 py-1 rounded-lg border text-xs font-mono text-center"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>
      )}

      {/* Text Transform */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-medium"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          Caixa / Transformação
        </span>
        <div
          className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {(
            [
              { id: 'none', label: 'Normal' },
              { id: 'uppercase', label: 'AA' },
              { id: 'capitalize', label: 'Aa' },
            ] as const
          ).map((tr) => {
            const active = (currentTypo.textTransform ?? 'none') === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() =>
                  patchTarget(
                    { textTransform: tr.id as TextTransformValue },
                    'textTransform'
                  )
                }
                className="px-2 py-1 rounded text-[10px] font-semibold cursor-pointer transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--studio-surface)',
                        color: 'var(--studio-accent-text)',
                        boxShadow: 'var(--studio-shadow-sm)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
              >
                {tr.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
