import type { CmsCollection } from '../cms/types';
import type { BlockSchemaDefinition } from '../registry/schemaTypes';
import { buildAiSystemPrompt } from './schemaPromptBuilder';
import {
  validateAndBuildAiBlocks,
  type AiValidationResult,
} from './validateAiResponse';

export interface AiGenerateRequest {
  prompt: string;
  schemas: readonly BlockSchemaDefinition[];
  collections: readonly CmsCollection[];
  preferMock?: boolean;
}

export interface AiGenerateResponse {
  mode: 'live' | 'mock';
  systemPrompt: string;
  result: AiValidationResult;
}

export type AiPageGenerator = (params: {
  prompt: string;
  systemPrompt: string;
  schemas: readonly BlockSchemaDefinition[];
  collections: readonly CmsCollection[];
}) => Promise<string | unknown>;

interface ViteMetaEnvShape {
  VITE_AI_API_KEY?: string;
  VITE_AI_API_URL?: string;
  VITE_AI_MODEL?: string;
}

function readAiEnvConfig(): {
  apiKey?: string;
  apiUrl: string;
  model: string;
} {
  const env = (
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: ViteMetaEnvShape }).env
      ? (import.meta as unknown as { env: ViteMetaEnvShape }).env
      : {}
  ) as ViteMetaEnvShape;

  return {
    apiKey: env.VITE_AI_API_KEY?.trim() || undefined,
    apiUrl:
      env.VITE_AI_API_URL?.trim() ||
      'https://api.openai.com/v1/chat/completions',
    model: env.VITE_AI_MODEL?.trim() || 'gpt-4o-mini',
  };
}

export function hasConfiguredAiKey(): boolean {
  return Boolean(readAiEnvConfig().apiKey);
}

/**
 * Deterministic schema-aware mock generator used automatically when VITE_AI_API_KEY is absent.
 */
function buildMockJsonPayload(
  prompt: string,
  schemas: readonly BlockSchemaDefinition[],
  collections: readonly CmsCollection[]
): Record<string, unknown> {
  const lower = prompt.toLowerCase();
  const availableTypes = new Set(schemas.map((s) => s.type));
  const blocks: Array<{ type: string; props: Record<string, unknown> }> = [];

  const isSaas =
    lower.includes('saas') ||
    lower.includes('preço') ||
    lower.includes('preco') ||
    lower.includes('pricing') ||
    lower.includes('faq');
  const isPromo =
    lower.includes('promo') ||
    lower.includes('black friday') ||
    lower.includes('desconto') ||
    lower.includes('oferta');
  const isEcommerce =
    lower.includes('loja') ||
    lower.includes('produto') ||
    lower.includes('e-commerce') ||
    lower.includes('ecommerce');
  const isBlog =
    lower.includes('blog') ||
    lower.includes('artigo') ||
    lower.includes('conteúdo') ||
    lower.includes('coleção');

  if (isPromo && availableTypes.has('MarqueeBanner')) {
    blocks.push({
      type: 'MarqueeBanner',
      props: {
        items: [
          'OFERTA POR TEMPO LIMITADO',
          'ATÉ 50% OFF',
          'FRETE GRÁTIS ACIMA DE R$ 199',
        ],
        variant: 'emerald',
        speed: 18,
      },
    });
  }

  if (availableTypes.has('HeroBanner')) {
    blocks.push({
      type: 'HeroBanner',
      props: isSaas
        ? {
            title: 'Escale sua operação digital em minutos',
            description:
              'Automatize páginas, experimentos A/B e conteúdo dinâmico em uma única plataforma visual com performance de ponta.',
            buttonText: 'Começar Teste Grátis',
            imageUrl:
              'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=80',
          }
        : {
            title: 'Coleção Exclusiva de Nova Geração',
            description:
              'Design minimalista, entrega expressa e experiência de compra pensada para converter.',
            buttonText: 'Explorar Catálogo',
            imageUrl:
              'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1600&auto=format&fit=crop',
          },
    });
  }

  if (
    lower.includes('benef') ||
    lower.includes('recurso') ||
    lower.includes('feature') ||
    isSaas
  ) {
    if (availableTypes.has('FeatureGrid')) {
      blocks.push({
        type: 'FeatureGrid',
        props: {
          title: isSaas
            ? 'Por que times escolhem nossa plataforma'
            : 'Diferenciais que aceleram resultados',
          subtitle: 'Infraestrutura pronta para crescer com segurança e velocidade.',
          variant: 'cards',
          features: [
            {
              id: 'ai_f1',
              icon: 'Zap',
              title: 'Publicação Instantânea',
              description:
                'Edite visualmente e publique novas versões com rollback em 1 clique.',
            },
            {
              id: 'ai_f2',
              icon: 'ShieldCheck',
              title: 'Arquitetura Segura',
              description:
                'Schemas validados em tempo real e isolamento completo de estilos.',
            },
            {
              id: 'ai_f3',
              icon: 'Sparkles',
              title: 'Otimizado para Conversão',
              description:
                'Experimentos A/B nativos e carregamento ultrarrápido em qualquer tela.',
            },
          ],
        },
      });
    }
  }

  if (isPromo && availableTypes.has('CountdownTimer')) {
    blocks.push({
      type: 'CountdownTimer',
      props: {
        label: 'Oferta encerra em',
        targetDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        size: 'md',
      },
    });
  }

  if (isEcommerce && availableTypes.has('ProductShowcase')) {
    const schema = schemas.find((s) => s.type === 'ProductShowcase');
    if (schema) {
      blocks.push({ type: 'ProductShowcase', props: schema.defaultProps() });
    }
  }

  if (isBlog && availableTypes.has('CollectionList')) {
    const blogCol =
      collections.find((c) => c.slug.includes('blog')) ?? collections[0];
    blocks.push({
      type: 'CollectionList',
      props: {
        title: blogCol ? blogCol.name : 'Publicações Recentes',
        subtitle: 'Conteúdo atualizado dinamicamente pela coleção do CMS',
        collectionId: blogCol?.id ?? 'col_blog',
        columns: 3,
        limit: 3,
        statusFilter: 'published',
        showCategory: true,
        showDateOrPrice: true,
      },
    });
  }

  if (
    (lower.includes('preç') ||
      lower.includes('prec') ||
      lower.includes('pricing') ||
      lower.includes('plano') ||
      isSaas) &&
    availableTypes.has('PricingTable')
  ) {
    const pricingSchema = schemas.find((s) => s.type === 'PricingTable');
    if (pricingSchema) {
      blocks.push({
        type: 'PricingTable',
        props: pricingSchema.defaultProps(),
      });
    }
  }

  if (
    (lower.includes('depoimento') || lower.includes('prova social')) &&
    availableTypes.has('TestimonialCarousel')
  ) {
    const testSchema = schemas.find((s) => s.type === 'TestimonialCarousel');
    if (testSchema) {
      blocks.push({
        type: 'TestimonialCarousel',
        props: testSchema.defaultProps(),
      });
    }
  }

  if (
    (lower.includes('faq') || lower.includes('pergunta') || isSaas) &&
    availableTypes.has('FaqAccordion')
  ) {
    const faqSchema = schemas.find((s) => s.type === 'FaqAccordion');
    if (faqSchema) {
      blocks.push({ type: 'FaqAccordion', props: faqSchema.defaultProps() });
    }
  }

  if (
    (lower.includes('newsletter') || lower.includes('lead') || blocks.length < 3) &&
    availableTypes.has('NewsletterBlock')
  ) {
    blocks.push({
      type: 'NewsletterBlock',
      props: {
        title: isSaas
          ? 'Pronto para transformar sua presença digital?'
          : 'Receba novidades e lançamentos em primeira mão',
        description:
          'Deixe seu melhor e-mail e receba acesso antecipado às novidades.',
        placeholder: 'nome@suaempresa.com',
        buttonText: 'Quero Começar',
        successMessage: 'Recebemos seu contato com sucesso!',
      },
    });
  }

  return {
    summary: `Página estruturada gerada para "${prompt.slice(0, 60)}${
      prompt.length > 60 ? '...' : ''
    }" com ${blocks.length} seção(ões).`,
    blocks,
  };
}

