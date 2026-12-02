export type GoogleFontCategory = 'sans-serif' | 'serif' | 'display' | 'monospace';

export interface ImportedGoogleFont {
  family: string;
  weights: number[];
  category?: GoogleFontCategory;
  sourceUrl?: string;
}

export interface GoogleFontCatalogEntry {
  family: string;
  category: GoogleFontCategory;
  weights: readonly number[];
  popular?: boolean;
}

export const GOOGLE_FONTS_CATALOG: readonly GoogleFontCatalogEntry[] = [
  { family: 'Inter', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'Plus Jakarta Sans', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'Sora', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'Space Grotesk', category: 'sans-serif', weights: [300, 400, 500, 600, 700], popular: true },
  { family: 'Outfit', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'Poppins', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'Montserrat', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], popular: true },
  { family: 'DM Sans', category: 'sans-serif', weights: [400, 500, 600, 700], popular: true },
  { family: 'Manrope', category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800] },
  { family: 'Playfair Display', category: 'serif', weights: [400, 500, 600, 700, 800], popular: true },
  { family: 'Merriweather', category: 'serif', weights: [300, 400, 700] },
  { family: 'Lora', category: 'serif', weights: [400, 500, 600, 700] },
  { family: 'Syne', category: 'display', weights: [400, 500, 600, 700, 800] },
  { family: 'Oswald', category: 'display', weights: [300, 400, 500, 600, 700] },
  { family: 'Bebas Neue', category: 'display', weights: [400] },
  { family: 'JetBrains Mono', category: 'monospace', weights: [400, 500, 600, 700] },
] as const;

export const DEFAULT_SYSTEM_FONT_OPTIONS: readonly { label: string; value: string }[] = [
  { label: 'Inter (Padrão Moderno)', value: 'Inter, system-ui, -apple-system, sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' },
  { label: 'DM Sans', value: '"DM Sans", system-ui, -apple-system, sans-serif' },
  { label: 'Playfair Display (Editorial)', value: '"Playfair Display", Georgia, serif' },
  { label: 'JetBrains Mono (Tech)', value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: 'System UI (Nativa)', value: 'system-ui, -apple-system, sans-serif' },
];

const GENERIC_SYSTEM_FONTS = new Set([
  'system-ui',
  '-apple-system',
  'blinkmacsystemfont',
  'segoe ui',
  'sans-serif',
  'serif',
  'monospace',
  'ui-monospace',
  'ui-sans-serif',
  'ui-serif',
  'georgia',
  'arial',
  'helvetica',
  'inherit',
]);

const CATALOG_BY_FAMILY_LOWER = new Map<string, GoogleFontCatalogEntry>(
  GOOGLE_FONTS_CATALOG.map((entry) => [entry.family.toLowerCase(), entry])
);

function sanitizeWeights(rawWeights?: readonly number[]): number[] {
  const valid = (rawWeights ?? [])
    .map((w) => Math.round(Number(w)))
    .filter((w) => w >= 100 && w <= 900);
  if (valid.length === 0) return [400, 600, 700];
  return Array.from(new Set(valid)).sort((a, b) => a - b);
}

export function formatFontFamilyCss(
  family: string,
  category?: GoogleFontCategory
): string {
  const clean = family.replace(/[;<>{}\n\r]/g, '').trim();
  if (!clean) return 'Inter, system-ui, -apple-system, sans-serif';
  if (clean.includes(',') || GENERIC_SYSTEM_FONTS.has(clean.toLowerCase())) {
    return clean;
  }
  const resolvedCategory =
    category ?? CATALOG_BY_FAMILY_LOWER.get(clean.toLowerCase())?.category;
  const fallback =
    resolvedCategory === 'serif'
      ? 'Georgia, serif'
      : resolvedCategory === 'monospace'
      ? 'ui-monospace, monospace'
      : 'system-ui, -apple-system, sans-serif';
  const quoted = /\s/.test(clean) ? `"${clean.replace(/"/g, '')}"` : clean;
  return `${quoted}, ${fallback}`;
}

