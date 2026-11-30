import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNewsSearchIndexJson } from '../scripts/seo-artifacts.mjs';
import { CURRICULUM_MODULES } from '../src/data/curriculumContent';
import {
  buildNewsSearchTokens,
  expandNewsContentBlock,
  normalizeSearchQueryTerms,
  parseProseToBlocks,
  scorePublishedArticleMatch
} from '../src/lib/newsFormat';
import {
  isSafeRenderableHref,
  validateNewsImageUrl,
  validateSafeHref,
  validateTrustedVideoUrl
} from '../src/lib/newsMedia';
import {
  cleanFeatureText,
  cleanPlainSummary,
  cleanSpecificationsText,
  sanitizeEditorialDescription
} from '../src/lib/sanitizeDescription';
import type { NewsArticle } from '../src/types';

function makeArticle(overrides: Partial<NewsArticle> = {}): NewsArticle {
  return {
    id: 'art-1',
    title: 'TypeScript 7 Native Compiler Preview Benchmarks',
    slug: 'typescript-7-native-compiler-benchmarks',
    subtitle: 'Faster type checking across monorepos',
    category: 'Programming',
    excerpt: 'Engineering breakdown of memory footprint and cold build times.',
    content: [],
    featuredImage: { url: '', alt: '', caption: '', credit: '', sourceUrl: '' },
    images: [],
    videos: [],
    sources: [],
    author: 'Gaurav Fartiyal',
    status: 'published',
    isFeatured: false,
    readingTimeMinutes: 4,
    publishedAt: new Date('2026-11-28T10:00:00Z'),
    scheduledAt: null,
    createdAt: new Date('2026-11-28T09:00:00Z'),
    updatedAt: new Date('2026-11-28T10:00:00Z'),
    authorUid: 'admin-1',
    seo: { title: '', description: '', canonicalUrl: '', socialImage: '' },
    keywords: ['TypeScript', 'Compiler', 'Performance'],
    searchTokens: ['typescript', 'compiler', 'performance', 'native', 'monorepos'],
    ...overrides
  };
}

function filterAndRankArticles(
  staticItems: NewsArticle[],
  liveItems: NewsArticle[],
  queryText: string,
  category: string = 'All'
): NewsArticle[] {
  const byKey = new Map<string, NewsArticle>();
  for (const item of staticItems) {
    if (item.status === 'published') byKey.set(item.slug || item.id, item);
  }
  for (const item of liveItems) {
    if (item.status === 'published') byKey.set(item.slug || item.id, item);
  }

  const terms = normalizeSearchQueryTerms(queryText);
  return Array.from(byKey.values())
    .filter((item) => item.status === 'published' && (category === 'All' || item.category === category))
    .map((item) => ({ item, score: scorePublishedArticleMatch(item, queryText, terms) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.item.publishedAt?.getTime() || 0) - (a.item.publishedAt?.getTime() || 0);
    })
    .map((entry) => entry.item);
}

test('parseProseToBlocks parses Markdown headings, lists, quotes, code fences, and paragraphs', () => {
  const md = [
    '# Security Update Overview',
    '',
    'First paragraph summarizing key findings.',
    '',
    '### Immediate Action Steps',
    '- Rotate active tokens',
    '- Review login alerts',
    '',
    '> Always verify source headers before authenticating.',
    '',
    '1. Open account settings',
    '2. Inspect active sessions',
    '',
    '```bash',
    'npm run lint',
    '```'
  ].join('\n');

  const blocks = parseProseToBlocks(md);
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['heading', 'paragraph', 'subheading', 'bullet_list', 'quote', 'numbered_list', 'code']
  );
  assert.equal(blocks[0].text, 'Security Update Overview');
  assert.deepEqual(blocks[3].items, ['Rotate active tokens', 'Review login alerts']);
  assert.equal(blocks[6].language, 'bash');
  assert.equal(blocks[6].text, 'npm run lint');
});

test('expandNewsContentBlock upgrades multi-line Markdown inside paragraph blocks without mutating clean paragraphs', () => {
  const plain = { id: 'p1', type: 'paragraph' as const, text: 'Clean single paragraph without markdown.' };
  assert.equal(expandNewsContentBlock(plain).length, 1);

  const embeddedMarkdown = {
    id: 'p2',
    type: 'paragraph' as const,
    text: '## Key Changes\n- Patched token leakage\n- Added rate limiting'
  };
  const expanded = expandNewsContentBlock(embeddedMarkdown);
  assert.equal(expanded.length, 2);
  assert.equal(expanded[0].type, 'heading');
  assert.equal(expanded[1].type, 'bullet_list');
  assert.deepEqual(expanded[1].items, ['Patched token leakage', 'Added rate limiting']);
});

