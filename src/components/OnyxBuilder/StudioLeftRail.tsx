import React, { useMemo } from 'react';
import {
  Archive,
  Bookmark,
  Database,
  Globe,
  History,
  Image as ImageIcon,
  Inbox,
  Layers,
  Palette,
  PlusSquare,
  Puzzle,
  SearchCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useOptionalBuilder } from './store/BuilderContext';
import type { LeftPanelTab } from './store/types';
import { runPageAudit } from './audit/pageAuditEngine';

interface EditRailItem {
  id: LeftPanelTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const EDIT_RAIL_ITEMS: readonly EditRailItem[] = [
  { id: 'layers', label: 'Camadas', icon: Layers },
  { id: 'blocks', label: 'Inserir Elementos & Blocos', icon: PlusSquare },
  { id: 'symbols', label: 'Símbolos Reutilizáveis', icon: Bookmark },
  { id: 'theme', label: 'Tema & Fontes do Site', icon: Palette },
  { id: 'seo', label: 'SEO & Metadados', icon: SearchCode },
];

export const StudioLeftRail = () => {
  const ctx = useOptionalBuilder();

  const auditReport = useMemo(() => {
    if (!ctx) return null;
    return runPageAudit({
      page: ctx.activePage,
      siteTheme: ctx.siteTheme,
      globalHeader: ctx.globalHeader,
      media: ctx.media,
    });
  }, [ctx]);

  if (!ctx) return null;

  const auditIssues =
    (auditReport?.errorsCount ?? 0) + (auditReport?.warningsCount ?? 0);

  const handleEditTabClick = (tabId: LeftPanelTab) => {
    if (ctx.leftPanelTab === tabId) {
      ctx.setIsLeftPanelOpen(!ctx.isLeftPanelOpen);
    } else {
      ctx.setLeftPanelTab(tabId);
      ctx.setIsLeftPanelOpen(true);
    }
  };

  return (
    <nav
      aria-label="Navegação do Estúdio"
      className="w-12 shrink-0 border-r flex flex-col items-center z-20 select-none h-full"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="w-full flex-1 overflow-y-auto overflow-x-hidden py-2 flex flex-col items-center gap-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Grupo 1: Edição (alterna o painel esquerdo) */}
        {EDIT_RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = ctx.isLeftPanelOpen && ctx.leftPanelTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleEditTabClick(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-pressed={isActive}
              className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--studio-accent-soft)',
                      color: 'var(--studio-accent-text)',
                    }
                  : { color: 'var(--studio-text-secondary)' }
              }
            >
              {isActive && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
                  style={{ backgroundColor: 'var(--studio-accent)' }}
                />
              )}
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <div
          className="w-6 h-px my-1.5 shrink-0"
          style={{ backgroundColor: 'var(--studio-border)' }}
        />

        {/* Grupo 2: Plataforma CMS (abre modais / drawers) */}
        <button
          type="button"
          onClick={() => ctx.setIsCollectionsModalOpen(true)}
          title="Coleções Dinâmicas (CMS)"
          aria-label="Coleções Dinâmicas (CMS)"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <Database className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={ctx.openMediaManager}
          title="Biblioteca de Mídia"
          aria-label="Biblioteca de Mídia"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsLeadsModalOpen(true)}
          title={`Leads Captados (${ctx.leads.length})`}
          aria-label="Leads Captados"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <Inbox className="w-4 h-4" />
          {ctx.leads.length > 0 && (
            <span
              className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-bold flex items-center justify-center leading-none"
              style={{
                backgroundColor: 'var(--studio-accent)',
                color: '#FFFFFF',
              }}
            >
              {ctx.leads.length > 99 ? '99+' : ctx.leads.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsApiConnectionsModalOpen(true)}
          title={`Central de APIs Externas (${ctx.apiConnections.length})`}
          aria-label="Central de APIs Externas"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <Globe className="w-4 h-4" />
          {ctx.apiConnections.length > 0 && (
            <span
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--studio-accent)' }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsPluginsModalOpen(true)}
          title="Plugins & Extensões"
          aria-label="Plugins & Extensões"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <Puzzle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsReleasesModalOpen(true)}
          title="Histórico de Releases & Rollback"
          aria-label="Histórico de Releases & Rollback"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <History className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsAuditModalOpen(true)}
          title={`Auditoria Pré-Publicação (Score ${auditReport?.score ?? 100}/100 · ${auditIssues} pendência(s))`}
          aria-label="Auditoria Pré-Publicação"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{
            color:
              (auditReport?.errorsCount ?? 0) > 0
                ? '#EF4444'
                : (auditReport?.warningsCount ?? 0) > 0
                ? '#F59E0B'
                : 'var(--studio-text-secondary)',
          }}
        >
          <ShieldCheck className="w-4 h-4" />
          {auditIssues > 0 && (
            <span
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor:
                  (auditReport?.errorsCount ?? 0) > 0 ? '#EF4444' : '#F59E0B',
              }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsBackupModalOpen(true)}
          title="Backup & Restauração (.onyx.json)"
          aria-label="Backup & Restauração"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:bg-black/5"
          style={{ color: 'var(--studio-text-secondary)' }}
        >
          <Archive className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => ctx.setIsAiCopilotOpen(true)}
          title="Abrir Copiloto de IA"
          aria-label="Copiloto de IA"
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 mt-0.5 border"
          style={{
            backgroundColor: 'var(--studio-accent-soft)',
            borderColor: 'var(--studio-accent)',
            color: 'var(--studio-accent-text)',
          }}
        >
          <Sparkles className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
};
