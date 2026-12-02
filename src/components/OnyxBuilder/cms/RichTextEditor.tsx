import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import { sanitizeRichTextHtml } from './richTextUtils';

export interface RichTextEditorProps {
  value: string;
  editorKey: string;
  onChange: (nextHtml: string) => void;
  onRequestImage?: (onPick: (url: string, alt: string) => void) => void;
}

export const RichTextEditor = ({
  value,
  editorKey,
  onChange,
  onRequestImage,
}: RichTextEditorProps) => {
  const [mode, setMode] = useState<'visual' | 'code'>('visual');
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrlDraft, setLinkUrlDraft] = useState('https://');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  // Sync contentEditable DOM ONLY when switching item/field (editorKey) or switching to visual mode,
  // never on every keystroke so cursor position stays rock-solid in React 19.
  useEffect(() => {
    if (mode !== 'visual' || !editorRef.current) return;
    const sanitized = sanitizeRichTextHtml(value);
    if (editorRef.current.innerHTML !== sanitized) {
      editorRef.current.innerHTML = sanitized;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorKey, mode]);

  const captureSelectionRange = () => {
    if (typeof window === 'undefined' || !editorRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelectionRange = () => {
    if (typeof window === 'undefined' || !editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection) return;
    if (
      savedRangeRef.current &&
      editorRef.current.contains(savedRangeRef.current.commonAncestorContainer)
    ) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
  };

  const emitVisualHtml = () => {
    if (!editorRef.current) return;
    onChange(sanitizeRichTextHtml(editorRef.current.innerHTML));
  };

  const execFormatCommand = (command: string, commandValue?: string) => {
    restoreSelectionRange();
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      // Ignore unsupported commands in non-DOM test runtimes
    }
    captureSelectionRange();
    emitVisualHtml();
  };

  const insertHtmlAtCursor = (htmlSnippet: string) => {
    if (!editorRef.current) return;
    const selection = typeof window !== 'undefined' ? window.getSelection() : null;
    if (
      savedRangeRef.current &&
      editorRef.current.contains(savedRangeRef.current.commonAncestorContainer) &&
      selection
    ) {
      editorRef.current.focus();
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = htmlSnippet;
      const frag = document.createDocumentFragment();
      let lastNode: Node | null = null;
      while (temp.firstChild) {
        lastNode = temp.firstChild;
        frag.appendChild(lastNode);
      }
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        savedRangeRef.current = range.cloneRange();
      }
    } else {
      editorRef.current.insertAdjacentHTML('beforeend', htmlSnippet);
    }
    emitVisualHtml();
  };

  const handleInsertImageClick = () => {
    captureSelectionRange();
    if (onRequestImage) {
      onRequestImage((url, alt) => {
        const safeUrl = url.replace(/"/g, '&quot;');
        const safeAlt = (alt || 'Imagem').replace(/"/g, '&quot;');
        insertHtmlAtCursor(
          `<figure><img src="${safeUrl}" alt="${safeAlt}" /></figure><p><br /></p>`
        );
      });
    }
  };

  const handleConfirmLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrlDraft.trim();
    if (!trimmed) {
      setLinkPopoverOpen(false);
      return;
    }
    const safeHref = /^https?:\/\/|^\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    execFormatCommand('createLink', safeHref);
    setLinkPopoverOpen(false);
    setLinkUrlDraft('https://');
  };

  const toggleMode = (nextMode: 'visual' | 'code') => {
    if (nextMode === mode) return;
    if (mode === 'code') {
      onChange(sanitizeRichTextHtml(value));
    } else if (editorRef.current) {
      onChange(sanitizeRichTextHtml(editorRef.current.innerHTML));
    }
    setMode(nextMode);
  };

  const toolbarBtnClass =
    'p-1.5 rounded-md hover:bg-black/5 transition-colors cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold';

  return (
    <div
      className="rounded-xl border overflow-hidden flex flex-col"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
      }}
    >
      {/* Toolbar */}
      <div
        className="px-2.5 py-2 border-b flex flex-wrap items-center justify-between gap-1.5"
        style={{
          backgroundColor: 'var(--studio-surface-subtle)',
          borderColor: 'var(--studio-border)',
        }}
      >
        <div className="flex flex-wrap items-center gap-0.5">
          {mode === 'visual' ? (
            <>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('formatBlock', 'h2');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Título H2"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('formatBlock', 'h3');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Subtítulo H3"
              >
                <Heading3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('bold');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Negrito"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('italic');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Itálico"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('insertUnorderedList');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Lista com marcadores"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('insertOrderedList');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Lista numerada"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('formatBlock', 'blockquote');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Citação"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  captureSelectionRange();
                  setLinkPopoverOpen((prev) => !prev);
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Inserir Link"
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  execFormatCommand('formatBlock', 'pre');
                }}
                className={toolbarBtnClass}
                style={{ color: 'var(--studio-text-primary)' }}
                title="Bloco de Código"
              >
                <Code2 className="w-3.5 h-3.5" />
              </button>
              {onRequestImage && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleInsertImageClick();
                  }}
                  className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }}
                  title="Inserir imagem da Biblioteca de Mídia"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Imagem</span>
                </button>
              )}
            </>
          ) : (
            <span
              className="text-[11px] font-mono px-1.5"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Modo Código (HTML / Markdown)
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-0.5 p-0.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <button
            type="button"
            onClick={() => toggleMode('visual')}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
            style={
              mode === 'visual'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Eye className="w-3 h-3" />
            Visual
          </button>
          <button
            type="button"
            onClick={() => toggleMode('code')}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
            style={
              mode === 'code'
                ? {
                    backgroundColor: 'var(--studio-accent-soft)',
                    color: 'var(--studio-accent-text)',
                  }
                : { color: 'var(--studio-text-secondary)' }
            }
          >
            <Code2 className="w-3 h-3" />
            HTML / MD
          </button>
        </div>
      </div>

      {/* Inline Link Input Bar */}
      {linkPopoverOpen && mode === 'visual' && (
        <form
          onSubmit={handleConfirmLink}
          className="px-3 py-2 border-b flex items-center gap-2"
          style={{
            backgroundColor: 'var(--studio-surface-subtle)',
            borderColor: 'var(--studio-border)',
          }}
        >
          <input
            type="text"
            value={linkUrlDraft}
            onChange={(e) => setLinkUrlDraft(e.target.value)}
            placeholder="https://... ou /rota"
            className="flex-1 px-2 py-1 rounded border text-xs"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
            }}
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            Aplicar
          </button>
          <button
            type="button"
            onClick={() => setLinkPopoverOpen(false)}
            className="px-2 py-1 rounded border text-xs cursor-pointer"
            style={{ borderColor: 'var(--studio-border)' }}
          >
            Cancelar
          </button>
        </form>
      )}

      {/* Body */}
      {mode === 'visual' ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitVisualHtml}
          onKeyUp={captureSelectionRange}
          onMouseUp={captureSelectionRange}
          onBlur={() => {
            captureSelectionRange();
            emitVisualHtml();
          }}
          className="min-h-[210px] max-h-[360px] overflow-y-auto studio-scrollbar p-3.5 text-xs leading-relaxed focus:outline-none [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[#16A34A] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:my-2 [&_pre]:p-2.5 [&_pre]:rounded-lg [&_pre]:bg-black/10 [&_pre]:font-mono [&_pre]:text-[11px] [&_pre]:my-2 [&_a]:text-[#16A34A] [&_a]:underline [&_img]:max-h-48 [&_img]:rounded-lg [&_img]:my-2"
          style={{ color: 'var(--studio-text-primary)' }}
        />
      ) : (
        <textarea
          rows={10}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Escreva HTML limpo ou Markdown..."
          className="w-full p-3 text-xs font-mono leading-relaxed focus:outline-none resize-y"
          style={{
            backgroundColor: 'var(--studio-surface)',
            color: 'var(--studio-text-primary)',
          }}
        />
      )}
    </div>
  );
};
