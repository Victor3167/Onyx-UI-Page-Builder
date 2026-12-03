import {
  deepClone,
  generateBuilderId,
  type BlockWrapperStyle,
  type BuilderBlock,
} from '../../store/types';
import {
  commitLayoutCanvasRoot,
  createDefaultAtomicElement,
  type LayoutContainerConfig,
} from '../layoutTypes';
import type {
  CanvasFrameNode,
  CanvasLeafNode,
  CanvasNode,
} from './canvasTypes';

export type FreeCanvasPresetId =
  | 'section-frame'
  | 'flex-row-2'
  | 'grid-3-cards'
  | 'hero-free'
  | 'container'
  | 'rows'
  | 'columns'
  | 'grid'
  | 'block'
  | 'separator';

export type FreeAtomicPresetType =
  | 'heading'
  | 'paragraph'
  | 'button'
  | 'image'
  | 'video'
  | 'embed'
  | 'divider';

export type DraggingPaletteItem =
  | { kind: 'free-atomic'; value: FreeAtomicPresetType }
  | { kind: 'free-preset'; value: FreeCanvasPresetId }
  | { kind: 'block'; value: string };

export interface FreeCanvasPresetMeta {
  id: FreeCanvasPresetId;
  label: string;
  desc: string;
}

export interface FreeAtomicPresetMeta {
  type: FreeAtomicPresetType;
  label: string;
  desc: string;
}

export const FREE_CANVAS_PRESETS: readonly FreeCanvasPresetMeta[] = [
  {
    id: 'section-frame',
    label: 'Section / Frame',
    desc: 'Container flex livre',
  },
  {
    id: 'flex-row-2',
    label: 'Flex Row (2 Cols)',
    desc: '2 frames lado a lado',
  },
  {
    id: 'grid-3-cards',
    label: 'Grid 3 Cards',
    desc: 'Cards glass com hover',
  },
  {
    id: 'hero-free',
    label: 'Hero Livre',
    desc: 'Texto, CTAs e imagem',
  },
];

export const FREE_ATOMIC_PRESETS: readonly FreeAtomicPresetMeta[] = [
  { type: 'heading', label: 'Heading', desc: 'Título H1–H4' },
  { type: 'paragraph', label: 'Texto', desc: 'Parágrafo livre' },
  { type: 'button', label: 'Botão', desc: 'CTA interativo' },
  { type: 'image', label: 'Imagem', desc: 'Mídia responsiva' },
];

/** Expanded Figma / Ycode structure catalog for the Quick Insert (+) popover */
export const STUDIO_STRUCTURE_PRESETS: readonly FreeCanvasPresetMeta[] = [
  { id: 'section-frame', label: 'Section', desc: 'Seção de página completa' },
  { id: 'container', label: 'Container', desc: 'Largura centralizada (7xl)' },
  { id: 'rows', label: 'Rows', desc: 'Pilha vertical em Flexbox' },
  { id: 'columns', label: 'Columns', desc: 'Colunas flex lado a lado' },
  { id: 'grid', label: 'Grid', desc: 'Grade CSS responsiva (3 cols)' },
  { id: 'block', label: 'Block', desc: 'Div / Frame livre genérico' },
  { id: 'separator', label: 'Separator', desc: 'Linha divisória horizontal' },
];

/** Expanded element catalog for the Quick Insert (+) popover */
export const STUDIO_ELEMENT_PRESETS: readonly FreeAtomicPresetMeta[] = [
  { type: 'heading', label: 'Heading', desc: 'Título H1–H4' },
  { type: 'paragraph', label: 'Text', desc: 'Parágrafo livre' },
  { type: 'button', label: 'Button', desc: 'CTA interativo' },
  { type: 'image', label: 'Image', desc: 'Mídia responsiva' },
  { type: 'video', label: 'Video', desc: 'Player YouTube / Vimeo' },
  { type: 'embed', label: 'Embed', desc: 'HTML / Iframe sanitizado' },
];

