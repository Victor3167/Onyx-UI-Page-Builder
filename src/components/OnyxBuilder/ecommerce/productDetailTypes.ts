import type { CmsCollectionItem } from '../cms/types';

export interface ProductSizeOption {
  label: string;
  priceDelta?: number;
  inStock?: boolean;
}

export interface ProductColorOption {
  name: string;
  hex: string;
  inStock?: boolean;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ResolvedProductDetailData {
  id: string;
  slug?: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  installments: string;
  inStock: boolean;
  images: string[];
  shortDescription: string;
  richDescription: string;
  sizes: ProductSizeOption[];
  colors: ProductColorOption[];
  specs: ProductSpecRow[];
}

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80';

export function parseGalleryFromItem(
  raw: unknown,
  primaryImage?: string
): string[] {
  const urls: string[] = [];
  if (primaryImage && primaryImage.trim()) {
    urls.push(primaryImage.trim());
  }
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === 'string' && entry.trim()) {
        urls.push(entry.trim());
      } else if (
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as Record<string, unknown>).url === 'string'
      ) {
        const u = String((entry as Record<string, unknown>).url).trim();
        if (u) urls.push(u);
      }
    }
  } else if (typeof raw === 'string' && raw.trim()) {
    const parts = raw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    urls.push(...parts);
  }
  const deduped = Array.from(new Set(urls));
  return deduped.length > 0 ? deduped : [DEFAULT_FALLBACK_IMAGE];
}

export function parseSizesFromItem(raw: unknown): ProductSizeOption[] {
  if (Array.isArray(raw)) {
    const out: ProductSizeOption[] = [];
    for (const entry of raw) {
      if (typeof entry === 'string' && entry.trim()) {
        out.push({ label: entry.trim(), inStock: true });
      } else if (typeof entry === 'object' && entry !== null) {
        const rec = entry as Record<string, unknown>;
        const label = String(rec.label ?? rec.name ?? '').trim();
        if (!label) continue;
        out.push({
          label,
          priceDelta:
            typeof rec.priceDelta === 'number' && !Number.isNaN(rec.priceDelta)
              ? rec.priceDelta
              : 0,
          inStock: typeof rec.inStock === 'boolean' ? rec.inStock : true,
        });
      }
    }
    return out;
  }

  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((token) => {
        const [labelPart, deltaPart] = token.split('|');
        const delta = deltaPart ? Number.parseFloat(deltaPart.trim()) : 0;
        return {
          label: labelPart.trim(),
          priceDelta: Number.isNaN(delta) ? 0 : delta,
          inStock: true,
        };
      });
  }

  return [];
}

export function parseColorsFromItem(raw: unknown): ProductColorOption[] {
  if (Array.isArray(raw)) {
    const out: ProductColorOption[] = [];
    for (const entry of raw) {
      if (typeof entry === 'object' && entry !== null) {
        const rec = entry as Record<string, unknown>;
        const name = String(rec.name ?? rec.label ?? '').trim();
        const hex = String(rec.hex ?? '#111827').trim();
        if (!name) continue;
        out.push({
          name,
          hex,
          inStock: typeof rec.inStock === 'boolean' ? rec.inStock : true,
        });
      }
    }
    return out;
  }

  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((token) => {
        const [namePart, hexPart] = token.split(':');
        return {
          name: namePart.trim(),
          hex: hexPart?.trim() || '#111827',
          inStock: true,
        };
      });
  }

  return [];
}

export function parseSpecsFromItem(raw: unknown): ProductSpecRow[] {
  if (Array.isArray(raw)) {
    const out: ProductSpecRow[] = [];
    for (const entry of raw) {
      if (typeof entry === 'object' && entry !== null) {
        const rec = entry as Record<string, unknown>;
        const label = String(rec.label ?? rec.key ?? '').trim();
        const value = String(rec.value ?? '').trim();
        if (label) out.push({ label, value });
      }
    }
    return out;
  }

  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) return { label: line, value: 'Sim' };
        return {
          label: line.slice(0, colonIdx).trim(),
          value: line.slice(colonIdx + 1).trim(),
        };
      });
  }

  return [];
}

