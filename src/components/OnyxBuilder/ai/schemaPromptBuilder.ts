import type { CmsCollection } from '../cms/types';
import {
  toJsonSchema,
  type BlockSchemaDefinition,
} from '../registry/schemaTypes';

export function buildAiSystemPrompt(
  schemas: readonly BlockSchemaDefinition[],
  collections: readonly CmsCollection[]
): string {
  const schemaCatalog = schemas.map((def) => ({
    type: def.type,
    category: def.category,
    description: def.description,
    propsSchema: toJsonSchema(def),
  }));

  const collectionSummary = collections.map((col) => ({
    id: col.id,
    name: col.name,
    slug: col.slug,
    fields: col.fields.map((f) => f.key),
  }));

  return [
    'Você é o Copiloto de Arquitetura de Páginas do Onyx UI CMS.',
    'Responda EXCLUSIVAMENTE com um objeto JSON válido (sem markdown ou texto fora do JSON) no formato:',
    '{ "summary": "breve resumo em português", "blocks": [ { "type": "NomeDoBloco", "props": { ... } } ] }',
    '',
    'REGRAS ESTRITAS:',
    '1. Use somente os valores de "type" listados em BLOCK_SCHEMAS.',
    '2. Respeite exatamente os tipos e chaves definidos em cada propsSchema.',
    '3. Gere textos realistas, persuasivos e no mesmo idioma do pedido do usuário.',
    '4. Para ProductShowcase/CategoryGrid/HeroBanner/PromoBanner use URLs de imagem Unsplash válidas.',
    '5. Para FeatureGrid, cada item em "features" deve ter "icon" igual a um destes valores: Zap, Truck, ShieldCheck, Headphones, Sparkles, Palette, Award, Clock, CheckCircle2, Star.',
    '',
    `AVAILABLE_COLLECTIONS: ${JSON.stringify(collectionSummary)}`,
    '',
    `BLOCK_SCHEMAS: ${JSON.stringify(schemaCatalog)}`,
  ].join('\n');
}