function makeHeadingLeaf(
  text: string,
  tag: 'h1' | 'h2' | 'h3' | 'h4' = 'h3',
  fontSize: 'sm' | 'md' | 'lg' | 'xl' | '2xl' = 'lg',
  align: 'left' | 'center' | 'right' = 'left',
  id = generateBuilderId('el'),
  color?: string
): CanvasLeafNode {
  return {
    kind: 'leaf',
    id,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    element: {
      id,
      type: 'heading',
      tag,
      text,
      fontSize,
      align,
      ...(color ? { color } : {}),
    },
  };
}

function makeParagraphLeaf(
  text: string,
  fontSize: 'xs' | 'sm' | 'md' | 'lg' = 'sm',
  align: 'left' | 'center' | 'right' = 'left',
  id = generateBuilderId('el'),
  color?: string
): CanvasLeafNode {
  return {
    kind: 'leaf',
    id,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    element: {
      id,
      type: 'paragraph',
      text,
      fontSize,
      align,
      ...(color ? { color } : {}),
    },
  };
}

function makeButtonLeaf(
  label: string,
  href: string,
  variant: 'primary' | 'outline' | 'ghost' = 'primary',
  id = generateBuilderId('el')
): CanvasLeafNode {
  return {
    kind: 'leaf',
    id,
    position: 'relative',
    sizing: { widthMode: 'auto' },
    element: {
      id,
      type: 'button',
      label,
      href,
      variant,
      align: 'left',
      fullWidth: false,
    },
  };
}

function makeImageLeaf(
  src: string,
  alt: string,
  aspectRatio: 'auto' | '16/9' | '4/3' | '1/1' | '3/4' = '4/3',
  id = generateBuilderId('el')
): CanvasLeafNode {
  return {
    kind: 'leaf',
    id,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    element: {
      id,
      type: 'image',
      src,
      alt,
      aspectRatio,
      objectFit: 'cover',
    },
  };
}

function makeGlassCardFrame(
  label: string,
  title: string,
  description: string,
  ctaLabel: string,
  ids?: {
    cardId: string;
    headingId: string;
    paragraphId: string;
    buttonId: string;
  }
): CanvasFrameNode {
  const cardId = ids?.cardId ?? generateBuilderId('frame');
  return {
    kind: 'frame',
    id: cardId,
    label,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill', heightMode: 'fill' },
    style: {
      backgroundType: 'solid',
      backgroundColor: 'var(--site-glass-bg)',
      paddingTop: 24,
      paddingRight: 24,
      paddingBottom: 24,
      paddingLeft: 24,
      border: {
        style: 'solid',
        top: 1,
        right: 1,
        bottom: 1,
        left: 1,
        linked: true,
        color: 'var(--site-glass-border)',
        radiusTopLeft: 16,
        radiusTopRight: 16,
        radiusBottomRight: 16,
        radiusBottomLeft: 16,
        radiusLinked: true,
      },
      effects: {
        backdropBlur: 12,
        shadow: { preset: 'subtle' },
      },
      interactiveStates: {
        transitionDurationMs: 220,
        hover: {
          scale: 1.02,
          borderColor: '#16A34A',
        },
      },
    },
    children: [
      makeHeadingLeaf(title, 'h3', 'md', 'left', ids?.headingId),
      makeParagraphLeaf(description, 'sm', 'left', ids?.paragraphId),
      makeButtonLeaf(ctaLabel, '/blog', 'ghost', ids?.buttonId),
    ],
  };
}

function baseContainerConfig(
  root: CanvasFrameNode,
  overrides?: Partial<LayoutContainerConfig>
): Record<string, unknown> {
  const base: LayoutContainerConfig = {
    layoutPreset: '1-col',
    gap: 20,
    verticalAlign: 'stretch',
    horizontalAlign: 'start',
    maxWidth: '7xl',
    stackOnMobile: true,
    columns: [],
    canvasRoot: root,
    ...overrides,
  };
  return { ...commitLayoutCanvasRoot(base, root) };
}

