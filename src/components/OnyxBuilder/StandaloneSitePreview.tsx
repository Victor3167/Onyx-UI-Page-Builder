import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dices, FlaskConical, RefreshCw, X } from 'lucide-react';
import {
  CMS_PREVIEW_SYNC_CHANNEL,
  CMS_PREVIEW_SYNC_STORAGE_KEY,
  LocalCmsRepository,
} from './cms/localRepository';
import { createSeedCmsProject } from './cms/seedData';
import type { CmsLead, CmsPage, CmsProjectData, PreviewSource } from './cms/types';
import { normalizePageSlug } from './cms/types';
import { generateBuilderId, type PreviewVariantMode } from './store/types';
import type { FormBuilderSubmitPayload } from './forms/FormBuilderBlock';
import { buildSectionStyleDescriptor, buildSiteThemeCssVars } from './utils/sectionStyling';
import {
  collectThemeGoogleFonts,
  syncGoogleFontsInDocumentHead,
} from './utils/googleFontsLoader';
import { AnimatedSectionWrapper } from './AnimatedSectionWrapper';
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
import {
  buildRestLoaderCacheKey,
  fetchRestApiLoader,
} from './loaders/loaderEngine';
import type { RestApiLoaderConfig, RestLoaderCacheEntry } from './loaders/types';
import { useRegisteredPlugins } from './plugins/pluginRegistry';
import './plugins/builtinPlugins';
import { syncCustomPluginsRegistry } from './plugins/customPluginEngine';
import {
  injectCustomHtmlScripts,
  scopeCustomCssToCanvas,
} from './plugins/customCodeUtils';

export interface ParsedPreviewLocation {
  pageSlug: string;
  source: PreviewSource;
  itemId: string;
}

export function buildStandalonePreviewUrl(params: {
  pageSlug: string;
  source?: PreviewSource;
  itemId?: string;
}): string {
  const qs = new URLSearchParams();
  qs.set('preview', 'true');
  if (params.pageSlug) qs.set('page', params.pageSlug);
  qs.set('source', params.source ?? 'draft');
  if (params.itemId) qs.set('item', params.itemId);
  return `/?${qs.toString()}`;
}

export function parseStandalonePreviewUrl(search: string): ParsedPreviewLocation {
  const qs = new URLSearchParams(search);
  const rawPage = qs.get('page') || '/';
  const rawSource = qs.get('source') === 'published' ? 'published' : 'draft';
  const itemId = qs.get('item') || '';
  return {
    pageSlug: rawPage.startsWith('/') ? rawPage : `/${rawPage}`,
    source: rawSource,
    itemId,
  };
}

function resolvePageFromProject(
  project: CmsProjectData,
  slugOrRoute: string,
  explicitItemId?: string
): { page: CmsPage; itemId: string } {
  const [rawPath] = slugOrRoute.split('#');
  const cleanPath = rawPath === '/' ? '/' : normalizePageSlug(rawPath);

  const exactStatic = project.pages.find(
    (p) => p.slug === cleanPath && p.kind === 'static'
  );
  if (exactStatic) {
    return { page: exactStatic, itemId: '' };
  }

  for (const tplPage of project.pages.filter(
    (p) => p.kind === 'collection-template'
  )) {
    const prefix = tplPage.slug.split('[slug]')[0];
    if (cleanPath.startsWith(prefix)) {
      const slugRemainder = cleanPath
        .slice(prefix.length)
        .replace(/^\/+|\/+$/g, '');
      const matchedItem =
        (explicitItemId
          ? project.collectionItems.find((i) => i.id === explicitItemId)
          : undefined) ??
        project.collectionItems.find(
          (i) =>
            i.collectionId === tplPage.boundCollectionId &&
            i.slug === slugRemainder
        );
      if (matchedItem || cleanPath === tplPage.slug) {
        return { page: tplPage, itemId: matchedItem?.id ?? explicitItemId ?? '' };
      }
    }
  }

  const homePage =
    project.pages.find((p) => p.isHome) ?? project.pages[0];
  return { page: homePage, itemId: '' };
}

