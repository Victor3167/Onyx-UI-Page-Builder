import type { ApiConnection } from './types';

export function joinBaseAndPath(baseUrl: string, relativePath?: string): string {
  const cleanRel = (relativePath ?? '').trim();
  if (/^https?:\/\//i.test(cleanRel)) {
    return cleanRel;
  }
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  if (!cleanRel) return cleanBase;
  if (cleanRel.startsWith('?') || cleanRel.startsWith('/')) {
    return `${cleanBase}${cleanRel}`;
  }
  return `${cleanBase}/${cleanRel}`;
}

function encodeBasicAuth(raw: string): string {
  if (typeof btoa === 'function') {
    try {
      const bytes = new TextEncoder().encode(raw);
      let bin = '';
      for (const b of bytes) {
        bin += String.fromCharCode(b);
      }
      return btoa(bin);
    } catch {
      return btoa(raw);
    }
  }
  return '';
}

export interface BuiltApiRequest {
  url: string;
  targetUrl: string;
  headers: Record<string, string>;
  init: RequestInit;
}

export function buildApiConnectionRequest(
  connection: ApiConnection,
  relativePath?: string,
  options?: {
    method?: 'GET' | 'POST';
    body?: string;
    extraHeaders?: Record<string, string>;
  }
): BuiltApiRequest {
  const method = options?.method ?? 'GET';
  const headers: Record<string, string> = {};

  for (const h of connection.defaultHeaders ?? []) {
    const k = h.key.trim();
    if (k) {
      headers[k] = h.value;
    }
  }

  let targetUrl = joinBaseAndPath(connection.baseUrl, relativePath);
  const authVal = connection.authValue ?? '';

  if (connection.authType === 'bearer' && authVal) {
    headers['Authorization'] = `Bearer ${authVal}`;
  } else if (connection.authType === 'api-key-header' && authVal) {
    const headerName = (connection.authHeaderName || 'X-API-Key').trim() || 'X-API-Key';
    headers[headerName] = authVal;
  } else if (connection.authType === 'basic' && authVal) {
    headers['Authorization'] = `Basic ${encodeBasicAuth(authVal)}`;
  } else if (connection.authType === 'api-key-query' && authVal) {
    const paramName = (connection.authQueryParamName || 'api_key').trim() || 'api_key';
    try {
      const u = new URL(targetUrl);
      u.searchParams.set(paramName, authVal);
      targetUrl = u.toString();
    } catch {
      const sep = targetUrl.includes('?') ? '&' : '?';
      targetUrl = `${targetUrl}${sep}${encodeURIComponent(paramName)}=${encodeURIComponent(authVal)}`;
    }
  }

  if (options?.extraHeaders) {
    for (const [k, v] of Object.entries(options.extraHeaders)) {
      headers[k] = v;
    }
  }

  let resolvedUrl = targetUrl;
  const proxy = connection.corsProxyUrl?.trim() ?? '';
  if (proxy && /^https?:\/\//i.test(proxy)) {
    if (proxy.includes('{url}')) {
      resolvedUrl = proxy.replace('{url}', encodeURIComponent(targetUrl));
    } else {
      resolvedUrl = `${proxy}${encodeURIComponent(targetUrl)}`;
    }
  }

  const init: RequestInit = {
    method,
    headers,
    ...(method === 'POST' && options?.body !== undefined
      ? { body: options.body }
      : {}),
  };

  return {
    url: resolvedUrl,
    targetUrl,
    headers,
    init,
  };
}

export interface ApiTestResult {
  ok: boolean;
  status: number;
  statusText: string;
  latencyMs: number;
  rawText: string;
  json: unknown;
  isJson: boolean;
  resolvedUrl: string;
  error?: string;
  corsHint?: string;
}