export interface BuiltFreeCanvasNode {
  node: CanvasFrameNode | CanvasLeafNode;
  focusNodeId: string;
}

export interface BuiltFreeCanvasPreset {
  props: Record<string, unknown>;
  wrapperStyle?: BlockWrapperStyle;
  customLabel: string;
  focusNodeId: string;
}

/**
 * Builds an independent `CanvasFrameNode` subtree for any structural preset so
 * it can either be wrapped in a new section OR nested inside an existing Frame.
 */
export function buildFreeNodeForPreset(
  presetId: FreeCanvasPresetId
): { node: CanvasFrameNode; focusNodeId: string } {
  switch (presetId) {
    case 'section-frame': {
      const innerId = generateBuilderId('frame');
      const innerFrame: CanvasFrameNode = {
        kind: 'frame',
        id: innerId,
        label: 'Frame Container',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        gap: 12,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 28,
          paddingRight: 28,
          paddingBottom: 28,
          paddingLeft: 28,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 16,
            radiusTopRight: 16,
            radiusBottomRight: 16,
            radiusBottomLeft: 16,
            radiusLinked: true,
          },
          effects: {
            backdropBlur: 10,
            shadow: { preset: 'subtle' },
          },
        },
        children: [
          makeHeadingLeaf('Frame Visual Livre', 'h2', 'xl', 'left'),
          makeParagraphLeaf(
            'Ajuste direção Flexbox, espaçamento interno e estados Hover/Active diretamente no inspetor.',
            'md',
            'left'
          ),
        ],
      };
      return { node: innerFrame, focusNodeId: innerId };
    }

    case 'flex-row-2': {
      const leftId = generateBuilderId('frame');
      const leftFrame: CanvasFrameNode = {
        kind: 'frame',
        id: leftId,
        label: 'Coluna Esquerda',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        gap: 12,
        position: 'relative',
        sizing: { widthMode: 'fill', flexGrow: 1 },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 14,
            radiusTopRight: 14,
            radiusBottomRight: 14,
            radiusBottomLeft: 14,
            radiusLinked: true,
          },
        },
        children: [
          makeHeadingLeaf('Coluna Flex 01', 'h3', 'lg', 'left'),
          makeParagraphLeaf(
            'Dois containers lado a lado em Flexbox com empilhamento automático no mobile.',
            'sm',
            'left'
          ),
        ],
      };

      const rightFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Coluna Direita',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        gap: 12,
        position: 'relative',
        sizing: { widthMode: 'fill', flexGrow: 1 },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 14,
            radiusTopRight: 14,
            radiusBottomRight: 14,
            radiusBottomLeft: 14,
            radiusLinked: true,
          },
        },
        children: [
          makeHeadingLeaf('Coluna Flex 02', 'h3', 'lg', 'left'),
          makeParagraphLeaf(
            'Clique em Inserir > Heading/Texto/Botão para adicionar novos elementos dentro deste Frame.',
            'sm',
            'left'
          ),
        ],
      };

      const rowFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Flex Row (2 Cols)',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 20,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          responsive: {
            mobile: { flexDirection: 'column', gap: 14 },
          },
        },
        children: [leftFrame, rightFrame],
      };

      return { node: rowFrame, focusNodeId: leftId };
    }

    case 'grid-3-cards': {
      const card1 = makeGlassCardFrame(
        'Card 01',
        'Performance Instantânea',
        'Renderização nativa em React + CSS Variables com zero latência externa.',
        'Explorar'
      );
      const card2 = makeGlassCardFrame(
        'Card 02',
        'Design Tokens & Cascata',
        'Controle responsivo Desktop, Tablet e Mobile com herança transparente.',
        'Customizar'
      );
      const card3 = makeGlassCardFrame(
        'Card 03',
        'Código Limpo JSX + Tailwind',
        'Exporte componentes React prontos para produção em um clique.',
        'Exportar'
      );

      const gridFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Grid 3 Cards',
        display: 'grid',
        gridColumns: 3,
        gap: 20,
        alignItems: 'stretch',
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          responsive: {
            tablet: { gridColumns: 2 },
            mobile: { gridColumns: 1 },
          },
        },
        children: [card1, card2, card3],
      };

      return { node: gridFrame, focusNodeId: card1.id };
    }

    case 'hero-free': {
      const heading = makeHeadingLeaf(
        'Seu Design Livre em Produção',
        'h1',
        '2xl',
        'left'
      );
      const ctasFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Botões CTA',
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        children: [
          makeButtonLeaf('Começar Agora', '/', 'primary'),
          makeButtonLeaf('Ver Documentação', '/blog', 'outline'),
        ],
      };

      const leftFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Conteúdo Hero',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        gap: 16,
        position: 'relative',
        sizing: { widthMode: 'fill', flexGrow: 1 },
        children: [
          heading,
          makeParagraphLeaf(
            'Cada título, parágrafo, botão e imagem neste Hero é um nó independente que você estiliza por estado e breakpoint.',
            'md',
            'left'
          ),
          ctasFrame,
        ],
      };

      const rightFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Mídia Hero',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'stretch',
        position: 'relative',
        sizing: { widthMode: 'fill', flexGrow: 1 },
        style: {
          border: {
            radiusTopLeft: 18,
            radiusTopRight: 18,
            radiusBottomRight: 18,
            radiusBottomLeft: 18,
            radiusLinked: true,
          },
          effects: {
            overflow: 'hidden',
            shadow: { preset: 'medium' },
          },
        },
        children: [
          makeImageLeaf(
            'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1200&q=80',
            'Prévia do editor visual',
            '4/3'
          ),
        ],
      };

      const heroRowFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Hero Livre',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 32,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          responsive: {
            mobile: { flexDirection: 'column', gap: 20 },
          },
        },
        children: [leftFrame, rightFrame],
      };

      return { node: heroRowFrame, focusNodeId: heading.id };
    }

    case 'container': {
      const containerId = generateBuilderId('frame');
      const containerFrame: CanvasFrameNode = {
        kind: 'frame',
        id: containerId,
        label: 'Container',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 16,
        position: 'relative',
        sizing: { widthMode: 'fill', maxWidthPx: 1152 },
        style: {
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          marginLeft: undefined,
          border: {
            style: 'dashed',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'rgba(59, 130, 246, 0.25)',
            radiusTopLeft: 12,
            radiusTopRight: 12,
            radiusBottomRight: 12,
            radiusBottomLeft: 12,
            radiusLinked: true,
          },
        },
        children: [
          makeHeadingLeaf('Container Centralizado', 'h3', 'lg', 'left'),
          makeParagraphLeaf(
            'Adicione textos, imagens, colunas ou botões dentro deste Container.',
            'sm',
            'left'
          ),
        ],
      };
      return { node: containerFrame, focusNodeId: containerId };
    }

    case 'rows': {
      const topId = generateBuilderId('frame');
      const topRow: CanvasFrameNode = {
        kind: 'frame',
        id: topId,
        label: 'Row 1',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 18,
          paddingRight: 20,
          paddingBottom: 18,
          paddingLeft: 20,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 12,
            radiusTopRight: 12,
            radiusBottomRight: 12,
            radiusBottomLeft: 12,
            radiusLinked: true,
          },
        },
        children: [makeHeadingLeaf('Linha 01', 'h4', 'md', 'left')],
      };
      const bottomRow: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Row 2',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 18,
          paddingRight: 20,
          paddingBottom: 18,
          paddingLeft: 20,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 12,
            radiusTopRight: 12,
            radiusBottomRight: 12,
            radiusBottomLeft: 12,
            radiusLinked: true,
          },
        },
        children: [makeParagraphLeaf('Conteúdo empilhado verticalmente em Flexbox.', 'sm', 'left')],
      };
      const rowsFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Rows',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 12,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        children: [topRow, bottomRow],
      };
      return { node: rowsFrame, focusNodeId: rowsFrame.id };
    }

    case 'columns': {
      const built = buildFreeNodeForPreset('flex-row-2');
      built.node.label = 'Columns';
      return { node: built.node, focusNodeId: built.focusNodeId };
    }

    case 'grid': {
      const built = buildFreeNodeForPreset('grid-3-cards');
      built.node.label = 'Grid';
      return { node: built.node, focusNodeId: built.node.id };
    }

    case 'block': {
      const blockId = generateBuilderId('frame');
      const blockFrame: CanvasFrameNode = {
        kind: 'frame',
        id: blockId,
        label: 'Block',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 10,
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: {
          backgroundType: 'solid',
          backgroundColor: 'var(--site-glass-bg)',
          paddingTop: 20,
          paddingRight: 20,
          paddingBottom: 20,
          paddingLeft: 20,
          border: {
            style: 'solid',
            top: 1,
            right: 1,
            bottom: 1,
            left: 1,
            linked: true,
            color: 'var(--site-glass-border)',
            radiusTopLeft: 12,
            radiusTopRight: 12,
            radiusBottomRight: 12,
            radiusBottomLeft: 12,
            radiusLinked: true,
          },
        },
        children: [
          makeParagraphLeaf('Bloco livre — arraste ou clique em + para preencher.', 'sm', 'left'),
        ],
      };
      return { node: blockFrame, focusNodeId: blockId };
    }

    case 'separator': {
      const sepEl = createDefaultAtomicElement('divider');
      const sepLeaf: CanvasLeafNode = {
        kind: 'leaf',
        id: sepEl.id,
        label: 'Separator',
        position: 'relative',
        sizing: { widthMode: 'fill' },
        element: sepEl,
      };
      const sepFrame: CanvasFrameNode = {
        kind: 'frame',
        id: generateBuilderId('frame'),
        label: 'Separator',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        position: 'relative',
        sizing: { widthMode: 'fill' },
        style: { paddingTop: 8, paddingBottom: 8 },
        children: [sepLeaf],
      };
      return { node: sepFrame, focusNodeId: sepLeaf.id };
    }
  }
}

