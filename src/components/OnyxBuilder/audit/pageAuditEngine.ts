import type {
  BlockWrapperStyle,
  BuilderBlock,
  InspectorTab,
  SiteThemeTokens,
} from '../store/types';
import type { CmsPage, GlobalLayoutSlot, MediaAsset } from '../cms/types';
import { computeAutoTextTone } from '../utils/sectionStyling';
import { normalizeGlobalHeaderProps } from '../header/headerTypes';

export type AuditSeverity = 'error' | 'warning' | 'ok';
export type AuditCategory = 'seo' | 'a11y' | 'links' | 'contrast';

export type AuditFixTarget =
  | { kind: 'seo' }
  | { kind: 'block'; blockId: string; fieldKey?: string; tab?: InspectorTab }
  | { kind: 'header' }
  | { kind: 'media' };

export interface PageAuditItem {
  id: string;
  severity: AuditSeverity;
  category: AuditCategory;
  title: string;
  description: string;
  fixTarget?: AuditFixTarget;
  fixLabel?: string;
}

export interface PageAuditReport {
  score: number;
  errorsCount: number;
  warningsCount: number;
  passedCount: number;
  items: PageAuditItem[];
}

export interface RunPageAuditInput {
  page: CmsPage;
  siteTheme: SiteThemeTokens;
  globalHeader: GlobalLayoutSlot;
  media: MediaAsset[];
}

