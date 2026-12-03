import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BlockData } from 'onyx-ui-components';
import {
  Database,
  Eye,
  Globe,
  Move,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';
import {
  clampZoomPercent,
  useCanvasViewport,
} from './hooks/useCanvasViewport';
import { EditableBlockWrapper } from './EditableBlockWrapper';
import { AnimatedSectionWrapper } from './AnimatedSectionWrapper';
import {
  BlockContextMenu,
  type BlockContextMenuState,
} from './BlockContextMenu';
import { getBlockSchema } from './registry/blockRegistry';
import { useOptionalBuilder } from './store/BuilderContext';
import {
  DEFAULT_SITE_THEME,
  type BlockWrapperStyle,
  type BuilderBlock,
  type BuilderBlockType,
  type ResponsiveBreakpoint,
  type SiteThemeTokens,
  type ViewportMode,
  type ZoomMode,
} from './store/types';
import type { GlobalSlotKey } from './cms/types';
import { useRegisteredPlugins } from './plugins/pluginRegistry';
import {
  buildSectionStyleDescriptor,
  buildSiteThemeCssVars,
  isBlockHiddenOnBreakpoint,
  resolveViewportBreakpoint,
} from './utils/sectionStyling';
import { scopeCustomCssToCanvas } from './plugins/customCodeUtils';
import {
  collectSearchableCatalogItems,
  getBlockSemanticClass,
  renderOnyxBlockComponent,
  type RenderBlockContext,
} from './SiteSectionRenderer';
import { normalizeGlobalHeaderProps } from './header/headerTypes';
import { EditableGlobalHeader } from './header/EditableGlobalHeader';
import { normalizeGlobalFooterProps } from './footer/footerTypes';
import { EditableGlobalFooter } from './footer/EditableGlobalFooter';
import { CartDrawer } from './header/CartDrawer';
import {
  StorefrontProvider,
  useOptionalStorefront,
} from './storefront/StorefrontContext';
import { NodeSelectionOverlay } from './layout/canvas/NodeSelectionOverlay';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  isTextEditableLeaf,
} from './layout/canvas/canvasTypes';
import {
  canMoveCanvasNode,
  findCanvasParentFrame,
  getCanvasNodeDisplayLabel,
  isRootCanvasNode,
} from './layout/canvas/nodeTreeUtils';
import { normalizeLayoutContainerProps } from './layout/layoutTypes';
import {
  isFreePaletteItem,
  resolveFreeDropPayload,
  type CanvasFreeDropPayload,
} from './layout/canvas/CanvasNode';
import type {
  DraggingPaletteItem,
  FreeAtomicPresetType,
  FreeCanvasPresetId,
} from './layout/canvas/freeElementPresets';

interface DropZoneProps {
  index: number;
  position: 'top' | 'bottom';
  disabled?: boolean;
  draggingPaletteItem?: DraggingPaletteItem | null;
  onDropBlock: (type: BuilderBlockType, index: number) => void;
  onDropSymbol: (symbolId: string, index: number) => void;
  onDropFreePreset?: (presetId: FreeCanvasPresetId, index: number) => void;
  onDropFreeAtomic?: (atomicType: FreeAtomicPresetType, index: number) => void;
}

const BlockDropZone = ({
  index,
  position,
  disabled = false,
  draggingPaletteItem = null,
  onDropBlock,
  onDropSymbol,
  onDropFreePreset,
  onDropFreeAtomic,
}: DropZoneProps) => {
  const [isOver, setIsOver] = useState(false);

  return (
    <div
      className={`absolute left-0 right-0 h-8 z-20 transition-all duration-150 flex items-center justify-center ${
        position === 'top' ? '-top-4' : '-bottom-4'
      } ${disabled ? 'pointer-events-none opacity-0' : isOver ? 'opacity-100' : 'opacity-0'}`}
      onDragOver={(e) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        if (!isOver) setIsOver(true);
      }}
      onDragLeave={(e) => {
        if (disabled) return;
        e.preventDefault();
        setIsOver(false);
      }}
      onDrop={(e) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        setIsOver(false);
        const freePayload = resolveFreeDropPayload(
          e.dataTransfer,
          draggingPaletteItem
        );
        if (freePayload) {
          if (freePayload.kind === 'preset' && onDropFreePreset) {
            onDropFreePreset(freePayload.presetId, index);
            return;
          }
          if (freePayload.kind === 'atomic' && onDropFreeAtomic) {
            onDropFreeAtomic(freePayload.atomicType, index);
            return;
          }
        }
        const symbolId = e.dataTransfer.getData('application/x-onyx-symbol');
        if (symbolId) {
          onDropSymbol(symbolId, index);
          return;
        }
        const blockType = (e.dataTransfer.getData('application/x-onyx-block') ||
          e.dataTransfer.getData('text/plain')) as BuilderBlockType;
        if (blockType) {
          onDropBlock(blockType, index);
        }
      }}
    >
      <div
        className="w-full h-0.5 rounded-full relative flex items-center justify-center"
        style={{ backgroundColor: '#3B82F6' }}
      >
        <span
          className="text-[11px] font-semibold px-3 py-0.5 rounded-full shadow-md flex items-center gap-1"
          style={{ backgroundColor: '#3B82F6', color: '#FFFFFF' }}
        >
          <Sparkles className="w-3 h-3" />
          Soltar aqui
        </span>
      </div>
    </div>
  );
};

interface ReorderableBlockProps {
  block: BuilderBlock;
  index: number;
  activeBlockId: string | null;
  canvasScale: number;
  activeBreakpoint: ResponsiveBreakpoint;
  cmsRenderCtx?: RenderBlockContext;
  onSelectBlock: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onShowBlock: (id: string) => void;
  onShowOnBreakpoint?: (id: string, wrapperStyle: BlockWrapperStyle | undefined) => void;
  onAddBlockType: (type: BuilderBlockType, index?: number) => void;
  onInsertSymbol?: (symbolId: string, index?: number) => void;
  onInsertFreePreset?: (presetId: FreeCanvasPresetId, index?: number) => void;
  onInsertFreeAtomic?: (atomicType: FreeAtomicPresetType, index?: number) => void;
  onSaveAsSymbol?: (id: string, name: string) => void;
  onDetachSymbol?: (id: string) => void;
  onEnableVariants?: (id: string) => void;
  onSelectVariant?: (id: string, variantId: string) => void;
  onInlineUpdateProps?: (id: string, nextProps: Record<string, unknown>) => void;
  onInlineFallback?: (id: string, fieldKey: string) => void;
  hasCopiedStyle?: boolean;
  onCopyStyle?: (id: string) => void;
  onPasteStyle?: (id: string) => void;
  onDropFreeOnClosedBlock?: (
    blockId: string,
    position: 'above' | 'below',
    payload: CanvasFreeDropPayload
  ) => void;
  onOpenContextMenu?: (block: BuilderBlock, index: number, x: number, y: number) => void;
  replayNonce?: number;
  dragControls?: never;
}

