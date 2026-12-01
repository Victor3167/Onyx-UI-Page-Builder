import type {
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
  GlobalLayoutSlot,
} from '../cms/types';
import {
  normalizeGlobalHeaderProps,
  type EditableHeaderConfig,
} from '../header/headerTypes';
import type { BuilderBlock, SiteThemeTokens } from '../store/types';
import {
  buildSectionStyleDescriptor,
  buildSiteThemeCssVars,
} from '../utils/sectionStyling';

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

function serializeSectionStyleAttrs(block: BuilderBlock): {
  outerClass: string;
  innerWrapClass: string;
  attrs: string;
  itemCssComment: string;
} {
  const desc = buildSectionStyleDescriptor(block);
  const isEdgeToEdge = desc.isEdgeToEdge;
  const isFullLine = desc.backgroundWidth === 'full-line';
  const outerClass = isEdgeToEdge
    ? 'w-full'
    : 'w-full max-w-[1400px] mx-auto px-6 sm:px-8';

  const attrParts: string[] = [
    `data-block-id=${JSON.stringify(block.id)}`,
    `className=${JSON.stringify(
      `onyx-block-scope w-full ${
        isFullLine
          ? 'onyx-section-full-line'
          : isEdgeToEdge
          ? 'onyx-section-full-bleed'
          : 'rounded-xl'
      }`
    )}`,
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

  const styleEntries = Object.entries(desc.outerStyle).filter(
    ([, val]) => val !== undefined && val !== ''
  );
  if (styleEntries.length > 0) {
    const styleObjStr = styleEntries
      .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(', ');
    attrParts.push(`style={{ ${styleObjStr} }}`);
  }

  const itemCssComment = desc.itemImageRadiusCss
    ? `        {/* Estilos escopados por item:\n        ${desc.itemImageRadiusCss.replace(/\n/g, '\n        ')}\n        */}\n`
    : '';

  return {
    outerClass,
    innerWrapClass: desc.innerContainerClass,
    attrs: attrParts.join(' '),
    itemCssComment,
  };
}

function wrapSectionJsx(block: BuilderBlock, innerJsx: string, loaderComment: string): string {
  const meta = serializeSectionStyleAttrs(block);
  return `${loaderComment}      <div className=${JSON.stringify(meta.outerClass)}>
        <div ${meta.attrs}>
${meta.itemCssComment}          <div className=${JSON.stringify(meta.innerWrapClass)}>
${innerJsx
  .split('\n')
  .map((line) => `            ${line}`)
  .join('\n')}
          </div>
        </div>
      </div>`;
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

export function generateCleanTsxCode({
  page,
  blocks,
  globalHeader,
  globalFooter,
  siteTheme,
  activeScripts,
  collections,
  collectionItems,
}: ExportGeneratorOptions): string {
  const visibleBlocks = blocks.filter((b) => !b.hidden);
  const onyxImports = new Set<string>();
  const lucideImports = new Set<string>();
  const jsxSections: string[] = [];

  const includeHeader = page.layout.showGlobalHeader && globalHeader.enabled;
  const includeFooter = page.layout.showGlobalFooter && globalFooter.enabled;
  const headerConfig = normalizeGlobalHeaderProps(globalHeader.props);

  if (includeFooter) onyxImports.add('OnyxFooter');

  for (const block of visibleBlocks) {
    const loaderComment =
      block.loaders && Object.keys(block.loaders).length > 0
        ? `      {/* Data Loaders vinculados: ${Object.keys(block.loaders).join(', ')} */}\n`
        : '';

    const onyxComponent = CORE_ONYX_COMPONENT_MAP[block.type];
    if (onyxComponent) {
      onyxImports.add(onyxComponent);
      const propsBody =
        block.type === 'FeatureGrid'
          ? serializeFeatureGridProps(block.props, lucideImports)
          : Object.entries(block.props)
              .filter(([k, v]) => v !== undefined && k !== 'imageRadius')
              .map(([k, v]) => `  ${k}=${serializePropValue(v)}`)
              .join('\n');

      jsxSections.push(
        wrapSectionJsx(
          block,
          `<${onyxComponent}\n${propsBody}\n/>`,
          loaderComment
        )
      );
      continue;
    }

    if (block.type === 'PricingTable') {
      jsxSections.push(wrapSectionJsx(block, renderPricingTableTsx(block.props).trim(), loaderComment));
    } else if (block.type === 'FaqAccordion') {
      jsxSections.push(wrapSectionJsx(block, renderFaqAccordionTsx(block.props).trim(), loaderComment));
    } else if (block.type === 'CollectionList') {
      jsxSections.push(
        wrapSectionJsx(
          block,
          renderCollectionListTsx(
            block.props,
            collections,
            collectionItems
          ).trim(),
          loaderComment
        )
      );
    } else if (block.type === 'CollectionItemDetail') {
      jsxSections.push(
        wrapSectionJsx(
          block,
          renderCollectionDetailTsx(block.props).trim(),
          loaderComment
        )
      );
    } else {
      jsxSections.push(
        wrapSectionJsx(
          block,
          `{/* Bloco customizado de plugin: ${block.type} */}\n<section data-block-type=${JSON.stringify(
            block.type
          )} className="w-full py-8" />`,
          loaderComment
        )
      );
    }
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
  const headerJsx = includeHeader ? '      <SiteHeader />\n' : '';

  const footerJsx = includeFooter
    ? `\n      <OnyxFooter
        logo={
          <span className="text-3xl font-black tracking-tighter">
            ${String(globalFooter.props.logoText ?? 'ONYX')}
            <span className="text-emerald-500">${String(
              globalFooter.props.logoAccent ?? '.'
            )}</span>
          </span>
        }
        description=${serializePropValue(globalFooter.props.description ?? '')}
        columns=${serializePropValue(globalFooter.props.columns ?? [])}
      />`
    : '';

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

  return `import React from 'react';
${onyxImportLine}${lucideImportLine}
export const metadata = {
  title: ${JSON.stringify(page.seo.metaTitle || page.title)},
  description: ${JSON.stringify(page.seo.metaDescription)},
  robots: ${JSON.stringify(page.seo.noIndex ? 'noindex, nofollow' : 'index, follow')},
};
${headScriptsBlock}${localHeaderDef}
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
        ['--site-font-family' as string]: ${JSON.stringify(siteTheme.fontFamily)},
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
        fontFamily: ${JSON.stringify(siteTheme.fontFamily)},
      }}
      className=${JSON.stringify(
        siteTheme.mode === 'light'
          ? 'onyx-page-canvas min-h-screen bg-white text-zinc-900'
          : 'onyx-page-canvas min-h-screen bg-zinc-950 text-zinc-100'
      )}
    >
${headerJsx}      <main className=${JSON.stringify(
        visibleBlocks[0] &&
          (visibleBlocks[0].wrapperStyle?.backgroundWidth === 'full-bleed' ||
            visibleBlocks[0].wrapperStyle?.backgroundWidth === 'full-line')
          ? 'w-full pt-0 pb-8 flex flex-col gap-10'
          : 'w-full py-8 flex flex-col gap-10'
      )}>
${jsxSections.join('\n\n')}
      </main>${footerJsx}${bodyScriptsComment}
    </div>
  );
}
`;
}
