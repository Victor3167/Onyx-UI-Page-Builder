import React, { useState } from 'react';
import {
  FlaskConical,
  Globe,
  LayoutTemplate,
  Link2,
  Paintbrush,
  Plus,
  Scale,
  Sliders,
  Trash2,
  Type,
  Unlink,
  X,
} from 'lucide-react';
import type { BlockData } from 'onyx-ui-components';
import { useOptionalBuilder } from './store/BuilderContext';
import type {
  BlockWrapperStyle,
  BuilderBlock,
  InspectorTab,
} from './store/types';
import {
  getBlockSchema,
  GLOBAL_FOOTER_SCHEMA,
  GLOBAL_HEADER_SCHEMA,
} from './registry/blockRegistry';
import type { SchemaField } from './registry/schemaTypes';
import { SchemaFieldRenderer } from './inspector/SchemaFieldRenderer';
import { buildRestLoaderCacheKey } from './loaders/loaderEngine';

const WRAPPER_STYLE_SCHEMA: readonly SchemaField[] = [
  {
    key: 'backgroundColor',
    label: 'Cor de Fundo da Seção',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'textColor',
    label: 'Cor de Texto da Seção',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'maxWidth',
    label: 'Largura Máxima do Conteúdo',
    type: 'select',
    tab: 'style',
    options: [
      { label: 'Largura Total (Full)', value: 'full' },
      { label: 'Container 7XL (1280px)', value: '7xl' },
      { label: 'Container 6XL (1152px)', value: '6xl' },
      { label: 'Container 5XL (1024px)', value: '5xl' },
    ],
  },
  {
    key: 'paddingY',
    label: 'Espaçamento Vertical (px)',
    type: 'number',
    tab: 'style',
    min: 0,
    max: 160,
    step: 4,
    defaultValue: 0,
  },
  {
    key: 'paddingX',
    label: 'Espaçamento Horizontal (px)',
    type: 'number',
    tab: 'style',
    min: 0,
    max: 96,
    step: 4,
    defaultValue: 0,
  },
];

const BLOCK_META_SCHEMA: readonly SchemaField[] = [
  {
    key: 'customLabel',
    label: 'Nome na Árvore de Camadas',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Ex: Hero Principal da Home',
  },
  {
    key: 'anchorId',
    label: 'ID Âncora (#id)',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Ex: ofertas-verao',
    description: 'Permite rolar diretamente para esta seção via links #id.',
  },
  {
    key: 'hidden',
    label: 'Ocultar Seção na Página',
    type: 'boolean',
    tab: 'advanced',
    description: 'Seções ocultas não são exibidas no Preview nem exportadas.',
  },
];

export interface BuilderSidebarProps {
  selectedBlock?: BlockData | null;
  onUpdateBlock?: (id: string, newProps: Record<string, unknown>) => void;
  onClose?: () => void;
}

const INSPECTOR_TABS: readonly {
  id: InspectorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'content', label: 'Conteúdo', icon: Type },
  { id: 'style', label: 'Estilo', icon: Paintbrush },
  { id: 'advanced', label: 'Avançado', icon: Sliders },
];

