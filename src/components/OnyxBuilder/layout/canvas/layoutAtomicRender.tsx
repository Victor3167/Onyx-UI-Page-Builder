import React from 'react';
import { Play } from 'lucide-react';
import {
  resolveVideoEmbedUrl,
  sanitizeEmbedHtml,
  type AtomicElement,
} from '../layoutTypes';

const HEADING_SIZE_CLASS: Record<string, string> = {
  sm: 'text-lg sm:text-xl font-bold',
  md: 'text-xl sm:text-2xl font-bold',
  lg: 'text-2xl sm:text-3xl font-extrabold',
  xl: 'text-3xl sm:text-4xl font-extrabold',
  '2xl': 'text-4xl sm:text-5xl font-black',
};

const PARAGRAPH_SIZE_CLASS: Record<string, string> = {
  xs: 'text-xs leading-relaxed',
  sm: 'text-sm leading-relaxed',
  md: 'text-base leading-relaxed',
  lg: 'text-lg leading-relaxed',
};

const ASPECT_RATIO_CLASS: Record<string, string> = {
  auto: '',
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
  '3/4': 'aspect-[3/4]',
};

const ALIGN_FLEX_CLASS: Record<string, string> = {
  left: 'justify-start text-left',
  center: 'justify-center text-center',
  right: 'justify-end text-right',
};

const TEXT_ALIGN_CLASS: Record<string, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export interface LayoutAtomicRenderOptions {
  isPreviewMode: boolean;
  onNavigatePreview?: (href: string) => void;
  simulateState?: 'hover' | 'active' | 'focus';
  renderEmbeddedBlock?: (
    blockType: string,
    props: Record<string, unknown>
  ) => React.ReactNode;
}