const ReorderableBlock = ({
  block,
  index,
  activeBlockId,
  canvasScale,
  activeBreakpoint,
  cmsRenderCtx,
  onSelectBlock,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onShowBlock,
  onShowOnBreakpoint,
  onAddBlockType,
  onInsertSymbol,
  onInsertFreePreset,
  onInsertFreeAtomic,
  onSaveAsSymbol,
  onDetachSymbol,
  onEnableVariants,
  onSelectVariant,
  onInlineUpdateProps,
  onInlineFallback,
  hasCopiedStyle,
  onCopyStyle,
  onPasteStyle,
  onDropFreeOnClosedBlock,
  onOpenContextMenu,
  replayNonce = 0,
}: ReorderableBlockProps) => {
  const dragControls = useDragControls();
  const semanticClass = getBlockSemanticClass(block.type);
  const desc = buildSectionStyleDescriptor(block, activeBreakpoint);
  const isEdgeToEdge = desc.isEdgeToEdge;
  const isFullLine = desc.backgroundWidth === 'full-line';
  const breakpointLabel =
    activeBreakpoint === 'desktop'
      ? 'Desktop'
      : activeBreakpoint === 'tablet'
      ? 'Tablet'
      : 'Mobile';
  const scopedCss = [
    desc.itemImageRadiusCss,
    desc.activeBreakpointColumnsCss,
    desc.interactiveStateCss,
  ]
    .filter(Boolean)
    .join('\n');
  const sectionSimulateState =
    activeBlockId === block.id &&
    !cmsRenderCtx?.activeLayoutNodeId &&
    cmsRenderCtx?.canvasSimulateState &&
    cmsRenderCtx.canvasSimulateState !== 'none'
      ? cmsRenderCtx.canvasSimulateState
      : undefined;

  const disableSectionEdgeDrop = isFreePaletteItem(
    cmsRenderCtx?.draggingPaletteItem
  );

  return (
    <Reorder.Item
      key={block.id}
      value={block}
      dragListener={false}
      dragControls={dragControls}
      className={
        isEdgeToEdge
          ? 'w-full relative'
          : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8 relative'
      }
    >
      <BlockDropZone
        index={index}
        position="top"
        disabled={disableSectionEdgeDrop}
        draggingPaletteItem={cmsRenderCtx?.draggingPaletteItem}
        onDropBlock={onAddBlockType}
        onDropSymbol={(symId, idx) => onInsertSymbol?.(symId, idx)}
        onDropFreePreset={onInsertFreePreset}
        onDropFreeAtomic={onInsertFreeAtomic}
      />

      {block.hidden ? (
        <div
          data-block-id={block.id}
          data-builder-ui="true"
          onClick={() => onSelectBlock(block.id)}
          onContextMenu={(e) => {
            if (!onOpenContextMenu) return;
            e.preventDefault();
            e.stopPropagation();
            onSelectBlock(block.id);
            onOpenContextMenu(block, index, e.clientX, e.clientY);
          }}
          className="w-full px-4 py-2.5 rounded-xl border border-dashed flex items-center justify-between text-xs cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor:
              activeBlockId === block.id
                ? '#16A34A'
                : 'var(--studio-border-strong)',
            color: 'var(--studio-text-secondary)',
          }}
        >
          <span>
            Seção oculta: <strong>{block.customLabel || block.type}</strong>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShowBlock(block.id);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <Eye className="w-3 h-3" />
            Mostrar
          </button>
        </div>
      ) : (
        <EditableBlockWrapper
          id={block.id}
          type={block.type}
          label={block.customLabel}
          symbolId={block.symbolId}
          variants={block.variants}
          activeVariantId={block.activeVariantId}
          props={block.props}
          canvasScale={canvasScale}
          isFullBleed={isEdgeToEdge}
          isActive={activeBlockId === block.id}
          hasActiveChildNode={
            activeBlockId === block.id &&
            Boolean(cmsRenderCtx?.activeLayoutNodeId)
          }
          onClick={onSelectBlock}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onSaveAsSymbol={onSaveAsSymbol}
          onDetachSymbol={onDetachSymbol}
          onEnableVariants={onEnableVariants}
          onSelectVariant={onSelectVariant}
          onInlineUpdateProps={onInlineUpdateProps}
          onInlineFallback={onInlineFallback}
          hasCopiedStyle={hasCopiedStyle}
          onCopyStyle={onCopyStyle}
          onPasteStyle={onPasteStyle}
          draggingPaletteItem={cmsRenderCtx?.draggingPaletteItem}
          onDropFreeOnClosedBlock={onDropFreeOnClosedBlock}
          onOpenContextMenu={
            onOpenContextMenu
              ? (_id, x, y) => onOpenContextMenu(block, index, x, y)
              : undefined
          }
          dragControls={dragControls}
        >
          <AnimatedSectionWrapper
            isPreviewMode={false}
            animation={block.wrapperStyle?.entranceAnimation}
            durationMs={block.wrapperStyle?.animationDurationMs}
            delayMs={block.wrapperStyle?.animationDelayMs}
            replayNonce={replayNonce}
          >
            <div
              id={block.wrapperStyle?.anchorId || undefined}
              data-block-id={block.id}
              data-simulate-state={sectionSimulateState}
              data-custom-bg={desc.hasCustomBg ? 'true' : undefined}
              data-custom-bg-type={desc.hasCustomBg ? desc.backgroundType : undefined}
              data-section-tone={desc.resolvedTone}
              data-custom-text-color={desc.hasCustomTextColor ? 'true' : undefined}
              data-custom-subtext-color={desc.hasCustomSubtextColor ? 'true' : undefined}
              data-custom-icon-color={desc.hasCustomIconColor ? 'true' : undefined}
              data-custom-icon-bg={desc.hasCustomIconBgColor ? 'true' : undefined}
              {...desc.sectionDataAttrs}
              className={`onyx-block-scope w-full transition-all ${
                desc.isHiddenOnBreakpoint ? 'opacity-45' : ''
              } ${
                isFullLine
                  ? 'onyx-section-full-line'
                  : isEdgeToEdge
                  ? 'onyx-section-full-bleed'
                  : 'rounded-xl'
              } ${semanticClass} ${desc.customClassName}`.trim()}
              style={desc.outerStyle as React.CSSProperties}
            >
              {desc.isHiddenOnBreakpoint && (
                <div
                  data-inline-ignore="true"
                  data-builder-ui="true"
                  className="mb-2 px-3 py-1.5 rounded-lg border border-dashed border-amber-500/60 bg-amber-500/10 flex items-center justify-between gap-2 text-[11px] font-medium"
                >
                  <span className="text-amber-600">
                    Oculto no {breakpointLabel} (visível em outros dispositivos)
                  </span>
                  {onShowOnBreakpoint && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShowOnBreakpoint(block.id, block.wrapperStyle);
                      }}
                      className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 hover:bg-amber-500/30 font-semibold cursor-pointer"
                    >
                      Exibir no {breakpointLabel}
                    </button>
                  )}
                </div>
              )}
              {scopedCss && <style>{scopedCss}</style>}
              <div className={desc.innerContainerClass}>
                {renderOnyxBlockComponent(
                  block,
                  cmsRenderCtx
                    ? {
                        ...cmsRenderCtx,
                        activeLayoutNodeId:
                          activeBlockId === block.id
                            ? cmsRenderCtx.activeLayoutNodeId
                            : null,
                        canvasSimulateState:
                          activeBlockId === block.id
                            ? cmsRenderCtx.canvasSimulateState
                            : 'none',
                      }
                    : undefined
                )}
              </div>
            </div>
          </AnimatedSectionWrapper>
        </EditableBlockWrapper>
      )}

      <BlockDropZone
        index={index + 1}
        position="bottom"
        disabled={disableSectionEdgeDrop}
        draggingPaletteItem={cmsRenderCtx?.draggingPaletteItem}
        onDropBlock={onAddBlockType}
        onDropSymbol={(symId, idx) => onInsertSymbol?.(symId, idx)}
        onDropFreePreset={onInsertFreePreset}
        onDropFreeAtomic={onInsertFreeAtomic}
      />
    </Reorder.Item>
  );
};

