import type {
  ApiConnection,
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
  CustomPluginDefinition,
  GlobalLayoutSlot,
} from '../cms/types';
import { joinBaseAndPath } from '../cms/apiConnectionUtils';
import { scopeCustomCssToCanvas } from '../plugins/customCodeUtils';
import { interpolateCustomPluginHtml } from '../plugins/customPluginEngine';
import {
  normalizeGlobalHeaderProps,
  type EditableHeaderConfig,
} from '../header/headerTypes';
import {
  normalizeGlobalFooterProps,
  type EditableFooterConfig,
} from '../footer/footerTypes';
import {
  normalizeLayoutContainerProps,
  resolveVideoEmbedUrl,
  sanitizeEmbedHtml,
  type AtomicElement,
} from '../layout/layoutTypes';
import {
  buildCanvasRootFromColumns,
  walkCanvasNodes,
  type CanvasNode,
} from '../layout/canvas/canvasTypes';
import {
  frameNodeStyle,
  leafNodeStyle,
} from '../layout/canvas/canvasNodeStyles';
import { resolveProductDetailData } from '../ecommerce/productDetailTypes';
import { normalizeFormBuilderProps } from '../forms/formTypes';
import type { BuilderBlock, SiteThemeTokens } from '../store/types';
import {
  buildInteractiveStateCss,
  buildSectionStyleDescriptor,
  buildSiteThemeCssVars,
} from '../utils/sectionStyling';
import {
  canvasNodeToTailwindClasses,
  wrapperStyleToTailwindClasses,
} from '../utils/tailwindMapper';
import { getAnimationVariants } from '../AnimatedSectionWrapper';
import {
  buildGoogleFontsStylesheetUrl,
  collectThemeGoogleFonts,
} from '../utils/googleFontsLoader';

export interface ActivePluginScriptExport {
  pluginId: string;
  id: string;
  name: string;
  placement: 'head' | 'body-end';
  code: string;
}

export interface ExportGeneratorOptions {
  page: CmsPage;
  blocks: BuilderBlock[];
  globalHeader: GlobalLayoutSlot;
  globalFooter: GlobalLayoutSlot;
  siteTheme: SiteThemeTokens;
  activeScripts: ActivePluginScriptExport[];
  collections: CmsCollection[];
  collectionItems: CmsCollectionItem[];
  apiConnections?: readonly ApiConnection[];
  customPlugins?: readonly CustomPluginDefinition[];
  customCss?: string;
}

const CORE_ONYX_COMPONENT_MAP: Record<string, string> = {
  HeroBanner: 'OnyxHeroBanner',
  ProductShowcase: 'OnyxProductShowcase',
  CategoryGrid: 'OnyxCategoryGrid',
  PromoBanner: 'OnyxPromoBanner',
  TestimonialCarousel: 'OnyxTestimonialCarousel',
  NewsletterBlock: 'OnyxNewsletterBlock',
  FeatureGrid: 'OnyxFeatureGrid',
  CountdownTimer: 'OnyxCountdownTimer',
  MarqueeBanner: 'OnyxMarqueeBanner',
  BrandSlider: 'OnyxBrandSlider',
};

function toPascalComponentName(title: string): string {
  const cleaned = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return cleaned ? `${cleaned}Page` : 'GeneratedOnyxPage';
}

function serializePropValue(val: unknown): string {
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'number' || typeof val === 'boolean') return `{${val}}`;
  return `{${JSON.stringify(val, null, 2).replace(/\n/g, '\n        ')}}`;
}

function serializeFeatureGridProps(
  props: Record<string, unknown>,
  lucideIcons: Set<string>
): string {
  const entries: string[] = [];
  for (const [key, val] of Object.entries(props)) {
    if (val === undefined) continue;
    if (key === 'features' && Array.isArray(val)) {
      const itemsStr = val
        .map((item) => {
          const rec = (
            typeof item === 'object' && item !== null ? item : {}
          ) as Record<string, unknown>;
          const iconName =
            typeof rec.icon === 'string' && /^[A-Z][a-zA-Z0-9]*$/.test(rec.icon)
              ? rec.icon
              : 'Sparkles';
          lucideIcons.add(iconName);
          return `{ id: ${JSON.stringify(rec.id ?? 'feat')}, icon: ${iconName}, title: ${JSON.stringify(
            rec.title ?? ''
          )}, description: ${JSON.stringify(rec.description ?? '')} }`;
        })
        .join(',\n          ');
      entries.push(`        features={[\n          ${itemsStr}\n        ]}`);
    } else {
      entries.push(`        ${key}=${serializePropValue(val)}`);
    }
  }
  return entries.join('\n');
}

function renderPricingTableTsx(props: Record<string, unknown>): string {
  const title = String(props.title ?? 'Planos');
  const subtitle = typeof props.subtitle === 'string' ? props.subtitle : '';
  const plans = Array.isArray(props.plans)
    ? (props.plans as Array<Record<string, unknown>>)
    : [];

  return `      <section className="w-full py-12 flex flex-col gap-10">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">${title}</h2>
          ${subtitle ? `<p className="mt-2 opacity-75">${subtitle}</p>` : ''}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {${JSON.stringify(plans)}.map((plan, idx) => (
            <div key={plan.id ?? idx} className="flex flex-col p-6 rounded-2xl border border-zinc-200 dark:border-white/10">
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <p className="text-xs opacity-75 mt-1">{plan.description}</p>
              <div className="mt-4 mb-5 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold">{plan.price}</span>
                <span className="text-xs opacity-60">{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-6 flex-1 text-xs">
                {String(plan.featuresText ?? '').split('\\n').filter(Boolean).map((feat, fIdx) => (
                  <li key={fIdx}>✓ {feat}</li>
                ))}
              </ul>
              <button className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-emerald-600 text-white">
                {plan.ctaText ?? 'Começar'}
              </button>
            </div>
          ))}
        </div>
      </section>`;
}

