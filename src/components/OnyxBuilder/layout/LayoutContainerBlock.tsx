import React, { useMemo, useState } from 'react';
import type { ResponsiveBreakpoint } from '../store/types';
import { buildInteractiveStateCss } from '../utils/sectionStyling';
import { CanvasNodeView, type CanvasNodeEditContext } from './canvas/CanvasNode';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  walkCanvasNodes,
  type CanvasFrameNode,
  type CanvasSimulateState,
} from './canvas/canvasTypes';
import { updateCanvasNodeInTree } from './canvas/nodeTreeUtils';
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
  onSelectLayoutNode?: (blockId: string, nodeId: string) => void;
  onLayoutPropsChange?: (nextProps: Record<string, unknown>) => void;
  onInlineEditingChange?: (isEditing: boolean) => void;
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
  onSelectLayoutNode,
  onLayoutPropsChange,
  onInlineEditingChange,
}: LayoutContainerBlockProps) => {
  const config = useMemo(
    () => normalizeLayoutContainerProps(rawProps),
    [rawProps]
  );
  const canvasRoot: CanvasFrameNode =
    config.canvasRoot ?? buildCanvasRootFromColumns(config);
  const maxWidthClass = MAX_WIDTH_CLASS[config.maxWidth] ?? MAX_WIDTH_CLASS['7xl'];

  const [inlineEditNodeId, setInlineEditNodeId] = useState<string | null>(null);

  const openInline = (nodeId: string) => {
    setInlineEditNodeId(nodeId);
    onInlineEditingChange?.(true);
  };

  const closeInline = () => {
    setInlineEditNodeId(null);
    onInlineEditingChange?.(false);
  };

  const editCtx: CanvasNodeEditContext | undefined =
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
          onNavigatePreview,
          onSelectNode: (nodeId) => onSelectLayoutNode(blockId, nodeId),
          onDoubleClickTextNode: openInline,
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
          onNavigatePreview,
          onSelectNode: () => {},
        };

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
    <section className={`py-6 ${maxWidthClass}`}>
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
