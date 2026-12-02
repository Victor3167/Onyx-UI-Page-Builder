import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { SiteThemeMode } from '../store/types';
import type { CartCheckoutMode, HeaderCoupon } from './headerTypes';
import {
  useOptionalStorefront,
  type StorefrontCartItem,
  type StorefrontOrder,
} from '../storefront/StorefrontContext';

export interface ShippingOption {
  id: 'pac' | 'sedex' | 'free';
  label: string;
  eta: string;
  price: number;
  eligible: boolean;
  reason?: string;
}

export interface CepLocationResult {
  cep: string;
  city: string;
  uf: string;
  source: 'viacep' | 'fallback';
}

export interface CouponEvaluationResult {
  valid: boolean;
  coupon: HeaderCoupon | null;
  discountAmount: number;
  waivesShipping: boolean;
  message: string;
}

export function formatCurrencyBrl(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatCepMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

const CEP_FALLBACK_REGIONS: Record<string, { city: string; uf: string; factor: number }> = {
  '0': { city: 'São Paulo', uf: 'SP', factor: 1 },
  '1': { city: 'Campinas', uf: 'SP', factor: 1.05 },
  '2': { city: 'Rio de Janeiro', uf: 'RJ', factor: 1.1 },
  '3': { city: 'Belo Horizonte', uf: 'MG', factor: 1.15 },
  '4': { city: 'Salvador', uf: 'BA', factor: 1.35 },
  '5': { city: 'Recife', uf: 'PE', factor: 1.45 },
  '6': { city: 'Fortaleza', uf: 'CE', factor: 1.5 },
  '7': { city: 'Brasília', uf: 'DF', factor: 1.25 },
  '8': { city: 'Curitiba', uf: 'PR', factor: 1.15 },
  '9': { city: 'Porto Alegre', uf: 'RS', factor: 1.2 },
};

export async function fetchAddressFromViaCep(
  cepDigits: string
): Promise<CepLocationResult> {
  const cleanDigits = cepDigits.replace(/\D/g, '').slice(0, 8);
  const formatted = formatCepMask(cleanDigits);
  const fallbackRegion = CEP_FALLBACK_REGIONS[cleanDigits[0] || '0'] ?? {
    city: 'São Paulo',
    uf: 'SP',
    factor: 1,
  };

  if (typeof fetch !== 'function') {
    return { cep: formatted, city: fallbackRegion.city, uf: fallbackRegion.uf, source: 'fallback' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cleanDigits}/json/`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      return { cep: formatted, city: fallbackRegion.city, uf: fallbackRegion.uf, source: 'fallback' };
    }
    const data = (await res.json()) as {
      erro?: boolean;
      localidade?: string;
      uf?: string;
    };
    if (data.erro || !data.localidade || !data.uf) {
      return { cep: formatted, city: fallbackRegion.city, uf: fallbackRegion.uf, source: 'fallback' };
    }
    return {
      cep: formatted,
      city: data.localidade,
      uf: data.uf,
      source: 'viacep',
    };
  } catch {
    clearTimeout(timeout);
    return {
      cep: formatted,
      city: fallbackRegion.city,
      uf: fallbackRegion.uf,
      source: 'fallback',
    };
  }
}

export function calculateShippingOptions(
  cepDigits: string,
  subtotal: number,
  freeShippingThreshold: number,
  hasFreeShippingCoupon: boolean
): ShippingOption[] {
  const region = CEP_FALLBACK_REGIONS[cepDigits[0] || '0'] ?? {
    city: 'São Paulo',
    uf: 'SP',
    factor: 1,
  };
  const pacPrice = Number((18.9 * region.factor).toFixed(2));
  const sedexPrice = Number((34.9 * region.factor).toFixed(2));
  const qualifiesFree =
    hasFreeShippingCoupon || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold);

  return [
    {
      id: 'free',
      label: 'Frete Grátis',
      eta: '4 a 7 dias úteis',
      price: 0,
      eligible: qualifiesFree,
      reason: qualifiesFree
        ? hasFreeShippingCoupon
          ? 'Liberado via cupom'
          : `Pedidos acima de ${formatCurrencyBrl(freeShippingThreshold)}`
        : `Faltam ${formatCurrencyBrl(Math.max(0, freeShippingThreshold - subtotal))}`,
    },
    {
      id: 'pac',
      label: 'PAC Econômico',
      eta: '5 a 8 dias úteis',
      price: pacPrice,
      eligible: true,
    },
    {
      id: 'sedex',
      label: 'SEDEX Expresso',
      eta: '1 a 3 dias úteis',
      price: sedexPrice,
      eligible: true,
    },
  ];
}

export function resolveCouponDiscount(
  rawCode: string,
  coupons: readonly HeaderCoupon[],
  subtotal: number
): CouponEvaluationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      coupon: null,
      discountAmount: 0,
      waivesShipping: false,
      message: 'Informe um código de cupom.',
    };
  }

  const found = coupons.find((c) => c.code.trim().toUpperCase() === code) ?? null;
  if (!found) {
    return {
      valid: false,
      coupon: null,
      discountAmount: 0,
      waivesShipping: false,
      message: `Cupom "${code}" não encontrado ou expirado.`,
    };
  }

  if (found.type === 'free-shipping') {
    return {
      valid: true,
      coupon: found,
      discountAmount: 0,
      waivesShipping: true,
      message: `Cupom ${found.code} aplicado: frete grátis liberado!`,
    };
  }

  if (found.type === 'percent') {
    const pct = Math.min(100, Math.max(0, found.value));
    const discountAmount = Number(((subtotal * pct) / 100).toFixed(2));
    return {
      valid: true,
      coupon: found,
      discountAmount,
      waivesShipping: false,
      message: `Cupom ${found.code} aplicado (${pct}% OFF).`,
    };
  }

  const discountAmount = Number(Math.min(subtotal, Math.max(0, found.value)).toFixed(2));
  return {
    valid: true,
    coupon: found,
    discountAmount,
    waivesShipping: false,
    message: `Cupom ${found.code} aplicado (-${formatCurrencyBrl(discountAmount)}).`,
  };
}

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

export function buildWhatsAppCheckoutUrl(params: {
  phone: string;
  storeName?: string;
  items: readonly StorefrontCartItem[];
  subtotal: number;
  shippingLabel?: string;
  shippingCost: number;
  cep?: string;
  cityUf?: string;
  couponCode?: string;
  discountAmount: number;
  total: number;
}): string | null {
  const digits = normalizeWhatsAppDigits(params.phone);
  if (digits.length < 10) return null;

  const lines: string[] = [
    `*Novo Pedido${params.storeName ? ` — ${params.storeName}` : ''}*`,
    '',
    '*Itens do Pedido:*',
  ];

  for (const item of params.items) {
    const varSuffix = item.variantLabel ? ` (${item.variantLabel})` : '';
    const lineTotal = formatCurrencyBrl(item.price * item.quantity);
    lines.push(`• ${item.quantity}x ${item.name}${varSuffix} — ${lineTotal}`);
  }

  lines.push('');
  lines.push(`*Subtotal:* ${formatCurrencyBrl(params.subtotal)}`);

  if (params.shippingLabel || params.cep) {
    const shipCostLabel =
      params.shippingCost === 0
        ? 'Grátis'
        : formatCurrencyBrl(params.shippingCost);
    const dest = params.cep
      ? ` · CEP ${params.cep}${params.cityUf ? ` (${params.cityUf})` : ''}`
      : '';
    lines.push(
      `*Entrega:* ${params.shippingLabel ?? 'A combinar'} (${shipCostLabel})${dest}`
    );
  }

  if (params.couponCode) {
    lines.push(
      `*Cupom:* ${params.couponCode}${
        params.discountAmount > 0
          ? ` (-${formatCurrencyBrl(params.discountAmount)})`
          : ''
      }`
    );
  }

  lines.push(`*Total Final:* ${formatCurrencyBrl(params.total)}`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildExternalCheckoutUrl(
  rawUrl: string,
  params: {
    total: number;
    itemCount: number;
    couponCode?: string;
    cep?: string;
    passQueryParams: boolean;
  }
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (params.passQueryParams) {
      parsed.searchParams.set('total', params.total.toFixed(2));
      parsed.searchParams.set('items', String(params.itemCount));
      if (params.couponCode) parsed.searchParams.set('coupon', params.couponCode);
      if (params.cep) parsed.searchParams.set('cep', params.cep);
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface CartDrawerProps {
  siteThemeMode: SiteThemeMode;
  freeShippingThreshold: number;
  coupons: readonly HeaderCoupon[];
  checkoutMode?: CartCheckoutMode;
  checkoutWhatsappNumber?: string;
  checkoutExternalUrl?: string;
  checkoutPassQueryParams?: boolean;
  fallbackWhatsapp?: string;
  storeName?: string;
}

export const CartDrawer = ({
  siteThemeMode,
  freeShippingThreshold,
  coupons,
  checkoutMode = 'simulated',
  checkoutWhatsappNumber = '',
  checkoutExternalUrl = '',
  checkoutPassQueryParams = true,
  fallbackWhatsapp = '',
  storeName = 'Onyx Store',
}: CartDrawerProps) => {
  const storefront = useOptionalStorefront();

  const [cepInput, setCepInput] = useState('');
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const [cepResult, setCepResult] = useState<CepLocationResult | null>(null);
  const [selectedShippingId, setSelectedShippingId] = useState<'pac' | 'sedex' | 'free'>('pac');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<HeaderCoupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [completedOrder, setCompletedOrder] = useState<StorefrontOrder | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const isLight = siteThemeMode === 'light';
  const surfaceBg = isLight ? '#FFFFFF' : '#09090B';
  const subtleBg = isLight ? '#F9FAFB' : '#141418';
  const borderCol = isLight ? '#E5E7EB' : 'rgba(255,255,255,0.1)';
  const textPrimary = isLight ? '#111827' : '#F4F4F5';
  const textSecondary = isLight ? '#4B5563' : '#A1A1AA';

  const cartItems = storefront?.cartItems ?? [];
  const subtotal = storefront?.cartSubtotal ?? 0;
  const totalCount = storefront?.cartTotalCount ?? 0;

  const couponEval = useMemo(() => {
    if (!appliedCoupon) {
      return {
        valid: false,
        coupon: null,
        discountAmount: 0,
        waivesShipping: false,
        message: '',
      };
    }
    return resolveCouponDiscount(appliedCoupon.code, coupons, subtotal);
  }, [appliedCoupon, coupons, subtotal]);

  const shippingOptions = useMemo(() => {
    if (!cepResult) return [];
    const digits = cepResult.cep.replace(/\D/g, '');
    return calculateShippingOptions(
      digits,
      subtotal,
      freeShippingThreshold,
      couponEval.waivesShipping
    );
  }, [cepResult, subtotal, freeShippingThreshold, couponEval.waivesShipping]);

  const effectiveShipping = useMemo(() => {
    if (shippingOptions.length === 0) return null;
    const picked = shippingOptions.find(
      (opt) => opt.id === selectedShippingId && opt.eligible
    );
    if (picked) return picked;
    const freeOpt = shippingOptions.find((opt) => opt.id === 'free' && opt.eligible);
    return freeOpt ?? shippingOptions.find((opt) => opt.eligible) ?? shippingOptions[1];
  }, [shippingOptions, selectedShippingId]);

  const shippingCost = couponEval.waivesShipping
    ? 0
    : effectiveShipping?.price ?? 0;
  const finalTotal = Math.max(0, subtotal - couponEval.discountAmount + shippingCost);

  if (!storefront) return null;

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cepInput.replace(/\D/g, '');
    if (digits.length !== 8) {
      setCepError('Digite um CEP completo com 8 dígitos.');
      return;
    }
    setCepError(null);
    setCepLoading(true);
    const location = await fetchAddressFromViaCep(digits);
    setCepLoading(false);
    setCepResult(location);

    const opts = calculateShippingOptions(
      digits,
      subtotal,
      freeShippingThreshold,
      couponEval.waivesShipping
    );
    const freeOpt = opts.find((o) => o.id === 'free' && o.eligible);
    if (freeOpt) {
      setSelectedShippingId('free');
    } else if (selectedShippingId === 'free') {
      setSelectedShippingId('pac');
    }
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const evaluation = resolveCouponDiscount(couponInput, coupons, subtotal);
    if (evaluation.valid && evaluation.coupon) {
      setAppliedCoupon(evaluation.coupon);
      setCouponFeedback({ ok: true, text: evaluation.message });
      if (evaluation.waivesShipping) {
        setSelectedShippingId('free');
      }
    } else {
      setCouponFeedback({ ok: false, text: evaluation.message });
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
    if (selectedShippingId === 'free' && subtotal < freeShippingThreshold) {
      setSelectedShippingId('pac');
    }
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    setCheckoutError(null);

    if (checkoutMode === 'whatsapp') {
      const targetPhone = checkoutWhatsappNumber.trim() || fallbackWhatsapp;
      const waUrl = buildWhatsAppCheckoutUrl({
        phone: targetPhone,
        storeName,
        items: cartItems,
        subtotal,
        shippingLabel: effectiveShipping?.label,
        shippingCost,
        cep: cepResult?.cep,
        cityUf: cepResult ? `${cepResult.city}/${cepResult.uf}` : undefined,
        couponCode: appliedCoupon?.code,
        discountAmount: couponEval.discountAmount,
        total: finalTotal,
      });
      if (!waUrl) {
        setCheckoutError(
          'Configure um número de WhatsApp válido no inspetor do Header (aba Carrinho) para finalizar por lá.'
        );
        return;
      }
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      const created = storefront.recordOrder(finalTotal, totalCount);
      setCompletedOrder(created);
      return;
    }

    if (checkoutMode === 'external-url') {
      const extUrl = buildExternalCheckoutUrl(checkoutExternalUrl, {
        total: finalTotal,
        itemCount: totalCount,
        couponCode: appliedCoupon?.code,
        cep: cepResult?.cep,
        passQueryParams: checkoutPassQueryParams,
      });
      if (!extUrl) {
        setCheckoutError(
          'Configure uma URL de checkout válida (http:// ou https://) no inspetor do Header.'
        );
        return;
      }
      window.open(extUrl, '_blank', 'noopener,noreferrer');
      const created = storefront.recordOrder(finalTotal, totalCount);
      setCompletedOrder(created);
      return;
    }

    const created = storefront.recordOrder(finalTotal, totalCount);
    setCompletedOrder(created);
  };

  return (
    <AnimatePresence>
      {storefront.isCartOpen && (
        <div
          className="fixed inset-0 z-[140] flex justify-end"
          style={{ fontFamily: 'var(--site-font-family, Inter, sans-serif)' }}
        >
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setCompletedOrder(null);
              storefront.setIsCartOpen(false);
            }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Right Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative z-10 w-full max-w-md h-full flex flex-col border-l shadow-2xl"
            style={{
              backgroundColor: surfaceBg,
              borderColor: borderCol,
              color: textPrimary,
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: borderCol }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 flex items-center justify-center"
                  style={{
                    backgroundColor: 'rgba(22, 163, 74, 0.14)',
                    color: 'var(--site-primary, #16A34A)',
                    borderRadius: 'var(--site-radius-button, 10px)',
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    Seu Carrinho
                  </h2>
                  <p className="text-[11px]" style={{ color: textSecondary }}>
                    {totalCount} {totalCount === 1 ? 'item' : 'itens'} selecionado(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCompletedOrder(null);
                  storefront.setIsCartOpen(false);
                }}
                className="p-2 rounded-lg transition-colors cursor-pointer hover:opacity-75"
                style={{ color: textSecondary }}
                aria-label="Fechar carrinho"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {!completedOrder && freeShippingThreshold > 0 && cartItems.length > 0 && (
              <div
                className="px-5 py-2.5 border-b text-[11px]"
                style={{
                  backgroundColor: subtleBg,
                  borderColor: borderCol,
                  color: textSecondary,
                }}
              >
                {subtotal >= freeShippingThreshold || couponEval.waivesShipping ? (
                  <span className="font-semibold text-emerald-500">
                    ✓ Parabéns! Você ganhou Frete Grátis neste pedido.
                  </span>
                ) : (
                  <span>
                    Faltam{' '}
                    <strong style={{ color: textPrimary }}>
                      {formatCurrencyBrl(freeShippingThreshold - subtotal)}
                    </strong>{' '}
                    para ganhar Frete Grátis.
                  </span>
                )}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5 studio-scrollbar">
              {completedOrder ? (
                <div
                  className="my-auto p-6 border text-center flex flex-col items-center gap-3"
                  style={{
                    backgroundColor: subtleBg,
                    borderColor: borderCol,
                    borderRadius: 'var(--site-radius-card, 16px)',
                  }}
                >
                  <div className="w-12 h-12 rounded-full flex items-center justify-center bg-emerald-500/15 text-emerald-500">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold">
                    Pedido #{completedOrder.id} confirmado!
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: textSecondary }}>
                    Obrigado pela compra ({completedOrder.itemCount} itens ·{' '}
                    {formatCurrencyBrl(completedOrder.total)}). Você pode acompanhar este
                    pedido no card de Conta do cabeçalho.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedOrder(null);
                      storefront.setIsCartOpen(false);
                    }}
                    className="mt-2 px-5 py-2.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--site-primary, #16A34A)',
                      color: 'var(--site-primary-contrast, #FFFFFF)',
                      borderRadius: 'var(--site-radius-button, 10px)',
                    }}
                  >
                    Continuar comprando
                  </button>
                </div>
              ) : cartItems.length === 0 ? (
                <div className="my-auto py-12 text-center flex flex-col items-center gap-3">
                  <ShoppingBag
                    className="w-10 h-10 opacity-30"
                    style={{ color: textSecondary }}
                  />
                  <p className="text-sm font-semibold">Seu carrinho está vazio</p>
                  <p className="text-xs max-w-[240px]" style={{ color: textSecondary }}>
                    Clique em adicionar ao carrinho nos produtos da página ou pela busca para testar o checkout.
                  </p>
                </div>
              ) : (
                <>
                  {/* Product List */}
                  <div className="flex flex-col gap-3">
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 border flex items-center gap-3"
                        style={{
                          backgroundColor: subtleBg,
                          borderColor: borderCol,
                          borderRadius: 'var(--site-radius-card, 16px)',
                        }}
                      >
                        <div
                          className="w-16 h-16 overflow-hidden shrink-0 border"
                          style={{
                            borderColor: borderCol,
                            borderRadius: 'var(--site-radius-image, 12px)',
                            backgroundColor: isLight ? '#F3F4F6' : '#1F2937',
                          }}
                        >
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center opacity-40">
                              <ShoppingBag className="w-5 h-5" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-semibold truncate">{item.name}</h4>
                          {item.variantLabel && (
                            <p
                              className="text-[11px] truncate mt-0.5"
                              style={{ color: textSecondary }}
                            >
                              {item.variantLabel}
                            </p>
                          )}
                          <p
                            className="text-xs font-bold mt-0.5"
                            style={{ color: 'var(--site-primary, #16A34A)' }}
                          >
                            {formatCurrencyBrl(item.price)}
                          </p>

                          <div className="flex items-center justify-between mt-2">
                            <div
                              className="inline-flex items-center border overflow-hidden"
                              style={{
                                borderColor: borderCol,
                                backgroundColor: surfaceBg,
                                borderRadius: 'var(--site-radius-button, 10px)',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => storefront.updateCartQuantity(item.id, -1)}
                                className="px-2 py-1 hover:opacity-75 cursor-pointer"
                                aria-label="Diminuir quantidade"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2 text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => storefront.updateCartQuantity(item.id, 1)}
                                className="px-2 py-1 hover:opacity-75 cursor-pointer"
                                aria-label="Aumentar quantidade"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => storefront.removeFromCart(item.id)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Remover item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Shipping / CEP Calculator */}
                  <div
                    className="p-3.5 border flex flex-col gap-2.5"
                    style={{
                      backgroundColor: subtleBg,
                      borderColor: borderCol,
                      borderRadius: 'var(--site-radius-card, 16px)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Truck
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--site-primary, #16A34A)' }}
                      />
                      <span>Calcular Frete (CEP)</span>
                    </div>

                    <form onSubmit={handleCalculateShipping} className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cepInput}
                        onChange={(e) => setCepInput(formatCepMask(e.target.value))}
                        placeholder="00000-000"
                        maxLength={9}
                        className="flex-1 px-3 py-2 border text-xs font-mono focus:outline-none"
                        style={{
                          backgroundColor: surfaceBg,
                          borderColor: borderCol,
                          color: textPrimary,
                          borderRadius: 'var(--site-radius-input, 10px)',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={cepLoading}
                        className="px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--site-primary, #16A34A)',
                          color: 'var(--site-primary-contrast, #FFFFFF)',
                          borderRadius: 'var(--site-radius-button, 10px)',
                        }}
                      >
                        {cepLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Calcular</span>
                      </button>
                    </form>

                    {cepError && (
                      <p className="text-[11px] text-rose-500 font-medium">{cepError}</p>
                    )}

                    {cepResult && (
                      <div className="flex flex-col gap-2 pt-1">
                        <div
                          className="flex items-center gap-1.5 text-[11px]"
                          style={{ color: textSecondary }}
                        >
                          <MapPin className="w-3 h-3 shrink-0 text-emerald-500" />
                          <span>
                            Entrega para{' '}
                            <strong style={{ color: textPrimary }}>
                              {cepResult.city} / {cepResult.uf}
                            </strong>{' '}
                            ({cepResult.cep})
                          </span>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          {shippingOptions.map((opt) => {
                            const selected = effectiveShipping?.id === opt.id;
                            return (
                              <label
                                key={opt.id}
                                className={`flex items-center justify-between gap-2 px-3 py-2 border text-xs transition-colors ${
                                  opt.eligible
                                    ? 'cursor-pointer'
                                    : 'opacity-45 cursor-not-allowed'
                                }`}
                                style={{
                                  backgroundColor: surfaceBg,
                                  borderColor: selected
                                    ? 'var(--site-primary, #16A34A)'
                                    : borderCol,
                                  borderRadius: 'var(--site-radius-card, 12px)',
                                }}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="radio"
                                    name="onyx-shipping"
                                    disabled={!opt.eligible}
                                    checked={selected}
                                    onChange={() => setSelectedShippingId(opt.id)}
                                    className="accent-emerald-600"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[11px]">{opt.label}</p>
                                    <p
                                      className="text-[10px]"
                                      style={{ color: textSecondary }}
                                    >
                                      {opt.reason || opt.eta}
                                    </p>
                                  </div>
                                </div>
                                <span className="font-bold text-[11px] shrink-0">
                                  {opt.price === 0 ? 'Grátis' : formatCurrencyBrl(opt.price)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Coupon Code */}
                  <div
                    className="p-3.5 border flex flex-col gap-2"
                    style={{
                      backgroundColor: subtleBg,
                      borderColor: borderCol,
                      borderRadius: 'var(--site-radius-card, 16px)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Tag
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--site-primary, #16A34A)' }}
                        />
                        Cupom de Desconto
                      </span>
                      {coupons.length > 0 && !appliedCoupon && (
                        <span
                          className="text-[10px] font-mono"
                          style={{ color: textSecondary }}
                        >
                          Ex: {coupons[0].code}
                        </span>
                      )}
                    </div>

                    {appliedCoupon ? (
                      <div
                        className="flex items-center justify-between px-3 py-2 border border-emerald-500/40 bg-emerald-500/10 text-xs"
                        style={{ borderRadius: 'var(--site-radius-input, 10px)' }}
                      >
                        <div>
                          <span className="font-bold text-emerald-500">
                            {appliedCoupon.code}
                          </span>
                          {appliedCoupon.description && (
                            <span
                              className="ml-2 text-[11px]"
                              style={{ color: textSecondary }}
                            >
                              {appliedCoupon.description}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="p-1 hover:opacity-70 cursor-pointer"
                          title="Remover cupom"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="ONYX10 ou FRETEGRATIS"
                          className="flex-1 px-3 py-2 border text-xs font-mono uppercase focus:outline-none"
                          style={{
                            backgroundColor: surfaceBg,
                            borderColor: borderCol,
                            color: textPrimary,
                            borderRadius: 'var(--site-radius-input, 10px)',
                          }}
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-2 border text-xs font-semibold cursor-pointer hover:opacity-80"
                          style={{
                            backgroundColor: surfaceBg,
                            borderColor: borderCol,
                            color: textPrimary,
                            borderRadius: 'var(--site-radius-button, 10px)',
                          }}
                        >
                          Aplicar
                        </button>
                      </form>
                    )}

                    {couponFeedback && (
                      <p
                        className={`text-[11px] font-medium ${
                          couponFeedback.ok ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {couponFeedback.text}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {!completedOrder && cartItems.length > 0 && (
              <div
                className="px-5 py-4 border-t flex flex-col gap-3"
                style={{
                  backgroundColor: subtleBg,
                  borderColor: borderCol,
                }}
              >
                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="flex justify-between" style={{ color: textSecondary }}>
                    <span>Subtotal</span>
                    <span>{formatCurrencyBrl(subtotal)}</span>
                  </div>
                  <div className="flex justify-between" style={{ color: textSecondary }}>
                    <span>
                      Frete{effectiveShipping ? ` (${effectiveShipping.label})` : ''}
                    </span>
                    <span>
                      {!cepResult
                        ? 'A calcular'
                        : shippingCost === 0
                        ? 'Grátis'
                        : formatCurrencyBrl(shippingCost)}
                    </span>
                  </div>
                  {couponEval.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-500 font-medium">
                      <span>Desconto ({appliedCoupon?.code})</span>
                      <span>-{formatCurrencyBrl(couponEval.discountAmount)}</span>
                    </div>
                  )}
                  <div
                    className="flex justify-between items-baseline pt-2 mt-1 border-t text-sm font-bold"
                    style={{ borderColor: borderCol }}
                  >
                    <span>Total Final</span>
                    <span className="text-base">{formatCurrencyBrl(finalTotal)}</span>
                  </div>
                </div>

                {checkoutError && (
                  <p className="text-[11px] font-medium text-rose-500">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-3 text-xs font-bold shadow-sm transition-opacity hover:opacity-90 cursor-pointer flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: 'var(--site-primary, #16A34A)',
                    color: 'var(--site-primary-contrast, #FFFFFF)',
                    borderRadius: 'var(--site-radius-button, 10px)',
                  }}
                >
                  {checkoutMode === 'whatsapp' && (
                    <MessageCircle className="w-4 h-4" />
                  )}
                  {checkoutMode === 'external-url' && (
                    <ExternalLink className="w-4 h-4" />
                  )}
                  <span>
                    {checkoutMode === 'whatsapp'
                      ? 'Finalizar no WhatsApp'
                      : checkoutMode === 'external-url'
                      ? 'Ir para Pagamento'
                      : 'Finalizar Compra'}
                  </span>
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
