import type { ApiConnection, CmsCollection, CmsCollectionItem } from '../cms/types';
import { buildApiConnectionRequest } from '../cms/apiConnectionUtils';
import type { SchemaField } from '../registry/schemaTypes';
import type { BuilderBlock } from '../store/types';
import type {
  CollectionLoaderConfig,
  FieldMappingRule,
  PropLoaderBinding,
  RestApiLoaderConfig,
  RestLoaderCacheEntry,
} from './types';

export function getByPath(source: unknown, path: string): unknown {
  if (!path || source === null || source === undefined) return source;
  const parts = path.split('.').filter(Boolean);
  let current: unknown = source;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current)) {
      const idx = Number.parseInt(part, 10);
      if (Number.isNaN(idx)) return undefined;
      current = current[idx];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

function flattenCollectionItem(item: CmsCollectionItem): Record<string, unknown> {
  return {
    id: item.id,
    title: item.title,
    name: item.title,
    slug: item.slug,
    status: item.status,
    ...item.data,
  };
}

function mapObjectWithRules(
  source: Record<string, unknown>,
  rules: readonly FieldMappingRule[] | undefined,
  targetField?: SchemaField
): unknown {
  if (targetField?.type === 'array' && !Array.isArray(targetField.itemSchema)) {
    // Primitive string[] array (e.g. MarqueeBanner.items)
    if (rules && rules.length > 0 && rules[0].sourcePath) {
      const val = getByPath(source, rules[0].sourcePath);
      return val !== undefined && val !== null ? String(val) : '';
    }
    return String(source.title ?? source.name ?? source.label ?? '');
  }

  if (rules && rules.length > 0) {
    const mapped: Record<string, unknown> = {
      id: source.id ?? Math.random().toString(36).slice(2, 9),
    };
    for (const rule of rules) {
      if (!rule.targetKey.trim() || !rule.sourcePath.trim()) continue;
      const val = getByPath(source, rule.sourcePath.trim());
      if (val !== undefined) {
        mapped[rule.targetKey.trim()] = val;
      }
    }
    return mapped;
  }

  // Smart default auto-mapping for common Onyx component item schemas
  const imageCandidate =
    source.imageUrl ?? source.image ?? source.coverImage ?? source.avatarUrl ?? source.logoUrl;
  const descCandidate =
    source.description ?? source.excerpt ?? source.summary ?? source.text ?? source.answer;

  return {
    ...source,
    id: source.id ?? Math.random().toString(36).slice(2, 9),
    name: source.name ?? source.title ?? 'Item',
    title: source.title ?? source.name ?? 'Item',
    question: source.question ?? source.title ?? 'Pergunta',
    answer: source.answer ?? descCandidate ?? '',
    description: descCandidate ?? '',
    subtitle: source.subtitle ?? source.category ?? descCandidate ?? '',
    text: source.text ?? descCandidate ?? '',
    ...(typeof imageCandidate === 'string'
      ? {
          imageUrl: imageCandidate,
          logoUrl: imageCandidate,
          avatarUrl: imageCandidate,
        }
      : {}),
    ...(typeof source.price === 'number' ? { price: source.price } : {}),
    ...(typeof source.category === 'string' ? { badge: source.category } : {}),
  };
}

export function resolveCollectionLoader(
  config: CollectionLoaderConfig,
  collections: readonly CmsCollection[],
  collectionItems: readonly CmsCollectionItem[],
  targetField?: SchemaField
): unknown {
  const collection = collections.find((c) => c.id === config.collectionId);
  if (!collection) return undefined;

  const items = collectionItems
    .filter((i) => i.collectionId === collection.id)
    .filter((i) =>
      config.statusFilter === 'all' ? true : i.status === 'published'
    )
    .slice(0, Math.max(1, config.limit || 3));

  if (targetField?.type === 'array') {
    return items.map((item) =>
      mapObjectWithRules(
        flattenCollectionItem(item),
        config.fieldMappings,
        targetField
      )
    );
  }

  const first = items[0];
  if (!first) return undefined;
  const flat = flattenCollectionItem(first);
  const path = config.itemFieldPath?.trim() || 'title';
  const extracted = getByPath(flat, path);
  return extracted !== undefined ? extracted : flat.title;
}

export function buildRestLoaderCacheKey(
  config: RestApiLoaderConfig,
  apiConnections?: readonly ApiConnection[]
): string {
  if (config.apiConnectionId) {
    const conn = apiConnections?.find((c) => c.id === config.apiConnectionId);
    const rev = conn?.updatedAt ?? 'missing';
    return `${config.method}:conn:${config.apiConnectionId}@${rev}:${(
      config.relativePath ?? ''
    ).trim()}::${config.responsePath ?? ''}::${config.limit ?? ''}`;
  }
  return `${config.method}:${config.endpointUrl.trim()}::${config.responsePath ?? ''}::${config.limit ?? ''}`;
}

export async function fetchRestApiLoader(
  config: RestApiLoaderConfig,
  apiConnections?: readonly ApiConnection[]
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  let fetchUrl = config.endpointUrl.trim();
  let fetchInit: RequestInit = { method: config.method };

  if (config.apiConnectionId) {
    const conn = apiConnections?.find((c) => c.id === config.apiConnectionId);
    if (!conn) {
      return {
        ok: false,
        error: 'Conexão de API vinculada não encontrada no projeto.',
      };
    }
    const built = buildApiConnectionRequest(conn, config.relativePath, {
      method: config.method,
    });
    fetchUrl = built.url;
    fetchInit = built.init;
  }

  if (!fetchUrl) {
    return { ok: false, error: 'Informe a URL do endpoint REST.' };
  }

  try {
    const response = await fetch(fetchUrl, fetchInit);
    if (!response.ok) {
      return {
        ok: false,
        error: `HTTP ${response.status} (${response.statusText || 'Erro'})`,
      };
    }
    const json: unknown = await response.json();
    const extracted = config.responsePath?.trim()
      ? getByPath(json, config.responsePath.trim())
      : json;
    return { ok: true, data: extracted };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao consultar API REST (verifique CORS ou URL).',
    };
  }
}

