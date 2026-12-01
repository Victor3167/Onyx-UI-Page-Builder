import React, { useState } from 'react';
import { Check, ChevronDown, MessageCircle } from 'lucide-react';
import type { OnyxBuilderPlugin } from './types';
import { registerPlugin } from './pluginRegistry';

interface PricingPlanItem {
  id?: string;
  name?: string;
  price?: string;
  period?: string;
  description?: string;
  featuresText?: string;
  ctaText?: string;
  highlighted?: boolean;
}

const PluginPricingTableView = (props: Record<string, unknown>) => {
  const title = String(props.title ?? 'Planos transparentes para escalar');
  const subtitle =
    typeof props.subtitle === 'string'
      ? props.subtitle
      : 'Escolha o plano ideal para o momento do seu negócio.';
  const plans = Array.isArray(props.plans)
    ? (props.plans as PricingPlanItem[])
    : [];
  const className = typeof props.className === 'string' ? props.className : '';

  return (
    <section className={`w-full py-12 flex flex-col gap-10 ${className}`}>
      <div className="flex flex-col gap-2 text-center max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-zinc-400 text-base sm:text-lg">{subtitle}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, idx) => {
          const features = String(plan.featuresText ?? '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          const highlighted = Boolean(plan.highlighted);

          return (
            <div
              key={plan.id ?? `plan-${idx}`}
              className={`flex flex-col p-6 rounded-2xl border transition-all ${
                highlighted
                  ? 'bg-zinc-900/60 border-emerald-500/50 shadow-lg'
                  : 'bg-zinc-900/30 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-zinc-100">
                  {plan.name ?? `Plano ${idx + 1}`}
                </h3>
                {highlighted && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500 text-white">
                    Recomendado
                  </span>
                )}
              </div>

              {plan.description && (
                <p className="text-xs text-zinc-400 mt-1.5">{plan.description}</p>
              )}

              <div className="mt-5 mb-6 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-zinc-100">
                  {plan.price ?? '$0'}
                </span>
                {plan.period && (
                  <span className="text-xs text-zinc-500">{plan.period}</span>
                )}
              </div>

              <ul className="flex flex-col gap-2.5 mb-6 flex-1">
                {features.map((feat, fIdx) => (
                  <li
                    key={fIdx}
                    className="flex items-start gap-2 text-xs text-zinc-300"
                  >
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  highlighted
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-white'
                    : 'bg-white/5 hover:bg-emerald-500 text-white'
                }`}
              >
                {plan.ctaText ?? 'Começar agora'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface FaqItem {
  id?: string;
  question?: string;
  answer?: string;
}

const PluginFaqAccordionView = (props: Record<string, unknown>) => {
  const title = String(props.title ?? 'Perguntas Frequentes');
  const subtitle =
    typeof props.subtitle === 'string'
      ? props.subtitle
      : 'Tudo o que você precisa saber antes de começar.';
  const items = Array.isArray(props.items) ? (props.items as FaqItem[]) : [];
  const className = typeof props.className === 'string' ? props.className : '';
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className={`w-full py-12 max-w-3xl mx-auto flex flex-col gap-8 ${className}`}>
      <div className="flex flex-col gap-2 text-center">
        <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-zinc-400 text-base">{subtitle}</p>}
      </div>

      <div className="flex flex-col gap-3">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.id ?? `faq-${idx}`}
              className="rounded-xl border border-white/10 bg-zinc-900/40 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="text-sm font-semibold text-zinc-100">
                  {item.question ?? 'Pergunta'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-sm text-zinc-400 leading-relaxed border-t border-white/5 pt-3">
                  {item.answer ?? ''}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const SAAS_BLOCKS_PLUGIN: OnyxBuilderPlugin = {
  id: 'saas-blocks-pack',
  name: 'SaaS Blocks Pack',
  version: '1.0.0',
  description:
    'Adiciona seções de Tabela de Preços (PricingTable) e FAQ Acordeão (FaqAccordion) ao catálogo do editor e à IA.',
  enabledByDefault: true,
  blocks: [
    {
      schema: {
        type: 'PricingTable',
        label: 'Pricing Table',
        description: 'Tabela comparativa de planos e assinaturas SaaS',
        category: 'Plugins',
        childrenConfig: {
          propKey: 'plans',
          containerLabel: 'Planos',
          itemLabelKey: 'name',
        },
        defaultProps: () => ({
          title: 'Planos simples e transparentes',
          subtitle: 'Comece gratuitamente e escale conforme seu time cresce.',
          plans: [
            {
              id: 'plan_starter',
              name: 'Starter',
              price: 'R$ 0',
              period: '/mês',
              description: 'Para projetos pessoais e protótipos rápidos.',
              featuresText: 'Até 3 páginas publicadas\nEditor visual completo\nExportação JSON Headless',
              ctaText: 'Começar Grátis',
              highlighted: false,
            },
            {
              id: 'plan_pro',
              name: 'Pro Studio',
              price: 'R$ 149',
              period: '/mês',
              description: 'Para times de produto, marketing e e-commerce.',
              featuresText: 'Páginas e coleções ilimitadas\nTestes A/B e Releases\nCopiloto de IA + Export TSX',
              ctaText: 'Assinar Pro',
              highlighted: true,
            },
            {
              id: 'plan_enterprise',
              name: 'Enterprise',
              price: 'Sob consulta',
              period: '',
              description: 'Governança, SLA dedicado e persistência customizada.',
              featuresText: 'Múltiplos workspaces\nSSO & Permissões RBAC\nSuporte prioritário',
              ctaText: 'Falar com Vendas',
              highlighted: false,
            },
          ],
        }),
        fields: [
          {
            key: 'title',
            label: 'Título',
            type: 'text',
            tab: 'content',
            inlineEditable: true,
          },
          {
            key: 'subtitle',
            label: 'Subtítulo',
            type: 'text',
            tab: 'content',
            inlineEditable: true,
          },
          {
            key: 'plans',
            label: 'Planos',
            type: 'array',
            tab: 'content',
            itemLabelKey: 'name',
            defaultItem: {
              id: 'plan_new',
              name: 'Novo Plano',
              price: 'R$ 99',
              period: '/mês',
              description: 'Descrição do plano',
              featuresText: 'Benefício 1\nBenefício 2',
              ctaText: 'Selecionar',
              highlighted: false,
            },
            itemSchema: [
              { key: 'name', label: 'Nome do Plano', type: 'text', tab: 'content' },
              { key: 'price', label: 'Preço', type: 'text', tab: 'content' },
              { key: 'period', label: 'Periodicidade', type: 'text', tab: 'content' },
              { key: 'description', label: 'Descrição', type: 'text', tab: 'content' },
              {
                key: 'featuresText',
                label: 'Benefícios (1 por linha)',
                type: 'textarea',
                tab: 'content',
              },
              { key: 'ctaText', label: 'Texto do Botão', type: 'text', tab: 'content' },
              { key: 'highlighted', label: 'Destacar Plano', type: 'boolean', tab: 'content' },
            ],
          },
          {
            key: 'className',
            label: 'Classes CSS / Tailwind',
            type: 'text',
            tab: 'advanced',
          },
        ],
      },
      render: (props) => <PluginPricingTableView {...props} />,
    },
    {
      schema: {
        type: 'FaqAccordion',
        label: 'FAQ Accordion',
        description: 'Lista expansível de perguntas frequentes (FAQ)',
        category: 'Plugins',
        childrenConfig: {
          propKey: 'items',
          containerLabel: 'Perguntas',
          itemLabelKey: 'question',
        },
        defaultProps: () => ({
          title: 'Perguntas Frequentes',
          subtitle: 'Respostas diretas para as principais dúvidas sobre a plataforma.',
          items: [
            {
              id: 'faq_1',
              question: 'Posso exportar o código React limpo das páginas?',
              answer:
                'Sim. O exportador gera código React + Tailwind (TSX) pronto para uso ou JSON Headless estruturado.',
            },
            {
              id: 'faq_2',
              question: 'Como funcionam os testes A/B por seção?',
              answer:
                'Você pode criar variantes A/B em qualquer bloco, definir percentuais de tráfego e validar no modo Preview.',
            },
            {
              id: 'faq_3',
              question: 'É possível conectar minha própria API ou banco de dados?',
              answer:
                'Sim. O CmsRepository é plugável e os Data Loaders permitem conectar coleções locais ou APIs REST.',
            },
          ],
        }),
        fields: [
          {
            key: 'title',
            label: 'Título',
            type: 'text',
            tab: 'content',
            inlineEditable: true,
          },
          {
            key: 'subtitle',
            label: 'Subtítulo',
            type: 'text',
            tab: 'content',
            inlineEditable: true,
          },
          {
            key: 'items',
            label: 'Perguntas e Respostas',
            type: 'array',
            tab: 'content',
            itemLabelKey: 'question',
            defaultItem: {
              id: 'faq_new',
              question: 'Nova pergunta frequente?',
              answer: 'Digite aqui a resposta detalhada.',
            },
            itemSchema: [
              { key: 'question', label: 'Pergunta', type: 'text', tab: 'content' },
              { key: 'answer', label: 'Resposta', type: 'textarea', tab: 'content' },
            ],
          },
          {
            key: 'className',
            label: 'Classes CSS / Tailwind',
            type: 'text',
            tab: 'advanced',
          },
        ],
      },
      render: (props) => <PluginFaqAccordionView {...props} />,
    },
  ],
};

export const WHATSAPP_WIDGET_PLUGIN: OnyxBuilderPlugin = {
  id: 'whatsapp-widget',
  name: 'Botão Flutuante WhatsApp',
  version: '1.0.0',
  description:
    'Injeta um botão flutuante de atendimento via WhatsApp no canto da página e nos exports.',
  enabledByDefault: false,
  defaultSettings: {
    phone: '5511999999999',
    message: 'Olá! Gostaria de saber mais sobre os produtos.',
    buttonLabel: 'Fale conosco',
    position: 'bottom-right',
  },
  settingsTabs: [
    {
      id: 'whatsapp-config',
      label: 'Configurar WhatsApp',
      render: ({ settings, onChange }) => (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Telefone (com DDI/DDD)
            </label>
            <input
              type="text"
              value={String(settings.phone ?? '')}
              onChange={(e) => onChange({ ...settings, phone: e.target.value })}
              placeholder="5511999999999"
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Mensagem Inicial
            </label>
            <input
              type="text"
              value={String(settings.message ?? '')}
              onChange={(e) => onChange({ ...settings, message: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Posição
            </label>
            <select
              value={String(settings.position ?? 'bottom-right')}
              onChange={(e) => onChange({ ...settings, position: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <option value="bottom-right">Inferior Direito</option>
              <option value="bottom-left">Inferior Esquerdo</option>
            </select>
          </div>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'whatsapp-floating-btn',
      name: 'WhatsApp Floating Widget',
      placement: 'body-end',
      getCode: (settings) => {
        const phone = String(settings.phone ?? '5511999999999').replace(/\D/g, '');
        const msg = encodeURIComponent(String(settings.message ?? 'Olá!'));
        return `<a href="https://wa.me/${phone}?text=${msg}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">WhatsApp</a>`;
      },
      renderWidget: ({ settings, isPreviewMode }) => {
        const phone = String(settings.phone ?? '5511999999999').replace(/\D/g, '');
        const msg = encodeURIComponent(String(settings.message ?? 'Olá!'));
        const label = String(settings.buttonLabel ?? 'WhatsApp');
        const isLeft = settings.position === 'bottom-left';
        return (
          <a
            href={`https://wa.me/${phone}?text=${msg}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!isPreviewMode) e.preventDefault();
            }}
            className={`absolute bottom-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold text-white shadow-xl transition-transform hover:scale-105 ${
              isLeft ? 'left-5' : 'right-5'
            }`}
            style={{ backgroundColor: '#16A34A' }}
            title="Plugin: Botão Flutuante WhatsApp"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{label}</span>
          </a>
        );
      },
    },
  ],
};

export const ANALYTICS_PIXEL_PLUGIN: OnyxBuilderPlugin = {
  id: 'analytics-pixel',
  name: 'Analytics & Meta Pixel',
  version: '1.0.0',
  description:
    'Configura IDs de GA4 e Meta Pixel para inclusão no código exportado (não executa tracking dentro do estúdio).',
  enabledByDefault: false,
  defaultSettings: {
    ga4MeasurementId: 'G-ONYXDEMO01',
    metaPixelId: '',
  },
  settingsTabs: [
    {
      id: 'analytics-config',
      label: 'IDs de Tracking',
      render: ({ settings, onChange }) => (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Google Analytics 4 (Measurement ID)
            </label>
            <input
              type="text"
              value={String(settings.ga4MeasurementId ?? '')}
              onChange={(e) =>
                onChange({ ...settings, ga4MeasurementId: e.target.value })
              }
              placeholder="G-XXXXXXXXXX"
              className="px-3 py-2 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Meta Pixel ID
            </label>
            <input
              type="text"
              value={String(settings.metaPixelId ?? '')}
              onChange={(e) =>
                onChange({ ...settings, metaPixelId: e.target.value })
              }
              placeholder="123456789012345"
              className="px-3 py-2 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <p className="text-[11px]" style={{ color: 'var(--studio-text-muted)' }}>
            Por segurança, os scripts de tracking não disparam no editor — apenas entram no código TSX e JSON Headless exportados.
          </p>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'ga4-meta-head',
      name: 'GA4 & Meta Pixel',
      placement: 'head',
      getCode: (settings) => {
        const lines: string[] = [];
        const ga4 = String(settings.ga4MeasurementId ?? '').trim();
        const pixel = String(settings.metaPixelId ?? '').trim();
        if (ga4) {
          lines.push(
            `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga4}"></script>`
          );
        }
        if (pixel) {
          lines.push(`<!-- Meta Pixel ID: ${pixel} -->`);
        }
        return lines.join('\n');
      },
    },
  ],
};

export const BUILTIN_PLUGINS: readonly OnyxBuilderPlugin[] = [
  SAAS_BLOCKS_PLUGIN,
  WHATSAPP_WIDGET_PLUGIN,
  ANALYTICS_PIXEL_PLUGIN,
];

let builtinsRegistered = false;

export function registerBuiltinPlugins(): void {
  if (builtinsRegistered) return;
  builtinsRegistered = true;
  for (const plugin of BUILTIN_PLUGINS) {
    registerPlugin(plugin);
  }
}

// Register built-in plugins on module load so schemas are available immediately
registerBuiltinPlugins();