export function extractPrimaryFontName(cssValue?: string): string | null {
  if (!cssValue || typeof cssValue !== 'string') return null;
  const firstToken = cssValue.split(',')[0]?.trim();
  if (!firstToken) return null;
  const unquoted = firstToken.replace(/^['"]+|['"]+$/g, '').trim();
  if (!unquoted) return null;
  if (GENERIC_SYSTEM_FONTS.has(unquoted.toLowerCase())) return null;
  return unquoted;
}

function parseWeightsSpec(spec: string | undefined): number[] {
  if (!spec) return [400, 600, 700];
  const atIndex = spec.indexOf('@');
  const rawBody = atIndex >= 0 ? spec.slice(atIndex + 1) : spec;
  const isItalicTuple = spec.toLowerCase().includes('ital');
  const parts = rawBody.split(';').map((p) => p.trim()).filter(Boolean);
  const weights: number[] = [];

  for (const part of parts) {
    const segment = isItalicTuple && part.includes(',') ? part.split(',').pop() ?? '' : part;
    if (segment.includes('..')) {
      const [startStr, endStr] = segment.split('..');
      const start = Math.max(100, Math.min(900, Math.round(Number(startStr))));
      const end = Math.max(100, Math.min(900, Math.round(Number(endStr))));
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        for (let w = start; w <= end; w += 100) {
          weights.push(w);
        }
      }
    } else {
      const n = Number(segment);
      if (!Number.isNaN(n) && n >= 100 && n <= 900) {
        weights.push(Math.round(n));
      }
    }
  }

  return sanitizeWeights(weights);
}

function normalizeFamilyName(rawName: string): string {
  const plusDecoded = rawName.replace(/\+/g, ' ');
  let decoded = plusDecoded;
  try {
    decoded = decodeURIComponent(plusDecoded);
  } catch {
    decoded = plusDecoded;
  }
  return decoded.replace(/\s+/g, ' ').trim();
}

export type ParseGoogleFontResult =
  | { ok: true; fonts: ImportedGoogleFont[] }
  | { ok: false; error: string };

/**
 * Parses either a plain font name ("Plus Jakarta Sans", "Plus+Jakarta+Sans"),
 * a Google Fonts `<link href="...">` snippet, or a direct Google Fonts URL.
 */
export function parseGoogleFontInput(raw: string): ParseGoogleFontResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Informe o nome da fonte ou cole o link do Google Fonts.' };
  }

  // 1. Extract href from <link ... href="...">
  let candidateUrl: string | null = null;
  if (/^<link\b/i.test(trimmed)) {
    const match = trimmed.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!match || !match[1]) {
      return { ok: false, error: 'Não foi possível encontrar o atributo href na tag <link>.' };
    }
    candidateUrl = match[1].trim();
  } else if (/^https?:\/\//i.test(trimmed) || trimmed.includes('fonts.googleapis.com')) {
    candidateUrl = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
  }

  if (candidateUrl !== null) {
    let parsed: URL;
    try {
      parsed = new URL(candidateUrl);
    } catch {
      return { ok: false, error: 'URL do Google Fonts inválida.' };
    }

    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'fonts.googleapis.com') {
      return {
        ok: false,
        error: 'Apenas URLs HTTPS oficiais de fonts.googleapis.com são permitidas.',
      };
    }

    const familyParams = parsed.searchParams.getAll('family');
    if (familyParams.length === 0) {
      return { ok: false, error: 'Nenhum parâmetro ?family= encontrado na URL do Google Fonts.' };
    }

    const parsedFonts: ImportedGoogleFont[] = [];
    for (const rawParam of familyParams) {
      // css2 syntax: "Family+Name:ital,wght@0,400;0,700" OR css1 syntax: "Family+Name:400,700"
      const colonIdx = rawParam.indexOf(':');
      const rawFamilyPart = colonIdx >= 0 ? rawParam.slice(0, colonIdx) : rawParam;
      const specPart = colonIdx >= 0 ? rawParam.slice(colonIdx + 1) : undefined;
      const family = normalizeFamilyName(rawFamilyPart);

      if (!family || !/^[a-zA-Z0-9\s-]+$/.test(family) || family.length < 2 || family.length > 64) {
        continue;
      }

      const weights =
        specPart && !specPart.includes('@') && specPart.includes(',')
          ? sanitizeWeights(specPart.split(',').map((s) => Number(s.trim())))
          : parseWeightsSpec(specPart);

      const catalogMatch = CATALOG_BY_FAMILY_LOWER.get(family.toLowerCase());
      parsedFonts.push({
        family,
        weights,
        category: catalogMatch?.category ?? 'sans-serif',
        sourceUrl: candidateUrl,
      });
    }

    if (parsedFonts.length === 0) {
      return { ok: false, error: 'Nenhuma família de fonte válida encontrada na URL.' };
    }

    return { ok: true, fonts: parsedFonts };
  }

  // 2. Plain font family name (supports Plus+Jakarta+Sans or Plus Jakarta Sans)
  const family = normalizeFamilyName(trimmed);
  if (family.length < 2 || family.length > 64 || !/^[a-zA-Z0-9\s-]+$/.test(family)) {
    return {
      ok: false,
      error: 'Nome de fonte inválido. Use apenas letras, números, espaços ou hífen (ex: Roboto Slab).',
    };
  }

  const catalogMatch = CATALOG_BY_FAMILY_LOWER.get(family.toLowerCase());
  return {
    ok: true,
    fonts: [
      {
        family: catalogMatch?.family ?? family,
        weights: catalogMatch ? [...catalogMatch.weights] : [400, 500, 600, 700],
        category: catalogMatch?.category ?? 'sans-serif',
      },
    ],
  };
}