function renderFaqAccordionTsx(props: Record<string, unknown>): string {
  const title = String(props.title ?? 'Perguntas Frequentes');
  const subtitle = typeof props.subtitle === 'string' ? props.subtitle : '';
  const items = Array.isArray(props.items)
    ? (props.items as Array<Record<string, unknown>>)
    : [];

  return `      <section className="w-full py-12 max-w-3xl mx-auto flex flex-col gap-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">${title}</h2>
          ${subtitle ? `<p className="mt-2 opacity-75">${subtitle}</p>` : ''}
        </div>
        <div className="flex flex-col gap-3">
          {${JSON.stringify(items)}.map((item, idx) => (
            <details key={item.id ?? idx} className="rounded-xl border border-zinc-200 dark:border-white/10 p-4">
              <summary className="text-sm font-semibold cursor-pointer">{item.question}</summary>
              <p className="mt-2 text-sm opacity-75">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>`;
}

function renderCollectionListTsx(
  props: Record<string, unknown>,
  collections: readonly CmsCollection[],
  collectionItems: readonly CmsCollectionItem[]
): string {
  const collectionId = String(props.collectionId ?? '');
  const col = collections.find((c) => c.id === collectionId);
  const items = collectionItems
    .filter((i) => i.collectionId === collectionId && i.status === 'published')
    .slice(0, typeof props.limit === 'number' ? props.limit : 6)
    .map((i) => ({ id: i.id, title: i.title, slug: i.slug, ...i.data }));

  return `      {/* Coleção CMS vinculada: ${col?.name ?? collectionId} */}
      <section className="w-full py-10 flex flex-col gap-6">
        <h2 className="text-3xl font-bold tracking-tight">${String(props.title ?? col?.name ?? 'Coleção')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-${typeof props.columns === 'number' ? props.columns : 3} gap-6">
          {${JSON.stringify(items)}.map((item) => (
            <article key={item.id} className="p-5 rounded-2xl border border-zinc-200 dark:border-white/10 flex flex-col gap-2">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="text-xs font-mono opacity-60">/{item.slug}</p>
            </article>
          ))}
        </div>
      </section>`;
}

function renderCollectionDetailTsx(props: Record<string, unknown>): string {
  return `      {/* Template Dinâmico de Item da Coleção */}
      <article className="w-full py-10 max-w-4xl mx-auto flex flex-col gap-4">
        <a href=${JSON.stringify(props.backButtonHref ?? '/blog')} className="text-xs font-semibold text-emerald-600">
          ← ${String(props.backButtonLabel ?? 'Voltar')}
        </a>
        <h1 className="text-4xl font-extrabold tracking-tight">{/* item.title */}</h1>
      </article>`;
}

function renderProductDetailTsx(
  props: Record<string, unknown>,
  collectionItems: readonly CmsCollectionItem[]
): string {
  const sampleItem =
    collectionItems.find((i) => i.collectionId === 'col_products') ?? null;
  const data = resolveProductDetailData(props, sampleItem);

  return `<section className="w-full py-8 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10">
            <img src=${JSON.stringify(data.images[0])} alt=${JSON.stringify(data.name)} className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-2">
            {${JSON.stringify(data.images)}.map((imgUrl, idx) => (
              <img key={idx} src={imgUrl} alt="" className="w-16 h-16 rounded-lg object-cover border border-white/10" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 flex flex-col gap-4">
          <span className="text-xs font-semibold text-emerald-500">${data.category}</span>
          <h1 className="text-3xl font-extrabold tracking-tight">${data.name}</h1>
          <p className="text-sm opacity-80">${data.shortDescription}</p>
          <div className="text-3xl font-black text-emerald-500">R$ ${data.price.toFixed(2).replace('.', ',')}</div>
          <div className="flex flex-wrap gap-2">
            {${JSON.stringify(data.sizes)}.map((s) => (
              <span key={s.label} className="px-3 py-1.5 rounded-lg border text-xs font-semibold">{s.label}</span>
            ))}
          </div>
          <button type="button" className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white">
            ${String(props.addToCartLabel ?? 'Adicionar ao Carrinho')}
          </button>
        </div>
      </section>`;
}

function renderFormBuilderTsx(props: Record<string, unknown>): string {
  const cfg = normalizeFormBuilderProps(props);
  return `<section className="w-full py-10 max-w-2xl mx-auto flex flex-col gap-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">${cfg.title}</h2>
          ${cfg.subtitle ? `<p className="mt-2 text-sm opacity-75">${cfg.subtitle}</p>` : ''}
        </div>
        <form className="p-6 rounded-2xl border border-zinc-200 dark:border-white/10 flex flex-col gap-4">
          {${JSON.stringify(cfg.fields)}.map((field) => (
            <div key={field.id} className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">{field.label}{field.required ? ' *' : ''}</label>
              {field.type === 'textarea' ? (
                <textarea name={field.name} required={field.required} placeholder={field.placeholder} rows={4} className="px-3.5 py-2.5 rounded-xl border bg-transparent text-sm" />
              ) : field.type === 'select' ? (
                <select name={field.name} required={field.required} className="px-3.5 py-2.5 rounded-xl border bg-transparent text-sm">
                  {(field.options ?? []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : field.type === 'checkbox' ? (
                <input type="checkbox" name={field.name} required={field.required} />
              ) : (
                <input type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'} name={field.name} required={field.required} placeholder={field.placeholder} className="px-3.5 py-2.5 rounded-xl border bg-transparent text-sm" />
              )}
            </div>
          ))}
          <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold text-white" style={{ backgroundColor: 'var(--site-primary, #16A34A)' }}>
            ${cfg.submitLabel}
          </button>
        </form>
      </section>`;
}

