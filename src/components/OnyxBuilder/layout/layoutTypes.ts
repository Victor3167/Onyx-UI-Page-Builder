import { generateBuilderId } from '../store/types';
import {
  buildCanvasRootFromColumns,
  normalizeCanvasRoot,
  syncColumnsFromCanvasRoot,
  type CanvasFrameNode,
} from './canvas/canvasTypes';

export type LayoutPreset =
  | '1-col'
  | '2-col-50-50'
  | '2-col-60-40'
  | '2-col-40-60'
  | '3-col'
  | '4-col';

export type AtomicElementType =
  | 'heading'
  | 'paragraph'
  | 'button'
  | 'image'
  | 'video'
  | 'divider'
  | 'spacer'
  | 'embed'
  | 'embedded-block';

export type LayoutAlign = 'left' | 'center' | 'right';
export type LayoutVerticalAlign = 'start' | 'center' | 'end' | 'stretch';
export type LayoutHorizontalAlign = 'start' | 'center' | 'end';
export type LayoutMaxWidth = 'full' | '7xl' | '6xl' | '5xl' | '4xl';

export interface HeadingAtomicElement {
  id: string;
  type: 'heading';
  tag: 'h1' | 'h2' | 'h3' | 'h4';
  text: string;
  fontSize: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  color?: string;
  align: LayoutAlign;
}

export interface ParagraphAtomicElement {
  id: string;
  type: 'paragraph';
  text: string;
  fontSize: 'xs' | 'sm' | 'md' | 'lg';
  color?: string;
  align: LayoutAlign;
}

export interface ButtonAtomicElement {
  id: string;
  type: 'button';
  label: string;
  href: string;
  variant: 'primary' | 'outline' | 'ghost';
  borderRadius?: string;
  align: LayoutAlign;
  fullWidth?: boolean;
}

export interface ImageAtomicElement {
  id: string;
  type: 'image';
  src: string;
  alt: string;
  aspectRatio: 'auto' | '16/9' | '4/3' | '1/1' | '3/4';
  borderRadius?: string;
  objectFit?: 'cover' | 'contain';
}

export interface VideoAtomicElement {
  id: string;
  type: 'video';
  url: string;
  title?: string;
  borderRadius?: string;
}

export interface DividerAtomicElement {
  id: string;
  type: 'divider';
  thickness: number;
  color?: string;
  spacingY: number;
}

export interface SpacerAtomicElement {
  id: string;
  type: 'spacer';
  heightPx: number;
}

export interface EmbedAtomicElement {
  id: string;
  type: 'embed';
  html: string;
  heightPx?: number;
}

export interface EmbeddedBlockAtomicElement {
  id: string;
  type: 'embedded-block';
  embeddedBlockType: string;
  embeddedProps: Record<string, unknown>;
  label?: string;
}

export type AtomicElement =
  | HeadingAtomicElement
  | ParagraphAtomicElement
  | ButtonAtomicElement
  | ImageAtomicElement
  | VideoAtomicElement
  | DividerAtomicElement
  | SpacerAtomicElement
  | EmbedAtomicElement
  | EmbeddedBlockAtomicElement;

export interface LayoutColumn {
  id: string;
  verticalAlign?: 'start' | 'center' | 'end';
  elements: AtomicElement[];
}

export interface LayoutContainerConfig {
  layoutPreset: LayoutPreset;
  gap: number;
  verticalAlign: LayoutVerticalAlign;
  horizontalAlign: LayoutHorizontalAlign;
  maxWidth: LayoutMaxWidth;
  stackOnMobile: boolean;
  columns: LayoutColumn[];
  /** Recursive native canvas tree (edit + render; synced with columns). */
  canvasRoot?: CanvasFrameNode;
}

export function commitLayoutCanvasRoot(
  config: LayoutContainerConfig,
  nextRoot: CanvasFrameNode
): LayoutContainerConfig {
  const columns = syncColumnsFromCanvasRoot(
    nextRoot,
    config.layoutPreset,
    config.columns
  );
  return {
    ...config,
    canvasRoot: nextRoot,
    columns,
    gap: nextRoot.gap ?? config.gap,
  };
}

export const LAYOUT_PRESET_OPTIONS: readonly {
  id: LayoutPreset;
  label: string;
  cols: number;
}[] = [
  { id: '1-col', label: '1 Coluna', cols: 1 },
  { id: '2-col-50-50', label: '2 Cols (50/50)', cols: 2 },
  { id: '2-col-60-40', label: '2 Cols (60/40)', cols: 2 },
  { id: '2-col-40-60', label: '2 Cols (40/60)', cols: 2 },
  { id: '3-col', label: '3 Colunas', cols: 3 },
  { id: '4-col', label: '4 Colunas', cols: 4 },
];

