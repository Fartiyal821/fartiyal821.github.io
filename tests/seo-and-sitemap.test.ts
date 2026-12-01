import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildNewsSearchIndexJson,
  buildSitemapXml,
  fetchPublishedNewsFromFirestore,
  generateAllSeoArtifacts,
  normalizeArticleFromFirestoreDoc,
  renderStaticRouteHtml,
  SITE_ORIGIN,
  validateNewsSearchIndex,
  validatePublishedArticles,
  validateSitemapXml
} from '../scripts/seo-artifacts.mjs';

function makeFirestoreDoc(index: number, status = 'published') {
  const padded = String(index).padStart(3, '0');
  const day = String(((index - 1) % 28) + 1).padStart(2, '0');
  return {
    name: `projects/shortstudy-notes/databases/db/documents/news/news-${padded}`,
    updateTime: `2026-11-${day}T10:00:00Z`,
    fields: {
      status: { stringValue: status },
      slug: { stringValue: `published-story-${padded}` },
      title: { stringValue: `Published Story ${padded}` },
      excerpt: { stringValue: `Detailed summary for published story ${padded}.` },
      category: { stringValue: 'Technology' },
      author: { stringValue: 'Gaurav Fartiyal' },
      readingTimeMinutes: { integerValue: '3' },
      publishedAt: { timestampValue: `2026-11-${day}T08:00:00Z` },
      updatedAt: { timestampValue: `2026-11-${day}T09:00:00Z` },
      featuredImage: {
        mapValue: {
          fields: {
            url: { stringValue: '/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png' },
            alt: { stringValue: `Cover ${padded}` }
          }
        }
      },
      keywords: { arrayValue: { values: [{ stringValue: 'programming' }] } }
    }
  };
}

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

  const scheduledDoc = structuredClone(validDoc);
  scheduledDoc.fields.status.stringValue = 'scheduled';
  assert.equal(normalizeArticleFromFirestoreDoc(scheduledDoc), null);

  const badSlugDoc = structuredClone(validDoc);
  badSlugDoc.fields.slug.stringValue = '../admin';
  assert.equal(normalizeArticleFromFirestoreDoc(badSlugDoc), null);
});

test('buildSitemapXml uses official sitemaps.org namespace, excludes drafts/scheduled/admin, and deduplicates locs', () => {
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

  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(!xml.includes('sitemaps.com'));
  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/</loc>'));
  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/learn/python-programming/</loc>'));
  assert.ok(xml.includes('<loc>https://fartiyal821.github.io/news/published-release-notes/</loc>'));
  assert.equal(xml.match(/published-release-notes/g)?.length, 1);
  assert.ok(!xml.includes('secret-draft-post'));
  assert.ok(!xml.includes('future-scheduled-post'));
  assert.ok(!xml.includes('/admin'));

  const validation = validateSitemapXml(xml, {
    origin: SITE_ORIGIN,
    expectedArticleSlugs: ['published-release-notes']
  });
  assert.equal(validation.valid, true);
});

test('validateSitemapXml rejects sitemaps.com namespace, duplicate locs, off-origin URLs, /admin, bad lastmod, and missing slugs', () => {
  const validXml = buildSitemapXml({
    origin: SITE_ORIGIN,
    buildDate: '2026-11-29',
    newsArticles: [
      {
        slug: 'sample-article',
        status: 'published',
        publishedAt: '2026-11-29T05:00:00Z',
        updatedAt: '2026-11-29T06:00:00Z'
      }
    ]
  });

  assert.throws(
    () =>
      validateSitemapXml(
        validXml.replace('http://www.sitemaps.org/schemas/sitemap/0.9', 'http://www.sitemaps.com/schemas/sitemap/0.9')
      ),
    /sitemaps\.com|official sitemap namespace/i
  );

  assert.throws(
    () =>
      validateSitemapXml(
        validXml.replace(
          '</urlset>',
          '  <url><loc>https://fartiyal821.github.io/news/</loc><lastmod>2026-11-29</lastmod></url>\n</urlset>'
        )
      ),
    /Duplicate <loc>/i
  );

  assert.throws(
    () =>
      validateSitemapXml(
        validXml.replace('https://fartiyal821.github.io/about/', 'https://fartiyal821.github.io/about')
      ),
    /missing GitHub Pages trailing slash/i
  );

  assert.throws(
    () =>
      validateSitemapXml(
        validXml.replace('https://fartiyal821.github.io/about/', 'http://evil.example.com/about/')
      ),
    /Non-canonical or off-origin/i
  );

  assert.throws(
    () =>
      validateSitemapXml(
        validXml.replace(
          '</urlset>',
          '  <url><loc>https://fartiyal821.github.io/admin/</loc><lastmod>2026-11-29</lastmod></url>\n</urlset>'
        )
      ),
    /Private or error URL/i
  );

  assert.throws(
    () => validateSitemapXml(validXml.replace('<lastmod>2026-11-29</lastmod>', '<lastmod>invalid-date</lastmod>')),
    /Invalid <lastmod>/i
  );

  assert.throws(
    () =>
      validateSitemapXml(validXml, {
        origin: SITE_ORIGIN,
        expectedArticleSlugs: ['missing-published-slug']
      }),
    /missing from sitemap/i
  );
});