export const BuilderSidebar = ({
  selectedBlock: propSelectedBlock,
  onUpdateBlock: propUpdateBlock,
  onClose: propOnClose,
}: BuilderSidebarProps) => {
  const ctx = useOptionalBuilder();
  const [fallbackTab, setFallbackTab] = useState<InspectorTab>('content');

  const selectedBlock: BuilderBlock | null = ctx
    ? ctx.selectedBlock
    : propSelectedBlock
    ? {
        id: propSelectedBlock.id,
        type: propSelectedBlock.type,
        props: (propSelectedBlock.props as Record<string, unknown>) ?? {},
      }
    : null;

  const activeTab = ctx ? ctx.inspectorTab : fallbackTab;
  const setActiveTab = ctx ? ctx.setInspectorTab : setFallbackTab;
  const onClose =
    propOnClose ??
    (() => {
      ctx?.setActiveBlockId(null);
      ctx?.setActiveGlobalSlot(null);
    });

  // Global Header / Footer Slot Inspector Mode
  if (ctx?.activeGlobalSlot) {
    const isHeader = ctx.activeGlobalSlot === 'header';
    const slotObj = isHeader ? ctx.globalHeader : ctx.globalFooter;
    const globalSchema = isHeader ? GLOBAL_HEADER_SCHEMA : GLOBAL_FOOTER_SCHEMA;
    const slotFields = globalSchema.filter((f) => f.tab === activeTab);

    return (
      <aside
        className="w-[332px] h-full border-l flex flex-col"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      >
        <div
          className="flex flex-col border-b"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
                <h3 className="text-sm font-semibold truncate">
                  {isHeader ? 'Header Global' : 'Footer Global'}
                </h3>
              </div>
              <p
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                {isHeader ? 'OnyxNavbar' : 'OnyxFooter'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: 'var(--studio-text-secondary)' }}
              title="Fechar inspetor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="mx-3 mb-2.5 px-3 py-2 rounded-xl border text-[11px]"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
              color: 'var(--studio-accent-text)',
            }}
          >
            Layout Global · Alterações sincronizam em todas as páginas do site.
          </div>

          <div className="grid grid-cols-3 px-3 gap-1">
            {INSPECTOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="flex items-center justify-center gap-1.5 text-xs font-medium py-2 border-b-2 transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          borderColor: 'var(--studio-accent)',
                          color: 'var(--studio-accent-text)',
                        }
                      : {
                          borderColor: 'transparent',
                          color: 'var(--studio-text-secondary)',
                        }
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-4">
          {activeTab === 'advanced' && (
            <SchemaFieldRenderer
              field={{
                key: 'enabled',
                label: `Ativar ${isHeader ? 'Header' : 'Footer'} Global no Projeto`,
                type: 'boolean',
                tab: 'advanced',
              }}
              value={slotObj.enabled}
              onChange={(val) =>
                ctx.updateGlobalSlot(ctx.activeGlobalSlot!, {
                  enabled: Boolean(val),
                })
              }
            />
          )}

          {slotFields.length === 0 && activeTab !== 'advanced' ? (
            <p
              className="text-xs text-center py-8"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Nenhum ajuste nesta aba para este layout global.
            </p>
          ) : (
            slotFields.map((field) => (
              <SchemaFieldRenderer
                key={field.key}
                field={field}
                value={slotObj.props[field.key]}
                onChange={(val) =>
                  ctx.updateGlobalSlot(ctx.activeGlobalSlot!, {
                    props: { ...slotObj.props, [field.key]: val },
                  })
                }
              />
            ))
          )}
        </div>
      </aside>
    );
  }

  if (!selectedBlock) {
    return (
      <div
        className="w-[332px] h-full border-l p-6 flex flex-col items-center justify-center text-center"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-secondary)',
        }}
      >
        <LayoutTemplate className="w-10 h-10 mb-3 opacity-30" />
        <p className="text-xs font-medium">
          Selecione um bloco no canvas para editar suas propriedades.
        </p>
      </div>
    );
  }

  const schema = getBlockSchema(selectedBlock.type);
  const props = selectedBlock.props || {};
  const wrapperStyle: BlockWrapperStyle = selectedBlock.wrapperStyle ?? {};

  const linkedSymbol =
    selectedBlock.symbolId && ctx
      ? ctx.symbols.find((s) => s.id === selectedBlock.symbolId) ?? null
      : null;
  const linkedInstanceCount =
    selectedBlock.symbolId && ctx
      ? ctx.blocks.filter((b) => b.symbolId === selectedBlock.symbolId).length
      : 0;

  const handlePropChange = (key: string, value: unknown) => {
    const nextProps = { ...props, [key]: value };
    if (ctx) {
      ctx.updateBlockProps(
        selectedBlock.id,
        nextProps,
        `inspector:${selectedBlock.id}:${key}`
      );
    } else {
      propUpdateBlock?.(selectedBlock.id, nextProps);
    }
  };

  const handleWrapperStyleChange = (key: string, value: unknown) => {
    if (!ctx) return;
    const nextWrapper: BlockWrapperStyle = {
      ...wrapperStyle,
      [key]: value,
    };
    ctx.updateBlockMeta(
      selectedBlock.id,
      { wrapperStyle: nextWrapper },
      `wrapper:${selectedBlock.id}:${key}`
    );
  };

  const handleMetaChange = (key: string, value: unknown) => {
    if (!ctx) return;
    if (key === 'customLabel') {
      ctx.updateBlockMeta(
        selectedBlock.id,
        { customLabel: typeof value === 'string' ? value : '' },
        `meta:${selectedBlock.id}:label`
      );
    } else if (key === 'hidden') {
      ctx.updateBlockMeta(selectedBlock.id, { hidden: Boolean(value) });
    } else if (key === 'anchorId') {
      ctx.updateBlockMeta(
        selectedBlock.id,
        {
          wrapperStyle: {
            ...wrapperStyle,
            anchorId: typeof value === 'string' ? value : undefined,
          },
        },
        `meta:${selectedBlock.id}:anchor`
      );
    }
  };

  const contentFields = schema.fields.filter((f) => f.tab === 'content');
  const styleFields = schema.fields.filter((f) => f.tab === 'style');
  const advancedFields = schema.fields.filter((f) => f.tab === 'advanced');

  const knownKeys = new Set(schema.fields.map((f) => f.key));
  const extraProps = Object.entries(props).filter(
    ([key, val]) => !knownKeys.has(key) && typeof val === 'string'
  );

  const focusedFieldKey =
    ctx?.focusedFieldRequest?.blockId === selectedBlock.id
      ? ctx.focusedFieldRequest.fieldKey
      : null;
  const focusNonce = ctx?.focusedFieldRequest?.nonce;

  return (
    <aside
      className="w-[332px] h-full border-l flex flex-col"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Inspector Header */}
      <div
        className="flex flex-col border-b"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">
              {selectedBlock.customLabel || schema.label}
            </h3>
            <p
              className="text-[11px] font-medium"
              style={{ color: 'var(--studio-accent-text)' }}
            >
              {selectedBlock.type}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Fechar inspetor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Linked Symbol Banner */}
        {selectedBlock.symbolId && ctx && (
          <div
            className="mx-3 mb-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Link2
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--studio-accent-text)' }}
              />
              <div className="min-w-0">
                <p
                  className="text-[11px] font-semibold truncate"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  {linkedSymbol ? linkedSymbol.name : 'Símbolo Vinculado'}
                </p>
                <p
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Sincronizado em {linkedInstanceCount} instância(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => ctx.detachSymbol(selectedBlock.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
              title="Desvincular instância"
            >
              <Unlink className="w-3 h-3" />
              <span>Desvincular</span>
            </button>
          </div>
        )}

        {/* 3 Schema Tabs: Conteúdo | Estilo | Avançado */}
        <div className="grid grid-cols-3 px-3 gap-1">
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center justify-center gap-1.5 text-xs font-medium py-2 border-b-2 transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        borderColor: 'var(--studio-accent)',
                        color: 'var(--studio-accent-text)',
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Schema Fields Body */}
      <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-4">
        {activeTab === 'content' && (
          <>
            {contentFields.length === 0 ? (
              <p
                className="text-xs text-center py-8"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Este bloco não possui campos de conteúdo.
              </p>
            ) : (
              contentFields.map((field) => {
                const loaderBinding = selectedBlock.loaders?.[field.key];
                const loaderStatus =
                  loaderBinding?.sourceType === 'rest-api' && ctx
                    ? ctx.restLoaderCache[buildRestLoaderCacheKey(loaderBinding)]
                    : undefined;
                return (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={props[field.key]}
                    onChange={(val) => handlePropChange(field.key, val)}
                    focusedFieldKey={focusedFieldKey}
                    focusNonce={focusNonce}
                    loaderBinding={loaderBinding}
                    onChangeLoader={
                      ctx
                        ? (binding) =>
                            ctx.updateBlockLoader(
                              selectedBlock.id,
                              field.key,
                              binding
                            )
                        : undefined
                    }
                    onRefreshLoader={
                      loaderBinding?.sourceType === 'rest-api' && ctx
                        ? () => void ctx.refreshRestLoader(loaderBinding)
                        : undefined
                    }
                    loaderStatus={loaderStatus}
                  />
                );
              })
            )}
          </>
        )}

        {activeTab === 'style' && (
          <>
            {styleFields.length > 0 && (
              <div className="flex flex-col gap-4">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Aparência do Bloco
                </span>
                {styleFields.map((field) => (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={props[field.key]}
                    onChange={(val) => handlePropChange(field.key, val)}
                    focusedFieldKey={focusedFieldKey}
                    focusNonce={focusNonce}
                  />
                ))}
              </div>
            )}

            {ctx && (
              <div
                className="flex flex-col gap-4 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Container da Seção
                </span>
                {WRAPPER_STYLE_SCHEMA.map((field) => (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={
                      wrapperStyle[field.key as keyof BlockWrapperStyle]
                    }
                    onChange={(val) => handleWrapperStyleChange(field.key, val)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'advanced' && (
          <>
            {advancedFields.map((field) => (
              <SchemaFieldRenderer
                key={field.key}
                field={field}
                value={props[field.key]}
                onChange={(val) => handlePropChange(field.key, val)}
                focusedFieldKey={focusedFieldKey}
                focusNonce={focusNonce}
              />
            ))}

            {ctx && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Experimento A/B (Variantes)</span>
                  </span>
                  {selectedBlock.variants && selectedBlock.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => ctx.balanceBlockVariants(selectedBlock.id)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--studio-text-secondary)' }}
                      title="Distribuir percentuais igualmente"
                    >
                      <Scale className="w-3 h-3" />
                      Balancear %
                    </button>
                  )}
                </div>

                {!selectedBlock.variants || selectedBlock.variants.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => ctx.enableBlockVariants(selectedBlock.id)}
                    className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Ativar Teste A/B nesta Seção</span>
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    {selectedBlock.variants.map((variant) => {
                      const isVarActive =
                        (selectedBlock.activeVariantId ??
                          selectedBlock.variants?.[0]?.id) === variant.id;
                      return (
                        <div
                          key={variant.id}
                          onClick={() =>
                            ctx.selectBlockVariant(selectedBlock.id, variant.id)
                          }
                          className="p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer"
                          style={{
                            backgroundColor: isVarActive
                              ? 'var(--studio-accent-soft)'
                              : 'var(--studio-surface-subtle)',
                            borderColor: isVarActive
                              ? 'var(--studio-accent)'
                              : 'var(--studio-border)',
                          }}
                        >
                          <input
                            type="text"
                            value={variant.name}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              ctx.updateBlockVariantMeta(
                                selectedBlock.id,
                                variant.id,
                                { name: e.target.value }
                              )
                            }
                            className="flex-1 min-w-0 px-2 py-1 rounded border text-xs font-medium"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={variant.trafficPercent}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                ctx.updateBlockVariantMeta(
                                  selectedBlock.id,
                                  variant.id,
                                  { trafficPercent: Number(e.target.value) }
                                )
                              }
                              className="w-12 px-1.5 py-1 rounded border text-xs font-mono text-right"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                            <span
                              className="text-[11px]"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              %
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ctx.deleteBlockVariant(selectedBlock.id, variant.id);
                            }}
                            className="p-1 rounded cursor-pointer"
                            style={{ color: 'var(--studio-danger)' }}
                            title="Remover variante"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}

                    <div className="flex items-center justify-between text-[11px]">
                      <span style={{ color: 'var(--studio-text-secondary)' }}>
                        Soma do tráfego:{' '}
                        <strong>
                          {selectedBlock.variants.reduce(
                            (acc, v) => acc + v.trafficPercent,
                            0
                          )}
                          %
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => ctx.addBlockVariant(selectedBlock.id)}
                        className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <Plus className="w-3 h-3" />
                        Adicionar Variante
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {ctx && (
              <div
                className="flex flex-col gap-4 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Configurações da Seção
                </span>
                {BLOCK_META_SCHEMA.map((field) => {
                  const val =
                    field.key === 'customLabel'
                      ? selectedBlock.customLabel ?? ''
                      : field.key === 'hidden'
                      ? Boolean(selectedBlock.hidden)
                      : wrapperStyle.anchorId ?? '';
                  return (
                    <SchemaFieldRenderer
                      key={field.key}
                      field={field}
                      value={val}
                      onChange={(nextVal) => handleMetaChange(field.key, nextVal)}
                    />
                  );
                })}
              </div>
            )}

            {extraProps.length > 0 && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Propriedades Legadas / Extras
                </span>
                {extraProps.map(([key, val]) => (
                  <SchemaFieldRenderer
                    key={key}
                    field={{
                      key,
                      label: key,
                      type: 'text',
                      tab: 'advanced',
                    }}
                    value={val}
                    onChange={(nextVal) => handlePropChange(key, nextVal)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
