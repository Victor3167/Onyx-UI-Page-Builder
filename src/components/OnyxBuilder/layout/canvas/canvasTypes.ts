import {
  generateBuilderId,
  type BorderStyle,
  type EffectsStyle,
  type InteractiveStatesConfig,
  type ResponsiveBreakpoint,
  type TransformStyle,
} from '../../store/types';
import {
  getGridTemplateForPreset,
  normalizeAtomicElement,
  type AtomicElement,
  type LayoutColumn,
  type LayoutContainerConfig,
  type LayoutPreset,
  type LayoutVerticalAlign,
} from '../layoutTypes';

export type CanvasDisplay = 'flex' | 'grid' | 'block';
export type CanvasPosition = 'static' | 'relative' | 'sticky' | 'absolute';
export type CanvasSizingMode = 'auto' | 'fill' | 'fixed' | 'percent';
export type CanvasSimulateState = 'none' | 'hover' | 'active' | 'focus';

export interface CanvasInset {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface CanvasSizing {
  widthMode?: CanvasSizingMode;
  widthPx?: number;
  widthPercent?: number;
  heightMode?: CanvasSizingMode;
  heightPx?: number;
  heightPercent?: number;
  minWidthPx?: number;
  maxWidthPx?: number;
  minHeightPx?: number;
  flexGrow?: number;
  flexShrink?: number;
  alignSelf?: 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch';
  gridColSpan?: number | 'full';
  gridRowSpan?: number;
}

export interface NodeResponsiveOverride {
  hidden?: boolean;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  gap?: number;
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  gridColumns?: number | 'auto-fit';
}

export interface NodeVisualStyle {
  backgroundType?: 'inherit' | 'solid' | 'gradient';
  backgroundColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  textColor?: string;
  borderRadius?: string;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  border?: BorderStyle;
  effects?: EffectsStyle;
  transform?: TransformStyle;
  interactiveStates?: InteractiveStatesConfig;
  customClasses?: string[];
  responsive?: Partial<Record<ResponsiveBreakpoint, NodeResponsiveOverride>>;
}

export interface CanvasFrameNode {
  kind: 'frame';
  id: string;
  label?: string;
  display: CanvasDisplay;
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  flexWrap?: 'nowrap' | 'wrap';
  alignItems?: string;
  justifyContent?: string;
  justifyItems?: string;
  gap?: number;
  columnGap?: number;
  rowGap?: number;
  gridTemplateColumns?: string;
  gridColumns?: number | 'auto-fit';
  gridAutoMinWidthPx?: number;
  gridRows?: 'auto' | number;
  position?: CanvasPosition;
  inset?: CanvasInset;
  zIndex?: number;
  sizing?: CanvasSizing;
  style?: NodeVisualStyle;
  children: CanvasNode[];
}

export interface CanvasLeafNode {
  kind: 'leaf';
  id: string;
  label?: string;
  element: AtomicElement;
  position?: CanvasPosition;
  inset?: CanvasInset;
  zIndex?: number;
  sizing?: CanvasSizing;
  style?: NodeVisualStyle;
}

export type CanvasNode = CanvasFrameNode | CanvasLeafNode;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function columnJustify(verticalAlign: LayoutVerticalAlign | undefined): string {
  if (verticalAlign === 'center') return 'center';
  if (verticalAlign === 'end') return 'flex-end';
  return 'flex-start';
}

export function buildCanvasRootFromColumns(config: LayoutContainerConfig): CanvasFrameNode {
  const columnFrames: CanvasFrameNode[] = config.columns.map((col, idx) => ({
    kind: 'frame',
    id: col.id,
    label: `Coluna ${idx + 1}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    justifyContent: columnJustify(col.verticalAlign),
    alignItems: 'stretch',
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: col.elements.map((el) => ({
      kind: 'leaf',
      id: el.id,
      element: el,
    })),
  }));

  return {
    kind: 'frame',
    id: 'layout-root',
    label: 'Layout',
    display: 'grid',
    gridTemplateColumns: getGridTemplateForPreset(config.layoutPreset),
    gridColumns: config.columns.length,
    gap: config.gap,
    alignItems: config.verticalAlign === 'stretch' ? 'stretch' : config.verticalAlign,
    justifyItems:
      config.horizontalAlign === 'center'
        ? 'center'
        : config.horizontalAlign === 'end'
          ? 'end'
          : 'stretch',
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: columnFrames,
  };
}

function parsePosition(v: unknown): CanvasPosition | undefined {
  if (v === 'static' || v === 'relative' || v === 'sticky' || v === 'absolute') {
    return v;
  }
  return undefined;
}

function parseSizingMode(v: unknown): CanvasSizingMode | undefined {
  if (v === 'auto' || v === 'fill' || v === 'fixed' || v === 'percent') return v;
  return undefined;
}

function parseSizing(raw: unknown): CanvasSizing | undefined {
  if (!isRecord(raw)) return undefined;
  const widthMode = parseSizingMode(raw.widthMode);
  const heightMode = parseSizingMode(raw.heightMode);
  const widthPx = typeof raw.widthPx === 'number' ? raw.widthPx : undefined;
  const widthPercent =
    typeof raw.widthPercent === 'number' ? raw.widthPercent : undefined;
  const heightPx = typeof raw.heightPx === 'number' ? raw.heightPx : undefined;
  const heightPercent =
    typeof raw.heightPercent === 'number' ? raw.heightPercent : undefined;
  const minWidthPx =
    typeof raw.minWidthPx === 'number' ? raw.minWidthPx : undefined;
  const maxWidthPx =
    typeof raw.maxWidthPx === 'number' ? raw.maxWidthPx : undefined;
  const minHeightPx =
    typeof raw.minHeightPx === 'number' ? raw.minHeightPx : undefined;
  const flexGrow =
    typeof raw.flexGrow === 'number' ? raw.flexGrow : undefined;
  const flexShrink =
    typeof raw.flexShrink === 'number' ? raw.flexShrink : undefined;
  const alignSelf =
    raw.alignSelf === 'auto' ||
    raw.alignSelf === 'flex-start' ||
    raw.alignSelf === 'center' ||
    raw.alignSelf === 'flex-end' ||
    raw.alignSelf === 'stretch'
      ? raw.alignSelf
      : undefined;
  const gridColSpan =
    raw.gridColSpan === 'full' ||
    (typeof raw.gridColSpan === 'number' && raw.gridColSpan >= 1)
      ? raw.gridColSpan
      : undefined;
  const gridRowSpan =
    typeof raw.gridRowSpan === 'number' && raw.gridRowSpan >= 1
      ? raw.gridRowSpan
      : undefined;

  if (
    !widthMode &&
    !heightMode &&
    widthPx == null &&
    widthPercent == null &&
    heightPx == null &&
    heightPercent == null &&
    minWidthPx == null &&
    maxWidthPx == null &&
    minHeightPx == null &&
    flexGrow == null &&
    flexShrink == null &&
    !alignSelf &&
    !gridColSpan &&
    gridRowSpan == null
  ) {
    return undefined;
  }
  return {
    widthMode,
    widthPx,
    widthPercent,
    heightMode,
    heightPx,
    heightPercent,
    minWidthPx,
    maxWidthPx,
    minHeightPx,
    flexGrow,
    flexShrink,
    alignSelf,
    gridColSpan,
    gridRowSpan,
  };
}

function parseInset(raw: unknown): CanvasInset | undefined {
  if (!isRecord(raw)) return undefined;
  const out: CanvasInset = {
    top: typeof raw.top === 'number' ? raw.top : undefined,
    right: typeof raw.right === 'number' ? raw.right : undefined,
    bottom: typeof raw.bottom === 'number' ? raw.bottom : undefined,
    left: typeof raw.left === 'number' ? raw.left : undefined,
  };
  if (
    out.top == null &&
    out.right == null &&
    out.bottom == null &&
    out.left == null
  ) {
    return undefined;
  }
  return out;
}

function parseNodeVisualStyle(raw: unknown): NodeVisualStyle | undefined {
  if (!isRecord(raw)) return undefined;
  const out: NodeVisualStyle = {};
  if (
    raw.backgroundType === 'inherit' ||
    raw.backgroundType === 'solid' ||
    raw.backgroundType === 'gradient'
  ) {
    out.backgroundType = raw.backgroundType;
  }
  if (typeof raw.backgroundColor === 'string') out.backgroundColor = raw.backgroundColor;
  if (typeof raw.gradientFrom === 'string') out.gradientFrom = raw.gradientFrom;
  if (typeof raw.gradientTo === 'string') out.gradientTo = raw.gradientTo;
  if (typeof raw.gradientAngle === 'number') out.gradientAngle = raw.gradientAngle;
  if (typeof raw.textColor === 'string') out.textColor = raw.textColor;
  if (typeof raw.borderRadius === 'string') out.borderRadius = raw.borderRadius;
  if (typeof raw.paddingTop === 'number') out.paddingTop = raw.paddingTop;
  if (typeof raw.paddingRight === 'number') out.paddingRight = raw.paddingRight;
  if (typeof raw.paddingBottom === 'number') out.paddingBottom = raw.paddingBottom;
  if (typeof raw.paddingLeft === 'number') out.paddingLeft = raw.paddingLeft;
  if (typeof raw.marginTop === 'number') out.marginTop = raw.marginTop;
  if (typeof raw.marginRight === 'number') out.marginRight = raw.marginRight;
  if (typeof raw.marginBottom === 'number') out.marginBottom = raw.marginBottom;
  if (typeof raw.marginLeft === 'number') out.marginLeft = raw.marginLeft;
  if (isRecord(raw.border)) out.border = raw.border as BorderStyle;
  if (isRecord(raw.effects)) out.effects = raw.effects as EffectsStyle;
  if (isRecord(raw.transform)) out.transform = raw.transform as TransformStyle;
  if (isRecord(raw.interactiveStates)) {
    out.interactiveStates = raw.interactiveStates as InteractiveStatesConfig;
  }
  if (isRecord(raw.responsive)) {
    out.responsive = raw.responsive as NodeVisualStyle['responsive'];
  }
  if (Array.isArray(raw.customClasses)) {
    const clean = raw.customClasses
      .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      .map((c) => c.trim());
    if (clean.length > 0) out.customClasses = clean;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

const MAX_CANVAS_DEPTH = 24;

function parseFrameNode(
  raw: Record<string, unknown>,
  depth = 0
): CanvasFrameNode | null {
  if (raw.kind !== 'frame' || depth > MAX_CANVAS_DEPTH) return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : generateBuilderId('frame');
  const display =
    raw.display === 'flex' || raw.display === 'grid' || raw.display === 'block'
      ? raw.display
      : 'flex';
  const childrenRaw = Array.isArray(raw.children) ? raw.children : [];
  const children = childrenRaw
    .map((c) => parseCanvasNode(c, depth + 1))
    .filter((n): n is CanvasNode => n !== null);

  const gridColumns =
    raw.gridColumns === 'auto-fit'
      ? 'auto-fit'
      : typeof raw.gridColumns === 'number' && raw.gridColumns >= 1
        ? Math.min(12, Math.round(raw.gridColumns))
        : undefined;

  const gridRows =
    raw.gridRows === 'auto'
      ? 'auto'
      : typeof raw.gridRows === 'number' && raw.gridRows >= 1
        ? Math.min(6, Math.round(raw.gridRows))
        : undefined;

  return {
    kind: 'frame',
    id,
    label: typeof raw.label === 'string' ? raw.label : undefined,
    display,
    flexDirection:
      raw.flexDirection === 'row' ||
      raw.flexDirection === 'column' ||
      raw.flexDirection === 'row-reverse' ||
      raw.flexDirection === 'column-reverse'
        ? raw.flexDirection
        : undefined,
    flexWrap: raw.flexWrap === 'wrap' ? 'wrap' : 'nowrap',
    alignItems: typeof raw.alignItems === 'string' ? raw.alignItems : undefined,
    justifyContent:
      typeof raw.justifyContent === 'string' ? raw.justifyContent : undefined,
    justifyItems:
      typeof raw.justifyItems === 'string' ? raw.justifyItems : undefined,
    gap: typeof raw.gap === 'number' ? raw.gap : undefined,
    columnGap: typeof raw.columnGap === 'number' ? raw.columnGap : undefined,
    rowGap: typeof raw.rowGap === 'number' ? raw.rowGap : undefined,
    gridTemplateColumns:
      typeof raw.gridTemplateColumns === 'string'
        ? raw.gridTemplateColumns
        : undefined,
    gridColumns,
    gridAutoMinWidthPx:
      typeof raw.gridAutoMinWidthPx === 'number' && raw.gridAutoMinWidthPx >= 80
        ? raw.gridAutoMinWidthPx
        : undefined,
    gridRows,
    position: parsePosition(raw.position) ?? 'relative',
    inset: parseInset(raw.inset),
    zIndex: typeof raw.zIndex === 'number' ? raw.zIndex : undefined,
    sizing: parseSizing(raw.sizing),
    style: parseNodeVisualStyle(raw.style),
    children,
  };
}

function parseLeafNode(raw: Record<string, unknown>): CanvasLeafNode | null {
  if (raw.kind !== 'leaf') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : generateBuilderId('leaf');
  const normalizedElement = normalizeAtomicElement(raw.element);
  if (!normalizedElement) return null;
  return {
    kind: 'leaf',
    id,
    label: typeof raw.label === 'string' ? raw.label : undefined,
    element: normalizedElement,
    position: parsePosition(raw.position),
    inset: parseInset(raw.inset),
    zIndex: typeof raw.zIndex === 'number' ? raw.zIndex : undefined,
    sizing: parseSizing(raw.sizing),
    style: parseNodeVisualStyle(raw.style),
  };
}

export function parseCanvasNode(raw: unknown, depth = 0): CanvasNode | null {
  if (!isRecord(raw)) return null;
  if (raw.kind === 'frame') return parseFrameNode(raw, depth);
  if (raw.kind === 'leaf') return parseLeafNode(raw);
  return null;
}

export function normalizeCanvasRoot(
  raw: unknown,
  config: LayoutContainerConfig
): CanvasFrameNode {
  const parsed = isRecord(raw) ? parseFrameNode(raw, 0) : null;
  if (parsed) {
    if (!parsed.position) parsed.position = 'relative';
    if (parsed.id !== 'layout-root' && parsed.display !== 'grid') {
      return {
        ...parsed,
        position: parsed.position ?? 'relative',
      };
    }
    return {
      ...parsed,
      position: 'relative',
      display: parsed.display ?? 'grid',
      gridTemplateColumns:
        parsed.gridTemplateColumns ??
        getGridTemplateForPreset(config.layoutPreset),
      gap: parsed.gap ?? config.gap,
    };
  }
  return buildCanvasRootFromColumns(config);
}

export function syncColumnsFromCanvasRoot(
  root: CanvasFrameNode,
  _layoutPreset: LayoutPreset,
  previous: LayoutColumn[]
): LayoutColumn[] {
  const frames = root.children.filter(
    (c): c is CanvasFrameNode => c.kind === 'frame'
  );
  if (frames.length === 0 && previous.length > 0) {
    return previous;
  }
  return frames.map((frame, idx) => {
    const prev = previous[idx];
    const verticalAlign: LayoutColumn['verticalAlign'] =
      frame.justifyContent === 'center'
        ? 'center'
        : frame.justifyContent === 'flex-end'
          ? 'end'
          : 'start';
    const elements: AtomicElement[] = [];
    const collectLeaves = (nodes: CanvasNode[]) => {
      for (const child of nodes) {
        if (child.kind === 'leaf') {
          elements.push(child.element);
        } else {
          collectLeaves(child.children);
        }
      }
    };
    collectLeaves(frame.children);
    return {
      id: frame.id || prev?.id || generateBuilderId('col'),
      verticalAlign,
      elements,
    };
  });
}

export interface CanvasNodeVisit {
  node: CanvasNode;
  parent: CanvasFrameNode | null;
  depth: number;
}

export function walkCanvasNodes(
  root: CanvasFrameNode,
  visit: (ctx: CanvasNodeVisit) => void
): void {
  const walk = (node: CanvasNode, parent: CanvasFrameNode | null, depth: number) => {
    visit({ node, parent, depth });
    if (node.kind === 'frame') {
      node.children.forEach((child) => walk(child, node, depth + 1));
    }
  };
  walk(root, null, 0);
}

export function findCanvasNode(
  root: CanvasFrameNode,
  nodeId: string
): CanvasNodeVisit | null {
  let found: CanvasNodeVisit | null = null;
  walkCanvasNodes(root, (ctx) => {
    if (ctx.node.id === nodeId) found = ctx;
  });
  return found;
}

export function findAbsoluteDescendants(frame: CanvasFrameNode): CanvasNode[] {
  const hits: CanvasNode[] = [];
  walkCanvasNodes(frame, ({ node }) => {
    if (node.position === 'absolute') hits.push(node);
  });
  return hits;
}

export function parentNeedsRelativeForAbsoluteChild(
  root: CanvasFrameNode,
  childId: string
): CanvasFrameNode | null {
  const hit = findCanvasNode(root, childId);
  if (!hit?.parent || hit.node.position !== 'absolute') return null;
  const parentPos = hit.parent.position ?? 'static';
  if (
    parentPos === 'relative' ||
    parentPos === 'absolute' ||
    parentPos === 'sticky'
  ) {
    return null;
  }
  return hit.parent;
}

export function patchCanvasFrame(
  root: CanvasFrameNode,
  frameId: string,
  patch: Partial<CanvasFrameNode>
): CanvasFrameNode {
  const clone = structuredClone(root) as CanvasFrameNode;
  const apply = (node: CanvasNode): void => {
    if (node.kind !== 'frame') return;
    if (node.id === frameId) {
      Object.assign(node, patch, { kind: 'frame', children: node.children });
    } else {
      node.children.forEach(apply);
    }
  };
  apply(clone);
  return clone;
}

export function ensureLayoutRootRelative(root: CanvasFrameNode): CanvasFrameNode {
  if (root.position === 'relative') return root;
  return { ...root, position: 'relative' };
}

export function isTextEditableLeaf(node: CanvasNode): boolean {
  if (node.kind !== 'leaf') return false;
  const t = node.element.type;
  return t === 'heading' || t === 'paragraph' || t === 'button';
}