function parseHexToRgb(hex?: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return null;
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
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function computeWcagContrastRatio(
  hexA?: string,
  hexB?: string
): number | null {
  const rgbA = parseHexToRgb(hexA);
  const rgbB = parseHexToRgb(hexB);
  if (!rgbA || !rgbB) return null;
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getSectionBackgroundHex(
  ws: BlockWrapperStyle | undefined,
  siteTheme: SiteThemeTokens
): string | null {
  const bgType =
    ws?.backgroundType ??
    (ws?.backgroundColor && ws.backgroundColor.trim() ? 'solid' : 'inherit');

  if (bgType === 'solid') {
    return ws?.backgroundColor?.trim() || '#111827';
  }
  if (bgType === 'gradient') {
    return ws?.gradientFrom?.trim() || '#065F46';
  }
  if (siteTheme.backgroundType === 'solid' && siteTheme.backgroundColor?.trim()) {
    return siteTheme.backgroundColor.trim();
  }
  if (
    siteTheme.backgroundType === 'gradient' &&
    siteTheme.backgroundGradientFrom?.trim()
  ) {
    return siteTheme.backgroundGradientFrom.trim();
  }
  return siteTheme.mode === 'light' ? '#FFFFFF' : '#09090B';
}

function blockName(block: BuilderBlock): string {
  return block.customLabel || String(block.type);
}

function inspectLayoutContainerH1Count(block: BuilderBlock): number {
  const columns = block.props.columns;
  if (!Array.isArray(columns)) return 0;
  let count = 0;
  for (const col of columns) {
    if (typeof col !== 'object' || col === null) continue;
    const elements = (col as Record<string, unknown>).elements;
    if (!Array.isArray(elements)) continue;
    for (const el of elements) {
      if (typeof el !== 'object' || el === null) continue;
      const rec = el as Record<string, unknown>;
      if (rec.type === 'heading' && rec.tag === 'h1') {
        count += 1;
      }
    }
  }
  return count;
}

export function runPageAudit({
  page,
  siteTheme,
  globalHeader,
  media,
}: RunPageAuditInput): PageAuditReport {
  const items: PageAuditItem[] = [];
  const visibleBlocks = page.draftContent.filter((b) => !b.hidden);

  // 1. SEO Checks
  const metaTitle = (page.seo.metaTitle || '').trim();
  if (!metaTitle) {
    items.push({
      id: 'seo-title-empty',
      severity: 'error',
      category: 'seo',
      title: 'Meta Title não preenchido',
      description:
        'Defina um título SEO (até 60 caracteres) para melhorar o ranqueamento e a exibição em buscadores.',
      fixTarget: { kind: 'seo' },
      fixLabel: 'Editar SEO',
    });
  } else if (metaTitle.length > 60) {
    items.push({
      id: 'seo-title-long',
      severity: 'warning',
      category: 'seo',
      title: `Meta Title longo (${metaTitle.length} caracteres)`,
      description:
        'Títulos acima de 60 caracteres costumam ser cortados no Google. Tente encurtar.',
      fixTarget: { kind: 'seo' },
      fixLabel: 'Ajustar SEO',
    });
  } else {
    items.push({
      id: 'seo-title-ok',
      severity: 'ok',
      category: 'seo',
      title: `Meta Title otimizado (${metaTitle.length}/60 caracteres)`,
      description: `Título configurado: "${metaTitle}".`,
    });
  }

  const metaDescription = (page.seo.metaDescription || '').trim();
  if (!metaDescription) {
    items.push({
      id: 'seo-desc-empty',
      severity: 'warning',
      category: 'seo',
      title: 'Meta Description ausente',
      description:
        'Adicione uma descrição clara (entre 120 e 160 caracteres) para aumentar a taxa de cliques.',
      fixTarget: { kind: 'seo' },
      fixLabel: 'Editar SEO',
    });
  } else if (metaDescription.length > 160) {
    items.push({
      id: 'seo-desc-long',
      severity: 'warning',
      category: 'seo',
      title: `Meta Description longa (${metaDescription.length} caracteres)`,
      description:
        'Descrições acima de 160 caracteres podem ser truncadas nos resultados de busca.',
      fixTarget: { kind: 'seo' },
      fixLabel: 'Ajustar SEO',
    });
  } else {
    items.push({
      id: 'seo-desc-ok',
      severity: 'ok',
      category: 'seo',
      title: `Meta Description preenchida (${metaDescription.length}/160 caracteres)`,
      description: 'Tamanho adequado para snippets de busca e redes sociais.',
    });
  }

  if (!(page.seo.ogImage || '').trim()) {
    items.push({
      id: 'seo-og-missing',
      severity: 'warning',
      category: 'seo',
      title: 'Imagem de compartilhamento (OG Image) ausente',
      description:
        'Configure uma imagem Open Graph na aba SEO para melhorar a prévia ao compartilhar o link no WhatsApp ou LinkedIn.',
      fixTarget: { kind: 'seo' },
      fixLabel: 'Definir OG Image',
    });
  } else {
    items.push({
      id: 'seo-og-ok',
      severity: 'ok',
      category: 'seo',
      title: 'OG Image configurada',
      description: 'A página possui imagem definida para redes sociais.',
    });
  }

  // 2. H1 Heading Structure Check
  const h1Sources: { block: BuilderBlock; count: number }[] = [];
  for (const blk of visibleBlocks) {
    if (
      blk.type === 'HeroBanner' ||
      blk.type === 'CollectionItemDetail' ||
      blk.type === 'ProductDetail'
    ) {
      h1Sources.push({ block: blk, count: 1 });
    } else if (blk.type === 'LayoutContainer') {
      const h1Count = inspectLayoutContainerH1Count(blk);
      if (h1Count > 0) {
        h1Sources.push({ block: blk, count: h1Count });
      }
    }
  }
  const totalH1 = h1Sources.reduce((sum, entry) => sum + entry.count, 0);
  if (totalH1 === 0) {
    items.push({
      id: 'a11y-h1-missing',
      severity: 'warning',
      category: 'a11y',
      title: 'Nenhum título principal <h1> encontrado',
      description:
        'Adicione um Hero Banner ou um título H1 em Container de Layout para garantir hierarquia semântica.',
      fixTarget: visibleBlocks[0]
        ? { kind: 'block', blockId: visibleBlocks[0].id, tab: 'content' }
        : undefined,
      fixLabel: visibleBlocks[0] ? 'Ver 1ª seção' : undefined,
    });
  } else if (totalH1 > 1) {
    const duplicateTarget = h1Sources[1]?.block ?? h1Sources[0]?.block;
    items.push({
      id: 'a11y-h1-duplicate',
      severity: 'warning',
      category: 'a11y',
      title: `Múltiplos títulos <h1> na página (${totalH1})`,
      description:
        'Recomenda-se apenas um <h1> por página para melhor leitura por leitores de tela e buscadores.',
      fixTarget: duplicateTarget
        ? { kind: 'block', blockId: duplicateTarget.id, tab: 'content' }
        : undefined,
      fixLabel: 'Ir à seção',
    });
  } else {
    items.push({
      id: 'a11y-h1-ok',
      severity: 'ok',
      category: 'a11y',
      title: 'Estrutura <h1> única presente',
      description: 'A página possui exatamente 1 título principal <h1>.',
    });
  }

  // 3. Images & Alt Text Check
  const mediaByUrl = new Map<string, MediaAsset>();
  for (const asset of media) {
    if (asset.url) mediaByUrl.set(asset.url.trim(), asset);
  }

  let imageIssueCount = 0;
  const checkImageUrl = (
    blk: BuilderBlock,
    url: unknown,
    fieldKey: string,
    label: string,
    explicitAlt?: unknown
  ) => {
    const cleanUrl = typeof url === 'string' ? url.trim() : '';
    if (!cleanUrl) {
      imageIssueCount += 1;
      items.push({
        id: `img-empty-${blk.id}-${fieldKey}-${imageIssueCount}`,
        severity: 'error',
        category: 'a11y',
        title: `Imagem vazia em "${blockName(blk)}"`,
        description: `O campo "${label}" está sem URL de imagem definida.`,
        fixTarget: { kind: 'block', blockId: blk.id, fieldKey, tab: 'content' },
        fixLabel: 'Selecionar imagem',
      });
      return;
    }
    if (explicitAlt !== undefined && String(explicitAlt).trim() === '') {
      imageIssueCount += 1;
      items.push({
        id: `img-alt-empty-${blk.id}-${fieldKey}-${imageIssueCount}`,
        severity: 'warning',
        category: 'a11y',
        title: `Texto alternativo (alt) vazio em "${blockName(blk)}"`,
        description: `Preencha o atributo alt de "${label}" para acessibilidade e SEO.`,
        fixTarget: { kind: 'block', blockId: blk.id, tab: 'content' },
        fixLabel: 'Editar bloco',
      });
      return;
    }
    const mediaAsset = mediaByUrl.get(cleanUrl);
    if (mediaAsset && !mediaAsset.alt.trim()) {
      imageIssueCount += 1;
      items.push({
        id: `media-alt-empty-${mediaAsset.id}-${imageIssueCount}`,
        severity: 'warning',
        category: 'a11y',
        title: `Mídia "${mediaAsset.name}" sem texto alternativo (alt)`,
        description:
          'Esta imagem da Biblioteca de Mídia está sendo exibida sem descrição alt.',
        fixTarget: { kind: 'media' },
        fixLabel: 'Abrir Mídia',
      });
    }
  };

  for (const blk of visibleBlocks) {
    if (
      blk.type === 'HeroBanner' ||
      blk.type === 'PromoBanner' ||
      blk.type === 'ProductDetail'
    ) {
      checkImageUrl(blk, blk.props.imageUrl, 'imageUrl', 'Imagem Principal');
    }
    if (blk.type === 'ProductShowcase' && Array.isArray(blk.props.products)) {
      blk.props.products.forEach((p, idx) => {
        if (typeof p === 'object' && p !== null) {
          const rec = p as Record<string, unknown>;
          checkImageUrl(
            blk,
            rec.imageUrl,
            'products',
            `Produto #${idx + 1} (${String(rec.name ?? '')})`
          );
        }
      });
    }
    if (blk.type === 'CategoryGrid' && Array.isArray(blk.props.categories)) {
      blk.props.categories.forEach((c, idx) => {
        if (typeof c === 'object' && c !== null) {
          const rec = c as Record<string, unknown>;
          checkImageUrl(
            blk,
            rec.imageUrl,
            'categories',
            `Categoria #${idx + 1} (${String(rec.name ?? '')})`
          );
        }
      });
    }
    if (blk.type === 'BrandSlider' && Array.isArray(blk.props.brands)) {
      blk.props.brands.forEach((br, idx) => {
        if (typeof br === 'object' && br !== null) {
          const rec = br as Record<string, unknown>;
          checkImageUrl(
            blk,
            rec.logoUrl,
            'brands',
            `Marca #${idx + 1} (${String(rec.name ?? '')})`
          );
        }
      });
    }
    if (blk.type === 'LayoutContainer' && Array.isArray(blk.props.columns)) {
      blk.props.columns.forEach((col, colIdx) => {
        if (typeof col !== 'object' || col === null) return;
        const elements = (col as Record<string, unknown>).elements;
        if (!Array.isArray(elements)) return;
        elements.forEach((el, elIdx) => {
          if (typeof el !== 'object' || el === null) return;
          const rec = el as Record<string, unknown>;
          if (rec.type === 'image') {
            checkImageUrl(
              blk,
              rec.src,
              'columns',
              `Coluna ${colIdx + 1} · Imagem ${elIdx + 1}`,
              rec.alt ?? ''
            );
          }
        });
      });
    }
  }

  if (imageIssueCount === 0) {
    items.push({
      id: 'a11y-images-ok',
      severity: 'ok',
      category: 'a11y',
      title: 'Imagens e textos alternativos validados',
      description: 'Nenhuma imagem com URL vazia ou mídia sem alt foi detectada.',
    });
  }

  // 4. Empty or Placeholder "#" Links Check
  let linkIssueCount = 0;
  const checkHref = (
    href: unknown,
    sourceLabel: string,
    fixTarget: AuditFixTarget
  ) => {
    const trimmed = typeof href === 'string' ? href.trim() : '';
    if (!trimmed || trimmed === '#') {
      linkIssueCount += 1;
      items.push({
        id: `link-invalid-${linkIssueCount}-${sourceLabel}`,
        severity: 'warning',
        category: 'links',
        title: `Link sem destino em ${sourceLabel}`,
        description:
          'O link aponta para "#" ou está vazio. Vincule a uma página interna, #âncora válida ou URL externa.',
        fixTarget,
        fixLabel:
          fixTarget.kind === 'header' ? 'Editar Header' : 'Editar link',
      });
    }
  };

  if (page.layout.showGlobalHeader && globalHeader.enabled) {
    const headerCfg = normalizeGlobalHeaderProps(globalHeader.props);
    headerCfg.links.forEach((link) => {
      checkHref(link.href, `Header ("${link.label}")`, { kind: 'header' });
    });
  }

  for (const blk of visibleBlocks) {
    const hrefKeys = ['href', 'ctaHref', 'buttonHref', 'backButtonHref'] as const;
    for (const key of hrefKeys) {
      if (blk.props[key] !== undefined) {
        checkHref(
          blk.props[key],
          `"${blockName(blk)}" (${key})`,
          { kind: 'block', blockId: blk.id, fieldKey: key, tab: 'content' }
        );
      }
    }
    if (blk.type === 'LayoutContainer' && Array.isArray(blk.props.columns)) {
      blk.props.columns.forEach((col, colIdx) => {
        if (typeof col !== 'object' || col === null) return;
        const elements = (col as Record<string, unknown>).elements;
        if (!Array.isArray(elements)) return;
        elements.forEach((el) => {
          if (typeof el !== 'object' || el === null) return;
          const rec = el as Record<string, unknown>;
          if (rec.type === 'button') {
            checkHref(
              rec.href,
              `"${blockName(blk)}" (Coluna ${colIdx + 1} · Botão "${String(
                rec.label ?? 'Botão'
              )}")`,
              { kind: 'block', blockId: blk.id, tab: 'content' }
            );
          }
        });
      });
    }
  }

  if (linkIssueCount === 0) {
    items.push({
      id: 'links-ok',
      severity: 'ok',
      category: 'links',
      title: 'Links e CTAs configurados corretamente',
      description: 'Nenhum link vazio ou apontando para "#" foi encontrado.',
    });
  }

  // 5. Approximate WCAG AA Contrast Check on Sections
  let contrastIssueCount = 0;
  for (const blk of visibleBlocks) {
    const ws = blk.wrapperStyle;
    const hasCustomColors = Boolean(
      ws?.textColor ||
        ws?.subtextColor ||
        (ws?.backgroundType && ws.backgroundType !== 'inherit') ||
        ws?.backgroundColor
    );
    if (!hasCustomColors) continue;

    const bgHex = getSectionBackgroundHex(ws, siteTheme);
    if (!bgHex) continue;

    const autoTone = computeAutoTextTone(ws);
    const defaultTextHex =
      autoTone === 'light'
        ? '#09090B'
        : autoTone === 'dark'
        ? '#FFFFFF'
        : siteTheme.mode === 'light'
        ? '#111827'
        : '#F4F4F5';

    const primaryTextHex = ws?.textColor?.trim() || defaultTextHex;
    const primaryRatio = computeWcagContrastRatio(bgHex, primaryTextHex);

    if (primaryRatio !== null && primaryRatio < 4.5) {
      contrastIssueCount += 1;
      items.push({
        id: `contrast-primary-${blk.id}`,
        severity: primaryRatio < 3.0 ? 'error' : 'warning',
        category: 'contrast',
        title: `Contraste baixo em "${blockName(blk)}" (${primaryRatio.toFixed(1)}:1)`,
        description: `O texto (${primaryTextHex}) sobre o fundo (${bgHex}) está abaixo do mínimo WCAG AA (4.5:1).`,
        fixTarget: { kind: 'block', blockId: blk.id, tab: 'style' },
        fixLabel: 'Ajustar cores',
      });
    }

    if (ws?.subtextColor?.trim()) {
      const subRatio = computeWcagContrastRatio(bgHex, ws.subtextColor.trim());
      if (subRatio !== null && subRatio < 4.5) {
        contrastIssueCount += 1;
        items.push({
          id: `contrast-sub-${blk.id}`,
          severity: subRatio < 3.0 ? 'error' : 'warning',
          category: 'contrast',
          title: `Subtexto com baixo contraste em "${blockName(blk)}" (${subRatio.toFixed(
            1
          )}:1)`,
          description: `O subtexto (${ws.subtextColor.trim()}) sobre (${bgHex}) dificulta a leitura (WCAG AA exige 4.5:1).`,
          fixTarget: { kind: 'block', blockId: blk.id, tab: 'style' },
          fixLabel: 'Ajustar subtexto',
        });
      }
    }
  }

  if (contrastIssueCount === 0) {
    items.push({
      id: 'contrast-ok',
      severity: 'ok',
      category: 'contrast',
      title: 'Contraste de cores dentro do padrão WCAG AA',
      description: 'Todas as seções avaliadas mantêm legibilidade adequada.',
    });
  }

  const errorsCount = items.filter((i) => i.severity === 'error').length;
  const warningsCount = items.filter((i) => i.severity === 'warning').length;
  const passedCount = items.filter((i) => i.severity === 'ok').length;
  const score = Math.max(
    0,
    Math.min(100, 100 - errorsCount * 15 - warningsCount * 6)
  );

  return {
    score,
    errorsCount,
    warningsCount,
    passedCount,
    items,
  };
}