function updateDocumentSeoMeta(page: CmsPage): void {
  if (typeof document === 'undefined') return;
  document.title = page.seo.metaTitle || page.title || 'Onyx Site';

  const ensureMeta = (name: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.name = name;
      document.head.appendChild(el);
    }
    el.content = content;
  };

  if (page.seo.metaDescription) {
    ensureMeta('description', page.seo.metaDescription);
  }
  ensureMeta('robots', page.seo.noIndex ? 'noindex, nofollow' : 'index, follow');
}

export interface StandaloneSitePreviewProps {
  repositoryKey?: string;
}

export const StandaloneSitePreview = ({
  repositoryKey = 'default',
}: StandaloneSitePreviewProps) => {
  const registeredPlugins = useRegisteredPlugins();
  const initialLoc = useMemo(
    () =>
      parseStandalonePreviewUrl(
        typeof window !== 'undefined' ? window.location.search : ''
      ),
    []
  );

  const [project, setProject] = useState<CmsProjectData>(() =>
    createSeedCmsProject()
  );
  const [hydrated, setHydrated] = useState(false);
  const [routeSlug, setRouteSlug] = useState(initialLoc.pageSlug);
  const [source, setSource] = useState<PreviewSource>(initialLoc.source);
  const [itemId, setItemId] = useState(initialLoc.itemId);
  const [variantMode, setVariantMode] = useState<PreviewVariantMode>('active');
  const [weightedSeed, setWeightedSeed] = useState(() => Math.random());
  const [pillDismissed, setPillDismissed] = useState(false);
  const [syncPulse, setSyncPulse] = useState(false);
  const [restLoaderCache, setRestLoaderCache] = useState<
    Record<string, RestLoaderCacheEntry>
  >({});
  const registeredCustomPluginIdsRef = useRef<string[]>([]);

  useEffect(() => {
    registeredCustomPluginIdsRef.current = syncCustomPluginsRegistry(
      project.customPlugins ?? [],
      registeredCustomPluginIdsRef.current
    );
  }, [project.customPlugins]);

  const reloadProjectFromStorage = useCallback(async () => {
    try {
      const repo = new LocalCmsRepository(repositoryKey);
      const loaded = await repo.loadProject();
      setProject(loaded);
      setHydrated(true);
      setSyncPulse(true);
      window.setTimeout(() => setSyncPulse(false), 1200);
    } catch {
      setHydrated(true);
    }
  }, [repositoryKey]);

  useEffect(() => {
    void reloadProjectFromStorage();
  }, [reloadProjectFromStorage]);

  // Live sync listener when user edits/saves/publishes in the Studio tab
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new window.BroadcastChannel(CMS_PREVIEW_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === 'leads-updated') return;
        void reloadProjectFromStorage();
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (
        e.key === CMS_PREVIEW_SYNC_STORAGE_KEY ||
        (e.key && e.key.startsWith('onyx-cms:project:'))
      ) {
        void reloadProjectFromStorage();
      }
    };
    window.addEventListener('storage', onStorage);

    const onPopState = () => {
      const parsed = parseStandalonePreviewUrl(window.location.search);
      setRouteSlug(parsed.pageSlug);
      setSource(parsed.source);
      setItemId(parsed.itemId);
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('popstate', onPopState);
    };
  }, [reloadProjectFromStorage]);

  const resolved = useMemo(
    () => resolvePageFromProject(project, routeSlug, itemId),
    [project, routeSlug, itemId]
  );
  const activePage = resolved.page;
  const resolvedItemId = resolved.itemId || itemId;

  useEffect(() => {
    if (hydrated && activePage) {
      updateDocumentSeoMeta(activePage);
    }
  }, [hydrated, activePage]);

  const activeTemplateItem = useMemo(() => {
    if (activePage.kind !== 'collection-template' || !activePage.boundCollectionId) {
      return null;
    }
    const colItems = project.collectionItems.filter(
      (i) => i.collectionId === activePage.boundCollectionId
    );
    return (
      colItems.find((i) => i.id === resolvedItemId) ?? colItems[0] ?? null
    );
  }, [activePage, project.collectionItems, resolvedItemId]);

  const effectiveSource: PreviewSource =
    source === 'published' && activePage.publishedContent !== null
      ? 'published'
      : 'draft';

  const blocks = useMemo(() => {
    const raw =
      effectiveSource === 'published' && activePage.publishedContent
        ? activePage.publishedContent
        : activePage.draftContent;
    return raw.filter((b) => !b.hidden);
  }, [effectiveSource, activePage]);

  // Hydrate REST API loaders present on the page
  useEffect(() => {
    const apiConnections = project.apiConnections ?? [];
    const pending: RestApiLoaderConfig[] = [];
    for (const blk of blocks) {
      if (!blk.loaders) continue;
      for (const binding of Object.values(blk.loaders)) {
        if (binding.sourceType === 'rest-api') pending.push(binding);
      }
    }
    for (const cfg of pending) {
      const key = buildRestLoaderCacheKey(cfg, apiConnections);
      if (restLoaderCache[key]) continue;
      setRestLoaderCache((prev) => ({
        ...prev,
        [key]: { status: 'loading', fetchedAt: Date.now() },
      }));
      void fetchRestApiLoader(cfg, apiConnections).then((res) => {
        setRestLoaderCache((prev) => ({
          ...prev,
          [key]: res.ok
            ? { status: 'success', data: res.data, fetchedAt: Date.now() }
            : { status: 'error', error: res.error, fetchedAt: Date.now() },
        }));
      });
    }
  }, [blocks, restLoaderCache, project.apiConnections]);

  const navigateStandalone = useCallback(
    (href: string, targetItemId?: string) => {
      if (!href) return;
      if (/^https?:\/\//i.test(href)) {
        window.open(href, '_blank', 'noopener,noreferrer');
        return;
      }
      const [rawPath, hashPart] = href.split('#');
      if (rawPath === '' && hashPart) {
        const el = document.getElementById(hashPart);
        el?.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      const nextSlug = rawPath ? normalizePageSlug(rawPath) : activePage.slug;
      const nextUrl = buildStandalonePreviewUrl({
        pageSlug: nextSlug,
        source: effectiveSource,
        itemId: targetItemId,
      });
      window.history.pushState({}, '', nextUrl);
      setRouteSlug(nextSlug);
      setItemId(targetItemId ?? '');

      if (hashPart) {
        window.setTimeout(() => {
          document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activePage.slug, effectiveSource]
  );

  const handleCaptureLead = useCallback(
    async (payload: FormBuilderSubmitPayload) => {
      const lead: CmsLead = {
        id: generateBuilderId('lead'),
        formName: payload.formName,
        sourcePageSlug: activePage.slug,
        sourcePageTitle: activePage.title,
        createdAt: new Date().toISOString(),
        fields: payload.fields,
        webhookStatus: payload.webhookStatus ?? 'skipped',
      };
      try {
        const repo = new LocalCmsRepository(repositoryKey);
        await repo.addLead(lead);
      } catch {
        // Ignore persistence errors in restricted preview frames
      }
    },
    [repositoryKey, activePage.slug, activePage.title]
  );

  const siteTheme = project.siteTheme;
  const siteCssVars = useMemo(() => buildSiteThemeCssVars(siteTheme), [siteTheme]);

  useEffect(() => {
    const fonts = collectThemeGoogleFonts(siteTheme, blocks);
    syncGoogleFontsInDocumentHead(fonts);
  }, [siteTheme, blocks]);

  // Execute Custom Code <head> & </body> scripts ONLY when explicitly enabled in Standalone Preview
  useEffect(() => {
    const isCustomCodeActive = project.enabledPluginIds.includes('custom-code');
    const cfg = project.pluginSettings['custom-code'];
    const allowExec = Boolean(cfg?.executeScriptsInStandalonePreview);
    if (!isCustomCodeActive || !allowExec) return;

    const cleanupHead = injectCustomHtmlScripts(
      String(cfg?.headCode ?? ''),
      'head',
      'onyx-custom-head'
    );
    const cleanupBody = injectCustomHtmlScripts(
      String(cfg?.bodyEndCode ?? ''),
      'body',
      'onyx-custom-body'
    );
    return () => {
      cleanupHead();
      cleanupBody();
    };
  }, [project.enabledPluginIds, project.pluginSettings]);

  const scopedCustomCss =
    project.enabledPluginIds.includes('custom-code') &&
    project.pluginSettings['custom-code']?.customCss
      ? scopeCustomCssToCanvas(
          String(project.pluginSettings['custom-code'].customCss)
        )
      : '';

  const hasBottomLeftWidget =
    (project.enabledPluginIds.includes('whatsapp-widget') &&
      project.pluginSettings['whatsapp-widget']?.position === 'bottom-left') ||
    (project.enabledPluginIds.includes('lgpd-cookies') &&
      project.pluginSettings['lgpd-cookies']?.layout === 'bottom-left-card');

  const topBarPluginWidgets = registeredPlugins
    .filter((p) => project.enabledPluginIds.includes(p.id))
    .flatMap((plugin) =>
      (plugin.scripts ?? [])
        .filter(
          (script) =>
            script.placement === 'top-bar' && Boolean(script.renderWidget)
        )
        .map((script) => {
          const settings = {
            ...plugin.defaultSettings,
            ...project.pluginSettings[plugin.id],
          };
          return (
            <React.Fragment key={`topbar-${plugin.id}-${script.id}`}>
              {script.renderWidget?.({
                isPreviewMode: true,
                isStandalonePreview: true,
                siteThemeMode: siteTheme.mode,
                settings,
                pages: project.pages,
                onNavigate: navigateStandalone,
              })}
            </React.Fragment>
          );
        })
    );

  const floatingPluginWidgets = registeredPlugins
    .filter((p) => project.enabledPluginIds.includes(p.id))
    .flatMap((plugin) =>
      (plugin.scripts ?? [])
        .filter(
          (script) =>
            (script.placement === 'body-end' ||
              script.placement === 'overlay') &&
            Boolean(script.renderWidget)
        )
        .map((script) => {
          const settings = {
            ...plugin.defaultSettings,
            ...project.pluginSettings[plugin.id],
          };
          return (
            <React.Fragment key={`${plugin.id}-${script.id}`}>
              {script.renderWidget?.({
                isPreviewMode: true,
                isStandalonePreview: true,
                siteThemeMode: siteTheme.mode,
                settings,
                placementMode: 'viewport-fixed',
                pages: project.pages,
                onNavigate: navigateStandalone,
                onCaptureLead: handleCaptureLead,
              })}
            </React.Fragment>
          );
        })
    );
  const headerConfig = useMemo(
    () => normalizeGlobalHeaderProps(project.globalHeader.props),
    [project.globalHeader.props]
  );
  const searchableItems = useMemo(
    () =>
      collectSearchableCatalogItems(
        project.pages,
        project.collections,
        project.collectionItems
      ),
    [project.pages, project.collections, project.collectionItems]
  );

  const showHeader = Boolean(
    activePage.layout.showGlobalHeader && project.globalHeader.enabled
  );
  const showFooter = Boolean(
    activePage.layout.showGlobalFooter && project.globalFooter.enabled
  );
  const footerConfig = useMemo(
    () => normalizeGlobalFooterProps(project.globalFooter.props),
    [project.globalFooter.props]
  );
  const hasVariantsOnPage = blocks.some(
    (b) => b.variants && b.variants.length > 1
  );
  const hasPublished = activePage.publishedContent !== null;

  return (
    <StorefrontProvider initialCartItems={headerConfig.demoCartItems}>
      <div
        data-site-theme={siteTheme.mode}
        data-custom-page-bg={
          siteTheme.backgroundType && siteTheme.backgroundType !== 'default'
            ? siteTheme.backgroundType
            : undefined
        }
        className="onyx-page-canvas w-full min-h-screen flex flex-col relative"
        style={siteCssVars}
      >
        {scopedCustomCss && (
          <style id="onyx-custom-global-css">{scopedCustomCss}</style>
        )}
        {topBarPluginWidgets}
        {showHeader && (
          <div className="onyx-global-header w-full">
            <EditableGlobalHeader
              config={headerConfig}
              siteThemeMode={siteTheme.mode}
              isInteractive
              searchableItems={searchableItems}
              onNavigate={navigateStandalone}
            />
          </div>
        )}

        <main className="w-full py-0 flex flex-col gap-0 flex-1">
          <StandaloneBlocksView
            blocks={blocks}
            project={project}
            activeTemplateItem={activeTemplateItem}
            restLoaderCache={restLoaderCache}
            variantMode={variantMode}
            weightedSeed={weightedSeed}
            onNavigate={navigateStandalone}
            onSubmitLead={handleCaptureLead}
          />
        </main>

        {showFooter && (
          <div className="onyx-global-footer w-full">
            <EditableGlobalFooter
              config={footerConfig}
              siteThemeMode={siteTheme.mode}
              isInteractive
              onNavigate={navigateStandalone}
              onNewsletterLead={(email) => {
                void handleCaptureLead({
                  formName: 'Newsletter Footer',
                  fields: { email },
                  webhookStatus: 'skipped',
                });
              }}
            />
          </div>
        )}

        {/* Active Plugin Visual Widgets portaled to document.body for true viewport position: fixed */}
        {floatingPluginWidgets.length > 0 &&
          (typeof document !== 'undefined'
            ? createPortal(floatingPluginWidgets, document.body)
            : floatingPluginWidgets)}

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

        <StandaloneStorefrontNotice />

        {/* Discreet Collapsible Preview Pill (bottom-left, automatically shifts up if bottom-left widget is active) */}
        {!pillDismissed && (
          <div
            className={`fixed ${
              hasBottomLeftWidget ? 'bottom-16' : 'bottom-4'
            } left-4 z-[120] flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-full border shadow-xl backdrop-blur-md text-[11px]`}
            style={{
              backgroundColor:
                siteTheme.mode === 'light'
                  ? 'rgba(255,255,255,0.92)'
                  : 'rgba(17,24,39,0.92)',
              borderColor:
                siteTheme.mode === 'light'
                  ? '#E5E7EB'
                  : 'rgba(255,255,255,0.14)',
              color: siteTheme.mode === 'light' ? '#111827' : '#F4F4F5',
            }}
          >
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/10">
              <button
                type="button"
                onClick={() => {
                  setSource('draft');
                  window.history.replaceState(
                    {},
                    '',
                    buildStandalonePreviewUrl({
                      pageSlug: activePage.slug,
                      source: 'draft',
                      itemId: resolvedItemId || undefined,
                    })
                  );
                }}
                className="px-2 py-0.5 rounded-full font-semibold transition-colors cursor-pointer"
                style={
                  effectiveSource === 'draft'
                    ? { backgroundColor: '#16A34A', color: '#FFFFFF' }
                    : undefined
                }
              >
                Rascunho
              </button>
              <button
                type="button"
                disabled={!hasPublished}
                onClick={() => {
                  setSource('published');
                  window.history.replaceState(
                    {},
                    '',
                    buildStandalonePreviewUrl({
                      pageSlug: activePage.slug,
                      source: 'published',
                      itemId: resolvedItemId || undefined,
                    })
                  );
                }}
                className="px-2 py-0.5 rounded-full font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={
                  effectiveSource === 'published'
                    ? { backgroundColor: '#16A34A', color: '#FFFFFF' }
                    : undefined
                }
              >
                Publicado
              </button>
            </div>

            {hasVariantsOnPage && (
              <div className="flex items-center gap-0.5 pl-1 border-l border-white/15">
                <FlaskConical className="w-3 h-3 text-emerald-500 mx-0.5" />
                {(['active', 'A', 'B', 'weighted'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setVariantMode(m)}
                    className="px-1.5 py-0.5 rounded-full font-semibold cursor-pointer"
                    style={
                      variantMode === m
                        ? { backgroundColor: '#16A34A', color: '#FFFFFF' }
                        : undefined
                    }
                  >
                    {m === 'active'
                      ? 'Ativa'
                      : m === 'weighted'
                      ? '%'
                      : m}
                  </button>
                ))}
                {variantMode === 'weighted' && (
                  <button
                    type="button"
                    onClick={() => setWeightedSeed(Math.random())}
                    className="p-0.5 hover:opacity-75 cursor-pointer"
                    title="Re-sortear variantes"
                  >
                    <Dices className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => void reloadProjectFromStorage()}
              className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              title="Recarregar alterações do Editor"
            >
              <RefreshCw
                className={`w-3 h-3 ${syncPulse ? 'text-emerald-500 animate-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setPillDismissed(true)}
              className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              title="Ocultar barra de preview"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </StorefrontProvider>
  );
};

const StandaloneStorefrontNotice = () => {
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

const StandaloneBlocksView = ({
  blocks,
  project,
  activeTemplateItem,
  restLoaderCache,
  variantMode,
  weightedSeed,
  onNavigate,
  onSubmitLead,
}: {
  blocks: CmsPage['draftContent'];
  project: CmsProjectData;
  activeTemplateItem: CmsProjectData['collectionItems'][number] | null;
  restLoaderCache: Record<string, RestLoaderCacheEntry>;
  variantMode: PreviewVariantMode;
  weightedSeed: number;
  onNavigate: (href: string, itemId?: string) => void;
  onSubmitLead: (payload: FormBuilderSubmitPayload) => void | Promise<void>;
}) => {
  const storefront = useOptionalStorefront();

  const renderCtx: RenderBlockContext = {
    collections: project.collections,
    collectionItems: project.collectionItems,
    pages: project.pages,
    activeTemplateItem,
    isPreviewMode: true,
    onNavigatePreview: onNavigate,
    restLoaderCache,
    apiConnections: project.apiConnections,
    enabledPluginIds: project.enabledPluginIds,
    previewVariantMode: variantMode,
    previewWeightedSeed: weightedSeed,
    onAddToCart: storefront?.addToCart,
    onSubmitLead,
  };

  if (blocks.length === 0) {
    return (
      <div className="py-24 text-center opacity-60 text-sm">
        Esta página ainda não possui seções visíveis.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0 w-full">
      {blocks.map((block) => {
        const desc = buildSectionStyleDescriptor(block);
        const isEdgeToEdge = desc.isEdgeToEdge;
        const isFullLine = desc.backgroundWidth === 'full-line';
        const scopedCss = [
          desc.itemImageRadiusCss,
          desc.responsiveMediaCss,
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
            className={`${
              isEdgeToEdge
                ? 'w-full'
                : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8'
            } ${desc.responsiveVisibilityClass}`.trim()}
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
                {renderOnyxBlockComponent(block, renderCtx)}
              </div>
            </div>
          </AnimatedSectionWrapper>
        );
      })}
    </div>
  );
};
