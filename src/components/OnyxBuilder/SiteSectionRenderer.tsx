import React from 'react';
import {
  OnyxBrandSlider,
  OnyxCategoryGrid,
  OnyxCountdownTimer,
  OnyxFeatureGrid,
  OnyxHeroBanner,
  OnyxMarqueeBanner,
  OnyxNewsletterBlock,
  OnyxProductShowcase,
  OnyxPromoBanner,
  OnyxTestimonialCarousel,
} from 'onyx-ui-components';
import { getIconByName } from './utils/iconCatalog';
import type {
  BlockVariant,
  BuilderBlock,
  BuilderBlockType,
  PreviewVariantMode,
  ResponsiveBreakpoint,
} from './store/types';
import { LayoutContainerBlock } from './layout/LayoutContainerBlock';
import { ProductDetailBlock } from './ecommerce/ProductDetailBlock';
import {
  FormBuilderBlock,
  type FormBuilderSubmitPayload,
} from './forms/FormBuilderBlock';
import {
  OnyxCollectionItemDetailBlock,
  OnyxCollectionListBlock,
} from './cms/CollectionBlocks';
import { interpolateTemplateProps } from './cms/templateInterpolation';
import type {
  ApiConnection,
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
} from './cms/types';
import { getBlockSchema } from './registry/blockRegistry';
import { resolveBlockPropsWithLoaders } from './loaders/loaderEngine';
import type { RestLoaderCacheEntry } from './loaders/types';
import {
  getPluginBlockRegistration,
  getPluginOwnerForBlockType,
} from './plugins/pluginRegistry';
import type { SearchableCatalogItem } from './header/headerTypes';
import type { StorefrontProductInput } from './storefront/StorefrontContext';
import type { CanvasSimulateState } from './layout/canvas/canvasTypes';
import type { DraggingPaletteItem } from './layout/canvas/freeElementPresets';

function stripItemStyleKeys<T>(items: T[]): T[] {
  return items.map((item) => {
    if (typeof item !== 'object' || item === null) return item;
    const copy = { ...(item as Record<string, unknown>) };
    delete copy.imageRadius;
    return copy as T;
  });
}

export function getBlockSemanticClass(type: BuilderBlockType): string {
  switch (type) {
    case 'HeroBanner':
      return 'onyx-block-hero';
    case 'PromoBanner':
      return 'onyx-block-promo';
    case 'CategoryGrid':
      return 'onyx-block-category';
    case 'BrandSlider':
      return 'onyx-block-brand-slider';
    case 'MarqueeBanner':
      return 'onyx-block-marquee';
    case 'NewsletterBlock':
      return 'onyx-block-newsletter';
    default:
      return '';
  }
}

