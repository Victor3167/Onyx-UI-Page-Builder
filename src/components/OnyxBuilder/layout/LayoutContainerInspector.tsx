import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  BoxSelect,
  ChevronDown,
  ChevronRight,
  Columns,
  Copy,
  FolderPlus,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useOptionalBuilder } from '../store/BuilderContext';
import { RadiusPickerControl } from '../panels/RadiusPickerControl';
import { FrameLayoutControls } from './canvas/FrameLayoutControls';
import { NodeSizingControls } from './canvas/NodeSizingControls';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  type CanvasFrameNode,
  type CanvasNode,
} from './canvas/canvasTypes';
import {
  createEmptyFrameNode,
  createLeafNodeFromType,
  duplicateCanvasNodeInTree,
  findCanvasNodeAncestors,
  findCanvasParentFrame,
  getCanvasNodeDisplayLabel,
  insertCanvasNodeInTree,
  moveCanvasNodeInTree,
  removeCanvasNodeFromTree,
  updateCanvasNodeInTree,
  wrapCanvasNodeInFrame,
} from './canvas/nodeTreeUtils';
import {
  ATOMIC_ELEMENT_TYPES,
  LAYOUT_PRESET_OPTIONS,
  commitLayoutCanvasRoot,
  createDefaultAtomicElement,
  normalizeLayoutContainerProps,
  refreshLayoutCanvasFromColumns,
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
  const canvasRoot: CanvasFrameNode =
    config.canvasRoot ?? buildCanvasRootFromColumns(config);

  const [activeColIndex, setActiveColIndex] = useState(0);
  const [expandedElId, setExpandedElId] = useState<string | null>(null);
  const [newElementType, setNewElementType] =
    useState<AtomicElementType>('heading');
  const [showRootLayoutControls, setShowRootLayoutControls] = useState(false);

  const safeColIndex = Math.min(activeColIndex, Math.max(0, config.columns.length - 1));
  const activeColumn = config.columns[safeColIndex];

  const commitConfig = (nextConfig: LayoutContainerConfig, rebuildCanvas = false) => {
    const finalConfig = rebuildCanvas
      ? refreshLayoutCanvasFromColumns(nextConfig)
      : nextConfig;
    onChange({ ...props, ...finalConfig });
  };

  const commitCanvasRoot = (nextRoot: CanvasFrameNode) => {
    const nextConfig = commitLayoutCanvasRoot(config, nextRoot);
    onChange({ ...props, ...nextConfig });
  };

  const handlePresetChange = (preset: LayoutPreset) => {
    const updated = normalizeLayoutContainerProps({
      ...config,
      canvasRoot: undefined,
      layoutPreset: preset,
    });
    commitConfig(updated, true);
    if (safeColIndex >= updated.columns.length) {
      setActiveColIndex(0);
    }
  };

  const updateActiveColumnElements = (nextElements: AtomicElement[]) => {
    const nextCols = config.columns.map((col, idx) =>
      idx === safeColIndex ? { ...col, elements: nextElements } : col
    );
    commitConfig({ ...config, columns: nextCols }, true);
  };

  const handleAddElement = (type: AtomicElementType) => {
    const col = config.columns[safeColIndex];
    if (col) {
      const createdNode = createLeafNodeFromType(type);
      const nextRoot = insertCanvasNodeInTree(
        canvasRoot,
        col.id,
        createdNode
      );
      commitCanvasRoot(nextRoot);
      setExpandedElId(createdNode.id);
      return;
    }
    const created = createDefaultAtomicElement(type);
    updateActiveColumnElements([created]);
    setExpandedElId(created.id);
  };

  const handleUpdateElement = (elId: string, updatedEl: AtomicElement) => {
    if (findCanvasNode(canvasRoot, elId)) {
      const nextRoot = updateCanvasNodeInTree(canvasRoot, elId, (node) =>
        node.kind === 'leaf' ? { ...node, element: updatedEl } : node
      );
      commitCanvasRoot(nextRoot);
      return;
    }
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

      case 'embedded-block':
        return (
          <div
            className="p-3 rounded-xl border text-xs flex flex-col gap-1"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <span className="font-semibold">
              Componente Incorporado: {el.label || el.embeddedBlockType}
            </span>
            <span className="text-[11px] opacity-75">
              Bloco Onyx preservado dentro deste Frame. Você pode mover ou
              adicionar outros elementos livres acima/abaixo dele.
            </span>
          </div>
        );
    }
  };

  const activeNodeId = ctx?.activeLayoutNodeId ?? null;
  const activeBlockId = ctx?.selectedBlock?.id ?? null;
  const activeNodeHit = activeNodeId
    ? findCanvasNode(canvasRoot, activeNodeId)
    : null;

  if (activeNodeHit && activeBlockId) {
    const selectedNode = activeNodeHit.node;
    const isRoot =
      selectedNode.kind === 'frame' && selectedNode.id === canvasRoot.id;
    const parentFrame =
      activeNodeHit.parent ?? findCanvasParentFrame(canvasRoot, selectedNode.id);
    const ancestors = findCanvasNodeAncestors(canvasRoot, selectedNode.id);

    const patchSelectedNode = (patch: Partial<CanvasNode>) => {
      const nextRoot = updateCanvasNodeInTree(
        canvasRoot,
        selectedNode.id,
        (curr) => ({ ...curr, ...patch } as CanvasNode)
      );
      commitCanvasRoot(nextRoot);
    };

    const makeParentRelative = (parentId: string) => {
      const nextRoot = updateCanvasNodeInTree(canvasRoot, parentId, (curr) =>
        curr.kind === 'frame' ? { ...curr, position: 'relative' } : curr
      );
      commitCanvasRoot(nextRoot);
    };

    return (
      <div className="flex flex-col gap-3">
        {/* Hierarchy Breadcrumb */}
        <div
          className="flex flex-wrap items-center gap-1 px-2.5 py-2 rounded-xl border text-[11px]"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => ctx?.setActiveLayoutNode(activeBlockId, null)}
            className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Seção</span>
          </button>
          {ancestors.map((anc, idx) => {
            const isLast = idx === ancestors.length - 1;
            return (
              <React.Fragment key={anc.id}>
                <span style={{ color: 'var(--studio-text-muted)' }}>›</span>
                <button
                  type="button"
                  disabled={isLast}
                  onClick={() => ctx?.setActiveLayoutNode(activeBlockId, anc.id)}
                  className={`truncate max-w-[110px] ${
                    isLast ? 'font-semibold' : 'hover:underline cursor-pointer'
                  }`}
                  style={{
                    color: isLast
                      ? 'var(--studio-text-primary)'
                      : 'var(--studio-text-secondary)',
                  }}
                >
                  {getCanvasNodeDisplayLabel(anc)}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Node Header + Quick Tree Actions */}
        <div
          className="flex flex-col gap-2 p-2.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <div className="flex items-center gap-2">
            <Box className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--studio-accent)' }} />
            <input
              type="text"
              value={selectedNode.label ?? ''}
              placeholder={getCanvasNodeDisplayLabel(selectedNode)}
              onChange={(e) => patchSelectedNode({ label: e.target.value })}
              className="flex-1 min-w-0 px-2 py-1 rounded border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
              aria-label="Nome da camada"
            />
          </div>

          {!isRoot && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const nextRoot = moveCanvasNodeInTree(
                    canvasRoot,
                    selectedNode.id,
                    'up'
                  );
                  commitCanvasRoot(nextRoot);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer hover:bg-black/5"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
                title="Mover para cima"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextRoot = moveCanvasNodeInTree(
                    canvasRoot,
                    selectedNode.id,
                    'down'
                  );
                  commitCanvasRoot(nextRoot);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer hover:bg-black/5"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
                title="Mover para baixo"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = wrapCanvasNodeInFrame(canvasRoot, selectedNode.id);
                  commitCanvasRoot(res.root);
                  if (res.wrapperFrameId) {
                    ctx?.setActiveLayoutNode(activeBlockId, res.wrapperFrameId);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer hover:bg-black/5"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
                title="Envolver em um novo Frame"
              >
                <BoxSelect className="w-3 h-3" />
                <span>Wrap Frame</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = duplicateCanvasNodeInTree(
                    canvasRoot,
                    selectedNode.id
                  );
                  commitCanvasRoot(res.root);
                  if (res.newNodeId) {
                    ctx?.setActiveLayoutNode(activeBlockId, res.newNodeId);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer hover:bg-black/5"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
                title="Duplicar nó"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextRoot = removeCanvasNodeFromTree(
                    canvasRoot,
                    selectedNode.id
                  );
                  commitCanvasRoot(nextRoot);
                  ctx?.setActiveLayoutNode(
                    activeBlockId,
                    parentFrame ? parentFrame.id : null
                  );
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium text-red-500 cursor-pointer hover:bg-red-500/10"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
                title="Excluir nó"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Frame Layout & Children */}
        {selectedNode.kind === 'frame' ? (
          <>
            <FrameLayoutControls
              frame={selectedNode}
              onPatchFrame={(patch) => patchSelectedNode(patch)}
            />

            <NodeSizingControls
              node={selectedNode}
              parentFrame={parentFrame}
              onPatchNode={patchSelectedNode}
              onMakeParentRelative={makeParentRelative}
            />

            {/* Frame Children List & Add Controls */}
            <div
              className="flex flex-col gap-2 p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Filhos do Frame ({selectedNode.children.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const frame = createEmptyFrameNode(
                      `Frame ${selectedNode.children.length + 1}`
                    );
                    const nextRoot = insertCanvasNodeInTree(
                      canvasRoot,
                      selectedNode.id,
                      frame
                    );
                    commitCanvasRoot(nextRoot);
                    ctx?.setActiveLayoutNode(activeBlockId, frame.id);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <FolderPlus className="w-3 h-3" />
                  <span>+ Frame</span>
                </button>
              </div>

              {selectedNode.children.length === 0 ? (
                <p
                  className="text-[11px] text-center py-3 rounded-lg border border-dashed"
                  style={{
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-muted)',
                  }}
                >
                  Nenhum filho neste Frame.
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  {selectedNode.children.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() =>
                        ctx?.setActiveLayoutNode(activeBlockId, child.id)
                      }
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs text-left cursor-pointer hover:border-[#16A34A]"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <span className="truncate font-medium">
                        {getCanvasNodeDisplayLabel(child)}
                      </span>
                      <ChevronRight
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: 'var(--studio-text-muted)' }}
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5 pt-1">
                <select
                  value={newElementType}
                  onChange={(e) =>
                    setNewElementType(e.target.value as AtomicElementType)
                  }
                  className="flex-1 px-2 py-1.5 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  {ATOMIC_ELEMENT_TYPES.map((t) => (
                    <option key={t.type} value={t.type}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const created = createLeafNodeFromType(newElementType);
                    const nextRoot = insertCanvasNodeInTree(
                      canvasRoot,
                      selectedNode.id,
                      created
                    );
                    commitCanvasRoot(nextRoot);
                    ctx?.setActiveLayoutNode(activeBlockId, created.id);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Elemento</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className="p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              {renderElementFields(selectedNode.element)}
            </div>
            <NodeSizingControls
              node={selectedNode}
              parentFrame={parentFrame}
              onPatchNode={patchSelectedNode}
              onMakeParentRelative={makeParentRelative}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Free Root Frame Controls Switcher */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowRootLayoutControls((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer"
          style={
            showRootLayoutControls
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
          <Box className="w-3.5 h-3.5" />
          <span>Layout Raiz Livre (Flex/Grid)</span>
        </button>

        {activeBlockId && (
          <button
            type="button"
            onClick={() => {
              const created = createEmptyFrameNode(
                `Frame ${canvasRoot.children.length + 1}`
              );
              const nextRoot = insertCanvasNodeInTree(
                canvasRoot,
                canvasRoot.id,
                created
              );
              commitCanvasRoot(nextRoot);
              ctx?.setActiveLayoutNode(activeBlockId, created.id);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>+ Frame</span>
          </button>
        )}
      </div>

      {showRootLayoutControls && (
        <FrameLayoutControls
          frame={canvasRoot}
          onPatchFrame={(patch) =>
            commitCanvasRoot({ ...canvasRoot, ...patch })
          }
        />
      )}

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
              commitConfig({ ...config, gap: Number(e.target.value) || 0 }, true)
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
              commitConfig(
                {
                  ...config,
                  verticalAlign: e.target.value as LayoutVerticalAlign,
                },
                true
              )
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
              commitConfig(
                {
                  ...config,
                  horizontalAlign: e.target.value as LayoutHorizontalAlign,
                },
                true
              )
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