/**
 * Builds a fresh `CanvasLeafNode` for one of the quick free atomic presets.
 */
export function buildFreeNodeForAtomic(
  elementType: FreeAtomicPresetType
): { node: CanvasLeafNode; focusNodeId: string } {
  const el = createDefaultAtomicElement(elementType);
  const leaf: CanvasLeafNode = {
    kind: 'leaf',
    id: el.id,
    position: 'relative',
    sizing: {
      widthMode: elementType === 'button' ? 'auto' : 'fill',
    },
    element: el,
  };
  return { node: leaf, focusNodeId: leaf.id };
}

const PRESET_LABEL_MAP: Record<FreeCanvasPresetId, string> = {
  'section-frame': 'Section',
  'flex-row-2': 'Flex Row (2 Cols)',
  'grid-3-cards': 'Grid 3 Cards',
  'hero-free': 'Hero Livre',
  container: 'Container',
  rows: 'Rows',
  columns: 'Columns',
  grid: 'Grid',
  block: 'Block',
  separator: 'Separator',
};

const ATOMIC_LABEL_MAP: Record<FreeAtomicPresetType, string> = {
  heading: 'Heading',
  paragraph: 'Text',
  button: 'Button',
  image: 'Image',
  video: 'Video',
  embed: 'Embed',
  divider: 'Separator',
};