function renderAtomicElementTsx(
  el: AtomicElement,
  renderEmbeddedBlockTsx?: (
    blockType: string,
    props: Record<string, unknown>
  ) => string
): string {
  switch (el.type) {
    case 'heading': {
      const sizeMap: Record<string, string> = {
        sm: 'text-lg sm:text-xl font-bold',
        md: 'text-xl sm:text-2xl font-bold',
        lg: 'text-2xl sm:text-3xl font-extrabold',
        xl: 'text-3xl sm:text-4xl font-extrabold',
        '2xl': 'text-4xl sm:text-5xl font-black',
      };
      const cls = `${sizeMap[el.fontSize] ?? sizeMap.xl} text-${el.align} tracking-tight leading-tight`;
      const styleAttr = el.color ? ` style={{ color: ${JSON.stringify(el.color)} }}` : '';
      return `<${el.tag}${styleAttr} className=${JSON.stringify(cls)}>${el.text}</${el.tag}>`;
    }
    case 'paragraph': {
      const sizeMap: Record<string, string> = {
        xs: 'text-xs leading-relaxed',
        sm: 'text-sm leading-relaxed',
        md: 'text-base leading-relaxed',
        lg: 'text-lg leading-relaxed',
      };
      const cls = `${sizeMap[el.fontSize] ?? sizeMap.md} text-${el.align} whitespace-pre-line opacity-85`;
      const styleAttr = el.color ? ` style={{ color: ${JSON.stringify(el.color)} }}` : '';
      return `<p${styleAttr} className=${JSON.stringify(cls)}>${el.text}</p>`;
    }
    case 'button': {
      const alignMap: Record<string, string> = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end',
      };
      const radius = el.borderRadius || 'var(--site-radius-button, 10px)';
      const variantStyle =
        el.variant === 'primary'
          ? `{ backgroundColor: 'var(--site-primary, #16A34A)', color: 'var(--site-primary-contrast, #FFFFFF)', borderRadius: ${JSON.stringify(radius)} }`
          : el.variant === 'outline'
          ? `{ border: '1px solid var(--site-primary, #16A34A)', color: 'var(--site-primary, #16A34A)', borderRadius: ${JSON.stringify(radius)} }`
          : `{ borderRadius: ${JSON.stringify(radius)} }`;
      return `<div className=${JSON.stringify(`flex w-full ${alignMap[el.align] ?? 'justify-start'}`)}>
              <a href=${JSON.stringify(el.href || '/')} className=${JSON.stringify(
                `inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold${
                  el.fullWidth ? ' w-full' : ''
                }`
              )} style={${variantStyle}}>${el.label}</a>
            </div>`;
    }
    case 'image': {
      const ratioMap: Record<string, string> = {
        auto: '',
        '16/9': 'aspect-video',
        '4/3': 'aspect-[4/3]',
        '1/1': 'aspect-square',
        '3/4': 'aspect-[3/4]',
      };
      const ratio = ratioMap[el.aspectRatio] ?? '';
      const radius = el.borderRadius || 'var(--site-radius-image, 12px)';
      return `<div className=${JSON.stringify(`w-full overflow-hidden ${ratio}`.trim())} style={{ borderRadius: ${JSON.stringify(radius)} }}>
              <img src=${JSON.stringify(el.src)} alt=${JSON.stringify(el.alt || '')} className=${JSON.stringify(
                `w-full ${ratio ? 'h-full' : 'h-auto'} ${el.objectFit === 'contain' ? 'object-contain' : 'object-cover'}`
              )} style={{ borderRadius: ${JSON.stringify(radius)} }} />
            </div>`;
    }
    case 'video': {
      const embedUrl = resolveVideoEmbedUrl(el.url);
      const radius = el.borderRadius || 'var(--site-radius-image, 12px)';
      if (!embedUrl) {
        return `{/* Vídeo sem URL válida do YouTube/Vimeo */}`;
      }
      return `<div className="w-full aspect-video overflow-hidden bg-black" style={{ borderRadius: ${JSON.stringify(radius)} }}>
              <iframe src=${JSON.stringify(embedUrl)} title=${JSON.stringify(
        el.title || 'Vídeo'
      )} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            </div>`;
    }
    case 'divider':
      return `<div style={{ paddingTop: ${JSON.stringify(`${el.spacingY}px`)}, paddingBottom: ${JSON.stringify(`${el.spacingY}px`)} }}>
              <hr className="border-0 w-full" style={{ height: ${JSON.stringify(`${el.thickness}px`)}, backgroundColor: ${JSON.stringify(
        el.color || 'rgba(148, 163, 184, 0.35)'
      )} }} />
            </div>`;
    case 'spacer':
      return `<div style={{ height: ${JSON.stringify(`${el.heightPx}px`)} }} aria-hidden="true" />`;
    case 'embed': {
      const cleanHtml = sanitizeEmbedHtml(el.html);
      const heightStyle =
        typeof el.heightPx === 'number' && el.heightPx > 0
          ? ` style={{ minHeight: ${JSON.stringify(`${el.heightPx}px`)} }}`
          : '';
      return `<div className="w-full overflow-hidden"${heightStyle} dangerouslySetInnerHTML={{ __html: ${JSON.stringify(cleanHtml)} }} />`;
    }
    case 'embedded-block': {
      if (el.embeddedBlockType === 'LayoutContainer') {
        return `{/* Bloco LayoutContainer aninhado bloqueado */}`;
      }
      if (renderEmbeddedBlockTsx) {
        return renderEmbeddedBlockTsx(el.embeddedBlockType, el.embeddedProps);
      }
      return `{/* Bloco incorporado: ${el.embeddedBlockType} */}`;
    }
  }
}

function serializeInlineStyleObj(styleObj: Record<string, unknown>): string {
  const entries = Object.entries(styleObj).filter(
    ([, val]) => val !== undefined && val !== ''
  );
  if (entries.length === 0) return '';
  const pairs = entries
    .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
    .join(', ');
  return ` style={{ ${pairs} }}`;
}

