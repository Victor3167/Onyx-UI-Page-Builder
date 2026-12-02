import { generateBuilderId } from '../../store/types';
import {
  ATOMIC_ELEMENT_TYPES,
  createDefaultAtomicElement,
  type AtomicElement,
  type AtomicElementType,
} from '../layoutTypes';
import type {
  CanvasFrameNode,
  CanvasLeafNode,
  CanvasNode,
} from './canvasTypes';

export interface CanvasNodeIndexes {
  nodeMap: Map<string, CanvasNode>;
  parentMap: Map<string, string | null>;
}

const rootIndexCache = new WeakMap<CanvasFrameNode, CanvasNodeIndexes>();

/**
 * Cached O(1) lookup index for a canvas tree (WeakMap-backed per root reference).
 */
export function getCanvasNodeIndexes(root: CanvasFrameNode): CanvasNodeIndexes {
  const cached = rootIndexCache.get(root);
  if (cached) return cached;

  const nodeMap = new Map<string, CanvasNode>();
  const parentMap = new Map<string, string | null>();

  const walk = (node: CanvasNode, parentId: string | null) => {
    nodeMap.set(node.id, node);
    parentMap.set(node.id, parentId);
    if (node.kind === 'frame') {
      for (const child of node.children) {
        walk(child, node.id);
      }
    }
  };

  walk(root, null);
  const built = { nodeMap, parentMap };
  rootIndexCache.set(root, built);
  return built;
}

/**
 * Returns the ordered ancestor chain from root down to the target node.
 */
export function findCanvasNodeAncestors(
  root: CanvasFrameNode,
  nodeId: string
): CanvasNode[] {
  const { nodeMap, parentMap } = getCanvasNodeIndexes(root);
  if (!nodeMap.has(nodeId)) return [];

  const chain: CanvasNode[] = [];
  let cursor: string | null | undefined = nodeId;
  const guard = new Set<string>();

  while (cursor && !guard.has(cursor)) {
    guard.add(cursor);
    const node = nodeMap.get(cursor);
    if (!node) break;
    chain.unshift(node);
    cursor = parentMap.get(cursor) ?? null;
  }

  return chain;
}

export function findCanvasParentFrame(
  root: CanvasFrameNode,
  nodeId: string
): CanvasFrameNode | null {
  const { nodeMap, parentMap } = getCanvasNodeIndexes(root);
  const parentId = parentMap.get(nodeId);
  if (!parentId) return null;
  const parent = nodeMap.get(parentId);
  return parent && parent.kind === 'frame' ? parent : null;
}

export function createEmptyFrameNode(label = 'Frame'): CanvasFrameNode {
  return {
    kind: 'frame',
    id: generateBuilderId('frame'),
    label,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    gap: 12,
    position: 'relative',
    sizing: { widthMode: 'fill' },
    children: [],
  };
}

export function createLeafNodeFromType(type: AtomicElementType): CanvasLeafNode {
  const element = createDefaultAtomicElement(type);
  return {
    kind: 'leaf',
    id: element.id,
    element,
    position: 'relative',
    sizing: { widthMode: 'fill' },
  };
}

export function getCanvasNodeDisplayLabel(node: CanvasNode): string {
  if (node.kind === 'frame') {
    return node.label?.trim() || (node.id === 'layout-root' ? 'Layout Raiz' : 'Frame');
  }
  if (node.label?.trim()) return node.label.trim();
  const el = node.element;
  if (el.type === 'heading' || el.type === 'paragraph') {
    const clean = el.text.trim();
    if (clean) return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
  }
  if (el.type === 'button') {
    const clean = el.label.trim();
    if (clean) return `Botão: ${clean}`;
  }
  if (el.type === 'embedded-block') {
    return el.label?.trim() || el.embeddedBlockType;
  }
  const meta = ATOMIC_ELEMENT_TYPES.find((t) => t.type === el.type);
  return meta?.label ?? el.type;
}

export function updateCanvasNodeInTree(
  root: CanvasFrameNode,
  nodeId: string,
  updater: (node: CanvasNode) => CanvasNode
): CanvasFrameNode {
  const visit = (node: CanvasNode): CanvasNode => {
    const base =
      node.kind === 'frame'
        ? ({ ...node, children: node.children.map(visit) } as CanvasFrameNode)
        : node;
    return base.id === nodeId ? updater(base) : base;
  };
  const updated = visit(root);
  return updated.kind === 'frame' ? updated : root;
}

