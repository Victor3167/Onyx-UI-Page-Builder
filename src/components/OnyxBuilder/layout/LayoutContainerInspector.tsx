import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Columns,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useOptionalBuilder } from '../store/BuilderContext';
import { RadiusPickerControl } from '../panels/RadiusPickerControl';
import {
  ATOMIC_ELEMENT_TYPES,
  LAYOUT_PRESET_OPTIONS,
  createDefaultAtomicElement,
  normalizeLayoutContainerProps,
  resolveVideoEmbedUrl,
  type AtomicElement,
  type AtomicElementType,
  type LayoutAlign,
  type LayoutContainerConfig,
  type LayoutHorizontalAlign,
  type LayoutMaxWidth,
  type LayoutPreset,
  type LayoutVerticalAlign,
} from './layoutTypes';

interface LayoutContainerInspectorProps {
  props: Record<string, unknown>;
  onChange: (nextProps: Record<string, unknown>) => void;
}

export const LayoutContainerInspector = ({
  props,
  onChange,
}: LayoutContainerInspectorProps) => {
  const ctx = useOptionalBuilder();
  const config = normalizeLayoutContainerProps(props);

  const [activeColIndex, setActiveColIndex] = useState(0);
  const [expandedElId, setExpandedElId] = useState<string | null>(null);
  const [newElementType, setNewElementType] =
    useState<AtomicElementType>('heading');

  const safeColIndex = Math.min(activeColIndex, Math.max(0, config.columns.length - 1));
  const activeColumn = config.columns[safeColIndex];

  const commitConfig = (nextConfig: LayoutContainerConfig) => {
    onChange({ ...props, ...nextConfig });
  };

  const handlePresetChange = (preset: LayoutPreset) => {
    const updated = normalizeLayoutContainerProps({
      ...config,
      layoutPreset: preset,
    });
    commitConfig(updated);
    if (safeColIndex >= updated.columns.length) {
      setActiveColIndex(0);
    }
  };

  const updateActiveColumnElements = (nextElements: AtomicElement[]) => {
    const nextCols = config.columns.map((col, idx) =>
      idx === safeColIndex ? { ...col, elements: nextElements } : col
    );
    commitConfig({ ...config, columns: nextCols });
  };

  const handleAddElement = (type: AtomicElementType) => {
    const created = createDefaultAtomicElement(type);
    updateActiveColumnElements([...activeColumn.elements, created]);
    setExpandedElId(created.id);
  };

  const handleUpdateElement = (elId: string, updatedEl: AtomicElement) => {
    updateActiveColumnElements(
      activeColumn.elements.map((el) => (el.id === elId ? updatedEl : el))
    );
  };

  const handleMoveElement = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= activeColumn.elements.length) return;
    const arr = [...activeColumn.elements];
    const [moved] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, moved);
    updateActiveColumnElements(arr);
  };

  const handleDuplicateElement = (idx: number) => {
    const source = activeColumn.elements[idx];
    if (!source) return;
    const cloned: AtomicElement = {
      ...source,
      id: createDefaultAtomicElement(source.type).id,
    };
    const arr = [...activeColumn.elements];
    arr.splice(idx + 1, 0, cloned);
    updateActiveColumnElements(arr);
    setExpandedElId(cloned.id);
  };

  const handleRemoveElement = (elId: string) => {
    updateActiveColumnElements(
      activeColumn.elements.filter((el) => el.id !== elId)
    );
  };

  const renderElementFields = (el: AtomicElement) => {
    switch (el.type) {
      case 'heading':
        return (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium opacity-75">Tag</label>
                <select
                  value={el.tag}
                  onChange={(e) =>
                    handleUpdateElement(el.id, {
                      ...el,
                      tag: e.target.value as 'h1' | 'h2' | 'h3' | 'h4',
                    })
                  }
                  className="px-2 py-1 rounded border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="h1">H1 (Principal)</option>
                  <option value="h2">H2</option>
                  <option value="h3">H3</option>
                  <option value="h4">H4</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium opacity-75">Tamanho</label>
                <select
                  value={el.fontSize}
                  onChange={(e) =>
                    handleUpdateElement(el.id, {
                      ...el,
                      fontSize: e.target.value as 'sm' | 'md' | 'lg' | 'xl' | '2xl',
                    })
                  }
                  className="px-2 py-1 rounded border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="sm">Pequeno</option>
                  <option value="md">Médio</option>
                  <option value="lg">Grande</option>
                  <option value="xl">Extra Grande</option>
                  <option value="2xl">Hero (2XL)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">Texto</label>
              <input
                type="text"
                value={el.text}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, text: e.target.value })
                }
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium opacity-75">Alinhamento</label>
                <select
                  value={el.align}
                  onChange={(e) =>
                    handleUpdateElement(el.id, {
                      ...el,
                      align: e.target.value as LayoutAlign,
                    })
                  }
                  className="px-2 py-1 rounded border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="left">Esquerda</option>
                  <option value="center">Centro</option>
                  <option value="right">Direita</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium opacity-75">Cor (opcional)</label>
                <input
                  type="text"
                  value={el.color ?? ''}
                  placeholder="Herdar"
                  onChange={(e) =>
                    handleUpdateElement(el.id, {
                      ...el,
                      color: e.target.value || undefined,
                    })
                  }
                  className="px-2 py-1 rounded border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>
          </div>
        );

      case 'paragraph':
        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">Conteúdo</label>
              <textarea
                rows={3}
                value={el.text}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, text: e.target.value })
                }
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={el.fontSize}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    fontSize: e.target.value as 'xs' | 'sm' | 'md' | 'lg',
                  })
                }
                className="px-1.5 py-1 rounded border text-[11px]"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="xs">XS</option>
                <option value="sm">SM</option>
                <option value="md">MD</option>
                <option value="lg">LG</option>
              </select>
              <select
                value={el.align}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    align: e.target.value as LayoutAlign,
                  })
                }
                className="px-1.5 py-1 rounded border text-[11px]"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="left">Esq</option>
                <option value="center">Centro</option>
                <option value="right">Dir</option>
              </select>
              <input
                type="text"
                value={el.color ?? ''}
                placeholder="Cor hex"
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    color: e.target.value || undefined,
                  })
                }
                className="px-1.5 py-1 rounded border text-[11px] font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
        );

      case 'button':
        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">Texto do Botão</label>
              <input
                type="text"
                value={el.label}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, label: e.target.value })
                }
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">
                Link / Destino (Página CMS ou URL)
              </label>
              <input
                type="text"
                value={el.href}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, href: e.target.value })
                }
                placeholder="/ ou https://..."
                className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
              {ctx && ctx.pages.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleUpdateElement(el.id, { ...el, href: e.target.value });
                    }
                  }}
                  className="px-2 py-1 rounded border text-[11px]"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="">Selecionar página do CMS...</option>
                  {ctx.pages.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.title} ({p.slug})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={el.variant}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    variant: e.target.value as 'primary' | 'outline' | 'ghost',
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="primary">Primário</option>
                <option value="outline">Contorno</option>
                <option value="ghost">Fantasma</option>
              </select>
              <select
                value={el.align}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    align: e.target.value as LayoutAlign,
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="left">Esquerda</option>
                <option value="center">Centro</option>
                <option value="right">Direita</option>
              </select>
            </div>
            <RadiusPickerControl
              label="Border Radius Individual"
              value={el.borderRadius}
              allowInherit
              compact
              onChange={(val) =>
                handleUpdateElement(el.id, {
                  ...el,
                  borderRadius: val || undefined,
                })
              }
            />
          </div>
        );

      case 'image':
        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">URL da Imagem</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={el.src}
                  onChange={(e) =>
                    handleUpdateElement(el.id, { ...el, src: e.target.value })
                  }
                  placeholder="https://..."
                  className="flex-1 min-w-0 px-2 py-1 rounded border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
                {ctx && (
                  <button
                    type="button"
                    onClick={() =>
                      ctx.openMediaPicker((asset) =>
                        handleUpdateElement(el.id, {
                          ...el,
                          src: asset.url,
                          alt: el.alt || asset.alt || asset.name,
                        })
                      )
                    }
                    className="p-1.5 rounded border cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }}
                    title="Escolher da Biblioteca de Mídia"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">
                Texto Alternativo (Alt)
              </label>
              <input
                type="text"
                value={el.alt}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, alt: e.target.value })
                }
                placeholder="Descreva a imagem..."
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={el.aspectRatio}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    aspectRatio: e.target.value as
                      | 'auto'
                      | '16/9'
                      | '4/3'
                      | '1/1'
                      | '3/4',
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="auto">Proporção Original</option>
                <option value="16/9">16:9 (Wide)</option>
                <option value="4/3">4:3 (Padrão)</option>
                <option value="1/1">1:1 (Quadrado)</option>
                <option value="3/4">3:4 (Retrato)</option>
              </select>
              <select
                value={el.objectFit ?? 'cover'}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    objectFit: e.target.value as 'cover' | 'contain',
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="cover">Preencher (Cover)</option>
                <option value="contain">Conter (Contain)</option>
              </select>
            </div>

            <RadiusPickerControl
              label="Border Radius da Imagem"
              value={el.borderRadius}
              allowInherit
              compact
              onChange={(val) =>
                handleUpdateElement(el.id, {
                  ...el,
                  borderRadius: val || undefined,
                })
              }
            />
          </div>
        );

      case 'video': {
        const parsed = resolveVideoEmbedUrl(el.url);
        return (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium opacity-75">
                URL do YouTube ou Vimeo
              </label>
              <input
                type="text"
                value={el.url}
                onChange={(e) =>
                  handleUpdateElement(el.id, { ...el, url: e.target.value })
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
              <span
                className="text-[10px]"
                style={{ color: parsed ? 'var(--studio-accent-text)' : '#D97706' }}
              >
                {parsed
                  ? 'Embed 16:9 detectado automaticamente'
                  : 'Cole um link válido youtube.com / youtu.be / vimeo.com'}
              </span>
            </div>
            <RadiusPickerControl
              label="Border Radius do Player"
              value={el.borderRadius}
              allowInherit
              compact
              onChange={(val) =>
                handleUpdateElement(el.id, {
                  ...el,
                  borderRadius: val || undefined,
                })
              }
            />
          </div>
        );
      }

      case 'divider':
        return (
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] opacity-75">Espessura</label>
              <input
                type="number"
                min={1}
                max={12}
                value={el.thickness}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    thickness: Number(e.target.value) || 1,
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] opacity-75">Margem (px)</label>
              <input
                type="number"
                min={0}
                max={96}
                step={4}
                value={el.spacingY}
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    spacingY: Number(e.target.value) || 0,
                  })
                }
                className="px-2 py-1 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] opacity-75">Cor</label>
              <input
                type="text"
                value={el.color ?? ''}
                placeholder="Padrão"
                onChange={(e) =>
                  handleUpdateElement(el.id, {
                    ...el,
                    color: e.target.value || undefined,
                  })
                }
                className="px-2 py-1 rounded border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
        );

      case 'spacer':
        return (
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs opacity-80">Altura (px)</label>
            <input
              type="number"
              min={4}
              max={320}
              step={4}
              value={el.heightPx}
              onChange={(e) =>
                handleUpdateElement(el.id, {
                  ...el,
                  heightPx: Number(e.target.value) || 16,
                })
              }
              className="w-24 px-2 py-1 rounded border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
        );

      case 'embed':
        return (
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-medium opacity-75">
              HTML / Iframe Sanitizado (scripts são removidos)
            </label>
            <textarea
              rows={4}
              value={el.html}
              onChange={(e) =>
                handleUpdateElement(el.id, { ...el, html: e.target.value })
              }
              className="px-2.5 py-1.5 rounded-lg border text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Grid Preset Selector */}
      <div className="flex flex-col gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
          style={{ color: 'var(--studio-accent-text)' }}
        >
          <Columns className="w-3.5 h-3.5" />
          Estrutura de Colunas
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {LAYOUT_PRESET_OPTIONS.map((preset) => {
            const active = config.layoutPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset.id)}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer text-left"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--studio-accent-soft)',
                        borderColor: 'var(--studio-accent)',
                        color: 'var(--studio-accent-text)',
                      }
                    : {
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Container Grid Settings */}
      <div
        className="grid grid-cols-2 gap-2 p-3 rounded-xl border"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
        }}
      >
        <div className="flex flex-col gap-1">
          <label className="text-[10px] opacity-75">Espaço (Gap px)</label>
          <input
            type="number"
            min={0}
            max={96}
            step={4}
            value={config.gap}
            onChange={(e) =>
              commitConfig({ ...config, gap: Number(e.target.value) || 0 })
            }
            className="px-2 py-1 rounded border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] opacity-75">Largura Máxima</label>
          <select
            value={config.maxWidth}
            onChange={(e) =>
              commitConfig({
                ...config,
                maxWidth: e.target.value as LayoutMaxWidth,
              })
            }
            className="px-2 py-1 rounded border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <option value="full">100% (Full)</option>
            <option value="7xl">7XL (1280px)</option>
            <option value="6xl">6XL (1152px)</option>
            <option value="5xl">5XL (1024px)</option>
            <option value="4xl">4XL (896px)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] opacity-75">Alinh. Vertical</label>
          <select
            value={config.verticalAlign}
            onChange={(e) =>
              commitConfig({
                ...config,
                verticalAlign: e.target.value as LayoutVerticalAlign,
              })
            }
            className="px-2 py-1 rounded border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <option value="start">Topo</option>
            <option value="center">Centro</option>
            <option value="end">Base</option>
            <option value="stretch">Esticar</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] opacity-75">Alinh. Horizontal</label>
          <select
            value={config.horizontalAlign}
            onChange={(e) =>
              commitConfig({
                ...config,
                horizontalAlign: e.target.value as LayoutHorizontalAlign,
              })
            }
            className="px-2 py-1 rounded border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <option value="start">Padrão</option>
            <option value="center">Centralizado</option>
            <option value="end">Direita</option>
          </select>
        </div>

        <label className="col-span-2 flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-xs">Empilhar colunas no Mobile</span>
          <input
            type="checkbox"
            checked={config.stackOnMobile}
            onChange={(e) =>
              commitConfig({ ...config, stackOnMobile: e.target.checked })
            }
            className="accent-[#16A34A]"
          />
        </label>
      </div>

      {/* Column Tabs */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {config.columns.map((col, idx) => {
            const selected = idx === safeColIndex;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setActiveColIndex(idx)}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                style={
                  selected
                    ? {
                        backgroundColor: 'var(--studio-accent)',
                        borderColor: 'var(--studio-accent)',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                Col {idx + 1} ({col.elements.length})
              </button>
            );
          })}
        </div>

        {/* Elements in Active Column */}
        {activeColumn && (
          <div className="flex flex-col gap-2">
            {activeColumn.elements.length === 0 ? (
              <p
                className="text-xs text-center py-4 rounded-xl border border-dashed"
                style={{
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-muted)',
                }}
              >
                Coluna {safeColIndex + 1} sem elementos. Adicione abaixo.
              </p>
            ) : (
              activeColumn.elements.map((el, idx) => {
                const isExpanded = expandedElId === el.id;
                const typeLabel =
                  ATOMIC_ELEMENT_TYPES.find((t) => t.type === el.type)?.label ??
                  el.type;

                return (
                  <div
                    key={el.id}
                    className="rounded-xl border overflow-hidden"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: isExpanded
                        ? 'var(--studio-accent)'
                        : 'var(--studio-border)',
                    }}
                  >
                    <div className="flex items-center justify-between px-2.5 py-2 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedElId(isExpanded ? null : el.id)
                        }
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="text-xs font-semibold truncate">
                          {typeLabel}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveElement(idx, -1)}
                          className="p-1 rounded hover:bg-black/5 cursor-pointer"
                          title="Subir"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveElement(idx, 1)}
                          className="p-1 rounded hover:bg-black/5 cursor-pointer"
                          title="Descer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateElement(idx)}
                          className="p-1 rounded hover:bg-black/5 cursor-pointer"
                          title="Duplicar elemento"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveElement(el.id)}
                          className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                          title="Remover elemento"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="p-2.5 border-t"
                        style={{
                          borderColor: 'var(--studio-border)',
                          backgroundColor: 'var(--studio-surface)',
                        }}
                      >
                        {renderElementFields(el)}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Add Atomic Element Bar */}
            <div className="flex items-center gap-1.5 pt-1">
              <select
                value={newElementType}
                onChange={(e) =>
                  setNewElementType(e.target.value as AtomicElementType)
                }
                className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                {ATOMIC_ELEMENT_TYPES.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label} · {t.shortDesc}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleAddElement(newElementType)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--studio-primary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