/**
 * Builds a pre-configured `LayoutContainer` (in native `frames` mode) with
 * fresh IDs and returns the node ID that should receive immediate inspector focus.
 */
export function buildFreeCanvasPreset(
  presetId: FreeCanvasPresetId
): BuiltFreeCanvasPreset {
  const built = buildFreeNodeForPreset(presetId);

  if (
    presetId === 'flex-row-2' ||
    presetId === 'hero-free' ||
    presetId === 'columns'
  ) {
    const root: CanvasFrameNode = {
      ...built.node,
      id: generateBuilderId('root'),
    };
    return {
      customLabel: PRESET_LABEL_MAP[presetId],
      focusNodeId: built.focusNodeId,
      props: baseContainerConfig(root, {
        layoutPreset: '2-col-50-50',
        gap: presetId === 'hero-free' ? 32 : 20,
      }),
    };
  }

  const isGrid = presetId === 'grid-3-cards' || presetId === 'grid';
  const root: CanvasFrameNode = {
    kind: 'frame',
    id: generateBuilderId('root'),
    label: isGrid ? 'Section Grid' : PRESET_LABEL_MAP[presetId],
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 16,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [built.node],
  };

  return {
    customLabel: PRESET_LABEL_MAP[presetId],
    focusNodeId: built.focusNodeId,
    props: baseContainerConfig(root, {
      layoutPreset: isGrid ? '3-col' : '1-col',
      gap: isGrid ? 20 : 16,
      maxWidth: presetId === 'container' ? '6xl' : '7xl',
    }),
  };
}

