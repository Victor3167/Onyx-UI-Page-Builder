import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  BoxSelect,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  Frame,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Minus,
  MousePointerClick,
  Square,
  Trash2,
  Type as TypeIcon,
  Video,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { getBlockSchema } from '../registry/blockRegistry';
import type { BuilderBlock } from '../store/types';
import {
  commitLayoutCanvasRoot,
  normalizeLayoutContainerProps,
} from '../layout/layoutTypes';
import {
  buildCanvasRootFromColumns,
  type CanvasFrameNode,
  type CanvasNode,
} from '../layout/canvas/canvasTypes';
import {
  calcTreeDropPosition,
  canDropCanvasNode,
  duplicateCanvasNodeInTree,
  getCanvasNodeDisplayLabel,
  moveCanvasNodeInTree,
  removeCanvasNodeFromTree,
  reparentCanvasNodeInTree,
  updateCanvasNodeInTree,
  wrapCanvasNodeInFrame,
  type TreeDropPosition,
} from '../layout/canvas/nodeTreeUtils';

function extractItemLabel(
  item: unknown,
  labelKey: string | undefined,
  index: number
): string {
  if (typeof item === 'string') return item || `Item ${index + 1}`;
  if (typeof item === 'object' && item !== null) {
    const rec = item as Record<string, unknown>;
    if (labelKey && typeof rec[labelKey] === 'string' && rec[labelKey]) {
      return String(rec[labelKey]);
    }
    const fallback = rec.title ?? rec.name ?? rec.text ?? rec.label;
    if (typeof fallback === 'string' && fallback) return fallback;
  }
  return `Item ${index + 1}`;
}

function renderCanvasNodeIcon(node: CanvasNode) {
  if (node.kind === 'frame') {
    if (node.display === 'grid') {
      return <LayoutGrid className="w-3 h-3 shrink-0 opacity-85" />;
    }
    if (node.display === 'flex' && node.flexDirection === 'row') {
      return <Columns2 className="w-3 h-3 shrink-0 opacity-85" />;
    }
    return <Frame className="w-3 h-3 shrink-0 opacity-85" />;
  }
  switch (node.element.type) {
    case 'heading':
      return <Heading2 className="w-3 h-3 shrink-0 opacity-80" />;
    case 'paragraph':
      return <TypeIcon className="w-3 h-3 shrink-0 opacity-80" />;
    case 'button':
      return <MousePointerClick className="w-3 h-3 shrink-0 opacity-80" />;
    case 'image':
      return <ImageIcon className="w-3 h-3 shrink-0 opacity-80" />;
    case 'video':
      return <Video className="w-3 h-3 shrink-0 opacity-80" />;
    case 'embed':
      return <Code2 className="w-3 h-3 shrink-0 opacity-80" />;
    case 'divider':
    case 'spacer':
      return <Minus className="w-3 h-3 shrink-0 opacity-80" />;
    case 'embedded-block':
      return <Box className="w-3 h-3 shrink-0 opacity-85" />;
  }
}

