import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  BoxSelect,
  ClipboardPaste,
  Copy,
  CornerLeftUp,
  Edit3,
  Eye,
  EyeOff,
  FlaskConical,
  Layers,
  Paintbrush,
  Trash2,
} from 'lucide-react';
import type { StudioTheme } from './store/types';

export interface SectionContextMenuState {
  mode?: 'section';
  blockId: string;
  blockLabel: string;
  isHidden: boolean;
  hasVariants: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  x: number;
  y: number;
}

export interface NodeContextMenuState {
  mode: 'node';
  blockId: string;
  blockLabel: string;
  nodeId: string;
  nodeLabel: string;
  isTextEditable: boolean;
  parentNodeId: string | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  x: number;
  y: number;
}

export type BlockContextMenuState = SectionContextMenuState | NodeContextMenuState;

export interface BlockContextMenuProps {
  menu: BlockContextMenuState | null;
  studioTheme: StudioTheme;
  hasCopiedStyle: boolean;
  onClose: () => void;
  onEdit: (blockId: string) => void;
  onDuplicate: (blockId: string) => void;
  onCopyStyle: (blockId: string) => void;
  onPasteStyle: (blockId: string) => void;
  onSaveAsSymbol: (blockId: string, name: string) => void;
  onEnableVariants: (blockId: string) => void;
  onToggleHidden: (blockId: string, currentlyHidden: boolean) => void;
  onMoveUp: (blockId: string) => void;
  onMoveDown: (blockId: string) => void;
  onDelete: (blockId: string) => void;
  onEditNodeText?: (blockId: string, nodeId: string) => void;
  onDuplicateNode?: (blockId: string, nodeId: string) => void;
  onWrapNodeInFrame?: (blockId: string, nodeId: string) => void;
  onMoveNodeUp?: (blockId: string, nodeId: string) => void;
  onMoveNodeDown?: (blockId: string, nodeId: string) => void;
  onSelectParentNode?: (blockId: string, parentNodeId: string | null) => void;
  onDeleteNode?: (blockId: string, nodeId: string) => void;
  onSelectSection?: (blockId: string) => void;
}

interface MenuActionEntry {
  type: 'action';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  danger?: boolean;
  accent?: boolean;
  onClick: () => void;
}

type MenuEntry = { type: 'divider' } | MenuActionEntry;

