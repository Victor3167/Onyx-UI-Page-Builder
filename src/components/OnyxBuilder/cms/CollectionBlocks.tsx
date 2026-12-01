import React from 'react';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';
import type { CmsCollection, CmsCollectionItem } from './types';

function pickFirstFieldValue(
  item: CmsCollectionItem,
  collection: CmsCollection | undefined,
  types: readonly string[],
  fallbackKeys: readonly string[]
): unknown {
  if (collection) {
    const field = collection.fields.find((f) => types.includes(f.type));
    if (field && item.data[field.key] !== undefined && item.data[field.key] !== '') {
      return item.data[field.key];
    }
  }
  for (const key of fallbackKeys) {
    if (item.data[key] !== undefined && item.data[key] !== '') {
      return item.data[key];
    }
  }
  return undefined;
}

export interface CollectionListBlockProps {
  title?: string;
  subtitle?: string;
  collection?: CmsCollection;
  items: CmsCollectionItem[];
  columns?: number;
  limit?: number;
  statusFilter?: string;
  showCategory?: boolean;
  showDateOrPrice?: boolean;
  emptyMessage?: string;
  imageRadius?: string;
  className?: string;
  hasTemplatePage?: boolean;
  onItemClick?: (item: CmsCollectionItem) => void;
}

