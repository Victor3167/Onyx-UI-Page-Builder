import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Copy,
  Database,
  FileText,
  Home,
  LayoutPanelTop,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { normalizePageSlug, slugify, type CmsPage, type PageKind } from './types';
import {
  PAGE_STARTER_TEMPLATES,
  buildStarterTemplateBlocks,
  type PageStarterTemplateId,
} from './starterTemplates';

export const PagesManagerModal = () => {
  const {
    pages,
    activePageId,
    collections,
    isPagesModalOpen,
    setIsPagesModalOpen,
    selectPage,
    createPage,
    duplicatePage,
    updatePageMeta,
    deletePage,
    publishPage,
    unpublishPage,
    discardDraftChanges,
  } = useBuilder();

  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [newKind, setNewKind] = useState<PageKind>('static');
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<PageStarterTemplateId>('blank');
  const [newCollectionId, setNewCollectionId] = useState(
    collections[0]?.id ?? ''
  );

  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');

  const filteredPages = pages.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createPage({
      title: newTitle.trim(),
      slug: newSlug.trim() || undefined,
      kind: newKind,
      boundCollectionId:
        newKind === 'collection-template' ? newCollectionId : undefined,
      initialBlocks:
        newKind === 'static'
          ? buildStarterTemplateBlocks(selectedTemplateId)
          : undefined,
    });
    setNewTitle('');
    setNewSlug('');
    setSlugTouched(false);
    setNewKind('static');
    setSelectedTemplateId('blank');
    setShowCreateForm(false);
  };

  const startEdit = (page: CmsPage) => {
    setEditingPageId(page.id);
    setEditTitle(page.title);
    setEditSlug(page.slug);
  };

  const commitEdit = (page: CmsPage) => {
    if (editTitle.trim()) {
      updatePageMeta(page.id, {
        title: editTitle.trim(),
        slug: page.isHome ? '/' : normalizePageSlug(editSlug, false),
      });
    }
    setEditingPageId(null);
  };

  return (
    <AnimatePresence>
      {isPagesModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsPagesModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-4xl h-[82vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="p-2 rounded-lg"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Gerenciador de Páginas
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {pages.length} página(s) · Controle de rotas, rascunhos e publicação
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm((prev) => !prev)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nova Página</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPagesModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Create Page Drawer */}
            {showCreateForm && (
              <form
                onSubmit={handleCreateSubmit}
                className="p-4 border-b grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                style={{
                  borderColor: 'var(--studio-border)',
                  backgroundColor: 'var(--studio-surface-subtle)',
                }}
              >
                <div className="sm:col-span-3 flex flex-col gap-1">
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Título *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewTitle(val);
                      if (!slugTouched) {
                        const base = slugify(val) || 'pagina';
                        setNewSlug(
                          newKind === 'collection-template'
                            ? `/${base}/[slug]`
                            : `/${base}`
                        );
                      }
                    }}
                    placeholder="Ex: Sobre Nós"
                    className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>

                <div className="sm:col-span-3 flex flex-col gap-1">
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Tipo de Página
                  </label>
                  <select
                    value={newKind}
                    onChange={(e) => {
                      const kind = e.target.value as PageKind;
                      setNewKind(kind);
                      if (kind === 'collection-template' && !newCollectionId && collections[0]) {
                        setNewCollectionId(collections[0].id);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    <option value="static">Página Estática</option>
                    <option value="collection-template">
                      Template de Coleção ([slug])
                    </option>
                  </select>
                </div>

                {newKind === 'collection-template' ? (
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      className="text-[11px] font-medium"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Coleção
                    </label>
                    <select
                      value={newCollectionId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setNewCollectionId(cid);
                        const col = collections.find((c) => c.id === cid);
                        if (col && !slugTouched) {
                          setNewSlug(`/${col.slug}/[slug]`);
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div
                  className={`${
                    newKind === 'collection-template'
                      ? 'sm:col-span-2'
                      : 'sm:col-span-4'
                  } flex flex-col gap-1`}
                >
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Rota (Slug)
                  </label>
                  <input
                    type="text"
                    value={newSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setNewSlug(e.target.value);
                    }}
                    placeholder="/sobre"
                    className="px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end gap-1.5">
                  <button
                    type="submit"
                    className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--studio-accent)' }}
                  >
                    Criar
                  </button>
                </div>

                {newKind === 'static' && (
                  <div className="sm:col-span-12 pt-1 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        Modelo Inicial (Starter Template)
                      </span>
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--studio-text-muted)' }}
                      >
                        Escolha uma estrutura pronta ou comece em branco
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {PAGE_STARTER_TEMPLATES.map((tpl) => {
                        const isSelected = selectedTemplateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setSelectedTemplateId(tpl.id)}
                            className="p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--studio-accent-soft)'
                                : 'var(--studio-surface)',
                              borderColor: isSelected
                                ? 'var(--studio-accent)'
                                : 'var(--studio-border)',
                            }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="text-[11px] font-semibold truncate"
                                style={{
                                  color: isSelected
                                    ? 'var(--studio-accent-text)'
                                    : 'var(--studio-text-primary)',
                                }}
                              >
                                {tpl.name}
                              </span>
                              <span
                                className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: isSelected
                                    ? '#16A34A'
                                    : 'var(--studio-surface-subtle)',
                                  color: isSelected
                                    ? '#FFFFFF'
                                    : 'var(--studio-text-secondary)',
                                }}
                              >
                                {tpl.badge}
                              </span>
                            </div>
                            <p
                              className="text-[10px] leading-snug line-clamp-2"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              {tpl.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* Search */}
            <div
              className="px-5 py-3 border-b"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--studio-text-muted)' }}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filtrar páginas por título ou slug..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>

            {/* Pages List */}
            <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-2.5">
              {filteredPages.map((page) => {
                const isActive = page.id === activePageId;
                const isEditing = editingPageId === page.id;
                const boundCollection = page.boundCollectionId
                  ? collections.find((c) => c.id === page.boundCollectionId)
                  : null;

                return (
                  <div
                    key={page.id}
                    className="p-3.5 rounded-xl border transition-all flex flex-col gap-3"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--studio-accent-soft)'
                        : 'var(--studio-surface)',
                      borderColor: isActive
                        ? 'var(--studio-accent)'
                        : 'var(--studio-border)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {page.isHome ? (
                          <div
                            className="p-1.5 rounded-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--studio-primary)',
                              color: '#FFFFFF',
                            }}
                            title="Página Inicial"
                          >
                            <Home className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div
                            className="p-1.5 rounded-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--studio-surface-subtle)',
                              color: 'var(--studio-text-secondary)',
                            }}
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                        )}

                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="px-2 py-1 rounded border text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-accent)',
                              }}
                            />
                            <input
                              type="text"
                              value={editSlug}
                              disabled={page.isHome}
                              onChange={(e) => setEditSlug(e.target.value)}
                              className="px-2 py-1 rounded border text-xs font-mono disabled:opacity-50"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => commitEdit(page)}
                              className="px-2.5 py-1 rounded text-xs font-semibold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--studio-primary)' }}
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPageId(null)}
                              className="px-2 py-1 rounded text-xs cursor-pointer"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold truncate">
                                {page.title}
                              </span>
                              <span
                                className="text-[11px] font-mono px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  color: 'var(--studio-text-secondary)',
                                }}
                              >
                                {page.slug}
                              </span>
                              {boundCollection && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor: 'var(--studio-surface)',
                                    color: 'var(--studio-accent-text)',
                                  }}
                                >
                                  <Database className="w-2.5 h-2.5" />
                                  {boundCollection.name}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                style={
                                  page.status === 'published'
                                    ? {
                                        backgroundColor: '#DCFCE7',
                                        color: '#065F46',
                                      }
                                    : {
                                        backgroundColor: 'var(--studio-surface-subtle)',
                                        color: 'var(--studio-text-secondary)',
                                      }
                                }
                              >
                                {page.status === 'published'
                                  ? 'Publicado'
                                  : 'Rascunho'}
                              </span>

                              {page.hasUnpublishedChanges &&
                                page.status === 'published' && (
                                  <span className="text-[10px] font-medium text-amber-600">
                                    ● Alterações em rascunho
                                  </span>
                                )}

                              <span
                                className="text-[10px]"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                {page.draftContent.length} bloco(s)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            selectPage(page.id);
                            setIsPagesModalOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          {isActive ? 'Editando' : 'Abrir no Editor'}
                        </button>

                        {page.hasUnpublishedChanges ? (
                          <button
                            type="button"
                            onClick={() => publishPage(page.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: 'var(--studio-primary)' }}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Publicar</span>
                          </button>
                        ) : (
                          page.status === 'published' && (
                            <button
                              type="button"
                              onClick={() => unpublishPage(page.id)}
                              className="px-2 py-1 rounded-lg border text-[11px] cursor-pointer"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                                color: 'var(--studio-text-secondary)',
                              }}
                            >
                              Despublicar
                            </button>
                          )
                        )}

                        {page.hasUnpublishedChanges && page.publishedContent && (
                          <button
                            type="button"
                            onClick={() => discardDraftChanges(page.id)}
                            className="p-1.5 rounded-lg border cursor-pointer"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-text-secondary)',
                            }}
                            title="Descartar rascunho e restaurar versão publicada"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => startEdit(page)}
                          className="px-2 py-1 rounded-lg border text-[11px] cursor-pointer"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                            color: 'var(--studio-text-secondary)',
                          }}
                        >
                          Editar Rota
                        </button>

                        {!page.isHome && page.kind === 'static' && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePageMeta(page.id, { isHome: true })
                            }
                            className="p-1.5 rounded-lg border cursor-pointer"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-text-secondary)',
                            }}
                            title="Definir como Página Inicial (/)"
                          >
                            <Home className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => duplicatePage(page.id)}
                          className="p-1.5 rounded-lg border cursor-pointer"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                            color: 'var(--studio-text-secondary)',
                          }}
                          title="Duplicar página"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {pages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deletePage(page.id)}
                            className="p-1.5 rounded-lg border cursor-pointer"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-danger)',
                            }}
                            title="Excluir página"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Global Header / Footer toggles per page */}
                    <div
                      className="flex flex-wrap items-center gap-4 pt-2 border-t text-[11px]"
                      style={{
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-secondary)',
                      }}
                    >
                      <span className="inline-flex items-center gap-1 font-medium">
                        <LayoutPanelTop className="w-3.5 h-3.5" />
                        Layouts Globais:
                      </span>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={page.layout.showGlobalHeader}
                          onChange={(e) =>
                            updatePageMeta(page.id, {
                              showGlobalHeader: e.target.checked,
                            })
                          }
                          className="accent-[#16A34A]"
                        />
                        <span>Exibir Header Global</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={page.layout.showGlobalFooter}
                          onChange={(e) =>
                            updatePageMeta(page.id, {
                              showGlobalFooter: e.target.checked,
                            })
                          }
                          className="accent-[#16A34A]"
                        />
                        <span>Exibir Footer Global</span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
