import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Blocks, Code, Puzzle, Settings2, X } from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { useRegisteredPlugins } from './pluginRegistry';

export const PluginsModal = () => {
  const {
    isPluginsModalOpen,
    setIsPluginsModalOpen,
    enabledPluginIds,
    pluginSettings,
    togglePlugin,
    updatePluginSettings,
  } = useBuilder();

  const plugins = useRegisteredPlugins();
  const [selectedPluginId, setSelectedPluginId] = useState<string>(
    plugins[0]?.id ?? ''
  );

  const activePlugin =
    plugins.find((p) => p.id === selectedPluginId) ?? plugins[0] ?? null;
  const activeSettings = activePlugin
    ? {
        ...activePlugin.defaultSettings,
        ...pluginSettings[activePlugin.id],
      }
    : {};

  return (
    <AnimatePresence>
      {isPluginsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsPluginsModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-4xl h-[78vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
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
                  <Puzzle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Plugins & Extensões ({plugins.length})
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Adicione novos blocos, widgets globais e scripts via registerPlugin()
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPluginsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 flex overflow-hidden">
              {/* Plugin List */}
              <div
                className="w-72 border-r p-3 overflow-y-auto studio-scrollbar flex flex-col gap-2 shrink-0"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                {plugins.map((plugin) => {
                  const isEnabled = enabledPluginIds.includes(plugin.id);
                  const isSelected = activePlugin?.id === plugin.id;
                  return (
                    <div
                      key={plugin.id}
                      onClick={() => setSelectedPluginId(plugin.id)}
                      className="p-3 rounded-xl border cursor-pointer transition-all flex flex-col gap-2"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--studio-accent-soft)'
                          : 'var(--studio-surface)',
                        borderColor: isSelected
                          ? 'var(--studio-accent)'
                          : 'var(--studio-border)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {plugin.name}
                          </p>
                          <p
                            className="text-[10px] font-mono"
                            style={{ color: 'var(--studio-text-muted)' }}
                          >
                            v{plugin.version}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEnabled}
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePlugin(plugin.id);
                          }}
                          className="w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
                          style={{
                            backgroundColor: isEnabled
                              ? '#16A34A'
                              : 'var(--studio-border-strong)',
                          }}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-white transition-transform ${
                              isEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <div
                        className="flex items-center gap-2 text-[10px]"
                        style={{ color: 'var(--studio-text-secondary)' }}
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
                    </div>
                  );
                })}
              </div>

              {/* Plugin Details & Settings Tabs */}
              <div className="flex-1 p-5 overflow-y-auto studio-scrollbar flex flex-col gap-5">
                {activePlugin ? (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold">
                            {activePlugin.name}
                          </h3>
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                            style={
                              enabledPluginIds.includes(activePlugin.id)
                                ? {
                                    backgroundColor: '#DCFCE7',
                                    color: '#065F46',
                                  }
                                : {
                                    backgroundColor:
                                      'var(--studio-surface-subtle)',
                                    color: 'var(--studio-text-secondary)',
                                  }
                            }
                          >
                            {enabledPluginIds.includes(activePlugin.id)
                              ? 'Ativo'
                              : 'Desativado'}
                          </span>
                        </div>
                        {activePlugin.description && (
                          <p
                            className="text-xs mt-1 leading-relaxed"
                            style={{ color: 'var(--studio-text-secondary)' }}
                          >
                            {activePlugin.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => togglePlugin(activePlugin.id)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer shrink-0"
                        style={{
                          backgroundColor: enabledPluginIds.includes(
                            activePlugin.id
                          )
                            ? 'var(--studio-text-secondary)'
                            : 'var(--studio-primary)',
                        }}
                      >
                        {enabledPluginIds.includes(activePlugin.id)
                          ? 'Desativar'
                          : 'Ativar Plugin'}
                      </button>
                    </div>

                    {activePlugin.blocks && activePlugin.blocks.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--studio-accent-text)' }}
                        >
                          Blocos Registrados
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {activePlugin.blocks.map((b) => (
                            <div
                              key={b.schema.type}
                              className="p-3 rounded-xl border"
                              style={{
                                backgroundColor: 'var(--studio-surface-subtle)',
                                borderColor: 'var(--studio-border)',
                              }}
                            >
                              <p className="text-xs font-semibold">
                                {b.schema.label}
                              </p>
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
                      activePlugin.settingsTabs.length > 0 && (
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
                              })}
                            </div>
                          ))}
                        </div>
                      )}
                  </>
                ) : (
                  <p
                    className="text-xs text-center my-auto"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Nenhum plugin registrado.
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