export function buildGoogleFontsStylesheetUrl(
  fonts: readonly ImportedGoogleFont[],
  subsetText?: string
): string | null {
  if (!fonts || fonts.length === 0) return null;

  const merged = new Map<string, Set<number>>();
  for (const font of fonts) {
    const cleanFamily = normalizeFamilyName(font.family);
    if (!cleanFamily || GENERIC_SYSTEM_FONTS.has(cleanFamily.toLowerCase())) continue;
    let weightSet = merged.get(cleanFamily);
    if (!weightSet) {
      weightSet = new Set<number>();
      merged.set(cleanFamily, weightSet);
    }
    for (const w of sanitizeWeights(font.weights)) {
      weightSet.add(w);
    }
  }

  if (merged.size === 0) return null;

  const queryParts: string[] = [];
  for (const [family, weightSet] of merged.entries()) {
    const encodedFamily = encodeURIComponent(family).replace(/%20/g, '+');
    const sortedWeights = Array.from(weightSet).sort((a, b) => a - b);
    queryParts.push(`family=${encodedFamily}:wght@${sortedWeights.join(';')}`);
  }

  let url = `https://fonts.googleapis.com/css2?${queryParts.join('&')}&display=swap`;
  if (subsetText && subsetText.trim().length > 0) {
    const uniqueChars = Array.from(new Set(subsetText.split(''))).join('');
    url += `&text=${encodeURIComponent(uniqueChars)}`;
  }
  return url;
}

export interface ThemeFontSourcesInput {
  fontFamily?: string;
  headingFont?: string;
  bodyFont?: string;
  buttonFont?: string;
  importedGoogleFonts?: readonly ImportedGoogleFont[];
}

export interface BlockFontSourceInput {
  wrapperStyle?: {
    headingTypography?: { fontFamily?: string };
    bodyTypography?: { fontFamily?: string };
  };
}

/**
 * Collects all imported Google Fonts plus any Google Font families referenced in
 * theme roles or per-section typography overrides so they always load cleanly.
 */
