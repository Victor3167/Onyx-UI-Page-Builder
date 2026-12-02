const RECURSIVE_AT_RULES = new Set([
  '@media',
  '@supports',
  '@container',
  '@layer',
  '@scope',
  '@document',
]);

const VERBATIM_AT_RULES = new Set([
  '@keyframes',
  '@-webkit-keyframes',
  '@-moz-keyframes',
  '@font-face',
  '@property',
  '@page',
  '@counter-style',
  '@font-palette-values',
]);

function stripCssComments(input: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = input.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 2;
      continue;
    }
    out += ch;
    i += 1;
  }

  return out;
}

function splitSelectorsRespectingParens(selectorList: string): string[] {
  const parts: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i];
    if (inSingle) {
      current += ch;
      if (ch === '\\' && i + 1 < selectorList.length) {
        i += 1;
        current += selectorList[i];
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      current += ch;
      if (ch === '\\' && i + 1 < selectorList.length) {
        i += 1;
        current += selectorList[i];
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      current += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      current += ch;
      continue;
    }
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);

    if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = '';
      continue;
    }
    current += ch;
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function rewriteSingleSelector(rawSelector: string, scopeSelector: string): string {
  const sel = rawSelector.trim();
  if (!sel) return sel;
  if (sel.startsWith(scopeSelector)) return sel;

  // Handle html / body / :root selectors safely
  if (/^(?:html|body|:root)$/i.test(sel)) {
    return scopeSelector;
  }
  if (/^html(?:\s*>?\s*|\s+)body(?=$|[\s.:[#>,+~])/i.test(sel)) {
    const rest = sel.replace(/^html(?:\s*>?\s*|\s+)body/i, '');
    return `${scopeSelector}${rest}`;
  }
  if (/^(?:html|body|:root)(?=$|[\s.:[#>,+~])/i.test(sel)) {
    const rest = sel.replace(/^(?:html|body|:root)/i, '');
    return `${scopeSelector}${rest}`;
  }

  return `${scopeSelector} ${sel}`;
}

function scopeSelectorList(prelude: string, scopeSelector: string): string {
  const selectors = splitSelectorsRespectingParens(prelude);
  return selectors
    .map((sel) => rewriteSingleSelector(sel, scopeSelector))
    .join(', ');
}

function findMatchingBrace(input: string, openIdx: number): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = openIdx; i < input.length; i += 1) {
    const ch = input[i];
    if (inSingle) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }

  return input.length - 1;
}

function scopeCssBlock(css: string, scopeSelector: string): string {
  const output: string[] = [];
  let i = 0;
  const len = css.length;

  while (i < len) {
    // Skip leading whitespace
    while (i < len && /\s/.test(css[i])) {
      i += 1;
    }
    if (i >= len) break;

    // Scan prelude until '{' or ';' (respecting quotes/parens)
    let prelude = '';
    let inSingle = false;
    let inDouble = false;
    let parenDepth = 0;
    let delimiter: '{' | ';' | null = null;

    while (i < len) {
      const ch = css[i];
      if (inSingle) {
        prelude += ch;
        if (ch === '\\' && i + 1 < len) {
          i += 1;
          prelude += css[i];
        } else if (ch === "'") {
          inSingle = false;
        }
        i += 1;
        continue;
      }
      if (inDouble) {
        prelude += ch;
        if (ch === '\\' && i + 1 < len) {
          i += 1;
          prelude += css[i];
        } else if (ch === '"') {
          inDouble = false;
        }
        i += 1;
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        prelude += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        prelude += ch;
        i += 1;
        continue;
      }
      if (ch === '(') parenDepth += 1;
      else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

      if (parenDepth === 0 && (ch === '{' || ch === ';')) {
        delimiter = ch;
        break;
      }
      prelude += ch;
      i += 1;
    }

    const cleanPrelude = prelude.trim();
    if (!delimiter) break;

    if (delimiter === ';') {
      if (cleanPrelude) {
        output.push(`${cleanPrelude};`);
      }
      i += 1;
      continue;
    }

    // delimiter === '{'
    const closeIdx = findMatchingBrace(css, i);
    const body = css.slice(i + 1, closeIdx);
    i = closeIdx + 1;

    if (!cleanPrelude) continue;

    if (cleanPrelude.startsWith('@')) {
      const atName = cleanPrelude.split(/[\s(]/)[0]?.toLowerCase() ?? '';
      if (VERBATIM_AT_RULES.has(atName)) {
        output.push(`${cleanPrelude} { ${body.trim()} }`);
      } else if (RECURSIVE_AT_RULES.has(atName)) {
        const scopedInner = scopeCssBlock(body, scopeSelector);
        output.push(`${cleanPrelude} {\n${scopedInner}\n}`);
      } else {
        output.push(`${cleanPrelude} { ${body.trim()} }`);
      }
    } else {
      const scopedPrelude = scopeSelectorList(cleanPrelude, scopeSelector);
      output.push(`${scopedPrelude} { ${body.trim()} }`);
    }
  }

  return output.join('\n');
}

/**
 * Safely scopes arbitrary author CSS to `scopeSelector` (default `.onyx-page-canvas`)
 * without breaking `@keyframes`, `@font-face`, `@media`, or `@supports` blocks.
 */
export function scopeCustomCssToCanvas(
  rawCss: string,
  scopeSelector = '.onyx-page-canvas'
): string {
  if (!rawCss || typeof rawCss !== 'string') return '';
  const noComments = stripCssComments(rawCss).trim();
  if (!noComments) return '';
  return scopeCssBlock(noComments, scopeSelector);
}

/**
 * Parses HTML snippets (`<script>`, `<link>`, `<style>`, `<meta>`) and appends real DOM nodes
 * into `head` or `body` so inline/external `<script>` tags execute properly in Standalone Preview.
 * Returns a cleanup function that removes every injected node.
 */
export function injectCustomHtmlScripts(
  htmlCode: string,
  target: 'head' | 'body',
  markerId: string
): () => void {
  if (
    typeof document === 'undefined' ||
    !htmlCode ||
    !htmlCode.trim()
  ) {
    return () => {};
  }

  const mountTarget = target === 'head' ? document.head : document.body;
  if (!mountTarget) return () => {};

  // Remove any stale nodes from previous run of same markerId
  document
    .querySelectorAll(`[data-onyx-custom-script="${markerId}"]`)
    .forEach((node) => node.remove());

  const template = document.createElement('template');
  template.innerHTML = htmlCode;
  const createdNodes: HTMLElement[] = [];

  for (const child of Array.from(template.content.children)) {
    const tagName = child.tagName.toLowerCase();
    if (tagName === 'script') {
      const scriptEl = document.createElement('script');
      for (const attr of Array.from(child.attributes)) {
        scriptEl.setAttribute(attr.name, attr.value);
      }
      if (child.textContent) {
        scriptEl.textContent = child.textContent;
      }
      scriptEl.setAttribute('data-onyx-custom-script', markerId);
      mountTarget.appendChild(scriptEl);
      createdNodes.push(scriptEl);
    } else if (
      tagName === 'link' ||
      tagName === 'style' ||
      tagName === 'meta'
    ) {
      const clone = document.createElement(tagName);
      for (const attr of Array.from(child.attributes)) {
        clone.setAttribute(attr.name, attr.value);
      }
      if (child.textContent) {
        clone.textContent = child.textContent;
      }
      clone.setAttribute('data-onyx-custom-script', markerId);
      mountTarget.appendChild(clone);
      createdNodes.push(clone);
    }
  }

  return () => {
    for (const node of createdNodes) {
      node.remove();
    }
  };
}
