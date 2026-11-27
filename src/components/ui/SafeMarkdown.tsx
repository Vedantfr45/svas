import React from 'react';
import {
  InlineToken,
  parseMarkdownBlocks,
} from '@/lib/markdown';

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

function renderInlineTokens(tokens: InlineToken[], keyPrefix: string): React.ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'text':
        return <React.Fragment key={key}>{token.value}</React.Fragment>;
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-white">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderInlineTokens(token.children, key)}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded bg-white/10 px-1 py-0.5 text-[0.9em] text-zinc-100"
          >
            {token.value}
          </code>
        );
    }
  });
}

/**
 * Renders a safe subset of Markdown (bold, italics, inline code, bullet/numbered lists,
 * and line breaks) as React elements without dangerouslySetInnerHTML or raw HTML.
 */
export function SafeMarkdown({ content, className }: SafeMarkdownProps) {
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className={className ? `space-y-2 ${className}` : 'space-y-2'}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'ul') {
          return (
            <ul key={`b-${bIdx}`} className="list-disc pl-4 space-y-1">
              {block.items.map((item, iIdx) => (
                <li key={`b-${bIdx}-i-${iIdx}`}>
                  {renderInlineTokens(item, `b-${bIdx}-i-${iIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={`b-${bIdx}`} className="list-decimal pl-4 space-y-1">
              {block.items.map((item, iIdx) => (
                <li key={`b-${bIdx}-i-${iIdx}`}>
                  {renderInlineTokens(item, `b-${bIdx}-i-${iIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`b-${bIdx}`}>
            {block.lines.map((line, lIdx) => (
              <React.Fragment key={`b-${bIdx}-l-${lIdx}`}>
                {lIdx > 0 && <br />}
                {renderInlineTokens(line, `b-${bIdx}-l-${lIdx}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
