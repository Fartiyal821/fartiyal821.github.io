import assert from 'node:assert/strict';
import test from 'node:test';
import {
  categorizeStory,
  cleanTextSummary,
  computeStoryContentHash,
  normalizeStoryUrl,
  parseRssOrAtomXml,
  slugifyHeadline
} from '../scripts/daily-tech-news.mjs';
import { renderInlineMarkdownSafe } from '../scripts/seo-artifacts.mjs';

test('normalizeStoryUrl strips tracking parameters, fragments, trailing slashes and enforces https', () => {
  const url1 = 'http://techcrunch.com/2026/11/29/openai-model-update/?utm_source=twitter&utm_medium=social&utm_campaign=launch#comments';
  assert.equal(
    normalizeStoryUrl(url1),
    'https://techcrunch.com/2026/11/29/openai-model-update'
  );

  const url2 = 'https://www.theverge.com/tech/article-123/?ref=producthunt&fbclid=IwAR123&gclid=ABC789&validParam=42';
  assert.equal(
    normalizeStoryUrl(url2),
    'https://www.theverge.com/tech/article-123?validParam=42'
  );

  const empty = normalizeStoryUrl('not-a-url');
  assert.equal(empty, '');
});

test('computeStoryContentHash produces deterministic SHA-256 hashes regardless of casing or extra spaces', () => {
  const hash1 = computeStoryContentHash(
    'https://techcrunch.com/2026/11/29/anthropic-release',
    'Anthropic Announces Claude 4.5 Sonnet'
  );
  const hash2 = computeStoryContentHash(
    'https://techcrunch.com/2026/11/29/anthropic-release',
    'anthropic announces claude 4.5 sonnet  '
  );
  const different = computeStoryContentHash(
    'https://techcrunch.com/2026/11/29/anthropic-release',
    'Anthropic Announces Claude 4.5 Opus'
  );

  assert.equal(hash1, hash2);
  assert.notEqual(hash1, different);
  assert.equal(hash1.length, 64);
});

test('cleanTextSummary strips HTML tags, script tags, entities and boilerplate disclaimers', () => {
  const dirty = `
    <div>
      <script>alert("malicious")</script>
      <p>A new zero-day vulnerability in <strong>Linux kernel</strong> was discovered.</p>
      <p>Researchers report it affects &ldquo;thousands of servers&rdquo; &amp; cloud systems.</p>
      <p>The post Linux Zero-Day Patched appeared first on TechCrunch.</p>
    </div>
  `;

  const cleaned = cleanTextSummary(dirty);
  assert.ok(!cleaned.includes('<script>'));
  assert.ok(!cleaned.includes('alert('));
  assert.ok(!cleaned.includes('<strong>'));
  assert.ok(cleaned.includes('A new zero-day vulnerability in Linux kernel was discovered.'));
  assert.ok(cleaned.includes('thousands of servers'));
  assert.ok(cleaned.includes('&'));
  assert.ok(!cleaned.includes('The post Linux Zero-Day Patched appeared first on TechCrunch'));
});

test('categorizeStory correctly assigns categories based on topic keywords with fallback', () => {
  assert.equal(
    categorizeStory('OpenAI introduces new reasoning model', 'Benchmarks show improved math performance'),
    'Artificial Intelligence'
  );

  assert.equal(
    categorizeStory('Critical zero-day exploit patched in major browser', 'Security team recommends immediate patch'),
    'Cybersecurity'
  );

  assert.equal(
    categorizeStory('TypeScript 5.8 announced with new flag', 'Improves compilation speed in Node projects'),
    'Programming'
  );

  assert.equal(
    categorizeStory('Fintech platform closes $50M Series B', 'Funding round led by prominent venture capital firm'),
    'Startups'
  );

  assert.equal(
    categorizeStory('NASA James Webb telescope observes distant galaxy cluster', 'New astronomical spectroscopic data'),
    'Science & Innovation'
  );

  assert.equal(
    categorizeStory('Generic Industry Roundup', 'Overview of quarterly gadget trends', [], 'General Tech'),
    'General Tech'
  );
});

