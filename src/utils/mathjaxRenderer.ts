/**
 * Offline-bundled MathJax 3 (TeX + AMS + mhchem -> self-contained SVG) renderer.
 * Runs 100% locally in the browser with zero CDN requests, so equations work
 * smoothly in offline PWA mode, dark mode, and print-ready PDF exports.
 */

import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { AmsConfiguration } from 'mathjax-full/js/input/tex/ams/AmsConfiguration.js';
import { BaseConfiguration } from 'mathjax-full/js/input/tex/base/BaseConfiguration.js';
import { BoldsymbolConfiguration } from 'mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js';
import { CancelConfiguration } from 'mathjax-full/js/input/tex/cancel/CancelConfiguration.js';
import { ExtpfeilConfiguration } from 'mathjax-full/js/input/tex/extpfeil/ExtpfeilConfiguration.js';
import { MhchemConfiguration } from 'mathjax-full/js/input/tex/mhchem/MhchemConfiguration.js';
import { NoUndefinedConfiguration } from 'mathjax-full/js/input/tex/noundefined/NoUndefinedConfiguration.js';
import { TextMacrosConfiguration } from 'mathjax-full/js/input/tex/textmacros/TextMacrosConfiguration.js';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { escapeHtml } from './chemFormat';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

const texInput = new TeX({
  packages: [
    BaseConfiguration.name,
    AmsConfiguration.name,
    MhchemConfiguration.name,
    BoldsymbolConfiguration.name,
    CancelConfiguration.name,
    ExtpfeilConfiguration.name,
    TextMacrosConfiguration.name,
    NoUndefinedConfiguration.name,
  ],
});

const svgOutput = new SVG({
  fontCache: 'none',
});

const mathDocument = mathjax.document('', {
  InputJax: texInput,
  OutputJax: svgOutput,
});

const MAX_CACHE_SIZE = 400;
const svgCache = new Map<string, string>();

/**
 * Converts a LaTeX or mhchem expression string into an inline MathJax SVG HTML string.
 * Safe against untrusted inputs (no arbitrary HTML passthrough) and catches parse errors
 * gracefully while typing inside live editors.
 */
export function renderMathJaxSvg(tex: string, display = false): string {
  const key = `${display ? 'D' : 'I'}:${tex}`;
  const cached = svgCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  try {
    const node = mathDocument.convert(tex, {
      display,
      em: 16,
      ex: 8,
      containerWidth: 80 * 16,
    });
    const html = adaptor.outerHTML(node);

    // Bounded FIFO cache to keep memory steady across long sessions
    if (svgCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = svgCache.keys().next().value;
      if (oldestKey !== undefined) {
        svgCache.delete(oldestKey);
      }
    }
    svgCache.set(key, html);
    return html;
  } catch {
    return `<span class="font-mono text-[0.92em] text-[var(--err-text)]">${escapeHtml(tex)}</span>`;
  }
}
