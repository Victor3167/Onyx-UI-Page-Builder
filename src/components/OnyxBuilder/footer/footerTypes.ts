export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export type FooterSocialPlatform =
  | 'instagram'
  | 'whatsapp'
  | 'youtube'
  | 'linkedin'
  | 'tiktok'
  | 'x';

export interface FooterSocialLink {
  id: string;
  platform: FooterSocialPlatform;
  label: string;
  url: string;
}

export interface EditableFooterConfig {
  logoText: string;
  logoAccent: string;
  logoImageUrl: string;
  description: string;
  cnpj: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  copyrightText: string;
  columns: FooterColumn[];
  socialLinks: FooterSocialLink[];
  showPaymentPix: boolean;
  showPaymentCard: boolean;
  showPaymentBoleto: boolean;
  showSecureBadge: boolean;
  secureBadgeLabel: string;
  showNewsletter: boolean;
  newsletterTitle: string;
  newsletterDescription: string;
  newsletterPlaceholder: string;
  newsletterButtonText: string;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
}

export const DEFAULT_FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Institucional',
    links: [
      { label: 'Início', href: '/' },
      { label: 'Blog & Conteúdo', href: '/blog' },
      { label: 'Produtos', href: '/#seed_products_1' },
      { label: 'Diferenciais', href: '/#seed_features_1' },
    ],
  },
  {
    title: 'Atendimento',
    links: [
      { label: 'Central de Ajuda', href: '/blog' },
      { label: 'Trocas e Devoluções', href: '/blog' },
      { label: 'Política de Privacidade', href: '/blog' },
      { label: 'Termos de Uso', href: '/blog' },
    ],
  },
];

export const DEFAULT_FOOTER_SOCIAL_LINKS: FooterSocialLink[] = [
  {
    id: 'soc_ig',
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://instagram.com',
  },
  {
    id: 'soc_wa',
    platform: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/5511999998888',
  },
  {
    id: 'soc_yt',
    platform: 'youtube',
    label: 'YouTube',
    url: 'https://youtube.com',
  },
];

export const DEFAULT_FOOTER_CONFIG: EditableFooterConfig = {
  logoText: 'ONYX',
  logoAccent: '.',
  logoImageUrl: '',
  description:
    'Experiências digitais de alta conversão construídas com blocos Onyx UI e CMS visual integrado.',
  cnpj: 'CNPJ 42.190.812/0001-09',
  address: 'Av. Paulista, 1400 · São Paulo, SP',
  phone: '(11) 3000-4500',
  whatsapp: '(11) 99999-8888',
  email: 'contato@onyxstore.com.br',
  copyrightText: '© 2026 Onyx Store. Todos os direitos reservados.',
  columns: DEFAULT_FOOTER_COLUMNS,
  socialLinks: DEFAULT_FOOTER_SOCIAL_LINKS,
  showPaymentPix: true,
  showPaymentCard: true,
  showPaymentBoleto: true,
  showSecureBadge: true,
  secureBadgeLabel: 'Compra 100% Segura · SSL',
  showNewsletter: true,
  newsletterTitle: 'Receba novidades e cupons exclusivos',
  newsletterDescription: 'Fique por dentro de lançamentos e ofertas antecipadas.',
  newsletterPlaceholder: 'Digite seu melhor e-mail',
  newsletterButtonText: 'Inscrever-se',
  backgroundColor: '',
  textColor: '',
  borderColor: '',
};

function asString(val: unknown, fallback: string): string {
  return typeof val === 'string' ? val : fallback;
}

function asNonEmptyString(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim() !== '' ? val : fallback;
}

function asBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

const VALID_PLATFORMS = new Set<FooterSocialPlatform>([
  'instagram',
  'whatsapp',
  'youtube',
  'linkedin',
  'tiktok',
  'x',
]);

