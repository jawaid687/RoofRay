/**
 * Articles are written as plain text, one block after another with an empty line between:
 *   ## id | Heading      - list      1. steps      | table | row |      > note      $ command      !drawing
 */
export type Block =
  | { type: 'heading'; id: string; text: string }
  | { type: 'text' | 'note' | 'drawing' | 'code'; text: string }
  | { type: 'list' | 'steps'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] };

export function parseBlocks(source: string): Block[] {
  return source.trim().split(/\n\s*\n/).map((chunk): Block => {
    const lines = chunk.split('\n').map((l) => l.trim());
    const text = lines.join(' ');
    const heading = /^## ([a-z-]+) \| (.+)$/.exec(text);
    if (heading) return { type: 'heading', id: heading[1], text: heading[2] };
    if (text.startsWith('- ')) return { type: 'list', items: lines.map((l) => l.replace(/^- /, '')) };
    if (/^\d+\. /.test(text)) return { type: 'steps', items: lines.map((l) => l.replace(/^\d+\. /, '')) };
    if (text.startsWith('| ')) {
      const [head, ...rows] = lines.map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
      return { type: 'table', head, rows };
    }
    if (text.startsWith('> ')) return { type: 'note', text: text.slice(2) };
    if (text.startsWith('$ ')) return { type: 'code', text: lines.map((l) => l.replace(/^\$ /, '')).join('\n') };
    if (text.startsWith('!')) return { type: 'drawing', text: text.slice(1) };
    return { type: 'text', text };
  });
}

/** The words of a block, for search. */
export function blockText(block: Block): string {
  if (block.type === 'table') return [block.head, ...block.rows].flat().join(' ');
  if (block.type === 'drawing') return '';
  return 'items' in block ? block.items.join(' ') : block.text;
}