export const ATOMIC_ELEMENT_TYPES: readonly {
  type: AtomicElementType;
  label: string;
  shortDesc: string;
}[] = [
  { type: 'heading', label: 'Título', shortDesc: 'H1 a H4' },
  { type: 'paragraph', label: 'Parágrafo', shortDesc: 'Texto livre' },
  { type: 'button', label: 'Botão', shortDesc: 'CTA / Link' },
  { type: 'image', label: 'Imagem', shortDesc: 'Mídia / URL' },
  { type: 'video', label: 'Vídeo', shortDesc: 'YouTube / Vimeo' },
  { type: 'divider', label: 'Divisor', shortDesc: 'Linha horizontal' },
  { type: 'spacer', label: 'Espaçador', shortDesc: 'Altura em px' },
  { type: 'embed', label: 'Embed HTML', shortDesc: 'Iframe seguro' },
];

export function getColumnCountForPreset(preset: LayoutPreset): number {
  switch (preset) {
    case '1-col':
      return 1;
    case '2-col-50-50':
    case '2-col-60-40':
    case '2-col-40-60':
      return 2;
    case '3-col':
      return 3;
    case '4-col':
      return 4;
  }
}

export function getGridTemplateForPreset(preset: LayoutPreset): string {
  switch (preset) {
    case '1-col':
      return 'minmax(0, 1fr)';
    case '2-col-50-50':
      return 'repeat(2, minmax(0, 1fr))';
    case '2-col-60-40':
      return 'minmax(0, 3fr) minmax(0, 2fr)';
    case '2-col-40-60':
      return 'minmax(0, 2fr) minmax(0, 3fr)';
    case '3-col':
      return 'repeat(3, minmax(0, 1fr))';
    case '4-col':
      return 'repeat(4, minmax(0, 1fr))';
  }
}

export function createDefaultAtomicElement(
  type: AtomicElementType
): AtomicElement {
  const id = generateBuilderId('el');
  switch (type) {
    case 'heading':
      return {
        id,
        type: 'heading',
        tag: 'h2',
        text: 'Título da Seção Customizada',
        fontSize: 'xl',
        align: 'left',
      };
    case 'paragraph':
      return {
        id,
        type: 'paragraph',
        text: 'Escreva um texto descritivo claro para explicar seu produto, história ou chamada para ação.',
        fontSize: 'md',
        align: 'left',
      };
    case 'button':
      return {
        id,
        type: 'button',
        label: 'Saiba Mais',
        href: '/',
        variant: 'primary',
        align: 'left',
        fullWidth: false,
      };
    case 'image':
      return {
        id,
        type: 'image',
        src: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
        alt: 'Imagem ilustrativa da seção',
        aspectRatio: '16/9',
        objectFit: 'cover',
      };
    case 'video':
      return {
        id,
        type: 'video',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        title: 'Vídeo de apresentação',
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        thickness: 1,
        spacingY: 16,
      };
    case 'spacer':
      return {
        id,
        type: 'spacer',
        heightPx: 32,
      };
    case 'embed':
      return {
        id,
        type: 'embed',
        html: '<div style="padding: 16px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.12); text-align: center;">Widget / Embed HTML customizado</div>',
        heightPx: 140,
      };
    case 'embedded-block':
      return {
        id,
        type: 'embedded-block',
        embeddedBlockType: 'FeatureGrid',
        embeddedProps: {},
        label: 'Componente Incorporado',
      };
  }
}

