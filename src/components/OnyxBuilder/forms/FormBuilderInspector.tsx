import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Globe,
  Plus,
  Trash2,
} from 'lucide-react';
import { useOptionalBuilder } from '../store/BuilderContext';
import { joinBaseAndPath } from '../cms/apiConnectionUtils';
import {
  FORM_FIELD_TYPE_OPTIONS,
  createDefaultFormField,
  normalizeFormBuilderProps,
  type FormBuilderConfig,
  type FormFieldConfig,
  type FormFieldType,
} from './formTypes';

interface FormBuilderInspectorProps {
  props: Record<string, unknown>;
  onChange: (nextProps: Record<string, unknown>) => void;
}

export const FormBuilderInspector = ({
  props,
  onChange,
}: FormBuilderInspectorProps) => {
  const ctx = useOptionalBuilder();
  const apiConnections = ctx?.apiConnections ?? [];
  const config = normalizeFormBuilderProps(props);
  const [expandedFieldId, setExpandedFieldId] = useState<string | null>(null);
  const [newFieldType, setNewFieldType] = useState<FormFieldType>('text');
  const [destMode, setDestMode] = useState<'webhook' | 'connection'>(() =>
    config.apiConnectionId ? 'connection' : 'webhook'
  );

  const commit = (next: FormBuilderConfig) => {
    onChange({ ...props, ...next });
  };

  const updateField = (id: string, patch: Partial<FormFieldConfig>) => {
    commit({
      ...config,
      fields: config.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.fields.length) return;
    const arr = [...config.fields];
    const [moved] = arr.splice(idx, 1);
    arr.splice(target, 0, moved);
    commit({ ...config, fields: arr });
  };

  const addField = () => {
    const created = createDefaultFormField(newFieldType);
    commit({ ...config, fields: [...config.fields, created] });
    setExpandedFieldId(created.id);
  };

  const removeField = (id: string) => {
    commit({ ...config, fields: config.fields.filter((f) => f.id !== id) });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          Cabeçalho &amp; Destino do Formulário
        </span>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] opacity-75">Nome interno (Leads CMS)</label>
          <input
            type="text"
            value={config.formName}
            onChange={(e) => commit({ ...config, formName: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] opacity-75">Título</label>
          <input
            type="text"
            value={config.title}
            onChange={(e) => commit({ ...config, title: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] opacity-75">Subtítulo</label>
          <textarea
            rows={2}
            value={config.subtitle}
            onChange={(e) => commit({ ...config, subtitle: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] opacity-75">Texto do Botão</label>
          <input
            type="text"
            value={config.submitLabel}
            onChange={(e) => commit({ ...config, submitLabel: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] opacity-75">Mensagem de Sucesso</label>
          <textarea
            rows={2}
            value={config.successMessage}
            onChange={(e) =>
              commit({ ...config, successMessage: e.target.value })
            }
            className="px-2.5 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        <label
          className="flex items-center justify-between p-2.5 rounded-xl border cursor-pointer"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <span className="text-xs font-medium">Salvar Lead no CMS (IndexedDB)</span>
          <input
            type="checkbox"
            checked={config.saveToCms}
            onChange={(e) =>
              commit({ ...config, saveToCms: e.target.checked })
            }
            className="accent-[#16A34A]"
          />
        </label>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] opacity-75">
              Envio Externo POST (opcional)
            </label>
            {ctx && (
              <button
                type="button"
                onClick={() => ctx.setIsApiConnectionsModalOpen(true)}
                className="inline-flex items-center gap-1 text-[10px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                <Globe className="w-3 h-3" />
                Central de APIs
              </button>
            )}
          </div>

          <div
            className="grid grid-cols-2 gap-1 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setDestMode('webhook');
                commit({ ...config, apiConnectionId: undefined });
              }}
              className="py-1 rounded text-[10px] font-semibold cursor-pointer"
              style={
                destMode === 'webhook'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Webhook Avulso
            </button>
            <button
              type="button"
              onClick={() => {
                setDestMode('connection');
                if (!config.apiConnectionId && apiConnections[0]) {
                  commit({
                    ...config,
                    apiConnectionId: apiConnections[0].id,
                  });
                }
              }}
              className="py-1 rounded text-[10px] font-semibold cursor-pointer"
              style={
                destMode === 'connection'
                  ? {
                      backgroundColor: 'var(--studio-surface)',
                      color: 'var(--studio-accent-text)',
                      boxShadow: 'var(--studio-shadow-sm)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              Conexão Salva ({apiConnections.length})
            </button>
          </div>

          {destMode === 'webhook' ? (
            <input
              type="text"
              value={config.webhookUrl}
              onChange={(e) => commit({ ...config, webhookUrl: e.target.value })}
              placeholder="https://hook.make.com/... ou n8n"
              className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          ) : apiConnections.length === 0 ? (
            <div
              className="p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-secondary)',
              }}
            >
              <span>Nenhuma conexão cadastrada.</span>
              {ctx && (
                <button
                  type="button"
                  onClick={() => ctx.setIsApiConnectionsModalOpen(true)}
                  className="px-2 py-1 rounded text-[10px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  Configurar API
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <select
                value={config.apiConnectionId ?? ''}
                onChange={(e) =>
                  commit({
                    ...config,
                    apiConnectionId: e.target.value || undefined,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="">Selecione uma conexão...</option>
                {apiConnections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.baseUrl})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={config.apiEndpointPath ?? ''}
                onChange={(e) =>
                  commit({ ...config, apiEndpointPath: e.target.value })
                }
                placeholder="Path relativo (ex: /leads)"
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
              {(() => {
                const selected = apiConnections.find(
                  (c) => c.id === config.apiConnectionId
                );
                if (!selected) return null;
                return (
                  <span
                    className="text-[10px] font-mono truncate"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    POST {joinBaseAndPath(selected.baseUrl, config.apiEndpointPath)}
                  </span>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Fields */}
      <div
        className="pt-3 border-t flex flex-col gap-2.5"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          Campos do Formulário ({config.fields.length})
        </span>

        {config.fields.map((field, idx) => {
          const isOpen = expandedFieldId === field.id;
          return (
            <div
              key={field.id}
              className="rounded-xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: isOpen
                  ? 'var(--studio-accent)'
                  : 'var(--studio-border)',
              }}
            >
              <div className="px-2.5 py-2 flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => setExpandedFieldId(isOpen ? null : field.id)}
                  className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="text-xs font-semibold truncate">
                    {field.label}
                  </span>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    className="p-1 rounded hover:bg-black/5 cursor-pointer"
                    title="Subir"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    className="p-1 rounded hover:bg-black/5 cursor-pointer"
                    title="Descer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(field.id)}
                    className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                    title="Remover campo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div
                  className="p-2.5 border-t flex flex-col gap-2"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] opacity-75">Tipo</label>
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateField(field.id, {
                            type: e.target.value as FormFieldType,
                            options:
                              e.target.value === 'select' && !field.options
                                ? ['Opção 1', 'Opção 2']
                                : field.options,
                          })
                        }
                        className="px-2 py-1 rounded border text-xs"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      >
                        {FORM_FIELD_TYPE_OPTIONS.map((t) => (
                          <option key={t.type} value={t.type}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] opacity-75">Chave</label>
                      <input
                        type="text"
                        value={field.name}
                        onChange={(e) =>
                          updateField(field.id, { name: e.target.value })
                        }
                        className="px-2 py-1 rounded border text-xs font-mono"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] opacity-75">Rótulo (Label)</label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) =>
                        updateField(field.id, { label: e.target.value })
                      }
                      className="px-2 py-1 rounded border text-xs"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>

                  {field.type !== 'checkbox' && field.type !== 'select' && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] opacity-75">Placeholder</label>
                      <input
                        type="text"
                        value={field.placeholder ?? ''}
                        onChange={(e) =>
                          updateField(field.id, { placeholder: e.target.value })
                        }
                        className="px-2 py-1 rounded border text-xs"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  )}

                  {field.type === 'select' && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] opacity-75">
                        Opções (separadas por vírgula)
                      </label>
                      <input
                        type="text"
                        value={(field.options ?? []).join(', ')}
                        onChange={(e) =>
                          updateField(field.id, {
                            options: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="px-2 py-1 rounded border text-xs"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  )}

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-xs">Campo obrigatório</span>
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateField(field.id, { required: e.target.checked })
                      }
                      className="accent-[#16A34A]"
                    />
                  </label>
                </div>
              )}
            </div>
          );
        })}

        <div className="flex items-center gap-1.5 pt-1">
          <select
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as FormFieldType)}
            className="flex-1 px-2 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            {FORM_FIELD_TYPE_OPTIONS.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addField}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
