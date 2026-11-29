import type { NewsContentBlock } from '../types';

export const SITE_TIMEZONE = 'Asia/Kolkata';

export function formatKolkataDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: SITE_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function formatKolkataLongDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: SITE_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

export function formatKolkataTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: SITE_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
  return `${formatted.toUpperCase()} IST`;
}

export function formatKolkataDateTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${formatKolkataLongDate(date)} · ${formatKolkataTime(date)}`;
}

export function toKolkataInputParts(date: Date | null | undefined): {
  dateStr: string;
  timeStr: string;
} {
  if (!date || Number.isNaN(date.getTime())) {
    return { dateStr: '', timeStr: '' };
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour || '00';
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute || '00'}`
  };
}

export function fromKolkataInputParts(dateStr: string, timeStr: string): Date | null {
  const d = dateStr.trim();
  if (!d) return null;
  const t = timeStr.trim() || '09:00';
  const parsed = new Date(`${d}T${t}:00+05:30`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function estimateReadingTime(excerpt: string, content: NewsContentBlock[]): number {
  let words = excerpt.trim() ? excerpt.trim().split(/\s+/).length : 0;
  for (const block of content) {
    if (block.text) words += block.text.trim().split(/\s+/).length;
    if (block.title) words += block.title.trim().split(/\s+/).length;
    if (block.items) {
      for (const item of block.items) {
        words += item.trim().split(/\s+/).length;
      }
    }
    if (block.rows) {
      for (const row of block.rows) {
        for (const cell of row) {
          words += cell.trim().split(/\s+/).length;
        }
      }
    }
  }
  return Math.max(1, Math.min(120, Math.ceil(words / 200)));
}

export function createBlockId(): string {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function parseProseToBlocks(rawText: string): NewsContentBlock[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const blocks: NewsContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      blocks.push({
        id: createBlockId(),
        type: 'code',
        language,
        text: codeLines.join('\n').trimEnd()
      });
      continue;
    }

    // Heading / Subheading
    if (trimmed.startsWith('### ')) {
      blocks.push({
        id: createBlockId(),
        type: 'subheading',
        text: trimmed.slice(4).trim()
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      blocks.push({
        id: createBlockId(),
        type: 'heading',
        text: trimmed.replace(/^#{1,2}\s+/, '').trim()
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({
        id: createBlockId(),
        type: 'quote',
        text: quoteLines.join(' ')
      });
      continue;
    }

    // Bullet list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({
        id: createBlockId(),
        type: 'bullet_list',
        items
      });
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({
        id: createBlockId(),
        type: 'numbered_list',
        items
      });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    if (paraLines.length > 0) {
      blocks.push({
        id: createBlockId(),
        type: 'paragraph',
        text: paraLines.join(' ')
      });
    }
  }

  return blocks;
}