/**
 * Builds a single-element free `LayoutContainer` section when no free Frame
 * section is currently selected.
 */
export function buildFreeAtomicSection(
  elementType: FreeAtomicPresetType
): BuiltFreeCanvasPreset {
  const built = buildFreeNodeForAtomic(elementType);

  const innerFrame: CanvasFrameNode = {
    kind: 'frame',
    id: generateBuilderId('frame'),
    label: 'Frame',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [built.node],
  };

  const root: CanvasFrameNode = {
    kind: 'frame',
    id: generateBuilderId('root'),
    label: 'Section Root',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [innerFrame],
  };

  return {
    customLabel: `${ATOMIC_LABEL_MAP[elementType]} Livre`,
    focusNodeId: built.focusNodeId,
    props: baseContainerConfig(root, { layoutPreset: '1-col', gap: 12 }),
  };
}

/**
 * Computes the target index when inserting a new block into a page: places it
 * right after the currently selected block (`selectedIndex + 1`) when present.
 */
export function resolveNextBlockInsertIndex(
  blocks: readonly Pick<BuilderBlock, 'id'>[],
  activeBlockId: string | null,
  explicitIndex?: number
): number | undefined {
  if (typeof explicitIndex === 'number') return explicitIndex;
  if (!activeBlockId) return undefined;
  const idx = blocks.findIndex((b) => b.id === activeBlockId);
  return idx >= 0 ? idx + 1 : undefined;
}

/**
 * Converts a closed ready-made section block into a `LayoutContainer` in-place
 * (same block `id`, `wrapperStyle`, `hidden`, and page position), wrapping its
 * original component inside an `embedded-block` node alongside `newNode`.
 */
export function wrapBlockInLayoutWithNode(
  sourceBlock: BuilderBlock,
  newNode: CanvasNode,
  position: 'above' | 'below',
  labelFallback?: string
): BuilderBlock {
  if (sourceBlock.type === 'LayoutContainer') {
    return sourceBlock;
  }

  const embeddedElId = generateBuilderId('el');
  const displayLabel =
    sourceBlock.customLabel || labelFallback || String(sourceBlock.type);

  const embeddedLeaf: CanvasLeafNode = {
    kind: 'leaf',
    id: embeddedElId,
    label: displayLabel,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    element: {
      id: embeddedElId,
      type: 'embedded-block',
      embeddedBlockType: String(sourceBlock.type),
      embeddedProps: deepClone(sourceBlock.props),
      label: displayLabel,
    },
  };

  const wrapperFrame: CanvasFrameNode = {
    kind: 'frame',
    id: generateBuilderId('frame'),
    label: displayLabel,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 20,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children:
      position === 'above' ? [newNode, embeddedLeaf] : [embeddedLeaf, newNode],
  };

  const root: CanvasFrameNode = {
    kind: 'frame',
    id: generateBuilderId('root'),
    label: 'Section Root',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 16,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [wrapperFrame],
  };

  const props = baseContainerConfig(root, {
    layoutPreset: '1-col',
    gap: 20,
    maxWidth: 'full',
  });

  return {
    id: sourceBlock.id,
    type: 'LayoutContainer',
    props,
    ...(sourceBlock.wrapperStyle
      ? { wrapperStyle: deepClone(sourceBlock.wrapperStyle) }
      : {}),
    ...(sourceBlock.hidden ? { hidden: sourceBlock.hidden } : {}),
    customLabel: displayLabel,
    ...(sourceBlock.symbolId ? { symbolId: sourceBlock.symbolId } : {}),
    ...(sourceBlock.loaders ? { loaders: deepClone(sourceBlock.loaders) } : {}),
  };
}

