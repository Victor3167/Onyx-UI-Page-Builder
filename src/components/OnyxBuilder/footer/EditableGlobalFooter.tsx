import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Phone,
  QrCode,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { SiteThemeMode } from '../store/types';
import type {
  EditableFooterConfig,
  FooterSocialPlatform,
} from './footerTypes';

export interface EditableGlobalFooterProps {
  config: EditableFooterConfig;
  siteThemeMode: SiteThemeMode;
  isInteractive: boolean;
  onNavigate?: (href: string) => void;
  onNewsletterLead?: (email: string) => void;
}

function renderSocialIcon(platform: FooterSocialPlatform) {
  switch (platform) {
    case 'instagram':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'whatsapp':
      return <MessageCircle className="w-4 h-4" />;
    case 'youtube':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
          <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case 'tiktok':
      return <Music2 className="w-4 h-4" />;
    case 'x':
    default:
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4l16 16" />
          <path d="M20 4L4 20" />
        </svg>
      );
  }
}

export const EditableGlobalFooter = ({
  config,
  siteThemeMode,
  isInteractive,
  onNavigate,
  onNewsletterLead,
}: EditableGlobalFooterProps) => {
  const [emailInput, setEmailInput] = useState('');
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const isLight = siteThemeMode === 'light';
  const footerBg =
    config.backgroundColor || (isLight ? '#F9FAFB' : '#09090B');
  const footerText =
    config.textColor || (isLight ? '#111827' : '#F4F4F5');
  const mutedText = config.textColor
    ? undefined
    : isLight
    ? '#4B5563'
    : '#A1A1AA';
  const borderCol =
    config.borderColor || (isLight ? '#E5E7EB' : 'rgba(255,255,255,0.08)');
  const cardBg = isLight ? '#FFFFFF' : 'rgba(255,255,255,0.04)';
  const badgeBg = isLight ? '#F3F4F6' : 'rgba(255,255,255,0.06)';

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    if (!isInteractive) {
      e.preventDefault();
      return;
    }
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isInteractive) return;
    const trimmed = emailInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setEmailError('Informe um e-mail válido.');
      return;
    }
    setEmailError(null);
    onNewsletterLead?.(trimmed);
    setSubscribedMsg(`Inscrição confirmada para ${trimmed}!`);
    setEmailInput('');
  };

  const hasPayments =
    config.showPaymentPix ||
    config.showPaymentCard ||
    config.showPaymentBoleto;

  return (
    <footer
      className="w-full border-t transition-colors"
      style={{
        backgroundColor: footerBg,
        color: footerText,
        borderColor: borderCol,
      }}
    >
      <div className="max-w-[1400px] mx-auto px-6 sm:px-8 py-12 flex flex-col gap-10">
        {/* Optional Mini Newsletter Banner */}
        {config.showNewsletter && (
          <div
            className="p-5 sm:p-6 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            style={{
              backgroundColor: cardBg,
              borderColor: borderCol,
              borderRadius: 'var(--site-radius-card, 16px)',
            }}
          >
            <div className="max-w-xl">
              <h3 className="text-base font-bold tracking-tight">
                {config.newsletterTitle || 'Newsletter'}
              </h3>
              {config.newsletterDescription && (
                <p
                  className="text-xs sm:text-sm mt-1"
                  style={{
                    color: mutedText,
                    opacity: config.textColor ? 0.78 : undefined,
                  }}
                >
                  {config.newsletterDescription}
                </p>
              )}
            </div>

            {subscribedMsg ? (
              <div
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
                style={{
                  backgroundColor: 'rgba(22, 163, 74, 0.14)',
                  color: '#16A34A',
                }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{subscribedMsg}</span>
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto"
              >
                <div className="flex flex-col gap-1">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder={
                      config.newsletterPlaceholder || 'seu@email.com'
                    }
                    className="w-full sm:w-64 px-3.5 py-2 border text-xs focus:outline-none"
                    style={{
                      backgroundColor: isLight
                        ? '#F9FAFB'
                        : 'rgba(255,255,255,0.06)',
                      borderColor: emailError ? '#EF4444' : borderCol,
                      color: footerText,
                      borderRadius: 'var(--site-radius-input, 10px)',
                    }}
                  />
                  {emailError && (
                    <span className="text-[10px] text-red-500">
                      {emailError}
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer shrink-0 transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--site-primary, #16A34A)',
                    color: 'var(--site-primary-contrast, #FFFFFF)',
                    borderRadius: 'var(--site-radius-button, 10px)',
                  }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{config.newsletterButtonText || 'Inscrever-se'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Main Footer Grid: Brand + Dynamic Columns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand & Institutional Details */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="inline-flex items-center gap-2.5 w-fit"
            >
              {config.logoImageUrl ? (
                <img
                  src={config.logoImageUrl}
                  alt={config.logoText || 'Logo'}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <span className="text-2xl font-black tracking-tighter">
                  {config.logoText || 'ONYX'}
                  <span style={{ color: 'var(--site-primary, #16A34A)' }}>
                    {config.logoAccent ?? '.'}
                  </span>
                </span>
              )}
            </a>

            {config.description && (
              <p
                className="text-xs sm:text-sm leading-relaxed max-w-sm"
                style={{
                  color: mutedText,
                  opacity: config.textColor ? 0.78 : undefined,
                }}
              >
                {config.description}
              </p>
            )}

            <div
              className="flex flex-col gap-1.5 text-xs"
              style={{
                color: mutedText,
                opacity: config.textColor ? 0.82 : undefined,
              }}
            >
              {config.phone && (
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{config.phone}</span>
                </span>
              )}
              {config.whatsapp && (
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>WhatsApp: {config.whatsapp}</span>
                </span>
              )}
              {config.email && (
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{config.email}</span>
                </span>
              )}
              {config.address && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{config.address}</span>
                </span>
              )}
            </div>

            {config.socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {config.socialLinks.map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={soc.label}
                    onClick={(e) => {
                      if (!isInteractive) e.preventDefault();
                    }}
                    className="p-2 rounded-lg border transition-colors hover:opacity-80"
                    style={{
                      backgroundColor: badgeBg,
                      borderColor: borderCol,
                      color: footerText,
                    }}
                  >
                    {renderSocialIcon(soc.platform)}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Dynamic Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {config.columns.map((col, idx) => (
              <div key={`${col.title}-${idx}`} className="flex flex-col gap-3">
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  {col.title}
                </h4>
                <ul className="flex flex-col gap-2">
                  {col.links.map((link, lIdx) => (
                    <li key={`${link.label}-${lIdx}`}>
                      <a
                        href={link.href || '/'}
                        onClick={(e) => handleLinkClick(e, link.href || '/')}
                        className="text-xs transition-opacity hover:opacity-100 opacity-75"
                        style={{ color: mutedText ?? footerText }}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Legal, Payments & Security Strip */}
        <div
          className="pt-6 border-t flex flex-col md:flex-row md:items-center justify-between gap-4"
          style={{ borderColor: borderCol }}
        >
          <div
            className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-[11px]"
            style={{
              color: mutedText,
              opacity: config.textColor ? 0.72 : undefined,
            }}
          >
            <span>{config.copyrightText}</span>
            {config.cnpj && <span className="font-mono">{config.cnpj}</span>}
          </div>

          {(hasPayments || config.showSecureBadge) && (
            <div className="flex flex-wrap items-center gap-2">
              {config.showPaymentPix && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium"
                  style={{
                    backgroundColor: badgeBg,
                    borderColor: borderCol,
                  }}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Pix
                </span>
              )}
              {config.showPaymentCard && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium"
                  style={{
                    backgroundColor: badgeBg,
                    borderColor: borderCol,
                  }}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Cartão
                </span>
              )}
              {config.showPaymentBoleto && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium"
                  style={{
                    backgroundColor: badgeBg,
                    borderColor: borderCol,
                  }}
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Boleto
                </span>
              )}
              {config.showSecureBadge && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold"
                  style={{
                    backgroundColor: 'rgba(22, 163, 74, 0.12)',
                    borderColor: 'rgba(22, 163, 74, 0.35)',
                    color: '#16A34A',
                  }}
                >
                  {config.secureBadgeLabel.toLowerCase().includes('ssl') ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <ShieldCheck className="w-3 h-3" />
                  )}
                  <span>{config.secureBadgeLabel || 'Site Seguro'}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
