export interface HeaderNavLink {
  label: string;
  href: string;
}

export type HeaderCouponType = 'percent' | 'fixed' | 'free-shipping';
export type CartCheckoutMode = 'simulated' | 'whatsapp' | 'external-url';

export interface HeaderCoupon {
  id: string;
  code: string;
  type: HeaderCouponType;
  value: number;
  description?: string;
}

export interface HeaderDemoCartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface EditableHeaderConfig {
  logoText: string;
  logoAccent: string;
  links: HeaderNavLink[];
  sticky: boolean;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  showSearch: boolean;
  searchPlaceholder: string;
  searchBgColor: string;
  searchBorderColor: string;
  searchIconColor: string;
  searchTextColor: string;
  searchRadius: string;
  showAccount: boolean;
  accountTitle: string;
  accountSubtitle: string;
  loginButtonLabel: string;
  registerButtonLabel: string;
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactHours: string;
  showWishlist: boolean;
  showCart: boolean;
  freeShippingThreshold: number;
  coupons: HeaderCoupon[];
  demoCartItems: HeaderDemoCartItem[];
  checkoutMode: CartCheckoutMode;
  checkoutWhatsappNumber: string;
  checkoutExternalUrl: string;
  checkoutPassQueryParams: boolean;
}

export interface SearchableCatalogItem {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  price?: number;
  imageUrl?: string;
  href: string;
  collectionItemId?: string;
  kind: 'product' | 'cms-item';
}

export const DEFAULT_HEADER_COUPONS: HeaderCoupon[] = [
  {
    id: 'cp_onyx10',
    code: 'ONYX10',
    type: 'percent',
    value: 10,
    description: '10% OFF em toda a loja',
  },
  {
    id: 'cp_fretegratis',
    code: 'FRETEGRATIS',
    type: 'free-shipping',
    value: 0,
    description: 'Frete grátis no pedido',
  },
];

export const DEFAULT_DEMO_CART_ITEMS: HeaderDemoCartItem[] = [
  {
    id: 'p1',
    name: 'Minimalist Watch',
    price: 299,
    quantity: 1,
    imageUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'p2',
    name: 'Wireless Headphones',
    price: 199,
    quantity: 1,
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  },
];