export function resolveProductDetailData(
  props: Record<string, unknown>,
  activeItem: CmsCollectionItem | null
): ResolvedProductDetailData {
  if (activeItem) {
    const d = activeItem.data;
    const primaryImage =
      typeof d.image === 'string'
        ? d.image
        : typeof d.coverImage === 'string'
        ? d.coverImage
        : typeof d.imageUrl === 'string'
        ? d.imageUrl
        : typeof props.imageUrl === 'string'
        ? props.imageUrl
        : '';

    const price =
      typeof d.price === 'number' && !Number.isNaN(d.price)
        ? d.price
        : typeof props.price === 'number'
        ? props.price
        : 299;

    const sizes = parseSizesFromItem(d.sizes ?? props.sizes);
    const colors = parseColorsFromItem(d.colors ?? props.colors);
    const specs = parseSpecsFromItem(d.specs ?? props.specs);
    const shortDesc =
      typeof d.summary === 'string' && d.summary
        ? d.summary
        : typeof d.excerpt === 'string' && d.excerpt
        ? d.excerpt
        : typeof props.description === 'string'
        ? props.description
        : '';
    const richDesc =
      typeof d.content === 'string' && d.content
        ? d.content
        : typeof d.richDescription === 'string' && d.richDescription
        ? d.richDescription
        : shortDesc;

    return {
      id: activeItem.id,
      slug: activeItem.slug,
      name: activeItem.title || String(props.name ?? 'Produto Onyx'),
      sku:
        typeof d.sku === 'string' && d.sku.trim()
          ? d.sku.trim()
          : `ONX-${activeItem.slug.slice(0, 6).toUpperCase()}`,
      category:
        typeof d.category === 'string' && d.category.trim()
          ? d.category.trim()
          : String(props.category ?? 'Catálogo'),
      price,
      compareAtPrice:
        typeof d.compareAtPrice === 'number' ? d.compareAtPrice : undefined,
      installments:
        typeof d.installments === 'string' && d.installments.trim()
          ? d.installments
          : `10x de ${(price / 10).toFixed(2).replace('.', ',')} sem juros`,
      inStock: typeof d.inStock === 'boolean' ? d.inStock : true,
      images: parseGalleryFromItem(d.gallery ?? props.gallery, primaryImage),
      shortDescription: shortDesc,
      richDescription: richDesc,
      sizes:
        sizes.length > 0
          ? sizes
          : [
              { label: 'P', inStock: true },
              { label: 'M', inStock: true },
              { label: 'G', inStock: true },
              { label: 'GG', inStock: true },
            ],
      colors:
        colors.length > 0
          ? colors
          : [
              { name: 'Preto Ônix', hex: '#111827', inStock: true },
              { name: 'Esmeralda', hex: '#16A34A', inStock: true },
            ],
      specs:
        specs.length > 0
          ? specs
          : [
              { label: 'Garantia', value: '12 meses oficial Onyx' },
              { label: 'Envio', value: 'Pronta entrega · Despacho em 24h' },
            ],
    };
  }

  const fallbackPrice =
    typeof props.price === 'number' && !Number.isNaN(props.price)
      ? props.price
      : 349;
  const fallbackSizes = parseSizesFromItem(props.sizes);
  const fallbackColors = parseColorsFromItem(props.colors);
  const fallbackSpecs = parseSpecsFromItem(props.specs);

  return {
    id: String(props.productId ?? 'prod_standalone'),
    name: String(props.name ?? 'Onyx Chrono Steel'),
    sku: String(props.sku ?? 'ONX-CHRONO-01'),
    category: String(props.category ?? 'Destaques'),
    price: fallbackPrice,
    compareAtPrice:
      typeof props.compareAtPrice === 'number' ? props.compareAtPrice : 429,
    installments: String(
      props.installments ??
        `10x de R$ ${(fallbackPrice / 10).toFixed(2).replace('.', ',')} sem juros`
    ),
    inStock: typeof props.inStock === 'boolean' ? props.inStock : true,
    images: parseGalleryFromItem(
      props.gallery,
      typeof props.imageUrl === 'string'
        ? props.imageUrl
        : DEFAULT_FALLBACK_IMAGE
    ),
    shortDescription: String(
      props.description ??
        'Acabamento premium, engenharia de precisão e garantia oficial Onyx.'
    ),
    richDescription: String(
      props.richDescription ??
        props.description ??
        '<p>Desenvolvido com materiais selecionados para máximo conforto e durabilidade no uso diário.</p>'
    ),
    sizes:
      fallbackSizes.length > 0
        ? fallbackSizes
        : [
            { label: 'P', priceDelta: 0, inStock: true },
            { label: 'M', priceDelta: 0, inStock: true },
            { label: 'G', priceDelta: 0, inStock: true },
            { label: 'GG', priceDelta: 20, inStock: true },
          ],
    colors:
      fallbackColors.length > 0
        ? fallbackColors
        : [
            { name: 'Preto', hex: '#111827', inStock: true },
            { name: 'Prata', hex: '#D4D4D8', inStock: true },
            { name: 'Esmeralda', hex: '#16A34A', inStock: true },
          ],
    specs:
      fallbackSpecs.length > 0
        ? fallbackSpecs
        : [
            { label: 'Material', value: 'Aço Escovado / Polímero Técnico' },
            { label: 'Garantia', value: '12 meses oficial Onyx' },
            { label: 'Envio', value: 'Todo o Brasil em até 48h' },
          ],
  };
}
