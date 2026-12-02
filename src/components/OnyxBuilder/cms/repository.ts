import type { ReusableSymbol, SiteThemeTokens } from '../store/types';
import type {
  CmsCollection,
  CmsCollectionItem,
  CmsLead,
  CmsPage,
  CmsProjectData,
  GlobalLayoutSlot,
  MediaAsset,
} from './types';

/**
 * Pluggable persistence contract for the Onyx CMS.
 * Implement this interface to connect a REST API, GraphQL, or PostgreSQL backend.
 */
export interface CmsRepository {
  loadProject(): Promise<CmsProjectData>;
  saveProject(project: CmsProjectData): Promise<void>;

  savePage(page: CmsPage): Promise<CmsPage>;
  deletePage(pageId: string): Promise<void>;
  publishPage(pageId: string): Promise<CmsPage | null>;
  unpublishPage(pageId: string): Promise<CmsPage | null>;

  saveGlobalSlot(slot: GlobalLayoutSlot): Promise<GlobalLayoutSlot>;

  saveSymbol(symbol: ReusableSymbol): Promise<ReusableSymbol>;
  deleteSymbol(symbolId: string): Promise<void>;

  saveCollection(collection: CmsCollection): Promise<CmsCollection>;
  deleteCollection(collectionId: string): Promise<void>;

  saveCollectionItem(item: CmsCollectionItem): Promise<CmsCollectionItem>;
  deleteCollectionItem(itemId: string): Promise<void>;

  addMedia(asset: MediaAsset): Promise<MediaAsset>;
  updateMedia(
    id: string,
    patch: Partial<Pick<MediaAsset, 'name' | 'alt'>>
  ): Promise<MediaAsset | null>;
  deleteMedia(id: string): Promise<void>;

  saveSiteTheme(theme: SiteThemeTokens): Promise<SiteThemeTokens>;
  resetToSeed(): Promise<CmsProjectData>;

  listLeads(): Promise<CmsLead[]>;
  addLead(lead: CmsLead): Promise<CmsLead>;
  deleteLead(leadId: string): Promise<void>;
}
