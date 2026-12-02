import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Blocks,
  Code,
  Headphones,
  Megaphone,
  Puzzle,
  Search,
  Settings2,
  Wrench,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { useRegisteredPlugins } from './pluginRegistry';
import type { OnyxBuilderPlugin, PluginCategory } from './types';
import { CustomPluginBuilder } from './CustomPluginBuilder';

type HubTab = 'all' | PluginCategory;

const HUB_TABS: readonly {
  id: HubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'all', label: 'Todos', icon: Puzzle },
  { id: 'blocks', label: 'Blocos', icon: Blocks },
  { id: 'marketing', label: 'Conversão & Marketing', icon: Megaphone },
  { id: 'support', label: 'Atendimento', icon: Headphones },
  { id: 'code', label: 'Código & Analytics', icon: Code },
  { id: 'custom', label: 'Meus Plugins', icon: Wrench },
];

function getPluginCategory(plugin: OnyxBuilderPlugin): PluginCategory {
  if (plugin.category) return plugin.category;
  if (plugin.isCustom) return 'custom';
  if (plugin.blocks && plugin.blocks.length > 0) return 'blocks';
  return 'code';
}

function getCategoryLabel(cat: PluginCategory): string {
  switch (cat) {
    case 'blocks':
      return 'Blocos';
    case 'marketing':
      return 'Marketing';
    case 'support':
      return 'Atendimento';
    case 'code':
      return 'Código & Analytics';
    case 'custom':
      return 'Customizado';
  }
}

