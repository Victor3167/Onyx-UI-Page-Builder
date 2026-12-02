import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { OnyxBuilderPlugin, PluginScriptContext } from './types';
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
  category: 'blocks',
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

function normalizeWhatsappPluginPhone(raw: unknown): string {
  const digits = String(raw ?? '5511999999999').replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits || '5511999999999';
}

export const WHATSAPP_WIDGET_PLUGIN: OnyxBuilderPlugin = {
  id: 'whatsapp-widget',
  name: 'Botão Flutuante WhatsApp',
  version: '1.0.0',
  description:
    'Injeta um botão flutuante de atendimento via WhatsApp no canto da página e nos exports.',
  category: 'support',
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
              Texto do Botão
            </label>
            <input
              type="text"
              value={String(settings.buttonLabel ?? 'Fale conosco')}
              onChange={(e) => onChange({ ...settings, buttonLabel: e.target.value })}
              placeholder="Fale conosco"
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
        const phone = normalizeWhatsappPluginPhone(settings.phone);
        const msg = encodeURIComponent(String(settings.message ?? 'Olá!'));
        const label = String(settings.buttonLabel ?? 'WhatsApp')
          .replace(/[<>&"]/g, '')
          .trim() || 'WhatsApp';
        const pos = settings.position === 'bottom-left' ? 'left:20px' : 'right:20px';
        return `<a href="https://wa.me/${phone}?text=${msg}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" style="position:fixed;bottom:20px;${pos};z-index:40;display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:9999px;background:#16A34A;color:#fff;font-size:12px;font-weight:600;text-decoration:none;box-shadow:0 10px 25px rgba(0,0,0,0.25);">${label}</a>`;
      },
      renderWidget: ({ settings, isPreviewMode, placementMode }) => {
        const phone = normalizeWhatsappPluginPhone(settings.phone);
        const msg = encodeURIComponent(String(settings.message ?? 'Olá!'));
        const label = String(settings.buttonLabel ?? 'WhatsApp');
        const isLeft = settings.position === 'bottom-left';
        const isCanvasOverlay = placementMode === 'canvas-overlay';
        return (
          <a
            href={`https://wa.me/${phone}?text=${msg}`}
            target="_blank"
            rel="noopener noreferrer"
            data-builder-ui="true"
            onClick={(e) => {
              if (!isPreviewMode) e.preventDefault();
            }}
            className={`${
              isCanvasOverlay
                ? `absolute bottom-4 z-30 pointer-events-auto ${isLeft ? 'left-4' : 'right-4'}`
                : `fixed bottom-5 z-40 ${isLeft ? 'left-5' : 'right-5'}`
            } inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold text-white shadow-xl transition-transform hover:scale-105`}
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
  category: 'code',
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

const ANNOUNCEMENT_DISMISS_KEY = 'onyx-announcement-dismissed';
const LGPD_CONSENT_STORAGE_KEY = 'onyx-lgpd-consent';
const PROMO_POPUP_SESSION_KEY = 'onyx-promo-popup-dismissed';

const AnnouncementBarWidget = ({
  settings,
  isPreviewMode,
  onNavigate,
}: PluginScriptContext) => {
  const [dismissed, setDismissed] = useState(() => {
    if (!isPreviewMode || typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(ANNOUNCEMENT_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  if (dismissed) return null;

  const text = String(
    settings.text ?? 'Frete grátis em compras acima de R$ 199!'
  );
  const couponCode = String(settings.couponCode ?? '').trim();
  const ctaLabel = String(settings.ctaLabel ?? '').trim();
  const ctaHref = String(settings.ctaHref ?? '/').trim();
  const bg = String(settings.backgroundColor ?? '#065F46');
  const fg = String(settings.textColor ?? '#FFFFFF');
  const dismissible = settings.dismissible !== false;

  const handleCopyCoupon = () => {
    if (!couponCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(couponCode);
    }
    setCopiedCoupon(true);
    window.setTimeout(() => setCopiedCoupon(false), 1600);
  };

  return (
    <div
      data-builder-ui="true"
      className="w-full px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-center gap-2.5 relative z-40"
      style={{ backgroundColor: bg, color: fg }}
    >
      <span className="text-center">{text}</span>

      {couponCode && (
        <button
          type="button"
          onClick={handleCopyCoupon}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-current/30 bg-black/15 text-[11px] font-mono font-bold cursor-pointer hover:bg-black/25 transition-colors"
          title="Clique para copiar o cupom"
        >
          <span>{copiedCoupon ? 'Copiado!' : couponCode}</span>
          {copiedCoupon ? (
            <Check className="w-3 h-3" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
        </button>
      )}

      {ctaLabel && (
        <a
          href={ctaHref || '#'}
          onClick={(e) => {
            if (!isPreviewMode) {
              e.preventDefault();
              return;
            }
            if (onNavigate && !/^https?:\/\//i.test(ctaHref)) {
              e.preventDefault();
              onNavigate(ctaHref);
            }
          }}
          target={/^https?:\/\//i.test(ctaHref) ? '_blank' : undefined}
          rel={/^https?:\/\//i.test(ctaHref) ? 'noopener noreferrer' : undefined}
          className="underline underline-offset-2 font-semibold hover:opacity-85"
        >
          {ctaLabel}
        </a>
      )}

      {dismissible && (
        <button
          type="button"
          onClick={() => {
            if (isPreviewMode && typeof window !== 'undefined') {
              try {
                window.sessionStorage.setItem(ANNOUNCEMENT_DISMISS_KEY, '1');
              } catch {
                // Ignore storage restrictions
              }
              setDismissed(true);
            }
          }}
          className="sm:absolute sm:right-3 p-1 rounded hover:bg-black/15 cursor-pointer"
          aria-label="Fechar aviso"
          title={
            isPreviewMode
              ? 'Fechar barra de aviso'
              : 'Botão fechar (ativo apenas no Preview)'
          }
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const ANNOUNCEMENT_BAR_PLUGIN: OnyxBuilderPlugin = {
  id: 'announcement-bar',
  name: 'Barra de Aviso no Topo',
  version: '1.0.0',
  description:
    'Faixa promocional exibida acima do Header com cupom clicável para copiar, CTA e botão de fechar.',
  category: 'marketing',
  enabledByDefault: false,
  defaultSettings: {
    text: 'Promoção de lançamento · Use o cupom abaixo para ganhar 15% OFF:',
    couponCode: 'ONYX15',
    ctaLabel: 'Ver ofertas',
    ctaHref: '/',
    backgroundColor: '#065F46',
    textColor: '#FFFFFF',
    dismissible: true,
  },
  settingsTabs: [
    {
      id: 'announcement-config',
      label: 'Configurar Barra',
      render: ({ settings, onChange, pages = [] }) => (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Texto do Aviso
            </label>
            <input
              type="text"
              value={String(settings.text ?? '')}
              onChange={(e) => onChange({ ...settings, text: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Cupom Clicável (opcional)
              </label>
              <input
                type="text"
                value={String(settings.couponCode ?? '')}
                onChange={(e) =>
                  onChange({ ...settings, couponCode: e.target.value.toUpperCase() })
                }
                placeholder="ONYX15"
                className="px-3 py-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Texto do Link CTA
              </label>
              <input
                type="text"
                value={String(settings.ctaLabel ?? '')}
                onChange={(e) => onChange({ ...settings, ctaLabel: e.target.value })}
                placeholder="Conferir"
                className="px-3 py-2 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Link CTA
              </label>
              <input
                type="text"
                value={String(settings.ctaHref ?? '/')}
                onChange={(e) => onChange({ ...settings, ctaHref: e.target.value })}
                className="px-3 py-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            {pages.length > 0 && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                  Atalho Página
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      onChange({ ...settings, ctaHref: e.target.value });
                    }
                  }}
                  className="px-2.5 py-2 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <option value="">Selecionar página...</option>
                  {pages.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.title} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Cor de Fundo
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={String(settings.backgroundColor ?? '#065F46')}
                  onChange={(e) =>
                    onChange({ ...settings, backgroundColor: e.target.value })
                  }
                  className="w-8 h-8 rounded border p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={String(settings.backgroundColor ?? '#065F46')}
                  onChange={(e) =>
                    onChange({ ...settings, backgroundColor: e.target.value })
                  }
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Cor do Texto
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={String(settings.textColor ?? '#FFFFFF')}
                  onChange={(e) =>
                    onChange({ ...settings, textColor: e.target.value })
                  }
                  className="w-8 h-8 rounded border p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={String(settings.textColor ?? '#FFFFFF')}
                  onChange={(e) =>
                    onChange({ ...settings, textColor: e.target.value })
                  }
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>
          </div>
          <label className="flex items-center justify-between pt-1 cursor-pointer">
            <span className="text-xs font-medium">Permitir visitante fechar (×)</span>
            <input
              type="checkbox"
              checked={settings.dismissible !== false}
              onChange={(e) =>
                onChange({ ...settings, dismissible: e.target.checked })
              }
              className="accent-[#16A34A]"
            />
          </label>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'announcement-bar-widget',
      name: 'Barra de Aviso no Topo',
      placement: 'top-bar',
      getCode: (settings) => {
        const text = String(settings.text ?? '').replace(/</g, '&lt;');
        const bg = String(settings.backgroundColor ?? '#065F46');
        const fg = String(settings.textColor ?? '#FFFFFF');
        return `<div style="background:${bg};color:${fg};padding:8px 16px;text-align:center;font-size:12px;">${text}</div>`;
      },
      renderWidget: (ctx) => <AnnouncementBarWidget {...ctx} />,
    },
  ],
};

const LgpdCookiesWidget = ({
  settings,
  isPreviewMode,
  siteThemeMode,
  placementMode,
  onNavigate,
  forceOpenNonce = 0,
}: PluginScriptContext) => {
  const [consentSaved, setConsentSaved] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(window.localStorage.getItem(LGPD_CONSENT_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [forcedVisible, setForcedVisible] = useState(false);

  useEffect(() => {
    if (forceOpenNonce > 0) {
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(LGPD_CONSENT_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
      }
      setConsentSaved(false);
      setForcedVisible(true);
    }
  }, [forceOpenNonce]);

  // Do not clutter edit canvas unless user explicitly clicked "Testar"
  if (!isPreviewMode && !forcedVisible) return null;
  if (isPreviewMode && consentSaved && !forcedVisible) return null;

  const isOverlay = placementMode === 'canvas-overlay';
  const isCard = settings.layout === 'bottom-left-card';
  const title = String(settings.title ?? 'Privacidade e Cookies (LGPD)');
  const message = String(
    settings.message ??
      'Utilizamos cookies essenciais e analíticos para melhorar sua experiência.'
  );
  const policySlug = String(settings.policyPageSlug ?? '/').trim();
  const policyLabel = String(settings.policyLinkLabel ?? 'Política de Privacidade');
  const acceptLabel = String(settings.acceptLabel ?? 'Aceitar todos');
  const declineLabel = String(settings.declineLabel ?? 'Recusar opcionais');

  const handleChoice = (choice: 'accepted' | 'essential-only') => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LGPD_CONSENT_STORAGE_KEY, choice);
      } catch {
        // Ignore storage error
      }
    }
    setConsentSaved(true);
    setForcedVisible(false);
  };

  const isLight = siteThemeMode === 'light';

  return (
    <div
      data-builder-ui="true"
      className={`${
        isOverlay
          ? 'absolute bottom-4 left-4 right-4 z-40 pointer-events-auto'
          : isCard
          ? 'fixed bottom-5 left-5 z-[45] max-w-sm w-[calc(100vw-2.5rem)]'
          : 'fixed bottom-4 left-1/2 -translate-x-1/2 z-[45] max-w-3xl w-[calc(100vw-2rem)]'
      } rounded-2xl border p-4 shadow-2xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      style={{
        backgroundColor: isLight ? 'rgba(255,255,255,0.97)' : 'rgba(17,24,39,0.97)',
        borderColor: isLight ? '#E5E7EB' : 'rgba(255,255,255,0.14)',
        color: isLight ? '#111827' : '#F4F4F5',
      }}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1 min-w-0">
          <strong className="text-xs font-bold">{title}</strong>
          <p className="text-[11px] opacity-80 leading-relaxed">
            {message}{' '}
            {policySlug && (
              <a
                href={policySlug}
                onClick={(e) => {
                  if (onNavigate && isPreviewMode) {
                    e.preventDefault();
                    onNavigate(policySlug);
                  } else if (!isPreviewMode) {
                    e.preventDefault();
                  }
                }}
                className="underline font-semibold text-emerald-500 hover:opacity-80"
              >
                {policyLabel}
              </a>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleChoice('essential-only')}
          className="px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer hover:opacity-85"
          style={{
            borderColor: isLight ? '#D1D5DB' : 'rgba(255,255,255,0.18)',
          }}
        >
          {declineLabel}
        </button>
        <button
          type="button"
          onClick={() => handleChoice('accepted')}
          className="px-3.5 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: '#16A34A' }}
        >
          {acceptLabel}
        </button>
      </div>
    </div>
  );
};

export const LGPD_COOKIES_PLUGIN: OnyxBuilderPlugin = {
  id: 'lgpd-cookies',
  name: 'Banner de Cookies LGPD',
  version: '1.0.0',
  description:
    'Exibe aviso de consentimento LGPD no Preview com persistência em localStorage e link para página de política.',
  category: 'marketing',
  enabledByDefault: false,
  defaultSettings: {
    title: 'Sua privacidade (LGPD)',
    message:
      'Utilizamos cookies para personalizar conteúdos, medir audiência e melhorar sua experiência.',
    policyPageSlug: '/',
    policyLinkLabel: 'Política de Privacidade',
    acceptLabel: 'Aceitar todos',
    declineLabel: 'Recusar opcionais',
    layout: 'bottom-bar',
  },
  settingsTabs: [
    {
      id: 'lgpd-config',
      label: 'Configurar Banner LGPD',
      render: ({ settings, onChange, pages = [], onTriggerTest }) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Pré-visualização / Consentimento</span>
            {onTriggerTest && (
              <button
                type="button"
                onClick={onTriggerTest}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--studio-accent-soft)',
                  borderColor: 'var(--studio-accent)',
                  color: 'var(--studio-accent-text)',
                }}
              >
                <RotateCcw className="w-3 h-3" />
                Resetar &amp; Testar Banner
              </button>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Título
            </label>
            <input
              type="text"
              value={String(settings.title ?? '')}
              onChange={(e) => onChange({ ...settings, title: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Mensagem LGPD
            </label>
            <textarea
              rows={2}
              value={String(settings.message ?? '')}
              onChange={(e) => onChange({ ...settings, message: e.target.value })}
              className="px-3 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Página de Privacidade
              </label>
              <select
                value={String(settings.policyPageSlug ?? '/')}
                onChange={(e) =>
                  onChange({ ...settings, policyPageSlug: e.target.value })
                }
                className="px-2.5 py-2 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="">Sem link</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title} ({p.slug})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Posição / Estilo
              </label>
              <select
                value={String(settings.layout ?? 'bottom-bar')}
                onChange={(e) => onChange({ ...settings, layout: e.target.value })}
                className="px-2.5 py-2 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="bottom-bar">Barra Inferior Central</option>
                <option value="bottom-left-card">Card Inferior Esquerdo</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Botão Aceitar
              </label>
              <input
                type="text"
                value={String(settings.acceptLabel ?? 'Aceitar todos')}
                onChange={(e) =>
                  onChange({ ...settings, acceptLabel: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Botão Recusar
              </label>
              <input
                type="text"
                value={String(settings.declineLabel ?? 'Recusar opcionais')}
                onChange={(e) =>
                  onChange({ ...settings, declineLabel: e.target.value })
                }
                className="px-3 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'lgpd-banner-widget',
      name: 'LGPD Consent Banner',
      placement: 'body-end',
      getCode: (settings) =>
        `<!-- Banner LGPD ativo: ${String(settings.title ?? 'Privacidade')} -->`,
      renderWidget: (ctx) => <LgpdCookiesWidget {...ctx} />,
    },
  ],
};

const PromoPopupWidget = ({
  settings,
  isPreviewMode,
  siteThemeMode,
  onCaptureLead,
  forceOpenNonce = 0,
}: PluginScriptContext) => {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  // Explicit "Testar Pop-up" trigger works both in Edit Mode & Preview ignoring sessionStorage
  useEffect(() => {
    if (forceOpenNonce > 0) {
      setSubmitted(false);
      setIsOpen(true);
    }
  }, [forceOpenNonce]);

  // Automatic preview triggers (delay / exit-intent) respecting sessionStorage
  useEffect(() => {
    if (!isPreviewMode || typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem(PROMO_POPUP_SESSION_KEY) === '1') {
        return;
      }
    } catch {
      // Ignore storage error
    }

    const triggerMode = String(settings.trigger ?? 'delay');
    if (triggerMode === 'exit-intent') {
      const onMouseLeave = (e: MouseEvent) => {
        if (e.clientY <= 4) {
          setIsOpen(true);
          document.removeEventListener('mouseleave', onMouseLeave);
        }
      };
      document.addEventListener('mouseleave', onMouseLeave);
      return () => document.removeEventListener('mouseleave', onMouseLeave);
    }

    const delayMs = Math.max(
      1000,
      Math.round(Number(settings.delaySeconds ?? 5) * 1000)
    );
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [isPreviewMode, settings.trigger, settings.delaySeconds]);

  if (!isOpen) return null;

  const title = String(settings.title ?? 'Ganhe 15% OFF no primeiro pedido');
  const description = String(
    settings.description ??
      'Cadastre seu e-mail para liberar o cupom exclusivo da loja.'
  );
  const imageUrl = String(settings.imageUrl ?? '').trim();
  const couponCode = String(settings.couponCode ?? 'BEMVINDO15').trim();
  const collectEmail = settings.collectEmail !== false;
  const emailPlaceholder = String(settings.emailPlaceholder ?? 'seu@email.com');
  const ctaLabel = String(settings.ctaLabel ?? 'Quero meu desconto');

  const markDismissedSession = () => {
    if (isPreviewMode && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(PROMO_POPUP_SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleClose = () => {
    markDismissedSession();
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    if (onCaptureLead && isPreviewMode) {
      void onCaptureLead({
        formName: 'Pop-up Promocional',
        fields: {
          email: cleanEmail,
          ...(couponCode ? { cupom: couponCode } : {}),
        },
        webhookStatus: 'skipped',
      });
    }
    markDismissedSession();
    setSubmitted(true);
    setEmail('');
  };

  const isLight = siteThemeMode === 'light';

  return (
    <div
      data-builder-ui="true"
      className="fixed inset-0 z-[145] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden relative"
        style={{
          backgroundColor: isLight ? '#FFFFFF' : '#111827',
          borderColor: isLight ? '#E5E7EB' : 'rgba(255,255,255,0.14)',
          color: isLight ? '#111827' : '#F4F4F5',
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 cursor-pointer"
          aria-label="Fechar pop-up"
        >
          <X className="w-4 h-4" />
        </button>

        {imageUrl && (
          <div className="w-full h-44 overflow-hidden bg-black/20">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 flex flex-col gap-3.5 text-center">
          <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-500">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Oferta Especial</span>
          </div>
          <h3 className="text-xl font-extrabold leading-tight">{title}</h3>
          <p className="text-xs opacity-80 leading-relaxed">{description}</p>

          {couponCode && (
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  void navigator.clipboard.writeText(couponCode);
                }
                setCopiedCoupon(true);
                window.setTimeout(() => setCopiedCoupon(false), 1600);
              }}
              className="mx-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-500/10 text-emerald-500 font-mono text-sm font-bold cursor-pointer"
            >
              <span>{copiedCoupon ? 'CUPOM COPIADO!' : couponCode}</span>
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}

          {collectEmail &&
            (submitted ? (
              <div className="py-2 px-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
                Obrigado! Seu benefício já está ativo.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-2 mt-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={emailPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none"
                  style={{
                    backgroundColor: isLight
                      ? '#F9FAFB'
                      : 'rgba(255,255,255,0.06)',
                    borderColor: isLight
                      ? '#D1D5DB'
                      : 'rgba(255,255,255,0.16)',
                  }}
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: '#16A34A' }}
                >
                  {ctaLabel}
                </button>
              </form>
            ))}
        </div>
      </div>
    </div>
  );
};

export const PROMO_POPUP_PLUGIN: OnyxBuilderPlugin = {
  id: 'promo-popup',
  name: 'Pop-up Promocional / Exit-Intent',
  version: '1.0.0',
  description:
    'Modal de oferta com cupom copiável e captura de e-mail para Leads, acionado por tempo ou intenção de saída.',
  category: 'marketing',
  enabledByDefault: false,
  defaultSettings: {
    trigger: 'delay',
    delaySeconds: 5,
    imageUrl:
      'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1000&q=80',
    title: 'Desbloqueie 15% OFF agora',
    description:
      'Inscreva-se para receber novidades em primeira mão e usar o cupom abaixo.',
    couponCode: 'ONYXVIP15',
    collectEmail: true,
    emailPlaceholder: 'Digite seu melhor e-mail...',
    ctaLabel: 'Liberar Cupom',
  },
  settingsTabs: [
    {
      id: 'promo-popup-config',
      label: 'Configurar Pop-up',
      render: ({ settings, onChange, openMediaPicker, onTriggerTest }) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Pré-visualização no Estúdio</span>
            {onTriggerTest && (
              <button
                type="button"
                onClick={onTriggerTest}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--studio-primary)' }}
              >
                <Play className="w-3 h-3" />
                Testar Pop-up
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Gatilho de Exibição
              </label>
              <select
                value={String(settings.trigger ?? 'delay')}
                onChange={(e) => onChange({ ...settings, trigger: e.target.value })}
                className="px-2.5 py-2 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <option value="delay">Após X segundos</option>
                <option value="exit-intent">Intenção de saída (Mouse)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Atraso (segundos)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={Number(settings.delaySeconds ?? 5)}
                onChange={(e) =>
                  onChange({ ...settings, delaySeconds: Number(e.target.value) })
                }
                className="px-2.5 py-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Imagem do Pop-up
              </label>
              {openMediaPicker && (
                <button
                  type="button"
                  onClick={() =>
                    openMediaPicker((asset) =>
                      onChange({ ...settings, imageUrl: asset.url })
                    )
                  }
                  className="inline-flex items-center gap-1 text-[10px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  <ImageIcon className="w-3 h-3" />
                  Biblioteca de Mídia
                </button>
              )}
            </div>
            <input
              type="url"
              value={String(settings.imageUrl ?? '')}
              onChange={(e) => onChange({ ...settings, imageUrl: e.target.value })}
              placeholder="https://..."
              className="px-3 py-1.5 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Título
              </label>
              <input
                type="text"
                value={String(settings.title ?? '')}
                onChange={(e) => onChange({ ...settings, title: e.target.value })}
                className="px-3 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                Cupom Copiável
              </label>
              <input
                type="text"
                value={String(settings.couponCode ?? '')}
                onChange={(e) =>
                  onChange({ ...settings, couponCode: e.target.value.toUpperCase() })
                }
                className="px-3 py-1.5 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
              Descrição
            </label>
            <textarea
              rows={2}
              value={String(settings.description ?? '')}
              onChange={(e) =>
                onChange({ ...settings, description: e.target.value })
              }
              className="px-3 py-1.5 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>
          <label className="flex items-center justify-between pt-1 cursor-pointer">
            <span className="text-xs font-medium">
              Capturar E-mail (integra com painel Leads)
            </span>
            <input
              type="checkbox"
              checked={settings.collectEmail !== false}
              onChange={(e) =>
                onChange({ ...settings, collectEmail: e.target.checked })
              }
              className="accent-[#16A34A]"
            />
          </label>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'promo-popup-overlay',
      name: 'Pop-up Promocional Overlay',
      placement: 'overlay',
      getCode: (settings) =>
        `<!-- Promo Popup ativo (${String(settings.trigger ?? 'delay')} / ${String(
          settings.couponCode ?? ''
        )}) -->`,
      renderWidget: (ctx) => <PromoPopupWidget {...ctx} />,
    },
  ],
};

const PluginMapEmbedView = (props: Record<string, unknown>) => {
  const title = String(props.title ?? '');
  const address = String(
    props.addressOrCoords ?? 'Av. Paulista, 1578 - São Paulo, SP'
  ).trim();
  const heightPx = Math.max(200, Math.min(800, Number(props.heightPx ?? 380)));
  const zoom = Math.max(1, Math.min(20, Math.round(Number(props.zoom ?? 15))));
  const borderRadius =
    typeof props.borderRadius === 'string' && props.borderRadius
      ? props.borderRadius
      : 'var(--effective-radius-image, 14px)';
  const showOpenButton = props.showOpenButton !== false;
  const openButtonLabel = String(
    props.openButtonLabel ?? 'Abrir no Google Maps'
  );
  const encodedQuery = encodeURIComponent(address || 'São Paulo, Brasil');
  const embedSrc = `https://maps.google.com/maps?q=${encodedQuery}&z=${zoom}&output=embed`;
  const externalHref = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;

  return (
    <section className="w-full py-6 flex flex-col gap-3">
      {(title || showOpenButton) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title ? (
            <h3 className="text-xl font-bold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>{title}</span>
            </h3>
          ) : (
            <span />
          )}
          {showOpenButton && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              data-cta="true"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--site-primary, #16A34A)',
                color: 'var(--site-primary-contrast, #FFFFFF)',
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{openButtonLabel}</span>
            </a>
          )}
        </div>
      )}

      <div
        className="w-full overflow-hidden border border-white/10 shadow-md"
        style={{ height: `${heightPx}px`, borderRadius }}
      >
        <iframe
          title={title || 'Mapa de localização'}
          src={embedSrc}
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  );
};

export const GOOGLE_MAPS_BLOCK_PLUGIN: OnyxBuilderPlugin = {
  id: 'google-maps-block',
  name: 'Mapa Interativo (Google Maps)',
  version: '1.0.0',
  description:
    'Registra o bloco MapEmbed para exibir mapas responsivos por endereço ou coordenadas com zoom e botão de rota.',
  category: 'blocks',
  enabledByDefault: true,
  blocks: [
    {
      schema: {
        type: 'MapEmbed',
        label: 'Mapa (Google Maps)',
        description: 'Mapa interativo incorporado por endereço ou latitude/longitude',
        category: 'Plugins',
        defaultProps: () => ({
          title: 'Onde estamos',
          addressOrCoords: 'Av. Paulista, 1578 - São Paulo, SP',
          heightPx: 380,
          zoom: 15,
          showOpenButton: true,
          openButtonLabel: 'Abrir no Google Maps',
        }),
        fields: [
          {
            key: 'title',
            label: 'Título da Seção',
            type: 'text',
            tab: 'content',
            inlineEditable: true,
          },
          {
            key: 'addressOrCoords',
            label: 'Endereço ou Coordenadas (lat, lng)',
            type: 'text',
            tab: 'content',
            placeholder: 'Ex: Av. Paulista, 1578 ou -23.5614,-46.6559',
          },
          {
            key: 'showOpenButton',
            label: 'Exibir botão "Abrir no Google Maps"',
            type: 'boolean',
            tab: 'content',
          },
          {
            key: 'openButtonLabel',
            label: 'Texto do Botão Externo',
            type: 'text',
            tab: 'content',
          },
          {
            key: 'heightPx',
            label: 'Altura do Mapa (px)',
            type: 'number',
            tab: 'style',
            min: 200,
            max: 800,
            step: 20,
            defaultValue: 380,
          },
          {
            key: 'zoom',
            label: 'Zoom',
            type: 'number',
            tab: 'style',
            min: 1,
            max: 20,
            step: 1,
            defaultValue: 15,
          },
          {
            key: 'borderRadius',
            label: 'Arredondamento do Mapa',
            type: 'radius',
            tab: 'style',
            allowInherit: true,
          },
        ],
      },
      render: (props) => <PluginMapEmbedView {...props} />,
    },
  ],
};

export const CUSTOM_CODE_PLUGIN: OnyxBuilderPlugin = {
  id: 'custom-code',
  name: 'Código Customizado Global',
  version: '1.0.0',
  description:
    'CSS Global escopado ao vivo no site e snippets personalizados para <head> e </body>.',
  category: 'code',
  enabledByDefault: false,
  defaultSettings: {
    customCss: '',
    headCode: '',
    bodyEndCode: '',
    executeScriptsInStandalonePreview: false,
  },
  settingsTabs: [
    {
      id: 'custom-code-editor',
      label: 'CSS Global & Scripts (<head> / </body>)',
      render: ({ settings, onChange }) => (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">
              CSS Global Customizado (Aplicado ao vivo no Canvas)
            </label>
            <textarea
              rows={5}
              value={String(settings.customCss ?? '')}
              onChange={(e) => onChange({ ...settings, customCss: e.target.value })}
              placeholder="/* Escopado automaticamente dentro do site */&#10;h1 { letter-spacing: -0.04em; }"
              className="px-3 py-2 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">
              Snippets no &lt;head&gt;
            </label>
            <textarea
              rows={3}
              value={String(settings.headCode ?? '')}
              onChange={(e) => onChange({ ...settings, headCode: e.target.value })}
              placeholder='<meta name="theme-color" content="#065F46" />'
              className="px-3 py-2 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">
              Snippets antes de &lt;/body&gt;
            </label>
            <textarea
              rows={3}
              value={String(settings.bodyEndCode ?? '')}
              onChange={(e) =>
                onChange({ ...settings, bodyEndCode: e.target.value })
              }
              placeholder='<script>console.log("Site carregado");</script>'
              className="px-3 py-2 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
          </div>

          <label
            className="flex items-start justify-between gap-3 p-2.5 rounded-xl border cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold">
                Executar scripts no Preview em Nova Aba
              </span>
              <span
                className="text-[10px]"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Nunca executa no estúdio de edição por segurança. Quando ativo, injeta os snippets via DOM apenas no StandaloneSitePreview.
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.executeScriptsInStandalonePreview)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  executeScriptsInStandalonePreview: e.target.checked,
                })
              }
              className="mt-1 accent-[#16A34A]"
            />
          </label>
        </div>
      ),
    },
  ],
  scripts: [
    {
      id: 'custom-code-head',
      name: 'Custom CSS & Head Code',
      placement: 'head',
      getCode: (settings) => {
        const parts: string[] = [];
        const css = String(settings.customCss ?? '').trim();
        const head = String(settings.headCode ?? '').trim();
        if (css) parts.push(`<style>\n${css}\n</style>`);
        if (head) parts.push(head);
        return parts.join('\n');
      },
    },
    {
      id: 'custom-code-body',
      name: 'Custom Body End Code',
      placement: 'body-end',
      getCode: (settings) => String(settings.bodyEndCode ?? '').trim(),
    },
  ],
};

export const BUILTIN_PLUGINS: readonly OnyxBuilderPlugin[] = [
  SAAS_BLOCKS_PLUGIN,
  GOOGLE_MAPS_BLOCK_PLUGIN,
  ANNOUNCEMENT_BAR_PLUGIN,
  LGPD_COOKIES_PLUGIN,
  PROMO_POPUP_PLUGIN,
  WHATSAPP_WIDGET_PLUGIN,
  ANALYTICS_PIXEL_PLUGIN,
  CUSTOM_CODE_PLUGIN,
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
