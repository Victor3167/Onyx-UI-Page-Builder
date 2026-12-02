import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  Code,
  CornerDownLeft,
  Database,
  Download,
  ExternalLink,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  Inbox,
  Layers,
  Moon,
  Plus,
  Puzzle,
  Redo2,
  Rocket,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  Undo2,
  Zap,
} from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
import { getAllBlockSchemas } from './registry/blockRegistry';
import { buildStandalonePreviewUrl } from './StandaloneSitePreview';

type PaletteGroup =
  | 'Ir para Página'
  | 'Inserir Bloco na Página Atual'
  | 'Abrir Ferramentas'
  | 'Ações Rápidas';

interface PaletteActionItem {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  onExecute: () => void;
}

const GROUP_ORDER: readonly PaletteGroup[] = [
  'Ir para Página',
  'Inserir Bloco na Página Atual',
  'Abrir Ferramentas',
  'Ações Rápidas',
];

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface CommandPaletteProps {
  onPublish: () => void;
}

export const CommandPalette = ({ onPublish }: CommandPaletteProps) => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    pages,
    activePage,
    selectPage,
    addBlock,
    enabledPluginIds,
    setIsPagesModalOpen,
    setIsCollectionsModalOpen,
    openMediaManager,
    setIsReleasesModalOpen,
    setIsPluginsModalOpen,
    setIsAiCopilotOpen,
    setIsAuditModalOpen,
    setIsBackupModalOpen,
    setIsLeadsModalOpen,
    setIsGoogleFontsModalOpen,
    setIsApiConnectionsModalOpen,
    setIsJsonModalOpen,
    flushSaveNow,
    previewSource,
    previewItemId,
    undo,
    redo,
    canUndo,
    canRedo,
    studioTheme,
    toggleStudioTheme,
    exportProjectBackup,
    resetDemoProject,
  } = useBuilder();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
    }
  }, [isCommandPaletteOpen]);

  const allItems = useMemo<PaletteActionItem[]>(() => {
    const items: PaletteActionItem[] = [];

    // 1. Go to Page
    for (const page of pages) {
      items.push({
        id: `page-${page.id}`,
        group: 'Ir para Página',
        title: page.title,
        subtitle: `${page.slug}${page.id === activePage.id ? ' · Ativa' : ''}`,
        keywords: `${page.title} ${page.slug}`,
        icon: FileText,
        onExecute: () => selectPage(page.id),
      });
    }

    // 2. Insert Block into Active Page
    const schemas = getAllBlockSchemas(enabledPluginIds);
    for (const schema of schemas) {
      items.push({
        id: `block-${schema.type}`,
        group: 'Inserir Bloco na Página Atual',
        title: schema.label,
        subtitle: `${schema.category} · ${schema.description}`,
        keywords: `${schema.label} ${schema.type} ${schema.category} ${schema.description}`,
        icon: Plus,
        onExecute: () => addBlock(schema.type),
      });
    }

    // 3. Open Tools
    items.push(
      {
        id: 'tool-pages',
        group: 'Abrir Ferramentas',
        title: 'Gerenciador de Páginas',
        subtitle: 'Criar, editar rotas ou duplicar páginas do CMS',
        icon: Layers,
        onExecute: () => setIsPagesModalOpen(true),
      },
      {
        id: 'tool-collections',
        group: 'Abrir Ferramentas',
        title: 'Coleções Dinâmicas (CMS)',
        subtitle: 'Blog, Produtos, Autores e registros',
        icon: Database,
        onExecute: () => setIsCollectionsModalOpen(true),
      },
      {
        id: 'tool-media',
        group: 'Abrir Ferramentas',
        title: 'Biblioteca de Mídia',
        subtitle: 'Gerenciar imagens enviadas e URLs externas',
        icon: ImageIcon,
        onExecute: () => openMediaManager(),
      },
      {
        id: 'tool-releases',
        group: 'Abrir Ferramentas',
        title: 'Releases & Rollback',
        subtitle: 'Histórico de versões publicadas da página',
        icon: History,
        onExecute: () => setIsReleasesModalOpen(true),
      },
      {
        id: 'tool-plugins',
        group: 'Abrir Ferramentas',
        title: 'Plugins & Extensões',
        subtitle: 'Ativar ou configurar pacotes e scripts',
        icon: Puzzle,
        onExecute: () => setIsPluginsModalOpen(true),
      },
      {
        id: 'tool-ai',
        group: 'Abrir Ferramentas',
        title: 'Copiloto de IA',
        subtitle: 'Gerar seções e páginas completas por prompt',
        icon: Sparkles,
        onExecute: () => setIsAiCopilotOpen(true),
      },
      {
        id: 'tool-audit',
        group: 'Abrir Ferramentas',
        title: 'Auditoria Pré-Publicação (SEO & Acessibilidade)',
        subtitle: 'Checklist automático da página atual',
        icon: ShieldCheck,
        onExecute: () => setIsAuditModalOpen(true),
      },
      {
        id: 'tool-preview-tab',
        group: 'Abrir Ferramentas',
        title: 'Preview em Nova Aba (Site Real)',
        subtitle: `Abrir ${activePage.slug} em tela cheia`,
        icon: ExternalLink,
        onExecute: () => {
          flushSaveNow();
          const url = buildStandalonePreviewUrl({
            pageSlug: activePage.slug,
            source: previewSource,
            itemId:
              activePage.kind === 'collection-template'
                ? previewItemId ?? undefined
                : undefined,
          });
          window.open(url, '_blank');
        },
      },
      {
        id: 'tool-export',
        group: 'Abrir Ferramentas',
        title: 'Exportar Código (TSX Limpo / JSON Headless)',
        subtitle: 'Copiar componente React + Tailwind ou JSON',
        icon: Code,
        onExecute: () => setIsJsonModalOpen(true),
      },
      {
        id: 'tool-backup',
        group: 'Abrir Ferramentas',
        title: 'Backup & Restauração (.onyx.json)',
        subtitle: 'Exportar ou importar projeto completo',
        icon: Archive,
        onExecute: () => setIsBackupModalOpen(true),
      },
      {
        id: 'tool-leads',
        group: 'Abrir Ferramentas',
        title: 'Painel de Leads & Formulários',
        subtitle: 'Visualizar leads captados e exportar CSV',
        icon: Inbox,
        onExecute: () => setIsLeadsModalOpen(true),
      },
      {
        id: 'tool-google-fonts',
        group: 'Abrir Ferramentas',
        title: 'Gerenciador de Google Fonts',
        subtitle: 'Importar e aplicar fontes personalizadas no site',
        keywords: 'fontes google typography tipografia font',
        icon: Type,
        onExecute: () => setIsGoogleFontsModalOpen(true),
      },
      {
        id: 'tool-api-connections',
        group: 'Abrir Ferramentas',
        title: 'Central de APIs Externas',
        subtitle: 'Configurar URL base, Auth, headers e testar JSON (mini Postman)',
        keywords: 'api rest webhook postman auth conexoes',
        icon: Globe,
        onExecute: () => setIsApiConnectionsModalOpen(true),
      }
    );

    // 4. Quick Actions
    items.push(
      {
        id: 'act-publish',
        group: 'Ações Rápidas',
        title: `Publicar Página "${activePage.title}"`,
        subtitle: 'Grava nova release e atualiza versão publicada',
        icon: Rocket,
        onExecute: () => onPublish(),
      },
      {
        id: 'act-undo',
        group: 'Ações Rápidas',
        title: 'Desfazer última alteração (Ctrl+Z)',
        subtitle: canUndo ? 'Disponível' : 'Nada para desfazer',
        icon: Undo2,
        disabled: !canUndo,
        onExecute: () => {
          if (canUndo) undo();
        },
      },
      {
        id: 'act-redo',
        group: 'Ações Rápidas',
        title: 'Refazer alteração (Ctrl+Shift+Z)',
        subtitle: canRedo ? 'Disponível' : 'Nada para refazer',
        icon: Redo2,
        disabled: !canRedo,
        onExecute: () => {
          if (canRedo) redo();
        },
      },
      {
        id: 'act-studio-theme',
        group: 'Ações Rápidas',
        title:
          studioTheme === 'light'
            ? 'Alternar estúdio para Dark Mode'
            : 'Alternar estúdio para Light Mode',
        subtitle: 'Muda a aparência do editor sem afetar o site publicado',
        icon: studioTheme === 'light' ? Moon : Sun,
        onExecute: () => toggleStudioTheme(),
      },
      {
        id: 'act-download-backup',
        group: 'Ações Rápidas',
        title: 'Baixar Backup Agora (.onyx.json)',
        subtitle: 'Faz download imediato de todo o CMS local',
        icon: Download,
        onExecute: () => exportProjectBackup(),
      },
      {
        id: 'act-reset-demo',
        group: 'Ações Rápidas',
        title: 'Resetar Demo (Vitrine Padrão em Frames)',
        subtitle: 'Restaura o projeto inicial com Bento Grid de Frames na Home',
        icon: RotateCcw,
        onExecute: () => {
          if (
            window.confirm(
              'Restaurar o projeto demo inicial (incluindo a vitrine em Frames na Home)? Alterações locais não exportadas serão substituídas.'
            )
          ) {
            void resetDemoProject();
          }
        },
      }
    );

    return items;
  }, [
    pages,
    activePage,
    selectPage,
    enabledPluginIds,
    addBlock,
    setIsPagesModalOpen,
    setIsCollectionsModalOpen,
    openMediaManager,
    setIsReleasesModalOpen,
    setIsPluginsModalOpen,
    setIsAiCopilotOpen,
    setIsAuditModalOpen,
    flushSaveNow,
    previewSource,
    previewItemId,
    setIsJsonModalOpen,
    setIsBackupModalOpen,
    setIsLeadsModalOpen,
    setIsGoogleFontsModalOpen,
    setIsApiConnectionsModalOpen,
    onPublish,
    canUndo,
    undo,
    canRedo,
    redo,
    studioTheme,
    toggleStudioTheme,
    exportProjectBackup,
    resetDemoProject,
  ]);

  const filteredItems = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return allItems;
    return allItems.filter((item) => {
      const hay = normalizeSearch(
        `${item.group} ${item.title} ${item.subtitle ?? ''} ${item.keywords ?? ''}`
      );
      return hay.includes(q);
    });
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeItem = (item: PaletteActionItem | undefined) => {
    if (!item || item.disabled) return;
    setIsCommandPaletteOpen(false);
    item.onExecute();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsCommandPaletteOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (selectedIndex + 1) % filteredItems.length;
      setSelectedIndex(next);
      listRef.current
        ?.querySelector<HTMLElement>(`[data-palette-idx="${next}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev =
        (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
      setSelectedIndex(prev);
      listRef.current
        ?.querySelector<HTMLElement>(`[data-palette-idx="${prev}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(filteredItems[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsCommandPaletteOpen(false);
    }
  };

  let runningFlatIndex = -1;

  return (
    <AnimatePresence>
      {isCommandPaletteOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[120]"
            onClick={() => setIsCommandPaletteOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ duration: 0.14 }}
            className="fixed top-[12vh] left-1/2 -translate-x-1/2 w-[92vw] max-w-xl max-h-[72vh] rounded-2xl border shadow-2xl z-[121] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Search Input */}
            <div
              className="flex items-center gap-2.5 px-4 py-3 border-b"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <Search
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--studio-accent)' }}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Buscar páginas, blocos, ferramentas ou ações rápidas..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
                style={{ color: 'var(--studio-text-primary)' }}
              />
              <kbd
                className="px-1.5 py-0.5 rounded border text-[10px] font-mono"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-muted)',
                }}
              >
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto p-2.5 studio-scrollbar flex flex-col gap-3"
            >
              {filteredItems.length === 0 ? (
                <div
                  className="py-12 text-center text-xs"
                  style={{ color: 'var(--studio-text-muted)' }}
                >
                  Nenhum comando encontrado para &ldquo;{query}&rdquo;.
                </div>
              ) : (
                GROUP_ORDER.map((group) => {
                  const groupItems = filteredItems.filter(
                    (i) => i.group === group
                  );
                  if (groupItems.length === 0) return null;

                  return (
                    <div key={group} className="flex flex-col gap-1">
                      <div
                        className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <Zap className="w-3 h-3" />
                        <span>{group}</span>
                      </div>
                      {groupItems.map((item) => {
                        runningFlatIndex += 1;
                        const itemIndex = runningFlatIndex;
                        const isSelected = itemIndex === selectedIndex;
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-palette-idx={itemIndex}
                            disabled={item.disabled}
                            onMouseEnter={() => setSelectedIndex(itemIndex)}
                            onClick={() => executeItem(item)}
                            className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            style={
                              isSelected
                                ? {
                                    backgroundColor: 'var(--studio-accent-soft)',
                                    color: 'var(--studio-accent-text)',
                                  }
                                : { color: 'var(--studio-text-primary)' }
                            }
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: isSelected
                                    ? 'var(--studio-accent)'
                                    : 'var(--studio-border)',
                                }}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">
                                  {item.title}
                                </div>
                                {item.subtitle && (
                                  <div
                                    className="text-[11px] truncate opacity-75"
                                    style={{
                                      color: isSelected
                                        ? 'var(--studio-accent-text)'
                                        : 'var(--studio-text-secondary)',
                                    }}
                                  >
                                    {item.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>

                            {isSelected && (
                              <CornerDownLeft className="w-3.5 h-3.5 shrink-0 opacity-75" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Hints */}
            <div
              className="px-4 py-2 border-t flex items-center justify-between text-[10px]"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
                color: 'var(--studio-text-muted)',
              }}
            >
              <span>↑↓ navegar · Enter executar · Esc fechar</span>
              <span>Ctrl/Cmd + K</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