test('fetchPublishedNewsFromFirestore paginates beyond pageSize without an artificial cap and reports PARTIAL/FAILED explicitly', async () => {
  const docs = [1, 2, 3, 4, 5].map((n) => makeFirestoreDoc(n));
  const seenCursors: unknown[] = [];

  const res = await fetchPublishedNewsFromFirestore(
    {
      projectId: 'shortstudy-notes',
      firestoreDatabaseId: 'db',
      apiKey: 'fake-key'
    },
    async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}'));
      const startAt = body.structuredQuery?.startAt;
      seenCursors.push(startAt || null);
      if (!startAt) {
        return new Response(JSON.stringify([{ document: docs[0] }, { document: docs[1] }]), { status: 200 });
      }
      if (startAt.values[1]?.referenceValue === docs[1].name) {
        return new Response(JSON.stringify([{ document: docs[2] }, { document: docs[3] }]), { status: 200 });
      }
      return new Response(JSON.stringify([{ document: docs[4] }]), { status: 200 });
    },
    { pageSize: 2 }
  );

  assert.equal(res.status, 'COMPLETE');
  assert.equal(res.pagesFetched, 3);
  assert.equal(res.articles.length, 5);
  assert.equal(seenCursors[0], null);
  assert.ok(seenCursors[1]);
  assert.ok(seenCursors[2]);

  // Simulate mid-pagination failure -> PARTIAL state instead of falsely reporting COMPLETE
  let call = 0;
  const partialRes = await fetchPublishedNewsFromFirestore(
    {
      projectId: 'shortstudy-notes',
      firestoreDatabaseId: 'db',
      apiKey: 'fake-key'
    },
    async () => {
      call += 1;
      if (call === 1) {
        return new Response(JSON.stringify([{ document: docs[0] }, { document: docs[1] }]), { status: 200 });
      }
      return new Response('Gateway timeout', { status: 504 });
    },
    { pageSize: 2 }
  );

  assert.equal(partialRes.status, 'PARTIAL');
  assert.equal(partialRes.pagesFetched, 1);
  assert.equal(partialRes.articles.length, 2);
  assert.match(partialRes.reason || '', /504/);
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

test('buildNewsSearchIndexJson and validateNewsSearchIndex exclude drafts and verify count consistency', () => {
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
  assert.equal(validateNewsSearchIndex(index), true);

  assert.throws(
    () => validateNewsSearchIndex({ ...index, count: 999 }),
    /does not match articles length/i
  );
});

test('validatePublishedArticles flags missing metadata, invalid canonicals, and unpublished leaks', () => {
  const errs = validatePublishedArticles([
    {
      id: 'bad-1',
      slug: 'sample-slug',
      title: '',
      excerpt: '',
      author: '',
      status: 'draft',
      seo: { canonicalUrl: 'https://wrong-origin.example/news/sample-slug', rawSocialImage: 'javascript:alert(1)' },
      featuredImage: { rawUrl: 'javascript:alert(2)' }
    }
  ]);

  assert.ok(errs.some((e) => /Unpublished article/i.test(e)));
  assert.ok(errs.some((e) => /Missing title/i.test(e)));
  assert.ok(errs.some((e) => /Missing excerpt/i.test(e)));
  assert.ok(errs.some((e) => /Missing author/i.test(e)));
  assert.ok(errs.some((e) => /Invalid canonical URL/i.test(e)));
  assert.ok(errs.some((e) => /Invalid featured image URL/i.test(e)));
});

