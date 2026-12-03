import type { BlockData } from 'onyx-ui-components';
import type { PropLoaderBinding } from '../loaders/types';
import type { ImportedGoogleFont } from '../utils/googleFontsLoader';

export type StudioTheme = 'light' | 'dark';
export type StudioMode = 'design' | 'cms' | 'forms' | 'plugins';
export type SiteThemeMode = 'light' | 'dark';
export type ViewportMode = 'desktop' | 'tablet' | 'mobile' | 'custom';
export type ZoomMode = number | 'fit';
export type LeftPanelTab = 'layers' | 'pages' | 'blocks' | 'symbols' | 'seo' | 'theme';
export type InspectorTab = 'content' | 'style' | 'advanced';
export type HeaderInspectorTab = 'content' | 'style' | 'account' | 'advanced';
export type PreviewVariantMode = 'active' | 'A' | 'B' | 'weighted';

export type CmsBlockType =
  | 'CollectionList'
  | 'CollectionItemDetail'
  | 'LayoutContainer'
  | 'ProductDetail'
  | 'FormBuilder';
export type BuilderBlockType = BlockData['type'] | CmsBlockType | (string & {});

export type PageBackgroundType = 'default' | 'solid' | 'gradient';

export interface SiteThemeTokens {
  mode: SiteThemeMode;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  headingFont?: string;
  bodyFont?: string;
  buttonFont?: string;
  importedGoogleFonts?: ImportedGoogleFont[];
  buttonRadius: string;
  cardRadius: string;
  imageRadius: string;
  inputRadius: string;
  backgroundType?: PageBackgroundType;
  backgroundColor?: string;
  backgroundGradientFrom?: string;
  backgroundGradientTo?: string;
  backgroundGradientAngle?: number;
}

export const DEFAULT_SITE_THEME: SiteThemeTokens = {
  mode: 'dark',
  primaryColor: '#16A34A',
  secondaryColor: '#065F46',
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  headingFont: '',
  bodyFont: '',
  buttonFont: '',
  importedGoogleFonts: [],
  buttonRadius: '10px',
  cardRadius: '16px',
  imageRadius: '12px',
  inputRadius: '10px',
  backgroundType: 'default',
  backgroundColor: '',
  backgroundGradientFrom: '#2A0A10',
  backgroundGradientTo: '#09090B',
  backgroundGradientAngle: 135,
};

export type LegacySiteThemeInput = Partial<SiteThemeTokens> & {
  borderRadius?: string;
};

/**
 * Normalizes site theme tokens and migrates legacy single `borderRadius`
 * values from previously persisted projects into granular radius tokens.
 */
