import {
  deepClone,
  normalizeSiteTheme,
  type LegacySiteThemeInput,
  type ReusableSymbol,
  type SiteThemeTokens,
} from '../store/types';
import { normalizeGlobalHeaderProps } from '../header/headerTypes';
import { normalizeGlobalFooterProps } from '../footer/footerTypes';
import type { CmsRepository } from './repository';
import { createSeedCmsProject, type SeedProjectOptions } from './seedData';
import type {
  CmsCollection,
  CmsCollectionItem,
  CmsLead,
  CmsPage,
  CmsProjectData,
  GlobalLayoutSlot,
  MediaAsset,
} from './types';

export const CMS_PREVIEW_SYNC_CHANNEL = 'onyx-cms-preview-sync';
export const CMS_PREVIEW_SYNC_STORAGE_KEY = 'onyx-cms:last-sync';
export const CMS_LEADS_SYNC_STORAGE_KEY = 'onyx-cms:leads-sync';

function broadcastPreviewSync(): void {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new window.BroadcastChannel(CMS_PREVIEW_SYNC_CHANNEL);
      ch.postMessage({ type: 'project-updated', timestamp: Date.now() });
      ch.close();
    }
    window.localStorage.setItem(CMS_PREVIEW_SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore broadcast/storage errors in restricted contexts
  }
}

export function broadcastLeadsSync(): void {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new window.BroadcastChannel(CMS_PREVIEW_SYNC_CHANNEL);
      ch.postMessage({ type: 'leads-updated', timestamp: Date.now() });
      ch.close();
    }
    window.localStorage.setItem(CMS_LEADS_SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore broadcast/storage errors in restricted contexts
  }
}

const IDB_NAME = 'onyx-cms-db';
const IDB_VERSION = 1;
const IDB_STORE = 'projects';
const LS_PREFIX = 'onyx-cms:project:';

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function idbGet(key: string): Promise<CmsProjectData | null> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as CmsProjectData | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB get failed'));
    };
  });
}

async function idbSet(key: string, value: CmsProjectData): Promise<void> {
  const db = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(value, key);
    req.onsuccess = () => {
      db.close();
      resolve();
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB put failed'));
    };
  });
}

function lsGet(key: string): CmsProjectData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as CmsProjectData;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: CmsProjectData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore quota exceeded in fallback
  }
}

abstract class BaseProjectRepository implements CmsRepository {
  protected cache: CmsProjectData | null = null;
  protected readonly seedOptions?: SeedProjectOptions;

  constructor(seedOptions?: SeedProjectOptions) {
    this.seedOptions = seedOptions;
  }

  protected abstract readPersisted(): Promise<CmsProjectData | null>;
  protected abstract writePersisted(data: CmsProjectData): Promise<void>;

  async loadProject(): Promise<CmsProjectData> {
    if (this.cache) return deepClone(this.cache);
    const stored = await this.readPersisted();
    if (stored && Array.isArray(stored.pages) && stored.pages.length > 0) {
      const seededDefaults = createSeedCmsProject(this.seedOptions);
      const normalizedHeaderProps: Record<string, unknown> = {
        ...normalizeGlobalHeaderProps(stored.globalHeader?.props),
      };
      const normalizedFooterProps: Record<string, unknown> = {
        ...normalizeGlobalFooterProps(stored.globalFooter?.props),
      };
      const normalized: CmsProjectData = {
        ...seededDefaults,
        ...stored,
        globalHeader: {
          ...seededDefaults.globalHeader,
          ...stored.globalHeader,
          props: normalizedHeaderProps,
        },
        globalFooter: {
          ...seededDefaults.globalFooter,
          ...stored.globalFooter,
          props: normalizedFooterProps,
        },
        siteTheme: normalizeSiteTheme(
          stored.siteTheme as LegacySiteThemeInput | undefined
        ),
        releases: Array.isArray(stored.releases) ? stored.releases : [],
        leads: Array.isArray(stored.leads) ? stored.leads : [],
        apiConnections: Array.isArray(stored.apiConnections)
          ? stored.apiConnections
          : [],
        customPlugins: Array.isArray(stored.customPlugins)
          ? stored.customPlugins
          : [],
        enabledPluginIds: Array.isArray(stored.enabledPluginIds)
          ? stored.enabledPluginIds
          : seededDefaults.enabledPluginIds,
        pluginSettings:
          stored.pluginSettings && typeof stored.pluginSettings === 'object'
            ? stored.pluginSettings
            : seededDefaults.pluginSettings,
      };
      this.cache = deepClone(normalized);
      return deepClone(normalized);
    }
    const seeded = createSeedCmsProject(this.seedOptions);
    this.cache = deepClone(seeded);
    await this.writePersisted(seeded);
    return deepClone(seeded);
  }

