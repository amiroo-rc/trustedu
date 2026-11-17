import katex from 'katex';
import { memo, useMemo } from 'react';

/** Renders text with inline LaTeX segments wrapped in $…$. */
export const MathText = memo(function MathText({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => {
    const parts = text.split(/(\$[^$]+\$)/g);
    return parts
      .map((part) => {
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          return katex.renderToString(part.slice(1, -1), { throwOnError: false, output: 'htmlAndMathml' });
        }
        return part.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
      })
      .join('');
  }, [text]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});
