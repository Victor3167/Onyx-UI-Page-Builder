import React from 'react';
import type { ResponsiveBreakpoint } from '../../store/types';
import type {
  CanvasFrameNode,
  CanvasNode as TNode,
  CanvasSimulateState,
} from './canvasTypes';
import { isTextEditableLeaf } from './canvasTypes';
import { frameNodeStyle, leafNodeStyle } from './canvasNodeStyles';
import {
  getCanvasNodeDisplayLabel,
  type CanvasDropEdge,
} from './nodeTreeUtils';
import { renderLayoutAtomicElement } from './layoutAtomicRender';
import { sanitizeCustomClasses } from '../../utils/sectionStyling';
import type {
  DraggingPaletteItem,
  FreeAtomicPresetType,
  FreeCanvasPresetId,
} from './freeElementPresets';

export type CanvasFreeDropPayload =
  | { kind: 'atomic'; atomicType: FreeAtomicPresetType }
  | { kind: 'preset'; presetId: FreeCanvasPresetId };

export interface CanvasDropTargetState {
  nodeId: string;
  position: CanvasDropEdge;
}

export interface CanvasNodeEditContext {
  blockId: string;
  activeNodeId: string | null;
  simulateState: CanvasSimulateState;
  isPreviewMode: boolean;
  useExternalOverlay?: boolean;
  onSelectNode: (nodeId: string) => void;
  onDoubleClickTextNode?: (nodeId: string) => void;
  onContextMenuNode?: (node: TNode, x: number, y: number) => void;
  onNavigatePreview?: (href: string) => void;
  activeBreakpoint?: ResponsiveBreakpoint;
  stackOnMobile?: boolean;
  rootIsGrid?: boolean;
  rootNodeId?: string;
  draggingPaletteItem?: DraggingPaletteItem | null;
  renderEmbeddedBlock?: (
    blockType: string,
    props: Record<string, unknown>
  ) => React.ReactNode;
  activeDropTarget?: CanvasDropTargetState | null;
  onDragHoverTarget?: (target: CanvasDropTargetState | null) => void;
  onDropFreePayload?: (
    targetNodeId: string,
    position: CanvasDropEdge,
    payload: CanvasFreeDropPayload
  ) => void;
}

interface CanvasNodeProps {
  node: TNode;
  edit?: CanvasNodeEditContext;
}

export function isFreePaletteItem(
  item?: DraggingPaletteItem | null
): boolean {
  return Boolean(
    item && (item.kind === 'free-atomic' || item.kind === 'free-preset')
  );
}

export function resolveFreeDropPayload(
  dt: DataTransfer | null | undefined,
  draggingItem?: DraggingPaletteItem | null
): CanvasFreeDropPayload | null {
  if (draggingItem?.kind === 'free-atomic') {
    return { kind: 'atomic', atomicType: draggingItem.value };
  }
  if (draggingItem?.kind === 'free-preset') {
    return { kind: 'preset', presetId: draggingItem.value };
  }
  if (!dt) return null;
  const atomicType = dt.getData('application/x-onyx-free-atomic');
  if (
    atomicType === 'heading' ||
    atomicType === 'paragraph' ||
    atomicType === 'button' ||
    atomicType === 'image' ||
    atomicType === 'video' ||
    atomicType === 'embed' ||
    atomicType === 'divider'
  ) {
    return { kind: 'atomic', atomicType };
  }
  const presetId = dt.getData('application/x-onyx-free-preset');
  if (
    presetId === 'section-frame' ||
    presetId === 'flex-row-2' ||
    presetId === 'grid-3-cards' ||
    presetId === 'hero-free' ||
    presetId === 'container' ||
    presetId === 'rows' ||
    presetId === 'columns' ||
    presetId === 'grid' ||
    presetId === 'block' ||
    presetId === 'separator'
  ) {
    return { kind: 'preset', presetId };
  }
  return null;
}

function hasFreeDragPayload(
  dt: DataTransfer,
  draggingItem?: DraggingPaletteItem | null
): boolean {
  if (isFreePaletteItem(draggingItem)) return true;
  const types = Array.from(dt.types ?? []);
  return (
    types.includes('application/x-onyx-free-atomic') ||
    types.includes('application/x-onyx-free-preset')
  );
}

