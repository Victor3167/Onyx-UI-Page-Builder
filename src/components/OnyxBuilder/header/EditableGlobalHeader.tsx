import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Heart,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { SiteThemeMode } from '../store/types';
import {
  type EditableHeaderConfig,
  type SearchableCatalogItem,
} from './headerTypes';
import { formatCurrencyBrl } from './CartDrawer';
import { useOptionalStorefront } from '../storefront/StorefrontContext';

export interface EditableGlobalHeaderProps {
  config: EditableHeaderConfig;
  siteThemeMode: SiteThemeMode;
  isInteractive: boolean;
  searchableItems?: SearchableCatalogItem[];
  onNavigate?: (href: string, itemId?: string) => void;
}

export const EditableGlobalHeader = ({
  config,
  siteThemeMode,
  isInteractive,
  searchableItems = [],
  onNavigate,
}: EditableGlobalHeaderProps) => {
  const storefront = useOptionalStorefront();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const accountCloseTimerRef = useRef<number | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const wishlistBoxRef = useRef<HTMLDivElement | null>(null);

  const isLight = siteThemeMode === 'light';
  const headerBg =
    config.backgroundColor ||
    (isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(9, 9, 11, 0.92)');
  const headerText = config.textColor || (isLight ? '#111827' : '#F4F4F5');
  const headerMutedText = isLight ? '#4B5563' : '#A1A1AA';
  const headerBorder =
    config.borderColor || (isLight ? '#E5E7EB' : 'rgba(255,255,255,0.08)');
  const surfaceCardBg = isLight ? '#FFFFFF' : '#111115';
  const subtleCardBg = isLight ? '#F9FAFB' : 'rgba(255,255,255,0.04)';
  const cardBorder = isLight ? '#E5E7EB' : 'rgba(255,255,255,0.1)';

  const searchBg =
    config.searchBgColor || (isLight ? '#F3F4F6' : 'rgba(255,255,255,0.06)');
  const searchBorder =
    config.searchBorderColor || (isLight ? '#D1D5DB' : 'rgba(255,255,255,0.12)');
  const searchText = config.searchTextColor || headerText;
  const searchIconCol = config.searchIconColor || headerMutedText;
  const effectiveSearchRadius =
    config.searchRadius || 'var(--site-radius-input, 10px)';

  const cartBadgeCount = isInteractive && storefront
    ? storefront.cartTotalCount
    : config.demoCartItems.reduce((sum, item) => sum + item.quantity, 0);

  const wishlistBadgeCount = isInteractive && storefront
    ? storefront.wishlistItems.length
    : 1;

  const filteredSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableItems
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle ?? ''} ${item.category ?? ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [searchQuery, searchableItems]);

  useEffect(() => {
    if (!isInteractive) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (
        storefront?.isWishlistOpen &&
        wishlistBoxRef.current &&
        !wishlistBoxRef.current.contains(target)
      ) {
        storefront.setIsWishlistOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isInteractive, storefront]);

  useEffect(() => {
    return () => {
      if (accountCloseTimerRef.current) {
        window.clearTimeout(accountCloseTimerRef.current);
      }
    };
  }, []);

  const openAccountHover = () => {
    if (!isInteractive) return;
    if (accountCloseTimerRef.current) {
      window.clearTimeout(accountCloseTimerRef.current);
      accountCloseTimerRef.current = null;
    }
    setAccountOpen(true);
  };

  const scheduleCloseAccountHover = () => {
    if (!isInteractive) return;
    if (accountCloseTimerRef.current) {
      window.clearTimeout(accountCloseTimerRef.current);
    }
    accountCloseTimerRef.current = window.setTimeout(() => {
      setAccountOpen(false);
    }, 180);
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (!isInteractive) {
      e.preventDefault();
      return;
    }
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
      setMobileMenuOpen(false);
    }
  };

  const handleSubmitAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storefront) return;
    if (!authEmail.trim() || !authEmail.includes('@')) {
      setAuthError('Informe um e-mail válido.');
      return;
    }
    if (storefront.authModalMode === 'register' && !authName.trim()) {
      setAuthError('Informe seu nome completo.');
      return;
    }
    setAuthError(null);
    if (storefront.authModalMode === 'register') {
      storefront.registerUser(authName, authEmail);
    } else {
      storefront.loginUser(authEmail, authName || undefined);
    }
    setAuthPassword('');
  };

  const renderSearchBar = (mobile = false) => {
    if (!config.showSearch) return null;
    return (
      <div
        ref={mobile ? undefined : searchBoxRef}
        className={mobile ? 'relative w-full' : 'relative flex-1 max-w-md mx-2'}
      >
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 absolute left-3 pointer-events-none"
            style={{ color: searchIconCol }}
          />
          <input
            type="text"
            readOnly={!isInteractive}
            data-custom-radius="true"
            value={isInteractive ? searchQuery : ''}
            onFocus={() => {
              if (isInteractive) setSearchOpen(true);
            }}
            onChange={(e) => {
              if (!isInteractive) return;
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={config.searchPlaceholder}
            className="w-full pl-9 pr-8 py-2 text-xs border focus:outline-none transition-colors"
            style={{
              backgroundColor: searchBg,
              borderColor: searchBorder,
              color: searchText,
              borderRadius: effectiveSearchRadius,
            }}
          />
          {isInteractive && searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              className="absolute right-2.5 p-0.5 rounded opacity-60 hover:opacity-100 cursor-pointer"
              style={{ color: searchText }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Live Search Dropdown in Interactive Preview */}
        {isInteractive && searchOpen && searchQuery.trim() !== '' && (
          <div
            className="absolute top-full left-0 right-0 mt-2 border shadow-2xl overflow-hidden z-[90]"
            style={{
              backgroundColor: surfaceCardBg,
              borderColor: cardBorder,
              color: headerText,
              borderRadius: 'var(--site-radius-card, 16px)',
            }}
          >
            {filteredSearchResults.length === 0 ? (
              <div
                className="p-4 text-xs text-center"
                style={{ color: headerMutedText }}
              >
                Nenhum resultado encontrado para &quot;{searchQuery}&quot;.
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: cardBorder }}>
                {filteredSearchResults.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2.5 hover:bg-emerald-500/5 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setMobileMenuOpen(false);
                        onNavigate?.(res.href, res.collectionItemId);
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {res.imageUrl && (
                        <img
                          src={res.imageUrl}
                          alt={res.title}
                          className="w-9 h-9 object-cover shrink-0 border"
                          style={{
                            borderColor: cardBorder,
                            borderRadius: 'var(--site-radius-image, 8px)',
                          }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{res.title}</p>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {res.category && (
                            <span
                              className="px-1.5 py-0.2 rounded font-medium"
                              style={{
                                backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                color: 'var(--site-primary, #16A34A)',
                              }}
                            >
                              {res.category}
                            </span>
                          )}
                          {typeof res.price === 'number' && (
                            <span
                              className="font-bold"
                              style={{ color: 'var(--site-primary, #16A34A)' }}
                            >
                              {formatCurrencyBrl(res.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    {res.kind === 'product' && storefront && typeof res.price === 'number' && (
                      <button
                        type="button"
                        onClick={() => {
                          storefront.addToCart(
                            {
                              id: res.id,
                              name: res.title,
                              price: res.price ?? 0,
                              imageUrl: res.imageUrl,
                            },
                            true
                          );
                          setSearchOpen(false);
                        }}
                        className="px-2.5 py-1 text-[10px] font-semibold shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--site-primary, #16A34A)',
                          color: 'var(--site-primary-contrast, #FFFFFF)',
                          borderRadius: 'var(--site-radius-button, 8px)',
                        }}
                      >
                        + Carrinho
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header
        className={`w-full border-b backdrop-blur-md transition-colors ${
          config.sticky && isInteractive ? 'sticky top-0 z-50' : 'relative z-20'
        }`}
        style={{
          backgroundColor: headerBg,
          borderColor: headerBorder,
          color: headerText,
        }}
      >
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isInteractive) setMobileMenuOpen((prev) => !prev);
              }}
              className="lg:hidden p-2 rounded-lg hover:bg-black/5 cursor-pointer"
              style={{ color: headerText }}
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="text-2xl font-black tracking-tighter select-none"
              style={{ color: headerText }}
            >
              {config.logoText}
              <span style={{ color: 'var(--site-primary, #16A34A)' }}>
                {config.logoAccent}
              </span>
            </a>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 shrink-0">
            {config.links.map((link, idx) => (
              <a
                key={`${link.label}-${idx}`}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="text-xs font-semibold transition-colors hover:opacity-80 whitespace-nowrap"
                style={{ color: headerMutedText }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Search Bar */}
          <div className="hidden md:flex flex-1 justify-center min-w-0">
            {renderSearchBar(false)}
          </div>

          {/* Right Action Icons: Account, Wishlist, Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Account / Contact Icon with Hover Card */}
            {config.showAccount && (
              <div
                className="relative"
                onMouseEnter={openAccountHover}
                onMouseLeave={scheduleCloseAccountHover}
              >
                <button
                  type="button"
                  data-keep-round="true"
                  onClick={() => {
                    if (!isInteractive) return;
                    setAccountOpen((prev) => !prev);
                  }}
                  className="flex items-center gap-1.5 h-9 px-2.5 rounded-full border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: subtleCardBg,
                    borderColor: cardBorder,
                    color: headerText,
                  }}
                  title={storefront?.user ? `Olá, ${storefront.user.name}` : config.accountTitle}
                >
                  <User className="w-4 h-4" />
                  {isInteractive && storefront?.user && (
                    <span className="hidden xl:inline text-[11px] font-semibold max-w-[90px] truncate">
                      {storefront.user.name.split(' ')[0]}
                    </span>
                  )}
                </button>

                {isInteractive && accountOpen && (
                  <div
                    onMouseEnter={openAccountHover}
                    onMouseLeave={scheduleCloseAccountHover}
                    className="absolute right-0 top-full mt-2 w-72 p-4 border shadow-2xl z-[95] flex flex-col gap-3"
                    style={{
                      backgroundColor: surfaceCardBg,
                      borderColor: cardBorder,
                      color: headerText,
                      borderRadius: 'var(--site-radius-card, 16px)',
                    }}
                  >
                    {/* 1. Access Area */}
                    {storefront?.user ? (
                      <div className="flex flex-col gap-2">
                        <div>
                          <p className="text-xs font-bold">
                            Olá, {storefront.user.name}
                          </p>
                          <p
                            className="text-[11px] truncate"
                            style={{ color: headerMutedText }}
                          >
                            {storefront.user.email}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              storefront.setAuthModalMode('orders');
                            }}
                            className="flex items-center justify-center gap-1.5 py-2 text-[11px] font-semibold border cursor-pointer"
                            style={{
                              backgroundColor: subtleCardBg,
                              borderColor: cardBorder,
                              borderRadius: 'var(--site-radius-button, 10px)',
                            }}
                          >
                            <Package className="w-3.5 h-3.5" />
                            Meus pedidos ({storefront.orders.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => storefront.logoutUser()}
                            className="flex items-center justify-center gap-1.5 py-2 text-[11px] font-semibold border text-rose-500 cursor-pointer"
                            style={{
                              backgroundColor: subtleCardBg,
                              borderColor: cardBorder,
                              borderRadius: 'var(--site-radius-button, 10px)',
                            }}
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sair
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        <div>
                          <p className="text-xs font-bold">{config.accountTitle}</p>
                          <p
                            className="text-[11px] mt-0.5 leading-snug"
                            style={{ color: headerMutedText }}
                          >
                            {config.accountSubtitle}
                          </p>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              setAuthError(null);
                              storefront?.setAuthModalMode('login');
                            }}
                            className="w-full py-2 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                            style={{
                              backgroundColor: 'var(--site-primary, #16A34A)',
                              color: 'var(--site-primary-contrast, #FFFFFF)',
                              borderRadius: 'var(--site-radius-button, 10px)',
                            }}
                          >
                            {config.loginButtonLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              setAuthError(null);
                              storefront?.setAuthModalMode('register');
                            }}
                            className="w-full py-2 text-xs font-semibold border cursor-pointer hover:opacity-80"
                            style={{
                              backgroundColor: subtleCardBg,
                              borderColor: cardBorder,
                              color: headerText,
                              borderRadius: 'var(--site-radius-button, 10px)',
                            }}
                          >
                            {config.registerButtonLabel}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 2. Support & Contact Info */}
                    {(config.contactPhone ||
                      config.contactWhatsapp ||
                      config.contactEmail ||
                      config.contactHours) && (
                      <div
                        className="pt-3 border-t flex flex-col gap-1.5 text-[11px]"
                        style={{ borderColor: cardBorder, color: headerMutedText }}
                      >
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider mb-0.5"
                          style={{ color: 'var(--site-primary, #16A34A)' }}
                        >
                          Atendimento ao Cliente
                        </span>
                        {config.contactPhone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>{config.contactPhone}</span>
                          </div>
                        )}
                        {config.contactWhatsapp && (
                          <div className="flex items-center gap-2">
                            <MessageCircle className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            <span>WhatsApp: {config.contactWhatsapp}</span>
                          </div>
                        )}
                        {config.contactEmail && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{config.contactEmail}</span>
                          </div>
                        )}
                        {config.contactHours && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{config.contactHours}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Wishlist / Favorites Icon */}
            {config.showWishlist && (
              <div ref={wishlistBoxRef} className="relative">
                <button
                  type="button"
                  data-keep-round="true"
                  onClick={() => {
                    if (!isInteractive || !storefront) return;
                    storefront.setIsWishlistOpen(!storefront.isWishlistOpen);
                  }}
                  className="relative flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: subtleCardBg,
                    borderColor: cardBorder,
                    color: headerText,
                  }}
                  title="Favoritos"
                >
                  <Heart className="w-4 h-4" />
                  {wishlistBadgeCount > 0 && (
                    <span
                      className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--site-primary, #16A34A)',
                        color: 'var(--site-primary-contrast, #FFFFFF)',
                      }}
                    >
                      {wishlistBadgeCount}
                    </span>
                  )}
                </button>

                {isInteractive && storefront?.isWishlistOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-72 p-3.5 border shadow-2xl z-[95] flex flex-col gap-2.5"
                    style={{
                      backgroundColor: surfaceCardBg,
                      borderColor: cardBorder,
                      color: headerText,
                      borderRadius: 'var(--site-radius-card, 16px)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">
                        Meus Favoritos ({storefront.wishlistItems.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => storefront.setIsWishlistOpen(false)}
                        className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {storefront.wishlistItems.length === 0 ? (
                      <p
                        className="text-xs py-4 text-center"
                        style={{ color: headerMutedText }}
                      >
                        Sua lista de favoritos está vazia.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                        {storefront.wishlistItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 p-2 border"
                            style={{
                              backgroundColor: subtleCardBg,
                              borderColor: cardBorder,
                              borderRadius: 'var(--site-radius-card, 12px)',
                            }}
                          >
                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-10 h-10 object-cover shrink-0"
                                style={{ borderRadius: 'var(--site-radius-image, 8px)' }}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold truncate">
                                {item.name}
                              </p>
                              <p
                                className="text-[11px] font-bold"
                                style={{ color: 'var(--site-primary, #16A34A)' }}
                              >
                                {formatCurrencyBrl(item.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => storefront.moveWishlistToCart(item.id)}
                              className="px-2 py-1 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: 'var(--site-primary, #16A34A)',
                                color: 'var(--site-primary-contrast, #FFFFFF)',
                                borderRadius: 'var(--site-radius-button, 8px)',
                              }}
                              title="Mover para o carrinho"
                            >
                              + Carrinho
                            </button>
                            <button
                              type="button"
                              onClick={() => storefront.removeFromWishlist(item.id)}
                              className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                              title="Remover dos favoritos"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Cart Icon */}
            {config.showCart && (
              <button
                type="button"
                data-keep-round="true"
                onClick={() => {
                  if (!isInteractive || !storefront) return;
                  storefront.setIsCartOpen(true);
                }}
                className="relative flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer"
                style={{
                  backgroundColor: subtleCardBg,
                  borderColor: cardBorder,
                  color: headerText,
                }}
                title="Abrir carrinho"
              >
                <ShoppingBag className="w-4 h-4" />
                {cartBadgeCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--site-primary, #16A34A)',
                      color: 'var(--site-primary-contrast, #FFFFFF)',
                    }}
                  >
                    {cartBadgeCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search & Navigation Drawer */}
        {isInteractive && mobileMenuOpen && (
          <div
            className="lg:hidden border-t px-4 py-3 flex flex-col gap-3"
            style={{ borderColor: headerBorder, backgroundColor: surfaceCardBg }}
          >
            {renderSearchBar(true)}
            <nav className="flex flex-col gap-1.5">
              {config.links.map((link, idx) => (
                <a
                  key={`mobile-${link.label}-${idx}`}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className="px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-black/5"
                  style={{ color: headerText }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Interactive Auth / Orders Modal */}
      {isInteractive && storefront && storefront.authModalMode && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div
            className="w-full max-w-sm p-5 border shadow-2xl flex flex-col gap-4"
            style={{
              backgroundColor: surfaceCardBg,
              borderColor: cardBorder,
              color: headerText,
              borderRadius: 'var(--site-radius-card, 16px)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {storefront.authModalMode === 'login'
                  ? config.loginButtonLabel
                  : storefront.authModalMode === 'register'
                  ? config.registerButtonLabel
                  : 'Meus Pedidos'}
              </h3>
              <button
                type="button"
                onClick={() => storefront.setAuthModalMode(null)}
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {storefront.authModalMode === 'orders' ? (
              storefront.orders.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: headerMutedText }}>
                  Você ainda não realizou nenhum pedido nesta sessão.
                </p>
              ) : (
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {storefront.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 border text-xs flex items-center justify-between"
                      style={{
                        backgroundColor: subtleCardBg,
                        borderColor: cardBorder,
                        borderRadius: 'var(--site-radius-card, 12px)',
                      }}
                    >
                      <div>
                        <p className="font-bold">Pedido #{ord.id}</p>
                        <p className="text-[11px]" style={{ color: headerMutedText }}>
                          {ord.itemCount} itens · {ord.createdAt}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className="font-bold"
                          style={{ color: 'var(--site-primary, #16A34A)' }}
                        >
                          {formatCurrencyBrl(ord.total)}
                        </p>
                        <span className="text-[10px] text-emerald-500 font-semibold">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <form onSubmit={handleSubmitAuth} className="flex flex-col gap-3">
                {storefront.authModalMode === 'register' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium">Nome completo</label>
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Maria Silva"
                      className="px-3 py-2 border text-xs focus:outline-none"
                      style={{
                        backgroundColor: subtleCardBg,
                        borderColor: cardBorder,
                        borderRadius: 'var(--site-radius-input, 10px)',
                      }}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium">E-mail</label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="px-3 py-2 border text-xs focus:outline-none"
                    style={{
                      backgroundColor: subtleCardBg,
                      borderColor: cardBorder,
                      borderRadius: 'var(--site-radius-input, 10px)',
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium">Senha</label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="px-3 py-2 border text-xs focus:outline-none"
                    style={{
                      backgroundColor: subtleCardBg,
                      borderColor: cardBorder,
                      borderRadius: 'var(--site-radius-input, 10px)',
                    }}
                  />
                </div>

                {authError && (
                  <p className="text-[11px] text-rose-500 font-medium">{authError}</p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--site-primary, #16A34A)',
                    color: 'var(--site-primary-contrast, #FFFFFF)',
                    borderRadius: 'var(--site-radius-button, 10px)',
                  }}
                >
                  {storefront.authModalMode === 'login'
                    ? config.loginButtonLabel
                    : config.registerButtonLabel}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