export function normalizeSiteTheme(raw?: LegacySiteThemeInput | null): SiteThemeTokens {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SITE_THEME };
  }
  const legacyRadius =
    typeof raw.borderRadius === 'string' && raw.borderRadius.trim() !== ''
      ? raw.borderRadius.trim()
      : undefined;

  const explicitBgType =
    raw.backgroundType === 'default' ||
    raw.backgroundType === 'solid' ||
    raw.backgroundType === 'gradient'
      ? raw.backgroundType
      : typeof raw.backgroundColor === 'string' && raw.backgroundColor.trim() !== ''
      ? 'solid'
      : DEFAULT_SITE_THEME.backgroundType;

  const sanitizeImportedFonts = (rawFonts: unknown): ImportedGoogleFont[] => {
    if (!Array.isArray(rawFonts)) return [];
    const cleaned: ImportedGoogleFont[] = [];
    for (const item of rawFonts) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.family !== 'string' || !rec.family.trim()) continue;
      const weights = Array.isArray(rec.weights)
        ? rec.weights
            .map((w) => Math.round(Number(w)))
            .filter((w) => !Number.isNaN(w) && w >= 100 && w <= 900)
        : [400, 600, 700];
      const cat =
        rec.category === 'sans-serif' ||
        rec.category === 'serif' ||
        rec.category === 'display' ||
        rec.category === 'monospace'
          ? rec.category
          : undefined;
      cleaned.push({
        family: rec.family.trim(),
        weights: weights.length > 0 ? weights : [400, 600, 700],
        ...(cat ? { category: cat } : {}),
        ...(typeof rec.sourceUrl === 'string' && rec.sourceUrl.trim()
          ? { sourceUrl: rec.sourceUrl.trim() }
          : {}),
      });
    }
    return cleaned;
  };

  const baseFontFamily =
    typeof raw.fontFamily === 'string' && raw.fontFamily.trim()
      ? raw.fontFamily
      : DEFAULT_SITE_THEME.fontFamily;

  return {
    mode: raw.mode === 'light' || raw.mode === 'dark' ? raw.mode : DEFAULT_SITE_THEME.mode,
    primaryColor:
      typeof raw.primaryColor === 'string' && raw.primaryColor.trim()
        ? raw.primaryColor
        : DEFAULT_SITE_THEME.primaryColor,
    secondaryColor:
      typeof raw.secondaryColor === 'string' && raw.secondaryColor.trim()
        ? raw.secondaryColor
        : DEFAULT_SITE_THEME.secondaryColor,
    fontFamily: baseFontFamily,
    headingFont:
      typeof raw.headingFont === 'string' ? raw.headingFont.trim() : '',
    bodyFont: typeof raw.bodyFont === 'string' ? raw.bodyFont.trim() : '',
    buttonFont: typeof raw.buttonFont === 'string' ? raw.buttonFont.trim() : '',
    importedGoogleFonts: sanitizeImportedFonts(raw.importedGoogleFonts),
    buttonRadius:
      typeof raw.buttonRadius === 'string' && raw.buttonRadius.trim()
        ? raw.buttonRadius
        : legacyRadius ?? DEFAULT_SITE_THEME.buttonRadius,
    cardRadius:
      typeof raw.cardRadius === 'string' && raw.cardRadius.trim()
        ? raw.cardRadius
        : legacyRadius ?? DEFAULT_SITE_THEME.cardRadius,
    imageRadius:
      typeof raw.imageRadius === 'string' && raw.imageRadius.trim()
        ? raw.imageRadius
        : legacyRadius ?? DEFAULT_SITE_THEME.imageRadius,
    inputRadius:
      typeof raw.inputRadius === 'string' && raw.inputRadius.trim()
        ? raw.inputRadius
        : legacyRadius ?? DEFAULT_SITE_THEME.inputRadius,
    backgroundType: explicitBgType,
    backgroundColor:
      typeof raw.backgroundColor === 'string'
        ? raw.backgroundColor.trim()
        : DEFAULT_SITE_THEME.backgroundColor,
    backgroundGradientFrom:
      typeof raw.backgroundGradientFrom === 'string' &&
      raw.backgroundGradientFrom.trim()
        ? raw.backgroundGradientFrom.trim()
        : DEFAULT_SITE_THEME.backgroundGradientFrom,
    backgroundGradientTo:
      typeof raw.backgroundGradientTo === 'string' &&
      raw.backgroundGradientTo.trim()
        ? raw.backgroundGradientTo.trim()
        : DEFAULT_SITE_THEME.backgroundGradientTo,
    backgroundGradientAngle:
      typeof raw.backgroundGradientAngle === 'number' &&
      !Number.isNaN(raw.backgroundGradientAngle)
        ? raw.backgroundGradientAngle
        : DEFAULT_SITE_THEME.backgroundGradientAngle,
  };
}

export type SectionBackgroundType = 'inherit' | 'solid' | 'gradient';
export type SectionTextTone = 'auto' | 'light' | 'dark';
export type SectionBackgroundWidth = 'contained' | 'full-bleed' | 'full-line';
export type ResponsiveBreakpoint = 'desktop' | 'tablet' | 'mobile';
export type SectionTextAlign = 'left' | 'center' | 'right';
export type TextTransformValue = 'none' | 'uppercase' | 'capitalize';
export type SectionEntranceAnimation =
  | 'none'
  | 'fade-in'
  | 'slide-up'
  | 'slide-left'
  | 'zoom-in';

export type VisualInteractionState = 'default' | 'hover' | 'active' | 'focus';
export type BorderLineStyle = 'none' | 'solid' | 'dashed' | 'dotted';
export type BoxShadowPreset =
  | 'none'
  | 'subtle'
  | 'medium'
  | 'elevated'
  | 'glow'
  | 'custom';
export type OverflowMode = 'visible' | 'hidden' | 'clip' | 'auto';
export type PositionMode = 'static' | 'relative' | 'sticky' | 'absolute';

export interface BorderStyle {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  linked?: boolean;
  style?: BorderLineStyle;
  color?: string;
  radiusTopLeft?: number;
  radiusTopRight?: number;
  radiusBottomRight?: number;
  radiusBottomLeft?: number;
  radiusLinked?: boolean;
}

export interface BoxShadowConfig {
  preset?: BoxShadowPreset;
  x?: number;
  y?: number;
  blur?: number;
  spread?: number;
  color?: string;
  inset?: boolean;
}

export interface EffectsStyle {
  opacity?: number;
  shadow?: BoxShadowConfig;
  backdropBlur?: number;
  overflow?: OverflowMode;
  cursor?: string;
}

export interface PositionStyle {
  position?: PositionMode;
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  zIndex?: number;
}

export interface TransformStyle {
  scale?: number;
  translateX?: number;
  translateY?: number;
  rotate?: number;
}

