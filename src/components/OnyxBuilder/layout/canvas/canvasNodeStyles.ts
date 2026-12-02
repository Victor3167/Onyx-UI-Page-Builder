import type { CSSProperties } from 'react';
import {
  sanitizeCssValue,
  resolveBoxShadowCss,
  buildBorderCssProps,
  buildEffectsCssProps,
  buildTransformCssValue,
} from '../../utils/sectionStyling';
import type {
  CanvasFrameNode,
  CanvasLeafNode,
  CanvasSizing,
  NodeVisualStyle,
} from './canvasTypes';

function sizingToCss(sizing: CanvasSizing | undefined): CSSProperties {
  if (!sizing) return {};
  const style: CSSProperties = {};

  if (sizing.widthMode === 'fill') {
    style.width = '100%';
    style.minWidth = 0;
  } else if (sizing.widthMode === 'fixed' && sizing.widthPx != null) {
    style.width = `${sizing.widthPx}px`;
  } else if (sizing.widthMode === 'percent' && sizing.widthPercent != null) {
    style.width = `${sizing.widthPercent}%`;
  }

  if (sizing.heightMode === 'fill') {
    style.height = '100%';
  } else if (sizing.heightMode === 'fixed' && sizing.heightPx != null) {
    style.height = `${sizing.heightPx}px`;
  } else if (sizing.heightMode === 'percent' && sizing.heightPercent != null) {
    style.height = `${sizing.heightPercent}%`;
  }

  if (sizing.minWidthPx != null) {
    style.minWidth = `${sizing.minWidthPx}px`;
  }
  if (sizing.maxWidthPx != null) {
    style.maxWidth = `${sizing.maxWidthPx}px`;
  }
  if (sizing.minHeightPx != null) {
    style.minHeight = `${sizing.minHeightPx}px`;
  }
  if (typeof sizing.flexGrow === 'number') {
    style.flexGrow = sizing.flexGrow;
  }
  if (typeof sizing.flexShrink === 'number') {
    style.flexShrink = sizing.flexShrink;
  }
  if (sizing.alignSelf && sizing.alignSelf !== 'auto') {
    style.alignSelf = sizing.alignSelf;
  }
  if (sizing.gridColSpan === 'full') {
    style.gridColumn = '1 / -1';
  } else if (typeof sizing.gridColSpan === 'number' && sizing.gridColSpan > 1) {
    style.gridColumn = `span ${sizing.gridColSpan} / span ${sizing.gridColSpan}`;
  }
  if (typeof sizing.gridRowSpan === 'number' && sizing.gridRowSpan > 1) {
    style.gridRow = `span ${sizing.gridRowSpan} / span ${sizing.gridRowSpan}`;
  }

  return style;
}

function visualStyleToCss(nodeStyle: NodeVisualStyle | undefined): CSSProperties {
  if (!nodeStyle) return {};
  const style: CSSProperties = {};

  if (nodeStyle.backgroundType === 'solid') {
    const bg = sanitizeCssValue(nodeStyle.backgroundColor);
    if (bg) style.backgroundColor = bg;
  } else if (nodeStyle.backgroundType === 'gradient') {
    const from = sanitizeCssValue(nodeStyle.gradientFrom) || '#065F46';
    const to = sanitizeCssValue(nodeStyle.gradientTo) || '#16A34A';
    const angle =
      typeof nodeStyle.gradientAngle === 'number' ? nodeStyle.gradientAngle : 135;
    style.backgroundImage = `linear-gradient(${angle}deg, ${from}, ${to})`;
  }

  const textColor = sanitizeCssValue(nodeStyle.textColor);
  if (textColor) style.color = textColor;

  const radius = sanitizeCssValue(nodeStyle.borderRadius);
  if (radius) style.borderRadius = radius;

  if (typeof nodeStyle.paddingTop === 'number') {
    style.paddingTop = `${nodeStyle.paddingTop}px`;
  }
  if (typeof nodeStyle.paddingRight === 'number') {
    style.paddingRight = `${nodeStyle.paddingRight}px`;
  }
  if (typeof nodeStyle.paddingBottom === 'number') {
    style.paddingBottom = `${nodeStyle.paddingBottom}px`;
  }
  if (typeof nodeStyle.paddingLeft === 'number') {
    style.paddingLeft = `${nodeStyle.paddingLeft}px`;
  }

  if (typeof nodeStyle.marginTop === 'number') {
    style.marginTop = `${nodeStyle.marginTop}px`;
  }
  if (typeof nodeStyle.marginRight === 'number') {
    style.marginRight = `${nodeStyle.marginRight}px`;
  }
  if (typeof nodeStyle.marginBottom === 'number') {
    style.marginBottom = `${nodeStyle.marginBottom}px`;
  }
  if (typeof nodeStyle.marginLeft === 'number') {
    style.marginLeft = `${nodeStyle.marginLeft}px`;
  }

  Object.assign(style, buildBorderCssProps(nodeStyle.border));
  Object.assign(style, buildEffectsCssProps(nodeStyle.effects));

  const transformCss = buildTransformCssValue(nodeStyle.transform);
  if (transformCss) {
    style.transform = transformCss;
  }

  return style;
}

