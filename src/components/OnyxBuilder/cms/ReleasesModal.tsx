import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  History,
  Layers,
  Rocket,
  RotateCcw,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const ReleasesModal = () => {
  const {
    activePage,
    activePageReleases,
    isReleasesModalOpen,
    setIsReleasesModalOpen,
    publishActivePage,
    rollbackToRelease,
  } = useBuilder();

  const [releaseNote, setReleaseNote] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePublishNew = (e: React.FormEvent) => {
    e.preventDefault();
    const rel = publishActivePage(releaseNote);
    if (rel) {
      setReleaseNote('');
      setFeedback('Nova release publicada e registrada no histórico!');
      window.setTimeout(() => setFeedback(null), 2400);
    }
  };

  const handleRollback = (releaseId: string, versionNumber: number) => {
    rollbackToRelease(releaseId);
    setFeedback(
      `Rascunho restaurado para v${versionNumber}. Revise no canvas e clique em Publicar quando estiver pronto.`
    );
    window.setTimeout(() => setFeedback(null), 3200);
  };

  return (
    <AnimatePresence>
      {isReleasesModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsReleasesModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-2xl max-h-[82vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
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
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Releases & Rollback · {activePage.title}
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {activePageReleases.length} versão(ões) publicada(s) para{' '}
                    {activePage.slug}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsReleasesModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Publish New Release Form */}
            <form
              onSubmit={handlePublishNew}
              className="p-4 border-b flex flex-wrap items-center gap-2"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
              }}
            >
              <input
                type="text"
                value={releaseNote}
                onChange={(e) => setReleaseNote(e.target.value)}
                placeholder="Nota da release (ex: Novo banner Black Friday)..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--studio-primary)' }}
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Publicar Nova Release</span>
              </button>
            </form>

            {feedback && (
              <div
                className="px-5 py-2 text-xs font-medium flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--studio-accent-soft)',
                  color: 'var(--studio-accent-text)',
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {/* Releases Timeline */}
            <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-2.5">
              {activePageReleases.length === 0 ? (
                <div
                  className="py-14 text-center text-xs"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Nenhuma release publicada ainda para esta página. Clique em
                  &ldquo;Publicar Nova Release&rdquo; acima para criar a v1.
                </div>
              ) : (
                activePageReleases.map((rel, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <div
                      key={rel.id}
                      className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: isLatest
                          ? 'var(--studio-accent)'
                          : 'var(--studio-border)',
                      }}
                    >
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                            style={{
                              backgroundColor: 'var(--studio-accent-soft)',
                              color: 'var(--studio-accent-text)',
                            }}
                          >
                            v{rel.versionNumber}
                          </span>
                          <span className="text-xs font-semibold truncate">
                            {rel.note}
                          </span>
                          {isLatest && (
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: 'var(--studio-primary)' }}
                            >
                              Última
                            </span>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-3 text-[11px]"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateTime(rel.publishedAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            {rel.snapshot.length} seção(ões)
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRollback(rel.id, rel.versionNumber)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: 'var(--studio-surface-subtle)',
                          borderColor: 'var(--studio-border)',
                          color: 'var(--studio-text-primary)',
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
                        <span>Rollback</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