export const DEFAULT_HEADER_CONFIG: EditableHeaderConfig = {
  logoText: 'ONYX',
  logoAccent: '.',
  links: [
    { label: 'Home', href: '/' },
    { label: 'Blog', href: '/blog' },
    { label: 'Lançamentos', href: '/#seed_products_1' },
    { label: 'Diferenciais', href: '/#seed_features_1' },
  ],
  sticky: true,
  backgroundColor: '',
  textColor: '',
  borderColor: '',
  showSearch: true,
  searchPlaceholder: 'O que você está procurando?',
  searchBgColor: '',
  searchBorderColor: '',
  searchIconColor: '',
  searchTextColor: '',
  searchRadius: '',
  showAccount: true,
  accountTitle: 'Acesse sua conta',
  accountSubtitle: 'Acompanhe seus pedidos, favoritos e ofertas exclusivas.',
  loginButtonLabel: 'Entrar',
  registerButtonLabel: 'Criar conta',
  contactPhone: '(11) 3000-4500',
  contactWhatsapp: '(11) 99999-8888',
  contactEmail: 'suporte@onyxstore.com.br',
  contactHours: 'Seg a Sex · 09h às 18h',
  showWishlist: true,
  showCart: true,
  freeShippingThreshold: 299,
  coupons: DEFAULT_HEADER_COUPONS,
  demoCartItems: DEFAULT_DEMO_CART_ITEMS,
  checkoutMode: 'simulated',
  checkoutWhatsappNumber: '',
  checkoutExternalUrl: '',
  checkoutPassQueryParams: true,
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

export function normalizeGlobalHeaderProps(
  raw?: Record<string, unknown> | null
): EditableHeaderConfig {
  const rec = raw && typeof raw === 'object' ? raw : {};

  const links: HeaderNavLink[] = Array.isArray(rec.links)
    ? rec.links
        .filter((l): l is Record<string, unknown> => typeof l === 'object' && l !== null)
        .map((l) => ({
          label: asNonEmptyString(l.label, 'Link'),
          href: asNonEmptyString(l.href, '/'),
        }))
    : DEFAULT_HEADER_CONFIG.links.map((l) => ({ ...l }));

  const coupons: HeaderCoupon[] = Array.isArray(rec.coupons)
    ? rec.coupons
        .filter((c): c is Record<string, unknown> => typeof c === 'object' && c !== null)
        .map((c, idx) => {
          const typeVal =
            c.type === 'fixed' || c.type === 'free-shipping' || c.type === 'percent'
              ? c.type
              : 'percent';
          return {
            id: asNonEmptyString(c.id, `cp_${idx + 1}`),
            code: asNonEmptyString(c.code, 'PROMO').toUpperCase(),
            type: typeVal,
            value: typeof c.value === 'number' && !Number.isNaN(c.value) ? c.value : 0,
            description: typeof c.description === 'string' ? c.description : '',
          };
        })
    : DEFAULT_HEADER_COUPONS.map((c) => ({ ...c }));

  const demoCartItems: HeaderDemoCartItem[] = Array.isArray(rec.demoCartItems)
    ? rec.demoCartItems
        .filter((i): i is Record<string, unknown> => typeof i === 'object' && i !== null)
        .map((i, idx) => ({
          id: asNonEmptyString(i.id, `demo_${idx + 1}`),
          name: asNonEmptyString(i.name, `Produto ${idx + 1}`),
          price: typeof i.price === 'number' && !Number.isNaN(i.price) ? i.price : 99,
          quantity:
            typeof i.quantity === 'number' && i.quantity >= 1
              ? Math.floor(i.quantity)
              : 1,
          imageUrl: asString(i.imageUrl, ''),
        }))
    : DEFAULT_DEMO_CART_ITEMS.map((i) => ({ ...i }));

  return {
    logoText: asString(rec.logoText, DEFAULT_HEADER_CONFIG.logoText),
    logoAccent: asString(rec.logoAccent, DEFAULT_HEADER_CONFIG.logoAccent),
    links,
    sticky: asBool(rec.sticky, DEFAULT_HEADER_CONFIG.sticky),
    backgroundColor: asString(rec.backgroundColor, ''),
    textColor: asString(rec.textColor, ''),
    borderColor: asString(rec.borderColor, ''),
    showSearch: asBool(rec.showSearch, DEFAULT_HEADER_CONFIG.showSearch),
    searchPlaceholder: asNonEmptyString(
      rec.searchPlaceholder,
      DEFAULT_HEADER_CONFIG.searchPlaceholder
    ),
    searchBgColor: asString(rec.searchBgColor, ''),
    searchBorderColor: asString(rec.searchBorderColor, ''),
    searchIconColor: asString(rec.searchIconColor, ''),
    searchTextColor: asString(rec.searchTextColor, ''),
    searchRadius: asString(rec.searchRadius, ''),
    showAccount: asBool(rec.showAccount, DEFAULT_HEADER_CONFIG.showAccount),
    accountTitle: asNonEmptyString(rec.accountTitle, DEFAULT_HEADER_CONFIG.accountTitle),
    accountSubtitle: asNonEmptyString(
      rec.accountSubtitle,
      DEFAULT_HEADER_CONFIG.accountSubtitle
    ),
    loginButtonLabel: asNonEmptyString(
      rec.loginButtonLabel,
      DEFAULT_HEADER_CONFIG.loginButtonLabel
    ),
    registerButtonLabel: asNonEmptyString(
      rec.registerButtonLabel,
      DEFAULT_HEADER_CONFIG.registerButtonLabel
    ),
    contactPhone: asString(rec.contactPhone, DEFAULT_HEADER_CONFIG.contactPhone),
    contactWhatsapp: asString(rec.contactWhatsapp, DEFAULT_HEADER_CONFIG.contactWhatsapp),
    contactEmail: asString(rec.contactEmail, DEFAULT_HEADER_CONFIG.contactEmail),
    contactHours: asString(rec.contactHours, DEFAULT_HEADER_CONFIG.contactHours),
    showWishlist: asBool(rec.showWishlist, DEFAULT_HEADER_CONFIG.showWishlist),
    showCart: asBool(rec.showCart, DEFAULT_HEADER_CONFIG.showCart),
    freeShippingThreshold:
      typeof rec.freeShippingThreshold === 'number' && !Number.isNaN(rec.freeShippingThreshold)
        ? Math.max(0, rec.freeShippingThreshold)
        : DEFAULT_HEADER_CONFIG.freeShippingThreshold,
    coupons,
    demoCartItems,
    checkoutMode:
      rec.checkoutMode === 'whatsapp' ||
      rec.checkoutMode === 'external-url' ||
      rec.checkoutMode === 'simulated'
        ? rec.checkoutMode
        : DEFAULT_HEADER_CONFIG.checkoutMode,
    checkoutWhatsappNumber: asString(rec.checkoutWhatsappNumber, ''),
    checkoutExternalUrl: asString(rec.checkoutExternalUrl, ''),
    checkoutPassQueryParams: asBool(
      rec.checkoutPassQueryParams,
      DEFAULT_HEADER_CONFIG.checkoutPassQueryParams
    ),
  };
}