  async saveProject(project: CmsProjectData): Promise<void> {
    const cloned = deepClone(project);
    this.cache = cloned;
    await this.writePersisted(cloned);
    broadcastPreviewSync();
  }

  async savePage(page: CmsPage): Promise<CmsPage> {
    const project = await this.loadProject();
    const idx = project.pages.findIndex((p) => p.id === page.id);
    const nextPage = deepClone(page);
    if (idx === -1) project.pages.push(nextPage);
    else project.pages[idx] = nextPage;
    await this.saveProject(project);
    return deepClone(nextPage);
  }

  async deletePage(pageId: string): Promise<void> {
    const project = await this.loadProject();
    project.pages = project.pages.filter((p) => p.id !== pageId);
    await this.saveProject(project);
  }

  async publishPage(pageId: string): Promise<CmsPage | null> {
    const project = await this.loadProject();
    const target = project.pages.find((p) => p.id === pageId);
    if (!target) return null;
    const now = new Date().toISOString();
    target.publishedContent = deepClone(target.draftContent);
    target.status = 'published';
    target.publishedAt = now;
    target.updatedAt = now;
    target.hasUnpublishedChanges = false;
    await this.saveProject(project);
    return deepClone(target);
  }

  async unpublishPage(pageId: string): Promise<CmsPage | null> {
    const project = await this.loadProject();
    const target = project.pages.find((p) => p.id === pageId);
    if (!target) return null;
    target.status = 'draft';
    target.updatedAt = new Date().toISOString();
    await this.saveProject(project);
    return deepClone(target);
  }

  async saveGlobalSlot(slot: GlobalLayoutSlot): Promise<GlobalLayoutSlot> {
    const project = await this.loadProject();
    const cloned = deepClone(slot);
    if (slot.slot === 'header') project.globalHeader = cloned;
    else project.globalFooter = cloned;
    await this.saveProject(project);
    return deepClone(cloned);
  }

  async saveSymbol(symbol: ReusableSymbol): Promise<ReusableSymbol> {
    const project = await this.loadProject();
    const idx = project.symbols.findIndex((s) => s.id === symbol.id);
    const cloned = deepClone(symbol);
    if (idx === -1) project.symbols.unshift(cloned);
    else project.symbols[idx] = cloned;
    await this.saveProject(project);
    return deepClone(cloned);
  }

  async deleteSymbol(symbolId: string): Promise<void> {
    const project = await this.loadProject();
    project.symbols = project.symbols.filter((s) => s.id !== symbolId);
    await this.saveProject(project);
  }

  async saveCollection(collection: CmsCollection): Promise<CmsCollection> {
    const project = await this.loadProject();
    const idx = project.collections.findIndex((c) => c.id === collection.id);
    const cloned = deepClone(collection);
    if (idx === -1) project.collections.push(cloned);
    else project.collections[idx] = cloned;
    await this.saveProject(project);
    return deepClone(cloned);
  }

  async deleteCollection(collectionId: string): Promise<void> {
    const project = await this.loadProject();
    project.collections = project.collections.filter((c) => c.id !== collectionId);
    project.collectionItems = project.collectionItems.filter(
      (i) => i.collectionId !== collectionId
    );
    await this.saveProject(project);
  }

  async saveCollectionItem(item: CmsCollectionItem): Promise<CmsCollectionItem> {
    const project = await this.loadProject();
    const idx = project.collectionItems.findIndex((i) => i.id === item.id);
    const cloned = deepClone(item);
    if (idx === -1) project.collectionItems.unshift(cloned);
    else project.collectionItems[idx] = cloned;
    await this.saveProject(project);
    return deepClone(cloned);
  }

