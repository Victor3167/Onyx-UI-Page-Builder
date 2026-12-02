import React from 'react';
import type {
  CustomPluginDefinition,
  CustomPluginFieldDef,
  CustomPluginFieldType,
} from '../cms/types';
import { slugify } from '../cms/types';
import type { SchemaField } from '../registry/schemaTypes';
import type {
  OnyxBuilderPlugin,
  PluginBlockRegistration,
  PluginScriptInjection,
} from './types';
import { registerPlugin, unregisterPlugin } from './pluginRegistry';
import { scopeCustomCssToCanvas } from './customCodeUtils';

function escapeHtmlValue(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeCustomPluginHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(?:object|embed|applet)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}

export function interpolateCustomPluginHtml(
  template: string,
  props: Record<string, unknown>
): string {
  const safeTemplate = sanitizeCustomPluginHtml(template);
  return safeTemplate.replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (_match, key: string) => {
    const val = props[key];
    if (val === undefined || val === null) return '';
    return escapeHtmlValue(String(val));
  });
}

function mapCustomFieldToSchema(def: CustomPluginFieldDef): SchemaField {
  const baseLabel = def.label || def.key;
  switch (def.type) {
    case 'textarea':
      return {
        key: def.key,
        label: baseLabel,
        type: 'textarea',
        tab: 'content',
        defaultValue: def.defaultValue ?? '',
      };
    case 'color':
      return {
        key: def.key,
        label: baseLabel,
        type: 'color',
        tab: 'content',
        defaultValue: def.defaultValue ?? '#16A34A',
      };
    case 'image':
      return {
        key: def.key,
        label: baseLabel,
        type: 'image',
        tab: 'content',
        defaultValue: def.defaultValue ?? '',
      };
    case 'url':
    case 'text':
    default:
      return {
        key: def.key,
        label: baseLabel,
        type: 'text',
        tab: 'content',
        defaultValue: def.defaultValue ?? '',
      };
  }
}