export async function generatePageWithAi(
  request: AiGenerateRequest,
  customGenerator?: AiPageGenerator
): Promise<AiGenerateResponse> {
  const systemPrompt = buildAiSystemPrompt(
    request.schemas,
    request.collections
  );
  const env = readAiEnvConfig();

  if (customGenerator && !request.preferMock) {
    try {
      const raw = await customGenerator({
        prompt: request.prompt,
        systemPrompt,
        schemas: request.schemas,
        collections: request.collections,
      });
      return {
        mode: 'live',
        systemPrompt,
        result: validateAndBuildAiBlocks(raw, request.schemas),
      };
    } catch (err) {
      return {
        mode: 'live',
        systemPrompt,
        result: {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Erro no gerador de IA customizado.',
          warnings: [],
        },
      };
    }
  }

  if (env.apiKey && !request.preferMock) {
    try {
      const response = await fetch(env.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.apiKey}`,
        },
        body: JSON.stringify({
          model: env.model,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: request.prompt },
          ],
        }),
      });

      if (!response.ok) {
        return {
          mode: 'live',
          systemPrompt,
          result: {
            ok: false,
            error: `Erro na API de IA (HTTP ${response.status}).`,
            warnings: [],
          },
        };
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content ?? '';

      return {
        mode: 'live',
        systemPrompt,
        result: validateAndBuildAiBlocks(content, request.schemas),
      };
    } catch (err) {
      return {
        mode: 'live',
        systemPrompt,
        result: {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Falha de rede ao consultar o endpoint de IA.',
          warnings: [],
        },
      };
    }
  }

  // Intelligent Mock Fallback when VITE_AI_API_KEY is not configured
  const mockPayload = buildMockJsonPayload(
    request.prompt,
    request.schemas,
    request.collections
  );

  return {
    mode: 'mock',
    systemPrompt,
    result: validateAndBuildAiBlocks(mockPayload, request.schemas),
  };
}
