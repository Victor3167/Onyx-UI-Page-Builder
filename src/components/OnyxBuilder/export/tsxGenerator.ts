import type {
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
  GlobalLayoutSlot,
} from '../cms/types';
import type { BuilderBlock, SiteThemeTokens } from '../store/types';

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

  if (includeHeader) onyxImports.add('OnyxNavbar');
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
              .filter(([, v]) => v !== undefined)
              .map(([k, v]) => `        ${k}=${serializePropValue(v)}`)
              .join('\n');

      jsxSections.push(
        `${loaderComment}      <${onyxComponent}\n${propsBody}\n      />`
      );
      continue;
    }

    if (block.type === 'PricingTable') {
      jsxSections.push(`${loaderComment}${renderPricingTableTsx(block.props)}`);
    } else if (block.type === 'FaqAccordion') {
      jsxSections.push(`${loaderComment}${renderFaqAccordionTsx(block.props)}`);
    } else if (block.type === 'CollectionList') {
      jsxSections.push(
        `${loaderComment}${renderCollectionListTsx(
          block.props,
          collections,
          collectionItems
        )}`
      );
    } else if (block.type === 'CollectionItemDetail') {
      jsxSections.push(
        `${loaderComment}${renderCollectionDetailTsx(block.props)}`
      );
    } else {
      jsxSections.push(
        `${loaderComment}      {/* Bloco customizado de plugin: ${block.type} */}\n      <section data-block-type=${JSON.stringify(
          block.type
        )} className="w-full py-8" />`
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

  const headerJsx = includeHeader
    ? `      <OnyxNavbar
        logo={
          <span className="text-2xl font-black tracking-tighter">
            ${String(globalHeader.props.logoText ?? 'ONYX')}
            <span className="text-emerald-500">${String(
              globalHeader.props.logoAccent ?? '.'
            )}</span>
          </span>
        }
        links=${serializePropValue(globalHeader.props.links ?? [])}
        cartCount=${serializePropValue(globalHeader.props.cartCount ?? 0)}
        wishlistCount=${serializePropValue(globalHeader.props.wishlistCount ?? 0)}
        className="relative"
      />\n`
    : '';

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

  return `import React from 'react';
${onyxImportLine}${lucideImportLine}
export const metadata = {
  title: ${JSON.stringify(page.seo.metaTitle || page.title)},
  description: ${JSON.stringify(page.seo.metaDescription)},
  robots: ${JSON.stringify(page.seo.noIndex ? 'noindex, nofollow' : 'index, follow')},
};
${headScriptsBlock}
export default function ${componentName}() {
  return (
    <div
      data-site-theme=${JSON.stringify(siteTheme.mode)}
      style={{
        ['--site-primary' as string]: ${JSON.stringify(siteTheme.primaryColor)},
        ['--site-secondary' as string]: ${JSON.stringify(siteTheme.secondaryColor)},
        ['--site-font-family' as string]: ${JSON.stringify(siteTheme.fontFamily)},
        ['--site-radius' as string]: ${JSON.stringify(siteTheme.borderRadius)},
        fontFamily: ${JSON.stringify(siteTheme.fontFamily)},
      }}
      className=${JSON.stringify(
        siteTheme.mode === 'light'
          ? 'min-h-screen bg-white text-zinc-900'
          : 'min-h-screen bg-zinc-950 text-zinc-100'
      )}
    >
${headerJsx}      <main className="w-full max-w-[1400px] mx-auto px-6 py-8 flex flex-col gap-10">
${jsxSections.join('\n\n')}
      </main>${footerJsx}${bodyScriptsComment}
    </div>
  );
}
`;
}
