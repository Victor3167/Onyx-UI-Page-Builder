import React, { useRef, useState } from 'react';
import {
  FlaskConical,
  GripVertical,
  Link2,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { DragControls } from 'framer-motion';
import type { BlockVariant, BuilderBlockType } from './store/types';
import { getBlockSchema } from './registry/blockRegistry';
import type { DraggingPaletteItem } from './layout/canvas/freeElementPresets';
import {
  isFreePaletteItem,
  resolveFreeDropPayload,
  type CanvasFreeDropPayload,
} from './layout/canvas/CanvasNode';
import {
  InlineTextEditor,
  resolveInlineEditOrFallback,
  type InlineEditSession,
} from './InlineTextEditor';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface EditableBlockWrapperProps {
  id: string;
  type: string;
  label?: string;
  symbolId?: string;
  variants?: BlockVariant[];
  activeVariantId?: string;
  props?: Record<string, unknown>;
  canvasScale?: number;
  isFullBleed?: boolean;
  isActive: boolean;
  hasActiveChildNode?: boolean;
  onClick: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onSaveAsSymbol?: (id: string, name: string) => void;
  onDetachSymbol?: (id: string) => void;
  onEnableVariants?: (id: string) => void;
  onSelectVariant?: (id: string, variantId: string) => void;
  onInlineUpdateProps?: (id: string, nextProps: Record<string, unknown>) => void;
  onInlineFallback?: (id: string, fieldKey: string) => void;
  hasCopiedStyle?: boolean;
  onCopyStyle?: (id: string) => void;
  onPasteStyle?: (id: string) => void;
  onOpenContextMenu?: (id: string, x: number, y: number) => void;
  draggingPaletteItem?: DraggingPaletteItem | null;
  onDropFreeOnClosedBlock?: (
    blockId: string,
    position: 'above' | 'below',
    payload: CanvasFreeDropPayload
  ) => void;
  dragControls?: DragControls;
  children: React.ReactNode;
}

export const EditableBlockWrapper = ({
  id,
  type,
  label,
  symbolId,
  variants,
  activeVariantId,
  props,
  canvasScale = 1,
  isFullBleed = false,
  isActive,
  hasActiveChildNode = false,
  onClick,
  onMoveUp: _onMoveUp,
  onMoveDown: _onMoveDown,
  onDelete: _onDelete,
  onDuplicate: _onDuplicate,
  onSaveAsSymbol: _onSaveAsSymbol,
  onDetachSymbol: _onDetachSymbol,
  onEnableVariants: _onEnableVariants,
  onSelectVariant,
  onInlineUpdateProps,
  onInlineFallback,
  hasCopiedStyle: _hasCopiedStyle = false,
  onCopyStyle: _onCopyStyle,
  onPasteStyle: _onPasteStyle,
  onOpenContextMenu,
  draggingPaletteItem = null,
  onDropFreeOnClosedBlock,
  dragControls,
  children,
}: EditableBlockWrapperProps) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [inlineSession, setInlineSession] = useState<InlineEditSession | null>(null);
  const [closedDropEdge, setClosedDropEdge] = useState<'above' | 'below' | null>(null);

  const schema = getBlockSchema(type as BuilderBlockType);
  const displayName = label || schema?.label || type;

  const handleDoubleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!wrapperRef.current || !schema || !props) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('[data-inline-ignore="true"]')) return;
    if (type === 'LayoutContainer' && targetEl?.closest('[data-canvas-node-id]')) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const resolution = resolveInlineEditOrFallback(
      e,
      wrapperRef.current,
      schema,
      props,
      canvasScale
    );

    if (resolution.kind === 'inline') {
      onClick(id);
      setInlineSession(resolution.session);
    } else {
      onClick(id);
      onInlineFallback?.(id, resolution.fieldKey);
    }
  };

  const handleCommitInline = (nextValue: string) => {
    if (!inlineSession || !props || !onInlineUpdateProps) {
      setInlineSession(null);
      return;
    }

    if (
      inlineSession.arrayPropKey !== undefined &&
      inlineSession.arrayIndex !== undefined
    ) {
      const currentArr = props[inlineSession.arrayPropKey];
      if (Array.isArray(currentArr)) {
        const nextArr = [...currentArr];
        const targetItem = nextArr[inlineSession.arrayIndex];
        if (inlineSession.arraySubKey && typeof targetItem === 'object' && targetItem !== null) {
          nextArr[inlineSession.arrayIndex] = {
            ...(targetItem as Record<string, unknown>),
            [inlineSession.arraySubKey]: nextValue,
          };
        } else {
          nextArr[inlineSession.arrayIndex] = nextValue;
        }
        onInlineUpdateProps(id, {
          ...props,
          [inlineSession.arrayPropKey]: nextArr,
        });
      }
    } else {
      onInlineUpdateProps(id, {
        ...props,
        [inlineSession.fieldKey]: nextValue,
      });
    }

    setInlineSession(null);
  };

  const acceptsClosedAutoWrapDrop =
    type !== 'LayoutContainer' &&
    Boolean(onDropFreeOnClosedBlock) &&
    isFreePaletteItem(draggingPaletteItem);

  return (
    <div
      ref={wrapperRef}
      data-block-id={id}
      className={cn(
        'group relative w-full transition-colors duration-150',
        isFullBleed ? 'rounded-none' : 'rounded-sm',
        isActive && !hasActiveChildNode
          ? 'ring-1 ring-[#3B82F6] z-[15]'
          : !isActive
          ? 'hover:ring-1 hover:ring-[#3B82F6]/55'
          : ''
      )}
      onDragOver={(e) => {
        if (!acceptsClosedAutoWrapDrop) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        const rect = e.currentTarget.getBoundingClientRect();
        const nextEdge: 'above' | 'below' =
          e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
        if (closedDropEdge !== nextEdge) {
          setClosedDropEdge(nextEdge);
        }
      }}
      onDragLeave={(e) => {
        if (!closedDropEdge) return;
        const related = e.relatedTarget as Node | null;
        if (related && e.currentTarget.contains(related)) return;
        setClosedDropEdge(null);
      }}
      onDrop={(e) => {
        if (type === 'LayoutContainer' || !onDropFreeOnClosedBlock) return;
        const payload = resolveFreeDropPayload(e.dataTransfer, draggingPaletteItem);
        if (!payload) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const edge: 'above' | 'below' =
          e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
        setClosedDropEdge(null);
        onDropFreeOnClosedBlock(id, edge, payload);
      }}
      onClickCapture={(e) => {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('[data-inline-ignore="true"]')) return;
        // Prevent accidental form submits/links inside rendered components while editing
        if (targetEl?.closest('a, button, form')) {
          e.preventDefault();
        }
        if (
          type === 'LayoutContainer' &&
          targetEl?.closest('[data-canvas-node-id]')
        ) {
          return;
        }
        e.stopPropagation();
        onClick(id);
      }}
      onDoubleClickCapture={handleDoubleClickCapture}
      onContextMenu={(e) => {
        if (!onOpenContextMenu) return;
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('[data-inline-ignore="true"]')) return;
        e.preventDefault();
        e.stopPropagation();
        onClick(id);
        onOpenContextMenu(id, e.clientX, e.clientY);
      }}
    >
      {/* Minimalist Figma-style Element Tag (only when selected at section level; extra actions on right-click & shortcuts) */}
      {isActive && !hasActiveChildNode && (
        <div
          data-inline-ignore="true"
          data-builder-ui="true"
          className="absolute -top-5 left-0 z-40 inline-flex items-center gap-1 rounded-t px-1.5 py-0.5 text-[10px] font-medium leading-none shadow-sm select-none"
          style={{
            backgroundColor: '#3B82F6',
            color: '#FFFFFF',
          }}
        >
          {dragControls && (
            <button
              type="button"
              onPointerDown={(e) => dragControls.start(e)}
              className="cursor-grab active:cursor-grabbing opacity-80 hover:opacity-100"
              title="Arrastar seção (clique direito para mais ações)"
            >
              <GripVertical className="w-2.5 h-2.5" />
            </button>
          )}
          {symbolId && <Link2 className="w-2.5 h-2.5 opacity-90" />}
          <span className="truncate max-w-[180px]">{displayName}</span>
        </div>
      )}

      {/* A/B Variants Quick Switcher Pills at Top-Right when variants enabled */}
      {isActive && variants && variants.length > 1 && onSelectVariant && (
        <div
          data-inline-ignore="true"
          data-builder-ui="true"
          className="absolute -top-5 right-0 z-40 flex items-center gap-0.5 rounded-t px-1.5 py-0.5 shadow-sm"
          style={{
            backgroundColor: '#141417',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <FlaskConical className="w-2.5 h-2.5 mr-0.5" style={{ color: '#16A34A' }} />
          {variants.map((variant) => {
            const selected = (activeVariantId ?? variants[0].id) === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectVariant(id, variant.id);
                }}
                className="px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors cursor-pointer leading-none"
                style={
                  selected
                    ? { backgroundColor: '#16A34A', color: '#FFFFFF' }
                    : { color: '#A1A1AA' }
                }
                title={`Alternar para ${variant.name} (${variant.trafficPercent}% tráfego)`}
              >
                {variant.name} · {variant.trafficPercent}%
              </button>
            );
          })}
        </div>
      )}

      {/* Rendered Onyx Component */}
      <div className="w-full relative">
        {children}

        {closedDropEdge && (
          <div
            data-builder-ui="true"
            data-inline-ignore="true"
            className="pointer-events-none absolute inset-0 z-40 rounded-[inherit]"
            style={{
              border: '2px solid #3B82F6',
              backgroundColor: 'rgba(59, 130, 246, 0.08)',
            }}
          >
            <div
              className={`absolute left-0 right-0 h-0.5 ${
                closedDropEdge === 'above' ? 'top-0' : 'bottom-0'
              }`}
              style={{ backgroundColor: '#3B82F6' }}
            />
            <span
              className={`absolute left-4 px-2.5 py-1 rounded-md text-[11px] font-semibold shadow-lg whitespace-nowrap ${
                closedDropEdge === 'above' ? 'top-2' : 'bottom-2'
              }`}
              style={{ backgroundColor: '#3B82F6', color: '#FFFFFF' }}
            >
              Adicionar dentro desta seção (
              {closedDropEdge === 'above' ? 'acima' : 'abaixo'})
            </span>
          </div>
        )}
      </div>

      {/* Inline Text Editor Overlay */}
      {inlineSession && (
        <InlineTextEditor
          session={inlineSession}
          onCommit={handleCommitInline}
          onCancel={() => setInlineSession(null)}
        />
      )}
    </div>
  );
};