export const LayerNavigator = () => {
  const {
    blocks,
    activeBlockId,
    activeLayoutNodeId,
    activeGlobalSlot,
    setActiveBlockId,
    setActiveGlobalSlot,
    setActiveLayoutNode,
    updateBlockProps,
    reorderBlocks,
    moveBlockUp,
    moveBlockDown,
    updateBlockMeta,
    deleteBlock,
    requestFocusField,
  } = useBuilder();

  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});
  const [expandedContainers, setExpandedContainers] = useState<
    Record<string, boolean>
  >({});
  const [expandedFrames, setExpandedFrames] = useState<Record<string, boolean>>(
    {}
  );
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [canvasDrag, setCanvasDrag] = useState<{
    blockId: string;
    nodeId: string;
  } | null>(null);
  const [canvasDropTarget, setCanvasDropTarget] = useState<{
    blockId: string;
    nodeId: string;
    position: TreeDropPosition;
    valid: boolean;
  } | null>(null);

  const [renamingKey, setRenamingKey] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');

  // Auto-expand the active LayoutContainer section when selecting a child node on canvas
  useEffect(() => {
    if (activeBlockId && activeLayoutNodeId) {
      setExpandedSections((prev) =>
        prev[activeBlockId] ? prev : { ...prev, [activeBlockId]: true }
      );
    }
  }, [activeBlockId, activeLayoutNodeId]);

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !(prev[id] ?? false) }));
  };

  const toggleContainer = (id: string) => {
    setExpandedContainers((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const toggleFrame = (frameKey: string) => {
    setExpandedFrames((prev) => ({ ...prev, [frameKey]: !(prev[frameKey] ?? true) }));
  };

  const handleSelectBodyRoot = () => {
    setActiveBlockId(null);
    setActiveGlobalSlot(null);
  };

  const handleSelectSection = (block: BuilderBlock) => {
    setActiveBlockId(block.id);
    const el = document.querySelector(`[data-block-id="${block.id}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleDropOnSection = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = blocks.map((b) => b.id);
    const fromIndex = ids.indexOf(draggedId);
    const toIndex = ids.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIndex, 1);
    nextIds.splice(toIndex, 0, moved);
    reorderBlocks(nextIds);
    setDraggedId(null);
    setDragOverId(null);
  };

  const isBodySelected = activeBlockId === null && activeGlobalSlot === null;

  return (
    <div className="flex flex-col gap-0.5 select-none">
      {/* Unified Ycode-style Body Root */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleSelectBodyRoot}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectBodyRoot();
          }
        }}
        className="flex items-center justify-between h-7 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors"
        style={{
          backgroundColor: isBodySelected
            ? 'var(--studio-selection-soft)'
            : 'transparent',
          color: isBodySelected
            ? 'var(--studio-selection-text)'
            : 'var(--studio-text-primary)',
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Square
            className="w-3.5 h-3.5 shrink-0"
            style={{
              color: isBodySelected
                ? 'var(--studio-selection-text)'
                : 'var(--studio-text-secondary)',
            }}
          />
          <span className="truncate font-semibold">Body</span>
        </div>
        <span
          className="text-[10px] font-mono px-1.5 rounded"
          style={{ color: 'var(--studio-text-muted)' }}
        >
          {blocks.length}
        </span>
      </div>

      {blocks.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-10 px-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center mb-2.5"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              color: 'var(--studio-text-muted)',
            }}
          >
            <Layers className="w-4 h-4" />
          </div>
          <p
            className="text-xs font-medium"
            style={{ color: 'var(--studio-text-primary)' }}
          >
            Body vazio
          </p>
          <p
            className="text-[11px] mt-1"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            Clique no botão + acima para adicionar Sections, Frames ou blocos Onyx.
          </p>
        </div>
      ) : (
        <div
          className="flex flex-col gap-0.5 ml-3 pl-1.5 border-l"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          {blocks.map((block, index) => {
            const schema = getBlockSchema(block.type);
            const isSectionSelected =
              activeBlockId === block.id && !activeLayoutNodeId;
            const isSectionExpanded = expandedSections[block.id] ?? false;
            const isContainerExpanded = expandedContainers[block.id] ?? true;
            const childrenConfig = schema.childrenConfig;
            const childItemsRaw = childrenConfig
              ? block.props[childrenConfig.propKey]
              : undefined;
            const childItems = Array.isArray(childItemsRaw) ? childItemsRaw : [];
            const displayLabel = block.customLabel || schema.label;
            const sectionRenameKey = `sec:${block.id}`;

            return (
              <div
                key={block.id}
                draggable
                onDragStart={(e) => {
                  setDraggedId(block.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('application/x-onyx-layer', block.id);
                }}
                onDragOver={(e) => {
                  if (!draggedId) return;
                  e.preventDefault();
                  if (dragOverId !== block.id) setDragOverId(block.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === block.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnSection(block.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className="flex flex-col transition-colors"
                style={{
                  borderTop:
                    dragOverId === block.id && draggedId !== block.id
                      ? '2px solid #3B82F6'
                      : '2px solid transparent',
                }}
              >
                {/* Section Row */}
                <div
                  onClick={() => handleSelectSection(block)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setRenamingKey(sectionRenameKey);
                    setRenameDraft(displayLabel);
                  }}
                  className="group flex items-center justify-between gap-1 h-7 px-1.5 rounded-md cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSectionSelected
                      ? 'var(--studio-selection-soft)'
                      : 'transparent',
                    color: isSectionSelected
                      ? 'var(--studio-selection-text)'
                      : 'var(--studio-text-primary)',
                    opacity: block.hidden ? 0.5 : 1,
                  }}
                >
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSection(block.id);
                      }}
                      className="p-0.5 rounded hover:bg-white/10 cursor-pointer shrink-0"
                      style={{ color: 'var(--studio-text-muted)' }}
                      title="Expandir / Recolher"
                    >
                      {isSectionExpanded ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>

                    {block.type === 'LayoutContainer' ? (
                      <Frame
                        className="w-3.5 h-3.5 shrink-0"
                        style={{
                          color: isSectionSelected
                            ? 'var(--studio-selection-text)'
                            : 'var(--studio-text-secondary)',
                        }}
                      />
                    ) : (
                      <Box
                        className="w-3.5 h-3.5 shrink-0"
                        style={{
                          color: isSectionSelected
                            ? 'var(--studio-selection-text)'
                            : 'var(--studio-text-secondary)',
                        }}
                      />
                    )}

                    {renamingKey === sectionRenameKey ? (
                      <input
                        type="text"
                        autoFocus
                        value={renameDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={() => {
                          const trimmed = renameDraft.trim();
                          if (trimmed && trimmed !== displayLabel) {
                            updateBlockMeta(block.id, { customLabel: trimmed });
                          }
                          setRenamingKey(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                          } else if (e.key === 'Escape') {
                            setRenamingKey(null);
                          }
                        }}
                        className="w-full px-1 py-0 text-[11px] rounded border focus:outline-none"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: '#3B82F6',
                          color: 'var(--studio-text-primary)',
                        }}
                      />
                    ) : (
                      <span
                        className="text-[11px] font-medium truncate"
                        title={`${displayLabel} (duplo clique para renomear)`}
                      >
                        {displayLabel}
                      </span>
                    )}

                    {block.symbolId && (
                      <span title="Símbolo vinculado">
                        <Link2
                          className="w-3 h-3 shrink-0"
                          style={{ color: 'var(--studio-accent)' }}
                        />
                      </span>
                    )}
                  </div>

                  {/* Quick Hover Micro-Controls */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveBlockUp(block.id);
                      }}
                      disabled={index === 0}
                      className="p-0.5 rounded opacity-0 group-hover:opacity-100 disabled:opacity-20 transition-opacity cursor-pointer"
                      style={{ color: 'var(--studio-text-muted)' }}
                      title="Mover acima"
                    >
                      <ArrowUp className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveBlockDown(block.id);
                      }}
                      disabled={index === blocks.length - 1}
                      className="p-0.5 rounded opacity-0 group-hover:opacity-100 disabled:opacity-20 transition-opacity cursor-pointer"
                      style={{ color: 'var(--studio-text-muted)' }}
                      title="Mover abaixo"
                    >
                      <ArrowDown className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateBlockMeta(block.id, { hidden: !block.hidden });
                      }}
                      className={`p-0.5 rounded transition-opacity cursor-pointer ${
                        block.hidden
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                      style={{
                        color: block.hidden
                          ? 'var(--studio-danger)'
                          : 'var(--studio-text-muted)',
                      }}
                      title={block.hidden ? 'Mostrar seção' : 'Ocultar seção'}
                    >
                      {block.hidden ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteBlock(block.id);
                      }}
                      className="p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--studio-danger)' }}
                      title="Excluir seção"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Expanded Section Subtree */}
                {isSectionExpanded && (
                  <div
                    className="ml-3 pl-1.5 border-l flex flex-col gap-0.5"
                    style={{ borderColor: 'var(--studio-border)' }}
                  >
                    {block.type === 'LayoutContainer' ? (
                      (() => {
                        const layoutCfg = normalizeLayoutContainerProps(
                          block.props
                        );
                        const rootFrame: CanvasFrameNode =
                          layoutCfg.canvasRoot ??
                          buildCanvasRootFromColumns(layoutCfg);

                        const commitNextRoot = (nextRoot: CanvasFrameNode) => {
                          const nextConfig = commitLayoutCanvasRoot(
                            layoutCfg,
                            nextRoot
                          );
                          updateBlockProps(block.id, {
                            ...block.props,
                            ...nextConfig,
                          });
                        };

                        const renderCanvasTreeNode = (
                          node: CanvasNode,
                          depth: number
                        ): React.ReactNode => {
                          const isNodeSelected =
                            activeBlockId === block.id &&
                            activeLayoutNodeId === node.id;
                          const isRootNode =
                            node.kind === 'frame' && node.id === rootFrame.id;
                          const frameKey = `${block.id}:${node.id}`;
                          const isFrameOpen = expandedFrames[frameKey] ?? true;
                          const isDropHere =
                            canvasDropTarget?.blockId === block.id &&
                            canvasDropTarget.nodeId === node.id;
                          const dropPos = isDropHere
                            ? canvasDropTarget.position
                            : null;
                          const dropValid = isDropHere
                            ? canvasDropTarget.valid
                            : false;
                          const nodeRenameKey = `node:${frameKey}`;
                          const nodeDisplayLabel =
                            getCanvasNodeDisplayLabel(node);

                          return (
                            <div key={node.id} className="flex flex-col gap-0.5">
                              <div
                                draggable={!isRootNode}
                                onDragStart={(e) => {
                                  if (isRootNode) return;
                                  e.stopPropagation();
                                  setCanvasDrag({
                                    blockId: block.id,
                                    nodeId: node.id,
                                  });
                                  e.dataTransfer.effectAllowed = 'move';
                                  e.dataTransfer.setData(
                                    'application/x-onyx-canvas-node',
                                    node.id
                                  );
                                }}
                                onDragOver={(e) => {
                                  if (
                                    !canvasDrag ||
                                    canvasDrag.blockId !== block.id
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const rect =
                                    e.currentTarget.getBoundingClientRect();
                                  const relativeY =
                                    rect.height > 0
                                      ? (e.clientY - rect.top) / rect.height
                                      : 0.5;
                                  const isContainer = node.kind === 'frame';
                                  const hasChildren =
                                    isContainer &&
                                    isFrameOpen &&
                                    node.children.length > 0;
                                  const pos = calcTreeDropPosition(
                                    relativeY,
                                    isContainer,
                                    hasChildren
                                  );
                                  const valid = canDropCanvasNode(
                                    rootFrame,
                                    canvasDrag.nodeId,
                                    node.id,
                                    pos
                                  );
                                  e.dataTransfer.dropEffect = valid
                                    ? 'move'
                                    : 'none';
                                  if (
                                    !canvasDropTarget ||
                                    canvasDropTarget.nodeId !== node.id ||
                                    canvasDropTarget.position !== pos ||
                                    canvasDropTarget.valid !== valid
                                  ) {
                                    setCanvasDropTarget({
                                      blockId: block.id,
                                      nodeId: node.id,
                                      position: pos,
                                      valid,
                                    });
                                  }
                                }}
                                onDragLeave={(e) => {
                                  e.stopPropagation();
                                  if (canvasDropTarget?.nodeId === node.id) {
                                    setCanvasDropTarget(null);
                                  }
                                }}
                                onDrop={(e) => {
                                  if (
                                    !canvasDrag ||
                                    canvasDrag.blockId !== block.id
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (
                                    canvasDropTarget &&
                                    canvasDropTarget.nodeId === node.id &&
                                    canvasDropTarget.valid
                                  ) {
                                    const nextRoot = reparentCanvasNodeInTree(
                                      rootFrame,
                                      canvasDrag.nodeId,
                                      node.id,
                                      canvasDropTarget.position
                                    );
                                    commitNextRoot(nextRoot);
                                    setActiveLayoutNode(
                                      block.id,
                                      canvasDrag.nodeId
                                    );
                                  }
                                  setCanvasDrag(null);
                                  setCanvasDropTarget(null);
                                }}
                                onDragEnd={(e) => {
                                  e.stopPropagation();
                                  setCanvasDrag(null);
                                  setCanvasDropTarget(null);
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveLayoutNode(block.id, node.id);
                                }}
                                onDoubleClick={(e) => {
                                  if (isRootNode) return;
                                  e.stopPropagation();
                                  setRenamingKey(nodeRenameKey);
                                  setRenameDraft(nodeDisplayLabel);
                                }}
                                className="group/node relative flex items-center justify-between gap-1 h-7 px-1.5 rounded-md text-[11px] cursor-pointer transition-colors"
                                style={{
                                  paddingLeft: `${4 + depth * 10}px`,
                                  backgroundColor:
                                    isDropHere &&
                                    dropPos === 'inside' &&
                                    dropValid
                                      ? 'var(--studio-selection-soft)'
                                      : isNodeSelected
                                      ? 'var(--studio-selection-soft)'
                                      : 'transparent',
                                  color: isNodeSelected
                                    ? 'var(--studio-selection-text)'
                                    : 'var(--studio-text-secondary)',
                                  border:
                                    isDropHere && dropPos === 'inside'
                                      ? dropValid
                                        ? '1px solid #3B82F6'
                                        : '1px dashed #EF4444'
                                      : '1px solid transparent',
                                  borderTopColor:
                                    isDropHere && dropPos === 'above'
                                      ? dropValid
                                        ? '#3B82F6'
                                        : '#EF4444'
                                      : undefined,
                                  borderTopWidth:
                                    isDropHere && dropPos === 'above'
                                      ? '2px'
                                      : undefined,
                                  borderBottomColor:
                                    isDropHere && dropPos === 'below'
                                      ? dropValid
                                        ? '#3B82F6'
                                        : '#EF4444'
                                      : undefined,
                                  borderBottomWidth:
                                    isDropHere && dropPos === 'below'
                                      ? '2px'
                                      : undefined,
                                }}
                              >
                                <div className="flex items-center gap-1 min-w-0 flex-1">
                                  {!isRootNode && (
                                    <GripVertical
                                      className="w-2.5 h-2.5 shrink-0 opacity-30 group-hover/node:opacity-70 cursor-grab"
                                      style={{ color: 'var(--studio-text-muted)' }}
                                    />
                                  )}
                                  {node.kind === 'frame' ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFrame(frameKey);
                                      }}
                                      className="p-0.5 rounded hover:bg-white/10 shrink-0 cursor-pointer"
                                    >
                                      {isFrameOpen ? (
                                        <ChevronDown className="w-3 h-3" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3" />
                                      )}
                                    </button>
                                  ) : (
                                    <span className="w-3.5 shrink-0" />
                                  )}
                                  {renderCanvasNodeIcon(node)}
                                  {renamingKey === nodeRenameKey ? (
                                    <input
                                      type="text"
                                      autoFocus
                                      value={renameDraft}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) =>
                                        setRenameDraft(e.target.value)
                                      }
                                      onBlur={() => {
                                        const trimmed = renameDraft.trim();
                                        if (trimmed) {
                                          commitNextRoot(
                                            updateCanvasNodeInTree(
                                              rootFrame,
                                              node.id,
                                              (cur) => ({
                                                ...cur,
                                                label: trimmed,
                                              })
                                            )
                                          );
                                        }
                                        setRenamingKey(null);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.currentTarget.blur();
                                        } else if (e.key === 'Escape') {
                                          setRenamingKey(null);
                                        }
                                      }}
                                      className="w-full px-1 py-0 text-[11px] rounded border focus:outline-none"
                                      style={{
                                        backgroundColor:
                                          'var(--studio-surface)',
                                        borderColor: '#3B82F6',
                                        color: 'var(--studio-text-primary)',
                                      }}
                                    />
                                  ) : (
                                    <span
                                      className="truncate font-medium"
                                      title={nodeDisplayLabel}
                                    >
                                      {nodeDisplayLabel}
                                    </span>
                                  )}
                                  {isDropHere &&
                                    dropPos === 'inside' &&
                                    dropValid && (
                                      <span className="ml-1 px-1 py-0.2 rounded text-[9px] font-semibold bg-[#3B82F6] text-white shrink-0">
                                        Dentro
                                      </span>
                                    )}
                                </div>

                                {!isRootNode && (
                                  <div className="flex items-center gap-0.5 opacity-0 group-hover/node:opacity-100 transition-opacity shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        commitNextRoot(
                                          moveCanvasNodeInTree(
                                            rootFrame,
                                            node.id,
                                            'up'
                                          )
                                        );
                                      }}
                                      className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                                      title="Mover acima"
                                    >
                                      <ArrowUp className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        commitNextRoot(
                                          moveCanvasNodeInTree(
                                            rootFrame,
                                            node.id,
                                            'down'
                                          )
                                        );
                                      }}
                                      className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                                      title="Mover abaixo"
                                    >
                                      <ArrowDown className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const wrapped = wrapCanvasNodeInFrame(
                                          rootFrame,
                                          node.id
                                        );
                                        commitNextRoot(wrapped.root);
                                        if (wrapped.wrapperFrameId) {
                                          setActiveLayoutNode(
                                            block.id,
                                            wrapped.wrapperFrameId
                                          );
                                        }
                                      }}
                                      className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                                      title="Envolver em Frame"
                                    >
                                      <BoxSelect className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const dup = duplicateCanvasNodeInTree(
                                          rootFrame,
                                          node.id
                                        );
                                        commitNextRoot(dup.root);
                                        if (dup.newNodeId) {
                                          setActiveLayoutNode(
                                            block.id,
                                            dup.newNodeId
                                          );
                                        }
                                      }}
                                      className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                                      title="Duplicar"
                                    >
                                      <Copy className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        commitNextRoot(
                                          removeCanvasNodeFromTree(
                                            rootFrame,
                                            node.id
                                          )
                                        );
                                        if (activeLayoutNodeId === node.id) {
                                          setActiveLayoutNode(block.id, null);
                                        }
                                      }}
                                      className="p-0.5 rounded hover:bg-red-500/15 text-red-400 cursor-pointer"
                                      title="Excluir"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {node.kind === 'frame' &&
                                isFrameOpen &&
                                node.children.length > 0 && (
                                  <div
                                    className="ml-2.5 pl-1 border-l flex flex-col gap-0.5"
                                    style={{ borderColor: 'var(--studio-border)' }}
                                  >
                                    {node.children.map((child) =>
                                      renderCanvasTreeNode(child, depth + 1)
                                    )}
                                  </div>
                                )}
                            </div>
                          );
                        };

                        return renderCanvasTreeNode(rootFrame, 0);
                      })()
                    ) : childrenConfig ? (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleContainer(block.id)}
                          className="flex items-center justify-between h-6 px-1.5 rounded text-[11px] font-medium hover:bg-white/5 cursor-pointer text-left"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            {isContainerExpanded ? (
                              <ChevronDown className="w-3 h-3 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">
                              {childrenConfig.containerLabel}
                            </span>
                          </span>
                          <span className="text-[10px] opacity-60">
                            {childItems.length}
                          </span>
                        </button>

                        {isContainerExpanded && (
                          <div
                            className="ml-2.5 pl-1.5 border-l flex flex-col gap-0.5"
                            style={{ borderColor: 'var(--studio-border)' }}
                          >
                            {childItems.length === 0 ? (
                              <span
                                className="text-[10px] px-1.5 py-0.5 italic"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                Sem itens
                              </span>
                            ) : (
                              childItems.map((item, itemIdx) => (
                                <button
                                  key={`${block.id}-item-${itemIdx}`}
                                  type="button"
                                  onClick={() => {
                                    handleSelectSection(block);
                                    requestFocusField(
                                      block.id,
                                      childrenConfig.propKey
                                    );
                                  }}
                                  className="flex items-center gap-1.5 h-6 px-1.5 rounded text-[11px] text-left truncate hover:bg-white/5 cursor-pointer transition-colors"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{
                                      backgroundColor: 'var(--studio-selection)',
                                    }}
                                  />
                                  <span className="truncate">
                                    {extractItemLabel(
                                      item,
                                      childrenConfig.itemLabelKey,
                                      itemIdx
                                    )}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectSection(block);
                          const firstContent = schema.fields.find(
                            (f) => f.tab === 'content'
                          );
                          if (firstContent) {
                            requestFocusField(block.id, firstContent.key);
                          }
                        }}
                        className="flex items-center gap-1.5 h-6 px-1.5 rounded text-[11px] text-left hover:bg-white/5 cursor-pointer"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        <Box className="w-3 h-3 shrink-0 opacity-75" />
                        <span>
                          Propriedades (
                          {
                            schema.fields.filter((f) => f.tab === 'content')
                              .length
                          }{' '}
                          campos)
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
