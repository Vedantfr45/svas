import { describe, it, expect } from 'vitest';
import { parseInlineMarkdown, parseMarkdownBlocks } from '../src/lib/markdown';

describe('safe markdown parser', () => {
  it('parses bold, italics, and inline code without HTML interpretation', () => {
    const tokens = parseInlineMarkdown(
      'Wear an **N95 mask** outside, *especially* near `traffic` <script>alert(1)</script>.'
    );
    expect(tokens).toEqual([
      { type: 'text', value: 'Wear an ' },
      { type: 'bold', children: [{ type: 'text', value: 'N95 mask' }] },
      { type: 'text', value: ' outside, ' },
      { type: 'italic', children: [{ type: 'text', value: 'especially' }] },
      { type: 'text', value: ' near ' },
      { type: 'code', value: 'traffic' },
      { type: 'text', value: ' <script>alert(1)</script>.' },
    ]);
  });

  it('parses bullet and numbered lists with inline bold formatting', () => {
    const blocks = parseMarkdownBlocks(
      [
        'Here is your advice:',
        '',
        '* **Timing:** Avoid 6 AM–9 AM.',
        '* **Mask:** Use an N95.',
        '',
        '1. Check forecast',
        '2. Seal gaps',
      ].join('\n')
    );

    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toEqual({
      type: 'paragraph',
      lines: [[{ type: 'text', value: 'Here is your advice:' }]],
    });
    expect(blocks[1]).toEqual({
      type: 'ul',
      items: [
        [
          { type: 'bold', children: [{ type: 'text', value: 'Timing:' }] },
          { type: 'text', value: ' Avoid 6 AM–9 AM.' },
        ],
        [
          { type: 'bold', children: [{ type: 'text', value: 'Mask:' }] },
          { type: 'text', value: ' Use an N95.' },
        ],
      ],
    });
    expect(blocks[2]).toEqual({
      type: 'ol',
      items: [
        [{ type: 'text', value: 'Check forecast' }],
        [{ type: 'text', value: 'Seal gaps' }],
      ],
    });
  });

  it('keeps unmatched markers literal and preserves snake_case identifiers', () => {
    const tokens = parseInlineMarkdown('Use pm2_5_hourly and *unclosed marker');
    expect(tokens).toEqual([
      { type: 'text', value: 'Use pm2_5_hourly and *unclosed marker' },
    ]);
  });
});
