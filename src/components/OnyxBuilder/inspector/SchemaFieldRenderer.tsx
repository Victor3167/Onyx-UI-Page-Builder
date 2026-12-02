import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { ArraySchemaField, SchemaField } from '../registry/schemaTypes';
import { deepClone, generateBuilderId } from '../store/types';
import { useOptionalBuilder } from '../store/BuilderContext';
import type { PropLoaderBinding, RestLoaderCacheEntry } from '../loaders/types';
import { LoaderBindingPopover } from '../loaders/LoaderBindingPopover';
import { RadiusPickerControl } from '../panels/RadiusPickerControl';
import {
  ICON_CATALOG_LIST,
  ICON_CATALOG_MAP,
  getIconByName,
} from '../utils/iconCatalog';

const DEFAULT_COLOR_SWATCHES = [
  '#16A34A',
  '#065F46',
  '#FFFFFF',
  '#F9FAFB',
  '#111827',
  '#09090B',
  '#2563EB',
  '#E11D48',
] as const;

interface SchemaFieldRendererProps {
  field: SchemaField;
  value: unknown;
  onChange: (nextValue: unknown) => void;
  focusedFieldKey?: string | null;
  focusNonce?: number;
  level?: number;
  loaderBinding?: PropLoaderBinding;
  onChangeLoader?: (binding: PropLoaderBinding | null) => void;
  onRefreshLoader?: () => void;
  loaderStatus?: RestLoaderCacheEntry;
}

function getSafeString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return fallback;
}

function getSafeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function getArrayItemTitle(
  item: unknown,
  labelKey: string | undefined,
  index: number
): string {
  if (typeof item === 'string') return item || `Item ${index + 1}`;
  if (typeof item === 'number') return String(item);
  if (typeof item === 'object' && item !== null) {
    const rec = item as Record<string, unknown>;
    if (labelKey && typeof rec[labelKey] === 'string' && rec[labelKey]) {
      return String(rec[labelKey]);
    }
    const candidate = rec.title ?? rec.name ?? rec.text ?? rec.label;
    if (typeof candidate === 'string' && candidate) return candidate;
  }
  return `Item ${index + 1}`;
}