export function insertCanvasNodeInTree(
  root: CanvasFrameNode,
  parentFrameId: string | null,
  newNode: CanvasNode,
  index?: number
): CanvasFrameNode {
  const targetId = parentFrameId || root.id;
  return updateCanvasNodeInTree(root, targetId, (node) => {
    if (node.kind !== 'frame') return node;
    const nextChildren = [...node.children];
    if (
      typeof index === 'number' &&
      index >= 0 &&
      index <= nextChildren.length
    ) {
      nextChildren.splice(index, 0, newNode);
    } else {
      nextChildren.push(newNode);
    }
    return { ...node, children: nextChildren };
  });
}

export function isRootCanvasNode(
  root: CanvasFrameNode,
  nodeId: string
): boolean {
  return nodeId === root.id || nodeId === 'layout-root';
}

export function removeCanvasNodeFromTree(
  root: CanvasFrameNode,
  nodeId: string
): CanvasFrameNode {
  if (isRootCanvasNode(root, nodeId)) return root;
  const visit = (frame: CanvasFrameNode): CanvasFrameNode => ({
    ...frame,
    children: frame.children
      .filter((c) => c.id !== nodeId)
      .map((c) => (c.kind === 'frame' ? visit(c) : c)),
  });
  return visit(root);
}

export function cloneCanvasNodeWithNewIds(node: CanvasNode): CanvasNode {
  if (node.kind === 'leaf') {
    const nextElId = generateBuilderId('el');
    const nextElement: AtomicElement = {
      ...structuredClone(node.element),
      id: nextElId,
    };
    return {
      ...structuredClone(node),
      id: nextElId,
      element: nextElement,
    };
  }
  return {
    ...structuredClone(node),
    id: generateBuilderId('frame'),
    label: node.label ? `${node.label} (cópia)` : 'Frame (cópia)',
    children: node.children.map(cloneCanvasNodeWithNewIds),
  };
}

export function duplicateCanvasNodeInTree(
  root: CanvasFrameNode,
  nodeId: string
): { root: CanvasFrameNode; newNodeId: string | null } {
  if (nodeId === root.id) return { root, newNodeId: null };
  let createdId: string | null = null;

  const visit = (frame: CanvasFrameNode): CanvasFrameNode => {
    const idx = frame.children.findIndex((c) => c.id === nodeId);
    if (idx !== -1) {
      const cloned = cloneCanvasNodeWithNewIds(frame.children[idx]);
      createdId = cloned.id;
      const nextChildren = [...frame.children];
      nextChildren.splice(idx + 1, 0, cloned);
      return { ...frame, children: nextChildren };
    }
    return {
      ...frame,
      children: frame.children.map((c) => (c.kind === 'frame' ? visit(c) : c)),
    };
  };

  return { root: visit(root), newNodeId: createdId };
}

export function moveCanvasNodeInTree(
  root: CanvasFrameNode,
  nodeId: string,
  direction: 'up' | 'down'
): CanvasFrameNode {
  if (nodeId === root.id) return root;

  const visit = (frame: CanvasFrameNode): CanvasFrameNode => {
    const idx = frame.children.findIndex((c) => c.id === nodeId);
    if (idx !== -1) {
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= frame.children.length) return frame;
      const nextChildren = [...frame.children];
      const [moved] = nextChildren.splice(idx, 1);
      nextChildren.splice(targetIdx, 0, moved);
      return { ...frame, children: nextChildren };
    }
    return {
      ...frame,
      children: frame.children.map((c) => (c.kind === 'frame' ? visit(c) : c)),
    };
  };

  return visit(root);
}

export function wrapCanvasNodeInFrame(
  root: CanvasFrameNode,
  nodeId: string,
  frameLabel = 'Frame Grupo'
): { root: CanvasFrameNode; wrapperFrameId: string | null } {
  if (nodeId === root.id) return { root, wrapperFrameId: null };
  let createdFrameId: string | null = null;

  const visit = (frame: CanvasFrameNode): CanvasFrameNode => {
    const idx = frame.children.findIndex((c) => c.id === nodeId);
    if (idx !== -1) {
      const target = frame.children[idx];
      const wrapper: CanvasFrameNode = {
        ...createEmptyFrameNode(frameLabel),
        children: [target],
      };
      createdFrameId = wrapper.id;
      const nextChildren = [...frame.children];
      nextChildren[idx] = wrapper;
      return { ...frame, children: nextChildren };
    }
    return {
      ...frame,
      children: frame.children.map((c) => (c.kind === 'frame' ? visit(c) : c)),
    };
  };

  return { root: visit(root), wrapperFrameId: createdFrameId };
}

