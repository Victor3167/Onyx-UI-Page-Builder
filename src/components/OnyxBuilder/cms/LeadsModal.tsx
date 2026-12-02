import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Inbox,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { leadsToCsv } from '../forms/formTypes';

export const LeadsModal = () => {
  const {
    leads,
    isLeadsModalOpen,
    setIsLeadsModalOpen,
    deleteLead,
    refreshLeadsFromRepository,
  } = useBuilder();

  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Always load latest leads from IndexedDB when opening the modal (picks up Standalone Preview submissions)
  useEffect(() => {
    if (!isLeadsModalOpen) return;
    setRefreshing(true);
    void refreshLeadsFromRepository().finally(() => setRefreshing(false));
  }, [isLeadsModalOpen, refreshLeadsFromRepository]);

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) => {
      const valuesBlob = Object.entries(lead.fields)
        .map(([k, v]) => `${k} ${v}`)
        .join(' ');
      return `${lead.formName} ${lead.sourcePageTitle} ${lead.sourcePageSlug} ${valuesBlob}`
        .toLowerCase()
        .includes(q);
    });
  }, [leads, searchTerm]);

  const handleDownloadCsv = () => {
    if (typeof window === 'undefined' || filteredLeads.length === 0) return;
    const csv = leadsToCsv(filteredLeads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `leads-onyx-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isLeadsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsLeadsModalOpen(false)}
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
                  <Inbox className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Leads Captados ({leads.length})
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Submissões de formulários e newsletters salvas no CMS em tempo real.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRefreshing(true);
                    void refreshLeadsFromRepository().finally(() =>
                      setRefreshing(false)
                    );
                  }}
                  className="p-2 rounded-lg border cursor-pointer hover:bg-black/5"
                  style={{
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-secondary)',
                  }}
                  title="Sincronizar leads do IndexedDB"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  disabled={filteredLeads.length === 0}
                  onClick={handleDownloadCsv}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLeadsModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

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
                  placeholder="Buscar por nome, e-mail, WhatsApp, formulário ou página..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
              </div>
            </div>

            {/* Leads List */}
            <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-3">
              {filteredLeads.length === 0 ? (
                <div
                  className="py-16 text-center flex flex-col items-center gap-2 text-xs"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  <Inbox className="w-8 h-8 opacity-30" />
                  <p>
                    {leads.length === 0
                      ? 'Nenhum lead registrado ainda. Envie um FormBuilder ou Newsletter no modo Preview.'
                      : 'Nenhum lead corresponde ao filtro aplicado.'}
                  </p>
                </div>
              ) : (
                filteredLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-4 rounded-xl border flex flex-col gap-2.5"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: 'var(--studio-accent-soft)',
                            color: 'var(--studio-accent-text)',
                          }}
                        >
                          {lead.formName}
                        </span>
                        <span className="text-xs font-medium">
                          {lead.sourcePageTitle}
                        </span>
                        <span
                          className="text-[11px] font-mono"
                          style={{ color: 'var(--studio-text-muted)' }}
                        >
                          ({lead.sourcePageSlug})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className="text-[11px]"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          {new Date(lead.createdAt).toLocaleString('pt-BR')}
                        </span>
                        <button
                          type="button"
                          onClick={() => void deleteLead(lead.id)}
                          className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                          title="Excluir lead"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {Object.entries(lead.fields).map(([key, val]) => (
                        <div
                          key={key}
                          className="px-2.5 py-1.5 rounded-lg border text-xs"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <div
                            className="text-[10px] font-semibold uppercase tracking-wider truncate"
                            style={{ color: 'var(--studio-text-muted)' }}
                          >
                            {key}
                          </div>
                          <div className="font-medium break-words mt-0.5">
                            {val || '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
