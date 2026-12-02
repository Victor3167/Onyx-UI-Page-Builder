import type {
  BuilderBlock,
  ReusableSymbol,
  SiteThemeTokens,
} from '../store/types';

export type PublishStatus = 'draft' | 'published';
export type PageKind = 'static' | 'collection-template';
export type GlobalSlotKey = 'header' | 'footer';
export type PreviewSource = 'draft' | 'published';

export interface PageSeoMetadata {
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  canonicalUrl: string;
  noIndex: boolean;
}

export interface PageLayoutConfig {
  showGlobalHeader: boolean;
  showGlobalFooter: boolean;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  isHome: boolean;
  status: PublishStatus;
  kind: PageKind;
  boundCollectionId?: string;
  draftContent: BuilderBlock[];
  publishedContent: BuilderBlock[] | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  layout: PageLayoutConfig;
  seo: PageSeoMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface GlobalLayoutSlot {
  slot: GlobalSlotKey;
  enabled: boolean;
  props: Record<string, unknown>;
  updatedAt: string;
}

export type CollectionFieldType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'number'
  | 'image'
  | 'boolean'
  | 'select'
  | 'date';

export interface CollectionFieldDefinition {
  id: string;
  key: string;
  label: string;
  type: CollectionFieldType;
  required?: boolean;
  options?: string[];
}

export interface CmsCollection {
  id: string;
  name: string;
  slug: string;
  description?: string;
  fields: CollectionFieldDefinition[];
  createdAt: string;
  updatedAt: string;
}

export interface CmsCollectionItem {
  id: string;
  collectionId: string;
  title: string;
  slug: string;
  status: PublishStatus;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  alt: string;
  mimeType: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface PageRelease {
  id: string;
  pageId: string;
  versionNumber: number;
  note: string;
  publishedAt: string;
  snapshot: BuilderBlock[];
  seoSnapshot: PageSeoMetadata;
}

export interface CmsLead {
  id: string;
  formName: string;
  sourcePageSlug: string;
  sourcePageTitle: string;
  createdAt: string;
  fields: Record<string, string>;
  webhookStatus?: 'sent' | 'failed' | 'skipped';
}

export type ApiAuthType =
  | 'none'
  | 'bearer'
  | 'api-key-header'
  | 'api-key-query'
  | 'basic';

export interface ApiHeaderEntry {
  key: string;
  value: string;
}

export interface ApiConnection {
  id: string;
  name: string;
  baseUrl: string;
  description?: string;
  authType: ApiAuthType;
  authHeaderName?: string;
  authQueryParamName?: string;
  authValue?: string;
  defaultHeaders: ApiHeaderEntry[];
  corsProxyUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type CustomPluginFieldType =
  | 'text'
  | 'textarea'
  | 'color'
  | 'image'
  | 'url';

export interface CustomPluginFieldDef {
  key: string;
  label: string;
  type: CustomPluginFieldType;
  defaultValue?: string;
}

export interface CustomPluginDefinition {
  id: string;
  name: string;
  version: string;
  description: string;
  blockType?: string;
  blockLabel?: string;
  blockDescription?: string;
  fields: CustomPluginFieldDef[];
  htmlTemplate: string;
  cssTemplate: string;
  headCode?: string;
  bodyEndCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CmsProjectData {
  pages: CmsPage[];
  globalHeader: GlobalLayoutSlot;
  globalFooter: GlobalLayoutSlot;
  symbols: ReusableSymbol[];
  collections: CmsCollection[];
  collectionItems: CmsCollectionItem[];
  media: MediaAsset[];
  siteTheme: SiteThemeTokens;
  releases: PageRelease[];
  enabledPluginIds: string[];
  pluginSettings: Record<string, Record<string, unknown>>;
  leads: CmsLead[];
  apiConnections: ApiConnection[];
  customPlugins: CustomPluginDefinition[];
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9[\]-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizePageSlug(raw: string, isHome = false): string {
  if (isHome && (!raw || raw.trim() === '/')) return '/';
  const cleaned = raw
    .trim()
    .split('/')
    .map((segment) => {
      if (segment === '[slug]') return '[slug]';
      return slugify(segment);
    })
    .filter(Boolean)
    .join('/');
  return cleaned ? `/${cleaned}` : '/';
}