function renderCanvasNodeTsx(
  node: CanvasNode,
  isRoot: boolean,
  stackOnMobile: boolean,
  indent = '        ',
  renderEmbeddedBlockTsx?: (
    blockType: string,
    props: Record<string, unknown>
  ) => string
): string {
  const clsTokens = canvasNodeToTailwindClasses(node);
  if (isRoot && stackOnMobile) {
    clsTokens.push('max-md:!grid-cols-1');
  }
  const className = clsTokens.join(' ');

  if (node.kind === 'leaf') {
    const styleAttr = serializeInlineStyleObj(
      leafNodeStyle(node) as Record<string, unknown>
    );
    return `${indent}<div data-canvas-node-id=${JSON.stringify(node.id)} className=${JSON.stringify(
      className
    )}${styleAttr}>
${indent}  ${renderAtomicElementTsx(node.element, renderEmbeddedBlockTsx)}
${indent}</div>`;
  }

  const styleAttr = serializeInlineStyleObj(
    frameNodeStyle(node) as Record<string, unknown>
  );
  const rootAttr = isRoot ? ' data-layout-grid="true"' : '';
  const childrenMarkup = node.children
    .map((child) =>
      renderCanvasNodeTsx(
        child,
        false,
        stackOnMobile,
        `${indent}  `,
        renderEmbeddedBlockTsx
      )
    )
    .join('\n');

  return `${indent}<div data-canvas-node-id=${JSON.stringify(
    node.id
  )}${rootAttr} className=${JSON.stringify(className)}${styleAttr}>
${childrenMarkup}
${indent}</div>`;
}

function renderLayoutContainerTsx(
  props: Record<string, unknown>,
  renderEmbeddedBlockTsx?: (
    blockType: string,
    props: Record<string, unknown>
  ) => string
): string {
  const cfg = normalizeLayoutContainerProps(props);
  const canvasRoot = cfg.canvasRoot ?? buildCanvasRootFromColumns(cfg);
  const maxWidthClassMap: Record<string, string> = {
    full: 'w-full',
    '7xl': 'max-w-7xl mx-auto w-full',
    '6xl': 'max-w-6xl mx-auto w-full',
    '5xl': 'max-w-5xl mx-auto w-full',
    '4xl': 'max-w-4xl mx-auto w-full',
  };

  let containsEmbedded = false;
  const nodeStateRules: string[] = [];
  walkCanvasNodes(canvasRoot, ({ node }) => {
    if (node.kind === 'leaf' && node.element.type === 'embedded-block') {
      containsEmbedded = true;
    }
    const safeId = node.id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeId) return;
    const css = buildInteractiveStateCss(
      `[data-canvas-node-id="${safeId}"]`,
      node.style?.interactiveStates
    );
    if (css) nodeStateRules.push(css);
  });

  const styleTag =
    nodeStateRules.length > 0
      ? `\n        <style>{${JSON.stringify(nodeStateRules.join('\n'))}}</style>`
      : '';
  const rootMarkup = renderCanvasNodeTsx(
    canvasRoot,
    true,
    cfg.stackOnMobile,
    '        ',
    renderEmbeddedBlockTsx
  );

  return `<section className=${JSON.stringify(
    `relative ${containsEmbedded ? 'py-0' : 'py-6'} ${maxWidthClassMap[cfg.maxWidth] ?? 'w-full'}`
  )}>${styleTag}
${rootMarkup}
      </section>`;
}

function serializeSectionStyleAttrs(block: BuilderBlock): {
  outerClass: string;
  innerWrapClass: string;
  attrs: string;
  scopedStyleTag: string;
} {
  const desc = buildSectionStyleDescriptor(block);
  const isEdgeToEdge = desc.isEdgeToEdge;
  const isFullLine = desc.backgroundWidth === 'full-line';
  const baseOuterClass = isEdgeToEdge
    ? 'w-full'
    : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8';
  const outerClass = `${baseOuterClass} ${desc.responsiveVisibilityClass}`.trim();

  const visTokens = new Set(desc.responsiveVisibilityClass.split(' ').filter(Boolean));
  const wrapperTwClasses = wrapperStyleToTailwindClasses(block.wrapperStyle).filter(
    (cls) => !visTokens.has(cls)
  );
  const scopeClassParts = [
    'onyx-block-scope',
    'w-full',
    isFullLine
      ? 'onyx-section-full-line'
      : isEdgeToEdge
      ? 'onyx-section-full-bleed'
      : 'rounded-xl',
    ...wrapperTwClasses,
  ];
  if (desc.customClassName) {
    for (const token of desc.customClassName.split(' ')) {
      if (token && !scopeClassParts.includes(token)) {
        scopeClassParts.push(token);
      }
    }
  }

  const attrParts: string[] = [
    `data-block-id=${JSON.stringify(block.id)}`,
    `className=${JSON.stringify(scopeClassParts.join(' '))}`,
  ];

  if (block.wrapperStyle?.anchorId) {
    attrParts.unshift(`id=${JSON.stringify(block.wrapperStyle.anchorId)}`);
  }
  if (desc.hasCustomBg) {
    attrParts.push('data-custom-bg="true"');
    attrParts.push(`data-custom-bg-type=${JSON.stringify(desc.backgroundType)}`);
  }
  if (desc.resolvedTone) {
    attrParts.push(`data-section-tone=${JSON.stringify(desc.resolvedTone)}`);
  }
  if (desc.hasCustomTextColor) {
    attrParts.push('data-custom-text-color="true"');
  }
  if (desc.hasCustomSubtextColor) {
    attrParts.push('data-custom-subtext-color="true"');
  }
  if (desc.hasCustomIconColor) {
    attrParts.push('data-custom-icon-color="true"');
  }
  if (desc.hasCustomIconBgColor) {
    attrParts.push('data-custom-icon-bg="true"');
  }
  for (const [dataKey, dataVal] of Object.entries(desc.sectionDataAttrs)) {
    if (dataVal !== undefined) {
      attrParts.push(`${dataKey}=${JSON.stringify(dataVal)}`);
    }
  }

  const styleEntries = Object.entries(desc.outerStyle).filter(
    ([, val]) => val !== undefined && val !== ''
  );
  if (styleEntries.length > 0) {
    const styleObjStr = styleEntries
      .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(', ');
    attrParts.push(`style={{ ${styleObjStr} }}`);
  }

  const combinedScopedCss = [
    desc.itemImageRadiusCss,
    desc.responsiveMediaCss,
    desc.interactiveStateCss,
  ]
    .filter(Boolean)
    .join('\n');
  const scopedStyleTag = combinedScopedCss
    ? `          <style>{${JSON.stringify(combinedScopedCss)}}</style>\n`
    : '';

  return {
    outerClass,
    innerWrapClass: desc.innerContainerClass,
    attrs: attrParts.join(' '),
    scopedStyleTag,
  };
}

