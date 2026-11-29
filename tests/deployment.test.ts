import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LEARN_ROUTE_DEFS,
  SITE_ORIGIN,
  STATIC_ROUTE_DEFS,
  validateNewsSearchIndex,
  validateSitemapXml
} from '../scripts/seo-artifacts.mjs';

const ROOT_DIR = process.cwd();
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const WORKFLOW_PATH = path.join(ROOT_DIR, '.github', 'workflows', 'deploy.yml');

test('GitHub Pages workflow is aligned with single main/docs deployment and avoids missing lockfile npm cache failures', () => {
  assert.ok(fs.existsSync(WORKFLOW_PATH), 'Missing .github/workflows/deploy.yml');
  const yml = fs.readFileSync(WORKFLOW_PATH, 'utf8');
  const hasNpmLock = fs.existsSync(path.join(ROOT_DIR, 'package-lock.json'));
  if (!hasNpmLock) {
    assert.ok(
      !/cache:\s*['"]?npm['"]?/.test(yml),
      'Workflow must not configure actions/setup-node cache: npm when package-lock.json is absent'
    );
  }
  assert.ok(yml.includes('REQUIRE_COMPLETE_SITEMAP'), 'CI build should enforce REQUIRE_COMPLETE_SITEMAP');
  assert.ok(!yml.includes('actions/deploy-pages'), 'Must not run competing Pages deploy-pages action alongside main /docs');
});

test('GitHub Pages docs/ production build contains complete static HTML, verified assets, valid sitemap, and zero /Shortstudy/ bugs', (t) => {
  if (!fs.existsSync(DOCS_DIR)) {
    t.skip('docs/ directory not built yet; run `npm run build:gh-pages` before deployment assertions.');
    return;
  }

  const requiredFiles = [
    'index.html',
    '404.html',
    'robots.txt',
    'sitemap.xml',
    'news-search-index.json',
    '.nojekyll'
  ];

  for (const def of STATIC_ROUTE_DEFS) {
    requiredFiles.push(def.route ? `${def.route}/index.html` : 'index.html');
  }
  for (const guide of LEARN_ROUTE_DEFS) {
    requiredFiles.push(`learn/${guide.slug}/index.html`);
  }

  for (const rel of requiredFiles) {
    const fullPath = path.join(DOCS_DIR, rel);
    assert.ok(fs.existsSync(fullPath), `Missing expected build artifact: docs/${rel}`);
  }

  const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
  assert.ok(!indexHtml.includes('/Shortstudy/'), 'Unexpected /Shortstudy/ base path found in docs/index.html');

  // Verify every referenced Vite JS/CSS asset in docs/index.html exists on disk
  const assetRefs = [...indexHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(assetRefs.length >= 2, 'Expected compiled JS and CSS assets in docs/index.html');
  for (const assetUrl of assetRefs) {
    const assetFile = path.join(DOCS_DIR, assetUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(assetFile), `Referenced asset missing on disk: docs${assetUrl}`);
  }

  assert.equal(indexHtml.match(/rel="canonical"/g)?.length, 1);
  assert.ok(indexHtml.includes('href="https://fartiyal821.github.io/"'));

  const html404 = fs.readFileSync(path.join(DOCS_DIR, '404.html'), 'utf8');
  assert.ok(!html404.includes('/Shortstudy/'));
  assert.ok(!html404.includes('rel="canonical"'), 'SPA 404 fallback must not hardcode homepage canonical');
  assert.ok(/<meta[^>]+name="robots"[^>]+noindex,\s*nofollow/i.test(html404), '404.html must include noindex, nofollow');

  const robotsTxt = fs.readFileSync(path.join(DOCS_DIR, 'robots.txt'), 'utf8');
  assert.match(robotsTxt, /Disallow:\s*\/admin/);
  assert.match(robotsTxt, /Sitemap:\s*https:\/\/fartiyal821\.github\.io\/sitemap\.xml/);

  // Validate search index & every published article static page
  const rawIndex = JSON.parse(fs.readFileSync(path.join(DOCS_DIR, 'news-search-index.json'), 'utf8'));
  validateNewsSearchIndex(rawIndex);

  const publishedSlugs = rawIndex.articles.map((a: { slug: string }) => a.slug);
  const sitemapXml = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
  validateSitemapXml(sitemapXml, {
    origin: SITE_ORIGIN,
    expectedArticleSlugs: publishedSlugs
  });

  for (const article of rawIndex.articles as Array<{ slug: string; title: string }>) {
    const articleHtmlPath = path.join(DOCS_DIR, 'news', article.slug, 'index.html');
    assert.ok(fs.existsSync(articleHtmlPath), `Missing static article HTML: docs/news/${article.slug}/index.html`);
    const articleHtml = fs.readFileSync(articleHtmlPath, 'utf8');
    assert.ok(!articleHtml.includes('/Shortstudy/'));
    assert.equal(articleHtml.match(/rel="canonical"/g)?.length, 1);
    assert.ok(articleHtml.includes(`href="${SITE_ORIGIN}/news/${article.slug}"`));
    assert.ok(articleHtml.includes('"@type":"NewsArticle"'));
    assert.ok(articleHtml.includes('<h1>'), `Missing <h1> in docs/news/${article.slug}/index.html`);
  }

  // Verify static content richness across all 11 static routes (no empty placeholders or duplicate metadata)
  for (const def of STATIC_ROUTE_DEFS) {
    const rel = def.route ? `${def.route}/index.html` : 'index.html';
    const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
    const expectedCanonical = def.route ? `${SITE_ORIGIN}/${def.route}` : `${SITE_ORIGIN}/`;
    assert.ok(!html.includes('/Shortstudy/'), `/Shortstudy/ leaked into docs/${rel}`);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, `Expected single canonical in docs/${rel}`);
    assert.ok(html.includes(`href="${expectedCanonical}"`), `Missing canonical ${expectedCanonical} in docs/${rel}`);
    assert.equal(html.match(/<title>/g)?.length, 1, `Duplicate <title> in docs/${rel}`);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `Expected single <h1> in docs/${rel}`);
    assert.ok(!/lorem ipsum|coming soon|placeholder/i.test(html), `Placeholder copy detected in docs/${rel}`);
    assert.ok((html.match(/<section[\s>]/g) || []).length >= 2, `Expected multi-section content in docs/${rel}`);
  }

  // Verify all 5 learning guides include rich educational material in static HTML
  for (const guide of LEARN_ROUTE_DEFS) {
    const rel = `learn/${guide.slug}/index.html`;
    const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
    assert.ok(!html.includes('/Shortstudy/'));
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.ok(html.includes(`href="${SITE_ORIGIN}/learn/${guide.slug}"`));
    assert.ok(html.includes('<pre><code>'), `Missing code examples in docs/${rel}`);
    assert.ok(html.includes('Expected Output'), `Missing Expected Output in docs/${rel}`);
    assert.ok(html.includes('Line-by-Line Breakdown'), `Missing Line-by-Line Breakdown in docs/${rel}`);
    assert.ok(html.includes('Common Mistake to Avoid'), `Missing Common Mistake in docs/${rel}`);
    assert.ok(html.includes('Quick Concept Check'), `Missing Quick Concept Check in docs/${rel}`);
    assert.ok(html.includes('Official Documentation References'), `Missing References in docs/${rel}`);
  }
});