export async function executeApiConnectionTest(
  connection: ApiConnection,
  params: {
    relativePath: string;
    method: 'GET' | 'POST';
    bodyJson?: string;
  }
): Promise<ApiTestResult> {
  const startMs =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  let built: BuiltApiRequest;
  try {
    built = buildApiConnectionRequest(connection, params.relativePath, {
      method: params.method,
      ...(params.method === 'POST'
        ? {
            body: params.bodyJson ?? '{}',
            extraHeaders: { 'Content-Type': 'application/json' },
          }
        : {}),
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      statusText: 'Invalid Request',
      latencyMs: 0,
      rawText: '',
      json: null,
      isJson: false,
      resolvedUrl: connection.baseUrl,
      error: err instanceof Error ? err.message : 'Erro ao montar requisição.',
    };
  }

  if (!/^https?:\/\//i.test(built.url)) {
    return {
      ok: false,
      status: 0,
      statusText: 'Invalid URL',
      latencyMs: 0,
      rawText: '',
      json: null,
      isJson: false,
      resolvedUrl: built.url,
      error: 'A URL base precisa iniciar com http:// ou https://.',
    };
  }

  try {
    const response = await fetch(built.url, built.init);
    const endMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const latencyMs = Math.max(1, Math.round(endMs - startMs));
    const rawText = await response.text();
    let parsedJson: unknown = null;
    let isJson = false;
    if (rawText.trim()) {
      try {
        parsedJson = JSON.parse(rawText);
        isJson = true;
      } catch {
        isJson = false;
      }
    }
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText || (response.ok ? 'OK' : 'Error'),
      latencyMs,
      rawText,
      json: parsedJson,
      isJson,
      resolvedUrl: built.url,
      ...(!response.ok
        ? { error: `HTTP ${response.status} ${response.statusText}` }
        : {}),
    };
  } catch (err) {
    const endMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const latencyMs = Math.max(1, Math.round(endMs - startMs));
    return {
      ok: false,
      status: 0,
      statusText: 'Network / CORS Error',
      latencyMs,
      rawText: '',
      json: null,
      isJson: false,
      resolvedUrl: built.url,
      error: err instanceof Error ? err.message : 'Falha de rede na requisição.',
      corsHint:
        'A API pode estar bloqueando requisições diretas do navegador via CORS, usar certificado inválido, ou estar inacessível nesta rede. Configure o cabeçalho Access-Control-Allow-Origin no servidor ou informe um Proxy CORS na conexão.',
    };
  }
}

export interface JsonDotPathEntry {
  path: string;
  preview: string;
  valueType: 'string' | 'number' | 'boolean' | 'null' | 'array' | 'object';
}

function summarizePrimitive(val: unknown): string {
  if (val === null) return 'null';
  if (typeof val === 'string') {
    return val.length > 48 ? `"${val.slice(0, 45)}..."` : `"${val}"`;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  return '';
}

/**
 * Extracts clickable dot-paths from a JSON payload.
 * Inspects only element [0] of arrays and caps depth/total paths to stay fast on large payloads.
 */
export function extractJsonDotPaths(
  payload: unknown,
  options?: { maxDepth?: number; maxPaths?: number }
): JsonDotPathEntry[] {
  const maxDepth = options?.maxDepth ?? 6;
  const maxPaths = options?.maxPaths ?? 200;
  const results: JsonDotPathEntry[] = [];

  const visit = (node: unknown, currentPath: string, depth: number) => {
    if (results.length >= maxPaths || depth > maxDepth) return;

    if (node === null) {
      if (currentPath) {
        results.push({ path: currentPath, preview: 'null', valueType: 'null' });
      }
      return;
    }

    if (Array.isArray(node)) {
      if (currentPath) {
        results.push({
          path: currentPath,
          preview: `Array(${node.length})`,
          valueType: 'array',
        });
      }
      if (node.length > 0 && results.length < maxPaths && depth < maxDepth) {
        const nextPath = currentPath ? `${currentPath}.0` : '0';
        visit(node[0], nextPath, depth + 1);
      }
      return;
    }

    if (typeof node === 'object') {
      if (currentPath) {
        results.push({
          path: currentPath,
          preview: '{...}',
          valueType: 'object',
        });
      }
      const entries = Object.entries(node as Record<string, unknown>);
      for (const [key, val] of entries) {
        if (results.length >= maxPaths) break;
        const nextPath = currentPath ? `${currentPath}.${key}` : key;
        visit(val, nextPath, depth + 1);
      }
      return;
    }

    if (currentPath) {
      const valueType =
        typeof node === 'number'
          ? 'number'
          : typeof node === 'boolean'
          ? 'boolean'
          : 'string';
      results.push({
        path: currentPath,
        preview: summarizePrimitive(node),
        valueType,
      });
    }
  };

  visit(payload, '', 0);
  return results;
}

export interface MaskedApiConnection {
  id: string;
  name: string;
  baseUrl: string;
  description?: string;
  authType: ApiConnection['authType'];
  authHeaderName?: string;
  authQueryParamName?: string;
  hasAuthSecret: boolean;
  defaultHeaders: ApiConnection['defaultHeaders'];
  corsProxyUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export function maskApiConnectionForPublicExport(
  conn: ApiConnection
): MaskedApiConnection {
  return {
    id: conn.id,
    name: conn.name,
    baseUrl: conn.baseUrl,
    ...(conn.description ? { description: conn.description } : {}),
    authType: conn.authType,
    ...(conn.authHeaderName ? { authHeaderName: conn.authHeaderName } : {}),
    ...(conn.authQueryParamName
      ? { authQueryParamName: conn.authQueryParamName }
      : {}),
    hasAuthSecret: Boolean(conn.authValue),
    defaultHeaders: conn.defaultHeaders,
    ...(conn.corsProxyUrl ? { corsProxyUrl: conn.corsProxyUrl } : {}),
    createdAt: conn.createdAt,
    updatedAt: conn.updatedAt,
  };
}
