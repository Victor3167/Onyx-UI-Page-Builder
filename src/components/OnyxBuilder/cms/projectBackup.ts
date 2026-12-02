import {
  deepClone,
  normalizeSiteTheme,
  type LegacySiteThemeInput,
} from '../store/types';
import { normalizeGlobalHeaderProps } from '../header/headerTypes';
import { normalizeGlobalFooterProps } from '../footer/footerTypes';
import { createSeedCmsProject } from './seedData';
import type { CmsPage, CmsProjectData } from './types';

export interface OnyxProjectBackupEnvelope {
  format: 'onyx-cms-backup';
  schemaVersion: 1;
  exportedAt: string;
  project: CmsProjectData;
}

export interface ProjectBackupSummary {
  pagesCount: number;
  collectionsCount: number;
  collectionItemsCount: number;
  mediaCount: number;
  symbolsCount: number;
  releasesCount: number;
  enabledPluginsCount: number;
  leadsCount: number;
  apiConnectionsCount: number;
  customPluginsCount: number;
  exportedAt?: string;
  schemaVersion: number;
}

export type BackupParseResult =
  | { ok: true; project: CmsProjectData; summary: ProjectBackupSummary }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidCmsPageCandidate(value: unknown): value is CmsPage {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.title === 'string' &&
    typeof value.slug === 'string' &&
    Array.isArray(value.draftContent)
  );
}

export function summarizeProjectData(
  project: CmsProjectData,
  exportedAt?: string,
  schemaVersion = 1
): ProjectBackupSummary {
  return {
    pagesCount: project.pages.length,
    collectionsCount: project.collections.length,
    collectionItemsCount: project.collectionItems.length,
    mediaCount: project.media.length,
    symbolsCount: project.symbols.length,
    releasesCount: project.releases.length,
    enabledPluginsCount: project.enabledPluginIds.length,
    leadsCount: Array.isArray(project.leads) ? project.leads.length : 0,
    apiConnectionsCount: Array.isArray(project.apiConnections)
      ? project.apiConnections.length
      : 0,
    customPluginsCount: Array.isArray(project.customPlugins)
      ? project.customPlugins.length
      : 0,
    exportedAt,
    schemaVersion,
  };
}

export function createProjectBackupEnvelope(
  project: CmsProjectData
): OnyxProjectBackupEnvelope {
  return {
    format: 'onyx-cms-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    project: deepClone(project),
  };
}

export function serializeProjectBackup(project: CmsProjectData): string {
  const envelope = createProjectBackupEnvelope(project);
  return JSON.stringify(envelope, null, 2);
}

