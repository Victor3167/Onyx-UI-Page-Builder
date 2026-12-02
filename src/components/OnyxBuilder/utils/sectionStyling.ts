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
      typeof entry.paddingTop === 'number' ||
      typeof entry.paddingRight === 'number' ||
      typeof entry.paddingBottom === 'number' ||
      typeof entry.paddingLeft === 'number' ||
      typeof entry.marginTop === 'number' ||
      typeof entry.marginRight === 'number' ||
      typeof entry.marginBottom === 'number' ||
      typeof entry.marginLeft === 'number' ||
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
  const pTop =
    typeof override.paddingTop === 'number' ? override.paddingTop : override.paddingY;
  const pBottom =
    typeof override.paddingBottom === 'number'
      ? override.paddingBottom
      : override.paddingY;
  const pLeft =
    typeof override.paddingLeft === 'number'
      ? override.paddingLeft
      : override.paddingX;
  const pRight =
    typeof override.paddingRight === 'number'
      ? override.paddingRight
      : override.paddingX;

  if (typeof pTop === 'number') outerDecl.push(`padding-top: ${pTop}px !important;`);
  if (typeof pRight === 'number') outerDecl.push(`padding-right: ${pRight}px !important;`);
  if (typeof pBottom === 'number') outerDecl.push(`padding-bottom: ${pBottom}px !important;`);
  if (typeof pLeft === 'number') outerDecl.push(`padding-left: ${pLeft}px !important;`);

  if (typeof override.marginTop === 'number') {
    outerDecl.push(`margin-top: ${override.marginTop}px !important;`);
  }
  if (typeof override.marginRight === 'number') {
    outerDecl.push(`margin-right: ${override.marginRight}px !important;`);
  }
  if (typeof override.marginBottom === 'number') {
    outerDecl.push(`margin-bottom: ${override.marginBottom}px !important;`);
  }
  if (typeof override.marginLeft === 'number') {
    outerDecl.push(`margin-left: ${override.marginLeft}px !important;`);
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

  const baseFont =
    sanitizeCssValue(siteTheme.bodyFont) ||
    sanitizeCssValue(siteTheme.fontFamily) ||
    'Inter, system-ui, -apple-system, sans-serif';
  const headingFont =
    sanitizeCssValue(siteTheme.headingFont) ||
    sanitizeCssValue(siteTheme.fontFamily) ||
    baseFont;
  const buttonFont =
    sanitizeCssValue(siteTheme.buttonFont) ||
    sanitizeCssValue(siteTheme.fontFamily) ||
    baseFont;

  return {
    '--site-primary': siteTheme.primaryColor,
    '--site-secondary': siteTheme.secondaryColor,
    '--site-primary-contrast': getContrastTextColor(siteTheme.primaryColor),
    '--site-font-family': baseFont,
    '--site-heading-font': headingFont,
    '--site-body-font': baseFont,
    '--site-button-font': buttonFont,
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
  sectionDataAttrs: Record<string, string | undefined>;
  outerStyle: Record<string, string | number | undefined>;
  innerContainerClass: string;
  itemImageRadiusCss: string;
}

function resolveDirectionalPx(
  activeSpecific: number | undefined,
  activeAxis: number | undefined,
  desktopSpecific: number | undefined,
  desktopAxis: number | undefined,
  baseSpecific: number | undefined,
  baseAxis: number | undefined
): number | undefined {
  if (typeof activeSpecific === 'number' && !Number.isNaN(activeSpecific)) {
    return activeSpecific;
  }
  if (typeof activeAxis === 'number' && !Number.isNaN(activeAxis)) {
    return activeAxis;
  }
  if (typeof desktopSpecific === 'number' && !Number.isNaN(desktopSpecific)) {
    return desktopSpecific;
  }
  if (typeof desktopAxis === 'number' && !Number.isNaN(desktopAxis)) {
    return desktopAxis;
  }
  if (typeof baseSpecific === 'number' && !Number.isNaN(baseSpecific)) {
    return baseSpecific;
  }
  if (typeof baseAxis === 'number' && !Number.isNaN(baseAxis)) {
    return baseAxis;
  }
  return undefined;
}

function normalizeFontSizeCss(raw?: string): string | undefined {
  const clean = sanitizeCssValue(raw);
  if (!clean) return undefined;
  if (/^\d+(\.\d+)?$/.test(clean)) return `${clean}px`;
  if (/^\d+(\.\d+)?(px|rem|em|vw|%)$/.test(clean)) return clean;
  return undefined;
}

export function buildSectionStyleDescriptor(
  block: BuilderBlock,
  activeBreakpoint?: ResponsiveBreakpoint
): SectionStyleDescriptor {
  const ws = block.wrapperStyle;
  const safeBlockId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const backgroundType = resolveSectionBackgroundType(ws);
  const backgroundWidth: SectionBackgroundWidth =
    ws?.backgroundWidth === 'contained'
      ? 'contained'
      : ws?.backgroundWidth === 'full-bleed'
      ? 'full-bleed'
      : 'full-line';
  const isEdgeToEdge =
    backgroundWidth === 'full-bleed' || backgroundWidth === 'full-line';
  const hasCustomBg = backgroundType !== 'inherit';
  const resolvedTone = computeAutoTextTone(ws);

  const outerStyle: Record<string, string | number | undefined> = {};
  const sectionDataAttrs: Record<string, string | undefined> = {};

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

  const desktopOverride = ws?.responsive?.desktop;
  const activeOverride = activeBreakpoint
    ? ws?.responsive?.[activeBreakpoint]
    : undefined;

  const pTop = resolveDirectionalPx(
    activeOverride?.paddingTop,
    activeOverride?.paddingY,
    desktopOverride?.paddingTop,
    desktopOverride?.paddingY,
    ws?.paddingTop,
    ws?.paddingY
  );
  const pRight = resolveDirectionalPx(
    activeOverride?.paddingRight,
    activeOverride?.paddingX,
    desktopOverride?.paddingRight,
    desktopOverride?.paddingX,
    ws?.paddingRight,
    ws?.paddingX
  );
  const pBottom = resolveDirectionalPx(
    activeOverride?.paddingBottom,
    activeOverride?.paddingY,
    desktopOverride?.paddingBottom,
    desktopOverride?.paddingY,
    ws?.paddingBottom,
    ws?.paddingY
  );
  const pLeft = resolveDirectionalPx(
    activeOverride?.paddingLeft,
    activeOverride?.paddingX,
    desktopOverride?.paddingLeft,
    desktopOverride?.paddingX,
    ws?.paddingLeft,
    ws?.paddingX
  );

  const mTop = resolveDirectionalPx(
    activeOverride?.marginTop,
    undefined,
    desktopOverride?.marginTop,
    undefined,
    ws?.marginTop,
    undefined
  );
  const mRight = resolveDirectionalPx(
    activeOverride?.marginRight,
    undefined,
    desktopOverride?.marginRight,
    undefined,
    ws?.marginRight,
    undefined
  );
  const mBottom = resolveDirectionalPx(
    activeOverride?.marginBottom,
    undefined,
    desktopOverride?.marginBottom,
    undefined,
    ws?.marginBottom,
    undefined
  );
  const mLeft = resolveDirectionalPx(
    activeOverride?.marginLeft,
    undefined,
    desktopOverride?.marginLeft,
    undefined,
    ws?.marginLeft,
    undefined
  );

  const effectiveTextAlign =
    activeOverride?.textAlign ?? desktopOverride?.textAlign ?? ws?.textAlign;

  if (effectiveTextAlign) {
    outerStyle.textAlign = effectiveTextAlign;
  }

  if (typeof pTop === 'number') outerStyle.paddingTop = `${pTop}px`;
  if (typeof pRight === 'number') outerStyle.paddingRight = `${pRight}px`;
  if (typeof pBottom === 'number') outerStyle.paddingBottom = `${pBottom}px`;
  if (typeof pLeft === 'number') outerStyle.paddingLeft = `${pLeft}px`;

  if (typeof mTop === 'number') outerStyle.marginTop = `${mTop}px`;
  if (typeof mRight === 'number') outerStyle.marginRight = `${mRight}px`;
  if (typeof mBottom === 'number') outerStyle.marginBottom = `${mBottom}px`;
  if (typeof mLeft === 'number') outerStyle.marginLeft = `${mLeft}px`;

  // Internal spacing tokens
  if (typeof ws?.contentGap === 'number' && !Number.isNaN(ws.contentGap)) {
    outerStyle['--block-content-gap'] = `${ws.contentGap}px`;
    sectionDataAttrs['data-b-gap'] = '1';
  }
  if (typeof ws?.cardPadding === 'number' && !Number.isNaN(ws.cardPadding)) {
    outerStyle['--block-card-padding'] = `${ws.cardPadding}px`;
    sectionDataAttrs['data-b-cardpad'] = '1';
  }
  if (typeof ws?.buttonPaddingX === 'number' && !Number.isNaN(ws.buttonPaddingX)) {
    outerStyle['--block-btn-px'] = `${ws.buttonPaddingX}px`;
    sectionDataAttrs['data-b-btnpx'] = '1';
  }
  if (typeof ws?.buttonPaddingY === 'number' && !Number.isNaN(ws.buttonPaddingY)) {
    outerStyle['--block-btn-py'] = `${ws.buttonPaddingY}px`;
    sectionDataAttrs['data-b-btnpy'] = '1';
  }

  // Heading Typography tokens
  const hTypo = ws?.headingTypography;
  if (hTypo) {
    const hFont = sanitizeCssValue(hTypo.fontFamily);
    if (hFont) {
      outerStyle['--block-heading-font'] = hFont;
      sectionDataAttrs['data-bh-font'] = '1';
    }
    const hSize = normalizeFontSizeCss(hTypo.fontSize);
    if (hSize) {
      outerStyle['--block-heading-size'] = hSize;
      sectionDataAttrs['data-bh-size'] = '1';
    }
    const hWeight = sanitizeCssValue(hTypo.fontWeight);
    if (hWeight) {
      outerStyle['--block-heading-weight'] = hWeight;
      sectionDataAttrs['data-bh-weight'] = '1';
    }
    if (typeof hTypo.lineHeight === 'number' && !Number.isNaN(hTypo.lineHeight)) {
      outerStyle['--block-heading-lh'] = String(hTypo.lineHeight);
      sectionDataAttrs['data-bh-lh'] = '1';
    }
    if (typeof hTypo.letterSpacing === 'number' && !Number.isNaN(hTypo.letterSpacing)) {
      outerStyle['--block-heading-ls'] = `${hTypo.letterSpacing}em`;
      sectionDataAttrs['data-bh-ls'] = '1';
    }
    if (hTypo.textTransform && hTypo.textTransform !== 'none') {
      outerStyle['--block-heading-transform'] = hTypo.textTransform;
      sectionDataAttrs['data-bh-transform'] = '1';
    }
  }

  // Body Typography tokens
  const bTypo = ws?.bodyTypography;
  if (bTypo) {
    const bFont = sanitizeCssValue(bTypo.fontFamily);
    if (bFont) {
      outerStyle['--block-body-font'] = bFont;
      sectionDataAttrs['data-bb-font'] = '1';
    }
    const bSize = normalizeFontSizeCss(bTypo.fontSize);
    if (bSize) {
      outerStyle['--block-body-size'] = bSize;
      sectionDataAttrs['data-bb-size'] = '1';
    }
    const bWeight = sanitizeCssValue(bTypo.fontWeight);
    if (bWeight) {
      outerStyle['--block-body-weight'] = bWeight;
      sectionDataAttrs['data-bb-weight'] = '1';
    }
    if (typeof bTypo.lineHeight === 'number' && !Number.isNaN(bTypo.lineHeight)) {
      outerStyle['--block-body-lh'] = String(bTypo.lineHeight);
      sectionDataAttrs['data-bb-lh'] = '1';
    }
    if (typeof bTypo.letterSpacing === 'number' && !Number.isNaN(bTypo.letterSpacing)) {
      outerStyle['--block-body-ls'] = `${bTypo.letterSpacing}em`;
      sectionDataAttrs['data-bb-ls'] = '1';
    }
    if (bTypo.textTransform && bTypo.textTransform !== 'none') {
      outerStyle['--block-body-transform'] = bTypo.textTransform;
      sectionDataAttrs['data-bb-transform'] = '1';
    }
    if (typeof bTypo.paragraphSpacing === 'number' && !Number.isNaN(bTypo.paragraphSpacing)) {
      outerStyle['--block-paragraph-gap'] = `${bTypo.paragraphSpacing}px`;
      sectionDataAttrs['data-bb-pgap'] = '1';
    }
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
      ? ws?.maxWidth && ws.maxWidth !== 'full'
        ? innerMax
        : 'w-full'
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
    sectionDataAttrs,
    outerStyle,
    innerContainerClass,
    itemImageRadiusCss: buildItemImageRadiusCss(block),
  };
}
