import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import {
  runPageAudit,
  type AuditFixTarget,
  type AuditSeverity,
} from './pageAuditEngine';

interface PrePublishAuditModalProps {
  onPublish: () => void;
}

type AuditFilter = 'all' | 'error' | 'warning' | 'ok';

const CATEGORY_LABELS: Record<string, string> = {
  seo: 'SEO',
  a11y: 'Acessibilidade',
  links: 'Links & CTAs',
  contrast: 'Contraste',
};

export const PrePublishAuditModal = ({ onPublish }: PrePublishAuditModalProps) => {
  const {
    isAuditModalOpen,
    setIsAuditModalOpen,
    activePage,
    siteTheme,
    globalHeader,
    media,
    setIsLeftPanelOpen,
    setLeftPanelTab,
    setActiveBlockId,
    setInspectorTab,
    requestFocusField,
    setActiveGlobalSlot,
    openMediaManager,
  } = useBuilder();

  const [filter, setFilter] = useState<AuditFilter>('all');

  const report = useMemo(
    () =>
      runPageAudit({
        page: activePage,
        siteTheme,
        globalHeader,
        media,
      }),
    [activePage, siteTheme, globalHeader, media]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'all') return report.items;
    return report.items.filter((item) => item.severity === filter);
  }, [report.items, filter]);

  const handleFix = (target: AuditFixTarget) => {
    setIsAuditModalOpen(false);
    if (target.kind === 'seo') {
      setIsLeftPanelOpen(true);
      setLeftPanelTab('seo');
      return;
    }
    if (target.kind === 'header') {
      setActiveGlobalSlot('header');
      return;
    }
    if (target.kind === 'media') {
      openMediaManager();
      return;
    }
    if (target.kind === 'block') {
      if (target.fieldKey && target.tab !== 'style') {
        requestFocusField(target.blockId, target.fieldKey);
      } else {
        setActiveBlockId(target.blockId);
        setInspectorTab(target.tab ?? 'content');
      }
    }
  };

  const severityBadge = (severity: AuditSeverity) => {
    if (severity === 'error') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/15 text-red-600">
          <AlertCircle className="w-3 h-3" />
          Erro
        </span>
      );
    }
    if (severity === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600">
          <AlertTriangle className="w-3 h-3" />
          Aviso
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
        style={{
          backgroundColor: 'var(--studio-accent-soft)',
          color: 'var(--studio-accent-text)',
        }}
      >
        <CheckCircle2 className="w-3 h-3" />
        OK
      </span>
    );
  };

  return (
    <AnimatePresence>
      {isAuditModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsAuditModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-3xl h-[82vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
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
              <div className="flex items-center gap-3">
                <div
                  className="p-2 rounded-lg"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Auditoria Pré-Publicação · {activePage.title}
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Checklist automático de SEO, hierarquia H1, imagens, links e contraste WCAG AA.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="px-3 py-1 rounded-xl border text-xs font-bold"
                  style={{
                    backgroundColor:
                      report.score >= 85
                        ? 'var(--studio-accent-soft)'
                        : report.score >= 60
                        ? 'rgba(245, 158, 11, 0.14)'
                        : 'rgba(239, 68, 68, 0.14)',
                    borderColor:
                      report.score >= 85
                        ? 'var(--studio-accent)'
                        : report.score >= 60
                        ? '#F59E0B'
                        : '#EF4444',
                    color:
                      report.score >= 85
                        ? 'var(--studio-accent-text)'
                        : report.score >= 60
                        ? '#D97706'
                        : '#DC2626',
                  }}
                >
                  Score: {report.score}/100
                </div>

                <button
                  type="button"
                  onClick={() => setIsAuditModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Strip */}
            <div
              className="px-5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
              }}
            >
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Todos (${report.items.length})` },
                    { id: 'error', label: `Erros (${report.errorsCount})` },
                    { id: 'warning', label: `Avisos (${report.warningsCount})` },
                    { id: 'ok', label: `Aprovados (${report.passedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                    style={
                      filter === tab.id
                        ? {
                            backgroundColor: 'var(--studio-surface)',
                            color: 'var(--studio-accent-text)',
                            boxShadow: 'var(--studio-shadow-sm)',
                          }
                        : { color: 'var(--studio-text-secondary)' }
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span
                className="text-[11px] font-mono"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Rota: {activePage.slug}
              </span>
            </div>

            {/* Checklist Items */}
            <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-2.5">
              {visibleItems.length === 0 ? (
                <div
                  className="py-16 text-center text-xs"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Nenhum item encontrado nesta categoria de filtro.
                </div>
              ) : (
                visibleItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor:
                        item.severity === 'error'
                          ? 'rgba(239, 68, 68, 0.35)'
                          : item.severity === 'warning'
                          ? 'rgba(245, 158, 11, 0.35)'
                          : 'var(--studio-border)',
                    }}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {severityBadge(item.severity)}
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/5"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                        <h3 className="text-xs font-semibold truncate">
                          {item.title}
                        </h3>
                      </div>
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        {item.description}
                      </p>
                    </div>

                    {item.fixTarget && item.severity !== 'ok' && (
                      <button
                        type="button"
                        onClick={() => handleFix(item.fixTarget!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-accent)',
                          color: 'var(--studio-accent-text)',
                        }}
                      >
                        <Wrench className="w-3 h-3" />
                        <span>{item.fixLabel ?? 'Corrigir'}</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div
              className="px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <span
                className="text-xs"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                {report.errorsCount === 0 && report.warningsCount === 0
                  ? 'Tudo pronto! Nenhum problema detectado antes da publicação.'
                  : `${report.errorsCount} erro(s) e ${report.warningsCount} aviso(s) encontrado(s).`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAuditModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                  style={{
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-secondary)',
                  }}
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAuditModalOpen(false);
                    onPublish();
                  }}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>
                    {report.errorsCount > 0 || report.warningsCount > 0
                      ? 'Publicar mesmo assim'
                      : 'Publicar Página'}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
