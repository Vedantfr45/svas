export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'code'; value: string };

export type MarkdownBlock =
  | { type: 'paragraph'; lines: InlineToken[][] }
  | { type: 'ul'; items: InlineToken[][] }
  | { type: 'ol'; items: InlineToken[][] };

/**
 * Tokenize inline markdown (**bold**, *italic*, __bold__, _italic_, `code`)
 * without supporting raw HTML. Unmatched markers remain literal text.
 */
export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let i = 0;
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.length > 0) {
      tokens.push({ type: 'text', value: buffer });
      buffer = '';
    }
  };

  while (i < text.length) {
    // Inline code `...`
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end !== -1) {
        flushBuffer();
        tokens.push({ type: 'code', value: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Bold **...** or __...__
    if (
      (text[i] === '*' && text[i + 1] === '*') ||
      (text[i] === '_' && text[i + 1] === '_')
    ) {
      const delimiter = text.slice(i, i + 2);
      const end = text.indexOf(delimiter, i + 2);
      if (end !== -1 && end > i + 2) {
        flushBuffer();
        tokens.push({
          type: 'bold',
          children: parseInlineMarkdown(text.slice(i + 2, end)),
        });
        i = end + 2;
        continue;
      }
    }

    // Italic *...* or _..._ (avoid breaking snake_case words for _)
    if (text[i] === '*' || text[i] === '_') {
      const marker = text[i];
      const prevChar = i > 0 ? text[i - 1] : ' ';
      const nextChar = i + 1 < text.length ? text[i + 1] : '';
      const validUnderscoreStart =
        marker === '*' || /[\s([{"'.,:;!?-]/.test(prevChar);

      if (validUnderscoreStart && nextChar && !/\s/.test(nextChar) && nextChar !== marker) {
        let end = i + 1;
        let found = -1;
        while (end < text.length) {
          if (
            text[end] === marker &&
            text[end - 1] !== ' ' &&
            text[end + 1] !== marker
          ) {
            if (
              marker === '*' ||
              end + 1 === text.length ||
              /[\s)\]}"'.,:;!?-]/.test(text[end + 1])
            ) {
              found = end;
              break;
            }
          }
          end++;
        }

        if (found !== -1 && found > i + 1) {
          flushBuffer();
          tokens.push({
            type: 'italic',
            children: parseInlineMarkdown(text.slice(i + 1, found)),
          });
          i = found + 1;
          continue;
        }
      }
    }

    buffer += text[i];
    i++;
  }

  flushBuffer();
  return tokens;
}

const UNORDERED_ITEM_RE = /^\s*[-*•]\s+(.*)$/;
const ORDERED_ITEM_RE = /^\s*\d+[.)]\s+(.*)$/;

/**
 * Parse a safe markdown subset into paragraphs, unordered lists, and ordered lists.
 * Never interprets raw HTML tags.
 */
export function parseMarkdownBlocks(input: string): MarkdownBlock[] {
  const normalized = input.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];

  let paragraphLines: InlineToken[][] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: InlineToken[][] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraphLines });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listType && listItems.length > 0) {
      blocks.push({ type: listType, items: listItems });
    }
    listType = null;
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.trim() === '') {
      flushParagraph();
      flushList();
      continue;
    }

    const ulMatch = line.match(UNORDERED_ITEM_RE);
    if (ulMatch) {
      flushParagraph();
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      listItems.push(parseInlineMarkdown(ulMatch[1]));
      continue;
    }

    const olMatch = line.match(ORDERED_ITEM_RE);
    if (olMatch) {
      flushParagraph();
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      listItems.push(parseInlineMarkdown(olMatch[1]));
      continue;
    }

    flushList();
    paragraphLines.push(parseInlineMarkdown(line));
  }

  flushParagraph();
  flushList();

  return blocks;
}
