import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Database,
  FileCode2,
  FolderOpen,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { generateBuilderId } from '../store/types';
import {
  slugify,
  type CmsCollection,
  type CmsCollectionItem,
  type CollectionFieldDefinition,
  type CollectionFieldType,
  type PublishStatus,
} from './types';

const FIELD_TYPE_OPTIONS: readonly { label: string; value: CollectionFieldType }[] = [
  { label: 'Texto Curto', value: 'text' },
  { label: 'Texto Longo', value: 'textarea' },
  { label: 'Texto Rico (Markdown)', value: 'richtext' },
  { label: 'Número / Preço', value: 'number' },
  { label: 'Imagem', value: 'image' },
  { label: 'Booleano (Sim/Não)', value: 'boolean' },
  { label: 'Seleção (Opções)', value: 'select' },
  { label: 'Data', value: 'date' },
];

function toCamelKey(raw: string): string {
  const parts = slugify(raw).split('-').filter(Boolean);
  if (parts.length === 0) return 'campo';
  return parts
    .map((part, idx) =>
      idx === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join('');
}

export const CollectionsModal = () => {
  const {
    collections,
    collectionItems,
    isCollectionsModalOpen,
    setIsCollectionsModalOpen,
    saveCollection,
    deleteCollection,
    saveCollectionItem,
    deleteCollectionItem,
    createTemplatePageForCollection,
    insertCollectionListOnActivePage,
    openMediaPicker,
  } = useBuilder();

  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    collections[0]?.id ?? ''
  );
  const [subTab, setSubTab] = useState<'items' | 'schema'>('items');
  const [searchTerm, setSearchTerm] = useState('');

  // Create new collection state
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColSlug, setNewColSlug] = useState('');
  const [newColDesc, setNewColDesc] = useState('');

  // Item editor state
  const [editingItem, setEditingItem] = useState<CmsCollectionItem | null>(null);
  const [itemSlugTouched, setItemSlugTouched] = useState(false);

  // New custom field builder state
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CollectionFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  const activeCollection: CmsCollection | null =
    collections.find((c) => c.id === selectedCollectionId) ??
    collections[0] ??
    null;

  const itemsForActive = activeCollection
    ? collectionItems.filter((i) => i.collectionId === activeCollection.id)
    : [];

  const filteredItems = itemsForActive.filter(
    (item) =>
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const now = new Date().toISOString();
    const id = generateBuilderId('col');
    const created: CmsCollection = {
      id,
      name: newColName.trim(),
      slug: slugify(newColSlug || newColName) || 'colecao',
      description: newColDesc.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      fields: [
        { id: generateBuilderId('fld'), key: 'image', label: 'Imagem', type: 'image' },
        { id: generateBuilderId('fld'), key: 'summary', label: 'Resumo', type: 'textarea' },
        { id: generateBuilderId('fld'), key: 'content', label: 'Conteúdo', type: 'richtext' },
      ],
    };
    saveCollection(created);
    setSelectedCollectionId(id);
    setSubTab('items');
    setEditingItem(null);
    setNewColName('');
    setNewColSlug('');
    setNewColDesc('');
    setShowNewColForm(false);
  };

  const handleStartNewItem = () => {
    if (!activeCollection) return;
    const now = new Date().toISOString();
    const initialData: Record<string, unknown> = {};
    for (const field of activeCollection.fields) {
      if (field.type === 'boolean') initialData[field.key] = false;
      else if (field.type === 'number') initialData[field.key] = 0;
      else if (field.type === 'select') initialData[field.key] = field.options?.[0] ?? '';
      else initialData[field.key] = '';
    }
    setItemSlugTouched(false);
    setEditingItem({
      id: generateBuilderId('item'),
      collectionId: activeCollection.id,
      title: '',
      slug: '',
      status: 'published',
      data: initialData,
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.title.trim()) return;
    const now = new Date().toISOString();
    const finalItem: CmsCollectionItem = {
      ...editingItem,
      title: editingItem.title.trim(),
      slug: slugify(editingItem.slug || editingItem.title) || generateBuilderId('item'),
      updatedAt: now,
    };
    saveCollectionItem(finalItem);
    setEditingItem(null);
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection || !newFieldLabel.trim()) return;
    let key = toCamelKey(newFieldLabel);
    if (activeCollection.fields.some((f) => f.key === key)) {
      key = `${key}_${Math.random().toString(36).slice(2, 5)}`;
    }
    const newField: CollectionFieldDefinition = {
      id: generateBuilderId('fld'),
      key,
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
      ...(newFieldType === 'select'
        ? {
            options: newFieldOptions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          }
        : {}),
    };
    saveCollection({
      ...activeCollection,
      fields: [...activeCollection.fields, newField],
      updatedAt: new Date().toISOString(),
    });
    setNewFieldLabel('');
    setNewFieldOptions('');
    setNewFieldRequired(false);
  };

  const handleMoveField = (index: number, delta: -1 | 1) => {
    if (!activeCollection) return;
    const target = index + delta;
    if (target < 0 || target >= activeCollection.fields.length) return;
    const next = [...activeCollection.fields];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    saveCollection({
      ...activeCollection,
      fields: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRemoveField = (fieldId: string) => {
    if (!activeCollection) return;
    saveCollection({
      ...activeCollection,
      fields: activeCollection.fields.filter((f) => f.id !== fieldId),
      updatedAt: new Date().toISOString(),
    });
  };

  const appendMarkdownSnippet = (fieldKey: string, snippet: string) => {
    if (!editingItem) return;
    const current = String(editingItem.data[fieldKey] ?? '');
    const separator = current && !current.endsWith('\n') ? '\n' : '';
    setEditingItem({
      ...editingItem,
      data: {
        ...editingItem.data,
        [fieldKey]: `${current}${separator}${snippet}`,
      },
    });
  };

  const getItemThumbnail = (item: CmsCollectionItem): string | null => {
    if (!activeCollection) return null;
    const imageField = activeCollection.fields.find((f) => f.type === 'image');
    if (imageField && typeof item.data[imageField.key] === 'string' && item.data[imageField.key]) {
      return String(item.data[imageField.key]);
    }
    return null;
  };

  return (
    <AnimatePresence>
      {isCollectionsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsCollectionsModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-5xl h-[85vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b"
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
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Coleções Dinâmicas (Custom Post Types)
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Defina modelos de conteúdo, cadastre itens e conecte às páginas
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCollectionsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 flex overflow-hidden">
              {/* Collections Sidebar */}
              <div
                className="w-60 border-r flex flex-col shrink-0"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <div
                  className="p-3 border-b flex items-center justify-between"
                  style={{ borderColor: 'var(--studio-border)' }}
                >
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Coleções ({collections.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewColForm((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--studio-primary)' }}
                  >
                    <Plus className="w-3 h-3" />
                    <span>Nova</span>
                  </button>
                </div>

                {showNewColForm && (
                  <form
                    onSubmit={handleCreateCollection}
                    className="p-3 border-b flex flex-col gap-2"
                    style={{
                      borderColor: 'var(--studio-border)',
                      backgroundColor: 'var(--studio-surface)',
                    }}
                  >
                    <input
                      type="text"
                      required
                      value={newColName}
                      onChange={(e) => {
                        setNewColName(e.target.value);
                        setNewColSlug(slugify(e.target.value));
                      }}
                      placeholder="Ex: Portfólio, FAQ..."
                      className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                    <input
                      type="text"
                      value={newColSlug}
                      onChange={(e) => setNewColSlug(e.target.value)}
                      placeholder="slug (ex: portfolio)"
                      className="px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                    <input
                      type="text"
                      value={newColDesc}
                      onChange={(e) => setNewColDesc(e.target.value)}
                      placeholder="Descrição opcional"
                      className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                    <button
                      type="submit"
                      className="py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--studio-accent)' }}
                    >
                      Criar Coleção
                    </button>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto p-2 studio-scrollbar flex flex-col gap-1">
                  {collections.map((col) => {
                    const active = activeCollection?.id === col.id;
                    const count = collectionItems.filter(
                      (i) => i.collectionId === col.id
                    ).length;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollectionId(col.id);
                          setEditingItem(null);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2"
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
                                color: 'var(--studio-text-primary)',
                              }
                        }
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{col.name}</p>
                          <p
                            className="text-[10px] font-mono truncate"
                            style={{ color: 'var(--studio-text-secondary)' }}
                          >
                            /{col.slug}
                          </p>
                        </div>
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            color: 'var(--studio-text-secondary)',
                          }}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Collection Workspace */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {activeCollection ? (
                  <>
                    {/* Collection Toolbar */}
                    <div
                      className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                      style={{ borderColor: 'var(--studio-border)' }}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSubTab('items');
                            setEditingItem(null);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          style={
                            subTab === 'items'
                              ? {
                                  backgroundColor: 'var(--studio-accent-soft)',
                                  color: 'var(--studio-accent-text)',
                                }
                              : { color: 'var(--studio-text-secondary)' }
                          }
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>Itens ({itemsForActive.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSubTab('schema');
                            setEditingItem(null);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          style={
                            subTab === 'schema'
                              ? {
                                  backgroundColor: 'var(--studio-accent-soft)',
                                  color: 'var(--studio-accent-text)',
                                }
                              : { color: 'var(--studio-text-secondary)' }
                          }
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Campos ({activeCollection.fields.length})</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            insertCollectionListOnActivePage(activeCollection.id);
                            setIsCollectionsModalOpen(false);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
                          <span>Inserir Grid na Página</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            createTemplatePageForCollection(activeCollection.id);
                            setIsCollectionsModalOpen(false);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <FileCode2 className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
                          <span>Página Template (/{activeCollection.slug}/[slug])</span>
                        </button>
                      </div>
                    </div>

                    {/* Subtab: ITEMS */}
                    {subTab === 'items' && !editingItem && (
                      <div className="flex-1 flex flex-col overflow-hidden">
                        <div
                          className="px-5 py-3 border-b flex items-center justify-between gap-3"
                          style={{ borderColor: 'var(--studio-border)' }}
                        >
                          <div className="relative flex-1">
                            <Search
                              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                              style={{ color: 'var(--studio-text-muted)' }}
                            />
                            <input
                              type="text"
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              placeholder={`Buscar em ${activeCollection.name}...`}
                              className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--studio-surface-subtle)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleStartNewItem}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0"
                            style={{ backgroundColor: 'var(--studio-primary)' }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Novo Item</span>
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-2">
                          {filteredItems.length === 0 ? (
                            <div
                              className="py-16 text-center text-xs"
                              style={{ color: 'var(--studio-text-muted)' }}
                            >
                              Nenhum item cadastrado nesta coleção.
                            </div>
                          ) : (
                            filteredItems.map((item) => {
                              const thumb = getItemThumbnail(item);
                              return (
                                <div
                                  key={item.id}
                                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                                  style={{
                                    backgroundColor: 'var(--studio-surface)',
                                    borderColor: 'var(--studio-border)',
                                  }}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    {thumb && (
                                      <img
                                        src={thumb}
                                        alt={item.title}
                                        className="w-12 h-12 rounded-lg object-cover shrink-0 border"
                                        style={{ borderColor: 'var(--studio-border)' }}
                                      />
                                    )}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold truncate">
                                          {item.title}
                                        </span>
                                        <span
                                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                          style={
                                            item.status === 'published'
                                              ? {
                                                  backgroundColor: '#DCFCE7',
                                                  color: '#065F46',
                                                }
                                              : {
                                                  backgroundColor:
                                                    'var(--studio-surface-subtle)',
                                                  color:
                                                    'var(--studio-text-secondary)',
                                                }
                                          }
                                        >
                                          {item.status === 'published'
                                            ? 'Publicado'
                                            : 'Rascunho'}
                                        </span>
                                      </div>
                                      <p
                                        className="text-[11px] font-mono truncate mt-0.5"
                                        style={{ color: 'var(--studio-text-muted)' }}
                                      >
                                        /{activeCollection.slug}/{item.slug}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setItemSlugTouched(true);
                                        setEditingItem(item);
                                      }}
                                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                                      style={{
                                        backgroundColor:
                                          'var(--studio-surface-subtle)',
                                        borderColor: 'var(--studio-border)',
                                      }}
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>Editar</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteCollectionItem(item.id)}
                                      className="p-1.5 rounded-lg border cursor-pointer"
                                      style={{
                                        backgroundColor: 'var(--studio-surface)',
                                        borderColor: 'var(--studio-border)',
                                        color: 'var(--studio-danger)',
                                      }}
                                      title="Excluir item"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}

                    {/* Subtab: ITEM EDITOR */}
                    {subTab === 'items' && editingItem && (
                      <form
                        onSubmit={handleSaveItem}
                        className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-4"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                            style={{ color: 'var(--studio-text-secondary)' }}
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Voltar para a lista</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <select
                              value={editingItem.status}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  status: e.target.value as PublishStatus,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            >
                              <option value="published">Publicado</option>
                              <option value="draft">Rascunho</option>
                            </select>

                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--studio-primary)' }}
                            >
                              Salvar Item
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              className="text-xs font-medium"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              Título *
                            </label>
                            <input
                              type="text"
                              required
                              value={editingItem.title}
                              onChange={(e) => {
                                const title = e.target.value;
                                setEditingItem({
                                  ...editingItem,
                                  title,
                                  slug: itemSlugTouched
                                    ? editingItem.slug
                                    : slugify(title),
                                });
                              }}
                              placeholder="Título do item..."
                              className="px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label
                              className="text-xs font-medium"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              Slug (URL)
                            </label>
                            <input
                              type="text"
                              value={editingItem.slug}
                              onChange={(e) => {
                                setItemSlugTouched(true);
                                setEditingItem({
                                  ...editingItem,
                                  slug: slugify(e.target.value),
                                });
                              }}
                              placeholder="meu-item"
                              className="px-3 py-2 rounded-lg border text-xs font-mono focus:outline-none"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                          </div>
                        </div>

                        {/* Dynamic Custom Fields */}
                        <div
                          className="pt-3 border-t flex flex-col gap-4"
                          style={{ borderColor: 'var(--studio-border)' }}
                        >
                          {activeCollection.fields.map((field) => {
                            const val = editingItem.data[field.key];
                            const setVal = (nextVal: unknown) =>
                              setEditingItem({
                                ...editingItem,
                                data: { ...editingItem.data, [field.key]: nextVal },
                              });

                            if (field.type === 'image') {
                              const imgUrl = typeof val === 'string' ? val : '';
                              return (
                                <div key={field.id} className="flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between">
                                    <label
                                      className="text-xs font-medium"
                                      style={{ color: 'var(--studio-text-secondary)' }}
                                    >
                                      {field.label}
                                      {field.required ? ' *' : ''}
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openMediaPicker((asset) => setVal(asset.url))
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer"
                                      style={{
                                        backgroundColor: 'var(--studio-accent-soft)',
                                        color: 'var(--studio-accent-text)',
                                      }}
                                    >
                                      <FolderOpen className="w-3 h-3" />
                                      <span>Biblioteca de Mídia</span>
                                    </button>
                                  </div>
                                  {imgUrl && (
                                    <img
                                      src={imgUrl}
                                      alt={field.label}
                                      className="w-44 h-28 object-cover rounded-lg border"
                                      style={{ borderColor: 'var(--studio-border)' }}
                                    />
                                  )}
                                  <input
                                    type="text"
                                    value={imgUrl}
                                    onChange={(e) => setVal(e.target.value)}
                                    placeholder="https://..."
                                    className="px-3 py-2 rounded-lg border text-xs focus:outline-none"
                                    style={{
                                      backgroundColor: 'var(--studio-surface)',
                                      borderColor: 'var(--studio-border)',
                                    }}
                                  />
                                </div>
                              );
                            }

                            if (field.type === 'richtext') {
                              return (
                                <div key={field.id} className="flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between">
                                    <label
                                      className="text-xs font-medium"
                                      style={{ color: 'var(--studio-text-secondary)' }}
                                    >
                                      {field.label}
                                    </label>
                                    <div className="flex items-center gap-1">
                                      {[
                                        { label: 'H2', snippet: '## Título da Seção' },
                                        { label: 'Negrito', snippet: '**texto em destaque**' },
                                        { label: 'Lista', snippet: '- Item da lista' },
                                      ].map((btn) => (
                                        <button
                                          key={btn.label}
                                          type="button"
                                          onClick={() =>
                                            appendMarkdownSnippet(
                                              field.key,
                                              btn.snippet
                                            )
                                          }
                                          className="px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer"
                                          style={{
                                            backgroundColor:
                                              'var(--studio-surface-subtle)',
                                            borderColor: 'var(--studio-border)',
                                          }}
                                        >
                                          {btn.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <textarea
                                    rows={6}
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) => setVal(e.target.value)}
                                    placeholder="Escreva usando parágrafos ou Markdown simples (## título, - lista, **negrito**)..."
                                    className="px-3 py-2 rounded-lg border text-xs font-mono focus:outline-none resize-y"
                                    style={{
                                      backgroundColor: 'var(--studio-surface)',
                                      borderColor: 'var(--studio-border)',
                                    }}
                                  />
                                </div>
                              );
                            }

                            if (field.type === 'textarea') {
                              return (
                                <div key={field.id} className="flex flex-col gap-1.5">
                                  <label
                                    className="text-xs font-medium"
                                    style={{ color: 'var(--studio-text-secondary)' }}
                                  >
                                    {field.label}
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) => setVal(e.target.value)}
                                    className="px-3 py-2 rounded-lg border text-xs focus:outline-none resize-y"
                                    style={{
                                      backgroundColor: 'var(--studio-surface)',
                                      borderColor: 'var(--studio-border)',
                                    }}
                                  />
                                </div>
                              );
                            }

                            if (field.type === 'boolean') {
                              const checked = Boolean(val);
                              return (
                                <label
                                  key={field.id}
                                  className="flex items-center gap-2.5 text-xs font-medium cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => setVal(e.target.checked)}
                                    className="accent-[#16A34A]"
                                  />
                                  <span>{field.label}</span>
                                </label>
                              );
                            }

                            if (field.type === 'select') {
                              return (
                                <div key={field.id} className="flex flex-col gap-1.5">
                                  <label
                                    className="text-xs font-medium"
                                    style={{ color: 'var(--studio-text-secondary)' }}
                                  >
                                    {field.label}
                                  </label>
                                  <select
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) => setVal(e.target.value)}
                                    className="px-3 py-2 rounded-lg border text-xs focus:outline-none"
                                    style={{
                                      backgroundColor: 'var(--studio-surface)',
                                      borderColor: 'var(--studio-border)',
                                    }}
                                  >
                                    <option value="">Selecione...</option>
                                    {(field.options ?? []).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              );
                            }

                            return (
                              <div key={field.id} className="flex flex-col gap-1.5">
                                <label
                                  className="text-xs font-medium"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  {field.label}
                                  {field.required ? ' *' : ''}
                                </label>
                                <input
                                  type={
                                    field.type === 'number'
                                      ? 'number'
                                      : field.type === 'date'
                                      ? 'date'
                                      : 'text'
                                  }
                                  required={field.required}
                                  value={
                                    val !== undefined && val !== null ? String(val) : ''
                                  }
                                  onChange={(e) =>
                                    setVal(
                                      field.type === 'number'
                                        ? Number(e.target.value)
                                        : e.target.value
                                    )
                                  }
                                  className="px-3 py-2 rounded-lg border text-xs focus:outline-none"
                                  style={{
                                    backgroundColor: 'var(--studio-surface)',
                                    borderColor: 'var(--studio-border)',
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </form>
                    )}

                    {/* Subtab: SCHEMA BUILDER */}
                    {subTab === 'schema' && (
                      <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-sm font-semibold">
                              Estrutura de {activeCollection.name}
                            </h3>
                            <p
                              className="text-xs"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              Adicione ou reorganize os campos customizados desta coleção.
                            </p>
                          </div>

                          {collections.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                deleteCollection(activeCollection.id);
                                setSelectedCollectionId('');
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                                color: 'var(--studio-danger)',
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir Coleção</span>
                            </button>
                          )}
                        </div>

                        {/* Existing Fields */}
                        <div className="flex flex-col gap-2">
                          {activeCollection.fields.map((field, index) => (
                            <div
                              key={field.id}
                              className="px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md"
                                  style={{
                                    backgroundColor: 'var(--studio-accent-soft)',
                                    color: 'var(--studio-accent-text)',
                                  }}
                                >
                                  {field.type}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">
                                    {field.label}
                                  </p>
                                  <p
                                    className="text-[10px] font-mono"
                                    style={{ color: 'var(--studio-text-muted)' }}
                                  >
                                    {`{{${field.key}}}`}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  onClick={() => handleMoveField(index, -1)}
                                  className="p-1 rounded disabled:opacity-25 cursor-pointer"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={index === activeCollection.fields.length - 1}
                                  onClick={() => handleMoveField(index, 1)}
                                  className="p-1 rounded disabled:opacity-25 cursor-pointer"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveField(field.id)}
                                  className="p-1 rounded cursor-pointer"
                                  style={{ color: 'var(--studio-danger)' }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Add New Field Form */}
                        <form
                          onSubmit={handleAddCustomField}
                          className="p-4 rounded-xl border flex flex-col gap-3"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <span className="text-xs font-semibold">
                            Adicionar Novo Campo
                          </span>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              required
                              value={newFieldLabel}
                              onChange={(e) => setNewFieldLabel(e.target.value)}
                              placeholder="Nome do campo (ex: Autor, Preço)"
                              className="px-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                            <select
                              value={newFieldType}
                              onChange={(e) =>
                                setNewFieldType(e.target.value as CollectionFieldType)
                              }
                              className="px-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            >
                              {FIELD_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {newFieldType === 'select' && (
                            <input
                              type="text"
                              value={newFieldOptions}
                              onChange={(e) => setNewFieldOptions(e.target.value)}
                              placeholder="Opções separadas por vírgula (ex: Tech, Design, Vendas)"
                              className="px-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                          )}

                          <div className="flex items-center justify-between">
                            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={newFieldRequired}
                                onChange={(e) => setNewFieldRequired(e.target.checked)}
                                className="accent-[#16A34A]"
                              />
                              <span>Campo obrigatório</span>
                            </label>

                            <button
                              type="submit"
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--studio-primary)' }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Adicionar Campo</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    className="flex-1 flex items-center justify-center text-xs"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Crie uma coleção na barra lateral para começar.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