test('slugifyHeadline creates clean URL-friendly slugs', () => {
  const slug = slugifyHeadline('Apple Announces M5 Max & Ultra: 3nm Architecture Breakdown!');
  assert.equal(slug, 'apple-announces-m5-max-ultra-3nm-architecture-breakdown');
});

test('parseRssOrAtomXml parses RSS 2.0 XML with enclosures and entities', () => {
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0">
    <channel>
      <title>Tech News Daily</title>
      <item>
        <title>New AI Chip Delivers 2x Efficiency &amp; Speed</title>
        <link>https://techcrunch.com/2026/11/29/new-ai-chip?utm_source=rss</link>
        <pubDate>Sun, 29 Nov 2026 09:30:00 +0000</pubDate>
        <description><![CDATA[<p>Researchers have introduced an ultra-low-power tensor processor.</p>]]></description>
        <enclosure url="https://techcrunch.com/wp-content/uploads/chip.jpg" type="image/jpeg"/>
      </item>
    </channel>
  </rss>`;

  const stories = parseRssOrAtomXml(rssXml, 'TechCrunch');
  assert.equal(stories.length, 1);
  assert.equal(stories[0].title, 'New AI Chip Delivers 2x Efficiency & Speed');
  assert.equal(stories[0].link, 'https://techcrunch.com/2026/11/29/new-ai-chip?utm_source=rss');
  assert.equal(normalizeStoryUrl(stories[0].link), 'https://techcrunch.com/2026/11/29/new-ai-chip');
  assert.equal(stories[0].publisher, 'TechCrunch');
  assert.equal(categorizeStory(stories[0].title, stories[0].summary, stories[0].tags), 'Artificial Intelligence');
  assert.equal(stories[0].imageUrl, 'https://techcrunch.com/wp-content/uploads/chip.jpg');
});

test('parseRssOrAtomXml parses Atom XML feed format', () => {
  const atomXml = `<?xml version="1.0" encoding="utf-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <title>The Verge</title>
    <entry>
      <title>Latest Browser Engine Update Ships WebAssembly Features</title>
      <link rel="alternate" type="text/html" href="https://www.theverge.com/2026/11/29/browser-wasm-update?ref=rss" />
      <published>2026-11-29T10:00:00Z</published>
      <summary type="html">&lt;p&gt;Major performance improvements have landed for WebAssembly GC.&lt;/p&gt;</summary>
    </entry>
  </feed>`;

  const stories = parseRssOrAtomXml(atomXml, 'The Verge');
  assert.equal(stories.length, 1);
  assert.equal(stories[0].title, 'Latest Browser Engine Update Ships WebAssembly Features');
  assert.equal(stories[0].link, 'https://www.theverge.com/2026/11/29/browser-wasm-update?ref=rss');
  assert.equal(normalizeStoryUrl(stories[0].link), 'https://www.theverge.com/2026/11/29/browser-wasm-update');
  assert.equal(stories[0].publisher, 'The Verge');
  assert.equal(categorizeStory(stories[0].title, stories[0].summary, stories[0].tags), 'Web Development');
  assert.ok(stories[0].summary.includes('Major performance improvements'));
});

test('renderInlineMarkdownSafe safely renders bold, italics, code, and links without XSS', () => {
  const markdownText = 'Learn **React 19** and *Tailwind CSS* with `npm install` at [Short Study Docs](https://fartiyal821.github.io/learn).';
  const html = renderInlineMarkdownSafe(markdownText);

  assert.ok(html.includes('<strong>React 19</strong>'));
  assert.ok(html.includes('<em>Tailwind CSS</em>'));
  assert.ok(html.includes('<code>npm install</code>'));
  assert.ok(html.includes('<a href="https://fartiyal821.github.io/learn" rel="noopener noreferrer">Short Study Docs</a>'));

  // XSS protection test
  const malicious = 'Test **bold** <script>alert("xss")</script> and [bad link](javascript:alert(1))';
  const safeHtml = renderInlineMarkdownSafe(malicious);

  assert.ok(!safeHtml.includes('<script>'));
  assert.ok(safeHtml.includes('&lt;script&gt;'));
  assert.ok(!safeHtml.includes('href="javascript:'));
});
