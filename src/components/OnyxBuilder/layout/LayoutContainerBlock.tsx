import React, { useEffect, useMemo, useState } from 'react';
import type { ResponsiveBreakpoint } from '../store/types';
import { buildInteractiveStateCss } from '../utils/sectionStyling';
import {
  CanvasNodeView,
  type CanvasDropTargetState,
  type CanvasFreeDropPayload,
  type CanvasNodeEditContext,
} from './canvas/CanvasNode';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  isTextEditableLeaf,
  walkCanvasNodes,
  type CanvasFrameNode,
  type CanvasSimulateState,
} from './canvas/canvasTypes';
import {
  buildFreeNodeForAtomic,
  buildFreeNodeForPreset,
  type DraggingPaletteItem,
} from './canvas/freeElementPresets';
import {
  insertNodeRelativeToTarget,
  updateCanvasNodeInTree,
  type CanvasDropEdge,
} from './canvas/nodeTreeUtils';
import {
  commitLayoutCanvasRoot,
  normalizeLayoutContainerProps,
  type AtomicElement,
} from './layoutTypes';
import { LayoutInlineTextEditor } from './canvas/LayoutInlineTextEditor';

export interface LayoutContainerBlockProps {
  rawProps: Record<string, unknown>;
  blockId?: string;
  isPreviewMode?: boolean;
  useExternalOverlay?: boolean;
  onNavigatePreview?: (href: string) => void;
  activeBreakpoint?: ResponsiveBreakpoint;
  activeLayoutNodeId?: string | null;
  canvasSimulateState?: CanvasSimulateState;
  draggingPaletteItem?: DraggingPaletteItem | null;
  onClearDraggingPaletteItem?: () => void;
  renderEmbeddedBlock?: (
    blockType: string,
    props: Record<string, unknown>
  ) => React.ReactNode;
  onSelectLayoutNode?: (blockId: string, nodeId: string) => void;
  onLayoutPropsChange?: (nextProps: Record<string, unknown>) => void;
  onInlineEditingChange?: (isEditing: boolean) => void;
  inlineEditNodeRequest?: {
    blockId: string;
    nodeId: string;
    nonce: number;
  } | null;
  onNodeContextMenu?: (
    blockId: string,
    nodeId: string,
    x: number,
    y: number
  ) => void;
}

const MAX_WIDTH_CLASS: Record<string, string> = {
  full: 'w-full',
  '7xl': 'max-w-7xl mx-auto w-full',
  '6xl': 'max-w-6xl mx-auto w-full',
  '5xl': 'max-w-5xl mx-auto w-full',
  '4xl': 'max-w-4xl mx-auto w-full',
};

