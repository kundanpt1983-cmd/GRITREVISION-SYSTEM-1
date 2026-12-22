import { useEffect, useMemo, useState } from 'react';
import { formatChemHTML } from '../utils/chemFormat';
import { hasLatexSyntax, parseLatexSegments } from '../utils/latexParser';

interface ChemTextProps {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
}

type RenderFn = (tex: string, display?: boolean) => string;

let cachedRenderMathJax: RenderFn | null = null;
let loadingPromise: Promise<RenderFn> | null = null;

function ensureMathJax(): Promise<RenderFn> {
  if (cachedRenderMathJax) return Promise.resolve(cachedRenderMathJax);
  if (!loadingPromise) {
    loadingPromise = import('../utils/mathjaxRenderer').then((mod) => {
      cachedRenderMathJax = mod.renderMathJaxSvg;
      return mod.renderMathJaxSvg;
    });
  }
  return loadingPromise;
}

export function ChemText({ text, className = '', as = 'span' }: ChemTextProps) {
  const needsLatex = useMemo(() => hasLatexSyntax(text), [text]);
  const [renderFn, setRenderFn] = useState<RenderFn | null>(() => cachedRenderMathJax);

  useEffect(() => {
    if (!needsLatex || renderFn) return;
    let alive = true;
    void ensureMathJax().then((fn) => {
      if (alive) setRenderFn(() => fn);
    });
    return () => {
      alive = false;
    };
  }, [needsLatex, renderFn]);

  const rendered = useMemo(() => {
    if (!needsLatex || !renderFn) {
      return { isPlain: true as const, html: formatChemHTML(text) };
    }
    const segments = parseLatexSegments(text);
    const parts = segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return {
          key: `t-${idx}`,
          kind: 'text' as const,
          html: formatChemHTML(seg.value),
        };
      }
      return {
        key: `m-${idx}`,
        kind: seg.type,
        html: renderFn(seg.value, seg.type === 'display-math'),
      };
    });
    return { isPlain: false as const, parts };
  }, [text, needsLatex, renderFn]);

  const Tag = as;

  if (rendered.isPlain) {
    return (
      <Tag
        className={`chem-fmt ${className}`}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }

  return (
    <Tag className={`chem-fmt ${className}`}>
      {rendered.parts.map((part) => (
        <span
          key={part.key}
          className={
            part.kind === 'display-math'
              ? 'mjx-display-wrap'
              : part.kind === 'inline-math'
              ? 'mjx-inline-wrap'
              : undefined
          }
          dangerouslySetInnerHTML={{ __html: part.html }}
        />
      ))}
    </Tag>
  );
}
