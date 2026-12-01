import './index.css';

export { OnyxBuilder, type OnyxBuilderProps } from './components/OnyxBuilder/OnyxBuilder';
export {
  StandaloneSitePreview,
  buildStandalonePreviewUrl,
  parseStandalonePreviewUrl,
  type ParsedPreviewLocation,
  type StandaloneSitePreviewProps,
} from './components/OnyxBuilder/StandaloneSitePreview';
export {
  EditableGlobalHeader,
  type EditableGlobalHeaderProps,
} from './components/OnyxBuilder/header/EditableGlobalHeader';
export {
  CartDrawer,
  calculateShippingOptions,
  formatCepMask,
  resolveCouponDiscount,
  type CartDrawerProps,
  type CepLocationResult,
  type CouponEvaluationResult,
  type ShippingOption,
} from './components/OnyxBuilder/header/CartDrawer';
export {
  DEFAULT_HEADER_CONFIG,
  DEFAULT_HEADER_COUPONS,
  DEFAULT_DEMO_CART_ITEMS,
  normalizeGlobalHeaderProps,
  type EditableHeaderConfig,
  type HeaderCoupon,
  type HeaderCouponType,
  type HeaderDemoCartItem,
  type HeaderNavLink,
  type SearchableCatalogItem,
} from './components/OnyxBuilder/header/headerTypes';
export {
  StorefrontProvider,
  useOptionalStorefront,
  useStorefront,
  type StorefrontAuthModalMode,
  type StorefrontCartItem,
  type StorefrontContextValue,
  type StorefrontOrder,
  type StorefrontProductInput,
  type StorefrontUser,
  type StorefrontWishlistItem,
} from './components/OnyxBuilder/storefront/StorefrontContext';
export {
  BlockPaletteSidebar,
  BLOCK_PALETTE,
  type BlockPaletteSidebarProps,
} from './components/OnyxBuilder/BlockPaletteSidebar';
export {
  BlockSelectorMenu,
  getDefaultPropsForBlock,
  type BlockSelectorMenuProps,
} from './components/OnyxBuilder/BlockSelectorMenu';
export { BuilderCanvas, type BuilderCanvasProps } from './components/OnyxBuilder/BuilderCanvas';
export { BuilderSidebar, type BuilderSidebarProps } from './components/OnyxBuilder/BuilderSidebar';
export {
  EditableBlockWrapper,
  type EditableBlockWrapperProps,
} from './components/OnyxBuilder/EditableBlockWrapper';
export { BuilderTopbar } from './components/OnyxBuilder/BuilderTopbar';
export { BuilderProvider, useBuilder } from './components/OnyxBuilder/store/BuilderContext';
export {
  BLOCK_CATEGORIES,
  BLOCK_REGISTRY_LIST,
  BLOCK_REGISTRY_MAP,
  GLOBAL_FOOTER_SCHEMA,
  GLOBAL_HEADER_SCHEMA,
  getAllBlockSchemas,
  getBlockSchema,
} from './components/OnyxBuilder/registry/blockRegistry';
export {
  toJsonSchema,
  type BlockCategory,
  type BlockSchemaDefinition,
  type SchemaField,
  type SchemaFieldType,
} from './components/OnyxBuilder/registry/schemaTypes';
export {
  DEFAULT_SITE_THEME,
  isOnyxCoreBlockType,
  normalizeSiteTheme,
  resolveSectionBackgroundType,
  toExportableBlocks,
  type BlockVariant,
  type BlockWrapperStyle,
  type BuilderBlock,
  type BuilderBlockType,
  type CmsBlockType,
  type HeaderInspectorTab,
  type InspectorTab,
  type LeftPanelTab,
  type LegacySiteThemeInput,
  type PageBackgroundType,
  type PreviewVariantMode,
  type ReusableSymbol,
  type SectionBackgroundType,
  type SectionBackgroundWidth,
  type SectionTextTone,
  type SiteThemeMode,
  type SiteThemeTokens,
  type StudioTheme,
  type ViewportMode,
  type ZoomMode,
} from './components/OnyxBuilder/store/types';
export type { CmsRepository } from './components/OnyxBuilder/cms/repository';
export {
  CMS_PREVIEW_SYNC_CHANNEL,
  CMS_PREVIEW_SYNC_STORAGE_KEY,
  LocalCmsRepository,
  MemoryCmsRepository,
} from './components/OnyxBuilder/cms/localRepository';
export {
  createSeedCmsProject,
  type SeedProjectOptions,
} from './components/OnyxBuilder/cms/seedData';
export {
  normalizePageSlug,
  slugify,
  type CmsCollection,
  type CmsCollectionItem,
  type CmsPage,
  type CmsProjectData,
  type CollectionFieldDefinition,
  type CollectionFieldType,
  type GlobalLayoutSlot,
  type GlobalSlotKey,
  type MediaAsset,
  type PageKind,
  type PageLayoutConfig,
  type PageRelease,
  type PageSeoMetadata,
  type PreviewSource,
  type PublishStatus,
} from './components/OnyxBuilder/cms/types';
export {
  interpolateTemplateProps,
  interpolateTemplateString,
} from './components/OnyxBuilder/cms/templateInterpolation';
export {
  getPluginBlockRegistration,
  getPluginById,
  getRegisteredPlugins,
  registerPlugin,
  unregisterPlugin,
} from './components/OnyxBuilder/plugins/pluginRegistry';
export {
  ANALYTICS_PIXEL_PLUGIN,
  BUILTIN_PLUGINS,
  SAAS_BLOCKS_PLUGIN,
  WHATSAPP_WIDGET_PLUGIN,
  registerBuiltinPlugins,
} from './components/OnyxBuilder/plugins/builtinPlugins';
export type {
  OnyxBuilderPlugin,
  PluginBlockRegistration,
  PluginScriptContext,
  PluginScriptInjection,
  PluginSettingsState,
  PluginSettingsTab,
} from './components/OnyxBuilder/plugins/types';
export {
  buildRestLoaderCacheKey,
  fetchRestApiLoader,
  getByPath,
  resolveBlockPropsWithLoaders,
  resolveCollectionLoader,
  resolveRestLoaderValue,
} from './components/OnyxBuilder/loaders/loaderEngine';
export type {
  CollectionLoaderConfig,
  FieldMappingRule,
  PropLoaderBinding,
  RestApiLoaderConfig,
  RestLoaderCacheEntry,
} from './components/OnyxBuilder/loaders/types';
export { buildAiSystemPrompt } from './components/OnyxBuilder/ai/schemaPromptBuilder';
export {
  extractJsonFromModelText,
  validateAndBuildAiBlocks,
  type AiValidationFailure,
  type AiValidationResult,
  type AiValidationSuccess,
} from './components/OnyxBuilder/ai/validateAiResponse';
export {
  generatePageWithAi,
  hasConfiguredAiKey,
  type AiGenerateRequest,
  type AiGenerateResponse,
  type AiPageGenerator,
} from './components/OnyxBuilder/ai/aiClient';
export {
  generateCleanTsxCode,
  type ActivePluginScriptExport,
  type ExportGeneratorOptions,
} from './components/OnyxBuilder/export/tsxGenerator';
export { generateHeadlessJson } from './components/OnyxBuilder/export/headlessJson';
