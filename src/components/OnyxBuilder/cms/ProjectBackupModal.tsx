import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileJson,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import {
  parseAndValidateProjectBackup,
  type BackupParseResult,
} from './projectBackup';

export const ProjectBackupModal = () => {
  const {
    isBackupModalOpen,
    setIsBackupModalOpen,
    pages,
    collections,
    collectionItems,
    media,
    symbols,
    releases,
    enabledPluginIds,
    exportProjectBackup,
    importProjectBackup,
  } = useBuilder();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [parseResult, setParseResult] = useState<BackupParseResult | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [restoreDone, setRestoreDone] = useState(false);

  const resetImportState = () => {
    setSelectedFileName('');
    setParseResult(null);
    setRestoreDone(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    setIsBackupModalOpen(false);
    resetImportState();
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setRestoreDone(false);
    setSelectedFileName(file.name);
    try {
      const content = await file.text();
      const validated = parseAndValidateProjectBackup(content);
      setParseResult(validated);
    } catch {
      setParseResult({
        ok: false,
        error: 'Não foi possível ler o arquivo selecionado.',
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!parseResult || !parseResult.ok || isApplying) return;
    setIsApplying(true);
    try {
      await importProjectBackup(parseResult.project);
      setRestoreDone(true);
      setParseResult(null);
      setSelectedFileName('');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {isBackupModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-2xl max-h-[86vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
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
                  <Archive className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Backup &amp; Restauração do Projeto (.onyx.json)
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Exporte ou restaure todo o estado local do CMS entre navegadores e máquinas.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto studio-scrollbar flex flex-col gap-5">
              {/* Export Card */}
              <div
                className="p-4 rounded-xl border flex flex-col gap-3"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <FileJson
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--studio-accent)' }}
                      />
                      <span>Exportar Backup Completo</span>
                    </h3>
                    <p
                      className="text-xs mt-1"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Inclui páginas, coleções, itens, mídia, símbolos, tema global, header/footer, releases e plugins.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={exportProjectBackup}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0 shadow-xs transition-colors"
                    style={{ backgroundColor: 'var(--studio-primary)' }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar .onyx.json</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                  {[
                    { label: 'Páginas', value: pages.length },
                    { label: 'Coleções', value: collections.length },
                    { label: 'Itens', value: collectionItems.length },
                    { label: 'Mídia', value: media.length },
                    { label: 'Símbolos', value: symbols.length },
                    { label: 'Releases', value: releases.length },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="px-2.5 py-2 rounded-lg border text-center"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <div className="text-sm font-bold">{stat.value}</div>
                      <div
                        className="text-[10px]"
                        style={{ color: 'var(--studio-text-muted)' }}
                      >
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Plugins ativos incluídos: <strong>{enabledPluginIds.length}</strong>
                </div>
              </div>

              {/* Import / Restore Card */}
              <div
                className="p-4 rounded-xl border flex flex-col gap-3"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Upload
                      className="w-3.5 h-3.5"
                      style={{ color: 'var(--studio-accent)' }}
                    />
                    <span>Importar &amp; Restaurar Backup</span>
                  </h3>
                  <p
                    className="text-xs mt-1"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Selecione um arquivo <code className="font-mono">.onyx.json</code> para validar antes de substituir os dados atuais no IndexedDB.
                  </p>
                </div>

                <label
                  className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed cursor-pointer transition-colors hover:border-[#16A34A]"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border-strong)',
                  }}
                >
                  <Upload
                    className="w-5 h-5"
                    style={{ color: 'var(--studio-accent)' }}
                  />
                  <span className="text-xs font-medium">
                    {selectedFileName
                      ? `Arquivo selecionado: ${selectedFileName}`
                      : 'Clique para selecionar arquivo .onyx.json'}
                  </span>
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    O projeto atual só será substituído após sua confirmação abaixo.
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.onyx.json,application/json"
                    className="hidden"
                    onChange={(e) => void handleFileChange(e.target.files?.[0])}
                  />
                </label>

                {restoreDone && (
                  <div
                    className="p-3 rounded-xl border flex items-center gap-2 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Backup restaurado com sucesso! O estúdio e o Preview em nova aba foram sincronizados.
                    </span>
                  </div>
                )}

                {parseResult && !parseResult.ok && (
                  <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-500 flex items-start gap-2 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{parseResult.error}</span>
                  </div>
                )}

                {parseResult && parseResult.ok && (
                  <div
                    className="p-3.5 rounded-xl border flex flex-col gap-3"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-accent)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-semibold flex items-center gap-1.5"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Arquivo validado e pronto para restauração
                      </span>
                      {parseResult.summary.exportedAt && (
                        <span
                          className="text-[11px]"
                          style={{ color: 'var(--studio-text-muted)' }}
                        >
                          {new Date(
                            parseResult.summary.exportedAt
                          ).toLocaleString('pt-BR')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.pagesCount}</strong>
                        <div className="text-[10px] opacity-70">Páginas</div>
                      </div>
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.collectionsCount}</strong>
                        <div className="text-[10px] opacity-70">Coleções</div>
                      </div>
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.collectionItemsCount}</strong>
                        <div className="text-[10px] opacity-70">Itens</div>
                      </div>
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.mediaCount}</strong>
                        <div className="text-[10px] opacity-70">Mídia</div>
                      </div>
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.symbolsCount}</strong>
                        <div className="text-[10px] opacity-70">Símbolos</div>
                      </div>
                      <div className="p-1.5 rounded bg-black/5">
                        <strong>{parseResult.summary.releasesCount}</strong>
                        <div className="text-[10px] opacity-70">Releases</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-amber-600 font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Isso substituirá o projeto atual salvo no navegador.
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={resetImportState}
                          className="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                          style={{
                            borderColor: 'var(--studio-border)',
                            color: 'var(--studio-text-secondary)',
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={isApplying}
                          onClick={() => void handleConfirmRestore()}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                          style={{ backgroundColor: 'var(--studio-primary)' }}
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              isApplying ? 'animate-spin' : ''
                            }`}
                          />
                          <span>
                            {isApplying ? 'Restaurando...' : 'Confirmar Restauração'}
                          </span>
                        </button>
                      </div>
                    </div>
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