/**
 * Deterministic Hero section built 100% natively in free `frames` mode so the
 * top of the Home page is immediately editable node-by-node and accepts drops.
 */
export function buildSeedHeroFramesBlock(): BuilderBlock {
  const badgeFrame: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_hero_badge_frame',
    label: 'Badge Hero',
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    sizing: { widthMode: 'auto' },
    style: {
      backgroundType: 'solid',
      backgroundColor: 'rgba(22, 163, 74, 0.2)',
      paddingTop: 5,
      paddingRight: 12,
      paddingBottom: 5,
      paddingLeft: 12,
      border: {
        style: 'solid',
        top: 1,
        right: 1,
        bottom: 1,
        left: 1,
        linked: true,
        color: 'rgba(74, 222, 128, 0.45)',
        radiusTopLeft: 999,
        radiusTopRight: 999,
        radiusBottomRight: 999,
        radiusBottomLeft: 999,
        radiusLinked: true,
      },
    },
    children: [
      makeParagraphLeaf(
        'ONYX STUDIO · EDITOR VISUAL LIVRE EM FRAMES',
        'xs',
        'left',
        'seed_hero_badge_text',
        '#86EFAC'
      ),
    ],
  };

  const ctasFrame: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_hero_ctas',
    label: 'Ações Hero',
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [
      makeButtonLeaf(
        'Explorar Coleção',
        '/blog',
        'primary',
        'seed_hero_cta_primary'
      ),
      makeButtonLeaf(
        'Ver Bento Frames',
        '/#bento-frames',
        'outline',
        'seed_hero_cta_secondary'
      ),
    ],
  };

  const heroContentFrame: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_hero_root',
    label: 'Hero Principal',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 18,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    style: {
      backgroundType: 'gradient',
      gradientFrom: '#052E24',
      gradientTo: '#111827',
      gradientAngle: 135,
      textColor: '#FFFFFF',
      paddingTop: 44,
      paddingRight: 36,
      paddingBottom: 44,
      paddingLeft: 36,
      border: {
        style: 'solid',
        top: 1,
        right: 1,
        bottom: 1,
        left: 1,
        linked: true,
        color: 'rgba(22, 163, 74, 0.35)',
        radiusTopLeft: 20,
        radiusTopRight: 20,
        radiusBottomRight: 20,
        radiusBottomLeft: 20,
        radiusLinked: true,
      },
      effects: {
        shadow: { preset: 'medium' },
      },
      responsive: {
        mobile: {
          paddingTop: 28,
          paddingRight: 20,
          paddingBottom: 28,
          paddingLeft: 20,
        },
      },
    },
    children: [
      badgeFrame,
      makeHeadingLeaf(
        'Experiências Digitais Sem Limites',
        'h1',
        '2xl',
        'left',
        'seed_hero_title',
        '#FFFFFF'
      ),
      makeParagraphLeaf(
        'Construa lojas e portais de conteúdo com Frames livres, blocos Onyx UI, coleções dinâmicas e publicação instantânea.',
        'md',
        'left',
        'seed_hero_desc',
        '#D1D5DB'
      ),
      ctasFrame,
    ],
  };

  const root: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_hero_section_root',
    label: 'Hero Container',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [heroContentFrame],
  };

  return {
    id: 'seed_hero_1',
    type: 'LayoutContainer',
    customLabel: 'Hero Principal (Frames)',
    wrapperStyle: {
      paddingTop: 8,
      paddingBottom: 8,
    },
    props: baseContainerConfig(root, { layoutPreset: '1-col', gap: 16 }),
  };
}