export const LayoutContainerBlock = ({
  rawProps,
  blockId,
  isPreviewMode = false,
  useExternalOverlay = false,
  onNavigatePreview,
  activeBreakpoint,
  activeLayoutNodeId = null,
  canvasSimulateState = 'none',
  draggingPaletteItem = null,
  onClearDraggingPaletteItem,
  renderEmbeddedBlock,
  onSelectLayoutNode,
  onLayoutPropsChange,
  onInlineEditingChange,
  inlineEditNodeRequest = null,
  onNodeContextMenu,
}: LayoutContainerBlockProps) => {
  const config = useMemo(
    () => normalizeLayoutContainerProps(rawProps),
    [rawProps]
  );
  const canvasRoot: CanvasFrameNode =
    config.canvasRoot ?? buildCanvasRootFromColumns(config);
  const maxWidthClass = MAX_WIDTH_CLASS[config.maxWidth] ?? MAX_WIDTH_CLASS['7xl'];

  const [inlineEditNodeId, setInlineEditNodeId] = useState<string | null>(null);
  const [activeDropTarget, setActiveDropTarget] =
    useState<CanvasDropTargetState | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const clearDrop = () => setActiveDropTarget(null);
    window.addEventListener('dragend', clearDrop);
    window.addEventListener('drop', clearDrop);
    return () => {
      window.removeEventListener('dragend', clearDrop);
      window.removeEventListener('drop', clearDrop);
    };
  }, []);

  useEffect(() => {
    if (
      isPreviewMode ||
      !inlineEditNodeRequest ||
      inlineEditNodeRequest.blockId !== blockId
    ) {
      return;
    }
    const hit = findCanvasNode(canvasRoot, inlineEditNodeRequest.nodeId);
    if (hit && isTextEditableLeaf(hit.node)) {
      setInlineEditNodeId(inlineEditNodeRequest.nodeId);
      onInlineEditingChange?.(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inlineEditNodeRequest?.nonce, isPreviewMode, blockId]);

  const openInline = (nodeId: string) => {
    setInlineEditNodeId(nodeId);
    onInlineEditingChange?.(true);
  };

  const closeInline = () => {
    setInlineEditNodeId(null);
    onInlineEditingChange?.(false);
  };

  const handleDropFreePayload = (
    targetNodeId: string,
    position: CanvasDropEdge,
    payload: CanvasFreeDropPayload
  ) => {
    const built =
      payload.kind === 'atomic'
        ? buildFreeNodeForAtomic(payload.atomicType)
        : buildFreeNodeForPreset(payload.presetId);
    const nextRoot = insertNodeRelativeToTarget(
      canvasRoot,
      targetNodeId,
      position,
      built.node
    );
    const nextConfig = commitLayoutCanvasRoot(config, nextRoot);
    onLayoutPropsChange?.({ ...rawProps, ...nextConfig });
    setActiveDropTarget(null);
    onClearDraggingPaletteItem?.();
    if (blockId && onSelectLayoutNode) {
      onSelectLayoutNode(blockId, built.focusNodeId);
    }
  };

  const editCtx: CanvasNodeEditContext =
    blockId && onSelectLayoutNode
      ? {
          blockId,
          activeNodeId: activeLayoutNodeId,
          simulateState: isPreviewMode ? 'none' : canvasSimulateState,
          isPreviewMode,
          useExternalOverlay,
          stackOnMobile: config.stackOnMobile,
          activeBreakpoint,
          rootIsGrid: true,
          rootNodeId: canvasRoot.id,
          draggingPaletteItem,
          renderEmbeddedBlock,
          onNavigatePreview,
          onSelectNode: (nodeId) => onSelectLayoutNode(blockId, nodeId),
          onDoubleClickTextNode: openInline,
          onContextMenuNode: onNodeContextMenu
            ? (node, x, y) => onNodeContextMenu(blockId, node.id, x, y)
            : undefined,
          activeDropTarget,
          onDragHoverTarget: setActiveDropTarget,
          onDropFreePayload: handleDropFreePayload,
        }
      : {
          blockId: blockId ?? 'layout',
          activeNodeId: null,
          simulateState: 'none',
          isPreviewMode,
          useExternalOverlay,
          stackOnMobile: config.stackOnMobile,
          activeBreakpoint,
          rootIsGrid: true,
          renderEmbeddedBlock,
          onNavigatePreview,
          onSelectNode: () => {},
        };

  let containsEmbeddedBlock = false;
  walkCanvasNodes(canvasRoot, ({ node }) => {
    if (node.kind === 'leaf' && node.element.type === 'embedded-block') {
      containsEmbeddedBlock = true;
    }
  });

  const scopedNodesCss = useMemo(() => {
    const parts: string[] = [];
    walkCanvasNodes(canvasRoot, ({ node }) => {
      const safeId = node.id.replace(/[^a-zA-Z0-9_-]/g, '');
      if (!safeId) return;
      const statesCss = buildInteractiveStateCss(
        `[data-canvas-node-id="${safeId}"]`,
        node.style?.interactiveStates
      );
      if (statesCss) parts.push(statesCss);
    });
    return parts.join('\n');
  }, [canvasRoot]);

  const applyElementPatch = (nodeId: string, patch: Partial<AtomicElement>) => {
    const hit = findCanvasNode(canvasRoot, nodeId);
    if (!hit || hit.node.kind !== 'leaf') return;
    const nextElement = { ...hit.node.element, ...patch } as AtomicElement;
    const nextRoot = updateCanvasNodeInTree(canvasRoot, nodeId, (node) =>
      node.kind === 'leaf' ? { ...node, element: nextElement } : node
    );
    const nextConfig = commitLayoutCanvasRoot(config, nextRoot);
    onLayoutPropsChange?.({ ...rawProps, ...nextConfig });
    closeInline();
  };

  const inlineLeaf =
    inlineEditNodeId && !isPreviewMode
      ? findCanvasNode(canvasRoot, inlineEditNodeId)
      : null;

  return (
    <section
      className={`${containsEmbeddedBlock ? 'py-0' : 'py-6'} ${maxWidthClass}`}
    >
      {scopedNodesCss && <style>{scopedNodesCss}</style>}
      <div className="w-full relative" data-layout-canvas-root="true">
        <CanvasNodeView node={canvasRoot} edit={editCtx} />
      </div>
      {inlineLeaf?.node.kind === 'leaf' ? (
        <LayoutInlineTextEditor
          element={inlineLeaf.node.element}
          onCommit={(next) => applyElementPatch(inlineEditNodeId!, next)}
          onCancel={closeInline}
        />
      ) : null}
    </section>
  );
};