export interface InteractiveStateStyle {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  boxShadow?: string;
  opacity?: number;
  scale?: number;
  translateY?: number;
  rotate?: number;
}

export interface InteractiveStatesConfig {
  hover?: InteractiveStateStyle;
  active?: InteractiveStateStyle;
  focus?: InteractiveStateStyle;
  transitionDurationMs?: number;
  transitionEasing?: string;
}

export interface SectionTypographyStyle {
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: number;
  letterSpacing?: number;
  paragraphSpacing?: number;
  textTransform?: TextTransformValue;
}

export interface ResponsiveStyleOverride {
  hidden?: boolean;
  paddingY?: number;
  paddingX?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  textAlign?: SectionTextAlign;
  columns?: number;
}

export interface BlockWrapperStyle {
  backgroundType?: SectionBackgroundType;
  backgroundColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  textTone?: SectionTextTone;
  backgroundWidth?: SectionBackgroundWidth;
  textColor?: string;
  subtextColor?: string;
  iconColor?: string;
  iconBgColor?: string;
  textAlign?: SectionTextAlign;
  paddingY?: number;
  paddingX?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  contentGap?: number;
  cardPadding?: number;
  buttonPaddingX?: number;
  buttonPaddingY?: number;
  headingTypography?: SectionTypographyStyle;
  bodyTypography?: SectionTypographyStyle;
  border?: BorderStyle;
  effects?: EffectsStyle;
  position?: PositionStyle;
  transform?: TransformStyle;
  interactiveStates?: InteractiveStatesConfig;
  customClasses?: string[];
  entranceAnimation?: SectionEntranceAnimation;
  animationDurationMs?: number;
  animationDelayMs?: number;
  maxWidth?: 'full' | '7xl' | '6xl' | '5xl';
  anchorId?: string;
  buttonRadius?: string;
  cardRadius?: string;
  imageRadius?: string;
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
  responsive?: Partial<Record<ResponsiveBreakpoint, ResponsiveStyleOverride>>;
}

export function resolveSectionBackgroundType(
  ws?: BlockWrapperStyle
): SectionBackgroundType {
  if (!ws) return 'inherit';
  if (
    ws.backgroundType === 'inherit' ||
    ws.backgroundType === 'solid' ||
    ws.backgroundType === 'gradient'
  ) {
    return ws.backgroundType;
  }
  if (typeof ws.backgroundColor === 'string' && ws.backgroundColor.trim() !== '') {
    return 'solid';
  }
  return 'inherit';
}

export interface BlockVariant {
  id: string;
  name: string;
  trafficPercent: number;
  props: Record<string, unknown>;
  wrapperStyle?: BlockWrapperStyle;
  loaders?: Record<string, PropLoaderBinding>;
}

export interface BuilderBlock {
  id: string;
  type: BuilderBlockType;
  props: Record<string, unknown>;
  hidden?: boolean;
  customLabel?: string;
  wrapperStyle?: BlockWrapperStyle;
  symbolId?: string;
  loaders?: Record<string, PropLoaderBinding>;
  variants?: BlockVariant[];
  activeVariantId?: string;
}

export interface ReusableSymbol {
  id: string;
  name: string;
  createdAt: string;
  type: BuilderBlockType;
  props: Record<string, unknown>;
  wrapperStyle?: BlockWrapperStyle;
}

export interface PageSnapshot {
  blocks: BuilderBlock[];
  siteTheme: SiteThemeTokens;
  symbols: ReusableSymbol[];
}

export interface FocusedFieldRequest {
  blockId: string;
  fieldKey: string;
  nonce: number;
}

export function generateBuilderId(prefix = 'blk'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Fall back to JSON clone if non-cloneable values exist
    }
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function fromInitialBlocks(blocks: BlockData[]): BuilderBlock[] {
  return blocks.map((block) => ({
    id: block.id || generateBuilderId('blk'),
    type: block.type,
    props: isPlainRecord(block.props) ? deepClone(block.props) : {},
  }));
}

const ONYX_CORE_BLOCK_TYPES = new Set<string>([
  'HeroBanner',
  'ProductShowcase',
  'CategoryGrid',
  'PromoBanner',
  'TestimonialCarousel',
  'NewsletterBlock',
  'FeatureGrid',
  'CountdownTimer',
  'MarqueeBanner',
  'BrandSlider',
]);

export function isOnyxCoreBlockType(
  type: BuilderBlockType
): type is BlockData['type'] {
  return ONYX_CORE_BLOCK_TYPES.has(type);
}

export function toExportableBlocks(blocks: BuilderBlock[]): BlockData[] {
  return blocks
    .filter((block) => !block.hidden && isOnyxCoreBlockType(block.type))
    .map((block) => ({
      id: block.id,
      type: block.type as BlockData['type'],
      props: deepClone(block.props),
    }));
}
