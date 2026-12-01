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
    'ads.txt',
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
  assert.ok(
    indexHtml.includes('<meta name="google-adsense-account" content="ca-pub-8208662455546800"'),
    'Missing google-adsense-account meta tag in docs/index.html'
  );
  assert.equal(
    indexHtml.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-8208662455546800/g)?.length,
    1,
    'Expected exactly one AdSense script tag in docs/index.html'
  );

  const adsTxt = fs.readFileSync(path.join(DOCS_DIR, 'ads.txt'), 'utf8').trim();
  assert.equal(adsTxt, 'google.com, pub-8208662455546800, DIRECT, f08c47fec0942fa0');

  const html404 = fs.readFileSync(path.join(DOCS_DIR, '404.html'), 'utf8');
  assert.ok(!html404.includes('/Shortstudy/'));
  assert.ok(!html404.includes('rel="canonical"'), 'SPA 404 fallback must not hardcode homepage canonical');
  assert.ok(/<meta[^>]+name="robots"[^>]+noindex,\s*nofollow/i.test(html404), '404.html must include noindex, nofollow');

  const robotsTxt = fs.readFileSync(path.join(DOCS_DIR, 'robots.txt'), 'utf8');
  assert.match(robotsTxt, /Disallow:\s*\/admin/);
  assert.match(robotsTxt, /User-agent:\s*Mediapartners-Google[\s\S]*Allow:\s*\//i);
  assert.match(robotsTxt, /Sitemap:\s*https:\/\/fartiyal821\.github\.io\/sitemap\.xml/);

  // Ensure workspace Paste_* files and unreferenced screenshots are excluded from deployed docs/assets/aistudio/
  const aistudioAssetsDir = path.join(DOCS_DIR, 'assets', 'aistudio');
  if (fs.existsSync(aistudioAssetsDir)) {
    const entries = fs.readdirSync(aistudioAssetsDir);
    for (const entry of entries) {
      assert.ok(!entry.startsWith('Paste_'), `Leaked paste file in docs/assets/aistudio/: ${entry}`);
    }
    assert.ok(entries.includes('Minimal_Blue_Coding_Symbol_97742d69.png'));
    assert.ok(entries.includes('logo-64.png'));
    const fullLogoSize = fs.statSync(path.join(aistudioAssetsDir, 'Minimal_Blue_Coding_Symbol_97742d69.png')).size;
    const uiLogoSize = fs.statSync(path.join(aistudioAssetsDir, 'logo-64.png')).size;
    assert.ok(fullLogoSize < 120 * 1024, `Expected compressed OG logo (<120KB), got ${fullLogoSize}B`);
    assert.ok(uiLogoSize < 10 * 1024, `Expected tiny UI icon (<10KB), got ${uiLogoSize}B`);
  }

  // Validate search index & every published article static page
  const rawIndex = JSON.parse(fs.readFileSync(path.join(DOCS_DIR, 'news-search-index.json'), 'utf8'));
  validateNewsSearchIndex(rawIndex);

  const publishedSlugs = rawIndex.articles.map((a: { slug: string }) => a.slug);
  const sitemapXml = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
  validateSitemapXml(sitemapXml, {
    origin: SITE_ORIGIN,
    expectedArticleSlugs: publishedSlugs
  });

  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();

  const assertHtmlIntegrity = (html: string, rel: string) => {
    assert.ok(!html.includes('/Shortstudy/'), `/Shortstudy/ leaked into docs/${rel}`);
    assert.equal(html.match(/<title>/g)?.length, 1, `Expected single <title> in docs/${rel}`);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `Expected single <h1> in docs/${rel}`);
    assert.ok(
      !/\b(lorem ipsum|coming soon|placeholder text|placeholder content|under construction)\b/i.test(html),
      `Placeholder copy detected in docs/${rel}`
    );
    assert.ok(
      !/didn['’]t claim|stronger comparison line|work it in|bajwalpur rampur road/i.test(html),
      `Accidental AI conversation text or personal residential address detected in docs/${rel}`
    );

    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    assert.ok(titleMatch && titleMatch[1].trim(), `Empty <title> in docs/${rel}`);
    assert.ok(descMatch && descMatch[1].trim(), `Empty meta description in docs/${rel}`);
    assert.ok(!seenTitles.has(titleMatch[1]), `Duplicate title "${titleMatch[1]}" in docs/${rel}`);
    assert.ok(!seenDescriptions.has(descMatch[1]), `Duplicate description in docs/${rel}`);
    seenTitles.add(titleMatch[1]);
    seenDescriptions.add(descMatch[1]);

    // Verify valid JSON-LD parsing
    const jsonLdMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(jsonLdMatches.length >= 1, `Missing JSON-LD structured data in docs/${rel}`);
    for (const m of jsonLdMatches) {
      JSON.parse(m[1]);
    }

    // Verify heading hierarchy (no h1 -> h3 skip without h2)
    const headingLevels = [...html.matchAll(/<h([1-6])[\s>]/gi)].map((m) => Number(m[1]));
    let sawH2 = false;
    for (const lvl of headingLevels) {
      if (lvl === 2) sawH2 = true;
      if (lvl === 3 && !sawH2) {
        throw new Error(`Heading hierarchy skip (h1 -> h3 before any h2) in docs/${rel}`);
      }
    }
  };

  for (const article of rawIndex.articles as Array<{ slug: string; title: string }>) {
    const rel = `news/${article.slug}/index.html`;
    const articleHtmlPath = path.join(DOCS_DIR, rel);
    assert.ok(fs.existsSync(articleHtmlPath), `Missing static article HTML: docs/${rel}`);
    const articleHtml = fs.readFileSync(articleHtmlPath, 'utf8');
    assertHtmlIntegrity(articleHtml, rel);
    assert.equal(articleHtml.match(/rel="canonical"/g)?.length, 1);
    assert.ok(articleHtml.includes(`href="${SITE_ORIGIN}/news/${article.slug}/"`));
    assert.ok(articleHtml.includes('"@type":"NewsArticle"'));
  }

  // Verify static content richness across all 11 static routes
  for (const def of STATIC_ROUTE_DEFS) {
    const rel = def.route ? `${def.route}/index.html` : 'index.html';
    const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
    const expectedCanonical = def.route ? `${SITE_ORIGIN}/${def.route}/` : `${SITE_ORIGIN}/`;
    assertHtmlIntegrity(html, rel);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, `Expected single canonical in docs/${rel}`);
    assert.ok(html.includes(`href="${expectedCanonical}"`), `Missing canonical ${expectedCanonical} in docs/${rel}`);
    assert.equal(
      html.match(/name="google-adsense-account"\s+content="ca-pub-8208662455546800"/g)?.length,
      1,
      `Expected single AdSense meta in docs/${rel}`
    );
    assert.equal(
      html.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-8208662455546800/g)?.length,
      1,
      `Expected single AdSense script in docs/${rel}`
    );
    assert.ok((html.match(/<section[\s>]/g) || []).length >= 2, `Expected multi-section content in docs/${rel}`);
  }

  // Verify all 5 learning guides include rich educational material in static HTML
  for (const guide of LEARN_ROUTE_DEFS) {
    const rel = `learn/${guide.slug}/index.html`;
    const html = fs.readFileSync(path.join(DOCS_DIR, rel), 'utf8');
    assertHtmlIntegrity(html, rel);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.ok(html.includes(`href="${SITE_ORIGIN}/learn/${guide.slug}/"`));
    assert.ok(html.includes('"@type":"TechArticle"'));
    assert.ok(html.includes('<pre><code>'), `Missing code examples in docs/${rel}`);
    assert.ok(html.includes('Expected Output'), `Missing Expected Output in docs/${rel}`);
    assert.ok(html.includes('Line-by-Line Breakdown'), `Missing Line-by-Line Breakdown in docs/${rel}`);
    assert.ok(html.includes('Common Mistake to Avoid'), `Missing Common Mistake in docs/${rel}`);
    assert.ok(html.includes('Quick Concept Check'), `Missing Quick Concept Check in docs/${rel}`);
    assert.ok(html.includes('Official Documentation References'), `Missing References in docs/${rel}`);
  }
});