interface GlobalSlotWrapperProps {
  slot: GlobalSlotKey;
  isActive: boolean;
  isPreviewMode: boolean;
  onSelect: () => void;
  onPreviewLinkClick: (href: string) => void;
  children: React.ReactNode;
}

const GlobalSlotCanvasWrapper = ({
  slot,
  isActive,
  isPreviewMode,
  onSelect,
  onPreviewLinkClick,
  children,
}: GlobalSlotWrapperProps) => {
  const semanticClass =
    slot === 'header' ? 'onyx-global-header' : 'onyx-global-footer';

  const handlePreviewClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest('a');
    if (anchor) {
      const href = anchor.getAttribute('href');
      if (href) {
        e.preventDefault();
        onPreviewLinkClick(href);
      }
    }
  };

  if (isPreviewMode) {
    return (
      <div
        className={`w-full ${semanticClass}`}
        onClickCapture={handlePreviewClickCapture}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={`group relative w-full ${semanticClass} transition-all ${
        isActive
          ? 'ring-1 ring-[#3B82F6]'
          : 'hover:ring-1 hover:ring-[#3B82F6]/60'
      }`}
      onClickCapture={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('a, button, form')) {
          e.preventDefault();
        }
        e.stopPropagation();
        onSelect();
      }}
    >
      <div
        className={`absolute top-1.5 left-2.5 z-30 inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-medium shadow-sm transition-opacity cursor-pointer ${
          isActive
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100'
        }`}
        style={{ backgroundColor: '#2563EB', color: '#FFFFFF' }}
      >
        <Globe className="w-3 h-3" />
        <span>
          {slot === 'header' ? 'Header Global' : 'Footer Global'}
        </span>
      </div>
      {children}
    </div>
  );
};

export interface BuilderCanvasProps {
  blocks?: BlockData[];
  activeBlockId?: string | null;
  onSelectBlock?: (id: string) => void;
  onReorder?: (newBlocks: BlockData[]) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onAddBlockClick?: () => void;
  onAddBlockType?: (type: BuilderBlockType, index?: number) => void;
  onFitScaleChange?: (percent: number) => void;
}

function getTargetViewportWidthPx(
  viewMode: ViewportMode,
  customWidth: number,
  _containerWidth: number
): number {
  switch (viewMode) {
    case 'mobile':
      return 375;
    case 'tablet':
      return 768;
    case 'custom':
      return customWidth;
    case 'desktop':
    default:
      return 1280;
  }
}