function selectionRing(
  isActive: boolean,
  isEdit: boolean,
  useExternalOverlay?: boolean
): string {
  if (!isEdit || useExternalOverlay) return '';
  return isActive
    ? 'outline outline-2 outline-[#3B82F6] outline-offset-2 z-[2]'
    : 'hover:outline hover:outline-1 hover:outline-[#3B82F6]/55 hover:outline-offset-1';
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

  const isRootFrame =
    node.kind === 'frame' &&
    (node.id === 'layout-root' || node.id === edit?.rootNodeId);

  const handleClick = (e: React.MouseEvent) => {
    if (!isEdit || !edit) return;
    e.stopPropagation();
    edit.onSelectNode(node.id);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEdit || !edit?.onContextMenuNode || isRootFrame) return;
    e.preventDefault();
    e.stopPropagation();
    edit.onSelectNode(node.id);
    edit.onContextMenuNode(node, e.clientX, e.clientY);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!isEdit || !edit || !isTextEditableLeaf(node)) return;
    e.preventDefault();
    e.stopPropagation();
    edit.onDoubleClickTextNode?.(node.id);
  };

  const handleLeafDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEdit || !edit || !hasFreeDragPayload(e.dataTransfer, edit.draggingPaletteItem)) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    const rect = e.currentTarget.getBoundingClientRect();
    const pos: CanvasDropEdge =
      e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
    if (
      edit.activeDropTarget?.nodeId !== node.id ||
      edit.activeDropTarget.position !== pos
    ) {
      edit.onDragHoverTarget?.({ nodeId: node.id, position: pos });
    }
  };

  const handleFrameDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEdit || !edit || !hasFreeDragPayload(e.dataTransfer, edit.draggingPaletteItem)) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (
      edit.activeDropTarget?.nodeId !== node.id ||
      edit.activeDropTarget.position !== 'inside'
    ) {
      edit.onDragHoverTarget?.({ nodeId: node.id, position: 'inside' });
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEdit || !edit) return;
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) return;
    if (edit.activeDropTarget?.nodeId === node.id) {
      edit.onDragHoverTarget?.(null);
    }
  };

  const handleLeafDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEdit || !edit) return;
    const payload = resolveFreeDropPayload(e.dataTransfer, edit.draggingPaletteItem);
    if (!payload) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const pos: CanvasDropEdge =
      e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
    edit.onDropFreePayload?.(node.id, pos, payload);
    edit.onDragHoverTarget?.(null);
  };

  const handleFrameDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEdit || !edit) return;
    const payload = resolveFreeDropPayload(e.dataTransfer, edit.draggingPaletteItem);
    if (!payload) return;
    e.preventDefault();
    e.stopPropagation();
    edit.onDropFreePayload?.(node.id, 'inside', payload);
    edit.onDragHoverTarget?.(null);
  };

  if (node.kind === 'leaf') {
    const customCls = sanitizeCustomClasses(node.style?.customClasses).join(' ');
    const dropPos =
      isEdit && edit?.activeDropTarget?.nodeId === node.id
        ? edit.activeDropTarget.position
        : null;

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
        onContextMenu={handleContextMenu}
        onDragOver={handleLeafDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleLeafDrop}
      >
        {dropPos === 'above' && (
          <div
            data-builder-ui="true"
            data-inline-ignore="true"
            className="pointer-events-none absolute -top-1 left-0 right-0 z-30 h-0.5 rounded-full flex items-center"
            style={{ backgroundColor: '#16A34A' }}
          >
            <span
              className="w-2 h-2 -ml-1 rounded-full shrink-0"
              style={{ backgroundColor: '#16A34A' }}
            />
          </div>
        )}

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
          renderEmbeddedBlock: edit?.renderEmbeddedBlock,
        })}

        {dropPos === 'below' && (
          <div
            data-builder-ui="true"
            data-inline-ignore="true"
            className="pointer-events-none absolute -bottom-1 left-0 right-0 z-30 h-0.5 rounded-full flex items-center"
            style={{ backgroundColor: '#16A34A' }}
          >
            <span
              className="w-2 h-2 -ml-1 rounded-full shrink-0"
              style={{ backgroundColor: '#16A34A' }}
            />
          </div>
        )}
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
  const isDropInside =
    isEdit &&
    edit?.activeDropTarget?.nodeId === frame.id &&
    edit.activeDropTarget.position === 'inside';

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
      onContextMenu={handleContextMenu}
      onDragOver={handleFrameDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleFrameDrop}
    >
      {isDropInside && (
        <div
          data-builder-ui="true"
          data-inline-ignore="true"
          className="pointer-events-none absolute inset-0 z-30 rounded-[inherit]"
          style={{
            border: '2px solid #16A34A',
            backgroundColor: 'rgba(22, 163, 74, 0.1)',
          }}
        >
          <span
            className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-semibold leading-tight shadow-md whitespace-nowrap"
            style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
          >
            Soltar dentro de: {getCanvasNodeDisplayLabel(frame)}
          </span>
        </div>
      )}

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
          Frame vazio · Arraste ou insira elementos aqui
        </div>
      ) : (
        frame.children.map((child) => (
          <CanvasNodeView key={child.id} node={child} edit={edit} />
        ))
      )}
    </div>
  );
};