test('buildNewsSearchTokens normalizes, prioritizes keywords, strips stop words, and respects limit', () => {
  const tokens = buildNewsSearchTokens({
    title: 'How the New Python 3.14 JIT Improves Performance',
    keywords: ['Python', 'JIT'],
    category: 'Programming',
    excerpt: 'Benchmarks for real web applications.'
  });
  assert.ok(tokens.includes('python'));
  assert.ok(tokens.includes('jit'));
  assert.ok(!tokens.includes('the'));
  assert.ok(!tokens.includes('how'));
  assert.ok(tokens.length <= 50);
});

test('search matches title, keyword, category, and older archived articles while excluding drafts, scheduled posts, and duplicates', () => {
  const olderArchiveArticle = makeArticle({
    id: 'arch-001',
    slug: 'older-linux-kernel-scheduler-notes',
    title: 'Linux Kernel Scheduler Latency Notes',
    category: 'Technology',
    keywords: ['Linux', 'Kernel', 'EEVDF'],
    publishedAt: new Date('2025-01-15T10:00:00Z')
  });

  const duplicateInLive = makeArticle({
    id: 'arch-001-live',
    slug: 'older-linux-kernel-scheduler-notes',
    title: 'Linux Kernel Scheduler Latency Notes',
    category: 'Technology',
    keywords: ['Linux', 'Kernel', 'EEVDF'],
    publishedAt: new Date('2025-01-15T10:00:00Z')
  });

  const cybersecurityMatch = makeArticle({
    id: 'sec-1',
    slug: 'oauth-token-rotation-guidance',
    title: 'OAuth Token Rotation Checklist',
    category: 'Cybersecurity',
    keywords: ['Security', 'OAuth', 'Linux']
  });

  const draftLeak = makeArticle({
    id: 'draft-1',
    slug: 'unreleased-linux-post',
    title: 'Linux Kernel Unreleased Draft',
    status: 'draft',
    publishedAt: null
  });

  const scheduledLeak = makeArticle({
    id: 'sched-1',
    slug: 'future-linux-post',
    title: 'Linux Kernel Scheduled Post',
    status: 'scheduled',
    publishedAt: null,
    scheduledAt: new Date('2027-01-01T10:00:00Z')
  });

  // Search by keyword across All categories -> matches older archive + cybersecurity, deduplicated, no draft/scheduled
  const allMatches = filterAndRankArticles(
    [olderArchiveArticle, draftLeak],
    [duplicateInLive, cybersecurityMatch, scheduledLeak],
    'linux'
  );
  assert.equal(allMatches.length, 2);
  assert.deepEqual(
    allMatches.map((a) => a.slug).sort(),
    ['oauth-token-rotation-guidance', 'older-linux-kernel-scheduler-notes']
  );

  // Category filter narrows strictly to matching category
  const secMatches = filterAndRankArticles(
    [olderArchiveArticle],
    [cybersecurityMatch],
    'linux',
    'Cybersecurity'
  );
  assert.equal(secMatches.length, 1);
  assert.equal(secMatches[0].slug, 'oauth-token-rotation-guidance');

  // Pagination slicing preserves deterministic page chunks over large result sets
  const manyMatches = Array.from({ length: 27 }, (_, idx) =>
    makeArticle({
      id: `pg-${idx}`,
      slug: `rust-async-benchmark-${idx}`,
      title: `Rust Async Runtime Benchmark Part ${idx}`
    })
  );
  const ranked = filterAndRankArticles(manyMatches, [], 'rust async');
  assert.equal(ranked.length, 27);
  assert.equal(ranked.slice(0, 12).length, 12);
  assert.equal(ranked.slice(0, 24).length, 24);
});

test('buildNewsSearchIndexJson indexes more than 500 published articles without truncation', () => {
  const bulk = Array.from({ length: 625 }, (_, i) => ({
    id: `bulk-${i}`,
    slug: `published-note-entry-${i}`,
    title: `Published Entry ${i}`,
    excerpt: `Summary for entry ${i}.`,
    category: 'Programming',
    author: 'Short Study Editorial',
    status: i === 624 ? 'draft' : 'published',
    publishedAt: i === 624 ? null : '2026-11-01T00:00:00Z'
  }));

  const index = buildNewsSearchIndexJson(bulk);
  assert.equal(index.count, 624);
  assert.equal(index.articles.length, 624);
});