const ArrayFieldEditor = ({
  field,
  value,
  onChange,
  level,
}: {
  field: ArraySchemaField;
  value: unknown;
  onChange: (nextValue: unknown) => void;
  level: number;
}) => {
  const items = Array.isArray(value) ? value : [];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(
    field.key === 'features' && items.length > 0 ? 0 : null
  );

  const handleAddItem = () => {
    const cloned = deepClone(field.defaultItem);
    if (typeof cloned === 'object' && cloned !== null && !Array.isArray(cloned)) {
      const rec = cloned as Record<string, unknown>;
      if ('id' in rec) {
        rec.id = generateBuilderId('item');
      }
    }
    const next = [...items, cloned];
    onChange(next);
    setExpandedIndex(next.length - 1);
  };

  const handleRemoveItem = (index: number) => {
    const next = [...items];
    next.splice(index, 1);
    onChange(next);
    if (expandedIndex === index) setExpandedIndex(null);
    else if (expandedIndex !== null && expandedIndex > index) {
      setExpandedIndex(expandedIndex - 1);
    }
  };

  const handleMoveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    onChange(next);
    setExpandedIndex(target);
  };

  const handleUpdateItem = (index: number, nextItem: unknown) => {
    const next = [...items];
    next[index] = nextItem;
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label
          className="text-xs font-semibold"
          style={{ color: 'var(--studio-text-primary)' }}
        >
          {field.label}
        </label>
        <span
          className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
          style={{
            backgroundColor: 'var(--studio-accent-soft)',
            color: 'var(--studio-accent-text)',
          }}
        >
          {items.length}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {items.map((item, index) => {
          const isExpanded = expandedIndex === index;
          const itemLabel = getArrayItemTitle(item, field.itemLabelKey, index);

          return (
            <div
              key={`${field.key}-${index}`}
              className="rounded-xl border overflow-hidden transition-colors"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: isExpanded ? 'var(--studio-accent)' : 'var(--studio-border)',
              }}
            >
              <div
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
                className="flex items-center justify-between gap-1 px-2.5 py-2 cursor-pointer"
                style={{ backgroundColor: 'var(--studio-surface-subtle)' }}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {isExpanded ? (
                    <ChevronDown
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    />
                  ) : (
                    <ChevronRight
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    />
                  )}
                  {typeof item === 'object' &&
                    item !== null &&
                    typeof (item as Record<string, unknown>).icon === 'string' &&
                    ICON_CATALOG_MAP[
                      String((item as Record<string, unknown>).icon)
                    ] &&
                    React.createElement(
                      ICON_CATALOG_MAP[
                        String((item as Record<string, unknown>).icon)
                      ],
                      {
                        className: 'w-3.5 h-3.5 shrink-0',
                        style: { color: 'var(--studio-accent)' },
                      }
                    )}
                  <span
                    className="text-xs font-medium truncate"
                    style={{ color: 'var(--studio-text-primary)' }}
                  >
                    {itemLabel}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveItem(index, -1);
                    }}
                    className="p-1 rounded disabled:opacity-25 cursor-pointer"
                    style={{ color: 'var(--studio-text-secondary)' }}
                    title="Subir item"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveItem(index, 1);
                    }}
                    className="p-1 rounded disabled:opacity-25 cursor-pointer"
                    style={{ color: 'var(--studio-text-secondary)' }}
                    title="Descer item"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveItem(index);
                    }}
                    className="p-1 rounded cursor-pointer"
                    style={{ color: 'var(--studio-danger)' }}
                    title="Remover item"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div
                  className="p-3 border-t flex flex-col gap-3"
                  style={{ borderColor: 'var(--studio-border)' }}
                >
                  {Array.isArray(field.itemSchema) ? (
                    (field.itemSchema as readonly SchemaField[]).map((subField) => {
                      const rec =
                        typeof item === 'object' && item !== null
                          ? (item as Record<string, unknown>)
                          : {};
                      return (
                        <SchemaFieldRenderer
                          key={subField.key}
                          field={subField}
                          value={rec[subField.key]}
                          onChange={(nextSubVal) =>
                            handleUpdateItem(index, {
                              ...rec,
                              [subField.key]: nextSubVal,
                            })
                          }
                          level={level + 1}
                        />
                      );
                    })
                  ) : (
                    <SchemaFieldRenderer
                      field={field.itemSchema as SchemaField}
                      value={item}
                      onChange={(nextVal) => handleUpdateItem(index, nextVal)}
                      level={level + 1}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleAddItem}
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border border-dashed text-xs font-semibold transition-colors cursor-pointer"
          style={{
            borderColor: 'var(--studio-accent)',
            color: 'var(--studio-accent-text)',
            backgroundColor: 'var(--studio-accent-soft)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Adicionar item</span>
        </button>
      </div>
    </div>
  );
};

const IconPickerField = ({
  field,
  value,
  onChange,
}: {
  field: SchemaField;
  value: unknown;
  onChange: (nextVal: string) => void;
}) => {
  const [search, setSearch] = useState('');
  const currentValue =
    typeof value === 'string' && value ? value : 'Sparkles';
  const ActiveIcon = getIconByName(currentValue);

  const filtered = ICON_CATALOG_LIST.filter((entry) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.label.toLowerCase().includes(q) ||
      entry.value.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label
          className="text-xs font-medium"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          {field.label}
        </label>
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--studio-accent-soft)',
            color: 'var(--studio-accent-text)',
          }}
        >
          <ActiveIcon className="w-3 h-3" />
          <span>{currentValue}</span>
        </span>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar ícone (ex: frete, zap, gift...)"
        className="w-full px-2.5 py-1.5 rounded-lg border text-[11px] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      />

      <div
        className="grid grid-cols-5 gap-1.5 p-2 rounded-xl border max-h-44 overflow-y-auto studio-scrollbar"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
        }}
      >
        {filtered.map((entry) => {
          const IconComp = entry.icon;
          const isSelected = currentValue === entry.value;
          return (
            <button
              key={entry.value}
              type="button"
              onClick={() => onChange(entry.value)}
              title={entry.label}
              className="flex flex-col items-center justify-center p-2 rounded-lg border transition-all cursor-pointer"
              style={
                isSelected
                  ? {
                      backgroundColor: '#DCFCE7',
                      borderColor: '#16A34A',
                      color: '#065F46',
                    }
                  : {
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-secondary)',
                    }
              }
            >
              <IconComp className="w-4 h-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SchemaFieldRenderer = ({
  field,
  value,
  onChange,
  focusedFieldKey,
  focusNonce,
  level = 0,
  loaderBinding,
  onChangeLoader,
  onRefreshLoader,
  loaderStatus,
}: SchemaFieldRendererProps) => {
  const ctx = useOptionalBuilder();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [isLoaderOpen, setIsLoaderOpen] = useState(false);

  useEffect(() => {
    if (!focusedFieldKey || focusedFieldKey !== field.key || !containerRef.current) {
      return;
    }

    containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsHighlighted(true);

    const focusable = containerRef.current.querySelector<HTMLElement>(
      'input, textarea, select'
    );
    if (focusable) {
      focusable.focus();
    }

    const timer = window.setTimeout(() => setIsHighlighted(false), 1600);
    return () => window.clearTimeout(timer);
  }, [focusedFieldKey, focusNonce, field.key]);

  const wrapperClass = `flex flex-col gap-1.5 rounded-lg transition-all ${
    isHighlighted ? 'ring-2 ring-[#16A34A] p-1.5 -m-1.5' : ''
  }`;

  const supportsLoader = Boolean(onChangeLoader && level === 0 && field.tab === 'content');

  const loaderCollectionName =
    loaderBinding?.sourceType === 'collection' && ctx
      ? ctx.collections.find((c) => c.id === loaderBinding.collectionId)?.name ??
        'Coleção'
      : null;

  const renderLoaderHeaderControls = () => {
    if (!supportsLoader) return null;
    return (
      <div className="flex items-center gap-1 shrink-0">
        {loaderBinding && loaderBinding.sourceType === 'rest-api' && onRefreshLoader && (
          <button
            type="button"
            onClick={onRefreshLoader}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--studio-accent-text)' }}
            title="Recarregar API REST"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsLoaderOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer"
          style={
            loaderBinding
              ? {
                  backgroundColor: '#DCFCE7',
                  color: '#15803D',
                  border: '1px solid #16A34A',
                }
              : {
                  backgroundColor: 'var(--studio-surface-subtle)',
                  color: 'var(--studio-text-secondary)',
                  border: '1px solid var(--studio-border)',
                }
          }
          title={
            loaderBinding
              ? 'Propriedade vinculada a um Data Loader dinâmico'
              : 'Vincular propriedade a um Data Loader'
          }
        >
          <Zap className="w-2.5 h-2.5" />
          <span>
            {loaderBinding
              ? loaderBinding.sourceType === 'collection'
                ? `${loaderCollectionName} (${loaderBinding.limit})`
                : 'API REST'
              : 'Loader'}
          </span>
        </button>
      </div>
    );
  };

  const renderLabel = () => (
    <div className="flex items-center justify-between gap-2">
      <label
        className="text-xs font-medium"
        style={{ color: 'var(--studio-text-secondary)' }}
      >
        {field.label}
      </label>
      {renderLoaderHeaderControls()}
    </div>
  );

  const renderLoaderPopover = () =>
    isLoaderOpen && onChangeLoader && ctx ? (
      <LoaderBindingPopover
        field={field}
        binding={loaderBinding}
        collections={ctx.collections}
        apiConnections={ctx.apiConnections}
        restStatus={loaderStatus}
        onSave={onChangeLoader}
        onRefreshRest={onRefreshLoader ? () => onRefreshLoader() : undefined}
        onOpenApiConnections={() => {
          setIsLoaderOpen(false);
          ctx.setIsApiConnectionsModalOpen(true);
        }}
        onClose={() => setIsLoaderOpen(false)}
      />
    ) : null;

  const renderDescription = () => (
    <>
      {loaderBinding && (
        <div
          className="px-2.5 py-1 rounded-md text-[10px] font-medium flex items-center gap-1.5"
          style={{
            backgroundColor: '#DCFCE7',
            color: '#065F46',
          }}
        >
          <Zap className="w-3 h-3 shrink-0" />
          <span className="truncate">
            Dinâmico via{' '}
            {loaderBinding.sourceType === 'collection'
              ? `Coleção ${loaderCollectionName}`
              : loaderBinding.apiConnectionId
              ? `${
                  ctx?.apiConnections.find(
                    (c) => c.id === loaderBinding.apiConnectionId
                  )?.name ?? 'API Salva'
                }${loaderBinding.relativePath ? ` (${loaderBinding.relativePath})` : ''}`
              : loaderBinding.endpointUrl}
            {' · '}valor abaixo atua como fallback
          </span>
        </div>
      )}
      {renderLoaderPopover()}
      {field.description ? (
        <p className="text-[11px] leading-snug" style={{ color: 'var(--studio-text-muted)' }}>
          {field.description}
        </p>
      ) : null}
    </>
  );

  switch (field.type) {
    case 'text': {
      const strVal = getSafeString(value, getSafeString(field.defaultValue));
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          {renderLabel()}
          <input
            type="text"
            value={strVal}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 transition-all"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
          {field.allowPagePicker && ctx && ctx.pages.length > 0 && (
            <select
              value={ctx.pages.some((p) => p.slug === strVal) ? strVal : ''}
              onChange={(e) => {
                if (e.target.value) onChange(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border text-[11px] focus:outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-secondary)',
              }}
            >
              <option value="">↳ Vincular a uma página do CMS...</option>
              {ctx.pages
                .filter((p) => p.kind === 'static')
                .map((page) => (
                  <option key={page.id} value={page.slug}>
                    {page.title} ({page.slug})
                  </option>
                ))}
            </select>
          )}
          {renderDescription()}
        </div>
      );
    }

    case 'textarea': {
      const strVal = getSafeString(value, getSafeString(field.defaultValue));
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          {renderLabel()}
          <textarea
            value={strVal}
            placeholder={field.placeholder}
            rows={3}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 transition-all resize-y min-h-[68px]"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
          {renderDescription()}
        </div>
      );
    }

    case 'image': {
      const strVal = getSafeString(value);
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          <div className="flex items-center justify-between gap-2">
            <label
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              {field.label}
            </label>
            <div className="flex items-center gap-1.5">
              {renderLoaderHeaderControls()}
              {ctx && (
                <button
                  type="button"
                  onClick={() => ctx.openMediaPicker((asset) => onChange(asset.url))}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <FolderOpen className="w-3 h-3" />
                  <span>Biblioteca</span>
                </button>
              )}
            </div>
          </div>
          <div
            className="rounded-xl border p-2 flex flex-col gap-2"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            {strVal ? (
              <div className="relative rounded-lg overflow-hidden border" style={{ borderColor: 'var(--studio-border)' }}>
                <img
                  src={strVal}
                  alt={field.label}
                  className="w-full h-24 object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChange('')}
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  title="Remover imagem"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div
                className="h-16 rounded-lg border border-dashed flex items-center justify-center gap-1.5 text-[11px]"
                style={{
                  borderColor: 'var(--studio-border-strong)',
                  color: 'var(--studio-text-muted)',
                }}
              >
                <ImageIcon className="w-4 h-4" />
                <span>Sem imagem</span>
              </div>
            )}
            <input
              type="text"
              value={strVal}
              placeholder={field.placeholder || 'https://...'}
              onChange={(e) => onChange(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            />
          </div>
          {renderDescription()}
        </div>
      );
    }

    case 'color': {
      const strVal = getSafeString(value);
      const pickerVal = /^#[0-9a-fA-F]{6}$/.test(strVal) ? strVal : '#16A34A';
      const swatches = field.swatches ?? DEFAULT_COLOR_SWATCHES;
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          <div className="flex items-center justify-between">
            <label
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              {field.label}
            </label>
            {strVal && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-[10px] hover:underline cursor-pointer"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Limpar
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={pickerVal}
              onChange={(e) => onChange(e.target.value)}
              className="w-8 h-8 rounded-lg border p-0.5 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
            <input
              type="text"
              value={strVal}
              placeholder={field.placeholder || 'Automático'}
              onChange={(e) => onChange(e.target.value || undefined)}
              className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {swatches.map((hex) => (
              <button
                key={`${field.key}-${hex}`}
                type="button"
                onClick={() => onChange(hex)}
                className="w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110"
                style={{
                  backgroundColor: hex,
                  borderColor:
                    strVal.toLowerCase() === hex.toLowerCase()
                      ? '#16A34A'
                      : 'var(--studio-border)',
                }}
                title={hex}
              />
            ))}
          </div>
          {renderDescription()}
        </div>
      );
    }

    case 'radius': {
      const strVal = getSafeString(value);
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          <RadiusPickerControl
            label={field.label}
            description={field.description}
            value={strVal}
            allowInherit={field.allowInherit ?? true}
            compact
            onChange={(nextVal) => onChange(nextVal || undefined)}
          />
          {renderDescription()}
        </div>
      );
    }

    case 'icon': {
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          <IconPickerField
            field={field}
            value={value}
            onChange={(nextVal) => onChange(nextVal)}
          />
          {renderDescription()}
        </div>
      );
    }

    case 'select': {
      const resolvedOptions =
        field.dynamicOptions === 'collections' && ctx
          ? ctx.collections.map((c) => ({ label: c.name, value: c.id }))
          : field.dynamicOptions === 'pages' && ctx
          ? ctx.pages
              .filter((p) => p.kind === 'static')
              .map((p) => ({ label: `${p.title} (${p.slug})`, value: p.slug }))
          : field.options;

      // Handle non-string function icons passed via legacy initialBlocks safely
      const rawStr =
        typeof value === 'string' || typeof value === 'number'
          ? String(value)
          : String(resolvedOptions[0]?.value ?? '');
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          {renderLabel()}
          <select
            value={rawStr}
            onChange={(e) => {
              const raw = e.target.value;
              onChange(field.valueType === 'number' ? Number(raw) : raw);
            }}
            className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {resolvedOptions.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
          {renderDescription()}
        </div>
      );
    }

    case 'boolean': {
      const checked = Boolean(value);
      return (
        <div
          ref={containerRef}
          data-schema-field={field.key}
          className={`flex items-center justify-between gap-3 py-1 rounded-lg ${
            isHighlighted ? 'ring-2 ring-[#16A34A] px-1.5' : ''
          }`}
        >
          <div className="flex flex-col">
            <label
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-primary)' }}
            >
              {field.label}
            </label>
            {renderDescription()}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className="w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: checked ? '#16A34A' : 'var(--studio-border-strong)',
            }}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                checked ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      );
    }

    case 'number': {
      const numVal = getSafeNumber(value, getSafeNumber(field.defaultValue, 0));
      const hasRange =
        typeof field.min === 'number' && typeof field.max === 'number';
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          <div className="flex items-center justify-between gap-2">
            <label
              className="text-xs font-medium"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              {field.label}
            </label>
            <input
              type="number"
              min={field.min}
              max={field.max}
              step={field.step}
              value={numVal}
              onChange={(e) => onChange(Number(e.target.value))}
              className="w-20 px-2 py-1 rounded-lg border text-xs font-mono text-right focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            />
          </div>
          {hasRange && (
            <input
              type="range"
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              value={numVal}
              onChange={(e) => onChange(Number(e.target.value))}
              className="w-full accent-[#16A34A] cursor-pointer"
            />
          )}
          {renderDescription()}
        </div>
      );
    }

    case 'array':
      return (
        <div ref={containerRef} data-schema-field={field.key} className={wrapperClass}>
          {supportsLoader && (
            <div className="flex items-center justify-end -mb-1">
              {renderLoaderHeaderControls()}
            </div>
          )}
          <ArrayFieldEditor
            field={field}
            value={value}
            onChange={onChange}
            level={level}
          />
          {renderDescription()}
        </div>
      );

    case 'object': {
      const rec =
        typeof value === 'object' && value !== null && !Array.isArray(value)
          ? (value as Record<string, unknown>)
          : {};
      return (
        <div
          ref={containerRef}
          data-schema-field={field.key}
          className="p-3 rounded-xl border flex flex-col gap-3"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <span
            className="text-xs font-semibold"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            {field.label}
          </span>
          {field.fields.map((subField) => (
            <SchemaFieldRenderer
              key={subField.key}
              field={subField}
              value={rec[subField.key]}
              onChange={(nextSub) =>
                onChange({
                  ...rec,
                  [subField.key]: nextSub,
                })
              }
              level={level + 1}
            />
          ))}
        </div>
      );
    }
  }
};
