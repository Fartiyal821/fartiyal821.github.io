import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNewsSearchIndexJson,
  buildSitemapXml,
  fetchPublishedNewsFromFirestore,
  normalizeArticleFromFirestoreDoc,
  renderStaticRouteHtml,
  SITE_ORIGIN
} from '../scripts/seo-artifacts.mjs';

test('normalizeArticleFromFirestoreDoc accepts valid published articles and rejects drafts, scheduled, or invalid slugs', () => {
  const validDoc = {
    name: 'projects/p/databases/d/documents/news/news-1',
    updateTime: '2026-11-29T10:00:00Z',
    fields: {
      status: { stringValue: 'published' },
      slug: { stringValue: 'pcloud-pass-cyberattack-email-exposure' },
      title: { stringValue: 'pCloud Pass Advisory' },
      excerpt: { stringValue: 'Details on account security alerts.' },
      category: { stringValue: 'Cybersecurity' },
      author: { stringValue: 'Gaurav' },
      readingTimeMinutes: { integerValue: '3' },
      publishedAt: { timestampValue: '2026-11-29T08:00:00Z' },
      updatedAt: { timestampValue: '2026-11-29T09:00:00Z' },
      featuredImage: {
        mapValue: {
          fields: {
            url: { stringValue: '/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png' },
            alt: { stringValue: 'Advisory cover' }
          }
        }
      },
      keywords: { arrayValue: { values: [{ stringValue: 'cybersecurity' }] } }
    }
  };

  const normalized = normalizeArticleFromFirestoreDoc(validDoc);
  assert.ok(normalized);
  assert.equal(normalized.slug, 'pcloud-pass-cyberattack-email-exposure');
  assert.equal(
    normalized.seo.socialImage,
    'https://fartiyal821.github.io/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png'
  );

  const draftDoc = structuredClone(validDoc);
  draftDoc.fields.status.stringValue = 'draft';
  assert.equal(normalizeArticleFromFirestoreDoc(draftDoc), null);

  const badSlugDoc = structuredClone(validDoc);
  badSlugDoc.fields.slug.stringValue = '../admin';
  assert.equal(normalizeArticleFromFirestoreDoc(badSlugDoc), null);
});

test('buildSitemapXml excludes drafts, scheduled articles, and admin URLs while deduplicating locs', () => {
  const xml = buildSitemapXml({
    origin: SITE_ORIGIN,
    buildDate: '2026-11-29',
    newsArticles: [
      {
        slug: 'published-release-notes',
        status: 'published',
        publishedAt: '2026-11-29T05:00:00Z',
        updatedAt: '2026-11-29T06:00:00Z'
      },
      {
        slug: 'published-release-notes',
        status: 'published',
        publishedAt: '2026-11-29T05:00:00Z',
        updatedAt: '2026-11-29T06:00:00Z'
      },
      {
        slug: 'secret-draft-post',
        status: 'draft',
        publishedAt: null,
        updatedAt: '2026-11-29T06:00:00Z'
      },
      {
        slug: 'future-scheduled-post',
        status: 'scheduled',
        publishedAt: null,
        updatedAt: '2026-11-29T06:00:00Z'
      }
    ]
  });

  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/</loc>'));
  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/learn/python-programming</loc>'));
  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/news/published-release-notes</loc>'));
  assert.equal(xml.match(/published-release-notes/g)?.length, 1);
  assert.ok(!xml.includes('secret-draft-post'));
  assert.ok(!xml.includes('future-scheduled-post'));
  assert.ok(!xml.includes('/admin'));
});

test('buildNewsSearchIndexJson only includes published articles', () => {
  const index = buildNewsSearchIndexJson([
    {
      id: '1',
      slug: 'ok-post',
      title: 'OK Post',
      excerpt: 'Summary',
      category: 'Technology',
      author: 'Editor',
      status: 'published',
      publishedAt: '2026-11-29T00:00:00Z'
    },
    {
      id: '2',
      slug: 'hidden-draft',
      title: 'Hidden Draft',
      excerpt: 'Draft',
      category: 'Technology',
      author: 'Editor',
      status: 'draft',
      publishedAt: null
    }
  ]);

  assert.equal(index.count, 1);
  assert.equal(index.articles[0].slug, 'ok-post');
});

test('fetchPublishedNewsFromFirestore reports explicit FAILED state on HTTP errors instead of silent success', async () => {
  const res = await fetchPublishedNewsFromFirestore(
    {
      projectId: 'shortstudy-notes',
      firestoreDatabaseId: 'db',
      apiKey: 'fake-key'
    },
    async () => new Response('Server error', { status: 500 })
  );

  assert.equal(res.status, 'FAILED');
  assert.equal(res.articles.length, 0);
  assert.match(res.reason || '', /500/);
});

test('renderStaticRouteHtml enforces single canonical, absolute social image, XSS-safe JSON-LD, and root fallback body', () => {
  const baseHtml = `<!doctype html><html><head>
    <title>Default</title>
    <meta name="description" content="Default desc" />
    <link rel="canonical" href="https://fartiyal821.github.io/" />
    <meta property="og:url" content="https://fartiyal821.github.io/" />
  </head><body><div id="root"></div></body></html>`;

  const rendered = renderStaticRouteHtml({
    baseHtml,
    canonicalUrl: 'https://fartiyal821.github.io/news/test-slug',
    title: 'Test Title </script> & More',
    description: 'Article description',
    ogType: 'article',
    ogImage: '/assets/aistudio/cover.png',
    publishedTime: '2026-11-29T01:00:00Z',
    author: 'Gaurav',
    section: 'Technology',
    structuredData: { '@type': 'NewsArticle', headline: '</script><script>alert(1)</script>' },
    mainFallbackHtml: '<main><h1>Test Heading</h1></main>'
  });

  assert.equal(rendered.match(/rel="canonical"/g)?.length, 1);
  assert.ok(rendered.includes('href="https://fartiyal821.github.io/news/test-slug"'));
  assert.ok(rendered.includes('content="https://fartiyal821.github.io/assets/aistudio/cover.png"'));
  assert.ok(rendered.includes('<meta property="article:published_time" content="2026-11-29T01:00:00Z" />'));
  assert.ok(!rendered.includes('</script><script>alert(1)'));
  assert.ok(rendered.includes('<main><h1>Test Heading</h1></main>'));
});
