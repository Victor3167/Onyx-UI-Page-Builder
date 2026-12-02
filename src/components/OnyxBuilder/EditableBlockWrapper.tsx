import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Copy,
  FlaskConical,
  GripVertical,
  Link2,
  Paintbrush,
  Trash2,
  Unlink,
  X,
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
  onClick,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onSaveAsSymbol,
  onDetachSymbol,
  onEnableVariants,
  onSelectVariant,
  onInlineUpdateProps,
  onInlineFallback,
  hasCopiedStyle = false,
  onCopyStyle,
  onPasteStyle,
  onOpenContextMenu,
  draggingPaletteItem = null,
  onDropFreeOnClosedBlock,
  dragControls,
  children,
}: EditableBlockWrapperProps) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [inlineSession, setInlineSession] = useState<InlineEditSession | null>(null);
  const [isSymbolPopoverOpen, setIsSymbolPopoverOpen] = useState(false);
  const [symbolNameDraft, setSymbolNameDraft] = useState('');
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

  const handleConfirmSaveSymbol = () => {
    if (!onSaveAsSymbol) return;
    const cleanName = symbolNameDraft.trim() || `${displayName} Símbolo`;
    onSaveAsSymbol(id, cleanName);
    setIsSymbolPopoverOpen(false);
    setSymbolNameDraft('');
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
        'group relative w-full transition-all duration-200',
        isFullBleed ? 'rounded-none' : 'rounded-xl',
        isActive
          ? 'ring-2 ring-[#16A34A] shadow-[0_0_0_4px_rgba(22,163,74,0.12)]'
          : 'hover:ring-2 hover:ring-[#16A34A]/70'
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
      {/* Floating Green Toolbar & Component Badge */}
      <div
        data-inline-ignore="true"
        data-builder-ui="true"
        className={cn(
          'absolute -top-4 left-3 z-50 flex items-center gap-1 rounded-lg px-2 py-1 border shadow-lg transition-all duration-150',
          isActive || isSymbolPopoverOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
        )}
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: '#16A34A',
          color: 'var(--studio-text-primary)',
        }}
      >
        {dragControls && (
          <button
            type="button"
            onPointerDown={(e) => dragControls.start(e)}
            className="p-1 rounded cursor-grab active:cursor-grabbing hover:bg-black/5 transition-colors"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Arrastar para reordenar"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
        )}

        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-tight mr-1"
          style={{
            backgroundColor: '#DCFCE7',
            color: '#065F46',
          }}
        >
          {symbolId && <Link2 className="w-3 h-3" />}
          <span>{displayName}</span>
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp(id);
          }}
          className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
          style={{ color: 'var(--studio-text-secondary)' }}
          title="Mover para cima"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown(id);
          }}
          className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
          style={{ color: 'var(--studio-text-secondary)' }}
          title="Mover para baixo"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(id);
          }}
          className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
          style={{ color: 'var(--studio-text-secondary)' }}
          title="Duplicar bloco"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        {onCopyStyle && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopyStyle(id);
            }}
            className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: 'var(--studio-text-secondary)' }}
            title="Copiar estilo da seção"
          >
            <Paintbrush className="w-3.5 h-3.5" />
          </button>
        )}

        {onPasteStyle && (
          <button
            type="button"
            disabled={!hasCopiedStyle}
            onClick={(e) => {
              e.stopPropagation();
              if (hasCopiedStyle) onPasteStyle(id);
            }}
            className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              color: hasCopiedStyle
                ? '#16A34A'
                : 'var(--studio-text-secondary)',
            }}
            title={
              hasCopiedStyle
                ? 'Colar estilo copiado nesta seção'
                : 'Copie o estilo de uma seção primeiro'
            }
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
        )}

        {symbolId && onDetachSymbol ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDetachSymbol(id);
            }}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: '#065F46', backgroundColor: '#DCFCE7' }}
            title="Desvincular instância deste símbolo"
          >
            <Unlink className="w-3 h-3" />
            <span className="hidden sm:inline">Desvincular</span>
          </button>
        ) : (
          onSaveAsSymbol && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSymbolNameDraft(`${displayName}`);
                setIsSymbolPopoverOpen((prev) => !prev);
              }}
              className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: '#16A34A' }}
              title="Salvar como Símbolo Reutilizável"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
            </button>
          )
        )}

        {(!variants || variants.length === 0) && onEnableVariants && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEnableVariants(id);
            }}
            className="p-1 rounded hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: '#16A34A' }}
            title="Criar Variantes A/B para esta seção"
          >
            <FlaskConical className="w-3.5 h-3.5" />
          </button>
        )}

        <div
          className="w-px h-3.5 mx-0.5"
          style={{ backgroundColor: 'var(--studio-border)' }}
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(id);
          }}
          className="p-1 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
          style={{ color: 'var(--studio-danger)' }}
          title="Excluir bloco"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* A/B Variants Quick Switcher Pills at Top-Right of Block */}
      {variants && variants.length > 1 && onSelectVariant && (
        <div
          data-inline-ignore="true"
          data-builder-ui="true"
          className="absolute -top-4 right-3 z-50 flex items-center gap-1 rounded-lg px-1.5 py-1 border shadow-md"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: '#16A34A',
          }}
        >
          <FlaskConical className="w-3 h-3 mx-0.5" style={{ color: '#16A34A' }} />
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
                className="px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer"
                style={
                  selected
                    ? { backgroundColor: '#16A34A', color: '#FFFFFF' }
                    : {
                        backgroundColor: 'var(--studio-surface-subtle)',
                        color: 'var(--studio-text-secondary)',
                      }
                }
                title={`Alternar para ${variant.name} (${variant.trafficPercent}% tráfego)`}
              >
                {variant.name} ({variant.trafficPercent}%)
              </button>
            );
          })}
        </div>
      )}

      {/* Save as Symbol Inline Popover */}
      {isSymbolPopoverOpen && (
        <div
          data-inline-ignore="true"
          data-builder-ui="true"
          onClick={(e) => e.stopPropagation()}
          className="absolute top-6 left-3 z-[60] w-64 p-3 rounded-xl border shadow-xl flex flex-col gap-2"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Salvar como Símbolo</span>
            <button
              type="button"
              onClick={() => setIsSymbolPopoverOpen(false)}
              className="p-0.5 rounded cursor-pointer"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            autoFocus
            value={symbolNameDraft}
            onChange={(e) => setSymbolNameDraft(e.target.value)}
            placeholder="Nome do símbolo..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmSaveSymbol();
              if (e.key === 'Escape') setIsSymbolPopoverOpen(false);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-accent)',
              color: 'var(--studio-text-primary)',
            }}
          />
          <button
            type="button"
            onClick={handleConfirmSaveSymbol}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Salvar e Vincular</span>
          </button>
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
              border: '2px solid #16A34A',
              backgroundColor: 'rgba(22, 163, 74, 0.08)',
            }}
          >
            <div
              className={`absolute left-0 right-0 h-1 ${
                closedDropEdge === 'above' ? 'top-0' : 'bottom-0'
              }`}
              style={{ backgroundColor: '#16A34A' }}
            />
            <span
              className={`absolute left-4 px-2.5 py-1 rounded-md text-[11px] font-semibold shadow-lg whitespace-nowrap ${
                closedDropEdge === 'above' ? 'top-2' : 'bottom-2'
              }`}
              style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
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