export const BlockContextMenu = ({
  menu,
  studioTheme,
  hasCopiedStyle,
  onClose,
  onEdit,
  onDuplicate,
  onCopyStyle,
  onPasteStyle,
  onSaveAsSymbol,
  onEnableVariants,
  onToggleHidden,
  onMoveUp,
  onMoveDown,
  onDelete,
  onEditNodeText,
  onDuplicateNode,
  onWrapNodeInFrame,
  onMoveNodeUp,
  onMoveNodeDown,
  onSelectParentNode,
  onDeleteNode,
  onSelectSection,
}: BlockContextMenuProps) => {
  useEffect(() => {
    if (!menu) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClose = () => onClose();
    window.addEventListener('keydown', handleKey);
    window.addEventListener('click', handleClose);
    window.addEventListener('scroll', handleClose, true);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('click', handleClose);
      window.removeEventListener('scroll', handleClose, true);
    };
  }, [menu, onClose]);

  if (!menu || typeof document === 'undefined') return null;

  const isNodeMode = menu.mode === 'node';
  const menuWidth = 236;
  const estimatedHeight = isNodeMode ? 330 : 370;
  const maxX = Math.max(8, window.innerWidth - menuWidth - 12);
  const maxY = Math.max(8, window.innerHeight - estimatedHeight - 12);
  const clampedX = Math.min(Math.max(8, menu.x), maxX);
  const clampedY = Math.min(Math.max(8, menu.y), maxY);

  const items: MenuEntry[] = isNodeMode
    ? [
        ...(menu.isTextEditable && onEditNodeText
          ? [
              {
                type: 'action' as const,
                label: 'Editar Texto',
                icon: Edit3,
                accent: true,
                onClick: () => onEditNodeText(menu.blockId, menu.nodeId),
              },
            ]
          : []),
        {
          type: 'action',
          label: 'Duplicar Elemento',
          icon: Copy,
          onClick: () => onDuplicateNode?.(menu.blockId, menu.nodeId),
        },
        {
          type: 'action',
          label: 'Envolver em Frame',
          icon: BoxSelect,
          onClick: () => onWrapNodeInFrame?.(menu.blockId, menu.nodeId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Mover Acima',
          icon: ArrowUp,
          disabled: !menu.canMoveUp,
          onClick: () => onMoveNodeUp?.(menu.blockId, menu.nodeId),
        },
        {
          type: 'action',
          label: 'Mover Abaixo',
          icon: ArrowDown,
          disabled: !menu.canMoveDown,
          onClick: () => onMoveNodeDown?.(menu.blockId, menu.nodeId),
        },
        {
          type: 'action',
          label: 'Selecionar Pai',
          icon: CornerLeftUp,
          onClick: () =>
            onSelectParentNode?.(menu.blockId, menu.parentNodeId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Excluir Elemento',
          icon: Trash2,
          danger: true,
          onClick: () => onDeleteNode?.(menu.blockId, menu.nodeId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: `Selecionar Seção (${menu.blockLabel})`,
          icon: Layers,
          onClick: () =>
            onSelectSection
              ? onSelectSection(menu.blockId)
              : onEdit(menu.blockId),
        },
      ]
    : [
        {
          type: 'action',
          label: 'Editar Seção',
          icon: Edit3,
          accent: true,
          onClick: () => onEdit(menu.blockId),
        },
        {
          type: 'action',
          label: 'Duplicar Seção',
          icon: Copy,
          onClick: () => onDuplicate(menu.blockId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Copiar Estilo',
          icon: Paintbrush,
          onClick: () => onCopyStyle(menu.blockId),
        },
        {
          type: 'action',
          label: 'Colar Estilo',
          icon: ClipboardPaste,
          disabled: !hasCopiedStyle,
          onClick: () => onPasteStyle(menu.blockId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Salvar como Símbolo',
          icon: BookmarkPlus,
          onClick: () =>
            onSaveAsSymbol(menu.blockId, `${menu.blockLabel} Símbolo`),
        },
        {
          type: 'action',
          label: menu.hasVariants
            ? 'Gerenciar Variantes A/B'
            : 'Criar Variante A/B',
          icon: FlaskConical,
          onClick: () => onEnableVariants(menu.blockId),
        },
        {
          type: 'action',
          label: menu.isHidden ? 'Mostrar Seção' : 'Ocultar Seção',
          icon: menu.isHidden ? Eye : EyeOff,
          onClick: () => onToggleHidden(menu.blockId, menu.isHidden),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Mover Acima',
          icon: ArrowUp,
          disabled: !menu.canMoveUp,
          onClick: () => onMoveUp(menu.blockId),
        },
        {
          type: 'action',
          label: 'Mover Abaixo',
          icon: ArrowDown,
          disabled: !menu.canMoveDown,
          onClick: () => onMoveDown(menu.blockId),
        },
        { type: 'divider' },
        {
          type: 'action',
          label: 'Excluir Seção',
          icon: Trash2,
          danger: true,
          onClick: () => onDelete(menu.blockId),
        },
      ];

  const headerTitle = isNodeMode ? menu.nodeLabel : menu.blockLabel;

  return createPortal(
    <div
      data-studio-theme={studioTheme}
      data-builder-ui="true"
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="onyx-studio-root fixed z-[150] w-[236px] rounded-xl border shadow-2xl py-1.5 px-1.5 flex flex-col gap-0.5"
      style={{
        left: `${clampedX}px`,
        top: `${clampedY}px`,
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      <div
        className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider truncate border-b mb-0.5 flex items-center justify-between gap-1.5"
        style={{
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-accent-text)',
        }}
      >
        <span className="truncate">{headerTitle}</span>
        {isNodeMode && (
          <span
            className="text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              color: 'var(--studio-accent-text)',
            }}
          >
            Nó
          </span>
        )}
      </div>

      {items.map((item, idx) => {
        if (item.type === 'divider') {
          return (
            <div
              key={`div-${idx}`}
              className="my-0.5 h-px w-full"
              style={{ backgroundColor: 'var(--studio-border)' }}
            />
          );
        }
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              onClose();
              item.onClick();
            }}
            className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2.5 text-xs font-medium text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/5"
            style={{
              color: item.danger
                ? 'var(--studio-danger)'
                : item.accent
                ? 'var(--studio-accent-text)'
                : 'var(--studio-text-primary)',
            }}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>,
    document.body
  );
};