export const OnyxCollectionListBlock = ({
  title,
  subtitle,
  collection,
  items,
  columns = 3,
  limit = 6,
  statusFilter = 'published',
  showCategory = true,
  showDateOrPrice = true,
  emptyMessage = 'Nenhum item encontrado nesta coleção.',
  imageRadius,
  className = '',
  hasTemplatePage = false,
  onItemClick,
}: CollectionListBlockProps) => {
  const filtered = items
    .filter((item) =>
      statusFilter === 'all' ? true : item.status === 'published'
    )
    .slice(0, Math.max(1, limit));

  const gridColsClass =
    columns === 2
      ? 'lg:grid-cols-2'
      : columns === 4
      ? 'lg:grid-cols-4'
      : 'lg:grid-cols-3';

  return (
    <section className={`w-full py-10 flex flex-col gap-8 ${className}`}>
      {(title || subtitle) && (
        <div className="flex flex-col gap-2">
          {title && (
            <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-zinc-400 text-base sm:text-lg">{subtitle}</p>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-white/10 bg-zinc-900/30 text-center text-sm text-zinc-400">
          {emptyMessage}
        </div>
      ) : (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${gridColsClass} gap-6`}>
          {filtered.map((item) => {
            const imageUrl = pickFirstFieldValue(item, collection, ['image'], [
              'coverImage',
              'image',
              'avatar',
            ]);
            const category = pickFirstFieldValue(item, collection, ['select'], [
              'category',
              'tag',
            ]);
            const summary = pickFirstFieldValue(
              item,
              collection,
              ['textarea', 'richtext'],
              ['excerpt', 'summary', 'description']
            );
            const dateVal = pickFirstFieldValue(item, collection, ['date'], [
              'publishedDate',
              'date',
            ]);
            const priceVal = pickFirstFieldValue(item, collection, ['number'], [
              'price',
            ]);

            return (
              <article
                key={item.id}
                onClick={() => onItemClick?.(item)}
                className={`group flex flex-col rounded-2xl bg-zinc-900/40 border border-white/5 overflow-hidden transition-all hover:border-emerald-500/40 ${
                  hasTemplatePage ? 'cursor-pointer' : ''
                }`}
              >
                {typeof imageUrl === 'string' && imageUrl && (
                  <div
                    className="onyx-card-image-frame aspect-[16/10] w-full overflow-hidden bg-zinc-950/50"
                    style={
                      imageRadius ? { borderRadius: imageRadius } : undefined
                    }
                  >
                    <img
                      src={imageUrl}
                      alt={item.title}
                      style={
                        imageRadius ? { borderRadius: imageRadius } : undefined
                      }
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="p-5 flex flex-col gap-3 flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {showCategory && typeof category === 'string' && category && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400">
                        <Tag className="w-3 h-3" />
                        {category}
                      </span>
                    )}

                    {showDateOrPrice && typeof priceVal === 'number' && (
                      <span className="text-sm font-bold text-emerald-400">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(priceVal)}
                      </span>
                    )}

                    {showDateOrPrice &&
                      typeof priceVal !== 'number' &&
                      typeof dateVal === 'string' &&
                      dateVal && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                          <Calendar className="w-3 h-3" />
                          {dateVal}
                        </span>
                      )}
                  </div>

                  <h3 className="text-lg font-semibold text-zinc-100 leading-snug group-hover:text-emerald-400 transition-colors">
                    {item.title}
                  </h3>

                  {typeof summary === 'string' && summary && (
                    <p className="text-sm text-zinc-400 line-clamp-3 leading-relaxed">
                      {summary.replace(/[#*_`>-]/g, '')}
                    </p>
                  )}

                  {hasTemplatePage && (
                    <span className="mt-auto pt-2 text-xs font-semibold text-emerald-400">
                      Ler mais →
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export interface CollectionItemDetailBlockProps {
  collection?: CmsCollection;
  item: CmsCollectionItem | null;
  showCoverImage?: boolean;
  showMetaBadge?: boolean;
  imageRadius?: string;
  backButtonLabel?: string;
  backButtonHref?: string;
  className?: string;
  onBackClick?: (href: string) => void;
}

function renderRichLines(text: string): React.ReactNode {
  const blocks = text.split(/\n{2,}/).filter(Boolean);
  return blocks.map((para, idx) => {
    const trimmed = para.trim();
    if (trimmed.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="text-2xl font-bold text-zinc-100 mt-4 mb-1 tracking-tight"
        >
          {trimmed.slice(3)}
        </h2>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h2
          key={idx}
          className="text-3xl font-bold text-zinc-100 mt-4 mb-1 tracking-tight"
        >
          {trimmed.slice(2)}
        </h2>
      );
    }
    if (trimmed.split('\n').every((line) => line.trim().startsWith('- '))) {
      return (
        <ul key={idx} className="list-disc pl-5 space-y-1.5 text-zinc-300">
          {trimmed.split('\n').map((line, liIdx) => (
            <li key={liIdx}>{line.trim().slice(2).replace(/\*\*/g, '')}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="text-base text-zinc-300 leading-relaxed">
        {trimmed.replace(/\*\*/g, '')}
      </p>
    );
  });
}

export const OnyxCollectionItemDetailBlock = ({
  collection,
  item,
  showCoverImage = true,
  showMetaBadge = true,
  imageRadius,
  backButtonLabel = 'Voltar',
  backButtonHref = '/blog',
  className = '',
  onBackClick,
}: CollectionItemDetailBlockProps) => {
  if (!item) {
    return (
      <section className={`w-full py-12 ${className}`}>
        <div className="p-10 rounded-2xl border border-white/10 bg-zinc-900/30 text-center text-sm text-zinc-400">
          Nenhum item disponível na coleção vinculada para pré-visualizar.
        </div>
      </section>
    );
  }

  const coverUrl = pickFirstFieldValue(item, collection, ['image'], [
    'coverImage',
    'image',
  ]);
  const category = pickFirstFieldValue(item, collection, ['select'], [
    'category',
  ]);
  const dateVal = pickFirstFieldValue(item, collection, ['date'], [
    'publishedDate',
    'date',
  ]);
  const priceVal = pickFirstFieldValue(item, collection, ['number'], ['price']);
  const excerpt = pickFirstFieldValue(item, collection, ['textarea'], [
    'excerpt',
    'summary',
  ]);
  const body = pickFirstFieldValue(item, collection, ['richtext'], [
    'content',
    'summary',
    'description',
  ]);

  return (
    <article className={`w-full py-8 max-w-4xl mx-auto flex flex-col gap-6 ${className}`}>
      {backButtonLabel && (
        <div>
          <a
            href={backButtonHref}
            onClick={(e) => {
              if (onBackClick) {
                e.preventDefault();
                onBackClick(backButtonHref);
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backButtonLabel}</span>
          </a>
        </div>
      )}

      {showMetaBadge && (
        <div className="flex items-center gap-3 flex-wrap">
          {typeof category === 'string' && category && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400">
              {category}
            </span>
          )}
          {typeof dateVal === 'string' && dateVal && (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
              <Calendar className="w-3.5 h-3.5" />
              {dateVal}
            </span>
          )}
          {typeof priceVal === 'number' && (
            <span className="text-lg font-bold text-emerald-400">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
              }).format(priceVal)}
            </span>
          )}
        </div>
      )}

      <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-100 leading-tight tracking-tight">
        {item.title}
      </h1>

      {typeof excerpt === 'string' && excerpt && (
        <p className="text-lg text-zinc-400 leading-relaxed">{excerpt}</p>
      )}

      {showCoverImage && typeof coverUrl === 'string' && coverUrl && (
        <div
          className="onyx-card-image-frame rounded-2xl overflow-hidden border border-white/10 max-h-[420px]"
          style={imageRadius ? { borderRadius: imageRadius } : undefined}
        >
          <img
            src={coverUrl}
            alt={item.title}
            style={imageRadius ? { borderRadius: imageRadius } : undefined}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {typeof body === 'string' && body && (
        <div className="flex flex-col gap-4 pt-2">{renderRichLines(body)}</div>
      )}
    </article>
  );
};
