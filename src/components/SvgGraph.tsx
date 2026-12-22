import { SVG_GRAPHS } from '../data/questionBank';

interface SvgGraphProps {
  svgKey: string | null | undefined;
  className?: string;
}

export function SvgGraph({ svgKey, className = '' }: SvgGraphProps) {
  if (!svgKey) return null;
  const markup = SVG_GRAPHS[svgKey];
  if (!markup) return null;

  return (
    <div
      className={`svg-editorial rounded-xl p-3 flex items-center justify-center overflow-hidden ${className}`}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