/**
 * Deterministic Bento Grid showcase block placed immediately below the Hero on
 * the default Home seed so visitors immediately see nested Frames, Flexbox,
 * Grid, Glassmorphism, Hover effects, NodeSelectionOverlay, and Design controls.
 */
export function buildSeedBentoFramesBlock(): BuilderBlock {
  const headerFrame: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_bento_header',
    label: 'Cabeçalho Bento',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [
      makeHeadingLeaf(
        'Arquitetura Visual Livre em Frames',
        'h2',
        'xl',
        'left',
        'seed_bento_title'
      ),
      makeParagraphLeaf(
        'Passe o mouse ou clique em qualquer card abaixo para inspecionar Flexbox/Grid, Glassmorphism, Hover (scale 1.02 + borda verde) e classes Tailwind em tempo real.',
        'sm',
        'left',
        'seed_bento_subtitle'
      ),
    ],
  };

  const card1 = makeGlassCardFrame(
    'Card Glass · Hover Scale',
    'Frames Aninhados + Glass',
    'Containers Flexbox e Grid com backdrop blur 12px, borda adaptativa e micro-interação verde no Hover.',
    'Explorar Editor',
    {
      cardId: 'seed_bento_card_1',
      headingId: 'seed_bento_card1_title',
      paragraphId: 'seed_bento_card1_desc',
      buttonId: 'seed_bento_card1_btn',
    }
  );

  const card2 = makeGlassCardFrame(
    'Card Design Tokens',
    'Box Model & Scrubbing',
    'Arraste rótulos de padding e margin direto no inspetor para ajustar espaçamentos com precisão tátil.',
    'Ver Blog CMS',
    {
      cardId: 'seed_bento_card_2',
      headingId: 'seed_bento_card2_title',
      paragraphId: 'seed_bento_card2_desc',
      buttonId: 'seed_bento_card2_btn',
    }
  );

  const card3 = makeGlassCardFrame(
    'Card Exportação TSX',
    'JSX Limpo + Tailwind v4',
    'Gere código React sem dependências do editor e conecte coleções dinâmicas ou APIs REST externas.',
    'Conhecer Fluxo',
    {
      cardId: 'seed_bento_card_3',
      headingId: 'seed_bento_card3_title',
      paragraphId: 'seed_bento_card3_desc',
      buttonId: 'seed_bento_card3_btn',
    }
  );

  const gridFrame: CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_bento_grid',
    label: 'Grid 3 Cards',
    display: 'grid',
    gridColumns: 3,
    gap: 20,
    alignItems: 'stretch',
    position: 'relative',
    sizing: { widthMode: 'fill' },
    style: {
      responsive: {
        tablet: { gridColumns: 2 },
        mobile: { gridColumns: 1 },
      },
    },
    children: [card1, card2, card3],
  };

  const root: CanvasNode & CanvasFrameNode = {
    kind: 'frame',
    id: 'seed_bento_root',
    label: 'Bento Container',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 24,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [headerFrame, gridFrame],
  };

  return {
    id: 'seed_bento_frames_1',
    type: 'LayoutContainer',
    customLabel: 'Bento Diferenciais (Frames)',
    wrapperStyle: {
      anchorId: 'bento-frames',
      paddingTop: 16,
      paddingBottom: 28,
    },
    props: baseContainerConfig(root, { layoutPreset: '3-col', gap: 20 }),
  };
}