  async deleteCollectionItem(itemId: string): Promise<void> {
    const project = await this.loadProject();
    project.collectionItems = project.collectionItems.filter(
      (i) => i.id !== itemId
    );
    await this.saveProject(project);
  }

  async addMedia(asset: MediaAsset): Promise<MediaAsset> {
    const project = await this.loadProject();
    const cloned = deepClone(asset);
    project.media.unshift(cloned);
    await this.saveProject(project);
    return deepClone(cloned);
  }

  async updateMedia(
    id: string,
    patch: Partial<Pick<MediaAsset, 'name' | 'alt'>>
  ): Promise<MediaAsset | null> {
    const project = await this.loadProject();
    const target = project.media.find((m) => m.id === id);
    if (!target) return null;
    if (patch.name !== undefined) target.name = patch.name;
    if (patch.alt !== undefined) target.alt = patch.alt;
    await this.saveProject(project);
    return deepClone(target);
  }

  async deleteMedia(id: string): Promise<void> {
    const project = await this.loadProject();
    project.media = project.media.filter((m) => m.id !== id);
    await this.saveProject(project);
  }

  async saveSiteTheme(theme: SiteThemeTokens): Promise<SiteThemeTokens> {
    const project = await this.loadProject();
    project.siteTheme = deepClone(theme);
    await this.saveProject(project);
    return deepClone(theme);
  }

  async resetToSeed(): Promise<CmsProjectData> {
    const seeded = createSeedCmsProject(this.seedOptions);
    await this.saveProject(seeded);
    return deepClone(seeded);
  }

  async listLeads(): Promise<CmsLead[]> {
    const stored = await this.readPersisted();
    if (stored && Array.isArray(stored.leads)) {
      if (this.cache) {
        this.cache.leads = deepClone(stored.leads);
      }
      return deepClone(stored.leads);
    }
    const project = await this.loadProject();
    return deepClone(project.leads ?? []);
  }

  async addLead(lead: CmsLead): Promise<CmsLead> {
    const fresh = (await this.readPersisted()) ?? (await this.loadProject());
    const existingLeads = Array.isArray(fresh.leads) ? fresh.leads : [];
    const cloned = deepClone(lead);
    const nextProject: CmsProjectData = {
      ...fresh,
      leads: [cloned, ...existingLeads],
    };
    this.cache = deepClone(nextProject);
    await this.writePersisted(nextProject);
    broadcastLeadsSync();
    return deepClone(cloned);
  }

  async deleteLead(leadId: string): Promise<void> {
    const fresh = (await this.readPersisted()) ?? (await this.loadProject());
    const existingLeads = Array.isArray(fresh.leads) ? fresh.leads : [];
    const nextProject: CmsProjectData = {
      ...fresh,
      leads: existingLeads.filter((l) => l.id !== leadId),
    };
    this.cache = deepClone(nextProject);
    await this.writePersisted(nextProject);
    broadcastLeadsSync();
  }
}

/**
 * Default local persistence using IndexedDB with automatic localStorage fallback.
 */
export class LocalCmsRepository extends BaseProjectRepository {
  private readonly projectKey: string;

  constructor(projectKey = 'default', seedOptions?: SeedProjectOptions) {
    super(seedOptions);
    this.projectKey = projectKey;
  }

  protected async readPersisted(): Promise<CmsProjectData | null> {
    try {
      const fromIdb = await idbGet(this.projectKey);
      if (fromIdb) return fromIdb;
    } catch {
      // Fallback to localStorage below
    }
    return lsGet(this.projectKey);
  }

  protected async writePersisted(data: CmsProjectData): Promise<void> {
    try {
      await idbSet(this.projectKey, data);
    } catch {
      lsSet(this.projectKey, data);
    }
  }
}

/**
 * In-memory repository used when initialBlocks is passed explicitly (e.g. Storybook or controlled embeds)
 * so external props are never overwritten by previous browser storage.
 */
export class MemoryCmsRepository extends BaseProjectRepository {
  private memoryStore: CmsProjectData | null = null;

  protected async readPersisted(): Promise<CmsProjectData | null> {
    return this.memoryStore ? deepClone(this.memoryStore) : null;
  }

  protected async writePersisted(data: CmsProjectData): Promise<void> {
    this.memoryStore = deepClone(data);
  }
}