export function compileCustomPlugin(
  def: CustomPluginDefinition
): OnyxBuilderPlugin {
  const blocks: PluginBlockRegistration[] = [];
  const blockType = def.blockType?.trim();

  if (blockType && def.htmlTemplate.trim()) {
    const fields: SchemaField[] = (def.fields ?? []).map(mapCustomFieldToSchema);
    const defaultPropsObj: Record<string, unknown> = {};
    for (const f of def.fields ?? []) {
      defaultPropsObj[f.key] = f.defaultValue ?? '';
    }
    const scopeAttr = `custom-blk-${def.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const scopedCss = def.cssTemplate.trim()
      ? scopeCustomCssToCanvas(
          def.cssTemplate,
          `[data-custom-plugin-block="${scopeAttr}"]`
        )
      : '';

    blocks.push({
      schema: {
        type: blockType,
        label: def.blockLabel?.trim() || def.name,
        description:
          def.blockDescription?.trim() ||
          def.description ||
          'Bloco criado por plugin personalizado.',
        category: 'Plugins',
        defaultProps: () => ({ ...defaultPropsObj }),
        fields,
      },
      render: (props: Record<string, unknown>) => {
        const html = interpolateCustomPluginHtml(def.htmlTemplate, {
          ...defaultPropsObj,
          ...props,
        });
        return (
          <div data-custom-plugin-block={scopeAttr} className="w-full">
            {scopedCss && <style>{scopedCss}</style>}
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        );
      },
    });
  }

  const scripts: PluginScriptInjection[] = [];
  if (def.headCode && def.headCode.trim()) {
    scripts.push({
      id: `${def.id}-head`,
      name: `${def.name} (Head)`,
      placement: 'head',
      getCode: () => def.headCode ?? '',
    });
  }
  if (def.bodyEndCode && def.bodyEndCode.trim()) {
    scripts.push({
      id: `${def.id}-body`,
      name: `${def.name} (Body End)`,
      placement: 'body-end',
      getCode: () => def.bodyEndCode ?? '',
    });
  }

  return {
    id: def.id,
    name: def.name,
    version: def.version || '1.0.0',
    description: def.description,
    category: 'custom',
    isCustom: true,
    blocks,
    scripts,
  };
}

/**
 * Registers all custom plugins in `defs` and unregisters any custom plugin IDs that were removed.
 * Returns the active list of registered custom plugin IDs.
 */
export function syncCustomPluginsRegistry(
  defs: readonly CustomPluginDefinition[],
  previousCustomIds: readonly string[] = []
): string[] {
  const nextIds = new Set(defs.map((d) => d.id));
  for (const prevId of previousCustomIds) {
    if (!nextIds.has(prevId)) {
      unregisterPlugin(prevId);
    }
  }
  for (const def of defs) {
    registerPlugin(compileCustomPlugin(def));
  }
  return Array.from(nextIds);
}

const VALID_FIELD_TYPES = new Set<CustomPluginFieldType>([
  'text',
  'textarea',
  'color',
  'image',
  'url',
]);

export function validateCustomPluginImportJson(
  rawJson: string
): { ok: true; plugin: CustomPluginDefinition } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'O JSON informado não é válido.' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'O arquivo JSON precisa conter um objeto de definição de plugin.',
    };
  }

  const rec = parsed as Record<string, unknown>;
  const name = typeof rec.name === 'string' ? rec.name.trim() : '';
  if (!name) {
    return { ok: false, error: 'Campo obrigatório ausente: "name".' };
  }

  const now = new Date().toISOString();
  const id =
    typeof rec.id === 'string' && rec.id.trim()
      ? slugify(rec.id.trim()) || `custom-${Date.now().toString(36)}`
      : `custom-${slugify(name) || Date.now().toString(36)}`;

  const fields: CustomPluginFieldDef[] = Array.isArray(rec.fields)
    ? rec.fields
        .filter(
          (f): f is Record<string, unknown> =>
            typeof f === 'object' && f !== null
        )
        .map((f, idx) => {
          const rawType = String(f.type ?? 'text');
          const type: CustomPluginFieldType = VALID_FIELD_TYPES.has(
            rawType as CustomPluginFieldType
          )
            ? (rawType as CustomPluginFieldType)
            : 'text';
          return {
            key:
              typeof f.key === 'string' && f.key.trim()
                ? f.key.trim().replace(/[^a-zA-Z0-9_-]/g, '')
                : `field_${idx + 1}`,
            label:
              typeof f.label === 'string' && f.label.trim()
                ? f.label.trim()
                : `Campo ${idx + 1}`,
            type,
            defaultValue:
              typeof f.defaultValue === 'string' ? f.defaultValue : '',
          };
        })
    : [];

  return {
    ok: true,
    plugin: {
      id,
      name,
      version:
        typeof rec.version === 'string' && rec.version.trim()
          ? rec.version.trim()
          : '1.0.0',
      description:
        typeof rec.description === 'string'
          ? rec.description
          : 'Plugin importado via JSON.',
      blockType:
        typeof rec.blockType === 'string' && rec.blockType.trim()
          ? rec.blockType.trim().replace(/[^a-zA-Z0-9_-]/g, '')
          : undefined,
      blockLabel:
        typeof rec.blockLabel === 'string' && rec.blockLabel.trim()
          ? rec.blockLabel.trim()
          : name,
      blockDescription:
        typeof rec.blockDescription === 'string'
          ? rec.blockDescription
          : undefined,
      fields,
      htmlTemplate:
        typeof rec.htmlTemplate === 'string' ? rec.htmlTemplate : '',
      cssTemplate: typeof rec.cssTemplate === 'string' ? rec.cssTemplate : '',
      headCode: typeof rec.headCode === 'string' ? rec.headCode : undefined,
      bodyEndCode:
        typeof rec.bodyEndCode === 'string' ? rec.bodyEndCode : undefined,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : now,
      updatedAt: now,
    },
  };
}