test('generateAllSeoArtifacts fails safely on strict builds and preserves valid cached sitemap/index when non-strict fetch fails', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shortstudy-seo-test-'));
  try {
    const publicDir = path.join(tempRoot, 'public');
    const outDir = path.join(tempRoot, 'dist');
    fs.mkdirSync(publicDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });

    fs.writeFileSync(
      path.join(tempRoot, 'firebase-applet-config.json'),
      JSON.stringify({ projectId: 'shortstudy-notes', firestoreDatabaseId: 'db', apiKey: 'fake' }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outDir, 'index.html'),
      '<!doctype html><html><head><title>Short Study</title></head><body><div id="root"></div></body></html>',
      'utf8'
    );

    const cachedSitemap = buildSitemapXml({
      origin: SITE_ORIGIN,
      buildDate: '2026-11-28',
      newsArticles: [
        {
          slug: 'cached-published-story',
          status: 'published',
          publishedAt: '2026-11-28T05:00:00Z',
          updatedAt: '2026-11-28T06:00:00Z'
        }
      ]
    });
    const cachedIndex = buildNewsSearchIndexJson([
      {
        id: 'cached-1',
        slug: 'cached-published-story',
        title: 'Cached Published Story',
        excerpt: 'Summary for cached published story.',
        category: 'Technology',
        author: 'Editor',
        status: 'published',
        publishedAt: '2026-11-28T05:00:00Z'
      }
    ]);
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), cachedSitemap, 'utf8');
    fs.writeFileSync(path.join(publicDir, 'news-search-index.json'), JSON.stringify(cachedIndex), 'utf8');

    // Strict mode MUST fail when Firestore fetch fails, without modifying public cache
    await assert.rejects(
      () =>
        generateAllSeoArtifacts({
          rootDir: tempRoot,
          outDir: 'dist',
          requireCompleteSitemap: true,
          fetchImpl: async () => new Response('Unavailable', { status: 503 })
        }),
      /Strict SEO build aborted/i
    );
    assert.equal(fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8'), cachedSitemap);

    // Non-strict mode MUST preserve valid cached public/sitemap.xml & public/news-search-index.json into dist/
    const fallbackResult = await generateAllSeoArtifacts({
      rootDir: tempRoot,
      outDir: 'dist',
      requireCompleteSitemap: false,
      fetchImpl: async () => new Response('Unavailable', { status: 503 })
    });
    assert.equal(fallbackResult.status, 'FAILED');
    assert.equal(fallbackResult.preservedCacheUsed, true);
    assert.ok(fs.readFileSync(path.join(outDir, 'sitemap.xml'), 'utf8').includes('cached-published-story'));
    assert.ok(fs.readFileSync(path.join(outDir, 'news-search-index.json'), 'utf8').includes('cached-published-story'));

    const html404 = fs.readFileSync(path.join(outDir, '404.html'), 'utf8');
    assert.ok(html404.includes('noindex, nofollow'));
    assert.ok(!html404.includes('rel="canonical"'));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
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
    canonicalUrl: 'https://fartiyal821.github.io/news/test-slug/',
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
  assert.ok(rendered.includes('href="https://fartiyal821.github.io/news/test-slug/"'));
  assert.ok(rendered.includes('content="https://fartiyal821.github.io/assets/aistudio/cover.png"'));
  assert.ok(rendered.includes('<meta property="article:published_time" content="2026-11-29T01:00:00Z" />'));
  assert.ok(!rendered.includes('</script><script>alert(1)'));
  assert.ok(rendered.includes('<main><h1>Test Heading</h1></main>'));
});

