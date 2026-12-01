import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import type { MediaAsset } from './types';

function formatBytes(bytes?: number): string {
  if (!bytes) return 'URL externa';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MediaLibraryModal = () => {
  const {
    media,
    isMediaModalOpen,
    hasMediaPickerCallback,
    closeMediaModal,
    selectMediaAsset,
    uploadMediaFile,
    addMediaByUrl,
    updateMediaAsset,
    deleteMediaAsset,
  } = useBuilder();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlName, setUrlName] = useState('');
  const [urlValue, setUrlValue] = useState('');
  const [urlAlt, setUrlAlt] = useState('');

  const filteredMedia = media.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.alt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedAsset: MediaAsset | null =
    media.find((m) => m.id === selectedId) ?? filteredMedia[0] ?? null;

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      for (const file of Array.from(files)) {
        const created = await uploadMediaFile(file);
        setSelectedId(created.id);
      }
    } catch {
      setUploadError('Não foi possível processar uma das imagens enviadas.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlValue.trim()) return;
    const created = addMediaByUrl({
      name: urlName.trim() || 'Imagem Externa',
      url: urlValue.trim(),
      alt: urlAlt.trim() || urlName.trim() || 'Imagem',
    });
    setSelectedId(created.id);
    setUrlName('');
    setUrlValue('');
    setUrlAlt('');
    setShowUrlForm(false);
  };

  return (
    <AnimatePresence>
      {isMediaModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[120]"
            onClick={closeMediaModal}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-5xl h-[84vh] rounded-2xl border shadow-2xl z-[121] flex flex-col overflow-hidden"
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
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Biblioteca de Mídia</h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {hasMediaPickerCallback
                      ? 'Selecione uma imagem ou faça upload para aplicar ao campo'
                      : `${media.length} arquivo(s) · Otimização automática para WebP/JPEG`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUrlForm((prev) => !prev)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-primary)',
                  }}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Adicionar URL</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFilesSelected}
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  {isUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploading ? 'Otimizando...' : 'Upload'}</span>
                </button>

                <button
                  type="button"
                  onClick={closeMediaModal}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Optional Add by URL Form */}
            {showUrlForm && (
              <form
                onSubmit={handleAddUrl}
                className="px-5 py-3 border-b flex flex-wrap items-end gap-2.5"
                style={{
                  borderColor: 'var(--studio-border)',
                  backgroundColor: 'var(--studio-surface-subtle)',
                }}
              >
                <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    URL da Imagem *
                  </label>
                  <input
                    type="url"
                    required
                    value={urlValue}
                    onChange={(e) => setUrlValue(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1 w-44">
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Nome
                  </label>
                  <input
                    type="text"
                    value={urlName}
                    onChange={(e) => setUrlName(e.target.value)}
                    placeholder="Banner Hero"
                    className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1 w-52">
                  <label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Alt Text (Acessibilidade/SEO)
                  </label>
                  <input
                    type="text"
                    value={urlAlt}
                    onChange={(e) => setUrlAlt(e.target.value)}
                    placeholder="Descrição da imagem"
                    className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-accent)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Salvar</span>
                </button>
              </form>
            )}

            {uploadError && (
              <div
                className="px-5 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--studio-danger-soft)',
                  color: 'var(--studio-danger)',
                }}
              >
                {uploadError}
              </div>
            )}

            {/* Main Split Body */}
            <div className="flex-1 flex overflow-hidden">
              {/* Grid Column */}
              <div className="flex-1 flex flex-col overflow-hidden">
                <div
                  className="p-3.5 border-b"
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
                      placeholder="Buscar por nome ou texto alternativo (alt)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 studio-scrollbar">
                  {filteredMedia.length === 0 ? (
                    <div
                      className="h-full flex flex-col items-center justify-center text-center py-12"
                      style={{ color: 'var(--studio-text-muted)' }}
                    >
                      <ImageIcon className="w-10 h-10 mb-2 opacity-30" />
                      <p className="text-xs font-medium">
                        Nenhuma mídia encontrada.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {filteredMedia.map((asset) => {
                        const isSelected = selectedAsset?.id === asset.id;
                        return (
                          <div
                            key={asset.id}
                            onClick={() => setSelectedId(asset.id)}
                            onDoubleClick={() => {
                              if (hasMediaPickerCallback) selectMediaAsset(asset);
                            }}
                            className="group rounded-xl border overflow-hidden cursor-pointer transition-all flex flex-col"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: isSelected
                                ? 'var(--studio-accent)'
                                : 'var(--studio-border)',
                              boxShadow: isSelected
                                ? '0 0 0 2px var(--studio-accent-soft)'
                                : 'none',
                            }}
                          >
                            <div
                              className="aspect-square w-full overflow-hidden relative"
                              style={{
                                backgroundColor: 'var(--studio-surface-subtle)',
                              }}
                            >
                              <img
                                src={asset.url}
                                alt={asset.alt}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              {isSelected && (
                                <div
                                  className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white shadow"
                                  style={{ backgroundColor: 'var(--studio-accent)' }}
                                >
                                  <Check className="w-3 h-3" />
                                </div>
                              )}
                            </div>
                            <div className="p-2">
                              <p className="text-[11px] font-medium truncate">
                                {asset.name}
                              </p>
                              <p
                                className="text-[10px] truncate"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                {asset.width && asset.height
                                  ? `${asset.width}×${asset.height}`
                                  : formatBytes(asset.sizeBytes)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata Inspector Sidebar */}
              <div
                className="w-72 border-l p-4 flex flex-col gap-4 overflow-y-auto studio-scrollbar shrink-0 hidden sm:flex"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                {selectedAsset ? (
                  <>
                    <div
                      className="rounded-xl overflow-hidden border aspect-video"
                      style={{
                        borderColor: 'var(--studio-border)',
                        backgroundColor: 'var(--studio-surface)',
                      }}
                    >
                      <img
                        src={selectedAsset.url}
                        alt={selectedAsset.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Nome do Arquivo
                      </label>
                      <input
                        type="text"
                        value={selectedAsset.name}
                        onChange={(e) =>
                          updateMediaAsset(selectedAsset.id, {
                            name: e.target.value,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Alt Text (SEO)
                      </label>
                      <textarea
                        rows={2}
                        value={selectedAsset.alt}
                        onChange={(e) =>
                          updateMediaAsset(selectedAsset.id, {
                            alt: e.target.value,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none resize-none"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>

                    <div
                      className="p-2.5 rounded-lg border text-[11px] flex flex-col gap-1"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-secondary)',
                      }}
                    >
                      <span>Tipo: {selectedAsset.mimeType}</span>
                      <span>Tamanho: {formatBytes(selectedAsset.sizeBytes)}</span>
                      {selectedAsset.width && selectedAsset.height && (
                        <span>
                          Dimensões: {selectedAsset.width} × {selectedAsset.height}px
                        </span>
                      )}
                    </div>

                    <div className="mt-auto flex flex-col gap-2 pt-2">
                      {hasMediaPickerCallback && (
                        <button
                          type="button"
                          onClick={() => selectMediaAsset(selectedAsset)}
                          className="w-full py-2 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{ backgroundColor: 'var(--studio-primary)' }}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Usar esta Imagem</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteMediaAsset(selectedAsset.id)}
                        className="w-full py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                          color: 'var(--studio-danger)',
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir Mídia</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <p
                    className="text-xs text-center my-auto"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Selecione uma mídia para ver os detalhes.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
