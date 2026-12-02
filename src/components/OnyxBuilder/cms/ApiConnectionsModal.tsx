import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { generateBuilderId } from '../store/types';
import type { ApiAuthType, ApiConnection } from './types';
import {
  executeApiConnectionTest,
  extractJsonDotPaths,
  type ApiTestResult,
} from './apiConnectionUtils';

function createEmptyConnection(): ApiConnection {
  const now = new Date().toISOString();
  return {
    id: generateBuilderId('api'),
    name: 'Nova Conexão API',
    baseUrl: 'https://jsonplaceholder.typicode.com',
    description: '',
    authType: 'none',
    authHeaderName: 'X-API-Key',
    authQueryParamName: 'api_key',
    authValue: '',
    defaultHeaders: [],
    corsProxyUrl: '',
    createdAt: now,
    updatedAt: now,
  };
}

export const ApiConnectionsModal = () => {
  const {
    isApiConnectionsModalOpen,
    setIsApiConnectionsModalOpen,
    apiConnections,
    saveApiConnection,
    deleteApiConnection,
    showStudioToast,
  } = useBuilder();

  const [selectedId, setSelectedId] = useState<string | null>(
    apiConnections[0]?.id ?? null
  );
  const [draft, setDraft] = useState<ApiConnection>(() =>
    apiConnections[0] ? { ...apiConnections[0] } : createEmptyConnection()
  );
  const [showSecret, setShowSecret] = useState(false);

  // Mini Postman Tester State
  const [testMethod, setTestMethod] = useState<'GET' | 'POST'>('GET');
  const [testPath, setTestPath] = useState('/posts?_limit=3');
  const [testBody, setTestBody] = useState('{\n  "hello": "onyx"\n}');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ApiTestResult | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiConnectionsModalOpen) return;
    if (selectedId) {
      const found = apiConnections.find((c) => c.id === selectedId);
      if (found) {
        setDraft({ ...found, defaultHeaders: [...found.defaultHeaders] });
        return;
      }
    }
    if (apiConnections[0]) {
      setSelectedId(apiConnections[0].id);
      setDraft({
        ...apiConnections[0],
        defaultHeaders: [...apiConnections[0].defaultHeaders],
      });
    } else {
      setSelectedId(null);
      setDraft(createEmptyConnection());
    }
  }, [isApiConnectionsModalOpen, apiConnections, selectedId]);

  const dotPaths = useMemo(
    () =>
      testResult?.isJson
        ? extractJsonDotPaths(testResult.json, { maxDepth: 6, maxPaths: 200 })
        : [],
    [testResult]
  );

  const handleSelectConnection = (conn: ApiConnection) => {
    setSelectedId(conn.id);
    setDraft({ ...conn, defaultHeaders: [...conn.defaultHeaders] });
    setTestResult(null);
    setShowSecret(false);
  };

  const handleNewConnection = () => {
    const fresh = createEmptyConnection();
    setSelectedId(null);
    setDraft(fresh);
    setTestResult(null);
    setShowSecret(false);
  };

  const handleSave = () => {
    const now = new Date().toISOString();
    const cleaned: ApiConnection = {
      ...draft,
      name: draft.name.trim() || 'API Sem Nome',
      baseUrl: draft.baseUrl.trim(),
      defaultHeaders: draft.defaultHeaders.filter((h) => h.key.trim() !== ''),
      updatedAt: now,
      createdAt: draft.createdAt || now,
    };
    saveApiConnection(cleaned);
    setSelectedId(cleaned.id);
    setDraft(cleaned);
  };

  const handleRunTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await executeApiConnectionTest(draft, {
      relativePath: testPath,
      method: testMethod,
      bodyJson: testMethod === 'POST' ? testBody : undefined,
    });
    setTestResult(result);
    setIsTesting(false);
  };

  const handleCopyDotPath = (path: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(path);
    }
    setCopiedPath(path);
    showStudioToast?.(`Path "${path}" copiado!`);
    window.setTimeout(() => setCopiedPath(null), 1500);
  };

  return (
    <AnimatePresence>
      {isApiConnectionsModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[110]"
            onClick={() => setIsApiConnectionsModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-3 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[980px] sm:max-w-[95vw] sm:h-[84vh] rounded-2xl border shadow-2xl z-[111] flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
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
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    Central de APIs Externas ({apiConnections.length})
                  </h2>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Configure URL base, autenticação, headers padrão e teste endpoints ao vivo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsApiConnectionsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              {/* Left Sidebar: Saved Connections */}
              <div
                className="w-full md:w-64 border-b md:border-b-0 md:border-r p-3 overflow-y-auto studio-scrollbar flex flex-col gap-2 shrink-0 max-h-44 md:max-h-none"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <button
                  type="button"
                  onClick={handleNewConnection}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: 'var(--studio-primary)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Conexão API
                </button>

                {apiConnections.length === 0 ? (
                  <p
                    className="text-[11px] text-center py-6"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Nenhuma conexão salva ainda. Preencha ao lado e clique em Salvar.
                  </p>
                ) : (
                  apiConnections.map((conn) => {
                    const isSelected = conn.id === draft.id && selectedId === conn.id;
                    return (
                      <div
                        key={conn.id}
                        onClick={() => handleSelectConnection(conn)}
                        className="p-2.5 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-2"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--studio-accent-soft)'
                            : 'var(--studio-surface)',
                          borderColor: isSelected
                            ? 'var(--studio-accent)'
                            : 'var(--studio-border)',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {conn.name}
                          </p>
                          <p
                            className="text-[10px] font-mono truncate"
                            style={{ color: 'var(--studio-text-muted)' }}
                          >
                            {conn.baseUrl}
                          </p>
                          <span
                            className="inline-block mt-1 text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: 'var(--studio-surface-subtle)',
                              color: 'var(--studio-text-secondary)',
                            }}
                          >
                            Auth: {conn.authType}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteApiConnection(conn.id);
                          }}
                          className="p-1 rounded hover:bg-red-500/10 cursor-pointer shrink-0"
                          style={{ color: 'var(--studio-danger)' }}
                          title="Excluir conexão"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Right Main Pane: Connection Form + Mini Postman Tester */}
              <div className="flex-1 overflow-y-auto p-5 studio-scrollbar flex flex-col gap-5">
                {/* Connection Settings */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--studio-accent-text)' }}
                    >
                      Configuração da Conexão
                    </span>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--studio-primary)' }}
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Salvar Conexão</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                        Nome da Conexão
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        placeholder="Ex: ERP Estoque / Webhook n8n"
                        className="px-3 py-1.5 rounded-lg border text-xs"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium" style={{ color: 'var(--studio-text-secondary)' }}>
                        URL Base
                      </label>
                      <input
                        type="url"
                        value={draft.baseUrl}
                        onChange={(e) =>
                          setDraft({ ...draft, baseUrl: e.target.value })
                        }
                        placeholder="https://api.minhaloja.com/v1"
                        className="px-3 py-1.5 rounded-lg border text-xs font-mono"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Auth Config */}
                  <div
                    className="p-3 rounded-xl border flex flex-col gap-2.5"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <KeyRound
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--studio-accent)' }}
                        />
                        Autenticação
                      </span>
                      {draft.authType !== 'none' && (
                        <span
                          className="text-[10px]"
                          style={{ color: 'var(--studio-text-muted)' }}
                        >
                          Em apps SPA, prefira tokens públicos/somente-leitura.
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={draft.authType}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            authType: e.target.value as ApiAuthType,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border text-xs"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      >
                        <option value="none">Sem Autenticação</option>
                        <option value="bearer">Bearer Token</option>
                        <option value="api-key-header">API Key (Header)</option>
                        <option value="api-key-query">API Key (Query Param)</option>
                        <option value="basic">Basic Auth (user:pass)</option>
                      </select>

                      {draft.authType === 'api-key-header' && (
                        <input
                          type="text"
                          value={draft.authHeaderName ?? 'X-API-Key'}
                          onChange={(e) =>
                            setDraft({ ...draft, authHeaderName: e.target.value })
                          }
                          placeholder="Nome do Header (X-API-Key)"
                          className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        />
                      )}

                      {draft.authType === 'api-key-query' && (
                        <input
                          type="text"
                          value={draft.authQueryParamName ?? 'api_key'}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              authQueryParamName: e.target.value,
                            })
                          }
                          placeholder="Parametro (?api_key=...)"
                          className="px-2.5 py-1.5 rounded-lg border text-xs font-mono"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        />
                      )}

                      {draft.authType !== 'none' && (
                        <div className="relative flex items-center sm:col-span-2">
                          <input
                            type={showSecret ? 'text' : 'password'}
                            value={draft.authValue ?? ''}
                            onChange={(e) =>
                              setDraft({ ...draft, authValue: e.target.value })
                            }
                            placeholder={
                              draft.authType === 'basic'
                                ? 'usuario:senha'
                                : 'Cole o token / chave aqui...'
                            }
                            className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSecret((v) => !v)}
                            className="absolute right-2 p-1 cursor-pointer"
                            style={{ color: 'var(--studio-text-muted)' }}
                            title={showSecret ? 'Ocultar segredo' : 'Exibir segredo'}
                          >
                            {showSecret ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Default Headers */}
                    <div className="flex flex-col gap-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          Headers Padrão ({draft.defaultHeaders.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              defaultHeaders: [
                                ...draft.defaultHeaders,
                                { key: '', value: '' },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
                          style={{ color: 'var(--studio-accent-text)' }}
                        >
                          <Plus className="w-3 h-3" />
                          Adicionar Header
                        </button>
                      </div>
                      {draft.defaultHeaders.map((h, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={h.key}
                            onChange={(e) => {
                              const next = [...draft.defaultHeaders];
                              next[idx] = { ...h, key: e.target.value };
                              setDraft({ ...draft, defaultHeaders: next });
                            }}
                            placeholder="Header (ex: Accept)"
                            className="w-1/2 px-2 py-1 rounded border text-[11px] font-mono"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                          <input
                            type="text"
                            value={h.value}
                            onChange={(e) => {
                              const next = [...draft.defaultHeaders];
                              next[idx] = { ...h, value: e.target.value };
                              setDraft({ ...draft, defaultHeaders: next });
                            }}
                            placeholder="Valor (ex: application/json)"
                            className="w-1/2 px-2 py-1 rounded border text-[11px] font-mono"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                defaultHeaders: draft.defaultHeaders.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="p-1 cursor-pointer"
                            style={{ color: 'var(--studio-danger)' }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Optional CORS Proxy */}
                    <div className="flex flex-col gap-1">
                      <label
                        className="text-[10px] font-medium"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Proxy CORS Opcional (ex: https://meu-proxy.dev/?url=&#123;url&#125;)
                      </label>
                      <input
                        type="url"
                        value={draft.corsProxyUrl ?? ''}
                        onChange={(e) =>
                          setDraft({ ...draft, corsProxyUrl: e.target.value })
                        }
                        placeholder="Deixe vazio para requisição direta"
                        className="px-2.5 py-1 rounded-lg border text-[11px] font-mono"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Mini Postman Integrated Tester */}
                <div
                  className="pt-4 border-t flex flex-col gap-3"
                  style={{ borderColor: 'var(--studio-border)' }}
                >
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    Testador Integrado (Mini Postman)
                  </span>

                  <div className="flex items-center gap-2">
                    <select
                      value={testMethod}
                      onChange={(e) =>
                        setTestMethod(e.target.value as 'GET' | 'POST')
                      }
                      className="px-2.5 py-2 rounded-xl border text-xs font-bold font-mono"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                    <input
                      type="text"
                      value={testPath}
                      onChange={(e) => setTestPath(e.target.value)}
                      placeholder="/products?limit=5"
                      className="flex-1 px-3 py-2 rounded-xl border text-xs font-mono"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                    <button
                      type="button"
                      disabled={isTesting}
                      onClick={() => void handleRunTest()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                      style={{ backgroundColor: 'var(--studio-primary)' }}
                    >
                      {isTesting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Testar Conexão</span>
                    </button>
                  </div>

                  {testMethod === 'POST' && (
                    <textarea
                      rows={3}
                      value={testBody}
                      onChange={(e) => setTestBody(e.target.value)}
                      placeholder='{"key": "value"}'
                      className="w-full px-3 py-2 rounded-xl border text-xs font-mono"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  )}

                  {testResult && (
                    <div
                      className="p-3.5 rounded-xl border flex flex-col gap-3"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: testResult.ok
                          ? 'var(--studio-accent)'
                          : 'var(--studio-danger)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-full text-[11px] font-bold font-mono"
                            style={{
                              backgroundColor: testResult.ok
                                ? 'var(--studio-accent-soft)'
                                : 'var(--studio-danger-soft)',
                              color: testResult.ok
                                ? 'var(--studio-accent-text)'
                                : 'var(--studio-danger)',
                            }}
                          >
                            {testResult.status > 0
                              ? `HTTP ${testResult.status} ${testResult.statusText}`
                              : testResult.statusText}
                          </span>
                          <span
                            className="font-mono text-[11px]"
                            style={{ color: 'var(--studio-text-secondary)' }}
                          >
                            {testResult.latencyMs} ms
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-mono truncate max-w-sm"
                          style={{ color: 'var(--studio-text-muted)' }}
                        >
                          {testResult.resolvedUrl}
                        </span>
                      </div>

                      {testResult.corsHint && (
                        <div
                          className="p-2.5 rounded-lg border flex items-start gap-2 text-[11px]"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-danger)',
                            color: 'var(--studio-danger)',
                          }}
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{testResult.corsHint}</span>
                        </div>
                      )}

                      {dotPaths.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                          <span
                            className="text-[10px] font-semibold uppercase tracking-wider"
                            style={{ color: 'var(--studio-accent-text)' }}
                          >
                            Clique em um caminho para copiar o Dot-Path ({dotPaths.length})
                          </span>
                          <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1 studio-scrollbar">
                            {dotPaths.map((entry) => {
                              const isJustCopied = copiedPath === entry.path;
                              return (
                                <button
                                  key={entry.path}
                                  type="button"
                                  onClick={() => handleCopyDotPath(entry.path)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-mono cursor-pointer transition-colors hover:opacity-85"
                                  style={{
                                    backgroundColor: isJustCopied
                                      ? 'var(--studio-accent-soft)'
                                      : 'var(--studio-surface)',
                                    borderColor: isJustCopied
                                      ? 'var(--studio-accent)'
                                      : 'var(--studio-border)',
                                    color: 'var(--studio-text-primary)',
                                  }}
                                  title={`${entry.path} = ${entry.preview}`}
                                >
                                  <span>{entry.path}</span>
                                  <span style={{ color: 'var(--studio-text-muted)' }}>
                                    ({entry.preview})
                                  </span>
                                  {isJustCopied ? (
                                    <Check className="w-2.5 h-2.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-2.5 h-2.5 opacity-50" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {testResult.rawText && (
                        <pre
                          className="p-3 rounded-lg border text-[11px] font-mono overflow-x-auto max-h-56 studio-scrollbar"
                          style={{
                            backgroundColor: 'var(--studio-surface)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          {testResult.isJson
                            ? JSON.stringify(testResult.json, null, 2)
                            : testResult.rawText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
