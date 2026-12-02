import type React from 'react';
import {
  resolveSectionBackgroundType,
  type BlockWrapperStyle,
  type BuilderBlock,
  type ResponsiveBreakpoint,
  type ResponsiveStyleOverride,
  type SectionBackgroundWidth,
  type SectionTextAlign,
  type SiteThemeTokens,
  type ViewportMode,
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
  const clean = trimmed.replace(/[;<>{}\n\r]/g, '');
  return clean || undefined;
}

export function resolveViewportBreakpoint(
  viewMode: ViewportMode,
  customViewportWidth = 1024
): ResponsiveBreakpoint {
  if (viewMode === 'mobile') return 'mobile';
  if (viewMode === 'tablet') return 'tablet';
  if (viewMode === 'desktop') return 'desktop';
  if (customViewportWidth < 768) return 'mobile';
  if (customViewportWidth < 1024) return 'tablet';
  return 'desktop';
}

export function isBlockHiddenOnBreakpoint(
  ws: BlockWrapperStyle | undefined,
  bp: ResponsiveBreakpoint
): boolean {
  if (!ws) return false;
  if (bp === 'desktop') {
    return Boolean(ws.hideOnDesktop || ws.responsive?.desktop?.hidden);
  }
  if (bp === 'tablet') {
    return Boolean(ws.hideOnTablet || ws.responsive?.tablet?.hidden);
  }
  return Boolean(ws.hideOnMobile || ws.responsive?.mobile?.hidden);
}

export function hasBreakpointOverride(
  ws: BlockWrapperStyle | undefined,
  bp: ResponsiveBreakpoint
): boolean {
  if (!ws) return false;
  const hiddenFlag =
    bp === 'desktop'
      ? Boolean(ws.hideOnDesktop)
      : bp === 'tablet'
      ? Boolean(ws.hideOnTablet)
      : Boolean(ws.hideOnMobile);
  if (hiddenFlag) return true;
  const entry = ws.responsive?.[bp];
  if (!entry) return false;
  return Boolean(
    entry.hidden ||
      typeof entry.paddingY === 'number' ||
      typeof entry.paddingX === 'number' ||
      entry.textAlign !== undefined ||
      typeof entry.columns === 'number'
  );
}

export function buildResponsiveVisibilityClasses(
  ws?: BlockWrapperStyle
): string {
  if (!ws) return '';
  const hideDesktop = isBlockHiddenOnBreakpoint(ws, 'desktop');
  const hideTablet = isBlockHiddenOnBreakpoint(ws, 'tablet');
  const hideMobile = isBlockHiddenOnBreakpoint(ws, 'mobile');

  const classes: string[] = [];
  if (hideMobile) classes.push('max-md:hidden');
  if (hideTablet) classes.push('md:max-lg:hidden');
  if (hideDesktop) classes.push('lg:hidden');
  return classes.join(' ');
}

function buildColumnsCssRule(safeBlockId: string, columns: number): string {
  const clamped = Math.max(1, Math.min(6, Math.round(columns)));
  return `[data-block-id="${safeBlockId}"] .grid, [data-block-id="${safeBlockId}"] [data-layout-grid="true"] { grid-template-columns: repeat(${clamped}, minmax(0, 1fr)) !important; }`;
}

function buildTextAlignCssRule(
  safeBlockId: string,
  textAlign: SectionTextAlign
): string {
  return `[data-block-id="${safeBlockId}"] { text-align: ${textAlign}; }`;
}

function buildOverrideDeclarationBlock(
  safeBlockId: string,
  override: ResponsiveStyleOverride
): string[] {
  const outerDecl: string[] = [];
  if (typeof override.paddingY === 'number') {
    outerDecl.push(
      `padding-top: ${override.paddingY}px !important; padding-bottom: ${override.paddingY}px !important;`
    );
  }
  if (typeof override.paddingX === 'number') {
    outerDecl.push(
      `padding-left: ${override.paddingX}px !important; padding-right: ${override.paddingX}px !important;`
    );
  }
  if (override.textAlign) {
    outerDecl.push(`text-align: ${override.textAlign} !important;`);
  }

  const rules: string[] = [];
  if (outerDecl.length > 0) {
    rules.push(`[data-block-id="${safeBlockId}"] { ${outerDecl.join(' ')} }`);
  }
  if (typeof override.columns === 'number') {
    rules.push(buildColumnsCssRule(safeBlockId, override.columns));
  }
  return rules;
}