test('normalizeArticleFromFirestoreDoc applies verified pCloud editorial/image corrections without altering other articles', () => {
  const pcloudDoc = {
    name: 'projects/shortstudy-notes/databases/db/documents/news/news-1795947993724-8lvyy3',
    updateTime: '2026-11-29T10:00:00Z',
    fields: {
      status: { stringValue: 'published' },
      slug: { stringValue: 'pcloud-pass-cyberattack-email-exposure-login-alerts' },
      title: { stringValue: 'pCloud Pass Hit by Cyberattack, Exposing User Emails and Triggering Rogue Login Alerts' },
      excerpt: { stringValue: 'Old unverified excerpt.' },
      category: { stringValue: 'Technology' },
      author: { stringValue: 'Gaurav Fartiyal' },
      readingTimeMinutes: { integerValue: '5' },
      publishedAt: { timestampValue: '2026-11-29T08:00:00Z' },
      updatedAt: { timestampValue: '2026-11-29T09:00:00Z' },
      featuredImage: {
        mapValue: {
          fields: {
            url: { stringValue: 'https://blogger.googleusercontent.com/img/b/example-unverified.jpg' },
            alt: { stringValue: 'Old alt' },
            credit: { stringValue: 'Short Study Editorial / Tech Desk' }
          }
        }
      },
      keywords: { arrayValue: { values: [{ stringValue: 'pCloud' }] } }
    }
  };

  const normalizedPcloud = normalizeArticleFromFirestoreDoc(pcloudDoc);
  assert.ok(normalizedPcloud);
  assert.equal(
    normalizedPcloud.featuredImage.url,
    'https://fartiyal821.github.io/assets/aistudio/pcloud-vault-security.jpg'
  );
  assert.equal(normalizedPcloud.seo.socialImage, 'https://fartiyal821.github.io/assets/aistudio/pcloud-vault-security.jpg');
  assert.equal(normalizedPcloud.featuredImage.credit, 'Short Study Original Illustration');
  assert.ok(!normalizedPcloud.featuredImage.url.includes('blogger.googleusercontent.com'));
  assert.equal(normalizedPcloud.sources.length, 3);
  assert.ok(normalizedPcloud.sources.some((s: { name: string }) => s.name === 'SecurityWeek'));
  assert.ok(normalizedPcloud.sources.some((s: { name: string }) => s.name === 'BleepingComputer'));
  assert.ok(normalizedPcloud.sources.some((s: { name: string }) => s.name === 'The Hacker News'));

  // Unrelated doc must remain untouched
  const otherDoc = makeFirestoreDoc(2);
  const normalizedOther = normalizeArticleFromFirestoreDoc(otherDoc);
  assert.ok(normalizedOther);
  assert.equal(
    normalizedOther.featuredImage.url,
    'https://fartiyal821.github.io/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png'
  );
});

