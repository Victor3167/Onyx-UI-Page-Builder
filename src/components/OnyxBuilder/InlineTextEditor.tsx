import React, { useEffect, useRef, useState } from 'react';
import type { BlockSchemaDefinition } from './registry/schemaTypes';

export interface InlineEditSession {
  fieldKey: string;
  arrayPropKey?: string;
  arrayIndex?: number;
  arraySubKey?: string;
  multiline: boolean;
  initialValue: string;
  rect: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
  computedStyle: {
    fontSize: string;
    fontWeight: string;
    fontFamily: string;
    lineHeight: string;
    textAlign: 'left' | 'center' | 'right' | 'justify';
    color: string;
    letterSpacing: string;
  };
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function pickNearestTextElement(
  target: HTMLElement,
  root: HTMLElement
): HTMLElement | null {
  let current: HTMLElement | null = target;
  while (current && current !== root) {
    if (current.dataset.inlineIgnore === 'true') return null;
    const tag = current.tagName.toLowerCase();
    if (
      tag === 'h1' ||
      tag === 'h2' ||
      tag === 'h3' ||
      tag === 'h4' ||
      tag === 'p' ||
      tag === 'button' ||
      tag === 'a' ||
      tag === 'span'
    ) {
      const text = normalizeText(current.textContent || '');
      if (text.length > 0) return current;
    }
    current = current.parentElement;
  }
  return null;
}

export function resolveInlineEditOrFallback(
  e: React.MouseEvent<HTMLElement>,
  wrapperEl: HTMLElement,
  schema: BlockSchemaDefinition,
  props: Record<string, unknown>,
  scale: number
):
  | { kind: 'inline'; session: InlineEditSession }
  | { kind: 'fallback'; fieldKey: string } {
  const rawTarget = e.target as HTMLElement | null;
  const textEl = rawTarget ? pickNearestTextElement(rawTarget, wrapperEl) : null;
  const clickedText = textEl ? normalizeText(textEl.textContent || '') : '';

  const inlineFields = schema.fields.filter(
    (f) => (f.type === 'text' || f.type === 'textarea') && f.inlineEditable
  );

  // 1. Try exact match against top-level inlineEditable fields
  if (clickedText && textEl) {
    const matches = inlineFields.filter((f) => {
      const val = props[f.key];
      return typeof val === 'string' && normalizeText(val) === clickedText;
    });

    if (matches.length === 1) {
      const matched = matches[0];
      const wrapperRect = wrapperEl.getBoundingClientRect();
      const elRect = textEl.getBoundingClientRect();
      const style = window.getComputedStyle(textEl);
      const safeScale = scale > 0 ? scale : 1;

      const textAlign =
        style.textAlign === 'center' ||
        style.textAlign === 'right' ||
        style.textAlign === 'justify'
          ? style.textAlign
          : 'left';

      return {
        kind: 'inline',
        session: {
          fieldKey: matched.key,
          multiline: matched.type === 'textarea',
          initialValue: String(props[matched.key] ?? ''),
          rect: {
            top: (elRect.top - wrapperRect.top) / safeScale,
            left: (elRect.left - wrapperRect.left) / safeScale,
            width: Math.max(120, elRect.width / safeScale),
            height: Math.max(32, elRect.height / safeScale),
          },
          computedStyle: {
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            fontFamily: style.fontFamily,
            lineHeight: style.lineHeight,
            textAlign,
            color: style.color,
            letterSpacing: style.letterSpacing,
          },
        },
      };
    }

    // 2. Try unique match inside array items (e.g. product name, feature title, testimonial text)
    if (schema.childrenConfig) {
      const propKey = schema.childrenConfig.propKey;
      const arr = props[propKey];
      if (Array.isArray(arr)) {
        const arrayMatches: Array<{ index: number; subKey?: string; rawValue: string }> = [];
        arr.forEach((item, index) => {
          if (typeof item === 'string' && normalizeText(item) === clickedText) {
            arrayMatches.push({ index, rawValue: item });
          } else if (typeof item === 'object' && item !== null) {
            const rec = item as Record<string, unknown>;
            for (const [subKey, subVal] of Object.entries(rec)) {
              if (
                subKey !== 'id' &&
                subKey !== 'imageUrl' &&
                subKey !== 'avatarUrl' &&
                subKey !== 'logoUrl' &&
                typeof subVal === 'string' &&
                normalizeText(subVal) === clickedText
              ) {
                arrayMatches.push({ index, subKey, rawValue: subVal });
              }
            }
          }
        });

        if (arrayMatches.length === 1) {
          const hit = arrayMatches[0];
          const wrapperRect = wrapperEl.getBoundingClientRect();
          const elRect = textEl.getBoundingClientRect();
          const style = window.getComputedStyle(textEl);
          const safeScale = scale > 0 ? scale : 1;
          const textAlign =
            style.textAlign === 'center' ||
            style.textAlign === 'right' ||
            style.textAlign === 'justify'
              ? style.textAlign
              : 'left';

          return {
            kind: 'inline',
            session: {
              fieldKey: propKey,
              arrayPropKey: propKey,
              arrayIndex: hit.index,
              arraySubKey: hit.subKey,
              multiline: hit.rawValue.length > 55,
              initialValue: hit.rawValue,
              rect: {
                top: (elRect.top - wrapperRect.top) / safeScale,
                left: (elRect.left - wrapperRect.left) / safeScale,
                width: Math.max(120, elRect.width / safeScale),
                height: Math.max(32, elRect.height / safeScale),
              },
              computedStyle: {
                fontSize: style.fontSize,
                fontWeight: style.fontWeight,
                fontFamily: style.fontFamily,
                lineHeight: style.lineHeight,
                textAlign,
                color: style.color,
                letterSpacing: style.letterSpacing,
              },
            },
          };
        }
      }
    }
  }

  // 3. Fallback: pick closest field by clicked tag heuristic -> Inspector focus
  const tag = textEl?.tagName.toLowerCase() ?? '';
  const contentFields = schema.fields.filter((f) => f.tab === 'content');
  let bestFieldKey = contentFields[0]?.key ?? schema.fields[0]?.key ?? 'title';

  if (tag === 'h1' || tag === 'h2') {
    const found = contentFields.find((f) =>
      ['title', 'headline', 'label'].includes(f.key)
    );
    if (found) bestFieldKey = found.key;
  } else if (tag === 'p') {
    const found = contentFields.find((f) =>
      ['description', 'subtitle'].includes(f.key)
    );
    if (found) bestFieldKey = found.key;
  } else if (tag === 'button' || tag === 'a') {
    const found = contentFields.find((f) => f.key === 'buttonText');
    if (found) bestFieldKey = found.key;
  } else if (tag === 'h3' && schema.childrenConfig) {
    bestFieldKey = schema.childrenConfig.propKey;
  }

  return { kind: 'fallback', fieldKey: bestFieldKey };
}

interface InlineTextEditorProps {
  session: InlineEditSession;
  onCommit: (nextValue: string) => void;
  onCancel: () => void;
}

export const InlineTextEditor = ({
  session,
  onCommit,
  onCancel,
}: InlineTextEditorProps) => {
  const [value, setValue] = useState(session.initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const closedRef = useRef(false);

  useEffect(() => {
    const el = session.multiline ? textareaRef.current : inputRef.current;
    if (el) {
      el.focus();
      el.select();
    }
  }, [session.multiline]);

  const commit = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    onCommit(value);
  };

  const cancel = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    onCancel();
  };

