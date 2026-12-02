import type { ExportGeneratorOptions } from './tsxGenerator';
import type { BuilderBlock } from '../store/types';
import { maskApiConnectionForPublicExport } from '../cms/apiConnectionUtils';
import { scopeCustomCssToCanvas } from '../plugins/customCodeUtils';
import {
  buildGoogleFontsStylesheetUrl,
  collectThemeGoogleFonts,
} from '../utils/googleFontsLoader';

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
  apiConnections = [],
  customPlugins = [],
  customCss = '',
}: ExportGeneratorOptions): Record<string, unknown> {
  const visibleBlocks = blocks.filter((b) => !b.hidden);
  const collectedFonts = collectThemeGoogleFonts(siteTheme, visibleBlocks);
  const headScripts = activeScripts.filter((s) => s.placement === 'head');
  const bodyEndScripts = activeScripts.filter((s) => s.placement === 'body-end');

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
    fonts: {
      stylesheetUrl: buildGoogleFontsStylesheetUrl(collectedFonts),
      imported: siteTheme.importedGoogleFonts ?? [],
      roles: {
        heading: siteTheme.headingFont || siteTheme.fontFamily,
        body: siteTheme.bodyFont || siteTheme.fontFamily,
        button: siteTheme.buttonFont || siteTheme.fontFamily,
      },
    },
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
    apiConnections: apiConnections.map(maskApiConnectionForPublicExport),
    customPlugins,
    customCode: {
      css: customCss ? scopeCustomCssToCanvas(customCss) : '',
      headScripts: headScripts.map((s) => ({ id: s.id, name: s.name, code: s.code })),
      bodyEndScripts: bodyEndScripts.map((s) => ({ id: s.id, name: s.name, code: s.code })),
    },
    plugins: {
      scripts: activeScripts,
    },
  };
}