test('generateAllSeoArtifacts prunes empty category filters and embeds verified pCloud article & policy disclosures', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shortstudy-pruning-test-'));
  try {
    const publicDir = path.join(tempRoot, 'public');
    const outDir = path.join(tempRoot, 'dist');
    fs.mkdirSync(publicDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });

    fs.writeFileSync(
      path.join(tempRoot, 'firebase-applet-config.json'),
      JSON.stringify({ projectId: 'shortstudy-notes', firestoreDatabaseId: 'db', apiKey: 'fake' }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outDir, 'index.html'),
      '<!doctype html><html><head><title>Short Study</title></head><body><div id="root"></div></body></html>',
      'utf8'
    );

    const pcloudDoc = {
      name: 'projects/shortstudy-notes/databases/db/documents/news/news-1795947993724-8lvyy3',
      updateTime: '2026-11-29T10:00:00Z',
      fields: {
        status: { stringValue: 'published' },
        slug: { stringValue: 'pcloud-pass-cyberattack-email-exposure-login-alerts' },
        title: { stringValue: 'pCloud Pass Hit by Cyberattack, Exposing User Emails and Triggering Rogue Login Alerts' },
        excerpt: { stringValue: 'Unverified excerpt.' },
        category: { stringValue: 'Technology' },
        author: { stringValue: 'Gaurav Fartiyal' },
        readingTimeMinutes: { integerValue: '5' },
        publishedAt: { timestampValue: '2026-11-29T08:00:00Z' },
        updatedAt: { timestampValue: '2026-11-29T09:00:00Z' },
        featuredImage: {
          mapValue: {
            fields: {
              url: { stringValue: 'https://blogger.googleusercontent.com/img/b/example.jpg' },
              alt: { stringValue: 'Old alt' },
              credit: { stringValue: 'Short Study Editorial / Tech Desk' }
            }
          }
        }
      }
    };

    const pythonNoteDoc = {
      name: 'projects/shortstudy-notes/databases/db/documents/coding_notes/note-1',
      updateTime: '2026-11-29T10:00:00Z',
      fields: {
        isPublished: { booleanValue: true },
        title: { stringValue: 'Python Basics' },
        language: { stringValue: 'Python' },
        description: { stringValue: 'Concise Python notes.' },
        fileUrl: { stringValue: '/pdfs/python-basics.pdf' }
      }
    };

    const keyboardProductDoc = {
      name: 'projects/shortstudy-notes/databases/db/documents/affiliate_products/prod-1',
      updateTime: '2026-11-29T10:00:00Z',
      fields: {
        isPublished: { booleanValue: true },
        name: { stringValue: 'Zebronics Keyboard Combo' },
        category: { stringValue: 'Keyboards and Mice' },
        description: { stringValue: 'Everyday wired keyboard and mouse combo.' },
        affiliateUrl: { stringValue: 'https://example.com/keyboard' },
        disclosureStatus: { booleanValue: true }
      }
    };

    const result = await generateAllSeoArtifacts({
      rootDir: tempRoot,
      outDir: 'dist',
      requireCompleteSitemap: true,
      fetchImpl: async (_url: unknown, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body || '{}'));
        const collectionId = body.structuredQuery?.from?.[0]?.collectionId;
        if (collectionId === 'news') {
          return new Response(JSON.stringify([{ document: pcloudDoc }]), { status: 200 });
        }
        if (collectionId === 'coding_notes') {
          return new Response(JSON.stringify([{ document: pythonNoteDoc }]), { status: 200 });
        }
        if (collectionId === 'affiliate_products') {
          return new Response(JSON.stringify([{ document: keyboardProductDoc }]), { status: 200 });
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }
    });

    assert.equal(result.status, 'COMPLETE');

    const codingNotesHtml = fs.readFileSync(path.join(outDir, 'coding-notes', 'index.html'), 'utf8');
    assert.ok(codingNotesHtml.includes('Python (1)'));
    assert.ok(!codingNotesHtml.includes('?category=Java"'));
    assert.ok(!codingNotesHtml.includes('?category=CSS"'));

    const newsIndexHtml = fs.readFileSync(path.join(outDir, 'news', 'index.html'), 'utf8');
    assert.ok(newsIndexHtml.includes('Technology (1)'));
    assert.ok(!newsIndexHtml.includes('?category=Startups"'));

    const productsHtml = fs.readFileSync(path.join(outDir, 'affiliate-products', 'index.html'), 'utf8');
    assert.ok(productsHtml.includes('Keyboards and Mice (1)'));
    assert.ok(!productsHtml.includes('Audio Equipment'));

    const pcloudHtml = fs.readFileSync(
      path.join(outDir, 'news', 'pcloud-pass-cyberattack-email-exposure-login-alerts', 'index.html'),
      'utf8'
    );
    assert.ok(pcloudHtml.includes('https://fartiyal821.github.io/assets/aistudio/pcloud-vault-security.jpg'));
    assert.ok(!pcloudHtml.includes('blogger.googleusercontent.com'));
    assert.ok(pcloudHtml.includes('Short Study Original Illustration'));
    assert.ok(pcloudHtml.includes('https://www.securityweek.com/pcloud-says-hackers-accessed-encrypted-password-manager-data/'));
    assert.ok(pcloudHtml.includes('https://www.bleepingcomputer.com/news/security/pcloud-confirms-password-manager-hack-after-suspicious-login-alerts/'));

    const privacyHtml = fs.readFileSync(path.join(outDir, 'privacy-policy', 'index.html'), 'utf8');
    assert.ok(privacyHtml.includes('December 1, 2026'));
    assert.ok(privacyHtml.includes('contact_messages'));
    assert.ok(privacyHtml.includes('shortstudy_cookie_consent_v1'));
    assert.ok(privacyHtml.includes('no active Google Analytics'));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