export function downloadProjectBackup(
  project: CmsProjectData,
  filenamePrefix = 'onyx-cms-backup'
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const json = serializeProjectBackup(project);
  const datePart = new Date().toISOString().slice(0, 10);
  const safePrefix =
    filenamePrefix.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-') ||
    'onyx-cms-backup';
  const filename = `${safePrefix}-${datePart}.onyx.json`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function normalizeImportedProject(
  rawProject: Record<string, unknown>
): CmsProjectData {
  const defaults = createSeedCmsProject();
  const rawPages = Array.isArray(rawProject.pages)
    ? rawProject.pages.filter(isValidCmsPageCandidate)
    : [];

  const nowIso = new Date().toISOString();
  const pages: CmsPage[] = rawPages.map((page, index) => ({
    ...page,
    isHome: index === 0 ? Boolean(page.isHome) : Boolean(page.isHome),
    kind: page.kind === 'collection-template' ? 'collection-template' : 'static',
    status: page.status === 'published' ? 'published' : 'draft',
    hasUnpublishedChanges: Boolean(page.hasUnpublishedChanges),
    publishedContent: Array.isArray(page.publishedContent)
      ? deepClone(page.publishedContent)
      : null,
    draftContent: deepClone(page.draftContent),
    createdAt: typeof page.createdAt === 'string' ? page.createdAt : nowIso,
    updatedAt: typeof page.updatedAt === 'string' ? page.updatedAt : nowIso,
    layout: isRecord(page.layout)
      ? {
          showGlobalHeader:
            typeof page.layout.showGlobalHeader === 'boolean'
              ? page.layout.showGlobalHeader
              : true,
          showGlobalFooter:
            typeof page.layout.showGlobalFooter === 'boolean'
              ? page.layout.showGlobalFooter
              : true,
        }
      : { showGlobalHeader: true, showGlobalFooter: true },
    seo: isRecord(page.seo)
      ? {
          metaTitle:
            typeof page.seo.metaTitle === 'string'
              ? page.seo.metaTitle
              : page.title,
          metaDescription:
            typeof page.seo.metaDescription === 'string'
              ? page.seo.metaDescription
              : '',
          ogImage:
            typeof page.seo.ogImage === 'string' ? page.seo.ogImage : '',
          canonicalUrl:
            typeof page.seo.canonicalUrl === 'string'
              ? page.seo.canonicalUrl
              : '',
          noIndex: Boolean(page.seo.noIndex),
        }
      : {
          metaTitle: page.title,
          metaDescription: '',
          ogImage: '',
          canonicalUrl: '',
          noIndex: false,
        },
  }));

  if (pages.length > 0 && !pages.some((p) => p.isHome)) {
    pages[0] = { ...pages[0], isHome: true };
  }

  const rawHeader = isRecord(rawProject.globalHeader)
    ? rawProject.globalHeader
    : null;
  const rawHeaderProps =
    rawHeader && isRecord(rawHeader.props) ? rawHeader.props : {};

  const rawFooter = isRecord(rawProject.globalFooter)
    ? rawProject.globalFooter
    : null;
  const rawFooterProps =
    rawFooter && isRecord(rawFooter.props)
      ? rawFooter.props
      : defaults.globalFooter.props;

  const normalized: CmsProjectData = {
    pages,
    globalHeader: {
      slot: 'header',
      enabled:
        rawHeader && typeof rawHeader.enabled === 'boolean'
          ? rawHeader.enabled
          : defaults.globalHeader.enabled,
      props: { ...normalizeGlobalHeaderProps(rawHeaderProps) },
      updatedAt:
        rawHeader && typeof rawHeader.updatedAt === 'string'
          ? rawHeader.updatedAt
          : defaults.globalHeader.updatedAt,
    },
    globalFooter: {
      slot: 'footer',
      enabled:
        rawFooter && typeof rawFooter.enabled === 'boolean'
          ? rawFooter.enabled
          : defaults.globalFooter.enabled,
      props: { ...normalizeGlobalFooterProps(rawFooterProps) },
      updatedAt:
        rawFooter && typeof rawFooter.updatedAt === 'string'
          ? rawFooter.updatedAt
          : defaults.globalFooter.updatedAt,
    },
    collections: Array.isArray(rawProject.collections)
      ? deepClone(rawProject.collections as CmsProjectData['collections'])
      : [],
    collectionItems: Array.isArray(rawProject.collectionItems)
      ? deepClone(
          rawProject.collectionItems as CmsProjectData['collectionItems']
        )
      : [],
    media: Array.isArray(rawProject.media)
      ? deepClone(rawProject.media as CmsProjectData['media'])
      : [],
    symbols: Array.isArray(rawProject.symbols)
      ? deepClone(rawProject.symbols as CmsProjectData['symbols'])
      : [],
    siteTheme: normalizeSiteTheme(
      rawProject.siteTheme as LegacySiteThemeInput | undefined
    ),
    releases: Array.isArray(rawProject.releases)
      ? deepClone(rawProject.releases as CmsProjectData['releases'])
      : [],
    leads: Array.isArray(rawProject.leads)
      ? deepClone(rawProject.leads as CmsProjectData['leads'])
      : [],
    apiConnections: Array.isArray(rawProject.apiConnections)
      ? deepClone(rawProject.apiConnections as CmsProjectData['apiConnections'])
      : [],
    customPlugins: Array.isArray(rawProject.customPlugins)
      ? deepClone(rawProject.customPlugins as CmsProjectData['customPlugins'])
      : [],
    enabledPluginIds: Array.isArray(rawProject.enabledPluginIds)
      ? rawProject.enabledPluginIds.filter(
          (id): id is string => typeof id === 'string'
        )
      : [...defaults.enabledPluginIds],
    pluginSettings: isRecord(rawProject.pluginSettings)
      ? deepClone(
          rawProject.pluginSettings as Record<string, Record<string, unknown>>
        )
      : deepClone(defaults.pluginSettings),
  };

  return normalized;
}

export function parseAndValidateProjectBackup(
  rawJson: string
): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'O arquivo selecionado não é um JSON válido.',
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Estrutura de backup inválida: o conteúdo raiz deve ser um objeto JSON.',
    };
  }

  let rawProject: Record<string, unknown> | null = null;
  let exportedAt: string | undefined;
  let schemaVersion = 1;

  if (parsed.format === 'onyx-cms-backup') {
    if (!isRecord(parsed.project)) {
      return {
        ok: false,
        error: 'Envelope de backup inválido: campo "project" ausente ou corrompido.',
      };
    }
    rawProject = parsed.project;
    exportedAt =
      typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined;
    schemaVersion =
      typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1;
  } else if (Array.isArray(parsed.pages)) {
    rawProject = parsed;
  } else {
    return {
      ok: false,
      error:
        'Arquivo não reconhecido como backup do Onyx CMS (.onyx.json). Verifique se contém "format: onyx-cms-backup" ou a lista de páginas.',
    };
  }

  const optionalArrays = [
    'collections',
    'collectionItems',
    'media',
    'symbols',
    'releases',
    'enabledPluginIds',
    'apiConnections',
    'customPlugins',
  ] as const;

  for (const field of optionalArrays) {
    if (rawProject[field] !== undefined && !Array.isArray(rawProject[field])) {
      return {
        ok: false,
        error: `Backup inválido: o campo "${field}" deve ser uma lista.`,
      };
    }
  }

  if (!Array.isArray(rawProject.pages) || rawProject.pages.length === 0) {
    return {
      ok: false,
      error: 'O backup precisa conter pelo menos 1 página válida.',
    };
  }

  const invalidPageIndex = rawProject.pages.findIndex(
    (p) => !isValidCmsPageCandidate(p)
  );
  if (invalidPageIndex !== -1) {
    return {
      ok: false,
      error: `Página #${invalidPageIndex + 1} possui campos obrigatórios ausentes (id, title, slug ou draftContent).`,
    };
  }

  const normalized = normalizeImportedProject(rawProject);
  const summary = summarizeProjectData(normalized, exportedAt, schemaVersion);

  return {
    ok: true,
    project: normalized,
    summary,
  };
}
