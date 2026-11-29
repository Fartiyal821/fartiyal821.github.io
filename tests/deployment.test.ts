import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = process.cwd();
const DOCS_DIR = path.join(ROOT_DIR, 'docs');

test('GitHub Pages docs/ production build contains required root-domain artifacts without /Shortstudy/ path bugs', (t) => {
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
    '.nojekyll',
    'news/index.html',
    'coding-notes/index.html',
    'affiliate-products/index.html',
    'about/index.html',
    'contact/index.html',
    'privacy-policy/index.html',
    'terms-and-conditions/index.html',
    'disclaimer/index.html',
    'affiliate-disclosure/index.html',
    'cookie-policy/index.html',
    'learn/python-programming/index.html',
    'learn/c-programming/index.html',
    'learn/cpp-object-oriented/index.html',
    'learn/web-development/index.html',
    'learn/computer-science-fundamentals/index.html'
  ];

  for (const rel of requiredFiles) {
    const fullPath = path.join(DOCS_DIR, rel);
    assert.ok(fs.existsSync(fullPath), `Missing expected build artifact: docs/${rel}`);
  }

  const indexHtml = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf8');
  assert.ok(!indexHtml.includes('/Shortstudy/'), 'Unexpected /Shortstudy/ base path found in docs/index.html');
  assert.match(indexHtml, /src="\/assets\/[^"]+\.js"/);
  assert.match(indexHtml, /href="\/assets\/[^"]+\.css"/);
  assert.equal(indexHtml.match(/rel="canonical"/g)?.length, 1);
  assert.ok(indexHtml.includes('href="https://fartiyal821.github.io/"'));

  const html404 = fs.readFileSync(path.join(DOCS_DIR, '404.html'), 'utf8');
  assert.ok(!html404.includes('/Shortstudy/'));
  assert.ok(!html404.includes('rel="canonical"'), 'SPA 404 fallback must not hardcode homepage canonical');

  const robotsTxt = fs.readFileSync(path.join(DOCS_DIR, 'robots.txt'), 'utf8');
  assert.match(robotsTxt, /Disallow:\s*\/admin/);
  assert.match(robotsTxt, /Sitemap:\s*https:\/\/fartiyal821\.github\.io\/sitemap\.xml/);

  const sitemapXml = fs.readFileSync(path.join(DOCS_DIR, 'sitemap.xml'), 'utf8');
  assert.ok(sitemapXml.includes('<loc>https://fartiyal821.github.io/news</loc>'));
  assert.ok(!sitemapXml.includes('/admin'));
});