test('scorePublishedArticleMatch strictly returns 0 for draft and scheduled articles', () => {
  const draft = makeArticle({ status: 'draft' });
  const scheduled = makeArticle({ status: 'scheduled', publishedAt: null, scheduledAt: new Date('2026-12-05T10:00:00Z') });
  const published = makeArticle({ status: 'published' });

  const terms = normalizeSearchQueryTerms('typescript compiler');
  assert.equal(scorePublishedArticleMatch(draft, 'typescript compiler', terms), 0);
  assert.equal(scorePublishedArticleMatch(scheduled, 'typescript compiler', terms), 0);
  assert.ok(scorePublishedArticleMatch(published, 'typescript compiler', terms) > 10);
});

test('media & URL validators reject unsafe protocols, HTML payloads, and untrusted video hosts', () => {
  assert.throws(() => validateSafeHref('javascript:alert(1)'));
  assert.throws(() => validateSafeHref('https://user:pass@example.com'));
  assert.throws(() => validateNewsImageUrl('http://insecure.example.com/img.png'));
  assert.throws(() => validateTrustedVideoUrl('<iframe src="https://youtube.com"></iframe>'));
  assert.throws(() => validateTrustedVideoUrl('https://evil.example.com/embed/123'));

  assert.equal(isSafeRenderableHref('javascript:alert(1)'), false);
  assert.equal(isSafeRenderableHref('https://fartiyal821.github.io/news'), true);
  assert.equal(validateNewsImageUrl('/assets/aistudio/demo.png'), '/assets/aistudio/demo.png');

  const yt = validateTrustedVideoUrl('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(yt.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(yt.provider, 'youtube');

  const shorts = validateTrustedVideoUrl('https://www.youtube.com/shorts/abc123XYZ');
  assert.equal(shorts.provider, 'youtube_shorts');

  const vimeo = validateTrustedVideoUrl('https://vimeo.com/12345678');
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/12345678');
});

test('CURRICULUM_MODULES provide expectedOutput, lineByLine, interactive exercises, and HTTPS references across all 5 guides', () => {
  assert.equal(CURRICULUM_MODULES.length, 5);
  for (const mod of CURRICULUM_MODULES) {
    assert.ok(mod.references.length >= 2, `${mod.slug} missing official references`);
    for (const ref of mod.references) {
      assert.ok(ref.url.startsWith('https://'), `Reference URL must be https: ${ref.url}`);
    }
    for (const topic of mod.topics) {
      assert.ok(topic.expectedOutput.trim().length > 0, `${mod.slug}/${topic.title} missing expectedOutput`);
      assert.ok(topic.lineByLine.length >= 2, `${mod.slug}/${topic.title} needs >= 2 lineByLine notes`);
      assert.ok(topic.exercise.prompt.trim().length > 5);
      assert.ok(topic.exercise.hint.trim().length > 3);
      assert.ok(topic.exercise.answer.trim().length > 3);
    }
  }
});

test('sanitizeEditorialDescription removes accidental AI conversation leftovers while preserving genuine study guide text', () => {
  const dirty = `Python Programming – The Basics is a 10-page study guide for Class 11 students.

By Short study.

---

I didn't claim it is "better than all other notes", because I can't prove that. If you want a stronger comparison line, tell me what the other notes on your site lack and I'll work it in.`;

  const clean = sanitizeEditorialDescription(dirty);
  assert.ok(clean.includes('Python Programming – The Basics is a 10-page study guide'));
  assert.ok(clean.includes('By Short Study.'));
  assert.ok(!clean.includes("didn't claim"));
  assert.ok(!clean.includes('stronger comparison line'));
  assert.ok(!clean.includes("work it in"));

  const unfinished = 'Yeh chapter Python Basics se pehle padhne ke liye perfect foundation hai. Short study ki taraf se, easy language mein,';
  assert.ok(sanitizeEditorialDescription(unfinished).endsWith('easy language mein.'));

  assert.equal(cleanFeatureText('- 104-Key Full-Size Keyboard'), '104-Key Full-Size Keyboard');
  assert.equal(cleanSpecificationsText('Brand\tDell\n\nModel\tD15260'), 'Brand: Dell · Model: D15260');
  assert.ok(!cleanPlainSummary('# Heading\n**Bold**').includes('# '));
  assert.ok(!cleanPlainSummary('# Heading\n**Bold**').includes('**'));
});