export function buildResponsiveMediaQueryCss(block: BuilderBlock): string {
  const safeBlockId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeBlockId || !block.wrapperStyle) return '';
  const ws = block.wrapperStyle;
  const parts: string[] = [];

  if (ws.responsive?.desktop) {
    parts.push(...buildOverrideDeclarationBlock(safeBlockId, ws.responsive.desktop));
  } else if (ws.textAlign) {
    parts.push(buildTextAlignCssRule(safeBlockId, ws.textAlign));
  }

  if (ws.responsive?.tablet) {
    const tabletRules = buildOverrideDeclarationBlock(
      safeBlockId,
      ws.responsive.tablet
    );
    if (tabletRules.length > 0) {
      parts.push(`@media (max-width: 1023px) {\n  ${tabletRules.join('\n  ')}\n}`);
    }
  }

  if (ws.responsive?.mobile) {
    const mobileRules = buildOverrideDeclarationBlock(
      safeBlockId,
      ws.responsive.mobile
    );
    if (mobileRules.length > 0) {
      parts.push(`@media (max-width: 767px) {\n  ${mobileRules.join('\n  ')}\n}`);
    }
  }

  return parts.join('\n');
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
  isHiddenOnBreakpoint: boolean;
  responsiveVisibilityClass: string;
  activeBreakpointColumnsCss: string;
  responsiveMediaCss: string;
  outerStyle: Record<string, string | number | undefined>;
  innerContainerClass: string;
  itemImageRadiusCss: string;
}

export function buildSectionStyleDescriptor(
  block: BuilderBlock,
  activeBreakpoint?: ResponsiveBreakpoint
): SectionStyleDescriptor {
  const ws = block.wrapperStyle;
  const safeBlockId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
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

  const desktopOverride = ws?.responsive?.desktop;
  const activeOverride = activeBreakpoint
    ? ws?.responsive?.[activeBreakpoint]
    : undefined;

  const effectivePaddingY =
    typeof activeOverride?.paddingY === 'number'
      ? activeOverride.paddingY
      : typeof desktopOverride?.paddingY === 'number'
      ? desktopOverride.paddingY
      : ws?.paddingY;

  const effectivePaddingX =
    typeof activeOverride?.paddingX === 'number'
      ? activeOverride.paddingX
      : typeof desktopOverride?.paddingX === 'number'
      ? desktopOverride.paddingX
      : ws?.paddingX;

  const effectiveTextAlign =
    activeOverride?.textAlign ?? desktopOverride?.textAlign ?? ws?.textAlign;

  if (effectiveTextAlign) {
    outerStyle.textAlign = effectiveTextAlign;
  }

  if (typeof effectivePaddingY === 'number') {
    if (effectivePaddingY > 0) {
      outerStyle.paddingTop = `${effectivePaddingY}px`;
      outerStyle.paddingBottom = `${effectivePaddingY}px`;
    }
  } else if (hasCustomBg && !isBannerBlock && backgroundWidth !== 'full-line') {
    outerStyle.paddingTop = '28px';
    outerStyle.paddingBottom = '28px';
  }

  if (typeof effectivePaddingX === 'number') {
    if (effectivePaddingX > 0) {
      outerStyle.paddingLeft = `${effectivePaddingX}px`;
      outerStyle.paddingRight = `${effectivePaddingX}px`;
    }
  } else if (
    hasCustomBg &&
    backgroundWidth === 'contained' &&
    !isBannerBlock
  ) {
    outerStyle.paddingLeft = '24px';
    outerStyle.paddingRight = '24px';
  }

  const effectiveColumns =
    typeof activeOverride?.columns === 'number'
      ? activeOverride.columns
      : typeof desktopOverride?.columns === 'number'
      ? desktopOverride.columns
      : undefined;

  const activeBreakpointColumnsCss =
    safeBlockId && typeof effectiveColumns === 'number'
      ? buildColumnsCssRule(safeBlockId, effectiveColumns)
      : '';

  const isHiddenOnBreakpoint = activeBreakpoint
    ? isBlockHiddenOnBreakpoint(ws, activeBreakpoint)
    : false;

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
    isHiddenOnBreakpoint,
    responsiveVisibilityClass: buildResponsiveVisibilityClasses(ws),
    activeBreakpointColumnsCss,
    responsiveMediaCss: buildResponsiveMediaQueryCss(block),
    outerStyle,
    innerContainerClass,
    itemImageRadiusCss: buildItemImageRadiusCss(block),
  };
}