export function normalizeGlobalFooterProps(
  raw?: Record<string, unknown> | null
): EditableFooterConfig {
  const rec = raw && typeof raw === 'object' ? raw : {};

  const columns: FooterColumn[] = Array.isArray(rec.columns)
    ? rec.columns
        .filter((col): col is Record<string, unknown> => typeof col === 'object' && col !== null)
        .map((col) => ({
          title: asNonEmptyString(col.title, 'Links'),
          links: Array.isArray(col.links)
            ? col.links
                .filter(
                  (lnk): lnk is Record<string, unknown> =>
                    typeof lnk === 'object' && lnk !== null
                )
                .map((lnk) => ({
                  label: asNonEmptyString(lnk.label, 'Link'),
                  href: asString(lnk.href, '/'),
                }))
            : [],
        }))
    : DEFAULT_FOOTER_CONFIG.columns;

  const socialLinks: FooterSocialLink[] = Array.isArray(rec.socialLinks)
    ? rec.socialLinks
        .filter((soc): soc is Record<string, unknown> => typeof soc === 'object' && soc !== null)
        .map((soc, idx) => {
          const platformRaw = String(soc.platform ?? 'instagram');
          const platform: FooterSocialPlatform = VALID_PLATFORMS.has(
            platformRaw as FooterSocialPlatform
          )
            ? (platformRaw as FooterSocialPlatform)
            : 'instagram';
          return {
            id: asNonEmptyString(soc.id, `soc_${idx + 1}`),
            platform,
            label: asNonEmptyString(soc.label, platform),
            url: asString(soc.url, 'https://'),
          };
        })
    : DEFAULT_FOOTER_CONFIG.socialLinks;

  return {
    logoText: asString(rec.logoText, DEFAULT_FOOTER_CONFIG.logoText),
    logoAccent: asString(rec.logoAccent, DEFAULT_FOOTER_CONFIG.logoAccent),
    logoImageUrl: asString(rec.logoImageUrl, DEFAULT_FOOTER_CONFIG.logoImageUrl),
    description: asString(rec.description, DEFAULT_FOOTER_CONFIG.description),
    cnpj: asString(rec.cnpj, DEFAULT_FOOTER_CONFIG.cnpj),
    address: asString(rec.address, DEFAULT_FOOTER_CONFIG.address),
    phone: asString(rec.phone, DEFAULT_FOOTER_CONFIG.phone),
    whatsapp: asString(rec.whatsapp, DEFAULT_FOOTER_CONFIG.whatsapp),
    email: asString(rec.email, DEFAULT_FOOTER_CONFIG.email),
    copyrightText: asString(
      rec.copyrightText,
      DEFAULT_FOOTER_CONFIG.copyrightText
    ),
    columns,
    socialLinks,
    showPaymentPix: asBool(
      rec.showPaymentPix,
      DEFAULT_FOOTER_CONFIG.showPaymentPix
    ),
    showPaymentCard: asBool(
      rec.showPaymentCard,
      DEFAULT_FOOTER_CONFIG.showPaymentCard
    ),
    showPaymentBoleto: asBool(
      rec.showPaymentBoleto,
      DEFAULT_FOOTER_CONFIG.showPaymentBoleto
    ),
    showSecureBadge: asBool(
      rec.showSecureBadge,
      DEFAULT_FOOTER_CONFIG.showSecureBadge
    ),
    secureBadgeLabel: asString(
      rec.secureBadgeLabel,
      DEFAULT_FOOTER_CONFIG.secureBadgeLabel
    ),
    showNewsletter: asBool(
      rec.showNewsletter,
      DEFAULT_FOOTER_CONFIG.showNewsletter
    ),
    newsletterTitle: asString(
      rec.newsletterTitle,
      DEFAULT_FOOTER_CONFIG.newsletterTitle
    ),
    newsletterDescription: asString(
      rec.newsletterDescription,
      DEFAULT_FOOTER_CONFIG.newsletterDescription
    ),
    newsletterPlaceholder: asString(
      rec.newsletterPlaceholder,
      DEFAULT_FOOTER_CONFIG.newsletterPlaceholder
    ),
    newsletterButtonText: asString(
      rec.newsletterButtonText,
      DEFAULT_FOOTER_CONFIG.newsletterButtonText
    ),
    backgroundColor: asString(
      rec.backgroundColor,
      DEFAULT_FOOTER_CONFIG.backgroundColor
    ),
    textColor: asString(rec.textColor, DEFAULT_FOOTER_CONFIG.textColor),
    borderColor: asString(rec.borderColor, DEFAULT_FOOTER_CONFIG.borderColor),
  };
}