export type TreeDropPosition = 'above' | 'below' | 'inside';

/**
 * Checks whether `candidateId` is inside `ancestorId`'s subtree.
 */
export function isCanvasDescendant(
  root: CanvasFrameNode,
  ancestorId: string,
  candidateId: string
): boolean {
  const { nodeMap, parentMap } = getCanvasNodeIndexes(root);
  if (!nodeMap.has(ancestorId) || !nodeMap.has(candidateId)) return false;

  let cursor = parentMap.get(candidateId) ?? null;
  const guard = new Set<string>();
  while (cursor && !guard.has(cursor)) {
    if (cursor === ancestorId) return true;
    guard.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }
  return false;
}

/**
 * Calculates 3-zone drop position (above / inside / below) for a container
 * and 2-zone (above / below) for leaf nodes based on cursor relative Y (0..1).
 */
export function calcTreeDropPosition(
  relativeY: number,
  isContainer: boolean,
  hasVisibleChildren: boolean
): TreeDropPosition {
  if (isContainer) {
    const edge = hasVisibleChildren ? 0.18 : 0.22;
    if (relativeY < edge) return 'above';
    if (relativeY > 1 - edge) return 'below';
    return 'inside';
  }
  return relativeY < 0.5 ? 'above' : 'below';
}

/**
 * Validates tree reparenting: blocks cycles (ancestor -> descendant), self-drops,
 * root moves, and dropping inside leaf nodes.
 */
export function canDropCanvasNode(
  root: CanvasFrameNode,
  draggedId: string,
  targetId: string,
  position: TreeDropPosition
): boolean {
  if (!draggedId || !targetId) return false;
  if (draggedId === root.id) return false;
  if (draggedId === targetId) return false;

  const { nodeMap } = getCanvasNodeIndexes(root);
  const dragged = nodeMap.get(draggedId);
  const target = nodeMap.get(targetId);
  if (!dragged || !target) return false;

  if (targetId === root.id && position !== 'inside') return false;
  if (position === 'inside' && target.kind !== 'frame') return false;
  if (dragged.kind === 'frame' && isCanvasDescendant(root, draggedId, targetId)) {
    return false;
  }

  return true;
}

/**
 * Moves a node in the canvas tree to `above` / `below` a sibling or `inside` a frame.
 */
export function reparentCanvasNodeInTree(
  root: CanvasFrameNode,
  draggedId: string,
  targetId: string,
  position: TreeDropPosition
): CanvasFrameNode {
  if (!canDropCanvasNode(root, draggedId, targetId, position)) return root;

  const { nodeMap } = getCanvasNodeIndexes(root);
  const draggedNode = nodeMap.get(draggedId);
  if (!draggedNode) return root;

  const withoutDragged = removeCanvasNodeFromTree(root, draggedId);

  if (position === 'inside') {
    return insertCanvasNodeInTree(withoutDragged, targetId, draggedNode);
  }

  const insertRelative = (frame: CanvasFrameNode): CanvasFrameNode => {
    const targetIdx = frame.children.findIndex((c) => c.id === targetId);
    if (targetIdx !== -1) {
      const insertAt = position === 'above' ? targetIdx : targetIdx + 1;
      const nextChildren = [...frame.children];
      nextChildren.splice(insertAt, 0, draggedNode);
      return { ...frame, children: nextChildren };
    }
    return {
      ...frame,
      children: frame.children.map((c) =>
        c.kind === 'frame' ? insertRelative(c) : c
      ),
    };
  };

  return insertRelative(withoutDragged);
}

export type CanvasDropEdge = 'inside' | 'above' | 'below';

/**
 * Resolves the primary content container frame of a free `LayoutContainer`
 * when no specific `activeLayoutNodeId` is selected.
 */
export function resolveDefaultContainerFrameId(root: CanvasFrameNode): string {
  if (root.children.length === 1 && root.children[0].kind === 'frame') {
    return root.children[0].id;
  }
  return root.id;
}

