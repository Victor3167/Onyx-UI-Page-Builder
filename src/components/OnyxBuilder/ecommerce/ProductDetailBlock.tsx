import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type { CmsCollectionItem } from '../cms/types';
import { sanitizeRichTextHtml } from '../cms/richTextUtils';
import { useOptionalStorefront } from '../storefront/StorefrontContext';
import { formatCurrencyBrl } from '../header/CartDrawer';
import { resolveProductDetailData } from './productDetailTypes';

export interface ProductDetailBlockProps {
  rawProps: Record<string, unknown>;
  activeItem?: CmsCollectionItem | null;
  isPreviewMode?: boolean;
  onNavigatePreview?: (href: string) => void;
}

export const ProductDetailBlock = ({
  rawProps,
  activeItem = null,
  isPreviewMode = false,
  onNavigatePreview,
}: ProductDetailBlockProps) => {
  const storefront = useOptionalStorefront();
  const data = resolveProductDetailData(rawProps, activeItem);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'specs'>(
    'description'
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Reset interactive selections cleanly when navigating to another CMS product item
  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSizeIdx(0);
    setSelectedColorIdx(0);
    setQuantity(1);
  }, [data.id]);

  const showSizes =
    typeof rawProps.showSizeSelector === 'boolean'
      ? rawProps.showSizeSelector
      : true;
  const showColors =
    typeof rawProps.showColorSelector === 'boolean'
      ? rawProps.showColorSelector
      : true;
  const backLabel =
    typeof rawProps.backButtonLabel === 'string'
      ? rawProps.backButtonLabel
      : 'Voltar para a loja';
  const backHref =
    typeof rawProps.backButtonHref === 'string'
      ? rawProps.backButtonHref
      : '/';
  const ctaLabel =
    typeof rawProps.addToCartLabel === 'string' && rawProps.addToCartLabel.trim()
      ? rawProps.addToCartLabel
      : 'Adicionar ao Carrinho';
  const imageRadius =
    typeof rawProps.imageRadius === 'string' && rawProps.imageRadius.trim()
      ? rawProps.imageRadius.trim()
      : undefined;

  const selectedSize = data.sizes[selectedSizeIdx] ?? data.sizes[0];
  const selectedColor = data.colors[selectedColorIdx] ?? data.colors[0];
  const effectivePrice =
    data.price + (selectedSize?.priceDelta ?? 0);
  const isAvailable =
    data.inStock &&
    (selectedSize?.inStock ?? true) &&
    (selectedColor?.inStock ?? true);

  const activeImage = data.images[selectedImageIdx] ?? data.images[0];
  const isWishlisted = Boolean(
    storefront?.wishlistItems.some((w) => w.id === data.id)
  );

  const buildVariantLabel = (): string | undefined => {
    const parts: string[] = [];
    if (showSizes && selectedSize) parts.push(`Tam: ${selectedSize.label}`);
    if (showColors && selectedColor) parts.push(`Cor: ${selectedColor.name}`);
    return parts.length > 0 ? parts.join(' / ') : undefined;
  };

  const handleAddToCart = () => {
    if (!isAvailable) return;
    if (!storefront) return;
    storefront.addToCart(
      {
        id: data.id,
        name: data.name,
        price: effectivePrice,
        imageUrl: activeImage,
        variantLabel: buildVariantLabel(),
        quantity,
      },
      true
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleToggleWishlist = () => {
    if (!storefront) return;
    storefront.toggleWishlist({
      id: data.id,
      name: data.name,
      price: effectivePrice,
      imageUrl: activeImage,
    });
  };

  return (
    <section className="w-full py-8 max-w-6xl mx-auto flex flex-col gap-8">
      {/* Breadcrumb / Back Navigation */}
      {backLabel && (
        <div>
          <a
            href={backHref}
            onClick={(e) => {
              if (!isPreviewMode) {
                e.preventDefault();
                return;
              }
              if (onNavigatePreview) {
                e.preventDefault();
                onNavigatePreview(backHref);
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--site-primary, #16A34A)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </a>
        </div>
      )}

      {/* Main 2-Column PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Left: Gallery + Thumbnails */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div
            data-custom-radius={imageRadius ? 'true' : undefined}
            className="onyx-card-image-frame aspect-square sm:aspect-[4/3] w-full overflow-hidden border border-white/10 bg-zinc-900/40"
            style={{
              borderRadius:
                imageRadius ||
                'var(--effective-radius-image, var(--site-radius-image, 12px))',
            }}
          >
            <img
              src={activeImage}
              alt={data.name}
              data-custom-radius={imageRadius ? 'true' : undefined}
              className="w-full h-full object-cover"
              style={{
                borderRadius:
                  imageRadius ||
                  'var(--effective-radius-image, var(--site-radius-image, 12px))',
              }}
            />
          </div>

          {data.images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {data.images.map((imgUrl, idx) => {
                const active = idx === selectedImageIdx;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    data-custom-radius={imageRadius ? 'true' : undefined}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-18 h-18 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      active
                        ? 'opacity-100 scale-[1.02]'
                        : 'opacity-65 hover:opacity-100 border-white/10'
                    }`}
                    style={{
                      borderColor: active
                        ? 'var(--site-primary, #16A34A)'
                        : undefined,
                      borderRadius:
                        imageRadius ||
                        'var(--effective-radius-image, var(--site-radius-image, 12px))',
                    }}
                  >
                    <img
                      src={imgUrl}
                      alt={`${data.name} - miniatura ${idx + 1}`}
                      data-custom-radius={imageRadius ? 'true' : undefined}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Title, Price, Variations & Actions */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              className="px-3 py-1 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: 'rgba(22, 163, 74, 0.14)',
                color: 'var(--site-primary, #16A34A)',
              }}
            >
              {data.category}
            </span>
            <span className="text-[11px] font-mono opacity-60">
              SKU: {data.sku}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {data.name}
            </h1>
            {data.shortDescription && (
              <p className="text-sm opacity-80 leading-relaxed">
                {data.shortDescription}
              </p>
            )}
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl border border-white/10 bg-zinc-900/30 flex flex-col gap-1">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span
                className="text-3xl font-black"
                style={{ color: 'var(--site-primary, #16A34A)' }}
              >
                {formatCurrencyBrl(effectivePrice)}
              </span>
              {data.compareAtPrice && data.compareAtPrice > effectivePrice && (
                <span className="text-sm line-through opacity-50">
                  {formatCurrencyBrl(data.compareAtPrice)}
                </span>
              )}
            </div>
            <span className="text-xs opacity-75">{data.installments}</span>
            <span
              className={`text-[11px] font-semibold mt-1 ${
                isAvailable ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isAvailable ? '● Em estoque · Envio imediato' : '● Variação esgotada'}
            </span>
          </div>

          {/* Color Selector */}
          {showColors && data.colors.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold">
                Cor:{' '}
                <span className="font-normal opacity-80">
                  {selectedColor?.name}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {data.colors.map((color, idx) => {
                  const active = idx === selectedColorIdx;
                  return (
                    <button
                      key={`${color.name}-${idx}`}
                      type="button"
                      data-keep-round="true"
                      onClick={() => setSelectedColorIdx(idx)}
                      title={color.name}
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                        active ? 'scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: color.hex,
                        borderColor: active
                          ? 'var(--site-primary, #16A34A)'
                          : 'rgba(161,161,170,0.45)',
                      }}
                    >
                      {active && (
                        <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {showSizes && data.sizes.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold">
                Tamanho:{' '}
                <span className="font-normal opacity-80">
                  {selectedSize?.label}
                </span>
              </span>
              <div className="flex flex-wrap gap-2">
                {data.sizes.map((size, idx) => {
                  const active = idx === selectedSizeIdx;
                  return (
                    <button
                      key={`${size.label}-${idx}`}
                      type="button"
                      onClick={() => setSelectedSizeIdx(idx)}
                      className="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--site-primary, #16A34A)',
                              borderColor: 'var(--site-primary, #16A34A)',
                              color: 'var(--site-primary-contrast, #FFFFFF)',
                            }
                          : {
                              borderColor: 'rgba(161,161,170,0.28)',
                            }
                      }
                    >
                      {size.label}
                      {size.priceDelta ? ` (+${formatCurrencyBrl(size.priceDelta)})` : ''}
                      {size.inStock === false ? ' · Esgotado' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart + Wishlist */}
          <div className="flex items-stretch gap-2.5 pt-1">
            <div className="inline-flex items-center border border-white/15 rounded-xl overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-3 hover:bg-white/5 cursor-pointer"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-3 text-sm font-bold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                className="px-3 py-3 hover:bg-white/5 cursor-pointer"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!isAvailable}
              onClick={handleAddToCart}
              className="flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--site-primary, #16A34A)',
                color: 'var(--site-primary-contrast, #FFFFFF)',
                borderRadius: 'var(--effective-radius-button, var(--site-radius-button, 10px))',
              }}
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Adicionado ao Carrinho!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isAvailable ? ctaLabel : 'Indisponível'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              title={isWishlisted ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
              className="px-3.5 rounded-xl border border-white/15 flex items-center justify-center cursor-pointer transition-colors hover:border-rose-500/60"
            >
              <Heart
                className={`w-4 h-4 ${
                  isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-[11px] opacity-75">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 shrink-0" style={{ color: 'var(--site-primary, #16A34A)' }} />
              <span>Cálculo de frete no carrinho</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--site-primary, #16A34A)' }} />
              <span>Garantia oficial de 12 meses</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tabs: Rich Description & Technical Specs */}
      <div className="pt-4 border-t border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
            style={
              activeTab === 'description'
                ? {
                    backgroundColor: 'var(--site-primary, #16A34A)',
                    borderColor: 'var(--site-primary, #16A34A)',
                    color: 'var(--site-primary-contrast, #FFFFFF)',
                  }
                : { borderColor: 'rgba(161,161,170,0.28)' }
            }
          >
            Descrição Detalhada
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('specs')}
            className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
            style={
              activeTab === 'specs'
                ? {
                    backgroundColor: 'var(--site-primary, #16A34A)',
                    borderColor: 'var(--site-primary, #16A34A)',
                    color: 'var(--site-primary-contrast, #FFFFFF)',
                  }
                : { borderColor: 'rgba(161,161,170,0.28)' }
            }
          >
            Especificações Técnicas ({data.specs.length})
          </button>
        </div>

        {activeTab === 'description' ? (
          <div
            className="p-6 rounded-2xl border border-white/10 bg-zinc-900/20 text-sm leading-relaxed opacity-90 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_blockquote]:border-l-2 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_img]:rounded-xl [&_img]:my-3"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichTextHtml(data.richDescription),
            }}
          />
        ) : (
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            {data.specs.map((spec, idx) => (
              <div
                key={`${spec.label}-${idx}`}
                className={`grid grid-cols-1 sm:grid-cols-3 px-4 py-3 text-xs ${
                  idx % 2 === 0 ? 'bg-white/[0.03]' : ''
                }`}
              >
                <span className="font-semibold opacity-75">{spec.label}</span>
                <span className="sm:col-span-2 opacity-90">{spec.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
