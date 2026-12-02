import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Link2, Plus, Search, Sparkles, Trash2, Type, X } from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import {
  GOOGLE_FONTS_CATALOG,
  formatFontFamilyCss,
  parseGoogleFontInput,
  syncGoogleFontsInDocumentHead,
  type GoogleFontCategory,
  type ImportedGoogleFont,
} from '../utils/googleFontsLoader';

const WEIGHT_OPTIONS = [300, 400, 500, 600, 700, 800] as const;

const CATEGORY_TABS: readonly { id: 'all' | GoogleFontCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'sans-serif', label: 'Sans Serif' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'monospace', label: 'Mono' },
];

export const GoogleFontsManagerModal = () => {
  const {
    isGoogleFontsModalOpen,
    setIsGoogleFontsModalOpen,
    siteTheme,
    updateSiteTheme,
    showStudioToast,
  } = useBuilder();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GoogleFontCategory>('all');
  const [sampleText, setSampleText] = useState(
    'Design moderno & tipografia nítida 123'
  );
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [selectedWeights, setSelectedWeights] = useState<number[]>([400, 500, 600, 700]);
  const [catalogLimit, setCatalogLimit] = useState(6);

  const importedFonts: ImportedGoogleFont[] = useMemo(
    () => siteTheme.importedGoogleFonts ?? [],
    [siteTheme.importedGoogleFonts]
  );

  const importedSet = useMemo(
    () => new Set(importedFonts.map((f) => f.family.toLowerCase())),
    [importedFonts]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GOOGLE_FONTS_CATALOG.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.family.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, catalogLimit),
    [filteredCatalog, catalogLimit]
  );

  // Load ONLY the tiny character subset (&text=...) for currently visible catalog previews on demand
  useEffect(() => {
    if (!isGoogleFontsModalOpen) {
      syncGoogleFontsInDocumentHead([], 'onyx-gf-catalog-preview');
      return;
    }
    const previewFonts: ImportedGoogleFont[] = visibleCatalog.map((entry) => ({
      family: entry.family,
      weights: [400, 700],
      category: entry.category,
    }));
    syncGoogleFontsInDocumentHead(
      previewFonts,
      'onyx-gf-catalog-preview',
      sampleText || 'Abc 123'
    );
    return () => {
      syncGoogleFontsInDocumentHead([], 'onyx-gf-catalog-preview');
    };
  }, [isGoogleFontsModalOpen, visibleCatalog, sampleText]);

  const upsertImportedFonts = (incoming: ImportedGoogleFont[]) => {
    const next = [...importedFonts];
    for (const font of incoming) {
      const idx = next.findIndex(
        (existing) => existing.family.toLowerCase() === font.family.toLowerCase()
      );
      if (idx >= 0) {
        const mergedWeights = Array.from(
          new Set([...next[idx].weights, ...font.weights])
        ).sort((a, b) => a - b);
        next[idx] = {
          ...next[idx],
          weights: mergedWeights,
          ...(font.sourceUrl ? { sourceUrl: font.sourceUrl } : {}),
        };
      } else {
        next.push(font);
      }
    }
    updateSiteTheme({ importedGoogleFonts: next });
  };

  const handleImportCatalogFont = (
    family: string,
    category: GoogleFontCategory,
    availableWeights: readonly number[]
  ) => {
    const chosenWeights = selectedWeights.filter((w) =>
      availableWeights.includes(w)
    );
    upsertImportedFonts([
      {
        family,
        category,
        weights: chosenWeights.length > 0 ? chosenWeights : [...availableWeights],
      },
    ]);
    showStudioToast?.(`Fonte "${family}" importada!`);
  };

  const handleCustomImport = () => {
    setCustomError(null);
    const result = parseGoogleFontInput(customInput);
    if (!result.ok) {
      setCustomError(result.error);
      return;
    }
    const mergedFonts = result.fonts.map((f) => ({
      ...f,
      weights: f.sourceUrl
        ? f.weights
        : selectedWeights.length > 0
        ? [...selectedWeights]
        : f.weights,
    }));
    upsertImportedFonts(mergedFonts);
    setCustomInput('');
    showStudioToast?.(
      `${mergedFonts.map((f) => f.family).join(', ')} importada(s)!`
    );
  };

  const handleRemoveImported = (family: string) => {
    const next = importedFonts.filter(
      (f) => f.family.toLowerCase() !== family.toLowerCase()
    );
    updateSiteTheme({ importedGoogleFonts: next });
  };

  const applyFontToRole = (
    font: ImportedGoogleFont,
    role: 'headingFont' | 'bodyFont' | 'buttonFont'
  ) => {
    const stack = formatFontFamilyCss(font.family, font.category);
    if (role === 'bodyFont') {
      updateSiteTheme({ bodyFont: stack, fontFamily: stack });
    } else {
      updateSiteTheme({ [role]: stack });
    }
    const roleLabel =
      role === 'headingFont'
        ? 'Títulos'
        : role === 'bodyFont'
        ? 'Corpo'
        : 'Botões';
    showStudioToast?.(`"${font.family}" aplicada em ${roleLabel}`);
  };

  const toggleWeight = (w: number) => {
    setSelectedWeights((prev) =>
      prev.includes(w)
        ? prev.length > 1
          ? prev.filter((item) => item !== w)
          : prev
        : [...prev, w].sort((a, b) => a - b)
    );
  };

  return (
    <AnimatePresence>
      {isGoogleFontsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[110]"
            onClick={() => setIsGoogleFontsModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-4 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[860px] sm:max-w-[94vw] sm:max-h-[86vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <Type className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    Gerenciador de Google Fonts
                  </h2>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Importe fontes do catálogo ou cole um link do fonts.google.com
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGoogleFontsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-5">
              {/* Custom Import Box */}
              <div
                className="p-3.5 rounded-xl border flex flex-col gap-2.5"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Link2
                      className="w-3.5 h-3.5"
                      style={{ color: 'var(--studio-accent)' }}
                    />
                    Importação Livre (Nome ou Link Google Fonts)
                  </span>
                  <div className="flex items-center gap-1">
                    {WEIGHT_OPTIONS.map((w) => {
                      const active = selectedWeights.includes(w);
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => toggleWeight(w)}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border cursor-pointer transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--studio-accent-soft)',
                                  borderColor: 'var(--studio-accent)',
                                  color: 'var(--studio-accent-text)',
                                }
                              : {
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                  color: 'var(--studio-text-muted)',
                                }
                          }
                          title={`Incluir peso ${w}`}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => {
                      setCustomInput(e.target.value);
                      if (customError) setCustomError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCustomImport();
                    }}
                    placeholder='Ex: Roboto Slab  ou  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;700">'
                    className="flex-1 px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCustomImport}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shrink-0 transition-colors"
                    style={{ backgroundColor: 'var(--studio-primary)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Importar
                  </button>
                </div>

                {customError && (
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-danger)' }}
                  >
                    {customError}
                  </p>
                )}
              </div>

              {/* Active Imported Fonts in Project */}
              {importedFonts.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    Fontes Importadas no Projeto ({importedFonts.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {importedFonts.map((font) => {
                      const stack = formatFontFamilyCss(font.family, font.category);
                      const isHeading =
                        (siteTheme.headingFont || '').includes(font.family);
                      const isBody =
                        (siteTheme.bodyFont || siteTheme.fontFamily).includes(
                          font.family
                        );
                      const isButton =
                        (siteTheme.buttonFont || '').includes(font.family);

                      return (
                        <div
                          key={font.family}
                          className="p-3 rounded-xl border flex flex-col gap-2"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="text-sm font-bold truncate"
                                  style={{ fontFamily: stack }}
                                >
                                  {font.family}
                                </span>
                                <span
                                  className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                                  style={{
                                    backgroundColor: 'var(--studio-surface)',
                                    color: 'var(--studio-text-muted)',
                                  }}
                                >
                                  {font.weights.join(', ')}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveImported(font.family)}
                              className="p-1 rounded hover:bg-red-500/10 cursor-pointer shrink-0"
                              style={{ color: 'var(--studio-danger)' }}
                              title="Remover fonte importada"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            {(
                              [
                                {
                                  role: 'headingFont',
                                  label: 'Títulos',
                                  active: isHeading,
                                },
                                {
                                  role: 'bodyFont',
                                  label: 'Corpo',
                                  active: isBody,
                                },
                                {
                                  role: 'buttonFont',
                                  label: 'Botões',
                                  active: isButton,
                                },
                              ] as const
                            ).map((r) => (
                              <button
                                key={r.role}
                                type="button"
                                onClick={() => applyFontToRole(font, r.role)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors"
                                style={
                                  r.active
                                    ? {
                                        backgroundColor: 'var(--studio-accent-soft)',
                                        borderColor: 'var(--studio-accent)',
                                        color: 'var(--studio-accent-text)',
                                      }
                                    : {
                                        backgroundColor: 'var(--studio-surface)',
                                        borderColor: 'var(--studio-border)',
                                        color: 'var(--studio-text-secondary)',
                                      }
                                }
                              >
                                {r.active && <Check className="w-2.5 h-2.5" />}
                                <span>Usar em {r.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Search & Sample Controls */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    Catálogo Curado Google Fonts ({filteredCatalog.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {CATEGORY_TABS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat.id);
                          setCatalogLimit(8);
                        }}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
                        style={
                          categoryFilter === cat.id
                            ? {
                                backgroundColor: 'var(--studio-accent-soft)',
                                color: 'var(--studio-accent-text)',
                              }
                            : { color: 'var(--studio-text-secondary)' }
                        }
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative flex items-center">
                    <Search
                      className="w-3.5 h-3.5 absolute left-3"
                      style={{ color: 'var(--studio-text-muted)' }}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCatalogLimit(8);
                      }}
                      placeholder="Buscar no catálogo..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={sampleText}
                    onChange={(e) => setSampleText(e.target.value)}
                    placeholder="Texto de prévia ao vivo..."
                    className="w-full px-3 py-1.5 rounded-xl border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>

                {/* Visible Catalog Grid (loads lightweight subset &text= only for visible items) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {visibleCatalog.map((entry) => {
                    const isImported = importedSet.has(
                      entry.family.toLowerCase()
                    );
                    const fontCss = formatFontFamilyCss(
                      entry.family,
                      entry.category
                    );
                    return (
                      <div
                        key={entry.family}
                        className="p-3 rounded-xl border flex flex-col justify-between gap-2 transition-colors"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: isImported
                            ? 'var(--studio-accent)'
                            : 'var(--studio-border)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold truncate">
                              {entry.family}
                            </span>
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded uppercase font-semibold"
                              style={{
                                backgroundColor: 'var(--studio-surface-subtle)',
                                color: 'var(--studio-text-muted)',
                              }}
                            >
                              {entry.category}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleImportCatalogFont(
                                entry.family,
                                entry.category,
                                entry.weights
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer shrink-0 transition-colors"
                            style={
                              isImported
                                ? {
                                    backgroundColor: 'var(--studio-accent-soft)',
                                    color: 'var(--studio-accent-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--studio-primary)',
                                    color: '#FFFFFF',
                                  }
                            }
                          >
                            {isImported ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Importada</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3" />
                                <span>Importar</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p
                          className="text-base truncate py-1"
                          style={{ fontFamily: fontCss }}
                        >
                          {sampleText || 'Design moderno & tipografia nítida 123'}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {visibleCatalog.length < filteredCatalog.length && (
                  <button
                    type="button"
                    onClick={() =>
                      setCatalogLimit((prev) =>
                        Math.min(filteredCatalog.length, prev + 6)
                      )
                    }
                    className="self-center px-4 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-accent-text)',
                    }}
                  >
                    Carregar mais fontes ({filteredCatalog.length - visibleCatalog.length} restantes)
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
