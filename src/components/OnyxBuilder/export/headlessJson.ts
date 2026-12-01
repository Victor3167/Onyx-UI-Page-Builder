import type { ExportGeneratorOptions } from './tsxGenerator';
import type { BuilderBlock } from '../store/types';

function sanitizeBlockForHeadless(block: BuilderBlock) {
  return {
    id: block.id,
    type: block.type,
    props: block.props,
    ...(block.wrapperStyle ? { wrapperStyle: block.wrapperStyle } : {}),
    ...(block.loaders ? { loaders: block.loaders } : {}),
    ...(block.variants && block.variants.length > 0
      ? {
          variants: block.variants.map((v) => ({
            id: v.id,
            name: v.name,
            trafficPercent: v.trafficPercent,
            props: v.props,
            ...(v.wrapperStyle ? { wrapperStyle: v.wrapperStyle } : {}),
            ...(v.loaders ? { loaders: v.loaders } : {}),
          })),
        }
      : {}),
  };
}

export function generateHeadlessJson({
  page,
  blocks,
  globalHeader,
  globalFooter,
  siteTheme,
  activeScripts,
  collections,
}: ExportGeneratorOptions): Record<string, unknown> {
  const visibleBlocks = blocks.filter((b) => !b.hidden);

  return {
    schemaVersion: '3.0',
    exportedAt: new Date().toISOString(),
    page: {
      id: page.id,
      title: page.title,
      slug: page.slug,
      kind: page.kind,
      status: page.status,
      publishedAt: page.publishedAt,
      ...(page.boundCollectionId
        ? { boundCollectionId: page.boundCollectionId }
        : {}),
      layout: page.layout,
    },
    seo: page.seo,
    theme: siteTheme,
    globals: {
      header: page.layout.showGlobalHeader && globalHeader.enabled
        ? globalHeader.props
        : null,
      footer: page.layout.showGlobalFooter && globalFooter.enabled
        ? globalFooter.props
        : null,
    },
    blocks: visibleBlocks.map(sanitizeBlockForHeadless),
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      fields: c.fields.map((f) => ({ key: f.key, type: f.type })),
    })),
    plugins: {
      scripts: activeScripts,
    },
  };
}
