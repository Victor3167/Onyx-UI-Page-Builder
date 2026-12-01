import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import {
  Award,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  Globe,
  Headphones,
  Move,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';
import {
  OnyxHeroBanner,
  OnyxProductShowcase,
  OnyxCategoryGrid,
  OnyxPromoBanner,
  OnyxTestimonialCarousel,
  OnyxNewsletterBlock,
  OnyxFeatureGrid,
  OnyxCountdownTimer,
  OnyxMarqueeBanner,
  OnyxBrandSlider,
  OnyxNavbar,
  OnyxFooter,
} from 'onyx-ui-components';
import { EditableBlockWrapper } from './EditableBlockWrapper';
import { useOptionalBuilder } from './store/BuilderContext';
import {
  DEFAULT_SITE_THEME,
  type BlockVariant,
  type BuilderBlock,
  type BuilderBlockType,
  type PreviewVariantMode,
  type SiteThemeTokens,
  type ViewportMode,
  type ZoomMode,
} from './store/types';
import {
  OnyxCollectionItemDetailBlock,
  OnyxCollectionListBlock,
} from './cms/CollectionBlocks';
import { interpolateTemplateProps } from './cms/templateInterpolation';
import type {
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
  GlobalSlotKey,
} from './cms/types';
import { getBlockSchema } from './registry/blockRegistry';
import { resolveBlockPropsWithLoaders } from './loaders/loaderEngine';
import type { RestLoaderCacheEntry } from './loaders/types';
import {
  getPluginBlockRegistration,
  useRegisteredPlugins,
} from './plugins/pluginRegistry';

const FEATURE_ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  Truck,
  ShieldCheck,
  Headphones,
  Sparkles,
  Palette,
  Award,
  Clock,
  CheckCircle2,
  Star,
};

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return '#ffffff';
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#ffffff';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#09090b' : '#ffffff';
}

function getBlockSemanticClass(type: BuilderBlockType): string {
  switch (type) {
    case 'HeroBanner':
      return 'onyx-block-hero';
    case 'PromoBanner':
      return 'onyx-block-promo';
    case 'CategoryGrid':
      return 'onyx-block-category';
    case 'BrandSlider':
      return 'onyx-block-brand-slider';
    default:
      return '';
  }
}

interface RenderBlockContext {
  collections: CmsCollection[];
  collectionItems: CmsCollectionItem[];
  pages: CmsPage[];
  activeTemplateItem: CmsCollectionItem | null;
  isPreviewMode: boolean;
  onNavigatePreview: (href: string, itemId?: string) => void;
  restLoaderCache: Record<string, RestLoaderCacheEntry>;
  previewVariantMode: PreviewVariantMode;
  previewWeightedSeed: number;
}

function pickWeightedVariant(
  variants: BlockVariant[],
  blockId: string,
  seed: number
): BlockVariant {
  const total = variants.reduce((sum, v) => sum + Math.max(0, v.trafficPercent), 0);
  if (total <= 0) return variants[0];

  let hash = 0;
  for (let i = 0; i < blockId.length; i += 1) {
    hash = (hash * 31 + blockId.charCodeAt(i)) % 10000;
  }
  const normalized = ((seed * 10000 + hash) % 10000) / 10000;
  const target = normalized * total;

  let acc = 0;
  for (const variant of variants) {
    acc += Math.max(0, variant.trafficPercent);
    if (target <= acc) return variant;
  }
  return variants[variants.length - 1];
}

function resolveEffectiveVariant(
  block: BuilderBlock,
  isPreviewMode: boolean,
  mode: PreviewVariantMode,
  seed: number
): BlockVariant | null {
  if (!block.variants || block.variants.length === 0) return null;
  if (!isPreviewMode || mode === 'active') {
    return (
      block.variants.find((v) => v.id === block.activeVariantId) ??
      block.variants[0]
    );
  }
  if (mode === 'A') return block.variants[0];
  if (mode === 'B') return block.variants[1] ?? block.variants[0];
  return pickWeightedVariant(block.variants, block.id, seed);
}

