/**
 * Pure, dependency-free LaTeX / MathJax delimiter parser for GRIT CBT.
 * Splits mixed prose + chemistry/math strings into safe typed segments:
 *   - 'text': plain text (passed to escaped chemical-formula formatter)
 *   - 'inline-math': $...$, \(...\), or standalone \ce{...} / \pu{...}
 *   - 'display-math': $$...$$ or \[...\]
 */

export type LatexSegmentType = 'text' | 'inline-math' | 'display-math';

export interface LatexSegment {
  type: LatexSegmentType;
  value: string;
}

const FAST_CHECK_RE = /(\$\$|\\\[|\\\]|\\\(|\\\)|\\ce\{|\\pu\{|\$[^$\s])/;

/** Quick check to skip MathJax completely for plain-text and currency strings. */
export function hasLatexSyntax(raw: string | null | undefined): boolean {
  if (!raw || !FAST_CHECK_RE.test(raw)) return false;
  if (/(\$\$|\\\[|\\\(|\\ce\{|\\pu\{)/.test(raw)) return true;
  return parseLatexSegments(raw, true).some((seg) => seg.type !== 'text');
}

/** Find matching closing brace index for a '{' at openIdx, respecting escapes. */
function findMatchingBrace(input: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Heuristic to avoid mistaking currency amounts like "$5 and $10" for math. */
function isLikelyCurrencyOpen(input: string, openIdx: number, closeIdx: number): boolean {
  const inner = input.slice(openIdx + 1, closeIdx);
  if (!inner) return true;
  // Leading or trailing whitespace directly inside single $...$ is never valid TeX math convention
  if (/^\s|\s$/.test(inner)) return true;
  // If inner starts with a digit and contains words separated by spaces (e.g. "5 and ") without math operators
  if (/^\d/.test(inner) && /\s[a-zA-Z]{2,}/.test(inner) && !/[\\^_={}+\-*/<>]/.test(inner)) {
    return true;
  }
  return false;
}

function pushText(out: LatexSegment[], text: string): void {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.type === 'text') {
    last.value += text;
  } else {
    out.push({ type: 'text', value: text });
  }
}

/**
 * Parses a string into alternating text, inline-math, and display-math segments.
 * Preserves escaped dollar signs (\$ -> $) inside plain text.
 */
export function parseLatexSegments(
  raw: string | null | undefined,
  skipFastCheck = false
): LatexSegment[] {
  const input = String(raw == null ? '' : raw);
  if (!input) return [];
  if (!skipFastCheck && !FAST_CHECK_RE.test(input)) {
    return [{ type: 'text', value: input }];
  }

  const segments: LatexSegment[] = [];
  let i = 0;

  while (i < input.length) {
    // Escaped dollar sign: \$ -> literal $
    if (input[i] === '\\' && input[i + 1] === '$') {
      pushText(segments, '$');
      i += 2;
      continue;
    }

    // Display math: $$ ... $$
    if (input[i] === '$' && input[i + 1] === '$') {
      const closeIdx = input.indexOf('$$', i + 2);
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr) {
          segments.push({ type: 'display-math', value: expr });
        }
        i = closeIdx + 2;
        continue;
      }
      pushText(segments, '$$');
      i += 2;
      continue;
    }

    // Display math: \[ ... \]
    if (input[i] === '\\' && input[i + 1] === '[') {
      const closeIdx = input.indexOf('\\]', i + 2);
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr) {
          segments.push({ type: 'display-math', value: expr });
        }
        i = closeIdx + 2;
        continue;
      }
      pushText(segments, '\\[');
      i += 2;
      continue;
    }

    // Inline math: \( ... \)
    if (input[i] === '\\' && input[i + 1] === '(') {
      const closeIdx = input.indexOf('\\)', i + 2);
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr) {
          segments.push({ type: 'inline-math', value: expr });
        }
        i = closeIdx + 2;
        continue;
      }
      pushText(segments, '\\(');
      i += 2;
      continue;
    }

    // Standalone mhchem commands outside delimiters: \ce{...} or \pu{...}
    if (input[i] === '\\' && (input.startsWith('\\ce{', i) || input.startsWith('\\pu{', i))) {
      const cmdEnd = i + 3; // points to '{'
      const closeBrace = findMatchingBrace(input, cmdEnd);
      if (closeBrace !== -1) {
        const expr = input.slice(i, closeBrace + 1);
        segments.push({ type: 'inline-math', value: expr });
        i = closeBrace + 1;
        continue;
      }
    }

    // Inline math: $ ... $ (single dollar, respecting escaped \$)
    if (input[i] === '$') {
      let closeIdx = -1;
      for (let j = i + 1; j < input.length; j++) {
        if (input[j] === '\\' && j + 1 < input.length) {
          j++;
          continue;
        }
        if (input[j] === '\n') {
          break;
        }
        if (input[j] === '$') {
          closeIdx = j;
          break;
        }
      }

      if (closeIdx !== -1 && !isLikelyCurrencyOpen(input, i, closeIdx)) {
        const expr = input.slice(i + 1, closeIdx).trim();
        if (expr) {
          segments.push({ type: 'inline-math', value: expr });
          i = closeIdx + 1;
          continue;
        }
      }

      pushText(segments, '$');
      i += 1;
      continue;
    }

    // Plain text chunk up to next potential delimiter
    let next = i + 1;
    while (next < input.length && input[next] !== '$' && input[next] !== '\\') {
      next++;
    }
    pushText(segments, input.slice(i, next));
    i = next;
  }

  return segments;
}
