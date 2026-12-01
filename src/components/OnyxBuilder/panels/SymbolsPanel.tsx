import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  GripVertical,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useBuilder } from '../store/BuilderContext';
import { getBlockSchema } from '../registry/blockRegistry';

export const SymbolsPanel = () => {
  const {
    symbols,
    blocks,
    insertSymbol,
    renameSymbol,
    deleteSymbol,
  } = useBuilder();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const handleDragStart = (e: React.DragEvent, symbolId: string) => {
    e.dataTransfer.setData('application/x-onyx-symbol', symbolId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  if (symbols.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
          style={{
            backgroundColor: 'var(--studio-accent-soft)',
            color: 'var(--studio-accent-text)',
          }}
        >
          <Bookmark className="w-5 h-5" />
        </div>
        <p className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Nenhum símbolo salvo
        </p>
        <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--studio-text-secondary)' }}>
          Selecione qualquer bloco no canvas e clique no ícone de salvar símbolo na barra flutuante para reutilizá-lo em instâncias vinculadas.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className="px-2.5 py-2 rounded-lg border text-[11px] flex items-center gap-2"
        style={{
          backgroundColor: 'var(--studio-accent-soft)',
          borderColor: 'var(--studio-accent)',
          color: 'var(--studio-accent-text)',
        }}
      >
        <Link2 className="w-3.5 h-3.5 shrink-0" />
        <span>Instâncias vinculadas sincronizam edições automaticamente.</span>
      </div>

      {symbols.map((symbol) => {
        const schema = getBlockSchema(symbol.type);
        const instanceCount = blocks.filter((b) => b.symbolId === symbol.id).length;
        const isEditing = editingId === symbol.id;

        return (
          <div
            key={symbol.id}
            draggable={!isEditing}
            onDragStart={(e) => handleDragStart(e, symbol.id)}
            className="group p-3 rounded-xl border transition-all cursor-grab active:cursor-grabbing"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div
                  className="p-1.5 rounded-lg shrink-0"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </div>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={draftName}
                        autoFocus
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            renameSymbol(symbol.id, draftName);
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="w-full px-2 py-1 text-xs rounded border focus:outline-none"
                        style={{
                          backgroundColor: 'var(--studio-surface-subtle)',
                          borderColor: 'var(--studio-accent)',
                          color: 'var(--studio-text-primary)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          renameSymbol(symbol.id, draftName);
                          setEditingId(null);
                        }}
                        className="p-1 rounded cursor-pointer"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1 rounded cursor-pointer"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--studio-text-primary)' }}
                      >
                        {symbol.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className="text-[10px]"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          {schema.label}
                        </span>
                        <span className="text-[10px]" style={{ color: 'var(--studio-text-muted)' }}>
                          ·
                        </span>
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: 'var(--studio-accent-text)' }}
                        >
                          {instanceCount} na página
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {!isEditing && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(symbol.id);
                      setDraftName(symbol.name);
                    }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ color: 'var(--studio-text-secondary)' }}
                    title="Renomear símbolo"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSymbol(symbol.id)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ color: 'var(--studio-danger)' }}
                    title="Excluir símbolo (desvincula instâncias)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => insertSymbol(symbol.id)}
              className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-surface-subtle)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
            >
              <Plus className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
              <span>Inserir instância vinculada</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