function wrapSectionJsx(block: BuilderBlock, innerJsx: string, loaderComment: string): string {
  const meta = serializeSectionStyleAttrs(block);
  const animSpec = getAnimationVariants(block.wrapperStyle?.entranceAnimation);
  const sectionDiv = `        <div ${meta.attrs}>
${meta.scopedStyleTag}          <div className=${JSON.stringify(meta.innerWrapClass)}>
${innerJsx
  .split('\n')
  .map((line) => `            ${line}`)
  .join('\n')}
          </div>
        </div>`;

  if (!animSpec) {
    return `${loaderComment}      <div className=${JSON.stringify(meta.outerClass)}>
${sectionDiv}
      </div>`;
  }

  const dur = Math.max(0.1, Math.min(3, (block.wrapperStyle?.animationDurationMs ?? 500) / 1000));
  const delay = Math.max(0, Math.min(3, (block.wrapperStyle?.animationDelayMs ?? 0) / 1000));
  return `${loaderComment}      <motion.div
        className=${JSON.stringify(meta.outerClass)}
        style={{ overflowX: 'clip' }}
        initial={${JSON.stringify(animSpec.initial)}}
        whileInView={${JSON.stringify(animSpec.visible)}}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: ${dur}, delay: ${delay}, ease: 'easeOut' }}
      >
${sectionDiv}
      </motion.div>`;
}

function renderLocalSiteHeaderComponent(
  cfg: EditableHeaderConfig,
  isLight: boolean
): string {
  const headerBg = cfg.backgroundColor || (isLight ? '#FFFFFF' : '#09090B');
  const headerText = cfg.textColor || (isLight ? '#111827' : '#F4F4F5');
  const borderCol = cfg.borderColor || (isLight ? '#E5E7EB' : 'rgba(255,255,255,0.08)');
  const searchBg = cfg.searchBgColor || (isLight ? '#F3F4F6' : 'rgba(255,255,255,0.06)');
  const searchBorder = cfg.searchBorderColor || (isLight ? '#D1D5DB' : 'rgba(255,255,255,0.12)');
  const searchRadius = cfg.searchRadius || 'var(--site-radius-input, 10px)';

  return `
function SiteHeader() {
  return (
    <header
      className=${JSON.stringify(
        cfg.sticky
          ? 'sticky top-0 z-50 w-full border-b backdrop-blur-md'
          : 'relative z-20 w-full border-b'
      )}
      style={{
        backgroundColor: ${JSON.stringify(headerBg)},
        borderColor: ${JSON.stringify(borderCol)},
        color: ${JSON.stringify(headerText)},
      }}
    >
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a href="/" className="text-2xl font-black tracking-tighter">
          ${cfg.logoText}<span style={{ color: 'var(--site-primary, #16A34A)' }}>${cfg.logoAccent}</span>
        </a>
        <nav className="hidden lg:flex items-center gap-5">
          {${JSON.stringify(cfg.links)}.map((link, idx) => (
            <a key={idx} href={link.href} className="text-xs font-semibold opacity-80 hover:opacity-100">
              {link.label}
            </a>
          ))}
        </nav>
        ${
          cfg.showSearch
            ? `<div className="hidden md:flex flex-1 max-w-md">
          <input
            type="search"
            placeholder=${JSON.stringify(cfg.searchPlaceholder)}
            className="w-full px-3.5 py-2 text-xs border focus:outline-none"
            style={{
              backgroundColor: ${JSON.stringify(searchBg)},
              borderColor: ${JSON.stringify(searchBorder)},
              color: ${JSON.stringify(cfg.searchTextColor || headerText)},
              borderRadius: ${JSON.stringify(searchRadius)},
            }}
          />
        </div>`
            : ''
        }
        <div className="flex items-center gap-2 text-xs font-semibold">
          ${cfg.showAccount ? '<a href="#conta" className="px-2.5 py-1.5 rounded-full border border-current/15">Conta</a>' : ''}
          ${cfg.showWishlist ? '<a href="#favoritos" className="px-2.5 py-1.5 rounded-full border border-current/15">Favoritos</a>' : ''}
          ${cfg.showCart ? '<a href="#carrinho" className="px-3 py-1.5 rounded-full text-white" style={{ backgroundColor: "var(--site-primary, #16A34A)" }}>Carrinho</a>' : ''}
        </div>
      </div>
    </header>
  );
}
`;
}

