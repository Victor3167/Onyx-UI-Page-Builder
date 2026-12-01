import type React from 'react';
import {
  resolveSectionBackgroundType,
  type BlockWrapperStyle,
  type BuilderBlock,
  type SectionBackgroundWidth,
  type SiteThemeTokens,
} from '../store/types';

export function getContrastTextColor(hex: string): string {
  const lum = parseHexLuminance(hex);
  if (lum === null) return '#ffffff';
  return lum > 0.62 ? '#09090b' : '#ffffff';
}

export function parseHexLuminance(hex?: string): number | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return null;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function computeAutoTextTone(
  ws?: BlockWrapperStyle
): 'light' | 'dark' | undefined {
  const bgType = resolveSectionBackgroundType(ws);
  if (bgType === 'inherit') return undefined;

  if (ws?.textTone === 'light' || ws?.textTone === 'dark') {
    return ws.textTone;
  }

  if (bgType === 'solid') {
    const lum = parseHexLuminance(ws?.backgroundColor);
    if (lum === null) return undefined;
    return lum > 0.56 ? 'light' : 'dark';
  }

  // Gradient average luminance
  const fromLum = parseHexLuminance(ws?.gradientFrom || '#065F46');
  const toLum = parseHexLuminance(ws?.gradientTo || '#16A34A');
  if (fromLum === null && toLum === null) return undefined;
  const avg = ((fromLum ?? 0.3) + (toLum ?? 0.3)) / 2;
  return avg > 0.56 ? 'light' : 'dark';
}

export function sanitizeCssValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  // Strip unsafe characters to keep inline styles/rules safe
  const clean = trimmed.replace(/[;<>{}\n\r]/g, '');
  return clean || undefined;
}

export function buildSiteThemeCssVars(
  siteTheme: SiteThemeTokens
): React.CSSProperties {
  const defaultBg = siteTheme.mode === 'light' ? '#FFFFFF' : '#09090b';
  const bgType = siteTheme.backgroundType ?? 'default';

  let siteBg = defaultBg;
  let siteBgFade = defaultBg;
  let siteBgImage = 'none';

  if (bgType === 'solid') {
    const customSolid = sanitizeCssValue(siteTheme.backgroundColor);
    if (customSolid) {
      siteBg = customSolid;
      siteBgFade = customSolid;
    }
  } else if (bgType === 'gradient') {
    const from = sanitizeCssValue(siteTheme.backgroundGradientFrom) || '#2A0A10';
    const to = sanitizeCssValue(siteTheme.backgroundGradientTo) || '#09090B';
    const angle =
      typeof siteTheme.backgroundGradientAngle === 'number'
        ? siteTheme.backgroundGradientAngle
        : 135;
    siteBg = from;
    siteBgFade = 'transparent';
    siteBgImage = `linear-gradient(${angle}deg, ${from}, ${to})`;
  }

  return {
    '--site-primary': siteTheme.primaryColor,
    '--site-secondary': siteTheme.secondaryColor,
    '--site-primary-contrast': getContrastTextColor(siteTheme.primaryColor),
    '--site-font-family': siteTheme.fontFamily,
    '--site-radius-button': siteTheme.buttonRadius,
    '--site-radius-card': siteTheme.cardRadius,
    '--site-radius-image': siteTheme.imageRadius,
    '--site-radius-input': siteTheme.inputRadius,
    '--site-bg': siteBg,
    '--site-bg-fade': siteBgFade,
    '--site-bg-image': siteBgImage,
  } as React.CSSProperties;
}

export function getMaxWidthClass(maxWidth?: string): string {
  switch (maxWidth) {
    case '5xl':
      return 'max-w-5xl mx-auto w-full';
    case '6xl':
      return 'max-w-6xl mx-auto w-full';
    case '7xl':
      return 'max-w-7xl mx-auto w-full';
    default:
      return 'w-full';
  }
}

export function buildItemImageRadiusCss(block: BuilderBlock): string {
  const safeBlockId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeBlockId) return '';

  const rules: string[] = [];
  const props = block.props;

  const collectRules = (
    arr: unknown,
    selectorBuilder: (indexOneBased: number, radius: string) => string
  ) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((item, idx) => {
      if (typeof item !== 'object' || item === null) return;
      const rec = item as Record<string, unknown>;
      const radius = sanitizeCssValue(rec.imageRadius);
      if (radius) {
        rules.push(selectorBuilder(idx + 1, radius));
      }
    });
  };

  if (block.type === 'ProductShowcase') {
    collectRules(props.products, (n, radius) => {
      return `[data-block-id="${safeBlockId}"] .grid > :nth-child(${n}) img, [data-block-id="${safeBlockId}"] .grid > :nth-child(${n}) [class*="aspect-"] { border-radius: ${radius} !important; overflow: hidden; }`;
    });
  } else if (block.type === 'CategoryGrid') {
    collectRules(props.categories, (n, radius) => {
      return `[data-block-id="${safeBlockId}"] .grid > :nth-child(${n}), [data-block-id="${safeBlockId}"] .grid > :nth-child(${n}) img { border-radius: ${radius} !important; overflow: hidden; }`;
    });
  } else if (block.type === 'TestimonialCarousel') {
    collectRules(props.testimonials, (n, radius) => {
      return `[data-block-id="${safeBlockId}"] .grid > :nth-child(${n}) img, [data-block-id="${safeBlockId}"] [data-testimonial-index="${n - 1}"] img { border-radius: ${radius} !important; }`;
    });
  }

  return rules.join('\n');
}

