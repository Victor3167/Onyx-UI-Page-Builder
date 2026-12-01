import './index.css';

export { OnyxBuilder, type OnyxBuilderProps } from './components/OnyxBuilder/OnyxBuilder';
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
  toExportableBlocks,
  type BlockVariant,
  type BlockWrapperStyle,
  type BuilderBlock,
  type BuilderBlockType,
  type CmsBlockType,
  type InspectorTab,
  type LeftPanelTab,
  type PreviewVariantMode,
  type ReusableSymbol,
  type SiteThemeMode,
  type SiteThemeTokens,
  type StudioTheme,
  type ViewportMode,
  type ZoomMode,
} from './components/OnyxBuilder/store/types';
export type { CmsRepository } from './components/OnyxBuilder/cms/repository';
export {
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