function renderLocalSiteFooterComponent(
  cfg: EditableFooterConfig,
  isLight: boolean
): string {
  const footerBg = cfg.backgroundColor || (isLight ? '#F9FAFB' : '#09090B');
  const footerText = cfg.textColor || (isLight ? '#111827' : '#F4F4F5');
  const borderCol = cfg.borderColor || (isLight ? '#E5E7EB' : 'rgba(255,255,255,0.08)');

  return `
function SiteFooter() {
  return (
    <footer
      className="w-full border-t"
      style={{
        backgroundColor: ${JSON.stringify(footerBg)},
        color: ${JSON.stringify(footerText)},
        borderColor: ${JSON.stringify(borderCol)},
      }}
    >
      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 py-12 flex flex-col gap-10">
        ${
          cfg.showNewsletter
            ? `<div className="p-6 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4" style={{ borderColor: ${JSON.stringify(
                borderCol
              )} }}>
          <div>
            <h3 className="text-base font-bold">${cfg.newsletterTitle}</h3>
            <p className="text-xs opacity-75 mt-1">${cfg.newsletterDescription}</p>
          </div>
          <form className="flex flex-wrap gap-2">
            <input type="email" placeholder=${JSON.stringify(
              cfg.newsletterPlaceholder
            )} className="px-3.5 py-2 rounded-lg border text-xs bg-transparent" style={{ borderColor: ${JSON.stringify(
                borderCol
              )}, borderRadius: 'var(--site-radius-input, 10px)' }} />
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--site-primary, #16A34A)', borderRadius: 'var(--site-radius-button, 10px)' }}>
              ${cfg.newsletterButtonText}
            </button>
          </form>
        </div>`
            : ''
        }
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 flex flex-col gap-3">
            <span className="text-2xl font-black tracking-tighter">
              ${cfg.logoText}<span style={{ color: 'var(--site-primary, #16A34A)' }}>${cfg.logoAccent}</span>
            </span>
            ${cfg.description ? `<p className="text-xs opacity-75 max-w-sm">${cfg.description}</p>` : ''}
            ${cfg.phone ? `<span className="text-xs opacity-75">${cfg.phone}</span>` : ''}
            ${cfg.email ? `<span className="text-xs opacity-75">${cfg.email}</span>` : ''}
            ${cfg.address ? `<span className="text-xs opacity-75">${cfg.address}</span>` : ''}
          </div>
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {${JSON.stringify(cfg.columns)}.map((col, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider">{col.title}</h4>
                <ul className="flex flex-col gap-1.5">
                  {col.links.map((lnk, lIdx) => (
                    <li key={lIdx}>
                      <a href={lnk.href} className="text-xs opacity-75 hover:opacity-100">{lnk.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="pt-6 border-t flex flex-col md:flex-row md:items-center justify-between gap-4 text-[11px] opacity-75" style={{ borderColor: ${JSON.stringify(
          borderCol
        )} }}>
          <div className="flex flex-wrap gap-3">
            <span>${cfg.copyrightText}</span>
            ${cfg.cnpj ? `<span className="font-mono">${cfg.cnpj}</span>` : ''}
          </div>
          <div className="flex flex-wrap gap-2">
            ${cfg.showPaymentPix ? '<span className="px-2 py-0.5 rounded border border-current/20">Pix</span>' : ''}
            ${cfg.showPaymentCard ? '<span className="px-2 py-0.5 rounded border border-current/20">Cartão</span>' : ''}
            ${cfg.showPaymentBoleto ? '<span className="px-2 py-0.5 rounded border border-current/20">Boleto</span>' : ''}
            ${cfg.showSecureBadge ? `<span className="px-2 py-0.5 rounded border border-emerald-500/40 text-emerald-500">${cfg.secureBadgeLabel}</span>` : ''}
          </div>
        </div>
      </div>
    </footer>
  );
}
`;
}

function renderMapEmbedTsx(props: Record<string, unknown>): string {
  const title = String(props.title ?? 'Onde estamos');
  const address = String(
    props.addressOrCoords ?? 'Av. Paulista, 1578 - São Paulo, SP'
  ).trim();
  const heightPx = Math.max(200, Math.min(800, Number(props.heightPx ?? 380)));
  const zoom = Math.max(1, Math.min(20, Math.round(Number(props.zoom ?? 15))));
  const encodedQuery = encodeURIComponent(address || 'São Paulo, Brasil');
  const embedSrc = `https://maps.google.com/maps?q=${encodedQuery}&z=${zoom}&output=embed`;
  const externalHref = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
  const showOpenButton = props.showOpenButton !== false;
  const openButtonLabel = String(
    props.openButtonLabel ?? 'Abrir no Google Maps'
  );

  return `<section className="w-full py-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          ${title ? `<h3 className="text-xl font-bold">${title}</h3>` : '<span />'}
          ${
            showOpenButton
              ? `<a href=${JSON.stringify(externalHref)} target="_blank" rel="noopener noreferrer" data-cta="true" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white" style={{ backgroundColor: 'var(--site-primary, #16A34A)' }}>${openButtonLabel}</a>`
              : ''
          }
        </div>
        <div className="w-full overflow-hidden border border-white/10 shadow-md" style={{ height: '${heightPx}px', borderRadius: ${JSON.stringify(
    typeof props.borderRadius === 'string' && props.borderRadius
      ? props.borderRadius
      : 'var(--site-radius-image, 14px)'
  )} }}>
          <iframe title=${JSON.stringify(title || 'Mapa de localização')} src=${JSON.stringify(
    embedSrc
  )} className="w-full h-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </section>`;
}