export const PluginsModal = () => {
  const {
    isPluginsModalOpen,
    setIsPluginsModalOpen,
    enabledPluginIds,
    pluginSettings,
    togglePlugin,
    updatePluginSettings,
    pages,
    openMediaPicker,
    triggerPluginTest,
  } = useBuilder();

  const plugins = useRegisteredPlugins();
  const [activeTab, setActiveTab] = useState<HubTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [configuringPluginId, setConfiguringPluginId] = useState<string | null>(
    null
  );

  const activePlugin = configuringPluginId
    ? plugins.find((p) => p.id === configuringPluginId) ?? null
    : null;

  const activeSettings = activePlugin
    ? {
        ...activePlugin.defaultSettings,
        ...pluginSettings[activePlugin.id],
      }
    : {};

  const filteredPlugins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plugins.filter((p) => {
      const cat = getPluginCategory(p);
      if (activeTab !== 'all' && cat !== activeTab) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q) ||
        cat.includes(q)
      );
    });
  }, [plugins, activeTab, searchQuery]);

  const handleCloseModal = () => {
    setIsPluginsModalOpen(false);
    setConfiguringPluginId(null);
  };

  return (
    <AnimatePresence>
      {isPluginsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[110]"
            onClick={handleCloseModal}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed inset-3 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[94vw] sm:max-w-5xl sm:h-[82vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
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
                  <Puzzle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    Hub de Plugins &amp; Extensões ({plugins.length})
                  </h2>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Ative extensões nativas, configure widgets globais ou crie seus próprios blocos
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePlugin ? (
              /* Dedicated Plugin Configuration View */
              <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--studio-border)' }}>
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setConfiguringPluginId(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer hover:opacity-85"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Voltar ao Hub</span>
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold truncate">
                          {activePlugin.name}
                        </h3>
                        <span
                          className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            color: 'var(--studio-text-muted)',
                          }}
                        >
                          v{activePlugin.version}
                        </span>
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={
                            enabledPluginIds.includes(activePlugin.id)
                              ? {
                                  backgroundColor: 'var(--studio-accent-soft)',
                                  color: 'var(--studio-accent-text)',
                                }
                              : {
                                  backgroundColor: 'var(--studio-surface-subtle)',
                                  color: 'var(--studio-text-secondary)',
                                }
                          }
                        >
                          {enabledPluginIds.includes(activePlugin.id)
                            ? 'Ativo'
                            : 'Inativo'}
                        </span>
                      </div>
                      {activePlugin.description && (
                        <p
                          className="text-xs mt-0.5"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          {activePlugin.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => togglePlugin(activePlugin.id)}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white cursor-pointer shrink-0"
                    style={{
                      backgroundColor: enabledPluginIds.includes(activePlugin.id)
                        ? 'var(--studio-text-secondary)'
                        : 'var(--studio-primary)',
                    }}
                  >
                    {enabledPluginIds.includes(activePlugin.id)
                      ? 'Desativar Plugin'
                      : 'Ativar Plugin'}
                  </button>
                </div>

                {activePlugin.blocks && activePlugin.blocks.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--studio-accent-text)' }}
                    >
                      Blocos Registrados no Catálogo
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activePlugin.blocks.map((b) => (
                        <div
                          key={b.schema.type}
                          className="p-3 rounded-xl border"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <p className="text-xs font-semibold">{b.schema.label}</p>
                          <p
                            className="text-[11px] mt-0.5"
                            style={{ color: 'var(--studio-text-secondary)' }}
                          >
                            {b.schema.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activePlugin.settingsTabs &&
                activePlugin.settingsTabs.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {activePlugin.settingsTabs.map((tab) => (
                      <div
                        key={tab.id}
                        className="p-4 rounded-xl border flex flex-col gap-3"
                        style={{
                          backgroundColor: 'var(--studio-surface-subtle)',
                          borderColor: 'var(--studio-border)',
                        }}
                      >
                        <div className="flex items-center gap-1.5">
                          <Settings2
                            className="w-3.5 h-3.5"
                            style={{ color: 'var(--studio-accent)' }}
                          />
                          <span className="text-xs font-semibold">
                            {tab.label}
                          </span>
                        </div>
                        {tab.render({
                          settings: activeSettings,
                          onChange: (next) =>
                            updatePluginSettings(activePlugin.id, next),
                          pages: pages.map((p) => ({
                            id: p.id,
                            title: p.title,
                            slug: p.slug,
                          })),
                          openMediaPicker,
                          onTriggerTest: () => {
                            if (!enabledPluginIds.includes(activePlugin.id)) {
                              togglePlugin(activePlugin.id);
                            }
                            triggerPluginTest(activePlugin.id);
                            handleCloseModal();
                          },
                        })}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    className="text-xs py-6 text-center"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Este plugin funciona automaticamente ao ser ativado e não exige configurações adicionais.
                  </p>
                )}
              </div>
            ) : (
              /* Hub Grid View + Category Filter Tabs */
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Search & Tabs Bar */}
                <div
                  className="px-5 py-3 border-b flex flex-col gap-3 shrink-0"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <div className="relative flex items-center max-w-md">
                    <Search
                      className="w-3.5 h-3.5 absolute left-3"
                      style={{ color: 'var(--studio-text-muted)' }}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar plugins (ex: WhatsApp, LGPD, Mapa, CSS, Pop-up)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {HUB_TABS.map((tab) => {
                      const TabIcon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                          style={
                            isActive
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
                          <TabIcon className="w-3.5 h-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hub Body */}
                <div className="flex-1 overflow-y-auto p-5 studio-scrollbar">
                  {activeTab === 'custom' ? (
                    <CustomPluginBuilder />
                  ) : filteredPlugins.length === 0 ? (
                    <div
                      className="py-16 text-center text-xs"
                      style={{ color: 'var(--studio-text-muted)' }}
                    >
                      Nenhum plugin encontrado para os filtros atuais.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {filteredPlugins.map((plugin) => {
                        const isEnabled = enabledPluginIds.includes(plugin.id);
                        const cat = getPluginCategory(plugin);
                        return (
                          <div
                            key={plugin.id}
                            className="p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all"
                            style={{
                              backgroundColor: isEnabled
                                ? 'color-mix(in srgb, var(--studio-accent-soft) 28%, var(--studio-surface))'
                                : 'var(--studio-surface)',
                              borderColor: isEnabled
                                ? 'var(--studio-accent)'
                                : 'var(--studio-border)',
                            }}
                          >
                            <div className="flex flex-col gap-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="text-xs font-bold">
                                      {plugin.name}
                                    </h3>
                                    <span
                                      className="text-[10px] font-mono"
                                      style={{ color: 'var(--studio-text-muted)' }}
                                    >
                                      v{plugin.version}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span
                                      className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded"
                                      style={{
                                        backgroundColor:
                                          'var(--studio-surface-subtle)',
                                        color: 'var(--studio-text-secondary)',
                                      }}
                                    >
                                      {getCategoryLabel(cat)}
                                    </span>
                                    <span
                                      className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded"
                                      style={
                                        isEnabled
                                          ? {
                                              backgroundColor: '#DCFCE7',
                                              color: '#065F46',
                                            }
                                          : {
                                              backgroundColor:
                                                'var(--studio-surface-subtle)',
                                              color: 'var(--studio-text-muted)',
                                            }
                                      }
                                    >
                                      {isEnabled ? 'Ativo' : 'Inativo'}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isEnabled}
                                  onClick={() => togglePlugin(plugin.id)}
                                  className="w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
                                  style={{
                                    backgroundColor: isEnabled
                                      ? '#16A34A'
                                      : 'var(--studio-border-strong)',
                                  }}
                                >
                                  <div
                                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                      isEnabled
                                        ? 'translate-x-4'
                                        : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>

                              {plugin.description && (
                                <p
                                  className="text-[11px] leading-relaxed"
                                  style={{ color: 'var(--studio-text-secondary)' }}
                                >
                                  {plugin.description}
                                </p>
                              )}
                            </div>

                            <div
                              className="pt-2.5 border-t flex items-center justify-between gap-2"
                              style={{ borderColor: 'var(--studio-border)' }}
                            >
                              <div
                                className="flex items-center gap-2 text-[10px]"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                {plugin.blocks && plugin.blocks.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <Blocks className="w-3 h-3" />
                                    {plugin.blocks.length} bloco(s)
                                  </span>
                                )}
                                {plugin.scripts && plugin.scripts.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <Code className="w-3 h-3" />
                                    {plugin.scripts.length} script(s)
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => setConfiguringPluginId(plugin.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors hover:opacity-85"
                                style={{
                                  backgroundColor: 'var(--studio-surface-subtle)',
                                  borderColor: 'var(--studio-border)',
                                  color: 'var(--studio-accent-text)',
                                }}
                              >
                                <Settings2 className="w-3 h-3" />
                                <span>Configurar</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
