import React from 'react';
import type { ResponsiveBreakpoint } from '../../store/types';
import type {
  CanvasFrameNode,
  CanvasNode as TNode,
  CanvasSimulateState,
} from './canvasTypes';
import { isTextEditableLeaf } from './canvasTypes';
import { frameNodeStyle, leafNodeStyle } from './canvasNodeStyles';
import { getCanvasNodeDisplayLabel } from './nodeTreeUtils';
import { renderLayoutAtomicElement } from './layoutAtomicRender';
import { sanitizeCustomClasses } from '../../utils/sectionStyling';

export interface CanvasNodeEditContext {
  blockId: string;
  activeNodeId: string | null;
  simulateState: CanvasSimulateState;
  isPreviewMode: boolean;
  useExternalOverlay?: boolean;
  onSelectNode: (nodeId: string) => void;
  onDoubleClickTextNode?: (nodeId: string) => void;
  onNavigatePreview?: (href: string) => void;
  activeBreakpoint?: ResponsiveBreakpoint;
  stackOnMobile?: boolean;
  rootIsGrid?: boolean;
}

interface CanvasNodeProps {
  node: TNode;
  edit?: CanvasNodeEditContext;
}

function selectionRing(
  isActive: boolean,
  isEdit: boolean,
  useExternalOverlay?: boolean
): string {
  if (!isEdit || useExternalOverlay) return '';
  return isActive
    ? 'outline outline-2 outline-[#16A34A] outline-offset-2 z-[2]'
    : 'hover:outline hover:outline-1 hover:outline-[#16A34A]/55 hover:outline-offset-1';
}

export const CanvasNodeView = ({ node, edit }: CanvasNodeProps) => {
  const isEdit = Boolean(edit && !edit.isPreviewMode);
  const isActive = isEdit && edit?.activeNodeId === node.id;
  const simulateOnNode =
    isEdit &&
    isActive &&
    edit?.simulateState &&
    edit.simulateState !== 'none'
      ? edit.simulateState
      : undefined;

  const isRootFrame = node.kind === 'frame' && node.id === 'layout-root';

  const handleClick = (e: React.MouseEvent) => {
    if (!isEdit || !edit) return;
    e.stopPropagation();
    edit.onSelectNode(node.id);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!isEdit || !edit || !isTextEditableLeaf(node)) return;
    e.preventDefault();
    e.stopPropagation();
    edit.onDoubleClickTextNode?.(node.id);
  };

  if (node.kind === 'leaf') {
    const customCls = sanitizeCustomClasses(node.style?.customClasses).join(' ');
    return (
      <div
        data-canvas-node-id={node.id}
        data-canvas-node-kind="leaf"
        data-simulate-state={simulateOnNode}
        className={`w-full min-w-0 relative ${selectionRing(
          Boolean(isActive),
          isEdit,
          edit?.useExternalOverlay
        )} ${customCls}`.trim()}
        style={leafNodeStyle(node)}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {isActive && !edit?.isPreviewMode && !edit?.useExternalOverlay && (
          <span
            data-builder-ui="true"
            data-inline-ignore="true"
            className="pointer-events-none absolute -top-4 left-0 z-20 px-1.5 py-0.5 rounded text-[9px] font-semibold leading-none whitespace-nowrap shadow"
            style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
          >
            {getCanvasNodeDisplayLabel(node)}
          </span>
        )}
        {renderLayoutAtomicElement(node.element, {
          isPreviewMode: edit?.isPreviewMode ?? false,
          onNavigatePreview: edit?.onNavigatePreview,
          simulateState: simulateOnNode,
        })}
      </div>
    );
  }

  const frame = node as CanvasFrameNode;
  const customCls = sanitizeCustomClasses(frame.style?.customClasses).join(' ');
  const stackClass =
    isRootFrame &&
    edit?.stackOnMobile &&
    edit.activeBreakpoint === 'mobile'
      ? 'max-md:!grid-cols-1'
      : '';

  return (
    <div
      data-canvas-node-id={frame.id}
      data-canvas-node-kind="frame"
      data-simulate-state={simulateOnNode}
      className={`min-w-0 relative ${stackClass} ${
        isRootFrame
          ? ''
          : selectionRing(
              Boolean(isActive),
              isEdit,
              edit?.useExternalOverlay
            )
      } ${customCls}`.trim()}
      style={frameNodeStyle(frame)}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      {isActive &&
        !isRootFrame &&
        !edit?.isPreviewMode &&
        !edit?.useExternalOverlay && (
        <span
          data-builder-ui="true"
          data-inline-ignore="true"
          className="pointer-events-none absolute -top-4 left-0 z-20 px-1.5 py-0.5 rounded text-[9px] font-semibold leading-none whitespace-nowrap shadow"
          style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
        >
          {getCanvasNodeDisplayLabel(frame)}
        </span>
      )}
      {frame.children.length === 0 && isEdit ? (
        <div
          data-builder-ui="true"
          className="p-4 rounded-xl border border-dashed border-zinc-500/35 text-center text-xs opacity-55"
        >
          Frame vazio · Adicione elementos no inspetor
        </div>
      ) : (
        frame.children.map((child) => (
          <CanvasNodeView key={child.id} node={child} edit={edit} />
        ))
      )}
    </div>
  );
};