/**
 * Inserts a newly created `CanvasNode` relative to `targetNodeId`:
 * - `inside` on a `frame` appends inside that frame;
 * - `above` / `below` (or any drop targeting a `leaf`) inserts as a sibling
 *   in the parent frame at the exact position.
 */
export function insertNodeRelativeToTarget(
  root: CanvasFrameNode,
  targetNodeId: string,
  position: CanvasDropEdge,
  newNode: CanvasNode
): CanvasFrameNode {
  const { nodeMap } = getCanvasNodeIndexes(root);
  const target = nodeMap.get(targetNodeId);
  if (!target) {
    return insertCanvasNodeInTree(root, resolveDefaultContainerFrameId(root), newNode);
  }

  if (position === 'inside' && target.kind === 'frame') {
    return insertCanvasNodeInTree(root, target.id, newNode);
  }

  const parentFrame = findCanvasParentFrame(root, targetNodeId);
  if (!parentFrame) {
    return insertCanvasNodeInTree(root, root.id, newNode);
  }

  const targetIdx = parentFrame.children.findIndex((c) => c.id === targetNodeId);
  const insertAt =
    position === 'above'
      ? Math.max(0, targetIdx)
      : targetIdx >= 0
      ? targetIdx + 1
      : parentFrame.children.length;

  return insertCanvasNodeInTree(root, parentFrame.id, newNode, insertAt);
}

export function canMoveCanvasNode(
  root: CanvasFrameNode,
  nodeId: string
): { canMoveUp: boolean; canMoveDown: boolean } {
  if (isRootCanvasNode(root, nodeId)) {
    return { canMoveUp: false, canMoveDown: false };
  }
  const parent = findCanvasParentFrame(root, nodeId);
  if (!parent) return { canMoveUp: false, canMoveDown: false };
  const idx = parent.children.findIndex((c) => c.id === nodeId);
  return {
    canMoveUp: idx > 0,
    canMoveDown: idx >= 0 && idx < parent.children.length - 1,
  };
}

/**
 * Selects a neighboring sibling (or the non-root parent frame) after removing
 * a node from `root`. Returns `null` when only the root section remains.
 */
export function resolveNextSelectionAfterNodeDelete(
  root: CanvasFrameNode,
  nodeId: string
): string | null {
  if (isRootCanvasNode(root, nodeId)) return null;
  const parent = findCanvasParentFrame(root, nodeId);
  if (!parent) return null;
  const idx = parent.children.findIndex((c) => c.id === nodeId);
  const remaining = parent.children.filter((c) => c.id !== nodeId);
  if (remaining.length > 0) {
    const safeIdx = Math.min(Math.max(0, idx), remaining.length - 1);
    return remaining[safeIdx].id;
  }
  if (!isRootCanvasNode(root, parent.id)) {
    return parent.id;
  }
  return null;
}

export type DeleteShortcutResolution =
  | { action: 'none' }
  | { action: 'delete-node'; blockId: string; nodeId: string }
  | { action: 'delete-block'; blockId: string };

/**
 * Pure keyboard `Delete`/`Backspace` target resolution: deletes ONLY the active
 * non-root canvas node when `activeLayoutNodeId` is selected, falling back to
 * deleting the section only when no free node is selected.
 */
export function resolveDeleteShortcutAction(opts: {
  isPreviewMode: boolean;
  isInlineEditing: boolean;
  isEditableTarget: boolean;
  hasOpenModal: boolean;
  activeBlockId: string | null;
  activeBlockType: string | null;
  activeLayoutNodeId: string | null;
  canvasRoot?: CanvasFrameNode | null;
}): DeleteShortcutResolution {
  if (
    opts.isPreviewMode ||
    opts.isInlineEditing ||
    opts.isEditableTarget ||
    opts.hasOpenModal ||
    !opts.activeBlockId
  ) {
    return { action: 'none' };
  }

  if (opts.activeBlockType === 'LayoutContainer' && opts.activeLayoutNodeId) {
    if (opts.activeLayoutNodeId === 'layout-root') {
      return { action: 'none' };
    }
    if (
      opts.canvasRoot &&
      isRootCanvasNode(opts.canvasRoot, opts.activeLayoutNodeId)
    ) {
      return { action: 'none' };
    }
    return {
      action: 'delete-node',
      blockId: opts.activeBlockId,
      nodeId: opts.activeLayoutNodeId,
    };
  }

  return { action: 'delete-block', blockId: opts.activeBlockId };
}
