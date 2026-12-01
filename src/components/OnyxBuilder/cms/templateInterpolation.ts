import type { CmsCollectionItem } from './types';

function resolvePlaceholderValue(
  key: string,
  item: CmsCollectionItem
): string | null {
  if (key === 'title') return item.title;
  if (key === 'slug') return item.slug;
  if (key === 'status') return item.status;

  const val = item.data[key];
  if (val === undefined || val === null) return null;
  return String(val);
}

export function interpolateTemplateString(
  template: string,
  item: CmsCollectionItem | null
): string {
  if (!item || !template.includes('{{')) return template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (full, key: string) => {
    const resolved = resolvePlaceholderValue(key, item);
    return resolved !== null ? resolved : full;
  });
}

function interpolateValue(
  value: unknown,
  item: CmsCollectionItem
): unknown {
  if (typeof value === 'string') {
    return interpolateTemplateString(value, item);
  }
  if (Array.isArray(value)) {
    return value.map((entry) => interpolateValue(entry, item));
  }
  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = interpolateValue(v, item);
    }
    return result;
  }
  return value;
}

/**
 * Resolves {{field}} placeholders inside block props when rendering a dynamic collection template page.
 */
export function interpolateTemplateProps(
  props: Record<string, unknown>,
  item: CmsCollectionItem | null
): Record<string, unknown> {
  if (!item) return props;
  return interpolateValue(props, item) as Record<string, unknown>;
}