export interface RenderBlockContext {
  collections: CmsCollection[];
  collectionItems: CmsCollectionItem[];
  pages: CmsPage[];
  activeTemplateItem: CmsCollectionItem | null;
  isPreviewMode: boolean;
  onNavigatePreview: (href: string, itemId?: string) => void;
  restLoaderCache: Record<string, RestLoaderCacheEntry>;
  apiConnections?: readonly ApiConnection[];
  enabledPluginIds?: readonly string[];
  previewVariantMode: PreviewVariantMode;
  previewWeightedSeed: number;
  activeBreakpoint?: ResponsiveBreakpoint;
  onAddToCart?: (product: StorefrontProductInput) => void;
  onSubmitLead?: (payload: FormBuilderSubmitPayload) => void | Promise<void>;
  activeLayoutNodeId?: string | null;
  canvasSimulateState?: CanvasSimulateState;
  draggingPaletteItem?: DraggingPaletteItem | null;
  onClearDraggingPaletteItem?: () => void;
  useExternalLayoutOverlay?: boolean;
  onSelectLayoutNode?: (blockId: string, nodeId: string) => void;
  onLayoutBlockPropsChange?: (
    blockId: string,
    nextProps: Record<string, unknown>
  ) => void;
  onLayoutInlineEditingChange?: (isEditing: boolean) => void;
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

export function pickWeightedVariant(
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

export function resolveEffectiveVariant(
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

export function collectSearchableCatalogItems(
  pages: readonly CmsPage[],
  collections: readonly CmsCollection[],
  collectionItems: readonly CmsCollectionItem[]
): SearchableCatalogItem[] {
  const results: SearchableCatalogItem[] = [];
  const seenIds = new Set<string>();

  // 1. Items from CMS Collections (Products, Blog Posts, etc.)
  for (const item of collectionItems) {
    if (item.status !== 'published') continue;
    const col = collections.find((c) => c.id === item.collectionId);
    const tplPage = pages.find(
      (p) =>
        p.kind === 'collection-template' &&
        p.boundCollectionId === item.collectionId
    );
    const href = tplPage
      ? tplPage.slug.replace('[slug]', item.slug)
      : `/${col?.slug ?? 'blog'}`;
    const price =
      typeof item.data.price === 'number' ? item.data.price : undefined;
    const imageUrl =
      typeof item.data.coverImage === 'string'
        ? item.data.coverImage
        : typeof item.data.image === 'string'
        ? item.data.image
        : typeof item.data.imageUrl === 'string'
        ? item.data.imageUrl
        : undefined;
    const category =
      typeof item.data.category === 'string'
        ? item.data.category
        : col?.name ?? 'Conteúdo';

    seenIds.add(item.id);
    results.push({
      id: item.id,
      title: item.title,
      subtitle:
        typeof item.data.excerpt === 'string' ? item.data.excerpt : undefined,
      category,
      price,
      imageUrl,
      href,
      collectionItemId: item.id,
      kind: typeof price === 'number' ? 'product' : 'cms-item',
    });
  }

  // 2. Products embedded in ProductShowcase blocks across pages
  const productTemplatePage = pages.find(
    (p) =>
      p.kind === 'collection-template' &&
      (p.boundCollectionId === 'col_products' || p.slug.includes('produto'))
  );
  for (const page of pages) {
    for (const block of page.draftContent) {
      if (block.hidden || block.type !== 'ProductShowcase') continue;
      const products = Array.isArray(block.props.products)
        ? block.props.products
        : [];
      for (const rawProd of products) {
        if (typeof rawProd !== 'object' || rawProd === null) continue;
        const p = rawProd as Record<string, unknown>;
        const id = String(p.id ?? p.name ?? '');
        if (!id || seenIds.has(`prod_${id}`)) continue;
        seenIds.add(`prod_${id}`);
        const pNameLower = String(p.name ?? '').trim().toLowerCase();
        const matchingCmsItem = productTemplatePage
          ? collectionItems.find(
              (ci) =>
                ci.collectionId === productTemplatePage.boundCollectionId &&
                (ci.id === id ||
                  ci.slug === id ||
                  ci.title.trim().toLowerCase() === pNameLower)
            )
          : undefined;

        results.push({
          id,
          title: String(p.name ?? 'Produto'),
          subtitle:
            typeof p.installments === 'string' ? p.installments : undefined,
          category:
            typeof p.badge === 'string' && p.badge ? p.badge : 'Produto',
          price: typeof p.price === 'number' ? p.price : 0,
          imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : undefined,
          href:
            matchingCmsItem && productTemplatePage
              ? productTemplatePage.slug.replace('[slug]', matchingCmsItem.slug)
              : `${page.slug === '/' ? '' : page.slug}/#${block.id}`.replace(
                  '//',
                  '/'
                ),
          collectionItemId: matchingCmsItem?.id,
          kind: 'product',
        });
      }
    }
  }

  return results;
}

export function renderOnyxBlockComponent(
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
        activeLoaders,
        cmsCtx.apiConnections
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

    case 'ProductShowcase': {
      const rawProducts = Array.isArray(props.products)
        ? stripItemStyleKeys(
            props.products as React.ComponentProps<
              typeof OnyxProductShowcase
            >['products']
          )
        : [];
      const addToCartHandler = cmsCtx?.onAddToCart;
      const connectedProducts =
        cmsCtx?.isPreviewMode && addToCartHandler
          ? rawProducts.map((prod) => ({
              ...prod,
              onAddToCart: () =>
                addToCartHandler({
                  id: String(prod.id ?? ''),
                  name: String(prod.name ?? 'Produto'),
                  price: typeof prod.price === 'number' ? prod.price : 0,
                  imageUrl:
                    typeof prod.imageUrl === 'string' ? prod.imageUrl : '',
                }),
            }))
          : rawProducts;

      const productTemplatePage = cmsCtx?.isPreviewMode
        ? cmsCtx.pages.find(
            (p) =>
              p.kind === 'collection-template' &&
              (p.boundCollectionId === 'col_products' ||
                p.slug.includes('produto'))
          )
        : undefined;

      const handleShowcaseCardClickCapture = (
        e: React.MouseEvent<HTMLDivElement>
      ) => {
        if (!cmsCtx?.isPreviewMode || !productTemplatePage) return;
        const targetEl = e.target as HTMLElement | null;
        if (!targetEl) return;
        // Preserve Add-to-cart button / anchor clicks without navigating away
        if (targetEl.closest('button, a')) return;

        const gridEl = targetEl.closest('.grid');
        if (!gridEl) return;
        const cardEls = Array.from(gridEl.children);
        const cardIdx = cardEls.findIndex((child) => child.contains(targetEl));
        if (cardIdx === -1) return;

        const clickedProd = rawProducts[cardIdx];
        const colItems = cmsCtx.collectionItems.filter(
          (i) => i.collectionId === productTemplatePage.boundCollectionId
        );
        if (colItems.length === 0) return;

        const pId = String(clickedProd?.id ?? '');
        const pName = String(clickedProd?.name ?? '').trim().toLowerCase();
        const matchedItem =
          colItems.find(
            (ci) =>
              ci.id === pId ||
              ci.slug === pId ||
              ci.title.trim().toLowerCase() === pName
          ) ??
          colItems[cardIdx % colItems.length] ??
          colItems[0];

        if (matchedItem) {
          e.preventDefault();
          const targetRoute = productTemplatePage.slug.replace(
            '[slug]',
            matchedItem.slug
          );
          cmsCtx.onNavigatePreview(targetRoute, matchedItem.id);
        }
      };

      const showcaseEl = (
        <OnyxProductShowcase
          title={String(props.title ?? '')}
          subtitle={
            typeof props.subtitle === 'string' ? props.subtitle : undefined
          }
          products={connectedProducts}
          className={
            typeof props.className === 'string' ? props.className : undefined
          }
        />
      );

      if (cmsCtx?.isPreviewMode && productTemplatePage) {
        return (
          <div
            onClickCapture={handleShowcaseCardClickCapture}
            className="[&_.grid>*]:cursor-pointer"
          >
            {showcaseEl}
          </div>
        );
      }
      return showcaseEl;
    }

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
          categories={
            Array.isArray(props.categories)
              ? stripItemStyleKeys(
                  props.categories as React.ComponentProps<
                    typeof OnyxCategoryGrid
                  >['categories']
                )
              : []
          }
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
            Array.isArray(props.testimonials)
              ? stripItemStyleKeys(
                  props.testimonials as React.ComponentProps<
                    typeof OnyxTestimonialCarousel
                  >['testimonials']
                )
              : []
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

    case 'NewsletterBlock': {
      const nlEl = (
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

      if (cmsCtx?.isPreviewMode && cmsCtx.onSubmitLead) {
        return (
          <div
            onSubmitCapture={(e) => {
              const form = e.target as HTMLFormElement | null;
              const emailInput = form?.querySelector<HTMLInputElement>(
                'input[type="email"], input'
              );
              const val = emailInput?.value.trim() ?? '';
              if (val && val.includes('@')) {
                void cmsCtx.onSubmitLead?.({
                  formName: String(props.title ?? 'Newsletter'),
                  fields: { email: val },
                  webhookStatus: 'skipped',
                });
              }
            }}
          >
            {nlEl}
          </div>
        );
      }
      return nlEl;
    }

    case 'FeatureGrid': {
      const rawFeatures = Array.isArray(props.features) ? props.features : [];
      const resolvedFeatures = rawFeatures.map((feat, idx) => {
        const rec = (
          typeof feat === 'object' && feat !== null ? feat : {}
        ) as Record<string, unknown>;
        const ResolvedIcon = getIconByName(rec.icon);
        return {
          id: typeof rec.id === 'string' && rec.id ? rec.id : `feat-${idx}`,
          icon: ResolvedIcon,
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
          imageRadius={
            typeof props.imageRadius === 'string' && props.imageRadius
              ? props.imageRadius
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
          imageRadius={
            typeof props.imageRadius === 'string' && props.imageRadius
              ? props.imageRadius
              : undefined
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

    case 'LayoutContainer':
      return (
        <LayoutContainerBlock
          rawProps={props}
          blockId={block.id}
          isPreviewMode={Boolean(cmsCtx?.isPreviewMode)}
          onNavigatePreview={
            cmsCtx?.isPreviewMode
              ? (href) => cmsCtx.onNavigatePreview(href)
              : undefined
          }
          activeBreakpoint={cmsCtx?.activeBreakpoint}
          activeLayoutNodeId={cmsCtx?.activeLayoutNodeId}
          canvasSimulateState={cmsCtx?.canvasSimulateState}
          draggingPaletteItem={cmsCtx?.draggingPaletteItem}
          onClearDraggingPaletteItem={cmsCtx?.onClearDraggingPaletteItem}
          renderEmbeddedBlock={(embeddedType, embeddedProps) => {
            if (!embeddedType || embeddedType === 'LayoutContainer') return null;
            return renderOnyxBlockComponent(
              {
                id: `${block.id}_embedded`,
                type: embeddedType,
                props: embeddedProps,
              },
              cmsCtx
            );
          }}
          useExternalOverlay={cmsCtx?.useExternalLayoutOverlay}
          onSelectLayoutNode={cmsCtx?.onSelectLayoutNode}
          onLayoutPropsChange={
            cmsCtx?.onLayoutBlockPropsChange
              ? (next) => cmsCtx.onLayoutBlockPropsChange!(block.id, next)
              : undefined
          }
          onInlineEditingChange={cmsCtx?.onLayoutInlineEditingChange}
          inlineEditNodeRequest={cmsCtx?.inlineEditNodeRequest}
          onNodeContextMenu={cmsCtx?.onNodeContextMenu}
        />
      );

    case 'ProductDetail':
      return (
        <ProductDetailBlock
          rawProps={props}
          activeItem={cmsCtx?.activeTemplateItem ?? null}
          isPreviewMode={Boolean(cmsCtx?.isPreviewMode)}
          onNavigatePreview={
            cmsCtx?.isPreviewMode
              ? (href) => cmsCtx.onNavigatePreview(href)
              : undefined
          }
        />
      );

    case 'FormBuilder':
      return (
        <FormBuilderBlock
          rawProps={props}
          isPreviewMode={Boolean(cmsCtx?.isPreviewMode)}
          apiConnections={cmsCtx?.apiConnections}
          onSubmitLead={cmsCtx?.onSubmitLead}
        />
      );

    default: {
      const pluginBlock = getPluginBlockRegistration(block.type);
      const pluginOwner = getPluginOwnerForBlockType(block.type);
      const isPluginEnabled =
        !cmsCtx?.enabledPluginIds ||
        !pluginOwner ||
        cmsCtx.enabledPluginIds.includes(pluginOwner.id);

      if (pluginBlock && isPluginEnabled) {
        return <>{pluginBlock.render(props)}</>;
      }

      if (cmsCtx?.isPreviewMode) {
        return null;
      }

      return (
        <div className="my-4 p-5 text-center text-xs rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
          {pluginOwner && !isPluginEnabled ? (
            <span>
              Bloco do plugin <strong>{pluginOwner.name}</strong> (desativado no Hub de Plugins). Ative o plugin para renderizá-lo.
            </span>
          ) : (
            <span>
              Plugin ou bloco personalizado não encontrado: <strong>{String(block.type)}</strong>
            </span>
          )}
        </div>
      );
    }
  }
}
