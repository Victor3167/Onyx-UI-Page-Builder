import type { BlockSchemaDefinition, SchemaField } from '../registry/schemaTypes';
import { generateBuilderId, type BuilderBlock } from '../store/types';

export interface AiValidationSuccess {
  ok: true;
  summary: string;
  blocks: BuilderBlock[];
  warnings: string[];
}

export interface AiValidationFailure {
  ok: false;
  error: string;
  warnings: string[];
}

export type AiValidationResult = AiValidationSuccess | AiValidationFailure;

/**
 * Safely strips markdown code fences (```json ... ```) and extracts the outer JSON object.
 */
export function extractJsonFromModelText(raw: string): string {
  const trimmed = raw.trim();

  const fenceMatch = trimmed.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function sanitizeFieldValue(
  field: SchemaField,
  rawVal: unknown,
  fallbackVal: unknown
): unknown {
  if (rawVal === undefined || rawVal === null) return fallbackVal;

  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'image':
    case 'color':
      return typeof rawVal === 'string' ? rawVal : String(rawVal);

    case 'boolean':
      return typeof rawVal === 'boolean' ? rawVal : Boolean(rawVal);

    case 'number': {
      const n = typeof rawVal === 'number' ? rawVal : Number(rawVal);
      if (Number.isNaN(n)) return fallbackVal;
      let clamped = n;
      if (typeof field.min === 'number') clamped = Math.max(field.min, clamped);
      if (typeof field.max === 'number') clamped = Math.min(field.max, clamped);
      return clamped;
    }

    case 'select': {
      const normalized = field.valueType === 'number' ? Number(rawVal) : String(rawVal);
      if (field.options.length > 0) {
        const valid = field.options.some((opt) => opt.value === normalized);
        if (!valid) return fallbackVal ?? field.options[0].value;
      }
      return normalized;
    }

    case 'array': {
      if (!Array.isArray(rawVal)) return fallbackVal;
      if (!Array.isArray(field.itemSchema)) {
        return rawVal.map((item) => String(item));
      }
      const subFields = field.itemSchema as readonly SchemaField[];
      return rawVal.map((entry, idx) => {
        const rec =
          typeof entry === 'object' && entry !== null && !Array.isArray(entry)
            ? (entry as Record<string, unknown>)
            : {};
        const sanitizedObj: Record<string, unknown> = {
          id:
            typeof rec.id === 'string' && rec.id
              ? rec.id
              : generateBuilderId(`ai_i${idx}`),
        };
        for (const subField of subFields) {
          sanitizedObj[subField.key] = sanitizeFieldValue(
            subField,
            rec[subField.key],
            undefined
          );
        }
        return sanitizedObj;
      });
    }

    case 'object': {
      if (typeof rawVal !== 'object' || rawVal === null || Array.isArray(rawVal)) {
        return fallbackVal;
      }
      const rec = rawVal as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const subField of field.fields) {
        out[subField.key] = sanitizeFieldValue(subField, rec[subField.key], undefined);
      }
      return out;
    }
  }
}

export function validateAndBuildAiBlocks(
  rawInput: string | unknown,
  schemas: readonly BlockSchemaDefinition[]
): AiValidationResult {
  const warnings: string[] = [];
  let parsed: unknown = rawInput;

  if (typeof rawInput === 'string') {
    const cleaned = extractJsonFromModelText(rawInput);
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return {
        ok: false,
        error:
          'A resposta retornada pela IA não contém um JSON válido. Tente reformular o prompt ou usar o Modo Simulado.',
        warnings,
      };
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'O payload da IA deve ser um objeto JSON com a chave "blocks".',
      warnings,
    };
  }

  const root = parsed as Record<string, unknown>;
  if (!Array.isArray(root.blocks) || root.blocks.length === 0) {
    return {
      ok: false,
      error: 'Nenhum bloco válido foi encontrado na propriedade "blocks".',
      warnings,
    };
  }

  const schemaByType = new Map(schemas.map((s) => [s.type, s]));
  const builtBlocks: BuilderBlock[] = [];

  root.blocks.forEach((candidate, index) => {
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      warnings.push(`Bloco #${index + 1} ignorado: estrutura inválida.`);
      return;
    }

    const rec = candidate as Record<string, unknown>;
    const rawType = typeof rec.type === 'string' ? rec.type : '';
    const schema = schemaByType.get(rawType);

    if (!schema) {
      warnings.push(
        `Bloco "${rawType || 'desconhecido'}" ignorado: não registrado ou plugin desativado.`
      );
      return;
    }

    const defaultProps = schema.defaultProps();
    const rawProps =
      typeof rec.props === 'object' && rec.props !== null && !Array.isArray(rec.props)
        ? (rec.props as Record<string, unknown>)
        : {};

    const sanitizedProps: Record<string, unknown> = { ...defaultProps };
    for (const field of schema.fields) {
      if (field.key in rawProps) {
        sanitizedProps[field.key] = sanitizeFieldValue(
          field,
          rawProps[field.key],
          defaultProps[field.key]
        );
      }
    }

    builtBlocks.push({
      id: generateBuilderId('ai'),
      type: schema.type,
      props: sanitizedProps,
    });
  });

  if (builtBlocks.length === 0) {
    return {
      ok: false,
      error: 'Todos os blocos sugeridos foram rejeitados na validação de schema.',
      warnings,
    };
  }

  const summary =
    typeof root.summary === 'string' && root.summary.trim()
      ? root.summary.trim()
      : `${builtBlocks.length} seção(ões) gerada(s) e validada(s) contra o schema.`;

  return {
    ok: true,
    summary,
    blocks: builtBlocks,
    warnings,
  };
}
