import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Plus,
  Puzzle,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { generateBuilderId } from '../store/types';
import {
  slugify,
  type CustomPluginDefinition,
  type CustomPluginFieldType,
} from '../cms/types';
import { validateCustomPluginImportJson } from './customPluginEngine';

function createBlankCustomPlugin(): CustomPluginDefinition {
  const now = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 6);
  return {
    id: `custom-${suffix}`,
    name: 'Banner Destaque Custom',
    version: '1.0.0',
    description: 'Seção personalizada criada no Hub de Plugins.',
    blockType: `CustomCard_${suffix}`,
    blockLabel: 'Card Customizado',
    blockDescription: 'Bloco HTML/CSS parametrizado',
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        defaultValue: 'Oferta Especial',
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'textarea',
        defaultValue: 'Personalize este componente direto no Inspetor!',
      },
      {
        key: 'accentColor',
        label: 'Cor de Destaque',
        type: 'color',
        defaultValue: '#16A34A',
      },
    ],
    htmlTemplate:
      '<section class="custom-card">\n  <span class="custom-badge">Exclusivo</span>\n  <h3>{{title}}</h3>\n  <p>{{subtitle}}</p>\n</section>',
    cssTemplate:
      '.custom-card {\n  padding: 28px;\n  border-radius: 16px;\n  border: 1px solid rgba(255,255,255,0.12);\n  background: rgba(255,255,255,0.03);\n}\n.custom-badge {\n  display: inline-block;\n  font-size: 11px;\n  font-weight: 700;\n  margin-bottom: 8px;\n}',
    headCode: '',
    bodyEndCode: '',
    createdAt: now,
    updatedAt: now,
  };
}