function renderCustomPluginBlockTsx(
  def: CustomPluginDefinition,
  props: Record<string, unknown>
): string {
  const defaultPropsObj: Record<string, unknown> = {};
  for (const f of def.fields ?? []) {
    defaultPropsObj[f.key] = f.defaultValue ?? '';
  }
  const html = interpolateCustomPluginHtml(def.htmlTemplate, {
    ...defaultPropsObj,
    ...props,
  });
  const scopeAttr = `custom-blk-${def.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scopedCss = def.cssTemplate.trim()
    ? scopeCustomCssToCanvas(
        def.cssTemplate,
        `[data-custom-plugin-block="${scopeAttr}"]`
      )
    : '';
  return `<div data-custom-plugin-block=${JSON.stringify(scopeAttr)} className="w-full">
        ${scopedCss ? `<style>{${JSON.stringify(scopedCss)}}</style>\n        ` : ''}<div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(
    html
  )} }} />
      </div>`;
}

function buildSafeApiConnectionsComment(
  blocks: readonly BuilderBlock[],
  apiConnections: readonly ApiConnection[]
): string {
  const referencedIds = new Set<string>();
  const endpointsSummary: string[] = [];

  for (const blk of blocks) {
    if (blk.loaders) {
      for (const binding of Object.values(blk.loaders)) {
        if (binding.sourceType === 'rest-api' && binding.apiConnectionId) {
          referencedIds.add(binding.apiConnectionId);
          const conn = apiConnections.find((c) => c.id === binding.apiConnectionId);
          if (conn) {
            endpointsSummary.push(
              `//   - Loader (${blk.type}): GET ${joinBaseAndPath(
                conn.baseUrl,
                binding.relativePath
              )}`
            );
          }
        }
      }
    }
    if (
      blk.type === 'FormBuilder' &&
      typeof blk.props.apiConnectionId === 'string' &&
      blk.props.apiConnectionId
    ) {
      referencedIds.add(blk.props.apiConnectionId);
      const conn = apiConnections.find((c) => c.id === blk.props.apiConnectionId);
      if (conn) {
        endpointsSummary.push(
          `//   - FormBuilder (${String(blk.props.formName ?? 'Form')}): POST ${joinBaseAndPath(
            conn.baseUrl,
            typeof blk.props.apiEndpointPath === 'string'
              ? blk.props.apiEndpointPath
              : ''
          )}`
        );
      }
    }
  }

  if (referencedIds.size === 0) return '';
  const connDocs = Array.from(referencedIds)
    .map((id) => apiConnections.find((c) => c.id === id))
    .filter((c): c is ApiConnection => Boolean(c))
    .map((conn) => {
      const authDesc =
        conn.authType === 'bearer'
          ? `Authorization: Bearer \${import.meta.env.VITE_API_KEY}`
          : conn.authType === 'api-key-header'
          ? `${conn.authHeaderName || 'X-API-Key'}: \${import.meta.env.VITE_API_KEY}`
          : conn.authType === 'api-key-query'
          ? `?${conn.authQueryParamName || 'api_key'}=\${import.meta.env.VITE_API_KEY}`
          : conn.authType === 'basic'
          ? `Authorization: Basic \${import.meta.env.VITE_API_KEY}`
          : 'none';
      return `//   * ${conn.name} (${conn.baseUrl}) | Auth: ${conn.authType} (${authDesc})`;
    });

  return `\n// Conexões de API Externas referenciadas (segredos protegidos via env vars):\n${connDocs.join(
    '\n'
  )}\n${endpointsSummary.join('\n')}\n`;
}

export function generateCleanTsxCode({
  page,
  blocks,
  globalHeader,
  globalFooter,
  siteTheme,
  activeScripts,
  collections,
  collectionItems,
  apiConnections = [],
  customPlugins = [],
  customCss = '',
}: ExportGeneratorOptions): string {
  const visibleBlocks = blocks.filter((b) => !b.hidden);
  const onyxImports = new Set<string>();
  const lucideImports = new Set<string>();
  const jsxSections: string[] = [];

  const includeHeader = page.layout.showGlobalHeader && globalHeader.enabled;
  const includeFooter = page.layout.showGlobalFooter && globalFooter.enabled;
  const headerConfig = normalizeGlobalHeaderProps(globalHeader.props);
  const footerConfig = normalizeGlobalFooterProps(globalFooter.props);

  const renderNonLayoutInnerTsx = (
    blockType: string,
    blockProps: Record<string, unknown>
  ): string => {
    const onyxComponent = CORE_ONYX_COMPONENT_MAP[blockType];
    if (onyxComponent) {
      onyxImports.add(onyxComponent);
      const propsBody =
        blockType === 'FeatureGrid'
          ? serializeFeatureGridProps(blockProps, lucideImports)
          : Object.entries(blockProps)
              .filter(([k, v]) => v !== undefined && k !== 'imageRadius')
              .map(([k, v]) => `  ${k}=${serializePropValue(v)}`)
              .join('\n');
      return `<${onyxComponent}\n${propsBody}\n/>`;
    }
    if (blockType === 'PricingTable') {
      return renderPricingTableTsx(blockProps).trim();
    }
    if (blockType === 'FaqAccordion') {
      return renderFaqAccordionTsx(blockProps).trim();
    }
    if (blockType === 'CollectionList') {
      return renderCollectionListTsx(
        blockProps,
        collections,
        collectionItems
      ).trim();
    }
    if (blockType === 'CollectionItemDetail') {
      return renderCollectionDetailTsx(blockProps).trim();
    }
    if (blockType === 'ProductDetail') {
      return renderProductDetailTsx(blockProps, collectionItems).trim();
    }
    if (blockType === 'FormBuilder') {
      return renderFormBuilderTsx(blockProps).trim();
    }
    if (blockType === 'MapEmbed') {
      return renderMapEmbedTsx(blockProps).trim();
    }
    const customDef = customPlugins.find((cp) => cp.blockType === blockType);
    return customDef
      ? renderCustomPluginBlockTsx(customDef, blockProps).trim()
      : `{/* Bloco customizado de plugin: ${blockType} */}\n<section data-block-type=${JSON.stringify(
          blockType
        )} className="w-full py-8" />`;
  };

  for (const block of visibleBlocks) {
    const loaderComment =
      block.loaders && Object.keys(block.loaders).length > 0
        ? `      {/* Data Loaders vinculados: ${Object.keys(block.loaders).join(', ')} */}\n`
        : '';

    const innerJsx =
      block.type === 'LayoutContainer'
        ? renderLayoutContainerTsx(block.props, renderNonLayoutInnerTsx).trim()
        : renderNonLayoutInnerTsx(block.type, block.props);

    jsxSections.push(wrapSectionJsx(block, innerJsx, loaderComment));
  }

  const componentName = toPascalComponentName(page.title);
  const onyxImportLine =
    onyxImports.size > 0
      ? `import { ${Array.from(onyxImports).sort().join(', ')} } from 'onyx-ui-components';\n`
      : '';
  const lucideImportLine =
    lucideImports.size > 0
      ? `import { ${Array.from(lucideImports).sort().join(', ')} } from 'lucide-react';\n`
      : '';

  const headScripts = activeScripts.filter((s) => s.placement === 'head');
  const bodyEndScripts = activeScripts.filter((s) => s.placement === 'body-end');

  const localHeaderDef = includeHeader
    ? renderLocalSiteHeaderComponent(headerConfig, siteTheme.mode === 'light')
    : '';
  const localFooterDef = includeFooter
    ? renderLocalSiteFooterComponent(footerConfig, siteTheme.mode === 'light')
    : '';
  const headerJsx = includeHeader ? '      <SiteHeader />\n' : '';
  const footerJsx = includeFooter ? '\n      <SiteFooter />' : '';

  const headScriptsBlock =
    headScripts.length > 0
      ? `\n// Scripts globais (<head>) registrados por plugins ativos:\n${headScripts
          .map((s) => `// [${s.name}]\n// ${s.code.replace(/\n/g, '\n// ')}`)
          .join('\n')}\n`
      : '';

  const bodyScriptsComment =
    bodyEndScripts.length > 0
      ? `\n      {/* Scripts / Widgets de plugins ativos (body-end): ${bodyEndScripts
          .map((s) => s.name)
          .join(', ')} */}`
      : '';

  const siteVars = buildSiteThemeCssVars(siteTheme) as Record<string, string>;
  const hasCustomPageBg =
    siteTheme.backgroundType === 'solid' || siteTheme.backgroundType === 'gradient';
  const usesMotion = visibleBlocks.some((b) =>
    Boolean(getAnimationVariants(b.wrapperStyle?.entranceAnimation))
  );
  const motionImportLine = usesMotion
    ? `import { motion } from 'framer-motion';\n`
    : '';
  const googleFontsUrl = buildGoogleFontsStylesheetUrl(
    collectThemeGoogleFonts(siteTheme, visibleBlocks)
  );
  const googleFontsComment = googleFontsUrl
    ? `\n// Google Fonts (inclua no <head> do seu layout/HTML):\n// <link rel="preconnect" href="https://fonts.googleapis.com" />\n// <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />\n// <link rel="stylesheet" href=${JSON.stringify(
        googleFontsUrl
      )} />\n`
    : '';

  const apiDocsComment = buildSafeApiConnectionsComment(
    visibleBlocks,
    apiConnections
  );
  const scopedCustomCss = customCss.trim()
    ? scopeCustomCssToCanvas(customCss)
    : '';
  const customCssStyleBlock = scopedCustomCss
    ? `\n      <style>{${JSON.stringify(scopedCustomCss)}}</style>`
    : '';

  return `import React from 'react';