function renderOnyxBlockComponent(
  block: BuilderBlock,
  cmsCtx?: RenderBlockContext
): React.ReactNode {
  const chosenVariant = cmsCtx
    ? resolveEffectiveVariant(
        block,
        cmsCtx.isPreviewMode,
        cmsCtx.previewVariantMode,
        cmsCtx.previewWeightedSeed
      )
    : null;

  const baseProps = chosenVariant ? chosenVariant.props : block.props;
  const activeLoaders = chosenVariant ? chosenVariant.loaders : block.loaders;
  const schema = getBlockSchema(block.type);

  const loaderResolvedProps = cmsCtx
    ? resolveBlockPropsWithLoaders(
        block,
        baseProps,
        schema.fields,
        cmsCtx.collections,
        cmsCtx.collectionItems,
        cmsCtx.restLoaderCache,
        activeLoaders
      )
    : baseProps;

  const props = cmsCtx?.activeTemplateItem
    ? interpolateTemplateProps(loaderResolvedProps, cmsCtx.activeTemplateItem)
    : loaderResolvedProps;

  switch (block.type) {
    case 'HeroBanner':
      return (
        <OnyxHeroBanner
          title={String(props.title ?? '')}
          description={String(props.description ?? '')}
          buttonText={String(props.buttonText ?? 'Explore')}
          imageUrl={String(props.imageUrl ?? '')}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );

    case 'ProductShowcase':
      return (
        <OnyxProductShowcase
          title={String(props.title ?? '')}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          products={Array.isArray(props.products) ? props.products : []}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );

    case 'CategoryGrid': {
      const cols = props.columns;
      const validCols =
        cols === 3 || cols === 4 || cols === 5 || cols === 6 ? cols : 4;
      return (
        <OnyxCategoryGrid
          title={String(props.title ?? '')}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          categories={Array.isArray(props.categories) ? props.categories : []}
          columns={validCols}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'PromoBanner': {
      const variant =
        props.variant === 'amber' ||
        props.variant === 'rose' ||
        props.variant === 'violet' ||
        props.variant === 'emerald'
          ? props.variant
          : 'emerald';
      return (
        <OnyxPromoBanner
          headline={String(props.headline ?? '')}
          description={
            typeof props.description === 'string'
              ? props.description
              : undefined
          }
          buttonText={String(props.buttonText ?? 'Shop Now')}
          badge={typeof props.badge === 'string' ? props.badge : undefined}
          imageUrl={
            typeof props.imageUrl === 'string' ? props.imageUrl : undefined
          }
          variant={variant}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'TestimonialCarousel':
      return (
        <OnyxTestimonialCarousel
          title={String(props.title ?? '')}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          testimonials={
            Array.isArray(props.testimonials) ? props.testimonials : []
          }
          autoPlayInterval={
            typeof props.autoPlayInterval === 'number'
              ? props.autoPlayInterval
              : 5000
          }
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );

    case 'NewsletterBlock':
      return (
        <OnyxNewsletterBlock
          title={String(props.title ?? '')}
          description={
            typeof props.description === 'string'
              ? props.description
              : typeof props.subtitle === 'string'
              ? props.subtitle
              : undefined
          }
          placeholder={
            typeof props.placeholder === 'string'
              ? props.placeholder
              : undefined
          }
          buttonText={
            typeof props.buttonText === 'string' ? props.buttonText : undefined
          }
          successMessage={
            typeof props.successMessage === 'string'
              ? props.successMessage
              : undefined
          }
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );

    case 'FeatureGrid': {
      const rawFeatures = Array.isArray(props.features) ? props.features : [];
      const resolvedFeatures = rawFeatures.map((item, idx) => {
        const rec = (
          typeof item === 'object' && item !== null ? item : {}
        ) as Record<string, unknown>;
        const rawIcon = rec.icon;
        const resolvedIcon: LucideIcon =
          typeof rawIcon === 'function'
            ? (rawIcon as LucideIcon)
            : typeof rawIcon === 'string' && FEATURE_ICON_MAP[rawIcon]
            ? FEATURE_ICON_MAP[rawIcon]
            : Sparkles;
        return {
          id: typeof rec.id === 'string' && rec.id ? rec.id : `feat-${idx}`,
          icon: resolvedIcon,
          title: String(rec.title ?? ''),
          description: String(rec.description ?? ''),
        };
      });
      const variant = props.variant === 'inline' ? 'inline' : 'cards';
      return (
        <OnyxFeatureGrid
          title={typeof props.title === 'string' ? props.title : undefined}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          features={resolvedFeatures}
          variant={variant}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'CountdownTimer': {
      const size =
        props.size === 'sm' || props.size === 'lg' || props.size === 'md'
          ? props.size
          : 'md';
      return (
        <OnyxCountdownTimer
          targetDate={
            typeof props.targetDate === 'string' ||
            props.targetDate instanceof Date
              ? props.targetDate
              : new Date(Date.now() + 86400000).toISOString()
          }
          label={
            typeof props.label === 'string'
              ? props.label
              : typeof props.title === 'string'
              ? props.title
              : undefined
          }
          size={size}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'MarqueeBanner': {
      const variant =
        props.variant === 'amber' ||
        props.variant === 'rose' ||
        props.variant === 'zinc' ||
        props.variant === 'emerald'
          ? props.variant
          : 'emerald';
      const direction = props.direction === 'right' ? 'right' : 'left';
      return (
        <OnyxMarqueeBanner
          items={Array.isArray(props.items) ? props.items.map(String) : []}
          separator={
            typeof props.separator === 'string' ? props.separator : '•'
          }
          speed={typeof props.speed === 'number' ? props.speed : 20}
          direction={direction}
          variant={variant}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'BrandSlider': {
      const rawBrands = Array.isArray(props.brands) ? props.brands : [];
      const resolvedBrands = rawBrands.map((b, idx) => {
        const rec = (
          typeof b === 'object' && b !== null ? b : {}
        ) as Record<string, unknown>;
        const name = String(rec.name ?? `Brand ${idx + 1}`);
        const logoUrl =
          typeof rec.logoUrl === 'string' && rec.logoUrl
            ? rec.logoUrl
            : `https://placehold.co/160x48/16a34a/ffffff?text=${encodeURIComponent(
                name.slice(0, 10)
              )}`;
        return {
          id: typeof rec.id === 'string' && rec.id ? rec.id : `brand-${idx}`,
          name,
          logoUrl,
        };
      });
      return (
        <OnyxBrandSlider
          title={typeof props.title === 'string' ? props.title : undefined}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          brands={resolvedBrands}
          speed={typeof props.speed === 'number' ? props.speed : 30}
          logoHeight={
            typeof props.logoHeight === 'number' ? props.logoHeight : 40
          }
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );
    }

    case 'CollectionList': {
      const collectionId = String(props.collectionId ?? '');
      const collection = cmsCtx?.collections.find((c) => c.id === collectionId);
      const items = (cmsCtx?.collectionItems ?? []).filter(
        (i) => i.collectionId === collectionId
      );
      const templatePage = cmsCtx?.pages.find(
        (p) =>
          p.kind === 'collection-template' &&
          p.boundCollectionId === collectionId
      );

      return (
        <OnyxCollectionListBlock
          title={typeof props.title === 'string' ? props.title : undefined}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          collection={collection}
          items={items}
          columns={typeof props.columns === 'number' ? props.columns : 3}
          limit={typeof props.limit === 'number' ? props.limit : 6}
          statusFilter={
            typeof props.statusFilter === 'string'
              ? props.statusFilter
              : 'published'
          }
          showCategory={
            typeof props.showCategory === 'boolean' ? props.showCategory : true
          }
          showDateOrPrice={
            typeof props.showDateOrPrice === 'boolean'
              ? props.showDateOrPrice
              : true
          }
          emptyMessage={
            typeof props.emptyMessage === 'string'
              ? props.emptyMessage
              : undefined
          }
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
          hasTemplatePage={Boolean(templatePage)}
          onItemClick={(item) => {
            if (cmsCtx?.isPreviewMode && templatePage) {
              const targetRoute = templatePage.slug.replace(
                '[slug]',
                item.slug
              );
              cmsCtx.onNavigatePreview(targetRoute, item.id);
            }
          }}
        />
      );
    }

    case 'CollectionItemDetail': {
      const collection = cmsCtx?.activeTemplateItem
        ? cmsCtx.collections.find(
            (c) => c.id === cmsCtx.activeTemplateItem?.collectionId
          )
        : undefined;
      return (
        <OnyxCollectionItemDetailBlock
          collection={collection}
          item={cmsCtx?.activeTemplateItem ?? null}
          showCoverImage={
            typeof props.showCoverImage === 'boolean'
              ? props.showCoverImage
              : true
          }
          showMetaBadge={
            typeof props.showMetaBadge === 'boolean'
              ? props.showMetaBadge
              : true
          }
          backButtonLabel={
            typeof props.backButtonLabel === 'string'
              ? props.backButtonLabel
              : 'Voltar'
          }
          backButtonHref={
            typeof props.backButtonHref === 'string'
              ? props.backButtonHref
              : '/blog'
          }
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
          onBackClick={
            cmsCtx?.isPreviewMode
              ? (href) => cmsCtx.onNavigatePreview(href)
              : undefined
          }
        />
      );
    }

    default: {
      const pluginBlock = getPluginBlockRegistration(block.type);
      if (pluginBlock) {
        return <>{pluginBlock.render(props)}</>;
      }
      return (
        <div className="p-8 text-center text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl">
          Bloco desconhecido: {String(block.type)}
        </div>
      );
    }
  }
}

function getSectionWrapperStyles(block: BuilderBlock): React.CSSProperties {
  const ws = block.wrapperStyle;
  if (!ws) return {};
  return {
    ...(ws.backgroundColor ? { backgroundColor: ws.backgroundColor } : {}),
    ...(ws.textColor ? { color: ws.textColor } : {}),
    ...(typeof ws.paddingY === 'number'
      ? { paddingTop: `${ws.paddingY}px`, paddingBottom: `${ws.paddingY}px` }
      : {}),
    ...(typeof ws.paddingX === 'number'
      ? { paddingLeft: `${ws.paddingX}px`, paddingRight: `${ws.paddingX}px` }
      : {}),
  };
}

function getMaxWidthClass(maxWidth?: string): string {
  switch (maxWidth) {
    case '5xl':
      return 'max-w-5xl mx-auto';
    case '6xl':
      return 'max-w-6xl mx-auto';
    case '7xl':
      return 'max-w-7xl mx-auto';
    default:
      return 'w-full';
  }
}

interface DropZoneProps {
  index: number;
  position: 'top' | 'bottom';
  onDropBlock: (type: BuilderBlockType, index: number) => void;
  onDropSymbol: (symbolId: string, index: number) => void;
}

const BlockDropZone = ({
  index,
  position,
  onDropBlock,
  onDropSymbol,
}: DropZoneProps) => {
  const [isOver, setIsOver] = useState(false);

  return (
    <div
      className={`absolute left-0 right-0 h-8 z-20 transition-all duration-150 flex items-center justify-center ${
        position === 'top' ? '-top-4' : '-bottom-4'
      } ${isOver ? 'opacity-100' : 'opacity-0'}`}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        if (!isOver) setIsOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsOver(false);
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
        style={{ backgroundColor: '#16A34A' }}
      >
        <span
          className="text-[11px] font-semibold px-3 py-0.5 rounded-full shadow-md flex items-center gap-1"
          style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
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
  cmsRenderCtx?: RenderBlockContext;
  onSelectBlock: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onShowBlock: (id: string) => void;
  onAddBlockType: (type: BuilderBlockType, index?: number) => void;
  onInsertSymbol?: (symbolId: string, index?: number) => void;
  onSaveAsSymbol?: (id: string, name: string) => void;
  onDetachSymbol?: (id: string) => void;
  onEnableVariants?: (id: string) => void;
  onSelectVariant?: (id: string, variantId: string) => void;
  onInlineUpdateProps?: (id: string, nextProps: Record<string, unknown>) => void;
  onInlineFallback?: (id: string, fieldKey: string) => void;
}

const ReorderableBlock = ({
  block,
  index,
  activeBlockId,
  canvasScale,
  cmsRenderCtx,
  onSelectBlock,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onShowBlock,
  onAddBlockType,
  onInsertSymbol,
  onSaveAsSymbol,
  onDetachSymbol,
  onEnableVariants,
  onSelectVariant,
  onInlineUpdateProps,
  onInlineFallback,
}: ReorderableBlockProps) => {
  const dragControls = useDragControls();
  const semanticClass = getBlockSemanticClass(block.type);
  const wrapperStyles = getSectionWrapperStyles(block);
  const maxWidthClass = getMaxWidthClass(block.wrapperStyle?.maxWidth);

  return (
    <Reorder.Item
      key={block.id}
      value={block}
      dragListener={false}
      dragControls={dragControls}
      className="w-full relative"
    >
      <BlockDropZone
        index={index}
        position="top"
        onDropBlock={onAddBlockType}
        onDropSymbol={(symId, idx) => onInsertSymbol?.(symId, idx)}
      />

      {block.hidden ? (
        <div
          data-block-id={block.id}
          onClick={() => onSelectBlock(block.id)}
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
          isActive={activeBlockId === block.id}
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
          dragControls={dragControls}
        >
          <div
            id={block.wrapperStyle?.anchorId || undefined}
            className={`w-full rounded-xl transition-colors ${semanticClass}`}
            style={wrapperStyles}
          >
            <div className={maxWidthClass}>
              {renderOnyxBlockComponent(block, cmsRenderCtx)}
            </div>
          </div>
        </EditableBlockWrapper>
      )}

      <BlockDropZone
        index={index + 1}
        position="bottom"
        onDropBlock={onAddBlockType}
        onDropSymbol={(symId, idx) => onInsertSymbol?.(symId, idx)}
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
          ? 'ring-2 ring-[#16A34A]'
          : 'hover:ring-2 hover:ring-[#16A34A]/60'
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
        className={`absolute top-2 left-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold shadow-sm transition-opacity cursor-pointer ${
          isActive
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100'
        }`}
        style={{ backgroundColor: '#DCFCE7', color: '#065F46' }}
      >
        <Globe className="w-3 h-3" />
        <span>
          {slot === 'header' ? 'Header Global' : 'Footer Global'} · Clique para editar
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
  containerWidth: number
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
      return Math.max(960, containerWidth > 0 ? containerWidth - 48 : 1280);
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

  const cmsRenderCtx: RenderBlockContext | undefined = ctx
    ? {
        collections: ctx.collections,
        collectionItems: ctx.collectionItems,
        pages: ctx.pages,
        activeTemplateItem,
        isPreviewMode,
        onNavigatePreview: ctx.navigatePreviewToSlug,
        restLoaderCache: ctx.restLoaderCache,
        previewVariantMode: ctx.previewVariantMode,
        previewWeightedSeed: ctx.previewWeightedSeed,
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

  const scale = useMemo(() => {
    if (isPreviewMode) return 1;
    if (zoom === 75) return 0.75;
    if (zoom === 'fit') {
      const available = Math.max(320, containerWidth - 48);
      return Math.min(1, Number((available / targetWidthPx).toFixed(3)));
    }
    return 1;
  }, [zoom, containerWidth, targetWidthPx, isPreviewMode]);

  useEffect(() => {
    onFitScaleChange?.(Math.round(scale * 100));
  }, [scale, onFitScaleChange]);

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

  const handleDragOver = (e: React.DragEvent) => {
    if (isPreviewMode) return;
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

  const siteCssVars = {
    '--site-primary': siteTheme.primaryColor,
    '--site-secondary': siteTheme.secondaryColor,
    '--site-primary-contrast': getContrastTextColor(siteTheme.primaryColor),
    '--site-font-family': siteTheme.fontFamily,
    '--site-radius': siteTheme.borderRadius,
  } as React.CSSProperties;

  const isDesktopFull = viewMode === 'desktop' && scale === 1;
  const visiblePreviewBlocks = blocks.filter((b) => !b.hidden);

  const showHeader = Boolean(
    ctx && activePage?.layout.showGlobalHeader && ctx.globalHeader.enabled
  );
  const showFooter = Boolean(
    ctx && activePage?.layout.showGlobalFooter && ctx.globalFooter.enabled
  );

  const renderGlobalLogo = (props: Record<string, unknown>) => (
    <span className="text-2xl font-black tracking-tighter text-white">
      {String(props.logoText ?? 'ONYX')}
      <span className="text-emerald-400">
        {String(props.logoAccent ?? '.')}
      </span>
    </span>
  );

  const headerProps = ctx?.globalHeader.props ?? {};
  const footerProps = ctx?.globalFooter.props ?? {};

  return (
    <div
      ref={outerRef}
      className="flex-1 overflow-auto onyx-studio-canvas-bg studio-scrollbar p-4 sm:p-6 flex flex-col items-center relative"
      onClick={() => {
        if (!isPreviewMode && ctx) {
          ctx.setActiveBlockId(null);
          ctx.setActiveGlobalSlot(null);
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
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

      {/* Scaled Container Wrapper */}
      <div
        className="relative transition-all duration-200 shrink-0"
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
          onClick={(e) => e.stopPropagation()}
          className="onyx-page-canvas builder-viewport-container relative rounded-2xl border shadow-lg transition-colors duration-200 min-h-[calc(100vh-8rem)] overflow-hidden flex flex-col"
          style={{
            ...siteCssVars,
            width: isDesktopFull ? '100%' : `${targetWidthPx}px`,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
            borderColor:
              siteTheme.mode === 'light' ? '#E5E7EB' : 'rgba(255,255,255,0.08)',
          }}
        >
          {/* Global Header Slot */}
          {showHeader && ctx && (
            <GlobalSlotCanvasWrapper
              slot="header"
              isActive={ctx.activeGlobalSlot === 'header'}
              isPreviewMode={isPreviewMode}
              onSelect={() => ctx.setActiveGlobalSlot('header')}
              onPreviewLinkClick={(href) => ctx.navigatePreviewToSlug(href)}
            >
              <OnyxNavbar
                logo={renderGlobalLogo(headerProps)}
                links={
                  Array.isArray(headerProps.links)
                    ? (headerProps.links as { label: string; href: string }[])
                    : []
                }
                cartCount={
                  typeof headerProps.cartCount === 'number'
                    ? headerProps.cartCount
                    : 0
                }
                wishlistCount={
                  typeof headerProps.wishlistCount === 'number'
                    ? headerProps.wishlistCount
                    : 0
                }
                className="relative"
              />
            </GlobalSlotCanvasWrapper>
          )}

          {/* Main Page Blocks */}
          <div className="w-full max-w-[1400px] mx-auto p-6 sm:p-8 flex flex-col gap-10 flex-1">
            {!isPreviewMode && isDragOver && (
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
            )}

            {isPreviewMode ? (
              visiblePreviewBlocks.length === 0 ? (
                <div className="py-24 text-center opacity-60 text-sm">
                  Nenhum bloco visível para pré-visualizar.
                </div>
              ) : (
                <div className="flex flex-col gap-10 w-full">
                  {visiblePreviewBlocks.map((block) => (
                    <div
                      key={block.id}
                      id={block.wrapperStyle?.anchorId || undefined}
                      className={`w-full rounded-xl ${getBlockSemanticClass(
                        block.type
                      )}`}
                      style={getSectionWrapperStyles(block)}
                    >
                      <div
                        className={getMaxWidthClass(
                          block.wrapperStyle?.maxWidth
                        )}
                      >
                        {renderOnyxBlockComponent(block, cmsRenderCtx)}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : blocks.length === 0 ? (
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
            ) : (
              <>
                <Reorder.Group
                  axis="y"
                  values={blocks}
                  onReorder={handleReorder}
                  className="flex flex-col gap-10 w-full"
                >
                  {blocks.map((block, index) => (
                    <ReorderableBlock
                      key={block.id}
                      block={block}
                      index={index}
                      activeBlockId={activeBlockId}
                      canvasScale={scale}
                      cmsRenderCtx={cmsRenderCtx}
                      onSelectBlock={handleSelectBlock}
                      onMoveUp={handleMoveUp}
                      onMoveDown={handleMoveDown}
                      onDelete={handleDelete}
                      onDuplicate={handleDuplicate}
                      onShowBlock={(id) =>
                        ctx?.updateBlockMeta(id, { hidden: false })
                      }
                      onAddBlockType={handleAddBlockType}
                      onInsertSymbol={(symId, idx) =>
                        ctx?.insertSymbol(symId, idx)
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
                    />
                  ))}
                </Reorder.Group>

                <div className="flex justify-center pt-4 pb-8">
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
              <OnyxFooter
                logo={renderGlobalLogo(footerProps)}
                description={
                  typeof footerProps.description === 'string'
                    ? footerProps.description
                    : undefined
                }
                columns={
                  Array.isArray(footerProps.columns)
                    ? (footerProps.columns as {
                        title: string;
                        links: { label: string; href: string }[];
                      }[])
                    : []
                }
              />
            </GlobalSlotCanvasWrapper>
          )}

          {/* Active Plugin Visual Widgets (e.g. WhatsApp Floating Button; tracking scripts never execute here) */}
          {ctx &&
            registeredPlugins
              .filter((p) => ctx.enabledPluginIds.includes(p.id))
              .flatMap((plugin) =>
                (plugin.scripts ?? [])
                  .filter((script) => Boolean(script.renderWidget))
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
                        })}
                      </React.Fragment>
                    );
                  })
              )}
        </div>
      </div>
    </div>
  );
};
