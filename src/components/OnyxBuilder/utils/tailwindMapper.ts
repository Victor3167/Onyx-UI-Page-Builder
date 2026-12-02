import type {
  BlockWrapperStyle,
  BorderStyle,
  EffectsStyle,
  InteractiveStateStyle,
  InteractiveStatesConfig,
  OverflowMode,
  PositionMode,
  PositionStyle,
  ResponsiveBreakpoint,
  ResponsiveStyleOverride,
  TransformStyle,
} from '../store/types';
import type {
  CanvasDisplay,
  CanvasFrameNode,
  CanvasNode,
  CanvasPosition,
  CanvasSizing,
  NodeVisualStyle,
} from '../layout/canvas/canvasTypes';
import {
  resolveSectionBackgroundType,
} from '../store/types';
import {
  buildResponsiveVisibilityClasses,
  resolveBoxShadowCss,
  sanitizeClassToken,
  sanitizeCustomClasses,
} from './sectionStyling';

function deduplicateClasses(tokens: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of tokens) {
    const clean = token.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

function appendPrefixed(
  out: string[],
  prefix: string,
  cls: string | undefined
): void {
  if (!cls) return;
  out.push(`${prefix}${cls}`);
}

function borderToTailwindClasses(border?: BorderStyle): string[] {
  if (!border) return [];
  const out: string[] = [];
  if (border.style && border.style !== 'none') {
    out.push(`border-${border.style}`);
    if (border.color) out.push(`border-[${border.color.trim()}]`);
    if (
      border.top != null &&
      border.top === border.right &&
      border.top === border.bottom &&
      border.top === border.left
    ) {
      out.push(`border-[${border.top}px]`);
    } else {
      if (typeof border.top === 'number') out.push(`border-t-[${border.top}px]`);
      if (typeof border.right === 'number') out.push(`border-r-[${border.right}px]`);
      if (typeof border.bottom === 'number') out.push(`border-b-[${border.bottom}px]`);
      if (typeof border.left === 'number') out.push(`border-l-[${border.left}px]`);
    }
  } else if (border.style === 'none') {
    out.push('border-0');
  }

  if (
    border.radiusTopLeft != null &&
    border.radiusTopLeft === border.radiusTopRight &&
    border.radiusTopLeft === border.radiusBottomRight &&
    border.radiusTopLeft === border.radiusBottomLeft
  ) {
    out.push(`rounded-[${border.radiusTopLeft}px]`);
  } else {
    if (typeof border.radiusTopLeft === 'number') {
      out.push(`rounded-tl-[${border.radiusTopLeft}px]`);
    }
    if (typeof border.radiusTopRight === 'number') {
      out.push(`rounded-tr-[${border.radiusTopRight}px]`);
    }
    if (typeof border.radiusBottomRight === 'number') {
      out.push(`rounded-br-[${border.radiusBottomRight}px]`);
    }
    if (typeof border.radiusBottomLeft === 'number') {
      out.push(`rounded-bl-[${border.radiusBottomLeft}px]`);
    }
  }

  return out;
}

function effectsToTailwindClasses(effects?: EffectsStyle): string[] {
  if (!effects) return [];
  const out: string[] = [];
  if (typeof effects.opacity === 'number' && effects.opacity < 100) {
    out.push(`opacity-[${Math.round(effects.opacity)}%]`);
  }
  if (effects.shadow?.preset && effects.shadow.preset !== 'none') {
    switch (effects.shadow.preset) {
      case 'subtle':
        out.push('shadow-sm');
        break;
      case 'medium':
        out.push('shadow-lg');
        break;
      case 'elevated':
        out.push('shadow-2xl');
        break;
      default: {
        const cssVal = resolveBoxShadowCss(effects.shadow);
        if (cssVal) out.push(`shadow-[${cssVal.replace(/\s+/g, '_')}]`);
        break;
      }
    }
  }
  if (typeof effects.backdropBlur === 'number' && effects.backdropBlur > 0) {
    out.push(`backdrop-blur-[${Math.round(effects.backdropBlur)}px]`);
  }
  if (effects.overflow) {
    out.push(`overflow-${effects.overflow}`);
  }
  return out;
}

function positionToTailwindClasses(position?: PositionStyle): string[] {
  if (!position?.position) return [];
  const out: string[] = [position.position];
  if (position.position !== 'static') {
    if (position.top) out.push(`top-[${position.top}]`);
    if (position.right) out.push(`right-[${position.right}]`);
    if (position.bottom) out.push(`bottom-[${position.bottom}]`);
    if (position.left) out.push(`left-[${position.left}]`);
    if (typeof position.zIndex === 'number') {
      out.push(`z-[${Math.round(position.zIndex)}]`);
    }
  }
  return out;
}

function transformToTailwindClasses(transform?: TransformStyle): string[] {
  if (!transform) return [];
  const out: string[] = [];
  if (typeof transform.scale === 'number' && transform.scale !== 1) {
    out.push(`scale-[${transform.scale}]`);
  }
  if (typeof transform.translateX === 'number' && transform.translateX !== 0) {
    out.push(`translate-x-[${transform.translateX}px]`);
  }
  if (typeof transform.translateY === 'number' && transform.translateY !== 0) {
    out.push(`translate-y-[${transform.translateY}px]`);
  }
  if (typeof transform.rotate === 'number' && transform.rotate !== 0) {
    out.push(`rotate-[${transform.rotate}deg]`);
  }
  return out;
}

function interactiveStatesToTailwindClasses(
  states?: InteractiveStatesConfig
): string[] {
  if (!states) return [];
  const out: string[] = [];
  const pairs: readonly [string, InteractiveStateStyle | undefined][] = [
    ['hover:', states.hover],
    ['active:', states.active],
    ['focus:', states.focus],
  ];

  let hasAny = false;
  for (const [prefix, st] of pairs) {
    if (!st) continue;
    if (st.backgroundColor) {
      hasAny = true;
      appendPrefixed(out, prefix, `bg-[${st.backgroundColor}]`);
    }
    if (st.textColor) {
      hasAny = true;
      appendPrefixed(out, prefix, `text-[${st.textColor}]`);
    }
    if (st.borderColor) {
      hasAny = true;
      appendPrefixed(out, prefix, `border-[${st.borderColor}]`);
    }
    if (typeof st.opacity === 'number') {
      hasAny = true;
      appendPrefixed(out, prefix, `opacity-[${Math.round(st.opacity)}%]`);
    }
    if (typeof st.scale === 'number' && st.scale !== 1) {
      hasAny = true;
      appendPrefixed(out, prefix, `scale-[${st.scale}]`);
    }
    if (typeof st.translateY === 'number' && st.translateY !== 0) {
      hasAny = true;
      appendPrefixed(out, prefix, `translate-y-[${st.translateY}px]`);
    }
    if (typeof st.rotate === 'number' && st.rotate !== 0) {
      hasAny = true;
      appendPrefixed(out, prefix, `rotate-[${st.rotate}deg]`);
    }
  }

  if (hasAny) {
    out.unshift('transition-all');
    if (typeof states.transitionDurationMs === 'number') {
      out.push(`duration-[${Math.round(states.transitionDurationMs)}ms]`);
    }
  }

  return out;
}

function spacingOverrideToTailwind(
  ov: ResponsiveStyleOverride,
  bpPrefix: string
): string[] {
  const out: string[] = [];
  if (typeof ov.paddingY === 'number') out.push(`${bpPrefix}py-[${ov.paddingY}px]`);
  if (typeof ov.paddingX === 'number') out.push(`${bpPrefix}px-[${ov.paddingX}px]`);
  if (typeof ov.paddingTop === 'number') out.push(`${bpPrefix}pt-[${ov.paddingTop}px]`);
  if (typeof ov.paddingRight === 'number') out.push(`${bpPrefix}pr-[${ov.paddingRight}px]`);
  if (typeof ov.paddingBottom === 'number') out.push(`${bpPrefix}pb-[${ov.paddingBottom}px]`);
  if (typeof ov.paddingLeft === 'number') out.push(`${bpPrefix}pl-[${ov.paddingLeft}px]`);
  if (typeof ov.marginTop === 'number') out.push(`${bpPrefix}mt-[${ov.marginTop}px]`);
  if (typeof ov.marginRight === 'number') out.push(`${bpPrefix}mr-[${ov.marginRight}px]`);
  if (typeof ov.marginBottom === 'number') out.push(`${bpPrefix}mb-[${ov.marginBottom}px]`);
  if (typeof ov.marginLeft === 'number') out.push(`${bpPrefix}ml-[${ov.marginLeft}px]`);
  if (ov.textAlign) out.push(`${bpPrefix}text-${ov.textAlign}`);
  if (typeof ov.columns === 'number') out.push(`${bpPrefix}grid-cols-${ov.columns}`);
  return out;
}

/**
 * Generates clean Tailwind CSS utility classes from a BlockWrapperStyle
 * (plus preserved user `customClasses`).
 */
export function wrapperStyleToTailwindClasses(ws?: BlockWrapperStyle): string[] {
  if (!ws) return [];
  const out: string[] = [];

  const vis = buildResponsiveVisibilityClasses(ws);
  if (vis) out.push(...vis.split(' ').filter(Boolean));

  const bgType = resolveSectionBackgroundType(ws);
  if (bgType === 'solid' && ws.backgroundColor) {
    out.push(`bg-[${ws.backgroundColor.trim()}]`);
  }
  if (ws.textColor) out.push(`text-[${ws.textColor.trim()}]`);
  if (ws.textAlign) out.push(`text-${ws.textAlign}`);

  const pt = ws.paddingTop ?? ws.paddingY;
  const pr = ws.paddingRight ?? ws.paddingX;
  const pb = ws.paddingBottom ?? ws.paddingY;
  const pl = ws.paddingLeft ?? ws.paddingX;
  if (typeof pt === 'number') out.push(`pt-[${pt}px]`);
  if (typeof pr === 'number') out.push(`pr-[${pr}px]`);
  if (typeof pb === 'number') out.push(`pb-[${pb}px]`);
  if (typeof pl === 'number') out.push(`pl-[${pl}px]`);

  if (typeof ws.marginTop === 'number') out.push(`mt-[${ws.marginTop}px]`);
  if (typeof ws.marginRight === 'number') out.push(`mr-[${ws.marginRight}px]`);
  if (typeof ws.marginBottom === 'number') out.push(`mb-[${ws.marginBottom}px]`);
  if (typeof ws.marginLeft === 'number') out.push(`ml-[${ws.marginLeft}px]`);

  if (ws.responsive?.tablet) {
    out.push(...spacingOverrideToTailwind(ws.responsive.tablet, 'max-lg:'));
  }
  if (ws.responsive?.mobile) {
    out.push(...spacingOverrideToTailwind(ws.responsive.mobile, 'max-md:'));
  }

  out.push(...borderToTailwindClasses(ws.border));
  out.push(...effectsToTailwindClasses(ws.effects));
  out.push(...positionToTailwindClasses(ws.position));
  out.push(...transformToTailwindClasses(ws.transform));
  out.push(...interactiveStatesToTailwindClasses(ws.interactiveStates));

  if (ws.customClasses) {
    out.push(...sanitizeCustomClasses(ws.customClasses));
  }

  return deduplicateClasses(out);
}

const JUSTIFY_MAP: Record<string, string> = {
  'flex-start': 'justify-start',
  center: 'justify-center',
  'flex-end': 'justify-end',
  'space-between': 'justify-between',
  'space-around': 'justify-around',
  'space-evenly': 'justify-evenly',
};

const ALIGN_MAP: Record<string, string> = {
  stretch: 'items-stretch',
  'flex-start': 'items-start',
  center: 'items-center',
  'flex-end': 'items-end',
  baseline: 'items-baseline',
};

function sizingToTailwindClasses(sizing?: CanvasSizing): string[] {
  if (!sizing) return [];
  const out: string[] = [];

  if (sizing.widthMode === 'fill') out.push('w-full');
  else if (sizing.widthMode === 'auto') out.push('w-auto');
  else if (sizing.widthMode === 'fixed' && sizing.widthPx != null) {
    out.push(`w-[${sizing.widthPx}px]`);
  } else if (sizing.widthMode === 'percent' && sizing.widthPercent != null) {
    out.push(`w-[${sizing.widthPercent}%]`);
  }

  if (sizing.heightMode === 'fill') out.push('h-full');
  else if (sizing.heightMode === 'fixed' && sizing.heightPx != null) {
    out.push(`h-[${sizing.heightPx}px]`);
  } else if (sizing.heightMode === 'percent' && sizing.heightPercent != null) {
    out.push(`h-[${sizing.heightPercent}%]`);
  }

  if (sizing.minWidthPx != null) out.push(`min-w-[${sizing.minWidthPx}px]`);
  if (sizing.maxWidthPx != null) out.push(`max-w-[${sizing.maxWidthPx}px]`);
  if (sizing.minHeightPx != null) out.push(`min-h-[${sizing.minHeightPx}px]`);

  if (sizing.flexGrow === 1) out.push('grow');
  if (sizing.flexShrink === 0) out.push('shrink-0');
  if (sizing.alignSelf && sizing.alignSelf !== 'auto') {
    const clean = sizing.alignSelf.replace('flex-', '');
    out.push(`self-${clean}`);
  }
  if (sizing.gridColSpan === 'full') out.push('col-span-full');
  else if (typeof sizing.gridColSpan === 'number' && sizing.gridColSpan > 1) {
    out.push(`col-span-${sizing.gridColSpan}`);
  }
  if (typeof sizing.gridRowSpan === 'number' && sizing.gridRowSpan > 1) {
    out.push(`row-span-${sizing.gridRowSpan}`);
  }

  return out;
}

/**
 * Generates clean Tailwind CSS classes from any `CanvasNode` (`frame` or `leaf`)
 * preserving user `customClasses`.
 */
export function canvasNodeToTailwindClasses(node: CanvasNode): string[] {
  const out: string[] = [];

  if (node.kind === 'frame') {
    const frame = node as CanvasFrameNode;
    out.push(frame.display);
    if (frame.display === 'flex') {
      if (frame.flexDirection === 'column') out.push('flex-col');
      else if (frame.flexDirection === 'row') out.push('flex-row');
      else if (frame.flexDirection === 'row-reverse') out.push('flex-row-reverse');
      else if (frame.flexDirection === 'column-reverse') out.push('flex-col-reverse');
      if (frame.flexWrap === 'wrap') out.push('flex-wrap');
      if (frame.justifyContent && JUSTIFY_MAP[frame.justifyContent]) {
        out.push(JUSTIFY_MAP[frame.justifyContent]);
      }
      if (frame.alignItems && ALIGN_MAP[frame.alignItems]) {
        out.push(ALIGN_MAP[frame.alignItems]);
      }
      if (typeof frame.gap === 'number') out.push(`gap-[${frame.gap}px]`);
    } else if (frame.display === 'grid') {
      if (frame.gridColumns === 'auto-fit') {
        const minW = Math.max(80, frame.gridAutoMinWidthPx ?? 240);
        out.push(`grid-cols-[repeat(auto-fit,minmax(${minW}px,1fr))]`);
      } else if (typeof frame.gridColumns === 'number') {
        out.push(`grid-cols-${frame.gridColumns}`);
      }
      if (typeof frame.columnGap === 'number') out.push(`gap-x-[${frame.columnGap}px]`);
      if (typeof frame.rowGap === 'number') out.push(`gap-y-[${frame.rowGap}px]`);
      if (
        typeof frame.gap === 'number' &&
        frame.columnGap == null &&
        frame.rowGap == null
      ) {
        out.push(`gap-[${frame.gap}px]`);
      }
    }
  } else {
    out.push('w-full');
  }

  if (node.position) out.push(node.position);
  if (typeof node.zIndex === 'number') out.push(`z-[${Math.round(node.zIndex)}]`);
  if (node.position && node.position !== 'static' && node.inset) {
    if (node.inset.top != null) out.push(`top-[${node.inset.top}px]`);
    if (node.inset.right != null) out.push(`right-[${node.inset.right}px]`);
    if (node.inset.bottom != null) out.push(`bottom-[${node.inset.bottom}px]`);
    if (node.inset.left != null) out.push(`left-[${node.inset.left}px]`);
  }

  out.push(...sizingToTailwindClasses(node.sizing));

  const st = node.style;
  if (st) {
    if (st.backgroundType === 'solid' && st.backgroundColor) {
      out.push(`bg-[${st.backgroundColor}]`);
    }
    if (st.textColor) out.push(`text-[${st.textColor}]`);
    if (st.borderRadius) out.push(`rounded-[${st.borderRadius}]`);
    if (typeof st.paddingTop === 'number') out.push(`pt-[${st.paddingTop}px]`);
    if (typeof st.paddingRight === 'number') out.push(`pr-[${st.paddingRight}px]`);
    if (typeof st.paddingBottom === 'number') out.push(`pb-[${st.paddingBottom}px]`);
    if (typeof st.paddingLeft === 'number') out.push(`pl-[${st.paddingLeft}px]`);
    if (typeof st.marginTop === 'number') out.push(`mt-[${st.marginTop}px]`);
    if (typeof st.marginRight === 'number') out.push(`mr-[${st.marginRight}px]`);
    if (typeof st.marginBottom === 'number') out.push(`mb-[${st.marginBottom}px]`);
    if (typeof st.marginLeft === 'number') out.push(`ml-[${st.marginLeft}px]`);
    out.push(...borderToTailwindClasses(st.border));
    out.push(...effectsToTailwindClasses(st.effects));
    out.push(...transformToTailwindClasses(st.transform));
    out.push(...interactiveStatesToTailwindClasses(st.interactiveStates));
    if (st.customClasses) {
      out.push(...sanitizeCustomClasses(st.customClasses));
    }
  }

  return deduplicateClasses(out);
}

function parseArbitraryPx(inner: string): number | null {
  const m = inner.match(/^(-?\d+(?:\.\d+)?)px$/);
  if (m) return Number(m[1]);
  const num = Number(inner);
  if (!Number.isNaN(num)) return num * 4;
  return null;
}

function parseSpacingOrNum(token: string, prefix: string): number | null {
  const bracket = token.match(new RegExp(`^${prefix}-\\[([^\\]]+)\\]$`));
  if (bracket) return parseArbitraryPx(bracket[1]);
  const bare = token.match(new RegExp(`^${prefix}-(\\d+(?:\\.5)?)$`));
  if (bare) return Math.round(Number(bare[1]) * 4);
  return null;
}

function splitClassPrefixes(token: string): {
  bp?: ResponsiveBreakpoint;
  state?: 'hover' | 'active' | 'focus';
  base: string;
} {
  let rest = token;
  let bp: ResponsiveBreakpoint | undefined;
  let state: 'hover' | 'active' | 'focus' | undefined;

  if (rest.startsWith('max-md:')) {
    bp = 'mobile';
    rest = rest.slice('max-md:'.length);
  } else if (rest.startsWith('max-lg:')) {
    bp = 'tablet';
    rest = rest.slice('max-lg:'.length);
  }

  if (rest.startsWith('hover:')) {
    state = 'hover';
    rest = rest.slice('hover:'.length);
  } else if (rest.startsWith('active:')) {
    state = 'active';
    rest = rest.slice('active:'.length);
  } else if (rest.startsWith('focus:')) {
    state = 'focus';
    rest = rest.slice('focus:'.length);
  }

  return { bp, state, base: rest };
}

export interface ParsedWrapperClassResult {
  recognized: boolean;
  patch?: Partial<BlockWrapperStyle>;
  customClass?: string;
}

/**
 * Parses a single Tailwind class token into a structured BlockWrapperStyle patch.
 * Unrecognized classes are preserved verbatim via `customClass`.
 */
export function parseTailwindClassToWrapperPatch(
  rawClass: string,
  current?: BlockWrapperStyle
): ParsedWrapperClassResult {
  const clean = sanitizeClassToken(rawClass);
  if (!clean) return { recognized: false };

  const { bp, state, base } = splitClassPrefixes(clean);
  const ws = current ?? {};

  // State override parsing (hover:/active:/focus:)
  if (state && !bp) {
    const stPatch: Partial<InteractiveStateStyle> = {};
    let hit = false;

    const bgHex = base.match(/^bg-\[(#[0-9a-fA-F]{3,8})\]$/);
    if (bgHex) {
      stPatch.backgroundColor = bgHex[1];
      hit = true;
    }
    const textHex = base.match(/^text-\[(#[0-9a-fA-F]{3,8})\]$/);
    if (textHex) {
      stPatch.textColor = textHex[1];
      hit = true;
    }
    const borderHex = base.match(/^border-\[(#[0-9a-fA-F]{3,8})\]$/);
    if (borderHex) {
      stPatch.borderColor = borderHex[1];
      hit = true;
    }
    const op = base.match(/^opacity-\[(\d+(?:\.\d+)?)%\]$/) ?? base.match(/^opacity-(\d+)$/);
    if (op) {
      stPatch.opacity = Math.max(0, Math.min(100, Number(op[1])));
      hit = true;
    }
    const sc = base.match(/^scale-\[?(\d+(?:\.\d+)?)\]?$/);
    if (sc) {
      const val = Number(sc[1]);
      stPatch.scale = val > 10 ? val / 100 : val;
      hit = true;
    }

    if (hit) {
      const prevStates = ws.interactiveStates ?? {};
      const prevEntry = prevStates[state] ?? {};
      return {
        recognized: true,
        patch: {
          interactiveStates: {
            ...prevStates,
            [state]: { ...prevEntry, ...stPatch },
          },
        },
      };
    }
    return { recognized: false, customClass: clean };
  }

  // Responsive breakpoint override (max-lg: / max-md:)
  if (bp && !state) {
    const ovPatch: Partial<ResponsiveStyleOverride> = {};
    let hit = false;
    const py = parseSpacingOrNum(base, 'py');
    const px = parseSpacingOrNum(base, 'px');
    const pt = parseSpacingOrNum(base, 'pt');
    const pr = parseSpacingOrNum(base, 'pr');
    const pb = parseSpacingOrNum(base, 'pb');
    const pl = parseSpacingOrNum(base, 'pl');
    if (py !== null) {
      ovPatch.paddingY = py;
      hit = true;
    }
    if (px !== null) {
      ovPatch.paddingX = px;
      hit = true;
    }
    if (pt !== null) {
      ovPatch.paddingTop = pt;
      hit = true;
    }
    if (pr !== null) {
      ovPatch.paddingRight = pr;
      hit = true;
    }
    if (pb !== null) {
      ovPatch.paddingBottom = pb;
      hit = true;
    }
    if (pl !== null) {
      ovPatch.paddingLeft = pl;
      hit = true;
    }
    if (base === 'text-left' || base === 'text-center' || base === 'text-right') {
      ovPatch.textAlign = base.replace('text-', '') as 'left' | 'center' | 'right';
      hit = true;
    }
    const colsMatch = base.match(/^grid-cols-(\d+)$/);
    if (colsMatch) {
      ovPatch.columns = Math.max(1, Math.min(6, Number(colsMatch[1])));
      hit = true;
    }
    if (hit) {
      const prevResp = ws.responsive ?? {};
      const prevBp = prevResp[bp] ?? {};
      return {
        recognized: true,
        patch: {
          responsive: {
            ...prevResp,
            [bp]: { ...prevBp, ...ovPatch },
          },
        },
      };
    }
    return { recognized: false, customClass: clean };
  }

  if (bp || state) {
    return { recognized: false, customClass: clean };
  }

  // Base (desktop/default) tokens
  if (base === 'text-left' || base === 'text-center' || base === 'text-right') {
    return {
      recognized: true,
      patch: { textAlign: base.replace('text-', '') as 'left' | 'center' | 'right' },
    };
  }

  const bgHex = base.match(/^bg-\[(#[0-9a-fA-F]{3,8})\]$/);
  if (bgHex) {
    return {
      recognized: true,
      patch: { backgroundType: 'solid', backgroundColor: bgHex[1] },
    };
  }

  const textHex = base.match(/^text-\[(#[0-9a-fA-F]{3,8})\]$/);
  if (textHex) {
    return { recognized: true, patch: { textColor: textHex[1] } };
  }

  const pAll = parseSpacingOrNum(base, 'p');
  if (pAll !== null) {
    return {
      recognized: true,
      patch: { paddingTop: pAll, paddingRight: pAll, paddingBottom: pAll, paddingLeft: pAll },
    };
  }
  const py = parseSpacingOrNum(base, 'py');
  if (py !== null) return { recognized: true, patch: { paddingTop: py, paddingBottom: py } };
  const px = parseSpacingOrNum(base, 'px');
  if (px !== null) return { recognized: true, patch: { paddingLeft: px, paddingRight: px } };
  const pt = parseSpacingOrNum(base, 'pt');
  if (pt !== null) return { recognized: true, patch: { paddingTop: pt } };
  const pr = parseSpacingOrNum(base, 'pr');
  if (pr !== null) return { recognized: true, patch: { paddingRight: pr } };
  const pb = parseSpacingOrNum(base, 'pb');
  if (pb !== null) return { recognized: true, patch: { paddingBottom: pb } };
  const pl = parseSpacingOrNum(base, 'pl');
  if (pl !== null) return { recognized: true, patch: { paddingLeft: pl } };

  const mt = parseSpacingOrNum(base, 'mt');
  if (mt !== null) return { recognized: true, patch: { marginTop: mt } };
  const mb = parseSpacingOrNum(base, 'mb');
  if (mb !== null) return { recognized: true, patch: { marginBottom: mb } };

  const opMatch = base.match(/^opacity-\[(\d+(?:\.\d+)?)%\]$/) ?? base.match(/^opacity-(\d+)$/);
  if (opMatch) {
    return {
      recognized: true,
      patch: {
        effects: {
          ...ws.effects,
          opacity: Math.max(0, Math.min(100, Number(opMatch[1]))),
        },
      },
    };
  }

  const blurNamed: Record<string, number> = {
    'backdrop-blur-none': 0,
    'backdrop-blur-sm': 4,
    'backdrop-blur': 8,
    'backdrop-blur-md': 12,
    'backdrop-blur-lg': 16,
    'backdrop-blur-xl': 24,
  };
  if (base in blurNamed) {
    return {
      recognized: true,
      patch: {
        effects: { ...ws.effects, backdropBlur: blurNamed[base] },
      },
    };
  }
  const blurMatch = base.match(/^backdrop-blur-\[(\d+)px\]$/);
  if (blurMatch) {
    return {
      recognized: true,
      patch: {
        effects: { ...ws.effects, backdropBlur: Number(blurMatch[1]) },
      },
    };
  }

  if (
    base === 'overflow-visible' ||
    base === 'overflow-hidden' ||
    base === 'overflow-clip' ||
    base === 'overflow-auto'
  ) {
    return {
      recognized: true,
      patch: {
        effects: {
          ...ws.effects,
          overflow: base.replace('overflow-', '') as OverflowMode,
        },
      },
    };
  }

  if (
    base === 'static' ||
    base === 'relative' ||
    base === 'sticky' ||
    base === 'absolute'
  ) {
    return {
      recognized: true,
      patch: {
        position: { ...ws.position, position: base as PositionMode },
      },
    };
  }

  const zMatch = base.match(/^z-\[?(-?\d+)\]?$/);
  if (zMatch) {
    return {
      recognized: true,
      patch: {
        position: { ...ws.position, zIndex: Number(zMatch[1]) },
      },
    };
  }

  return { recognized: false, customClass: clean };
}

export interface ParsedNodeClassResult {
  recognized: boolean;
  nodePatch?: Partial<CanvasNode>;
  stylePatch?: Partial<NodeVisualStyle>;
  customClass?: string;
}

/**
 * Parses a single Tailwind class token into a structured patch for `CanvasNode`.
 * Unrecognized classes are returned in `customClass` so they are never lost.
 */
export function parseTailwindClassToNodePatch(
  rawClass: string,
  node: CanvasNode
): ParsedNodeClassResult {
  const clean = sanitizeClassToken(rawClass);
  if (!clean) return { recognized: false };

  const base = clean;
  const st = node.style ?? {};

  if (
    node.kind === 'frame' &&
    (base === 'flex' || base === 'grid' || base === 'block')
  ) {
    return {
      recognized: true,
      nodePatch: { display: base as CanvasDisplay } as Partial<CanvasFrameNode>,
    };
  }
  if (
    node.kind === 'frame' &&
    (base === 'flex-row' ||
      base === 'flex-col' ||
      base === 'flex-row-reverse' ||
      base === 'flex-col-reverse')
  ) {
    const map: Record<string, CanvasFrameNode['flexDirection']> = {
      'flex-row': 'row',
      'flex-col': 'column',
      'flex-row-reverse': 'row-reverse',
      'flex-col-reverse': 'column-reverse',
    };
    return {
      recognized: true,
      nodePatch: { flexDirection: map[base] } as Partial<CanvasFrameNode>,
    };
  }
  if (node.kind === 'frame' && base === 'flex-wrap') {
    return {
      recognized: true,
      nodePatch: { flexWrap: 'wrap' } as Partial<CanvasFrameNode>,
    };
  }
  if (node.kind === 'frame') {
    const gapVal = parseSpacingOrNum(base, 'gap');
    if (gapVal !== null) {
      return {
        recognized: true,
        nodePatch: { gap: gapVal } as Partial<CanvasFrameNode>,
      };
    }
    const colsMatch = base.match(/^grid-cols-(\d+)$/);
    if (colsMatch) {
      const cols = Math.max(1, Math.min(12, Number(colsMatch[1])));
      return {
        recognized: true,
        nodePatch: {
          display: 'grid',
          gridColumns: cols,
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        } as Partial<CanvasFrameNode>,
      };
    }
  }

  if (base === 'w-full') {
    return {
      recognized: true,
      nodePatch: { sizing: { ...node.sizing, widthMode: 'fill' } },
    };
  }
  if (base === 'w-auto') {
    return {
      recognized: true,
      nodePatch: { sizing: { ...node.sizing, widthMode: 'auto' } },
    };
  }
  const wPx = base.match(/^w-\[(\d+)px\]$/);
  if (wPx) {
    return {
      recognized: true,
      nodePatch: {
        sizing: { ...node.sizing, widthMode: 'fixed', widthPx: Number(wPx[1]) },
      },
    };
  }
  if (base === 'grow') {
    return {
      recognized: true,
      nodePatch: { sizing: { ...node.sizing, flexGrow: 1 } },
    };
  }
  if (base === 'shrink-0') {
    return {
      recognized: true,
      nodePatch: { sizing: { ...node.sizing, flexShrink: 0 } },
    };
  }
  const colSpan = base.match(/^col-span-(\d+|full)$/);
  if (colSpan) {
    return {
      recognized: true,
      nodePatch: {
        sizing: {
          ...node.sizing,
          gridColSpan: colSpan[1] === 'full' ? 'full' : Number(colSpan[1]),
        },
      },
    };
  }

  if (
    base === 'static' ||
    base === 'relative' ||
    base === 'sticky' ||
    base === 'absolute'
  ) {
    return { recognized: true, nodePatch: { position: base as CanvasPosition } };
  }
  const zMatch = base.match(/^z-\[?(-?\d+)\]?$/);
  if (zMatch) {
    return { recognized: true, nodePatch: { zIndex: Number(zMatch[1]) } };
  }

  // Fallback to wrapper-style visual tokens (bg/text/spacing/opacity/blur/overflow/states)
  const wrapperRes = parseTailwindClassToWrapperPatch(clean, {
    backgroundColor: st.backgroundColor,
    textColor: st.textColor,
    effects: st.effects,
    interactiveStates: st.interactiveStates,
  });

  if (wrapperRes.recognized && wrapperRes.patch) {
    const p = wrapperRes.patch;
    const stylePatch: Partial<NodeVisualStyle> = {};
    if (p.backgroundType === 'solid') stylePatch.backgroundType = 'solid';
    if (p.backgroundColor) stylePatch.backgroundColor = p.backgroundColor;
    if (p.textColor) stylePatch.textColor = p.textColor;
    if (typeof p.paddingTop === 'number') stylePatch.paddingTop = p.paddingTop;
    if (typeof p.paddingRight === 'number') stylePatch.paddingRight = p.paddingRight;
    if (typeof p.paddingBottom === 'number') stylePatch.paddingBottom = p.paddingBottom;
    if (typeof p.paddingLeft === 'number') stylePatch.paddingLeft = p.paddingLeft;
    if (typeof p.marginTop === 'number') stylePatch.marginTop = p.marginTop;
    if (typeof p.marginBottom === 'number') stylePatch.marginBottom = p.marginBottom;
    if (p.effects) stylePatch.effects = p.effects;
    if (p.interactiveStates) stylePatch.interactiveStates = p.interactiveStates;
    return { recognized: true, stylePatch };
  }

  return { recognized: false, customClass: clean };
}
