import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  Plus,
  Replace,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { getAllBlockSchemas, getBlockSchema } from '../registry/blockRegistry';
import { useRegisteredPlugins } from '../plugins/pluginRegistry';
import {
  generatePageWithAi,
  hasConfiguredAiKey,
  type AiPageGenerator,
} from './aiClient';
import type { BuilderBlock } from '../store/types';

const SUGGESTED_PROMPTS = [
  'Crie uma landing page de SaaS com Hero, 3 benefícios, tabela de preços e FAQ',
  'Monte uma página promocional de Black Friday com contador e vitrine de produtos',
  'Crie uma página editorial de Blog conectada à coleção de artigos e newsletter',
] as const;

interface AiCopilotDrawerProps {
  aiGenerator?: AiPageGenerator;
}

export const AiCopilotDrawer = ({ aiGenerator }: AiCopilotDrawerProps) => {
  const {
    isAiCopilotOpen,
    setIsAiCopilotOpen,
    enabledPluginIds,
    collections,
    applyGeneratedBlocks,
  } = useBuilder();

  useRegisteredPlugins();

  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [generatedBlocks, setGeneratedBlocks] = useState<BuilderBlock[]>([]);
  const [lastSystemPrompt, setLastSystemPrompt] = useState<string | null>(null);
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [applyMode, setApplyMode] = useState<'replace' | 'append'>('replace');

  const isLiveConfigured = Boolean(aiGenerator) || hasConfiguredAiKey();

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setErrorMsg(null);
    setWarnings([]);

    const schemas = getAllBlockSchemas(enabledPluginIds);
    const response = await generatePageWithAi(
      {
        prompt: prompt.trim(),
        schemas,
        collections,
      },
      aiGenerator
    );

    setLastSystemPrompt(response.systemPrompt);
    setWarnings(response.result.warnings);

    if (response.result.ok) {
      setSummary(response.result.summary);
      setGeneratedBlocks(response.result.blocks);
    } else {
      setSummary(null);
      setGeneratedBlocks([]);
      setErrorMsg(response.result.error);
    }

    setIsGenerating(false);
  };

  const handleApply = () => {
    if (generatedBlocks.length === 0) return;
    applyGeneratedBlocks(generatedBlocks, applyMode);
    setIsAiCopilotOpen(false);
  };

  return (
    <AnimatePresence>
      {isAiCopilotOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[90]"
            onClick={() => setIsAiCopilotOpen(false)}
          />

          <motion.aside
            initial={{ x: 380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-[400px] border-l shadow-2xl z-[91] flex flex-col"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3.5 border-b flex items-center justify-between"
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
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Copiloto de IA</h2>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    {isLiveConfigured
                      ? 'Conectado ao endpoint LLM · Validação por Schema'
                      : 'Modo Simulado inteligente (sem VITE_AI_API_KEY)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiCopilotOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-4">
              <form onSubmit={handleGenerate} className="flex flex-col gap-2.5">
                <label
                  className="text-xs font-semibold"
                  style={{ color: 'var(--studio-text-primary)' }}
                >
                  Descreva a página que deseja criar
                </label>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ex: Crie uma landing page de SaaS com Hero, 3 benefícios, tabela de preços e FAQ..."
                  className="w-full px-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40 resize-y"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                />
                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4" />
                  )}
                  <span>
                    {isGenerating
                      ? 'Gerando e validando schemas...'
                      : 'Gerar Estrutura da Página'}
                  </span>
                </button>
              </form>

              {/* Prompt Suggestions */}
              <div className="flex flex-col gap-1.5">
                <span
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Sugestões rápidas:
                </span>
                <div className="flex flex-col gap-1.5">
                  {SUGGESTED_PROMPTS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setPrompt(suggestion)}
                      className="text-left px-3 py-2 rounded-xl border text-[11px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                        color: 'var(--studio-text-secondary)',
                      }}
                    >
                      &ldquo;{suggestion}&rdquo;
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Feedback */}
              {errorMsg && (
                <div
                  className="p-3 rounded-xl border text-xs flex items-start gap-2"
                  style={{
                    backgroundColor: 'var(--studio-danger-soft)',
                    borderColor: 'var(--studio-danger)',
                    color: 'var(--studio-danger)',
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Validation Warnings */}
              {warnings.length > 0 && (
                <div
                  className="p-3 rounded-xl border text-[11px] flex flex-col gap-1"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-secondary)',
                  }}
                >
                  <span className="font-semibold">Avisos de validação:</span>
                  {warnings.map((w, i) => (
                    <span key={i}>• {w}</span>
                  ))}
                </div>
              )}

              {/* Generated Blocks Preview */}
              {generatedBlocks.length > 0 && (
                <div
                  className="p-3.5 rounded-xl border flex flex-col gap-3"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    borderColor: 'var(--studio-accent)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--studio-accent-text)' }}
                    >
                      {summary}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {generatedBlocks.map((blk, idx) => {
                      const schema = getBlockSchema(blk.type);
                      return (
                        <div
                          key={blk.id}
                          className="px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <span className="font-medium">
                            {idx + 1}. {schema.label}
                          </span>
                          <span
                            className="text-[10px] font-mono"
                            style={{ color: 'var(--studio-text-muted)' }}
                          >
                            {blk.type}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Apply Mode Selector */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setApplyMode('replace')}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer"
                      style={
                        applyMode === 'replace'
                          ? {
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-accent)',
                              color: 'var(--studio-accent-text)',
                            }
                          : {
                              backgroundColor: 'transparent',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-text-secondary)',
                            }
                      }
                    >
                      <Replace className="w-3 h-3" />
                      <span>Substituir Página</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setApplyMode('append')}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer"
                      style={
                        applyMode === 'append'
                          ? {
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-accent)',
                              color: 'var(--studio-accent-text)',
                            }
                          : {
                              backgroundColor: 'transparent',
                              borderColor: 'var(--studio-border)',
                              color: 'var(--studio-text-secondary)',
                            }
                      }
                    >
                      <Plus className="w-3 h-3" />
                      <span>Adicionar ao Final</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleApply}
                    className="w-full py-2 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{ backgroundColor: 'var(--studio-primary)' }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Aplicar no Canvas (suporta Ctrl+Z)</span>
                  </button>
                </div>
              )}

              {/* System Prompt Inspector */}
              {lastSystemPrompt && (
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ borderColor: 'var(--studio-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setShowSystemPrompt((prev) => !prev)}
                    className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      color: 'var(--studio-text-secondary)',
                    }}
                  >
                    <span>Ver System Prompt com Schemas Injetados</span>
                    {showSystemPrompt ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {showSystemPrompt && (
                    <pre
                      className="p-3 text-[10px] font-mono overflow-x-auto max-h-56 studio-scrollbar"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        color: 'var(--studio-text-secondary)',
                      }}
                    >
                      {lastSystemPrompt}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
