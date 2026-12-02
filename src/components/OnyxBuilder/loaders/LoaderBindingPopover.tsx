import React, { useState } from 'react';
import {
  Check,
  Database,
  Globe,
  Plus,
  RefreshCw,
  Trash2,
  Unlink,
  X,
  Zap,
} from 'lucide-react';
import type { SchemaField } from '../registry/schemaTypes';
import type { ApiConnection, CmsCollection } from '../cms/types';
import { joinBaseAndPath } from '../cms/apiConnectionUtils';
import type {
  CollectionLoaderConfig,
  FieldMappingRule,
  PropLoaderBinding,
  RestApiLoaderConfig,
  RestLoaderCacheEntry,
} from './types';

interface LoaderBindingPopoverProps {
  field: SchemaField;
  binding?: PropLoaderBinding;
  collections: readonly CmsCollection[];
  apiConnections?: readonly ApiConnection[];
  restStatus?: RestLoaderCacheEntry;
  onSave: (binding: PropLoaderBinding | null) => void;
  onRefreshRest?: (config: RestApiLoaderConfig) => void;
  onOpenApiConnections?: () => void;
  onClose: () => void;
}

export const LoaderBindingPopover = ({
  field,
  binding,
  collections,
  apiConnections = [],
  restStatus,
  onSave,
  onRefreshRest,
  onOpenApiConnections,
  onClose,
}: LoaderBindingPopoverProps) => {
  const [sourceType, setSourceType] = useState<'collection' | 'rest-api'>(
    binding?.sourceType ?? 'collection'
  );

  // Collection state
  const [collectionId, setCollectionId] = useState<string>(
    binding?.sourceType === 'collection'
      ? binding.collectionId
      : collections[0]?.id ?? ''
  );
  const [colLimit, setColLimit] = useState<number>(
    binding?.sourceType === 'collection' ? binding.limit : 3
  );
  const [colStatusFilter, setColStatusFilter] = useState<'published' | 'all'>(
    binding?.sourceType === 'collection' ? binding.statusFilter : 'published'
  );
  const [itemFieldPath, setItemFieldPath] = useState<string>(
    binding?.sourceType === 'collection'
      ? binding.itemFieldPath ?? 'title'
      : 'title'
  );

  // REST API state
  const [restMode, setRestMode] = useState<'connection' | 'url'>(() => {
    if (binding?.sourceType === 'rest-api') {
      return binding.apiConnectionId ? 'connection' : 'url';
    }
    return apiConnections.length > 0 ? 'connection' : 'url';
  });
  const [apiConnectionId, setApiConnectionId] = useState<string>(
    binding?.sourceType === 'rest-api' && binding.apiConnectionId
      ? binding.apiConnectionId
      : apiConnections[0]?.id ?? ''
  );
  const [relativePath, setRelativePath] = useState<string>(
    binding?.sourceType === 'rest-api' && binding.relativePath
      ? binding.relativePath
      : ''
  );
  const [endpointUrl, setEndpointUrl] = useState<string>(
    binding?.sourceType === 'rest-api'
      ? binding.endpointUrl
      : 'https://jsonplaceholder.typicode.com/posts'
  );
  const [responsePath, setResponsePath] = useState<string>(
    binding?.sourceType === 'rest-api' ? binding.responsePath ?? '' : ''
  );
  const [restLimit, setRestLimit] = useState<number>(
    binding?.sourceType === 'rest-api' ? binding.limit ?? 3 : 3
  );

  // Field mapping rules
  const [mappings, setMappings] = useState<FieldMappingRule[]>(
    binding?.fieldMappings ?? []
  );

  const selectedCollection = collections.find((c) => c.id === collectionId);
  const selectedConnection = apiConnections.find((c) => c.id === apiConnectionId);

  const handleApply = () => {
    const cleanMappings = mappings.filter(
      (m) => m.targetKey.trim() && m.sourcePath.trim()
    );

    if (sourceType === 'collection') {
      if (!collectionId) return;
      const cfg: CollectionLoaderConfig = {
        sourceType: 'collection',
        collectionId,
        limit: Math.max(1, colLimit),
        statusFilter: colStatusFilter,
        ...(field.type !== 'array' ? { itemFieldPath } : {}),
        ...(cleanMappings.length > 0 ? { fieldMappings: cleanMappings } : {}),
      };
      onSave(cfg);
      onClose();
      return;
    }

    if (restMode === 'connection') {
      if (!apiConnectionId) return;
      const restCfg: RestApiLoaderConfig = {
        sourceType: 'rest-api',
        endpointUrl: selectedConnection
          ? joinBaseAndPath(selectedConnection.baseUrl, relativePath)
          : '',
        apiConnectionId,
        relativePath: relativePath.trim(),
        method: 'GET',
        ...(responsePath.trim() ? { responsePath: responsePath.trim() } : {}),
        limit: Math.max(1, restLimit),
        cacheTtlSeconds: 60,
        ...(cleanMappings.length > 0 ? { fieldMappings: cleanMappings } : {}),
      };
      onSave(restCfg);
      onRefreshRest?.(restCfg);
      onClose();
      return;
    }

    if (!endpointUrl.trim()) return;
    const restCfg: RestApiLoaderConfig = {
      sourceType: 'rest-api',
      endpointUrl: endpointUrl.trim(),
      method: 'GET',
      ...(responsePath.trim() ? { responsePath: responsePath.trim() } : {}),
      limit: Math.max(1, restLimit),
      cacheTtlSeconds: 60,
      ...(cleanMappings.length > 0 ? { fieldMappings: cleanMappings } : {}),
    };
    onSave(restCfg);
    onRefreshRest?.(restCfg);
    onClose();
  };

  return (
    <div
      className="mt-1.5 p-3 rounded-xl border shadow-lg flex flex-col gap-3"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-accent)',
        color: 'var(--studio-text-primary)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span className="text-xs font-semibold">
            Data Loader · {field.label}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 rounded cursor-pointer"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Source Switcher */}
      <div
        className="grid grid-cols-2 gap-1 p-0.5 rounded-lg border"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
        }}
      >
        <button
          type="button"
          onClick={() => setSourceType('collection')}
          className="flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer"
          style={
            sourceType === 'collection'
              ? {
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }
              : { color: 'var(--studio-text-secondary)' }
          }
        >
          <Database className="w-3 h-3" />
          <span>Coleção CMS</span>
        </button>
        <button
          type="button"
          onClick={() => setSourceType('rest-api')}
          className="flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer"
          style={
            sourceType === 'rest-api'
              ? {
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }
              : { color: 'var(--studio-text-secondary)' }
          }
        >
          <Globe className="w-3 h-3" />
          <span>API REST (JSON)</span>
        </button>
      </div>

      {sourceType === 'collection' ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Coleção Fonte
            </label>
            <select
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (/{c.slug})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Limite
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={colLimit}
                onChange={(e) => setColLimit(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Status
              </label>
              <select
                value={colStatusFilter}
                onChange={(e) =>
                  setColStatusFilter(e.target.value as 'published' | 'all')
                }
                className="px-2 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="published">Publicados</option>
                <option value="all">Todos</option>
              </select>
            </div>
          </div>

          {field.type !== 'array' && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Campo do 1º item
              </label>
              <select
                value={itemFieldPath}
                onChange={(e) => setItemFieldPath(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="title">title (Título)</option>
                <option value="slug">slug</option>
                {selectedCollection?.fields.map((f) => (
                  <option key={f.id} value={f.key}>
                    {f.key} ({f.label})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {/* Connection vs Raw URL Toggle */}
          <div
            className="grid grid-cols-2 gap-1 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setRestMode('connection')}
              className="py-1 rounded text-[10px] font-semibold cursor-pointer transition-colors"
              style={
                restMode === 'connection'
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Conexão Salva ({apiConnections.length})
            </button>
            <button
              type="button"
              onClick={() => setRestMode('url')}
              className="py-1 rounded text-[10px] font-semibold cursor-pointer transition-colors"
              style={
                restMode === 'url'
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              URL Avulsa
            </button>
          </div>

          {restMode === 'connection' ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                  Conexão de API
                </label>
                {onOpenApiConnections && (
                  <button
                    type="button"
                    onClick={onOpenApiConnections}
                    className="text-[10px] font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    Gerenciar APIs
                  </button>
                )}
              </div>
              {apiConnections.length === 0 ? (
                <div
                  className="p-2.5 rounded-lg border text-[11px] flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-secondary)',
                  }}
                >
                  <span>Nenhuma conexão salva ainda.</span>
                  {onOpenApiConnections && (
                    <button
                      type="button"
                      onClick={onOpenApiConnections}
                      className="px-2 py-1 rounded text-[10px] font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--studio-primary)' }}
                    >
                      Criar Conexão
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <select
                    value={apiConnectionId}
                    onChange={(e) => setApiConnectionId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    {apiConnections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.baseUrl})
                      </option>
                    ))}
                  </select>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                      Path Relativo (GET)
                    </label>
                    <input
                      type="text"
                      value={relativePath}
                      onChange={(e) => setRelativePath(e.target.value)}
                      placeholder="/products?limit=5"
                      className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                    {selectedConnection && (
                      <span
                        className="text-[10px] font-mono truncate"
                        style={{ color: 'var(--studio-text-muted)' }}
                      >
                        {joinBaseAndPath(selectedConnection.baseUrl, relativePath)}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Endpoint URL (GET)
              </label>
              <input
                type="url"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                placeholder="https://api.exemplo.com/items"
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Caminho JSON
              </label>
              <input
                type="text"
                value={responsePath}
                onChange={(e) => setResponsePath(e.target.value)}
                placeholder="ex: data.items"
                className="px-2 py-1 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Limite
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={restLimit}
                onChange={(e) => setRestLimit(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>

          {restStatus && (
            <div
              className="px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2"
              style={{
                backgroundColor:
                  restStatus.status === 'error'
                    ? 'var(--studio-danger-soft)'
                    : 'var(--studio-accent-soft)',
                color:
                  restStatus.status === 'error'
                    ? 'var(--studio-danger)'
                    : 'var(--studio-accent-text)',
              }}
            >
              <span className="truncate">
                {restStatus.status === 'loading' && 'Buscando dados...'}
                {restStatus.status === 'success' && 'Dados carregados com sucesso'}
                {restStatus.status === 'error' && `Erro: ${restStatus.error}`}
              </span>
              {onRefreshRest && (
                <button
                  type="button"
                  onClick={() =>
                    onRefreshRest(
                      restMode === 'connection'
                        ? {
                            sourceType: 'rest-api',
                            endpointUrl: selectedConnection
                              ? joinBaseAndPath(selectedConnection.baseUrl, relativePath)
                              : '',
                            apiConnectionId,
                            relativePath: relativePath.trim(),
                            method: 'GET',
                            responsePath: responsePath.trim() || undefined,
                            limit: restLimit,
                          }
                        : {
                            sourceType: 'rest-api',
                            endpointUrl: endpointUrl.trim(),
                            method: 'GET',
                            responsePath: responsePath.trim() || undefined,
                            limit: restLimit,
                          }
                    )
                  }
                  className="p-0.5 rounded cursor-pointer"
                  title="Testar agora"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional Field Mapping Rules */}
      <div
        className="pt-2 border-t flex flex-col gap-2"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
            Mapeamento de Campos (Opcional)
          </span>
          <button
            type="button"
            onClick={() =>
              setMappings([
                ...mappings,
                { targetKey: 'name', sourcePath: 'title' },
              ])
            }
            className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            <Plus className="w-3 h-3" />
            Regra
          </button>
        </div>

        {mappings.map((rule, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={rule.targetKey}
              onChange={(e) => {
                const next = [...mappings];
                next[idx] = { ...rule, targetKey: e.target.value };
                setMappings(next);
              }}
              placeholder="prop (ex: name)"
              className="w-1/2 px-2 py-1 rounded border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
            <span className="text-[10px]" style={{ color: 'var(--studio-text-muted)' }}>
              ←
            </span>
            <input
              type="text"
              value={rule.sourcePath}
              onChange={(e) => {
                const next = [...mappings];
                next[idx] = { ...rule, sourcePath: e.target.value };
                setMappings(next);
              }}
              placeholder="origem (ex: title)"
              className="w-1/2 px-2 py-1 rounded border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
            <button
              type="button"
              onClick={() => setMappings(mappings.filter((_, i) => i !== idx))}
              className="p-1 cursor-pointer"
              style={{ color: 'var(--studio-danger)' }}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 pt-1">
        {binding ? (
          <button
            type="button"
            onClick={() => {
              onSave(null);
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-danger)',
            }}
          >
            <Unlink className="w-3 h-3" />
            <span>Desvincular</span>
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={handleApply}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
          style={{ backgroundColor: 'var(--studio-primary)' }}
        >
          <Check className="w-3 h-3" />
          <span>Vincular Loader</span>
        </button>
      </div>
    </div>
  );
};