export function createDefaultLayoutContainerProps(): LayoutContainerConfig {
  return {
    layoutPreset: '2-col-50-50',
    gap: 28,
    verticalAlign: 'center',
    horizontalAlign: 'start',
    maxWidth: '7xl',
    stackOnMobile: true,
    columns: [
      {
        id: generateBuilderId('col'),
        verticalAlign: 'center',
        elements: [
          {
            id: generateBuilderId('el'),
            type: 'heading',
            tag: 'h2',
            text: 'Construa seções livres com layout em colunas',
            fontSize: 'xl',
            align: 'left',
          },
          {
            id: generateBuilderId('el'),
            type: 'paragraph',
            text: 'Combine títulos, parágrafos, botões, imagens e vídeos do YouTube ou Vimeo em qualquer proporção de colunas.',
            fontSize: 'md',
            align: 'left',
          },
          {
            id: generateBuilderId('el'),
            type: 'button',
            label: 'Explorar Recursos',
            href: '/',
            variant: 'primary',
            align: 'left',
          },
        ],
      },
      {
        id: generateBuilderId('col'),
        verticalAlign: 'center',
        elements: [
          {
            id: generateBuilderId('el'),
            type: 'image',
            src: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
            alt: 'Equipe trabalhando no projeto',
            aspectRatio: '4/3',
            objectFit: 'cover',
          },
        ],
      },
    ],
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const VALID_ALIGN = new Set<LayoutAlign>(['left', 'center', 'right']);

function normalizeAlign(v: unknown): LayoutAlign {
  return typeof v === 'string' && VALID_ALIGN.has(v as LayoutAlign)
    ? (v as LayoutAlign)
    : 'left';
}

export function normalizeAtomicElement(raw: unknown): AtomicElement | null {
  if (!isRecord(raw) || typeof raw.type !== 'string') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : generateBuilderId('el');

  switch (raw.type) {
    case 'heading': {
      const tag =
        raw.tag === 'h1' || raw.tag === 'h2' || raw.tag === 'h3' || raw.tag === 'h4'
          ? raw.tag
          : 'h2';
      const fontSize =
        raw.fontSize === 'sm' ||
        raw.fontSize === 'md' ||
        raw.fontSize === 'lg' ||
        raw.fontSize === 'xl' ||
        raw.fontSize === '2xl'
          ? raw.fontSize
          : 'xl';
      return {
        id,
        type: 'heading',
        tag,
        text: typeof raw.text === 'string' ? raw.text : 'Título',
        fontSize,
        color: typeof raw.color === 'string' ? raw.color : undefined,
        align: normalizeAlign(raw.align),
      };
    }
    case 'paragraph': {
      const fontSize =
        raw.fontSize === 'xs' ||
        raw.fontSize === 'sm' ||
        raw.fontSize === 'md' ||
        raw.fontSize === 'lg'
          ? raw.fontSize
          : 'md';
      return {
        id,
        type: 'paragraph',
        text: typeof raw.text === 'string' ? raw.text : '',
        fontSize,
        color: typeof raw.color === 'string' ? raw.color : undefined,
        align: normalizeAlign(raw.align),
      };
    }
    case 'button': {
      const variant =
        raw.variant === 'primary' ||
        raw.variant === 'outline' ||
        raw.variant === 'ghost'
          ? raw.variant
          : 'primary';
      return {
        id,
        type: 'button',
        label: typeof raw.label === 'string' ? raw.label : 'Botão',
        href: typeof raw.href === 'string' ? raw.href : '/',
        variant,
        borderRadius:
          typeof raw.borderRadius === 'string' ? raw.borderRadius : undefined,
        align: normalizeAlign(raw.align),
        fullWidth: Boolean(raw.fullWidth),
      };
    }
    case 'image': {
      const aspectRatio =
        raw.aspectRatio === 'auto' ||
        raw.aspectRatio === '16/9' ||
        raw.aspectRatio === '4/3' ||
        raw.aspectRatio === '1/1' ||
        raw.aspectRatio === '3/4'
          ? raw.aspectRatio
          : '16/9';
      return {
        id,
        type: 'image',
        src: typeof raw.src === 'string' ? raw.src : '',
        alt: typeof raw.alt === 'string' ? raw.alt : '',
        aspectRatio,
        borderRadius:
          typeof raw.borderRadius === 'string' ? raw.borderRadius : undefined,
        objectFit: raw.objectFit === 'contain' ? 'contain' : 'cover',
      };
    }
    case 'video':
      return {
        id,
        type: 'video',
        url: typeof raw.url === 'string' ? raw.url : '',
        title: typeof raw.title === 'string' ? raw.title : undefined,
        borderRadius:
          typeof raw.borderRadius === 'string' ? raw.borderRadius : undefined,
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        thickness:
          typeof raw.thickness === 'number' && raw.thickness > 0
            ? raw.thickness
            : 1,
        color: typeof raw.color === 'string' ? raw.color : undefined,
        spacingY:
          typeof raw.spacingY === 'number' && raw.spacingY >= 0
            ? raw.spacingY
            : 16,
      };
    case 'spacer':
      return {
        id,
        type: 'spacer',
        heightPx:
          typeof raw.heightPx === 'number' && raw.heightPx >= 4
            ? raw.heightPx
            : 32,
      };
    case 'embed':
      return {
        id,
        type: 'embed',
        html: typeof raw.html === 'string' ? raw.html : '',
        heightPx: typeof raw.heightPx === 'number' ? raw.heightPx : undefined,
      };
    case 'embedded-block': {
      const embeddedType =
        typeof raw.embeddedBlockType === 'string'
          ? raw.embeddedBlockType.trim()
          : '';
      if (!embeddedType || embeddedType === 'LayoutContainer') {
        return null;
      }
      return {
        id,
        type: 'embedded-block',
        embeddedBlockType: embeddedType,
        embeddedProps: isRecord(raw.embeddedProps)
          ? ({ ...raw.embeddedProps } as Record<string, unknown>)
          : {},
        label: typeof raw.label === 'string' ? raw.label : undefined,
      };
    }
    default:
      return null;
  }
}

export function normalizeLayoutContainerProps(
  raw?: Record<string, unknown> | null
): LayoutContainerConfig {
  const rec = isRecord(raw) ? raw : {};
  const presetRaw = String(rec.layoutPreset ?? '2-col-50-50');
  const layoutPreset: LayoutPreset = LAYOUT_PRESET_OPTIONS.some(
    (p) => p.id === presetRaw
  )
    ? (presetRaw as LayoutPreset)
    : '2-col-50-50';

  const requiredCols = getColumnCountForPreset(layoutPreset);
  const rawCols = Array.isArray(rec.columns) ? rec.columns : [];

  const parsedCols: LayoutColumn[] = rawCols
    .filter(isRecord)
    .map((c, idx) => ({
      id: typeof c.id === 'string' && c.id ? c.id : `col_${idx + 1}`,
      verticalAlign:
        c.verticalAlign === 'center' || c.verticalAlign === 'end'
          ? c.verticalAlign
          : 'start',
      elements: Array.isArray(c.elements)
        ? c.elements
            .map(normalizeAtomicElement)
            .filter((el): el is AtomicElement => el !== null)
        : [],
    }));

  while (parsedCols.length < requiredCols) {
    parsedCols.push({
      id: generateBuilderId('col'),
      verticalAlign: 'start',
      elements: [],
    });
  }

  const maxWidth =
    rec.maxWidth === 'full' ||
    rec.maxWidth === '7xl' ||
    rec.maxWidth === '6xl' ||
    rec.maxWidth === '5xl' ||
    rec.maxWidth === '4xl'
      ? rec.maxWidth
      : '7xl';

  const verticalAlign =
    rec.verticalAlign === 'start' ||
    rec.verticalAlign === 'center' ||
    rec.verticalAlign === 'end' ||
    rec.verticalAlign === 'stretch'
      ? rec.verticalAlign
      : 'center';

  const horizontalAlign =
    rec.horizontalAlign === 'start' ||
    rec.horizontalAlign === 'center' ||
    rec.horizontalAlign === 'end'
      ? rec.horizontalAlign
      : 'start';

  const base: LayoutContainerConfig = {
    layoutPreset,
    gap: typeof rec.gap === 'number' && rec.gap >= 0 ? rec.gap : 24,
    verticalAlign,
    horizontalAlign,
    maxWidth,
    stackOnMobile:
      typeof rec.stackOnMobile === 'boolean' ? rec.stackOnMobile : true,
    columns: parsedCols.slice(0, requiredCols),
  };

  const canvasRoot = normalizeCanvasRoot(rec.canvasRoot, base);
  const columns = syncColumnsFromCanvasRoot(
    canvasRoot,
    base.layoutPreset,
    base.columns
  );
  return {
    ...base,
    columns,
    canvasRoot,
  };
}

export function refreshLayoutCanvasFromColumns(
  config: LayoutContainerConfig
): LayoutContainerConfig {
  const canvasRoot = buildCanvasRootFromColumns(config);
  return { ...config, canvasRoot };
}

/**
 * Converts YouTube or Vimeo share/watch URLs into clean embed iframe URLs.
 */
export function resolveVideoEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.slice('/embed/'.length).split('/')[0];
        return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.slice('/shorts/'.length).split('/')[0];
        return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
      }
      const v = parsed.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${encodeURIComponent(v)}` : null;
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const id = parts[parts.length - 1];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Sanitizes custom HTML / iframe embed snippets by stripping executable script tags,
 * dangerous container tags (<object>, <embed>, <applet>, <base>), srcdoc attributes,
 * inline event handlers (on*="..."), and javascript:/vbscript:/data:text/html URLs.
 */
export function sanitizeEmbedHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<(?:object|applet)\b[^<]*(?:(?!<\/(?:object|applet)>)<[^<]*)*<\/(?:object|applet)>/gi, '')
    .replace(/<(?:object|embed|applet|base)\b[^>]*\/?>/gi, '')
    .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:javascript|vbscript)\s*:/gi, 'blocked:')
    .replace(/data\s*:\s*text\/html/gi, 'blocked:text/html')
    .trim();
}