${motionImportLine}${onyxImportLine}${lucideImportLine}${googleFontsComment}${apiDocsComment}
export const metadata = {
  title: ${JSON.stringify(page.seo.metaTitle || page.title)},
  description: ${JSON.stringify(page.seo.metaDescription)},
  robots: ${JSON.stringify(page.seo.noIndex ? 'noindex, nofollow' : 'index, follow')},
};
${headScriptsBlock}${localHeaderDef}${localFooterDef}
export default function ${componentName}() {
  return (
    <div
      data-site-theme=${JSON.stringify(siteTheme.mode)}
      ${
        hasCustomPageBg
          ? `data-custom-page-bg=${JSON.stringify(siteTheme.backgroundType)}\n      `
          : ''
      }style={{
        ['--site-primary' as string]: ${JSON.stringify(siteTheme.primaryColor)},
        ['--site-secondary' as string]: ${JSON.stringify(siteTheme.secondaryColor)},
        ['--site-font-family' as string]: ${JSON.stringify(siteVars['--site-font-family'])},
        ['--site-heading-font' as string]: ${JSON.stringify(siteVars['--site-heading-font'])},
        ['--site-body-font' as string]: ${JSON.stringify(siteVars['--site-body-font'])},
        ['--site-button-font' as string]: ${JSON.stringify(siteVars['--site-button-font'])},
        ['--site-radius-button' as string]: ${JSON.stringify(siteTheme.buttonRadius)},
        ['--site-radius-card' as string]: ${JSON.stringify(siteTheme.cardRadius)},
        ['--site-radius-image' as string]: ${JSON.stringify(siteTheme.imageRadius)},
        ['--site-radius-input' as string]: ${JSON.stringify(siteTheme.inputRadius)},
        ['--site-bg' as string]: ${JSON.stringify(siteVars['--site-bg'])},
        ['--site-bg-fade' as string]: ${JSON.stringify(siteVars['--site-bg-fade'])},
        ['--site-bg-image' as string]: ${JSON.stringify(siteVars['--site-bg-image'])},${
          hasCustomPageBg
            ? `\n        backgroundColor: ${JSON.stringify(siteVars['--site-bg'])},\n        backgroundImage: ${JSON.stringify(siteVars['--site-bg-image'])},`
            : ''
        }
        fontFamily: ${JSON.stringify(siteVars['--site-body-font'])},
      }}
      className=${JSON.stringify(
        siteTheme.mode === 'light'
          ? 'onyx-page-canvas min-h-screen bg-white text-zinc-900'
          : 'onyx-page-canvas min-h-screen bg-zinc-950 text-zinc-100'
      )}
    >${customCssStyleBlock}
${headerJsx}      <main className="w-full py-0 flex flex-col gap-0">
${jsxSections.join('\n\n')}
      </main>${footerJsx}${bodyScriptsComment}
    </div>
  );
}
`;
}