export function resolveRestLoaderValue(
  config: RestApiLoaderConfig,
  rawPayload: unknown,
  targetField?: SchemaField
): unknown {
  if (rawPayload === undefined) return undefined;

  if (Array.isArray(rawPayload)) {
    const sliced =
      typeof config.limit === 'number' && config.limit > 0
        ? rawPayload.slice(0, config.limit)
        : rawPayload;
    if (targetField?.type === 'array') {
      return sliced.map((entry) => {
        if (typeof entry === 'object' && entry !== null) {
          return mapObjectWithRules(
            entry as Record<string, unknown>,
            config.fieldMappings,
            targetField
          );
        }
        return entry;
      });
    }
    const first = sliced[0];
    if (
      typeof first === 'object' &&
      first !== null &&
      config.fieldMappings?.[0]?.sourcePath
    ) {
      return getByPath(first, config.fieldMappings[0].sourcePath);
    }
    return first;
  }

  if (
    typeof rawPayload === 'object' &&
    rawPayload !== null &&
    config.fieldMappings?.[0]?.sourcePath
  ) {
    return getByPath(rawPayload, config.fieldMappings[0].sourcePath);
  }

  return rawPayload;
}

export function resolveBlockPropsWithLoaders(
  block: BuilderBlock,
  baseProps: Record<string, unknown>,
  fields: readonly SchemaField[],
  collections: readonly CmsCollection[],
  collectionItems: readonly CmsCollectionItem[],
  restCache: Record<string, RestLoaderCacheEntry>,
  loadersMap?: Record<string, PropLoaderBinding>,
  apiConnections?: readonly ApiConnection[]
): Record<string, unknown> {
  const loaders = loadersMap ?? block.loaders;
  if (!loaders || Object.keys(loaders).length === 0) {
    return baseProps;
  }

  const resolved: Record<string, unknown> = { ...baseProps };
  const fieldByKey = new Map(fields.map((f) => [f.key, f]));

  for (const [propKey, binding] of Object.entries(loaders)) {
    const targetField = fieldByKey.get(propKey);
    if (binding.sourceType === 'collection') {
      const value = resolveCollectionLoader(
        binding,
        collections,
        collectionItems,
        targetField
      );
      if (value !== undefined) {
        resolved[propKey] = value;
      }
    } else if (binding.sourceType === 'rest-api') {
      const cacheKey = buildRestLoaderCacheKey(binding, apiConnections);
      const entry = restCache[cacheKey];
      if (entry?.status === 'success' && entry.data !== undefined) {
        const value = resolveRestLoaderValue(binding, entry.data, targetField);
        if (value !== undefined) {
          resolved[propKey] = value;
        }
      }
    }
  }

  return resolved;
}
