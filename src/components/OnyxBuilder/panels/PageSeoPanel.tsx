import React from 'react';
import {
  AlertTriangle,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Search,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';

export const PageSeoPanel = () => {
  const { activePage, updatePageSeo, openMediaPicker } = useBuilder();
  const seo = activePage.seo;

  const previewTitle = seo.metaTitle.trim() || activePage.title;
  const previewDescription =
    seo.metaDescription.trim() ||
    'Adicione uma Meta Description para controlar como esta página aparece nos resultados do Google.';

  const displayOrigin = 'onyxstore.example.com';
  const displayPath =
    activePage.slug === '/' ? '' : activePage.slug.replace(/\//g, ' › ');

  return (
    <div className="flex flex-col gap-4">
      {/* Live Google SERP Preview */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <Search className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span
            className="text-xs font-semibold"
            style={{ color: 'var(--studio-text-primary)' }}
          >
            Preview no Google
          </span>
        </div>

        <div
          className="p-3.5 rounded-xl border flex flex-col gap-1"
          style={{
            backgroundColor: '#FFFFFF',
            borderColor: 'var(--studio-border)',
            color: '#111827',
          }}
        >
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#065F46] flex items-center justify-center text-[10px] font-bold">
              O
            </div>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-[11px] font-medium text-[#202124] truncate">
                Onyx Store
              </span>
              <span className="text-[10px] text-[#4d5156] truncate">
                https://{displayOrigin}
                {displayPath}
              </span>
            </div>
          </div>
          <p className="text-[14px] font-medium text-[#1a0dab] leading-snug line-clamp-1 mt-1">
            {previewTitle}
          </p>
          <p className="text-[11px] text-[#4d5156] leading-relaxed line-clamp-2">
            {previewDescription}
          </p>
        </div>
      </div>

      {/* Meta Title */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            className="text-xs font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Meta Title
          </label>
          <span
            className="text-[10px] font-mono"
            style={{
              color:
                seo.metaTitle.length > 60
                  ? 'var(--studio-danger)'
                  : 'var(--studio-text-muted)',
            }}
          >
            {seo.metaTitle.length}/60
          </span>
        </div>
        <input
          type="text"
          value={seo.metaTitle}
          onChange={(e) =>
            updatePageSeo(activePage.id, { metaTitle: e.target.value })
          }
          placeholder={activePage.title}
          className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        />
      </div>

      {/* Meta Description */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            className="text-xs font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Meta Description
          </label>
          <span
            className="text-[10px] font-mono"
            style={{
              color:
                seo.metaDescription.length > 160
                  ? 'var(--studio-danger)'
                  : 'var(--studio-text-muted)',
            }}
          >
            {seo.metaDescription.length}/160
          </span>
        </div>
        <textarea
          rows={3}
          value={seo.metaDescription}
          onChange={(e) =>
            updatePageSeo(activePage.id, { metaDescription: e.target.value })
          }
          placeholder="Descreva o conteúdo desta página para buscadores..."
          className="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 resize-y"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        />
      </div>

      {/* Open Graph Image */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            className="text-xs font-medium"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Open Graph Image (Compartilhamento)
          </label>
          <button
            type="button"
            onClick={() =>
              openMediaPicker((asset) =>
                updatePageSeo(activePage.id, { ogImage: asset.url })
              )
            }
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              color: 'var(--studio-accent-text)',
            }}
          >
            <FolderOpen className="w-3 h-3" />
            <span>Biblioteca</span>
          </button>
        </div>

        <div
          className="p-2 rounded-xl border flex flex-col gap-2"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          {seo.ogImage ? (
            <div className="relative rounded-lg overflow-hidden border" style={{ borderColor: 'var(--studio-border)' }}>
              <img
                src={seo.ogImage}
                alt="OG Preview"
                className="w-full h-24 object-cover"
              />
              <button
                type="button"
                onClick={() => updatePageSeo(activePage.id, { ogImage: '' })}
                className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/60 text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div
              className="h-14 rounded-lg border border-dashed flex items-center justify-center gap-1.5 text-[11px]"
              style={{
                borderColor: 'var(--studio-border-strong)',
                color: 'var(--studio-text-muted)',
              }}
            >
              <ImageIcon className="w-4 h-4" />
              <span>1200×630 recomendado</span>
            </div>
          )}

          <input
            type="text"
            value={seo.ogImage}
            onChange={(e) =>
              updatePageSeo(activePage.id, { ogImage: e.target.value })
            }
            placeholder="https://..."
            className="w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          />
        </div>
      </div>

      {/* Canonical URL */}
      <div className="flex flex-col gap-1.5">
        <label
          className="text-xs font-medium"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          Canonical URL
        </label>
        <input
          type="url"
          value={seo.canonicalUrl}
          onChange={(e) =>
            updatePageSeo(activePage.id, { canonicalUrl: e.target.value })
          }
          placeholder={`https://${displayOrigin}${activePage.slug}`}
          className="w-full px-3 py-2 rounded-lg border text-xs font-mono focus:outline-none"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-primary)',
          }}
        />
      </div>

      {/* noindex Toggle */}
      <div
        className="p-3 rounded-xl border flex items-center justify-between gap-3"
        style={{
          backgroundColor: seo.noIndex
            ? 'var(--studio-danger-soft)'
            : 'var(--studio-surface-subtle)',
          borderColor: seo.noIndex
            ? 'var(--studio-danger)'
            : 'var(--studio-border)',
        }}
      >
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            {seo.noIndex ? (
              <AlertTriangle
                className="w-3.5 h-3.5"
                style={{ color: 'var(--studio-danger)' }}
              />
            ) : (
              <Globe
                className="w-3.5 h-3.5"
                style={{ color: 'var(--studio-accent)' }}
              />
            )}
            <span className="text-xs font-semibold">Bloquear Indexação (noindex)</span>
          </div>
          <span
            className="text-[11px]"
            style={{ color: 'var(--studio-text-secondary)' }}
          >
            Impede mecanismos de busca de indexar esta rota.
          </span>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={seo.noIndex}
          onClick={() =>
            updatePageSeo(activePage.id, { noIndex: !seo.noIndex })
          }
          className="w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: seo.noIndex
              ? 'var(--studio-danger)'
              : 'var(--studio-border-strong)',
          }}
        >
          <div
            className={`w-4 h-4 rounded-full bg-white transition-transform ${
              seo.noIndex ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
};
