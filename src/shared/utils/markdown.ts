/**
 * Lightweight, safe native Markdown block parser for avhishek.in update articles.
 * Zero HTML rendering, zero WebView, zero eval.
 */

export type MarkdownBlock =
  | { kind: 'h2'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] };

export function parseMarkdownBlocks(md: string): MarkdownBlock[] {
  if (!md) return [];
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i] ?? '';
    const line = raw.trim();

    if (!line || line === '---' || line === '***') {
      i += 1;
      continue;
    }

    // Markdown pipe table
    if (
      line.startsWith('|') &&
      i + 1 < lines.length &&
      (lines[i + 1] ?? '').trim().includes('---')
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        rows.push(splitRow(lines[i] ?? ''));
        i += 1;
      }
      if (headers.length > 0 && rows.length > 0) {
        blocks.push({ kind: 'table', headers, rows });
      }
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      blocks.push({ kind: 'h3', text: line.slice(4).trim() });
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ kind: 'h2', text: line.slice(3).trim() });
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push({ kind: 'h2', text: line.slice(2).trim() });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        qLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ kind: 'quote', text: qLines.join(' ').trim() });
      continue;
    }

    // Bullet / numbered list
    if (/^([-*+]|\d+\.)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^([-*+]|\d+\.)\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^([-*+]|\d+\.)\s+/, ''));
        i += 1;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }

    // Paragraph (collapse contiguous lines)
    const pLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !(lines[i] ?? '').trim().startsWith('#') &&
      !(lines[i] ?? '').trim().startsWith('|') &&
      !(lines[i] ?? '').trim().startsWith('>') &&
      !/^([-*+]|\d+\.)\s+/.test((lines[i] ?? '').trim())
    ) {
      // Skip raw HTML comment markers like <!-- ... -->
      const t = (lines[i] ?? '').trim();
      if (!t.startsWith('<!--') && !t.startsWith('<figure') && !t.startsWith('</figure')) {
        pLines.push(t);
      }
      i += 1;
    }
    const text = pLines
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (text) blocks.push({ kind: 'paragraph', text });
  }

  return blocks;
}

export interface InlineSegment {
  text: string;
  bold?: boolean;
  url?: string;
}

export function parseInlineMarkdown(input: string): InlineSegment[] {
  const out: InlineSegment[] = [];
  const re = /(\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)]+)\)|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) {
    if (m.index > last) {
      out.push({ text: input.slice(last, m.index) });
    }
    if (m[2] !== undefined) {
      out.push({ text: m[2], bold: true });
    } else if (m[3] !== undefined && m[4] !== undefined) {
      out.push({ text: m[3], url: m[4] });
    } else if (m[5] !== undefined) {
      out.push({ text: m[5], bold: true });
    }
    last = m.index + m[0].length;
  }
  if (last < input.length) {
    out.push({ text: input.slice(last) });
  }
  return out;
}
