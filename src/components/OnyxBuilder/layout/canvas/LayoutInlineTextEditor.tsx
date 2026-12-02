import React, { useEffect, useState } from 'react';
import type { AtomicElement } from '../layoutTypes';

interface LayoutInlineTextEditorProps {
  element: AtomicElement;
  onCommit: (next: Partial<AtomicElement>) => void;
  onCancel: () => void;
}

export const LayoutInlineTextEditor = ({
  element,
  onCommit,
  onCancel,
}: LayoutInlineTextEditorProps) => {
  const initial =
    element.type === 'button'
      ? element.label
      : element.type === 'heading' || element.type === 'paragraph'
        ? element.text
        : '';
  const [value, setValue] = useState(initial);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const commit = () => {
    if (element.type === 'button') {
      onCommit({ label: value } as Partial<AtomicElement>);
    } else if (element.type === 'heading' || element.type === 'paragraph') {
      onCommit({ text: value } as Partial<AtomicElement>);
    }
  };

  return (
    <div
      data-inline-ignore="true"
      data-builder-ui="true"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-xl border shadow-xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--studio-surface, #fff)',
          borderColor: 'var(--studio-border, #e4e4e7)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Editar texto do layout"
      >
        <p className="text-xs font-semibold" style={{ color: 'var(--studio-text-primary)' }}>
          Edição inline
        </p>
        {element.type === 'paragraph' ? (
          <textarea
            className="w-full min-h-[120px] rounded-lg border px-3 py-2 text-sm"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
        ) : (
          <input
            className="w-full rounded-lg border px-3 py-2 text-sm"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg text-xs border"
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
            style={{ backgroundColor: '#16A34A' }}
            onClick={commit}
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};