  const sharedStyle: React.CSSProperties = {
    top: Math.max(4, session.rect.top - 4),
    left: Math.max(4, session.rect.left - 6),
    width: Math.max(180, session.rect.width + 16),
    minHeight: session.rect.height + 8,
    fontSize: session.computedStyle.fontSize,
    fontWeight: session.computedStyle.fontWeight,
    fontFamily: session.computedStyle.fontFamily,
    lineHeight: session.computedStyle.lineHeight,
    textAlign: session.computedStyle.textAlign,
    letterSpacing: session.computedStyle.letterSpacing,
    color: '#111827',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: '#16A34A',
  };

  return (
    <div
      data-inline-ignore="true"
      data-builder-ui="true"
      className="absolute z-[70]"
      style={{
        top: sharedStyle.top,
        left: sharedStyle.left,
        width: sharedStyle.width,
      }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div
        className="text-[10px] font-semibold px-2 py-0.5 rounded-t-md inline-flex items-center gap-1.5 shadow-sm"
        style={{
          backgroundColor: '#16A34A',
          color: '#FFFFFF',
          transform: 'translateY(-100%)',
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        <span>Editando inline</span>
        <span className="opacity-80">· Enter/Sair salva · Esc cancela</span>
      </div>

      {session.multiline ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              cancel();
            } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              commit();
            }
          }}
          rows={Math.max(2, Math.min(6, Math.ceil(value.length / 42)))}
          className="w-full px-2 py-1 rounded-lg border-2 shadow-xl focus:outline-none resize-y"
          style={sharedStyle}
        />
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              cancel();
            }
          }}
          className="w-full px-2 py-1 rounded-lg border-2 shadow-xl focus:outline-none"
          style={sharedStyle}
        />
      )}
    </div>
  );
};