export function resolveFrameGridColumnsCss(node: CanvasFrameNode): string | undefined {
  if (node.gridColumns === 'auto-fit') {
    const minW = Math.max(80, node.gridAutoMinWidthPx ?? 240);
    return `repeat(auto-fit, minmax(${minW}px, 1fr))`;
  }
  if (typeof node.gridColumns === 'number' && node.gridColumns >= 1) {
    return `repeat(${Math.min(12, Math.round(node.gridColumns))}, minmax(0, 1fr))`;
  }
  return node.gridTemplateColumns;
}

export function frameNodeStyle(node: CanvasFrameNode): CSSProperties {
  const style: CSSProperties = {
    display: node.display,
    position: node.position ?? 'relative',
    ...sizingToCss(node.sizing),
    ...visualStyleToCss(node.style),
  };

  if (node.display === 'flex') {
    style.flexDirection = node.flexDirection ?? 'column';
    style.flexWrap = node.flexWrap ?? 'nowrap';
    if (node.gap != null) style.gap = `${node.gap}px`;
    if (node.alignItems) style.alignItems = node.alignItems;
    if (node.justifyContent) style.justifyContent = node.justifyContent;
  } else if (node.display === 'grid') {
    const templateCols = resolveFrameGridColumnsCss(node);
    if (templateCols) {
      style.gridTemplateColumns = templateCols;
    }
    if (typeof node.gridRows === 'number' && node.gridRows >= 1) {
      style.gridTemplateRows = `repeat(${Math.min(6, node.gridRows)}, minmax(0, auto))`;
    }
    if (node.columnGap != null) style.columnGap = `${node.columnGap}px`;
    if (node.rowGap != null) style.rowGap = `${node.rowGap}px`;
    if (node.gap != null && node.columnGap == null && node.rowGap == null) {
      style.gap = `${node.gap}px`;
    }
    if (node.alignItems) style.alignItems = node.alignItems;
    if (node.justifyContent) style.justifyContent = node.justifyContent;
    if (node.justifyItems) {
      style.justifyItems = node.justifyItems;
    } else if (node.justifyContent == null && node.alignItems) {
      style.justifyItems = node.alignItems;
    }
  }

  if (node.position && node.position !== 'static') {
    if (node.inset) {
      if (node.inset.top != null) style.top = `${node.inset.top}px`;
      if (node.inset.right != null) style.right = `${node.inset.right}px`;
      if (node.inset.bottom != null) style.bottom = `${node.inset.bottom}px`;
      if (node.inset.left != null) style.left = `${node.inset.left}px`;
    }
    if (typeof node.zIndex === 'number') {
      style.zIndex = node.zIndex;
    }
  }

  return style;
}

export function leafNodeStyle(node: CanvasLeafNode): CSSProperties {
  const style: CSSProperties = {
    position: node.position ?? 'relative',
    ...sizingToCss(node.sizing),
    ...visualStyleToCss(node.style),
  };
  if (node.position && node.position !== 'static') {
    if (node.inset) {
      if (node.inset.top != null) style.top = `${node.inset.top}px`;
      if (node.inset.right != null) style.right = `${node.inset.right}px`;
      if (node.inset.bottom != null) style.bottom = `${node.inset.bottom}px`;
      if (node.inset.left != null) style.left = `${node.inset.left}px`;
    }
    if (typeof node.zIndex === 'number') {
      style.zIndex = node.zIndex;
    }
  }
  return style;
}

export { resolveBoxShadowCss };
