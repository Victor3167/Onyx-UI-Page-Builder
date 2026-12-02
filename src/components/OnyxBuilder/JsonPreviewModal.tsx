import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Braces,
  Check,
  Code,
  Copy,
  Download,
  FileCode2,
  X,
} from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
import { getBlockSchema } from './registry/blockRegistry';
import { toJsonSchema } from './registry/schemaTypes';
import { getRegisteredPlugins } from './plugins/pluginRegistry';
import {
  generateCleanTsxCode,
  type ActivePluginScriptExport,
} from './export/tsxGenerator';
import { generateHeadlessJson } from './export/headlessJson';
import { slugify } from './cms/types';

export const JsonPreviewModal = () => {
  const {
    isJsonModalOpen,
    setIsJsonModalOpen,
    activePage,
    blocks,
    siteTheme,
    selectedBlock,
    globalHeader,
    globalFooter,
    collections,
    collectionItems,
    enabledPluginIds,
    pluginSettings,
    apiConnections,
    customPlugins,
  } = useBuilder();

  const [tab, setTab] = useState<'tsx' | 'headless' | 'schema'>('tsx');
  const [source, setSource] = useState<'draft' | 'published'>('draft');
  const [copied, setCopied] = useState(false);

  const hasPublished = activePage.publishedContent !== null;
  const targetBlocks =
    source === 'published' && activePage.publishedContent
      ? activePage.publishedContent
      : blocks;

  const activeScripts: ActivePluginScriptExport[] = useMemo(() => {
    const out: ActivePluginScriptExport[] = [];
    for (const plugin of getRegisteredPlugins()) {
      if (!enabledPluginIds.includes(plugin.id)) continue;
      const settings = {
        ...plugin.defaultSettings,
        ...pluginSettings[plugin.id],
      };
      for (const script of plugin.scripts ?? []) {
        if (
          script.getCode &&
          (script.placement === 'head' || script.placement === 'body-end')
        ) {
          out.push({
            pluginId: plugin.id,
            id: script.id,
            name: script.name,
            placement: script.placement,
            code: script.getCode(settings),
          });
        }
      }
    }
    return out;
  }, [enabledPluginIds, pluginSettings]);

  const activeCustomCss =
    enabledPluginIds.includes('custom-code') &&
    typeof pluginSettings['custom-code']?.customCss === 'string'
      ? pluginSettings['custom-code'].customCss
      : '';

  const exportOpts = {
    page: activePage,
    blocks: targetBlocks,
    globalHeader,
    globalFooter,
    siteTheme,
    activeScripts,
    collections,
    collectionItems,
    apiConnections,
    customPlugins,
    customCss: activeCustomCss,
  };

  const tsxOutput = useMemo(() => generateCleanTsxCode(exportOpts), [
    activePage,
    targetBlocks,
    globalHeader,
    globalFooter,
    siteTheme,
    activeScripts,
    collections,
    collectionItems,
    apiConnections,
    customPlugins,
    activeCustomCss,
  ]);

  const headlessOutput = useMemo(
    () => JSON.stringify(generateHeadlessJson(exportOpts), null, 2),
    [
      activePage,
      targetBlocks,
      globalHeader,
      globalFooter,
      siteTheme,
      activeScripts,
      collections,
      apiConnections,
      customPlugins,
      activeCustomCss,
    ]
  );

  const selectedSchemaOutput = selectedBlock
    ? JSON.stringify(toJsonSchema(getBlockSchema(selectedBlock.type)), null, 2)
    : null;

  const displayedCode =
    tab === 'schema' && selectedSchemaOutput
      ? selectedSchemaOutput
      : tab === 'headless'
      ? headlessOutput
      : tsxOutput;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const handleDownload = () => {
    const ext = tab === 'tsx' ? 'tsx' : 'json';
    const baseName = slugify(activePage.title) || 'onyx-page';
    const fileName =
      tab === 'schema' && selectedBlock
        ? `${slugify(selectedBlock.type)}.schema.json`
        : `${baseName}.${ext}`;

    const blob = new Blob([displayedCode], {
      type: tab === 'tsx' ? 'text/typescript;charset=utf-8' : 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isJsonModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-[110]"
            onClick={() => setIsJsonModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 25, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] max-w-4xl max-h-[85vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b"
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
                  <Code className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">
                    Exportação Dupla · TSX + JSON Headless
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {activePage.title} ({activePage.slug}) · {targetBlocks.length}{' '}
                    seção(ões) visível(is)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="flex items-center p-0.5 rounded-lg border text-[11px]"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSource('draft')}
                    className="px-2 py-1 rounded-md font-medium cursor-pointer"
                    style={
                      source === 'draft'
                        ? {
                            backgroundColor: 'var(--studio-surface)',
                            color: 'var(--studio-accent-text)',
                          }
                        : { color: 'var(--studio-text-secondary)' }
                    }
                  >
                    Rascunho
                  </button>
                  <button
                    type="button"
                    disabled={!hasPublished}
                    onClick={() => setSource('published')}
                    className="px-2 py-1 rounded-md font-medium cursor-pointer disabled:opacity-35"
                    style={
                      source === 'published'
                        ? {
                            backgroundColor: 'var(--studio-surface)',
                            color: 'var(--studio-accent-text)',
                          }
                        : { color: 'var(--studio-text-secondary)' }
                    }
                  >
                    Publicado
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: copied
                      ? 'var(--studio-accent-soft)'
                      : 'var(--studio-surface-subtle)',
                    borderColor: copied
                      ? 'var(--studio-accent)'
                      : 'var(--studio-border)',
                    color: copied
                      ? 'var(--studio-accent-text)'
                      : 'var(--studio-text-primary)',
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar .{tab === 'tsx' ? 'tsx' : 'json'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsJsonModalOpen(false)}
                  className="p-1.5 rounded-lg transition-colors cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className="flex items-center gap-5 px-5 pt-2.5 border-b"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setTab('tsx')}
                className="flex items-center gap-1.5 text-xs font-medium pb-2 px-1 border-b-2 transition-colors cursor-pointer"
                style={
                  tab === 'tsx'
                    ? {
                        borderColor: 'var(--studio-accent)',
                        color: 'var(--studio-accent-text)',
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Código React + Tailwind (TSX)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('headless')}
                className="flex items-center gap-1.5 text-xs font-medium pb-2 px-1 border-b-2 transition-colors cursor-pointer"
                style={
                  tab === 'headless'
                    ? {
                        borderColor: 'var(--studio-accent)',
                        color: 'var(--studio-accent-text)',
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                <Braces className="w-3.5 h-3.5" />
                <span>JSON Headless</span>
              </button>
              {selectedBlock && (
                <button
                  type="button"
                  onClick={() => setTab('schema')}
                  className="flex items-center gap-1.5 text-xs font-medium pb-2 px-1 border-b-2 transition-colors cursor-pointer"
                  style={
                    tab === 'schema'
                      ? {
                          borderColor: 'var(--studio-accent)',
                          color: 'var(--studio-accent-text)',
                        }
                      : {
                          borderColor: 'transparent',
                          color: 'var(--studio-text-secondary)',
                        }
                  }
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>JSON Schema ({selectedBlock.type})</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-auto p-4 studio-scrollbar">
              <pre
                className="text-xs font-mono p-4 rounded-xl border overflow-x-auto leading-relaxed"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              >
                {displayedCode}
              </pre>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