export const BuilderCanvas = ({
  blocks: propBlocks,
  activeBlockId: propActiveId,
  onSelectBlock: propSelectBlock,
  onReorder: propReorder,
  onMoveUp: propMoveUp,
  onMoveDown: propMoveDown,
  onDelete: propDelete,
  onDuplicate: propDuplicate,
  onAddBlockClick: propAddBlockClick,
  onAddBlockType: propAddBlockType,
  onFitScaleChange,
}: BuilderCanvasProps) => {
  const ctx = useOptionalBuilder();
  const registeredPlugins = useRegisteredPlugins();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const [containerWidth, setContainerWidth] = useState<number>(1280);
  const [sheetHeight, setSheetHeight] = useState<number>(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [contextMenu, setContextMenu] = useState<BlockContextMenuState | null>(
    null
  );

  const activePage = ctx?.activePage;
  const isPreviewMode = ctx ? ctx.isPreviewMode : false;
  const previewSource = ctx ? ctx.previewSource : 'draft';

  const blocks: BuilderBlock[] = useMemo(() => {
    if (ctx) {
      if (
        isPreviewMode &&
        previewSource === 'published' &&
        activePage?.publishedContent
      ) {
        return activePage.publishedContent;
      }
      return ctx.blocks;
    }
    return (propBlocks ?? []).map((b) => ({
      id: b.id,
      type: b.type,
      props: (b.props as Record<string, unknown>) ?? {},
    }));
  }, [ctx, isPreviewMode, previewSource, activePage, propBlocks]);

  const activeBlockId = ctx ? ctx.activeBlockId : (propActiveId ?? null);
  const viewMode: ViewportMode = ctx ? ctx.viewMode : 'desktop';
  const customViewportWidth = ctx ? ctx.customViewportWidth : 1024;
  const zoom: ZoomMode = ctx ? ctx.zoom : 100;
  const siteTheme: SiteThemeTokens = ctx ? ctx.siteTheme : DEFAULT_SITE_THEME;

  // Resolve active item for collection-template pages
  const templateItems = useMemo(() => {
    if (
      !ctx ||
      !activePage ||
      activePage.kind !== 'collection-template' ||
      !activePage.boundCollectionId
    ) {
      return [];
    }
    return ctx.collectionItems.filter(
      (i) => i.collectionId === activePage.boundCollectionId
    );
  }, [ctx, activePage]);

  const activeTemplateItem = useMemo(() => {
    if (templateItems.length === 0) return null;
    return (
      templateItems.find((i) => i.id === ctx?.previewItemId) ??
      templateItems[0] ??
      null
    );
  }, [templateItems, ctx?.previewItemId]);

  const activeBreakpoint = useMemo(
    () => resolveViewportBreakpoint(viewMode, customViewportWidth),
    [viewMode, customViewportWidth]
  );

  const cmsRenderCtx: RenderBlockContext | undefined = ctx
    ? {
        collections: ctx.collections,
        collectionItems: ctx.collectionItems,
        pages: ctx.pages,
        activeTemplateItem,
        isPreviewMode,
        onNavigatePreview: ctx.navigatePreviewToSlug,
        restLoaderCache: ctx.restLoaderCache,
        apiConnections: ctx.apiConnections,
        enabledPluginIds: ctx.enabledPluginIds,
        previewVariantMode: ctx.previewVariantMode,
        previewWeightedSeed: ctx.previewWeightedSeed,
        activeBreakpoint,
        activeLayoutNodeId: isPreviewMode ? null : ctx.activeLayoutNodeId,
        canvasSimulateState: isPreviewMode ? 'none' : ctx.canvasSimulateState,
        draggingPaletteItem: isPreviewMode ? null : ctx.draggingPaletteItem,
        onClearDraggingPaletteItem: () => ctx.setDraggingPaletteItem(null),
        useExternalLayoutOverlay: !isPreviewMode,
        onSelectLayoutNode: isPreviewMode ? undefined : ctx.setActiveLayoutNode,
        onLayoutBlockPropsChange: isPreviewMode
          ? undefined
          : (blockId, nextProps) => ctx.updateBlockProps(blockId, nextProps),
        onLayoutInlineEditingChange: isPreviewMode
          ? undefined
          : ctx.setIsInlineCanvasEditing,
        inlineEditNodeRequest: isPreviewMode ? null : ctx.inlineEditNodeRequest,
        onNodeContextMenu: isPreviewMode
          ? undefined
          : (blockId, nodeId, x, y) => {
              const blk = blocks.find((b) => b.id === blockId);
              if (!blk || blk.type !== 'LayoutContainer') return;
              const layoutCfg = normalizeLayoutContainerProps(blk.props);
              const root =
                layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
              if (isRootCanvasNode(root, nodeId)) return;
              const hit = findCanvasNode(root, nodeId);
              if (!hit) return;
              const parent = findCanvasParentFrame(root, nodeId);
              const moveFlags = canMoveCanvasNode(root, nodeId);
              const schema = getBlockSchema(blk.type);
              setContextMenu({
                mode: 'node',
                blockId,
                blockLabel: blk.customLabel || schema.label || blk.type,
                nodeId,
                nodeLabel: getCanvasNodeDisplayLabel(hit.node),
                isTextEditable: isTextEditableLeaf(hit.node),
                parentNodeId:
                  parent && !isRootCanvasNode(root, parent.id) ? parent.id : null,
                canMoveUp: moveFlags.canMoveUp,
                canMoveDown: moveFlags.canMoveDown,
                x,
                y,
              });
            },
        onSubmitLead: isPreviewMode
          ? async (payload) => {
              await ctx.addLead({
                formName: payload.formName,
                sourcePageSlug: activePage?.slug ?? '/',
                sourcePageTitle: activePage?.title ?? 'Página',
                fields: payload.fields,
                webhookStatus: payload.webhookStatus,
              });
            }
          : undefined,
      }
    : undefined;

  useEffect(() => {
    const el = outerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSheetHeight(entry.target.scrollHeight);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [blocks.length, isPreviewMode, viewMode, activePage?.id]);

  const targetWidthPx = getTargetViewportWidthPx(
    viewMode,
    customViewportWidth,
    containerWidth
  );

  const fitScalePercent = useMemo(() => {
    const available = Math.max(320, containerWidth - 64);
    const pct = Math.floor((available / targetWidthPx) * 100);
    return Math.min(100, clampZoomPercent(pct));
  }, [containerWidth, targetWidthPx]);

  const scale = useMemo(() => {
    if (isPreviewMode) return 1;
    if (zoom === 'fit') {
      return Number((fitScalePercent / 100).toFixed(3));
    }
    return clampZoomPercent(zoom) / 100;
  }, [zoom, fitScalePercent, isPreviewMode]);

  useEffect(() => {
    onFitScaleChange?.(fitScalePercent);
  }, [fitScalePercent, onFitScaleChange]);

  const noopSetZoom = useMemo(() => () => {}, []);
  const {
    pan,
    isSpacePressed,
    isPanning,
    resetPan,
    handleContainerMouseDownCapture,
  } = useCanvasViewport({
    containerRef: outerRef,
    zoom,
    setZoom: ctx ? ctx.setZoom : noopSetZoom,
    fitScalePercent,
    isPreviewMode,
    isInlineCanvasEditing: ctx?.isInlineCanvasEditing ?? false,
    resetKey: activePage?.id ?? null,
  });

  useEffect(() => {
    if (zoom === 'fit') {
      resetPan();
    }
  }, [zoom, resetPan]);

  const handleSelectBlock = (id: string) => {
    if (ctx) ctx.setActiveBlockId(id);
    else propSelectBlock?.(id);
  };

  const handleReorder = (newOrder: BuilderBlock[]) => {
    if (ctx) {
      ctx.reorderBlocks(newOrder.map((b) => b.id));
    } else {
      propReorder?.(
        newOrder.map((b) => ({
          id: b.id,
          type: b.type as BlockData['type'],
          props: b.props,
        }))
      );
    }
  };

  const handleMoveUp = (id: string) => {
    if (ctx) ctx.moveBlockUp(id);
    else propMoveUp?.(id);
  };

  const handleMoveDown = (id: string) => {
    if (ctx) ctx.moveBlockDown(id);
    else propMoveDown?.(id);
  };

  const handleDelete = (id: string) => {
    if (ctx) ctx.deleteBlock(id);
    else propDelete?.(id);
  };

  const handleDuplicate = (id: string) => {
    if (ctx) ctx.duplicateBlock(id);
    else propDuplicate?.(id);
  };

  const handleAddBlockClick = () => {
    if (ctx) ctx.setIsSelectorOpen(true);
    else propAddBlockClick?.();
  };

  const handleAddBlockType = (type: BuilderBlockType, index?: number) => {
    if (ctx) ctx.addBlock(type, index);
    else propAddBlockType?.(type, index);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const clearDrag = () => setIsDragOver(false);
    window.addEventListener('dragend', clearDrag);
    return () => window.removeEventListener('dragend', clearDrag);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    if (isPreviewMode) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest('[data-canvas-node-id]') ||
      (isFreePaletteItem(ctx?.draggingPaletteItem) &&
        targetEl?.closest('[data-block-id]'))
    ) {
      if (isDragOver) setIsDragOver(false);
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (isPreviewMode) return;
    e.preventDefault();
    setIsDragOver(false);
    const freePayload = resolveFreeDropPayload(
      e.dataTransfer,
      ctx?.draggingPaletteItem
    );
    if (freePayload && ctx) {
      ctx.setDraggingPaletteItem(null);
      if (freePayload.kind === 'preset') {
        ctx.insertFreePreset(freePayload.presetId, blocks.length);
      } else {
        ctx.insertFreeAtomicElement(freePayload.atomicType, blocks.length);
      }
      return;
    }
    const symbolId = e.dataTransfer.getData('application/x-onyx-symbol');
    if (symbolId && ctx) {
      ctx.insertSymbol(symbolId);
      return;
    }
    const blockType = (e.dataTransfer.getData('application/x-onyx-block') ||
      e.dataTransfer.getData('text/plain')) as BuilderBlockType;
    if (blockType) {
      handleAddBlockType(blockType);
    }
  };

  const siteCssVars = buildSiteThemeCssVars(siteTheme);

  const isDesktopFull = isPreviewMode && viewMode === 'desktop';
  const visiblePreviewBlocks = blocks.filter(
    (b) => !b.hidden && !isBlockHiddenOnBreakpoint(b.wrapperStyle, activeBreakpoint)
  );

  const showHeader = Boolean(
    ctx && activePage?.layout.showGlobalHeader && ctx.globalHeader.enabled
  );
  const showFooter = Boolean(
    ctx && activePage?.layout.showGlobalFooter && ctx.globalFooter.enabled
  );

  const headerConfig = useMemo(
    () => normalizeGlobalHeaderProps(ctx?.globalHeader.props),
    [ctx?.globalHeader.props]
  );
  const footerConfig = useMemo(
    () => normalizeGlobalFooterProps(ctx?.globalFooter.props),
    [ctx?.globalFooter.props]
  );
  const searchableItems = useMemo(
    () =>
      ctx
        ? collectSearchableCatalogItems(
            ctx.pages,
            ctx.collections,
            ctx.collectionItems
          )
        : [],
    [ctx]
  );

  const sheetBody = (
    <>
      {/* Dynamic Collection Template Item Selector Bar */}
      {ctx && activePage?.kind === 'collection-template' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-3 w-full max-w-4xl px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        >
          <div className="flex items-center gap-2">
            <Database
              className="w-3.5 h-3.5"
              style={{ color: 'var(--studio-accent)' }}
            />
            <span className="font-semibold">Página Template Dinâmica:</span>
            <span
              className="font-mono text-[11px]"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              {activePage.slug}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--studio-text-secondary)' }}>
              Item em visualização:
            </span>
            <select
              value={activeTemplateItem?.id ?? ''}
              onChange={(e) => ctx.setPreviewItemId(e.target.value)}
              className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
              }}
            >
              {templateItems.length === 0 ? (
                <option value="">Sem itens na coleção</option>
              ) : (
                templateItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} ({item.slug})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      )}

      {/* Artboard Pan + Scaled Container Wrapper */}
      <div
        className="relative shrink-0 flex flex-col items-start"
        style={{
          transform:
            !isPreviewMode && (pan.x !== 0 || pan.y !== 0)
              ? `translate3d(${pan.x}px, ${pan.y}px, 0)`
              : undefined,
          width: isDesktopFull
            ? '100%'
            : `${Math.round(targetWidthPx * scale)}px`,
        }}
      >
        {/* Minimal Figma-style Artboard Legend */}
        {!isPreviewMode && (
          <div
            data-builder-ui="true"
            className="w-full flex items-center justify-between gap-2 pb-1.5 px-0.5 text-[11px] select-none"
            style={{ color: 'var(--studio-text-muted)' }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="font-medium truncate"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                {activePage?.title ?? 'Página'}
              </span>
              <span>·</span>
              <span className="font-mono text-[10px]">
                {targetWidthPx}px
              </span>
              <span className="text-[10px] opacity-75">
                ({Math.round(scale * 100)}%)
              </span>
            </div>

            {(pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetPan();
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium hover:bg-white/10 transition-colors cursor-pointer"
                style={{ color: 'var(--studio-selection-text)' }}
                title="Centralizar prancheta (Ctrl+1)"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Centralizar
              </button>
            )}
          </div>
        )}

        {/* Scaled Container Box */}
        <div
          className="relative shrink-0"
          style={{
            width: isDesktopFull
              ? '100%'
              : `${Math.round(targetWidthPx * scale)}px`,
            minHeight:
              scale !== 1 && sheetHeight > 0
                ? `${Math.round(sheetHeight * scale)}px`
                : '100%',
          }}
        >
          {/* Isolated Page Sheet */}
          <div
            ref={sheetRef}
            data-site-theme={siteTheme.mode}
            data-custom-page-bg={
              siteTheme.backgroundType && siteTheme.backgroundType !== 'default'
                ? siteTheme.backgroundType
                : undefined
            }
            onClick={(e) => {
              e.stopPropagation();
              ctx?.setIsQuickInsertOpen(false);
            }}
            className={`onyx-page-canvas builder-viewport-container relative border transition-colors duration-200 min-h-[calc(100vh-10rem)] overflow-hidden flex flex-col ${
              isPreviewMode ? 'rounded-none border-0 shadow-none' : 'rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.45)]'
            }`}
            style={{
              ...siteCssVars,
              width: isDesktopFull ? '100%' : `${targetWidthPx}px`,
              transform: scale !== 1 ? `scale(${scale})` : undefined,
              transformOrigin: 'top left',
              borderColor:
                siteTheme.mode === 'light'
                  ? 'rgba(0,0,0,0.12)'
                  : 'rgba(255,255,255,0.1)',
            }}
          >
          {/* Scoped Custom Global CSS (CSS only, never executes JS in Studio) */}
          {ctx &&
            ctx.enabledPluginIds.includes('custom-code') &&
            Boolean(ctx.pluginSettings['custom-code']?.customCss) && (
              <style id="onyx-custom-global-css">
                {scopeCustomCssToCanvas(
                  String(ctx.pluginSettings['custom-code']?.customCss ?? '')
                )}
              </style>
            )}

          {/* Top-bar Plugin Widgets (e.g. Announcement Bar) */}
          {ctx &&
            registeredPlugins
              .filter((p) => ctx.enabledPluginIds.includes(p.id))
              .flatMap((plugin) =>
                (plugin.scripts ?? [])
                  .filter(
                    (script) =>
                      script.placement === 'top-bar' &&
                      Boolean(script.renderWidget)
                  )
                  .map((script) => {
                    const settings = {
                      ...plugin.defaultSettings,
                      ...ctx.pluginSettings[plugin.id],
                    };
                    return (
                      <React.Fragment key={`topbar-${plugin.id}-${script.id}`}>
                        {script.renderWidget?.({
                          isPreviewMode,
                          siteThemeMode: siteTheme.mode,
                          settings,
                          pages: ctx.pages,
                          onNavigate: (href) => ctx.navigatePreviewToSlug(href),
                          forceOpenNonce: ctx.pluginTestNonceMap[plugin.id] ?? 0,
                        })}
                      </React.Fragment>
                    );
                  })
              )}

          {/* Global Header Slot */}
          {showHeader && ctx && (
            <GlobalSlotCanvasWrapper
              slot="header"
              isActive={ctx.activeGlobalSlot === 'header'}
              isPreviewMode={isPreviewMode}
              onSelect={() => ctx.setActiveGlobalSlot('header')}
              onPreviewLinkClick={(href) => ctx.navigatePreviewToSlug(href)}
            >
              <EditableGlobalHeader
                config={headerConfig}
                siteThemeMode={siteTheme.mode}
                isInteractive={isPreviewMode}
                searchableItems={searchableItems}
                onNavigate={(href, itemId) =>
                  ctx.navigatePreviewToSlug(href, itemId)
                }
              />
            </GlobalSlotCanvasWrapper>
          )}

          {/* Main Page Blocks */}
          <div className="w-full py-0 flex flex-col gap-0 flex-1">
            {!isPreviewMode && isDragOver && (
              <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-8">
                <div
                  className="w-full py-3.5 border-2 border-dashed rounded-xl flex items-center justify-center gap-2 text-xs font-semibold animate-pulse"
                  style={{
                    borderColor: '#16A34A',
                    backgroundColor: 'rgba(22, 163, 74, 0.12)',
                    color: '#16A34A',
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Solte aqui para adicionar à página</span>
                </div>
              </div>
            )}

            {isPreviewMode ? (
              <InlinePreviewBlocksList
                blocks={visiblePreviewBlocks}
                activeBreakpoint={activeBreakpoint}
                cmsRenderCtx={cmsRenderCtx}
              />
            ) : blocks.length === 0 ? (
              <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-8">
                <div
                  className="flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-12 text-center my-8"
                  style={{
                    borderColor:
                      siteTheme.mode === 'light'
                        ? '#D1D5DB'
                        : 'rgba(255, 255, 255, 0.12)',
                  }}
                >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                  style={{
                    backgroundColor: '#DCFCE7',
                    color: '#065F46',
                  }}
                >
                  <Move className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-semibold mb-1.5">
                  Seu canvas está vazio
                </h3>
                <p className="text-sm opacity-65 mb-6 max-w-md">
                  Arraste blocos ou símbolos do painel à esquerda e solte aqui, ou clique no botão abaixo para começar.
                </p>
                <button
                  type="button"
                  onClick={handleAddBlockClick}
                  className="px-5 py-2.5 rounded-xl font-semibold text-sm text-white flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  style={{ backgroundColor: '#065F46' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#047857';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#065F46';
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Primeiro Bloco</span>
                </button>
                </div>
              </div>
            ) : (
              <>
                <Reorder.Group
                  axis="y"
                  values={blocks}
                  onReorder={handleReorder}
                  className="flex flex-col gap-0 w-full"
                >
                  {blocks.map((block, index) => (
                    <ReorderableBlock
                      key={block.id}
                      block={block}
                      index={index}
                      activeBlockId={activeBlockId}
                      canvasScale={scale}
                      activeBreakpoint={activeBreakpoint}
                      cmsRenderCtx={cmsRenderCtx}
                      onSelectBlock={handleSelectBlock}
                      onMoveUp={handleMoveUp}
                      onMoveDown={handleMoveDown}
                      onDelete={handleDelete}
                      onDuplicate={handleDuplicate}
                      onShowBlock={(id) =>
                        ctx?.updateBlockMeta(id, { hidden: false })
                      }
                      onShowOnBreakpoint={(id, ws) => {
                        if (!ctx) return;
                        const nextResp = { ...ws?.responsive };
                        const prevBp = nextResp[activeBreakpoint] ?? {};
                        nextResp[activeBreakpoint] = {
                          ...prevBp,
                          hidden: false,
                        };
                        const nextWs: BlockWrapperStyle = {
                          ...ws,
                          responsive: nextResp,
                        };
                        if (activeBreakpoint === 'desktop') {
                          nextWs.hideOnDesktop = false;
                        }
                        if (activeBreakpoint === 'tablet') {
                          nextWs.hideOnTablet = false;
                        }
                        if (activeBreakpoint === 'mobile') {
                          nextWs.hideOnMobile = false;
                        }
                        ctx.updateBlockMeta(id, { wrapperStyle: nextWs });
                      }}
                      onAddBlockType={handleAddBlockType}
                      onInsertSymbol={(symId, idx) =>
                        ctx?.insertSymbol(symId, idx)
                      }
                      onInsertFreePreset={(presetId, idx) =>
                        ctx?.insertFreePreset(presetId, idx)
                      }
                      onInsertFreeAtomic={(atomicType, idx) =>
                        ctx?.insertFreeAtomicElement(atomicType, idx)
                      }
                      onSaveAsSymbol={(id, name) =>
                        ctx?.saveAsSymbol(id, name)
                      }
                      onDetachSymbol={(id) => ctx?.detachSymbol(id)}
                      onEnableVariants={(id) => ctx?.enableBlockVariants(id)}
                      onSelectVariant={(id, variantId) =>
                        ctx?.selectBlockVariant(id, variantId)
                      }
                      onInlineUpdateProps={(id, nextProps) =>
                        ctx?.updateBlockProps(id, nextProps, `inline:${id}`)
                      }
                      onInlineFallback={(id, fieldKey) =>
                        ctx?.requestFocusField(id, fieldKey)
                      }
                      hasCopiedStyle={Boolean(ctx?.copiedWrapperStyle)}
                      onCopyStyle={
                        ctx ? (id) => ctx.copyBlockStyle(id) : undefined
                      }
                      onPasteStyle={
                        ctx ? (id) => ctx.pasteBlockStyle(id) : undefined
                      }
                      onDropFreeOnClosedBlock={
                        ctx
                          ? (blockId, pos, payload) =>
                              ctx.wrapBlockWithFreePayload(blockId, pos, payload)
                          : undefined
                      }
                      replayNonce={ctx?.animationReplayMap[block.id] ?? 0}
                      onOpenContextMenu={
                        ctx
                          ? (blk, idx, x, y) => {
                              const schema = getBlockSchema(blk.type);
                              setContextMenu({
                                blockId: blk.id,
                                blockLabel:
                                  blk.customLabel || schema.label || blk.type,
                                isHidden: Boolean(blk.hidden),
                                hasVariants:
                                  Boolean(blk.variants && blk.variants.length > 0),
                                canMoveUp: idx > 0,
                                canMoveDown: idx < blocks.length - 1,
                                x,
                                y,
                              });
                            }
                          : undefined
                      }
                    />
                  ))}
                </Reorder.Group>

                <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-8 flex justify-center pt-4 pb-8">
                  <button
                    type="button"
                    onClick={handleAddBlockClick}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold transition-all cursor-pointer shadow-xs"
                    style={{
                      backgroundColor:
                        siteTheme.mode === 'light'
                          ? '#F9FAFB'
                          : 'rgba(255,255,255,0.05)',
                      borderColor:
                        siteTheme.mode === 'light'
                          ? '#E5E7EB'
                          : 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <Plus className="w-4 h-4" style={{ color: '#16A34A' }} />
                    <span>Adicionar Bloco</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Global Footer Slot */}
          {showFooter && ctx && (
            <GlobalSlotCanvasWrapper
              slot="footer"
              isActive={ctx.activeGlobalSlot === 'footer'}
              isPreviewMode={isPreviewMode}
              onSelect={() => ctx.setActiveGlobalSlot('footer')}
              onPreviewLinkClick={(href) => ctx.navigatePreviewToSlug(href)}
            >
              <EditableGlobalFooter
                config={footerConfig}
                siteThemeMode={siteTheme.mode}
                isInteractive={isPreviewMode}
                onNavigate={(href) => ctx.navigatePreviewToSlug(href)}
                onNewsletterLead={
                  isPreviewMode
                    ? (email) => {
                        void ctx.addLead({
                          formName: 'Newsletter Footer',
                          sourcePageSlug: activePage?.slug ?? '/',
                          sourcePageTitle: activePage?.title ?? 'Página',
                          fields: { email },
                          webhookStatus: 'skipped',
                        });
                      }
                    : undefined
                }
              />
            </GlobalSlotCanvasWrapper>
          )}

          {isPreviewMode && (
            <>
              <CartDrawer
                siteThemeMode={siteTheme.mode}
                freeShippingThreshold={headerConfig.freeShippingThreshold}
                coupons={headerConfig.coupons}
                checkoutMode={headerConfig.checkoutMode}
                checkoutWhatsappNumber={headerConfig.checkoutWhatsappNumber}
                checkoutExternalUrl={headerConfig.checkoutExternalUrl}
                checkoutPassQueryParams={headerConfig.checkoutPassQueryParams}
                fallbackWhatsapp={headerConfig.contactWhatsapp}
                storeName={headerConfig.logoText}
              />
              <InlineStorefrontNotice />
            </>
          )}
        </div>

        {/* Decoupled Ycode-style NodeSelectionOverlay (Edit Mode only, hides in inline text edit) */}
        {ctx && !isPreviewMode && (
          <NodeSelectionOverlay
            sheetRef={sheetRef}
            scrollContainerRef={outerRef}
            activeBlockId={activeBlockId}
            activeNodeId={ctx.activeLayoutNodeId}
            activeBlock={ctx.selectedBlock}
            simulateState={ctx.canvasSimulateState}
            scale={scale}
            panX={pan.x}
            panY={pan.y}
            isHidden={isPreviewMode || ctx.isInlineCanvasEditing}
            isDragging={Boolean(ctx.draggingPaletteItem)}
            onSelectNode={ctx.setActiveLayoutNode}
            onMoveNodeUp={(blkId, nodeId) =>
              ctx.moveLayoutNode(blkId, nodeId, 'up')
            }
            onMoveNodeDown={(blkId, nodeId) =>
              ctx.moveLayoutNode(blkId, nodeId, 'down')
            }
            onDuplicateNode={(blkId, nodeId) =>
              ctx.duplicateLayoutNode(blkId, nodeId)
            }
            onDeleteNode={(blkId, nodeId) =>
              ctx.deleteLayoutNode(blkId, nodeId)
            }
          />
        )}
        </div>
      </div>
    </>
  );

  const floatingPluginWidgets = ctx
    ? registeredPlugins
        .filter((p) => ctx.enabledPluginIds.includes(p.id))
        .flatMap((plugin) =>
          (plugin.scripts ?? [])
            .filter(
              (script) =>
                script.placement === 'body-end' &&
                Boolean(script.renderWidget)
            )
            .map((script) => {
              const settings = {
                ...plugin.defaultSettings,
                ...ctx.pluginSettings[plugin.id],
              };
              return (
                <React.Fragment key={`${plugin.id}-${script.id}`}>
                  {script.renderWidget?.({
                    isPreviewMode,
                    siteThemeMode: siteTheme.mode,
                    settings,
                    placementMode: isPreviewMode
                      ? 'viewport-fixed'
                      : 'canvas-overlay',
                    pages: ctx.pages,
                    onNavigate: (href) => ctx.navigatePreviewToSlug(href),
                    forceOpenNonce: ctx.pluginTestNonceMap[plugin.id] ?? 0,
                  })}
                </React.Fragment>
              );
            })
        )
    : [];

  const overlayPluginWidgets = ctx
    ? registeredPlugins
        .filter((p) => ctx.enabledPluginIds.includes(p.id))
        .flatMap((plugin) =>
          (plugin.scripts ?? [])
            .filter(
              (script) =>
                script.placement === 'overlay' &&
                Boolean(script.renderWidget)
            )
            .map((script) => {
              const settings = {
                ...plugin.defaultSettings,
                ...ctx.pluginSettings[plugin.id],
              };
              return (
                <React.Fragment key={`overlay-${plugin.id}-${script.id}`}>
                  {script.renderWidget?.({
                    isPreviewMode,
                    siteThemeMode: siteTheme.mode,
                    settings,
                    pages: ctx.pages,
                    onNavigate: (href) => ctx.navigatePreviewToSlug(href),
                    forceOpenNonce: ctx.pluginTestNonceMap[plugin.id] ?? 0,
                    onCaptureLead: isPreviewMode
                      ? async (payload) => {
                          await ctx.addLead({
                            formName: payload.formName,
                            sourcePageSlug: activePage?.slug ?? '/',
                            sourcePageTitle: activePage?.title ?? 'Página',
                            fields: payload.fields,
                            webhookStatus: payload.webhookStatus,
                          });
                        }
                      : undefined,
                  })}
                </React.Fragment>
              );
            })
        )
    : [];

  return (
    <div className="flex-1 relative flex flex-col overflow-hidden min-w-0">
      <div
        ref={outerRef}
        onMouseDownCapture={handleContainerMouseDownCapture}
        className={`flex-1 overflow-auto onyx-studio-canvas-bg studio-scrollbar p-6 sm:p-10 flex flex-col items-center relative ${
          isPanning
            ? 'cursor-grabbing select-none'
            : isSpacePressed
            ? 'cursor-grab select-none'
            : ''
        }`}
        onClick={() => {
          if (isPanning || isSpacePressed) return;
          if (!isPreviewMode && ctx) {
            ctx.setIsQuickInsertOpen(false);
            ctx.setActiveBlockId(null);
            ctx.setActiveGlobalSlot(null);
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isPreviewMode ? (
          <StorefrontProvider initialCartItems={headerConfig.demoCartItems}>
            {sheetBody}
          </StorefrontProvider>
        ) : (
          sheetBody
        )}
      </div>

      {/* Floating Plugin Widgets rendered outside transformed/overflowing sheetRef */}
      {floatingPluginWidgets.length > 0 &&
        (isPreviewMode && typeof document !== 'undefined' ? (
          createPortal(floatingPluginWidgets, document.body)
        ) : (
          <div
            data-builder-ui="true"
            className="pointer-events-none absolute inset-0 z-30"
          >
            {floatingPluginWidgets}
          </div>
        ))}

      {/* Overlay Plugin Modals (e.g. Promo Popup; opens on Testar Pop-up in Edit Mode or triggers in Preview) */}
      {overlayPluginWidgets.length > 0 &&
        (typeof document !== 'undefined'
          ? createPortal(overlayPluginWidgets, document.body)
          : overlayPluginWidgets)}

      {/* Right-Click Block Context Menu (Edit Mode) */}
      {ctx && !isPreviewMode && (
        <BlockContextMenu
          menu={contextMenu}
          studioTheme={ctx.studioTheme}
          hasCopiedStyle={Boolean(ctx.copiedWrapperStyle)}
          onClose={() => setContextMenu(null)}
          onEdit={(id) => ctx.setActiveBlockId(id)}
          onDuplicate={(id) => ctx.duplicateBlock(id)}
          onCopyStyle={(id) => ctx.copyBlockStyle(id)}
          onPasteStyle={(id) => ctx.pasteBlockStyle(id)}
          onSaveAsSymbol={(id, name) => ctx.saveAsSymbol(id, name)}
          onEnableVariants={(id) => {
            ctx.enableBlockVariants(id);
            ctx.setActiveBlockId(id);
            ctx.setInspectorTab('advanced');
          }}
          onToggleHidden={(id, currentlyHidden) =>
            ctx.updateBlockMeta(id, { hidden: !currentlyHidden })
          }
          onMoveUp={(id) => ctx.moveBlockUp(id)}
          onMoveDown={(id) => ctx.moveBlockDown(id)}
          onDelete={(id) => ctx.deleteBlock(id)}
          onEditNodeText={(blkId, nodeId) =>
            ctx.requestInlineEditNode(blkId, nodeId)
          }
          onDuplicateNode={(blkId, nodeId) =>
            ctx.duplicateLayoutNode(blkId, nodeId)
          }
          onWrapNodeInFrame={(blkId, nodeId) =>
            ctx.wrapLayoutNodeInFrame(blkId, nodeId)
          }
          onMoveNodeUp={(blkId, nodeId) =>
            ctx.moveLayoutNode(blkId, nodeId, 'up')
          }
          onMoveNodeDown={(blkId, nodeId) =>
            ctx.moveLayoutNode(blkId, nodeId, 'down')
          }
          onSelectParentNode={(blkId, parentNodeId) =>
            ctx.setActiveLayoutNode(blkId, parentNodeId)
          }
          onDeleteNode={(blkId, nodeId) =>
            ctx.deleteLayoutNode(blkId, nodeId)
          }
          onSelectSection={(blkId) => ctx.setActiveLayoutNode(blkId, null)}
        />
      )}
    </div>
  );
};

const InlineStorefrontNotice = () => {
  const storefront = useOptionalStorefront();
  if (!storefront?.storefrontNotice) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-[135] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl"
      style={{
        backgroundColor: 'var(--site-primary, #16A34A)',
        color: 'var(--site-primary-contrast, #FFFFFF)',
      }}
    >
      {storefront.storefrontNotice}
    </div>
  );
};

const InlinePreviewBlocksList = ({
  blocks,
  activeBreakpoint,
  cmsRenderCtx,
}: {
  blocks: BuilderBlock[];
  activeBreakpoint: ResponsiveBreakpoint;
  cmsRenderCtx?: RenderBlockContext;
}) => {
  const storefront = useOptionalStorefront();
  const effectiveCtx: RenderBlockContext | undefined = cmsRenderCtx
    ? {
        ...cmsRenderCtx,
        activeBreakpoint,
        onAddToCart: storefront?.addToCart,
      }
    : undefined;

  if (blocks.length === 0) {
    return (
      <div className="py-24 text-center opacity-60 text-sm">
        Nenhum bloco visível para pré-visualizar neste dispositivo.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0 w-full">
      {blocks.map((block) => {
        const desc = buildSectionStyleDescriptor(block, activeBreakpoint);
        const isEdgeToEdge = desc.isEdgeToEdge;
        const isFullLine = desc.backgroundWidth === 'full-line';
        const scopedCss = [
          desc.itemImageRadiusCss,
          desc.activeBreakpointColumnsCss,
          desc.interactiveStateCss,
        ]
          .filter(Boolean)
          .join('\n');
        return (
          <AnimatedSectionWrapper
            key={block.id}
            isPreviewMode
            animation={block.wrapperStyle?.entranceAnimation}
            durationMs={block.wrapperStyle?.animationDurationMs}
            delayMs={block.wrapperStyle?.animationDelayMs}
            className={
              isEdgeToEdge
                ? 'w-full'
                : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8'
            }
          >
            <div
              id={block.wrapperStyle?.anchorId || undefined}
              data-block-id={block.id}
              data-custom-bg={desc.hasCustomBg ? 'true' : undefined}
              data-custom-bg-type={
                desc.hasCustomBg ? desc.backgroundType : undefined
              }
              data-section-tone={desc.resolvedTone}
              data-custom-text-color={desc.hasCustomTextColor ? 'true' : undefined}
              data-custom-subtext-color={desc.hasCustomSubtextColor ? 'true' : undefined}
              data-custom-icon-color={desc.hasCustomIconColor ? 'true' : undefined}
              data-custom-icon-bg={desc.hasCustomIconBgColor ? 'true' : undefined}
              {...desc.sectionDataAttrs}
              className={`onyx-block-scope w-full ${
                isFullLine
                  ? 'onyx-section-full-line'
                  : isEdgeToEdge
                  ? 'onyx-section-full-bleed'
                  : 'rounded-xl'
              } ${getBlockSemanticClass(block.type)} ${desc.customClassName}`.trim()}
              style={desc.outerStyle as React.CSSProperties}
            >
              {scopedCss && <style>{scopedCss}</style>}
              <div className={desc.innerContainerClass}>
                {renderOnyxBlockComponent(block, effectiveCtx)}
              </div>
            </div>
          </AnimatedSectionWrapper>
        );
      })}
    </div>
  );
};