export interface SectionStyleDescriptor {
  hasCustomBg: boolean;
  backgroundType: 'inherit' | 'solid' | 'gradient';
  backgroundWidth: SectionBackgroundWidth;
  isEdgeToEdge: boolean;
  resolvedTone?: 'light' | 'dark';
  hasCustomTextColor: boolean;
  hasCustomSubtextColor: boolean;
  hasCustomIconColor: boolean;
  hasCustomIconBgColor: boolean;
  outerStyle: Record<string, string | number | undefined>;
  innerContainerClass: string;
  itemImageRadiusCss: string;
}

export function buildSectionStyleDescriptor(
  block: BuilderBlock
): SectionStyleDescriptor {
  const ws = block.wrapperStyle;
  const backgroundType = resolveSectionBackgroundType(ws);
  const backgroundWidth: SectionBackgroundWidth =
    ws?.backgroundWidth === 'full-line'
      ? 'full-line'
      : ws?.backgroundWidth === 'full-bleed'
      ? 'full-bleed'
      : 'contained';
  const isEdgeToEdge =
    backgroundWidth === 'full-bleed' || backgroundWidth === 'full-line';
  const hasCustomBg = backgroundType !== 'inherit';
  const resolvedTone = computeAutoTextTone(ws);

  const outerStyle: Record<string, string | number | undefined> = {};

  if (backgroundType === 'solid') {
    const bgColor = sanitizeCssValue(ws?.backgroundColor) || '#111827';
    outerStyle.backgroundColor = bgColor;
    outerStyle['--section-bg-color'] = bgColor;
    outerStyle['--section-bg-value'] = bgColor;
    outerStyle['--section-bg-fade'] = bgColor;
  } else if (backgroundType === 'gradient') {
    const from = sanitizeCssValue(ws?.gradientFrom) || '#065F46';
    const to = sanitizeCssValue(ws?.gradientTo) || '#16A34A';
    const angle = typeof ws?.gradientAngle === 'number' ? ws.gradientAngle : 135;
    const gradientVal = `linear-gradient(${angle}deg, ${from}, ${to})`;
    outerStyle.backgroundImage = gradientVal;
    outerStyle['--section-bg-color'] = from;
    outerStyle['--section-bg-value'] = gradientVal;
    outerStyle['--section-bg-fade'] = 'transparent';
  }

  const textColor = sanitizeCssValue(ws?.textColor);
  const subtextColor = sanitizeCssValue(ws?.subtextColor);
  const iconColor = sanitizeCssValue(ws?.iconColor);
  const iconBgColor = sanitizeCssValue(ws?.iconBgColor);

  if (textColor) {
    outerStyle.color = textColor;
    outerStyle['--section-text-color'] = textColor;
  }
  if (subtextColor) {
    outerStyle['--section-subtext-color'] = subtextColor;
  }
  if (iconColor) {
    outerStyle['--section-icon-color'] = iconColor;
  }
  if (iconBgColor) {
    outerStyle['--section-icon-bg-color'] = iconBgColor;
  }

  const blockBtnRadius = sanitizeCssValue(ws?.buttonRadius);
  const blockCardRadius = sanitizeCssValue(ws?.cardRadius);
  const blockImageRadius =
    sanitizeCssValue(block.props.imageRadius) ??
    sanitizeCssValue(ws?.imageRadius);

  if (blockBtnRadius) outerStyle['--block-radius-button'] = blockBtnRadius;
  if (blockCardRadius) outerStyle['--block-radius-card'] = blockCardRadius;
  if (blockImageRadius) outerStyle['--block-radius-image'] = blockImageRadius;

  const isBannerBlock =
    block.type === 'HeroBanner' || block.type === 'PromoBanner';

  if (typeof ws?.paddingY === 'number') {
    if (ws.paddingY > 0) {
      outerStyle.paddingTop = `${ws.paddingY}px`;
      outerStyle.paddingBottom = `${ws.paddingY}px`;
    }
  } else if (hasCustomBg && !isBannerBlock && backgroundWidth !== 'full-line') {
    outerStyle.paddingTop = '28px';
    outerStyle.paddingBottom = '28px';
  }

  if (typeof ws?.paddingX === 'number') {
    if (ws.paddingX > 0) {
      outerStyle.paddingLeft = `${ws.paddingX}px`;
      outerStyle.paddingRight = `${ws.paddingX}px`;
    }
  } else if (
    hasCustomBg &&
    backgroundWidth === 'contained' &&
    !isBannerBlock
  ) {
    outerStyle.paddingLeft = '24px';
    outerStyle.paddingRight = '24px';
  }

  const innerMax = getMaxWidthClass(ws?.maxWidth);
  const innerContainerClass =
    backgroundWidth === 'full-line'
      ? 'w-full'
      : backgroundWidth === 'full-bleed'
      ? `w-full max-w-[1400px] mx-auto px-6 sm:px-8 ${
          ws?.maxWidth && ws.maxWidth !== 'full' ? innerMax : ''
        }`.trim()
      : innerMax;

  return {
    hasCustomBg,
    backgroundType,
    backgroundWidth,
    isEdgeToEdge,
    resolvedTone,
    hasCustomTextColor: Boolean(textColor),
    hasCustomSubtextColor: Boolean(subtextColor),
    hasCustomIconColor: Boolean(iconColor),
    hasCustomIconBgColor: Boolean(iconBgColor),
    outerStyle,
    innerContainerClass,
    itemImageRadiusCss: buildItemImageRadiusCss(block),
  };
}
