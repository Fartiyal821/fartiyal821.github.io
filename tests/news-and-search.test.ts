import assert from 'node:assert/strict';
import test from 'node:test';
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
