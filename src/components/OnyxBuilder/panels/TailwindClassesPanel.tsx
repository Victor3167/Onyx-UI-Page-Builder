import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Plus,
  X,
} from 'lucide-react';
import { sanitizeCustomClasses } from '../utils/sectionStyling';

interface TailwindClassesPanelProps {
  generatedClasses: string[];
  customClasses?: string[];
  onAddClass: (rawToken: string) => void;
  onRemoveCustomClass: (token: string) => void;
  defaultOpen?: boolean;
}

export const TailwindClassesPanel = ({
  generatedClasses,
  customClasses = [],
  onAddClass,
  onRemoveCustomClass,
  defaultOpen = false,
}: TailwindClassesPanelProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [inputValue, setInputValue] = useState('');
  const [copied, setCopied] = useState(false);

  const sanitizedCustom = sanitizeCustomClasses(customClasses);
  const customSet = new Set(sanitizedCustom);
  const generatedOnly = generatedClasses.filter((cls) => !customSet.has(cls));

  const submitTokens = () => {
    const parts = inputValue
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    for (const part of parts) {
      onAddClass(part);
    }
    setInputValue('');
  };

  const handleCopyAll = async () => {
    const joined = [...generatedOnly, ...sanitizedCustom].join(' ');
    if (!joined) return;
    try {
      await navigator.clipboard.writeText(joined);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 text-left flex-1 cursor-pointer"
        >
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <Code2 className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--studio-accent-text)' }}
          >
            Classes Tailwind ({generatedOnly.length + sanitizedCustom.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyAll()}
          className="p-1 rounded hover:bg-black/5 cursor-pointer"
          style={{ color: 'var(--studio-text-secondary)' }}
          title="Copiar todas as classes"
        >
          {copied ? (
            <Check className="w-3 h-3 text-emerald-500" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
        </button>
      </div>

      {isOpen && (
        <div
          className="p-3 border-t flex flex-col gap-2.5"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitTokens();
                }
              }}
              placeholder="Ex: backdrop-blur-md hover:scale-[1.02]"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs font-mono"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            />
            <button
              type="button"
              onClick={submitTokens}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer shrink-0"
              style={{ backgroundColor: 'var(--studio-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {sanitizedCustom.length > 0 && (
            <div className="flex flex-col gap-1">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Classes Customizadas (preservadas)
              </span>
              <div className="flex flex-wrap gap-1">
                {sanitizedCustom.map((cls) => (
                  <span
                    key={cls}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono"
                    style={{
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }}
                  >
                    <span>{cls}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomClass(cls)}
                      className="hover:opacity-75 cursor-pointer"
                      aria-label={`Remover classe ${cls}`}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {generatedOnly.length > 0 && (
            <div className="flex flex-col gap-1">
              <span
                className="text-[10px] font-medium"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Classes Geradas pelos Controles
              </span>
              <div className="flex flex-wrap gap-1">
                {generatedOnly.map((cls) => (
                  <span
                    key={cls}
                    className="px-1.5 py-0.5 rounded border text-[10px] font-mono"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-secondary)',
                    }}
                  >
                    {cls}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
