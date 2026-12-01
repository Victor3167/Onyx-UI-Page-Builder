import type { BuilderBlockType, HeaderInspectorTab, InspectorTab } from '../store/types';

export type SchemaFieldType =
  | 'text'
  | 'textarea'
  | 'color'
  | 'radius'
  | 'icon'
  | 'select'
  | 'boolean'
  | 'image'
  | 'number'
  | 'array'
  | 'object';

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface BaseSchemaField {
  key: string;
  label: string;
  tab: InspectorTab | HeaderInspectorTab;
  description?: string;
  placeholder?: string;
  defaultValue?: unknown;
  inlineEditable?: boolean;
}

export interface TextSchemaField extends BaseSchemaField {
  type: 'text' | 'textarea' | 'image';
  allowPagePicker?: boolean;
}

export interface ColorSchemaField extends BaseSchemaField {
  type: 'color';
  swatches?: readonly string[];
}

export interface RadiusSchemaField extends BaseSchemaField {
  type: 'radius';
  allowInherit?: boolean;
}

export interface IconSchemaField extends BaseSchemaField {
  type: 'icon';
}

export interface SelectSchemaField extends BaseSchemaField {
  type: 'select';
  options: readonly SelectOption[];
  valueType?: 'string' | 'number';
  dynamicOptions?: 'collections' | 'pages';
}

export interface BooleanSchemaField extends BaseSchemaField {
  type: 'boolean';
}

export interface NumberSchemaField extends BaseSchemaField {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

export interface ArraySchemaField extends BaseSchemaField {
  type: 'array';
  itemLabelKey?: string;
  defaultItem: unknown;
  /** Single field for primitive arrays (e.g. string[]) or list of fields for object arrays */
  itemSchema: SchemaField | readonly SchemaField[];
}

export interface ObjectSchemaField extends BaseSchemaField {
  type: 'object';
  fields: readonly SchemaField[];
}

export type SchemaField =
  | TextSchemaField
  | ColorSchemaField
  | RadiusSchemaField
  | IconSchemaField
  | SelectSchemaField
  | BooleanSchemaField
  | NumberSchemaField
  | ArraySchemaField
  | ObjectSchemaField;

export type BlockCategory =
  | 'E-commerce'
  | 'Layout & Hero'
  | 'Social Proof'
  | 'Conversion'
  | 'CMS & Dinâmico'
  | 'Plugins';

export interface BlockChildrenConfig {
  propKey: string;
  containerLabel: string;
  itemLabelKey?: string;
}

export interface BlockSchemaDefinition {
  type: BuilderBlockType;
  label: string;
  description: string;
  category: BlockCategory;
  defaultProps: () => Record<string, unknown>;
  fields: readonly SchemaField[];
  childrenConfig?: BlockChildrenConfig;
}

function fieldToJsonSchema(field: SchemaField): Record<string, unknown> {
  const base: Record<string, unknown> = {
    title: field.label,
    ...(field.description ? { description: field.description } : {}),
  };

  switch (field.type) {
    case 'text':
    case 'textarea':
      return { ...base, type: 'string' };
    case 'image':
      return { ...base, type: 'string', format: 'uri' };
    case 'color':
      return { ...base, type: 'string', pattern: '^#[0-9A-Fa-f]{3,8}$' };
    case 'radius':
    case 'icon':
      return { ...base, type: 'string' };
    case 'boolean':
      return { ...base, type: 'boolean' };
    case 'number':
      return {
        ...base,
        type: 'number',
        ...(typeof field.min === 'number' ? { minimum: field.min } : {}),
        ...(typeof field.max === 'number' ? { maximum: field.max } : {}),
      };
    case 'select':
      return {
        ...base,
        type: field.valueType === 'number' ? 'number' : 'string',
        ...(field.options.length > 0
          ? { enum: field.options.map((opt) => opt.value) }
          : {}),
      };
    case 'array': {
      if (Array.isArray(field.itemSchema)) {
        const properties: Record<string, unknown> = {};
        for (const subField of field.itemSchema as readonly SchemaField[]) {
          properties[subField.key] = fieldToJsonSchema(subField);
        }
        return {
          ...base,
          type: 'array',
          items: {
            type: 'object',
            properties,
            additionalProperties: false,
          },
        };
      }
      return {
        ...base,
        type: 'array',
        items: fieldToJsonSchema(field.itemSchema as SchemaField),
      };
    }
    case 'object': {
      const properties: Record<string, unknown> = {};
      for (const subField of field.fields) {
        properties[subField.key] = fieldToJsonSchema(subField);
      }
      return {
        ...base,
        type: 'object',
        properties,
        additionalProperties: false,
      };
    }
  }
}

/**
 * Converts a BlockSchemaDefinition into a standard Draft 2020-12 JSON Schema
 * suitable for validation and AI Structured Outputs.
 */
export function toJsonSchema(
  definition: BlockSchemaDefinition
): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  for (const field of definition.fields) {
    properties[field.key] = fieldToJsonSchema(field);
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: definition.label,
    description: definition.description,
    type: 'object',
    properties,
    additionalProperties: false,
  };
}
