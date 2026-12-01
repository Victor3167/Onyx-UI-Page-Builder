import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Code, Copy, FileCode2, X } from 'lucide-react';
import { useBuilder } from './store/BuilderContext';
import { toExportableBlocks } from './store/types';
import { getBlockSchema } from './registry/blockRegistry';
import { toJsonSchema } from './registry/schemaTypes';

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
  } = useBuilder();

  const [tab, setTab] = useState<'page' | 'cms' | 'schema'>('page');
  const [copied, setCopied] = useState(false);

  const exportPayload = {
    page: {
      id: activePage.id,
      title: activePage.title,
      slug: activePage.slug,
      status: activePage.status,
      seo: activePage.seo,
    },
    theme: siteTheme,
    blocks: toExportableBlocks(blocks),
  };

  const fullCmsPayload = {
    page: activePage,
    globalHeader,
    globalFooter,
    theme: siteTheme,
  };

  const selectedSchemaPayload = selectedBlock
    ? toJsonSchema(getBlockSchema(selectedBlock.type))
    : null;

  const displayedJson = JSON.stringify(
    tab === 'schema' && selectedSchemaPayload
      ? selectedSchemaPayload
      : tab === 'cms'
      ? fullCmsPayload
      : exportPayload,
    null,
    2
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  return (
    <AnimatePresence>
      {isJsonModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[100]"
            onClick={() => setIsJsonModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 25, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-3xl max-h-[82vh] rounded-2xl border shadow-2xl z-[101] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b"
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
                  <h2 className="text-sm font-semibold">Estrutura JSON</h2>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {activePage.title} ({activePage.slug}) · {blocks.length} bloco(s)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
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
                  onClick={() => setIsJsonModalOpen(false)}
                  className="p-1.5 rounded-lg transition-colors cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className="flex items-center gap-4 px-5 pt-2.5 border-b"
              style={{
                borderColor: 'var(--studio-border)',
                backgroundColor: 'var(--studio-surface-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setTab('page')}
                className="text-xs font-medium pb-2 px-1 border-b-2 transition-colors cursor-pointer"
                style={
                  tab === 'page'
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
                Export OnyxPageBuilder
              </button>
              <button
                type="button"
                onClick={() => setTab('cms')}
                className="text-xs font-medium pb-2 px-1 border-b-2 transition-colors cursor-pointer"
                style={
                  tab === 'cms'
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
                CMS Completo (Draft / Published)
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
                  <FileCode2 className="w-3.5 h-3.5" />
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
                {displayedJson}
              </pre>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