export const CustomPluginBuilder = () => {
  const {
    customPlugins,
    saveCustomPlugin,
    deleteCustomPlugin,
    enabledPluginIds,
    togglePlugin,
    showStudioToast,
  } = useBuilder();

  const [editing, setEditing] = useState<CustomPluginDefinition | null>(null);
  const [importTextOpen, setImportTextOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = () => {
    if (!editing) return;
    const now = new Date().toISOString();
    const cleanId =
      editing.id.trim() ||
      `custom-${slugify(editing.name) || generateBuilderId('plug')}`;
    const cleaned: CustomPluginDefinition = {
      ...editing,
      id: cleanId,
      name: editing.name.trim() || 'Plugin Customizado',
      version: editing.version.trim() || '1.0.0',
      blockType: editing.blockType?.trim() || undefined,
      blockLabel:
        editing.blockLabel?.trim() || editing.name.trim() || 'Bloco Customizado',
      fields: editing.fields.filter((f) => f.key.trim() !== ''),
      updatedAt: now,
    };
    saveCustomPlugin(cleaned);
    setEditing(null);
  };

  const handleImportJson = (raw: string) => {
    setImportError(null);
    const parsed = validateCustomPluginImportJson(raw);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }
    saveCustomPlugin(parsed.plugin);
    setImportTextOpen(false);
    setImportJsonText('');
    showStudioToast(`Plugin "${parsed.plugin.name}" importado e ativado!`);
  };

  const handleExportPlugin = (plugin: CustomPluginDefinition) => {
    const json = JSON.stringify(plugin, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(plugin.name) || 'custom-plugin'}.onyx-plugin.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (editing) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            {customPlugins.some((p) => p.id === editing.id)
              ? `Editar Plugin: ${editing.name}`
              : 'Novo Plugin Customizado'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-secondary)',
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--studio-primary)' }}
            >
              <Save className="w-3.5 h-3.5" />
              Salvar e Registrar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Nome do Plugin
            </label>
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="px-3 py-1.5 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Versão
            </label>
            <input
              type="text"
              value={editing.version}
              onChange={(e) =>
                setEditing({ ...editing, version: e.target.value })
              }
              className="px-3 py-1.5 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
            Descrição
          </label>
          <input
            type="text"
            value={editing.description}
            onChange={(e) =>
              setEditing({ ...editing, description: e.target.value })
            }
            className="px-3 py-1.5 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>

        {/* Declarative Block Definition */}
        <div
          className="p-3.5 rounded-xl border flex flex-col gap-3"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            Bloco Declarativo (Opcional)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Tipo / ID do Bloco
              </label>
              <input
                type="text"
                value={editing.blockType ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    blockType: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                  })
                }
                placeholder="Ex: CustomBanner"
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Nome no Catálogo de Blocos
              </label>
              <input
                type="text"
                value={editing.blockLabel ?? ''}
                onChange={(e) =>
                  setEditing({ ...editing, blockLabel: e.target.value })
                }
                placeholder="Banner Destaque"
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>

          {/* Schema Fields */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Campos Editáveis (use &#123;&#123;chave&#125;&#125; no HTML)
              </span>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    fields: [
                      ...editing.fields,
                      {
                        key: `campo_${editing.fields.length + 1}`,
                        label: `Campo ${editing.fields.length + 1}`,
                        type: 'text',
                        defaultValue: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                <Plus className="w-3 h-3" />
                Adicionar Campo
              </button>
            </div>

            {editing.fields.map((f, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={f.key}
                  onChange={(e) => {
                    const next = [...editing.fields];
                    next[idx] = {
                      ...f,
                      key: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                    };
                    setEditing({ ...editing, fields: next });
                  }}
                  placeholder="chave"
                  className="col-span-3 px-2 py-1 rounded border text-[11px] font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
                <input
                  type="text"
                  value={f.label}
                  onChange={(e) => {
                    const next = [...editing.fields];
                    next[idx] = { ...f, label: e.target.value };
                    setEditing({ ...editing, fields: next });
                  }}
                  placeholder="Rótulo"
                  className="col-span-3 px-2 py-1 rounded border text-[11px]"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
                <select
                  value={f.type}
                  onChange={(e) => {
                    const next = [...editing.fields];
                    next[idx] = {
                      ...f,
                      type: e.target.value as CustomPluginFieldType,
                    };
                    setEditing({ ...editing, fields: next });
                  }}
                  className="col-span-2 px-1.5 py-1 rounded border text-[11px]"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="text">Texto</option>
                  <option value="textarea">Longo</option>
                  <option value="color">Cor</option>
                  <option value="image">Imagem</option>
                  <option value="url">URL</option>
                </select>
                <input
                  type="text"
                  value={f.defaultValue ?? ''}
                  onChange={(e) => {
                    const next = [...editing.fields];
                    next[idx] = { ...f, defaultValue: e.target.value };
                    setEditing({ ...editing, fields: next });
                  }}
                  placeholder="Valor padrão"
                  className="col-span-3 px-2 py-1 rounded border text-[11px]"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      fields: editing.fields.filter((_, i) => i !== idx),
                    })
                  }
                  className="col-span-1 p-1 flex justify-center cursor-pointer"
                  style={{ color: 'var(--studio-danger)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Template HTML (com &#123;&#123;variavel&#125;&#125;)
              </label>
              <textarea
                rows={5}
                value={editing.htmlTemplate}
                onChange={(e) =>
                  setEditing({ ...editing, htmlTemplate: e.target.value })
                }
                className="px-2.5 py-2 rounded-lg border text-[11px] font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                CSS Escopado do Bloco
              </label>
              <textarea
                rows={5}
                value={editing.cssTemplate}
                onChange={(e) =>
                  setEditing({ ...editing, cssTemplate: e.target.value })
                }
                className="px-2.5 py-2 rounded-lg border text-[11px] font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Global Snippets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Snippet &lt;head&gt; (Export)
            </label>
            <textarea
              rows={2}
              value={editing.headCode ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, headCode: e.target.value })
              }
              className="px-2.5 py-1.5 rounded-lg border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Snippet &lt;/body&gt; (Export)
            </label>
            <textarea
              rows={2}
              value={editing.bodyEndCode ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, bodyEndCode: e.target.value })
              }
              className="px-2.5 py-1.5 rounded-lg border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">
            Meus Plugins Customizados ({customPlugins.length})
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--studio-text-secondary)' }}>
            Crie blocos HTML/CSS declarativos ou importe plugins JSON compartilhados.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.onyx-plugin.json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            Importar JSON
          </button>
          <button
            type="button"
            onClick={() => setImportTextOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            Colar JSON
          </button>
          <button
            type="button"
            onClick={() => setEditing(createBlankCustomPlugin())}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Criar Plugin
          </button>
        </div>
      </div>

      {importTextOpen && (
        <div
          className="p-3.5 rounded-xl border flex flex-col gap-2"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-accent)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Colar JSON do Plugin</span>
            <button
              type="button"
              onClick={() => setImportTextOpen(false)}
              className="p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={4}
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder='{"name":"Meu Bloco","blockType":"MeuBloco","htmlTemplate":"<div>{{title}}</div>",...}'
            className="w-full px-2.5 py-2 rounded-lg border text-xs font-mono"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
          {importError && (
            <p className="text-[11px]" style={{ color: 'var(--studio-danger)' }}>
              {importError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleImportJson(importJsonText)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--studio-primary)' }}
            >
              <Check className="w-3.5 h-3.5" />
              Validar e Instalar
            </button>
          </div>
        </div>
      )}

      {customPlugins.length === 0 ? (
        <div
          className="py-12 px-4 rounded-2xl border border-dashed text-center flex flex-col items-center gap-2"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <Puzzle
            className="w-8 h-8 opacity-40"
            style={{ color: 'var(--studio-accent)' }}
          />
          <p className="text-xs font-semibold">
            Você ainda não criou nenhum plugin customizado.
          </p>
          <p
            className="text-[11px] max-w-md"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Clique em &ldquo;Criar Plugin&rdquo; para montar seu próprio bloco reutilizável com HTML, CSS escopado e campos editáveis no Inspetor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {customPlugins.map((cp) => {
            const isActive = enabledPluginIds.includes(cp.id);
            return (
              <div
                key={cp.id}
                className="p-3.5 rounded-xl border flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: isActive
                    ? 'var(--studio-accent)'
                    : 'var(--studio-border)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate">
                        {cp.name}
                      </span>
                      <span
                        className="text-[10px] font-mono"
                        style={{ color: 'var(--studio-text-muted)' }}
                      >
                        v{cp.version}
                      </span>
                    </div>
                    <p
                      className="text-[11px] mt-1 line-clamp-2"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      {cp.description}
                    </p>
                    {cp.blockType && (
                      <span
                        className="inline-block mt-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          color: 'var(--studio-accent-text)',
                        }}
                      >
                        Bloco: {cp.blockType}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    onClick={() => togglePlugin(cp.id)}
                    className="w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
                    style={{
                      backgroundColor: isActive
                        ? '#16A34A'
                        : 'var(--studio-border-strong)',
                    }}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        isActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1 border-t" style={{ borderColor: 'var(--studio-border)' }}>
                  <button
                    type="button"
                    onClick={() => handleExportPlugin(cp)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                    title="Exportar plugin em JSON"
                  >
                    <Download className="w-3 h-3" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...cp, fields: [...cp.fields] })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    <Edit3 className="w-3 h-3" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomPlugin(cp.id)}
                    className="p-1.5 rounded-lg border hover:bg-red-500/10 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-danger)',
                    }}
                    title="Excluir plugin"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
