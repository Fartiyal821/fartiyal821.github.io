import type { NewsArticle, NewsContentBlock } from '../types';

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

const SEARCH_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'over',
  'your',
  'have',
  'has',
  'are',
  'was',
  'were',
  'will',
  'can',
  'not',
  'but',
  'its',
  'you',
  'our',
  'out',
  'new',
  'how',
  'why',
  'what',
  'when',
  'who'
]);

export function normalizeSearchQueryTerms(queryText: string): string[] {
  return queryText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .slice(0, 10);
}

export function buildNewsSearchTokens(input: {
  title: string;
  subtitle?: string;
  excerpt?: string;
  category?: string;
  author?: string;
  slug?: string;
  keywords?: string[];
}): string[] {
  const orderedSources = [
    ...(input.keywords || []),
    input.title,
    input.slug ? input.slug.replace(/-/g, ' ') : '',
    input.category || '',
    input.subtitle || '',
    input.author || '',
    input.excerpt || ''
  ];

  const tokens: string[] = [];
  const seen = new Set<string>();

  for (const source of orderedSources) {
    if (!source) continue;
    const words = source.toLowerCase().split(/[^a-z0-9]+/);
    for (const word of words) {
      const clean = word.trim().slice(0, 40);
      if (clean.length < 2 || SEARCH_STOP_WORDS.has(clean)) continue;
      if (!seen.has(clean)) {
        seen.add(clean);
        tokens.push(clean);
        if (tokens.length >= 50) return tokens;
      }
    }
  }

  return tokens;
}

/**
 * Expands a single paragraph block that contains multi-line Markdown headings, lists,
 * quotes, or fenced code into properly structured NewsContentBlocks without modifying stored data.
 */
export function expandNewsContentBlock(block: NewsContentBlock): NewsContentBlock[] {
  if (block.type !== 'paragraph' || !block.text) {
    return [block];
  }

  const raw = block.text.replace(/\r\n/g, '\n');
  const hasBlockSyntax =
    /(?:^|\n)\s*(?:#{1,3}\s+|[-*]\s+|\d+\.\s+|>\s+|```)/.test(raw) || raw.includes('\n\n');

  if (!hasBlockSyntax) {
    return [block];
  }

  const parsed = parseProseToBlocks(raw);
  if (parsed.length === 0) {
    return [block];
  }

  return parsed.map((sub, idx) => ({
    ...sub,
    id: `${block.id}-sub-${idx}`
  }));
}

export function scorePublishedArticleMatch(
  article: NewsArticle,
  rawQuery: string,
  terms: string[]
): number {
  if (article.status !== 'published') return 0;
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const title = article.title.toLowerCase();
  const subtitle = article.subtitle.toLowerCase();
  const excerpt = article.excerpt.toLowerCase();
  const category = article.category.toLowerCase();
  const author = article.author.toLowerCase();
  const slug = article.slug.toLowerCase();
  const keywords = (article.keywords || []).join(' ').toLowerCase();

  let score = 0;
  if (title.includes(q)) score += 12;
  if (keywords.includes(q)) score += 10;
  if (subtitle.includes(q)) score += 8;
  if (category.includes(q)) score += 6;
  if (excerpt.includes(q)) score += 5;
  if (author.includes(q) || slug.includes(q)) score += 4;

  if (terms.length > 0) {
    let matchedTerms = 0;
    const haystack = `${title} ${keywords} ${subtitle} ${category} ${author} ${excerpt} ${slug}`;
    for (const term of terms) {
      if (haystack.includes(term)) {
        matchedTerms += 1;
        if (title.includes(term) || keywords.includes(term)) score += 3;
        else score += 1;
      }
    }
    if (matchedTerms === 0 && score === 0) return 0;
    if (matchedTerms === terms.length) score += 4;
  }

  return score;
}