export function renderLayoutAtomicElement(
  el: AtomicElement,
  opts: LayoutAtomicRenderOptions
): React.ReactNode {
  const { isPreviewMode, onNavigatePreview, simulateState, renderEmbeddedBlock } = opts;
  const stateClass =
    simulateState === 'hover'
      ? 'opacity-90 scale-[1.01]'
      : simulateState === 'active'
        ? 'opacity-80 scale-[0.99]'
        : simulateState === 'focus'
          ? 'ring-2 ring-[#16A34A]/50'
          : '';

  switch (el.type) {
    case 'heading': {
      const sizeClass = HEADING_SIZE_CLASS[el.fontSize] ?? HEADING_SIZE_CLASS.xl;
      const alignClass = TEXT_ALIGN_CLASS[el.align] ?? TEXT_ALIGN_CLASS.left;
      const style: React.CSSProperties = el.color
        ? { color: el.color }
        : { color: 'var(--section-text-color, inherit)' };
      const cls = `${sizeClass} ${alignClass} tracking-tight leading-tight ${stateClass}`;
      if (el.tag === 'h1') return <h1 style={style} className={cls}>{el.text}</h1>;
      if (el.tag === 'h3') return <h3 style={style} className={cls}>{el.text}</h3>;
      if (el.tag === 'h4') return <h4 style={style} className={cls}>{el.text}</h4>;
      return <h2 style={style} className={cls}>{el.text}</h2>;
    }

    case 'paragraph': {
      const sizeClass =
        PARAGRAPH_SIZE_CLASS[el.fontSize] ?? PARAGRAPH_SIZE_CLASS.md;
      const alignClass = TEXT_ALIGN_CLASS[el.align] ?? TEXT_ALIGN_CLASS.left;
      return (
        <p
          style={{
            color: el.color || 'var(--section-subtext-color, inherit)',
            opacity: el.color ? 1 : 0.82,
          }}
          className={`${sizeClass} ${alignClass} whitespace-pre-line ${stateClass}`}
        >
          {el.text}
        </p>
      );
    }

    case 'button': {
      const flexAlign = ALIGN_FLEX_CLASS[el.align] ?? ALIGN_FLEX_CLASS.left;
      const radius =
        el.borderRadius || 'var(--effective-radius-button, var(--site-radius-button, 10px))';
      const btnStyle: React.CSSProperties =
        el.variant === 'primary'
          ? {
              backgroundColor: 'var(--site-primary, #16A34A)',
              color: 'var(--site-primary-contrast, #FFFFFF)',
              borderRadius: radius,
            }
          : el.variant === 'outline'
            ? {
                border: '1px solid var(--site-primary, #16A34A)',
                color: 'var(--site-primary, #16A34A)',
                backgroundColor: 'transparent',
                borderRadius: radius,
              }
            : {
                color: 'var(--section-text-color, inherit)',
                backgroundColor: 'transparent',
                borderRadius: radius,
              };

      return (
        <div className={`flex w-full ${flexAlign}`}>
          <a
            href={el.href || '/'}
            data-custom-radius={el.borderRadius ? 'true' : undefined}
            onClick={(e) => {
              if (!isPreviewMode) {
                e.preventDefault();
                return;
              }
              if (onNavigatePreview) {
                e.preventDefault();
                onNavigatePreview(el.href || '/');
              }
            }}
            className={`inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
              el.fullWidth ? 'w-full' : ''
            } ${stateClass}`}
            style={btnStyle}
          >
            {el.label}
          </a>
        </div>
      );
    }

    case 'image': {
      const ratioClass = ASPECT_RATIO_CLASS[el.aspectRatio] ?? '';
      const radius =
        el.borderRadius || 'var(--effective-radius-image, var(--site-radius-image, 12px))';
      if (!el.src) {
        return (
          <div
            className={`w-full ${ratioClass || 'h-48'} border border-dashed border-zinc-500/40 flex items-center justify-center text-xs opacity-60`}
            style={{ borderRadius: radius }}
          >
            Selecione uma imagem no inspetor
          </div>
        );
      }
      return (
        <div
          data-custom-radius={el.borderRadius ? 'true' : undefined}
          className={`w-full overflow-hidden ${ratioClass}`}
          style={{ borderRadius: radius }}
        >
          <img
            src={el.src}
            alt={el.alt || ''}
            data-custom-radius={el.borderRadius ? 'true' : undefined}
            className={`w-full ${ratioClass ? 'h-full' : 'h-auto'} ${
              el.objectFit === 'contain' ? 'object-contain' : 'object-cover'
            }`}
            style={{ borderRadius: radius }}
          />
        </div>
      );
    }

    case 'video': {
      const embedUrl = resolveVideoEmbedUrl(el.url);
      const radius =
        el.borderRadius || 'var(--effective-radius-image, var(--site-radius-image, 12px))';
      if (!embedUrl) {
        return (
          <div
            className="w-full aspect-video border border-dashed border-zinc-500/40 flex flex-col items-center justify-center gap-2 text-xs opacity-70"
            style={{ borderRadius: radius }}
          >
            <Play className="w-6 h-6" />
            <span>Informe uma URL válida do YouTube ou Vimeo</span>
          </div>
        );
      }
      return (
        <div
          className="w-full aspect-video overflow-hidden bg-black"
          style={{ borderRadius: radius }}
        >
          <iframe
            src={embedUrl}
            title={el.title || 'Vídeo incorporado'}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }

    case 'divider':
      return (
        <div
          style={{
            paddingTop: `${el.spacingY}px`,
            paddingBottom: `${el.spacingY}px`,
          }}
        >
          <hr
            className="border-0 w-full"
            style={{
              height: `${el.thickness}px`,
              backgroundColor: el.color || 'rgba(148, 163, 184, 0.35)',
            }}
          />
        </div>
      );

    case 'spacer':
      return <div style={{ height: `${el.heightPx}px` }} aria-hidden="true" />;

    case 'embed': {
      const cleanHtml = sanitizeEmbedHtml(el.html);
      if (!cleanHtml) {
        return (
          <div className="p-4 rounded-xl border border-dashed border-zinc-500/40 text-xs opacity-60 text-center">
            Bloco Embed HTML vazio
          </div>
        );
      }
      return (
        <div
          className="w-full overflow-hidden"
          style={
            typeof el.heightPx === 'number' && el.heightPx > 0
              ? { minHeight: `${el.heightPx}px` }
              : undefined
          }
          dangerouslySetInnerHTML={{ __html: cleanHtml }}
        />
      );
    }

    case 'embedded-block': {
      if (el.embeddedBlockType === 'LayoutContainer') {
        return null;
      }
      if (!renderEmbeddedBlock) {
        return (
          <div className="p-4 rounded-xl border border-dashed border-zinc-500/40 text-xs opacity-60 text-center">
            Componente incorporado: {el.label || el.embeddedBlockType}
          </div>
        );
      }
      return (
        <div className="w-full min-w-0">
          {renderEmbeddedBlock(el.embeddedBlockType, el.embeddedProps)}
        </div>
      );
    }
  }
}