export function collectThemeGoogleFonts(
  siteTheme: ThemeFontSourcesInput,
  blocks?: readonly BlockFontSourceInput[]
): ImportedGoogleFont[] {
  const byFamilyLower = new Map<string, ImportedGoogleFont>();

  const upsert = (
    familyName: string,
    weights: readonly number[],
    category?: GoogleFontCategory,
    sourceUrl?: string
  ) => {
    const clean = normalizeFamilyName(familyName);
    if (!clean || GENERIC_SYSTEM_FONTS.has(clean.toLowerCase())) return;
    const key = clean.toLowerCase();
    const existing = byFamilyLower.get(key);
    const catalogMatch = CATALOG_BY_FAMILY_LOWER.get(key);
    if (existing) {
      existing.weights = sanitizeWeights([...existing.weights, ...weights]);
      if (!existing.category && (category ?? catalogMatch?.category)) {
        existing.category = category ?? catalogMatch?.category;
      }
      if (!existing.sourceUrl && sourceUrl) {
        existing.sourceUrl = sourceUrl;
      }
      return;
    }
    byFamilyLower.set(key, {
      family: catalogMatch?.family ?? clean,
      weights: sanitizeWeights(weights.length > 0 ? weights : catalogMatch?.weights),
      category: category ?? catalogMatch?.category ?? 'sans-serif',
      ...(sourceUrl ? { sourceUrl } : {}),
    });
  };

  for (const imported of siteTheme.importedGoogleFonts ?? []) {
    upsert(imported.family, imported.weights, imported.category, imported.sourceUrl);
  }

  const themeStacks = [
    siteTheme.fontFamily,
    siteTheme.headingFont,
    siteTheme.bodyFont,
    siteTheme.buttonFont,
  ];
  for (const stack of themeStacks) {
    const name = extractPrimaryFontName(stack);
    if (name) {
      upsert(name, [400, 500, 600, 700]);
    }
  }

  for (const block of blocks ?? []) {
    const headFont = extractPrimaryFontName(
      block.wrapperStyle?.headingTypography?.fontFamily
    );
    if (headFont) upsert(headFont, [400, 500, 600, 700]);

    const bodyFont = extractPrimaryFontName(
      block.wrapperStyle?.bodyTypography?.fontFamily
    );
    if (bodyFont) upsert(bodyFont, [400, 500, 600, 700]);
  }

  return Array.from(byFamilyLower.values());
}

export function syncGoogleFontsInDocumentHead(
  fonts: readonly ImportedGoogleFont[],
  linkId = 'onyx-google-fonts-stylesheet',
  subsetText?: string
): void {
  if (typeof document === 'undefined' || !document.head) return;

  const url = buildGoogleFontsStylesheetUrl(fonts, subsetText);
  const existing = document.getElementById(linkId) as HTMLLinkElement | null;

  if (!url) {
    existing?.remove();
    return;
  }

  // Ensure preconnect links exist once
  if (!document.getElementById('onyx-gf-preconnect-api')) {
    const pre1 = document.createElement('link');
    pre1.id = 'onyx-gf-preconnect-api';
    pre1.rel = 'preconnect';
    pre1.href = 'https://fonts.googleapis.com';
    document.head.appendChild(pre1);
  }
  if (!document.getElementById('onyx-gf-preconnect-static')) {
    const pre2 = document.createElement('link');
    pre2.id = 'onyx-gf-preconnect-static';
    pre2.rel = 'preconnect';
    pre2.href = 'https://fonts.gstatic.com';
    pre2.crossOrigin = 'anonymous';
    document.head.appendChild(pre2);
  }

  if (existing) {
    if (existing.href !== url) {
      existing.href = url;
    }
  } else {
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  }
}

export function buildAvailableFontOptions(
  importedFonts?: readonly ImportedGoogleFont[]
): { label: string; value: string }[] {
  const options: { label: string; value: string }[] = [...DEFAULT_SYSTEM_FONT_OPTIONS];
  const seenFamilies = new Set<string>();
  for (const opt of options) {
    const primary = extractPrimaryFontName(opt.value);
    if (primary) seenFamilies.add(primary.toLowerCase());
  }

  for (const font of importedFonts ?? []) {
    const clean = normalizeFamilyName(font.family);
    if (!clean || seenFamilies.has(clean.toLowerCase())) continue;
    seenFamilies.add(clean.toLowerCase());
    options.push({
      label: `${clean} (Google Font)`,
      value: formatFontFamilyCss(clean, font.category),
    });
  }

  return options;
}
