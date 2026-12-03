import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { CURRICULUM_MODULES } from '../src/data/curriculumData.mjs';
import { applyNewsEditorialCorrections } from '../src/data/newsEditorialOverrides.mjs';

export const SITE_ORIGIN = 'https://fartiyal821.github.io';
export const DEFAULT_LOGO_URL = '/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png';
export const CONTACT_EMAIL = 'gauravfartiyal751@gmail.com';
export const INSTAGRAM_HANDLE = '@shortstudy999';
export const INSTAGRAM_URL = 'https://www.instagram.com/shortstudy999/';

const SAFE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

const CODING_SUBJECTS = [
  'Python',
  'C Programming',
  'C++',
  'Java',
  'JavaScript',
  'HTML',
  'CSS',
  'SQL',
  'Data Structures and Algorithms',
  'Computer Science Fundamentals',
  'Web Development',
  'Other Programming Resources'
];

const NEWS_CATEGORIES_LIST = [
  'Artificial Intelligence',
  'Programming',
  'Web Development',
  'Cybersecurity',
  'Technology',
  'Startups',
  'Developer Tools',
  'Science & Innovation',
  'General Tech'
];

const PRODUCT_CATEGORIES_LIST = [
  'Programming Accessories',
  'Keyboards and Mice',
  'Laptops and Computers',
  'Developer Tools',
  'Audio Equipment',
  'Study Accessories',
  'Storage Devices',
  'Other Technology Products'
];

export const STATIC_ROUTE_DEFS = [
  {
    route: '',
    title: 'Short Study – Coding Notes, CS Guides & Tech News',
    description:
      'Free programming PDF notes, computer science guides, verified code examples, technology news, and curated developer gear on Short Study.',
    changefreq: 'weekly',
    priority: '1.0',
    h1: 'Learn to Code. Build Your Future.',
    summary:
      'Explore programming notes, computer science concepts, practical learning resources, technology news, and carefully selected technology products — all in one place.'
  },
  {
    route: 'coding-notes',
    title: 'Coding Notes & Printable Programming PDFs – Short Study',
    description:
      'Search and download original programming PDF notes and study structured coding guides across Python, C, C++, Web Development, and Computer Science.',
    changefreq: 'weekly',
    priority: '0.9',
    h1: 'Coding Notes Library',
    summary:
      'Open concise programming PDFs directly in your browser or study interactive topic guides with verified code examples below.'
  },
  {
    route: 'videos',
    title: 'Study Videos & Coding Walkthroughs – Short Study',
    description:
      'Watch structured programming tutorials, practical walkthroughs, and computer science study videos on Short Study.',
    changefreq: 'weekly',
    priority: '0.8',
    h1: 'Study Videos',
    summary:
      'Watch concise programming walkthroughs, core concept demonstrations, and computer science video lessons curated for students.'
  },
  {
    route: 'news',
    title: 'Short Study News – Technology, AI & Programming Updates',
    description:
      'Read curated technology news, developer tooling updates, programming language releases, and computer science developments on Short Study News.',
    changefreq: 'daily',
    priority: '0.9',
    h1: 'Short Study News',
    summary:
      'Clear, verified reporting on programming languages, developer tooling, artificial intelligence, cybersecurity, and modern software engineering.'
  },
  {
    route: 'affiliate-products',
    title: 'Recommended Tech Gear for Coders – Short Study',
    description:
      'Explore developer keyboards, laptops, audio equipment, storage devices, and study tools with clear specifications, trade-offs, and disclosures.',
    changefreq: 'weekly',
    priority: '0.8',
    h1: 'Technology & Study Gear',
    summary:
      'Practical hardware, developer tools, and study accessories selected for coding students and software engineers, listed with honest trade-offs and visible affiliate disclosures.'
  },
  {
    route: 'about',
    title: 'About Short Study – Coding Notes & CS Education',
    description:
      'Learn what Short Study is, why our platform was built for coding students and developers, and how we review study guides and tech gear.',
    changefreq: 'monthly',
    priority: '0.5',
    h1: 'About Short Study',
    summary:
      'An independent coding and computer science education platform focused on clear study notes, verifiable code examples, and practical developer resources.'
  },
  {
    route: 'contact',
    title: 'Contact Short Study – Feedback & Topic Requests',
    description:
      'Contact Short Study to request new programming PDF topics, report technical corrections, or ask questions about our educational resources.',
    changefreq: 'monthly',
    priority: '0.5',
    h1: 'Contact Short Study',
    summary:
      'Have a question about a coding guide, a suggestion for a new PDF topic, or a technical correction to share? Reach us via email, Instagram, or our contact form.'
  },
  {
    route: 'privacy-policy',
    title: 'Privacy Policy & Ad Disclosures – Short Study',
    description:
      'Privacy Policy explaining how Short Study handles contact inquiries, essential storage, Firebase services, Google AdSense cookies, and privacy rights.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Privacy Policy',
    summary:
      'Privacy Policy explaining how Short Study handles visitor information, contact form submissions, browser storage, Firebase services, and advertising disclosures.'
  },
  {
    route: 'terms-and-conditions',
    title: 'Terms and Conditions – Short Study',
    description:
      'Terms and Conditions governing personal educational use of Short Study guides, printable programming PDFs, acceptable use rules, and external links.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Terms and Conditions',
    summary:
      'Terms and Conditions governing non-commercial educational access to Short Study guides, PDF downloads, acceptable use, and external third-party links.'
  },
  {
    route: 'disclaimer',
    title: 'Educational Disclaimer & Code Notice – Short Study',
    description:
      'Educational and technical disclaimer for Short Study coding notes, compiled syntax examples, downloadable PDFs, and external product information.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Disclaimer',
    summary:
      'Educational purpose notice and verification guidance for code examples, study materials, and hardware specifications on Short Study.'
  },
  {
    route: 'affiliate-disclosure',
    title: 'Affiliate Disclosure – Short Study',
    description:
      'Transparent disclosure of Short Study affiliate links, commission practices, sponsored link attributes, and independent product criteria.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Affiliate Disclosure',
    summary:
      'Short Study disclosure statement explaining affiliate link attribution, commission transparency, and independent editorial criteria.'
  },
  {
    route: 'cookie-policy',
    title: 'Cookie Policy & Storage Controls – Short Study',
    description:
      'Details on how Short Study uses essential browser storage, optional analytics preferences, and advertising cookies with consent controls.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Cookie Policy',
    summary:
      'Overview of essential browser storage, consent preferences, optional analytics, and advertising cookie controls on Short Study.'
  }
];

export const LEARN_ROUTE_DEFS = CURRICULUM_MODULES.map((mod) => ({
  slug: mod.slug,
  category: mod.category,
  title: mod.title,
  description: mod.shortSummary,
  topics: mod.topics.map((t) => t.title)
}));

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderInlineMarkdownSafe(rawText) {
  if (!rawText) return '';
  const escaped = escapeHtml(String(rawText));
  return escaped
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s'")]+|\/[^\s'")]*)\)/g, (_m, label, url) => {
      return `<a href="${url}" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(^|[^*])\*([^*]+)\*([^*]|$)/g, '$1<em>$2</em>$3');
}

export function isSafeHttpOrSiteUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function toAbsoluteUrl(pathOrUrl, origin = SITE_ORIGIN) {
  const trimmed = String(pathOrUrl || '').trim();
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (!trimmed) return `${cleanOrigin}/`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!trimmed.startsWith('/')) return `${cleanOrigin}/${trimmed}`;
  return `${cleanOrigin}${trimmed}`;
}

export function toCanonicalUrl(pathOrUrl, origin = SITE_ORIGIN) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const trimmed = String(pathOrUrl || '').trim();
  if (!trimmed || trimmed === '/') return `${cleanOrigin}/`;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const base = `${parsed.protocol}//${parsed.host}`;
      const cleanPath = parsed.pathname.replace(/\/+$/, '');
      return cleanPath ? `${base}${cleanPath}/` : `${base}/`;
    } catch {
      return `${cleanOrigin}/`;
    }
  }
  const withoutQuery = trimmed.split(/[?#]/)[0] || '/';
  const normalized = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const cleanPath = normalized.replace(/\/+$/, '');
  return cleanPath ? `${cleanOrigin}${cleanPath}/` : `${cleanOrigin}/`;
}

export function parseFirestoreValue(valueObj) {
  if (!valueObj || typeof valueObj !== 'object') return null;
  if ('stringValue' in valueObj) return String(valueObj.stringValue);
  if ('booleanValue' in valueObj) return Boolean(valueObj.booleanValue);
  if ('integerValue' in valueObj) return Number(valueObj.integerValue);
  if ('doubleValue' in valueObj) return Number(valueObj.doubleValue);
  if ('timestampValue' in valueObj) return String(valueObj.timestampValue);
  if ('nullValue' in valueObj) return null;
  if ('arrayValue' in valueObj) {
    const values = valueObj.arrayValue?.values;
    return Array.isArray(values) ? values.map((entry) => parseFirestoreValue(entry)) : [];
  }
  if ('mapValue' in valueObj) {
    const out = {};
    const fields = valueObj.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function toIsoDate(value, fallbackIso) {
  if (!value) return fallbackIso;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : parsed.toISOString();
}

function toSitemapDate(isoString, fallbackDate) {
  if (!isoString) return fallbackDate;
  const parsed = new Date(isoString);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed.toISOString().slice(0, 10);
}

export function normalizeArticleFromFirestoreDoc(doc) {
  if (!doc || typeof doc !== 'object' || !doc.fields) return null;

  const raw = {};
  for (const [key, val] of Object.entries(doc.fields)) {
    raw[key] = parseFirestoreValue(val);
  }

  if (raw.status !== 'published') return null;

  const slug = typeof raw.slug === 'string' ? raw.slug.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!slug || !title || !SAFE_SLUG_PATTERN.test(slug)) {
    return null;
  }

  const docId = typeof doc.name === 'string' ? doc.name.split('/').pop() || slug : slug;
  const fallbackIso = toIsoDate(doc.updateTime || doc.createTime, new Date().toISOString());
  const publishedAtIso = toIsoDate(raw.publishedAt, fallbackIso);
  const updatedAtIso = toIsoDate(raw.updatedAt, publishedAtIso);

  const seoObj = raw.seo && typeof raw.seo === 'object' ? raw.seo : {};
  const featuredImageObj =
    raw.featuredImage && typeof raw.featuredImage === 'object' ? raw.featuredImage : {};

  const rawFeaturedUrl =
    typeof featuredImageObj.url === 'string' ? featuredImageObj.url.trim() : '';
  const rawSocialImage = typeof seoObj.socialImage === 'string' ? seoObj.socialImage.trim() : '';

  const socialImage = toAbsoluteUrl(rawSocialImage || rawFeaturedUrl || DEFAULT_LOGO_URL);
  const canonicalUrl = toCanonicalUrl(`/news/${slug}`);
  const excerpt = String(raw.excerpt || raw.subtitle || '').trim();
  const seoTitle = String(seoObj.title || `${title} – Short Study News`).trim();
  const seoDescription = String(seoObj.description || excerpt).trim();
  const keywords = Array.isArray(raw.keywords)
    ? raw.keywords.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const searchTokens = Array.isArray(raw.searchTokens)
    ? raw.searchTokens.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const content = Array.isArray(raw.content) ? raw.content : [];
  const images = Array.isArray(raw.images) ? raw.images : [];
  const videos = Array.isArray(raw.videos) ? raw.videos : [];
  const sources = Array.isArray(raw.sources) ? raw.sources : [];

  const normalizedArticle = {
    id: docId,
    slug,
    title,
    subtitle: String(raw.subtitle || '').trim(),
    category: String(raw.category || 'Technology').trim(),
    excerpt,
    author: String(raw.author || 'Short Study Editorial').trim(),
    status: 'published',
    isFeatured: Boolean(raw.isFeatured),
    readingTimeMinutes:
      typeof raw.readingTimeMinutes === 'number' && raw.readingTimeMinutes > 0
        ? Math.round(raw.readingTimeMinutes)
        : 2,
    publishedAt: publishedAtIso,
    updatedAt: updatedAtIso,
    featuredImage: {
      url: rawFeaturedUrl ? toAbsoluteUrl(rawFeaturedUrl) : toAbsoluteUrl(DEFAULT_LOGO_URL),
      rawUrl: rawFeaturedUrl,
      alt: String(featuredImageObj.alt || title),
      caption: String(featuredImageObj.caption || ''),
      credit: String(featuredImageObj.credit || ''),
      sourceUrl: String(featuredImageObj.sourceUrl || '')
    },
    content,
    images,
    videos,
    sources,
    publisher: typeof raw.publisher === 'string' ? raw.publisher.trim() : '',
    sourceUrl: typeof raw.sourceUrl === 'string' ? raw.sourceUrl.trim() : '',
    isAutomated: Boolean(raw.isAutomated),
    keywords,
    searchTokens,
    seo: {
      title: seoTitle,
      description: seoDescription,
      canonicalUrl,
      socialImage,
      rawSocialImage
    }
  };

  return applyNewsEditorialCorrections(normalizedArticle, {
    toAbsoluteUrl,
    isStaticBuild: true
  });
}

function postJsonNoKeepAlive(endpoint, bodyObj, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      endpoint,
      {
        method: 'POST',
        agent: false,
        headers: {
          'Content-Type': 'application/json',
          Connection: 'close'
        }
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({
            ok: (res.statusCode || 500) >= 200 && (res.statusCode || 500) < 300,
            status: res.statusCode || 500,
            async json() {
              return JSON.parse(text);
            }
          });
        });
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Firestore REST request timed out after ${timeoutMs}ms`));
    });
    req.on('error', reject);
    req.write(JSON.stringify(bodyObj));
    req.end();
  });
}

/**
 * Paginated Firestore REST runQuery across all published news articles without an arbitrary 500-doc cap.
 * Distinguishes COMPLETE, PARTIAL (when later pages fail), and FAILED (when no page completes).
 * @param {any} firebaseConfig
 * @param {typeof globalThis.fetch} [fetchImpl]
 * @param {{ pageSize?: number }} [options]
 */
export async function fetchPublishedNewsFromFirestore(
  firebaseConfig,
  fetchImpl,
  { pageSize = 200 } = {}
) {
  if (!firebaseConfig?.projectId || !firebaseConfig?.apiKey) {
    return {
      status: 'FAILED',
      articles: [],
      pagesFetched: 0,
      duplicateSlugs: [],
      validationErrors: [],
      reason: 'Missing projectId or apiKey in firebase-applet-config.json'
    };
  }

  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents:runQuery?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;

  const bySlug = new Map();
  const seenDocNames = new Set();
  const duplicateSlugs = [];
  const validationErrors = [];
  let pagesFetched = 0;
  let startAfterCursor = null;

  try {
    while (true) {
      const structuredQuery = {
        from: [{ collectionId: 'news' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'status' },
            op: 'EQUAL',
            value: { stringValue: 'published' }
          }
        },
        orderBy: [
          { field: { fieldPath: 'publishedAt' }, direction: 'DESCENDING' },
          { field: { fieldPath: '__name__' }, direction: 'DESCENDING' }
        ],
        limit: pageSize
      };

      if (startAfterCursor) {
        structuredQuery.startAt = {
          values: startAfterCursor,
          before: false
        };
      }

      const response =
        typeof fetchImpl === 'function'
          ? await fetchImpl(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ structuredQuery }),
              signal:
                typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                  ? AbortSignal.timeout(10000)
                  : undefined
            })
          : await postJsonNoKeepAlive(endpoint, { structuredQuery }, 10000);

      if (!response.ok) {
        return {
          status: pagesFetched > 0 ? 'PARTIAL' : 'FAILED',
          articles: Array.from(bySlug.values()),
          pagesFetched,
          duplicateSlugs,
          validationErrors,
          reason: `Firestore REST API returned HTTP ${response.status} on page ${pagesFetched + 1}`
        };
      }

      const payload = await response.json();
      if (!Array.isArray(payload)) {
        return {
          status: pagesFetched > 0 ? 'PARTIAL' : 'FAILED',
          articles: Array.from(bySlug.values()),
          pagesFetched,
          duplicateSlugs,
          validationErrors,
          reason: `Unexpected non-array JSON payload from Firestore runQuery on page ${pagesFetched + 1}`
        };
      }

      pagesFetched += 1;
      const docsInPage = payload.filter((row) => row && row.document);

      for (const row of docsInPage) {
        const doc = row.document;
        if (doc.name && seenDocNames.has(doc.name)) continue;
        if (doc.name) seenDocNames.add(doc.name);

        const rawStatus = parseFirestoreValue(doc.fields?.status);
        if (rawStatus !== 'published') {
          validationErrors.push(
            `Unexpected non-published document ${doc.name || '(unknown)'} status=${String(rawStatus)}`
          );
          continue;
        }

        const normalized = normalizeArticleFromFirestoreDoc(doc);
        if (!normalized) {
          validationErrors.push(
            `Article document ${doc.name || '(unknown)'} missing required title/slug or has invalid slug`
          );
          continue;
        }

        if (bySlug.has(normalized.slug)) {
          duplicateSlugs.push(normalized.slug);
          continue;
        }
        bySlug.set(normalized.slug, normalized);
      }

      if (docsInPage.length < pageSize) {
        break;
      }

      const lastDoc = docsInPage[docsInPage.length - 1].document;
      const lastPublishedField = lastDoc?.fields?.publishedAt;
      if (!lastDoc?.name || !lastPublishedField) {
        return {
          status: 'PARTIAL',
          articles: Array.from(bySlug.values()),
          pagesFetched,
          duplicateSlugs,
          validationErrors,
          reason: 'Pagination cursor missing publishedAt or document name on full page'
        };
      }

      startAfterCursor = [lastPublishedField, { referenceValue: lastDoc.name }];
    }

    const articles = Array.from(bySlug.values()).sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    return {
      status: 'COMPLETE',
      articles,
      pagesFetched,
      duplicateSlugs,
      validationErrors
    };
  } catch (err) {
    return {
      status: pagesFetched > 0 ? 'PARTIAL' : 'FAILED',
      articles: Array.from(bySlug.values()),
      pagesFetched,
      duplicateSlugs,
      validationErrors,
      reason: err instanceof Error ? err.message : String(err)
    };
  }
}

export function validatePublishedArticles(articles) {
  const errors = [];
  const seenSlugs = new Set();

  for (const article of articles) {
    if (!article || typeof article !== 'object') {
      errors.push('Encountered null/invalid article record.');
      continue;
    }
    if (article.status !== 'published') {
      errors.push(`Unpublished article leaked into public export: ${article.slug || article.id}`);
    }
    if (!article.title || !String(article.title).trim()) {
      errors.push(`Missing title for article ${article.slug || article.id}`);
    }
    if (!article.slug || !SAFE_SLUG_PATTERN.test(article.slug)) {
      errors.push(`Invalid or missing slug: ${String(article.slug)}`);
    } else if (seenSlugs.has(article.slug)) {
      errors.push(`Duplicate article slug detected: ${article.slug}`);
    } else {
      seenSlugs.add(article.slug);
    }
    if (!article.excerpt || !String(article.excerpt).trim()) {
      errors.push(`Missing excerpt/meta description for article ${article.slug}`);
    }
    if (!article.author || !String(article.author).trim()) {
      errors.push(`Missing author for article ${article.slug}`);
    }
    const expectedCanonical = toCanonicalUrl(`/news/${article.slug}`);
    if (!article.seo?.canonicalUrl || article.seo.canonicalUrl !== expectedCanonical) {
      errors.push(`Invalid canonical URL for ${article.slug}: ${article.seo?.canonicalUrl}`);
    }
    if (article.featuredImage?.rawUrl && !isSafeHttpOrSiteUrl(article.featuredImage.rawUrl)) {
      errors.push(`Invalid featured image URL for ${article.slug}: ${article.featuredImage.rawUrl}`);
    }
    if (article.seo?.rawSocialImage && !isSafeHttpOrSiteUrl(article.seo.rawSocialImage)) {
      errors.push(`Invalid social image URL for ${article.slug}: ${article.seo.rawSocialImage}`);
    }
  }

  return errors;
}

/**
 * Best-effort non-blocking fetch of published coding notes, affiliate products, and global settings
 * for richer static HTML generation without blocking offline builds.
 */
async function fetchPublishedCatalogForStaticHtml(firebaseConfig, fetchImpl) {
  const empty = {
    codingNotes: [],
    affiliateProducts: [],
    videos: [],
    siteSettings: {
      contactEmail: CONTACT_EMAIL,
      instagramHandle: INSTAGRAM_HANDLE,
      instagramUrl: INSTAGRAM_URL
    }
  };
  if (!firebaseConfig?.projectId || !firebaseConfig?.apiKey) return empty;

  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents`;
  const runQueryEndpoint = `${baseDocUrl}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

  const postQuery = async (structuredQuery) => {
    const response =
      typeof fetchImpl === 'function'
        ? await fetchImpl(runQueryEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ structuredQuery })
          })
        : await postJsonNoKeepAlive(runQueryEndpoint, { structuredQuery }, 8000);
    if (!response.ok) return [];
    const payload = await response.json();
    return Array.isArray(payload) ? payload.filter((row) => row && row.document).map((r) => r.document) : [];
  };

  try {
    const [noteDocs, productDocs, videoDocs] = await Promise.all([
      postQuery({
        from: [{ collectionId: 'coding_notes' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'isPublished' },
            op: 'EQUAL',
            value: { booleanValue: true }
          }
        },
        limit: 100
      }).catch(() => []),
      postQuery({
        from: [{ collectionId: 'affiliate_products' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'isPublished' },
            op: 'EQUAL',
            value: { booleanValue: true }
          }
        },
        limit: 100
      }).catch(() => []),
      postQuery({
        from: [{ collectionId: 'videos' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'published' },
            op: 'EQUAL',
            value: { booleanValue: true }
          }
        },
        limit: 100
      }).catch(() => [])
    ]);

    const codingNotes = noteDocs
      .map((doc) => {
        const raw = {};
        for (const [k, v] of Object.entries(doc.fields || {})) raw[k] = parseFirestoreValue(v);
        if (!raw.isPublished || !raw.title) return null;
        return {
          title: String(raw.title).trim(),
          description: String(raw.description || '').trim(),
          language: String(raw.language || 'Programming').trim(),
          fileUrl: String(raw.fileUrl || '').trim()
        };
      })
      .filter(Boolean);

    const affiliateProducts = productDocs
      .map((doc) => {
        const raw = {};
        for (const [k, v] of Object.entries(doc.fields || {})) raw[k] = parseFirestoreValue(v);
        if (!raw.isPublished || !raw.name) return null;
        return {
          name: String(raw.name).trim(),
          category: String(raw.category || 'Developer Tools').trim(),
          description: String(raw.description || '').trim(),
          specifications: String(raw.specifications || '').trim(),
          suitableAudience: String(raw.suitableAudience || '').trim(),
          advantages: String(raw.advantages || '').trim(),
          limitations: String(raw.limitations || '').trim(),
          affiliateUrl: String(raw.affiliateUrl || '').trim(),
          disclosureStatus: Boolean(raw.disclosureStatus ?? true)
        };
      })
      .filter(Boolean);

    const videos = videoDocs
      .map((doc) => {
        const raw = {};
        for (const [k, v] of Object.entries(doc.fields || {})) raw[k] = parseFirestoreValue(v);
        const docId = String(doc.name || '').split('/').pop() || '';
        if (!raw.published || !raw.title || !docId) return null;
        return {
          id: docId,
          title: String(raw.title).trim(),
          description: String(raw.description || '').trim()
        };
      })
      .filter(Boolean);

    return {
      codingNotes,
      affiliateProducts,
      videos,
      siteSettings: empty.siteSettings
    };
  } catch {
    return empty;
  }
}

/**
 * Validates generated sitemap XML strictly against sitemaps.org 0.9 requirements.
 * Throws an Error if invalid so builds cannot publish broken sitemaps.
 * @param {string} xml
 * @param {{ origin?: string; expectedArticleSlugs?: string[] }} [options]
 */
export function validateSitemapXml(
  xml,
  { origin = SITE_ORIGIN, expectedArticleSlugs = [] } = {}
) {
  const errors = [];
  const text = String(xml || '');
  const cleanOrigin = origin.replace(/\/+$/, '');

  if (!text.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('Missing XML UTF-8 declaration.');
  }
  if (!text.includes(`<urlset xmlns="${SITEMAP_NS}">`)) {
    errors.push(`Missing official sitemap namespace xmlns="${SITEMAP_NS}".`);
  }
  if (text.includes('sitemaps.com')) {
    errors.push('Forbidden sitemaps.com namespace reference detected.');
  }
  if (!text.trim().endsWith('</urlset>')) {
    errors.push('Missing closing </urlset> tag.');
  }

  const urlBlocks = [...text.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  if (urlBlocks.length === 0) {
    errors.push('Sitemap contains zero <url> entries.');
  }

  const openCount = (text.match(/<url>/g) || []).length;
  const closeCount = (text.match(/<\/url>/g) || []).length;
  if (openCount !== closeCount || openCount !== urlBlocks.length) {
    errors.push('Malformed <url>...</url> structure in sitemap XML.');
  }

  const seenLocs = new Set();
  for (const match of urlBlocks) {
    const block = match[1];
    const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locMatch) {
      errors.push('Sitemap <url> entry missing <loc>.');
      continue;
    }
    const loc = locMatch[1].trim();
    if (!loc.startsWith(`${cleanOrigin}/`) && loc !== `${cleanOrigin}/`) {
      errors.push(`Non-canonical or off-origin <loc>: ${loc}`);
    }
    if (!loc.endsWith('/')) {
      errors.push(`Sitemap <loc> missing GitHub Pages trailing slash: ${loc}`);
    }
    if (seenLocs.has(loc)) {
      errors.push(`Duplicate <loc> detected: ${loc}`);
    }
    seenLocs.add(loc);

    if (/\/admin\b|\/login\b|\/404(\.html)?\b/i.test(loc)) {
      errors.push(`Private or error URL included in sitemap: ${loc}`);
    }

    const lastmodMatch = block.match(/<lastmod>([^<]+)<\/lastmod>/);
    if (!lastmodMatch || !/^\d{4}-\d{2}-\d{2}$/.test(lastmodMatch[1].trim())) {
      errors.push(`Invalid <lastmod> date for ${loc}: ${lastmodMatch?.[1] || 'missing'}`);
    }

    const priorityMatch = block.match(/<priority>([^<]+)<\/priority>/);
    if (priorityMatch) {
      const p = Number(priorityMatch[1].trim());
      if (Number.isNaN(p) || p < 0 || p > 1) {
        errors.push(`Invalid <priority> for ${loc}: ${priorityMatch[1]}`);
      }
    }
  }

  // Check for raw unescaped ampersands outside XML entities
  if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(text)) {
    errors.push('Unescaped ampersand (&) found in sitemap XML.');
  }

  for (const slug of expectedArticleSlugs) {
    const expectedLoc = toCanonicalUrl(`/news/${slug}`, cleanOrigin);
    if (!seenLocs.has(expectedLoc)) {
      errors.push(`Published news article missing from sitemap: ${expectedLoc}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid sitemap XML:\n- ${errors.join('\n- ')}`);
  }

  return {
    valid: true,
    urlCount: seenLocs.size
  };
}

export function validateNewsSearchIndex(indexObj) {
  if (!indexObj || typeof indexObj !== 'object' || !Array.isArray(indexObj.articles)) {
    throw new Error('Invalid news-search-index.json: missing articles array.');
  }
  if (indexObj.count !== indexObj.articles.length) {
    throw new Error(
      `Invalid news-search-index.json: count (${indexObj.count}) does not match articles length (${indexObj.articles.length}).`
    );
  }
  const seen = new Set();
  for (const item of indexObj.articles) {
    if (!item?.slug || !SAFE_SLUG_PATTERN.test(String(item.slug))) {
      throw new Error(`Invalid article slug in news-search-index.json: ${String(item?.slug)}`);
    }
    if (seen.has(item.slug)) {
      throw new Error(`Duplicate article slug in news-search-index.json: ${item.slug}`);
    }
    seen.add(item.slug);
    if (item.status && item.status !== 'published') {
      throw new Error(`Unpublished article in news-search-index.json: ${item.slug}`);
    }
  }
  return true;
}

/**
 * @param {{ origin?: string; newsArticles?: Array<Record<string, any>>; buildDate?: string }} [options]
 */
export function buildSitemapXml({
  origin = SITE_ORIGIN,
  newsArticles = [],
  buildDate = new Date().toISOString().slice(0, 10)
} = {}) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const seenLocs = new Set();
  const entries = [];

  const pushEntry = ({ loc, lastmod, changefreq, priority }) => {
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push({ loc, lastmod, changefreq, priority });
  };

  for (const def of STATIC_ROUTE_DEFS) {
    const loc = def.route ? toCanonicalUrl(`/${def.route}`, cleanOrigin) : `${cleanOrigin}/`;
    pushEntry({
      loc,
      lastmod: buildDate,
      changefreq: def.changefreq,
      priority: def.priority
    });
  }

  for (const guide of LEARN_ROUTE_DEFS) {
    pushEntry({
      loc: toCanonicalUrl(`/learn/${guide.slug}`, cleanOrigin),
      lastmod: buildDate,
      changefreq: 'weekly',
      priority: '0.8'
    });
  }

  for (const article of newsArticles) {
    if (!article || article.status !== 'published') continue;
    const slug = String(article.slug || '').trim();
    if (!slug || !SAFE_SLUG_PATTERN.test(slug)) continue;
    pushEntry({
      loc: toCanonicalUrl(`/news/${slug}`, cleanOrigin),
      lastmod: toSitemapDate(article.updatedAt || article.publishedAt, buildDate),
      changefreq: 'weekly',
      priority: '0.8'
    });
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="${SITEMAP_NS}">`
  ];

  for (const item of entries) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(item.loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
    lines.push(`    <changefreq>${escapeXml(item.changefreq)}</changefreq>`);
    lines.push(`    <priority>${escapeXml(item.priority)}</priority>`);
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

/**
 * @param {Array<Record<string, any>>} [newsArticles]
 */
export function buildNewsSearchIndexJson(newsArticles = []) {
  const published = newsArticles
    .filter((a) => a && a.status === 'published' && SAFE_SLUG_PATTERN.test(String(a.slug || '')))
    .map((a) => ({
      id: a.id || a.slug,
      slug: a.slug,
      title: a.title,
      subtitle: a.subtitle || '',
      excerpt: a.excerpt || '',
      category: a.category || 'Technology',
      author: a.author || 'Short Study Editorial',
      publishedAt: a.publishedAt,
      updatedAt: a.updatedAt || a.publishedAt,
      readingTimeMinutes: a.readingTimeMinutes || 2,
      isFeatured: Boolean(a.isFeatured),
      featuredImageUrl: a.featuredImage?.url || '',
      featuredImageAlt: a.featuredImage?.alt || a.title,
      keywords: Array.isArray(a.keywords) ? a.keywords : [],
      searchTokens: Array.isArray(a.searchTokens) ? a.searchTokens : []
    }));

  return {
    generatedAt: new Date().toISOString(),
    count: published.length,
    articles: published
  };
}

function serializeJsonLdSafe(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * @param {{
 *   baseHtml: string;
 *   canonicalUrl?: string;
 *   title: string;
 *   description: string;
 *   ogType?: string;
 *   ogImage?: string;
 *   publishedTime?: string;
 *   modifiedTime?: string;
 *   author?: string;
 *   section?: string;
 *   robots?: string;
 *   structuredData?: unknown;
 *   mainFallbackHtml?: string;
 * }} options
 */
export function renderStaticRouteHtml({
  baseHtml,
  canonicalUrl = '',
  title,
  description,
  ogType = 'website',
  ogImage = `${SITE_ORIGIN}${DEFAULT_LOGO_URL}`,
  publishedTime = '',
  modifiedTime = '',
  author = '',
  section = '',
  robots = '',
  structuredData = null,
  mainFallbackHtml = ''
}) {
  const absOgImage = toAbsoluteUrl(ogImage);
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\s+(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+|article:[^"']+)["'][^>]*>\s*/gi, '')
    .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<script\s+id=["']shortstudy-jsonld["'][\s\S]*?<\/script>\s*/gi, '');

  const headTags = [
    `    <title>${escapeHtml(title)}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`
  ];

  if (robots) {
    headTags.push(`    <meta name="robots" content="${escapeHtml(robots)}" />`);
  }
  if (canonicalUrl) {
    headTags.push(`    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
    headTags.push(`    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  }

  headTags.push(
    `    <meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `    <meta property="og:site_name" content="Short Study" />`,
    `    <meta property="og:title" content="${escapeHtml(title)}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:image" content="${escapeHtml(absOgImage)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtml(absOgImage)}" />`
  );

  if (ogType === 'article') {
    if (publishedTime) {
      headTags.push(
        `    <meta property="article:published_time" content="${escapeHtml(publishedTime)}" />`
      );
    }
    if (modifiedTime) {
      headTags.push(
        `    <meta property="article:modified_time" content="${escapeHtml(modifiedTime)}" />`
      );
    }
    if (author) {
      headTags.push(`    <meta property="article:author" content="${escapeHtml(author)}" />`);
    }
    if (section) {
      headTags.push(`    <meta property="article:section" content="${escapeHtml(section)}" />`);
    }
  }

  if (structuredData) {
    headTags.push(
      `    <script id="shortstudy-jsonld" type="application/ld+json">${serializeJsonLdSafe(
        structuredData
      )}</script>`
    );
  }

  html = html.replace(/<\/head>/i, `${headTags.join('\n')}\n  </head>`);

  if (mainFallbackHtml) {
    html = html.replace(
      /<div id="root"><\/div>/i,
      `<div id="root">\n${mainFallbackHtml}\n    </div>`
    );
  }

  return html;
}

function renderNavHeaderHtml() {
  return `<header style="border-bottom:1px solid rgba(255,255,255,0.08);padding:16px 24px">
        <nav aria-label="Main navigation">
          <a href="/">Short Study</a> ·
          <a href="/coding-notes/">Coding Notes</a> ·
          <a href="/videos/">Videos</a> ·
          <a href="/news/">News</a> ·
          <a href="/affiliate-products/">Affiliate Products</a> ·
          <a href="/about/">About Us</a> ·
          <a href="/contact/">Contact Us</a>
        </nav>
      </header>`;
}

function renderFooterFallbackHtml() {
  return `<footer style="border-top:1px solid rgba(255,255,255,0.08);padding:24px;margin-top:48px">
        <nav aria-label="Footer navigation">
          <p><strong>Explore:</strong> <a href="/coding-notes/">Coding Notes</a> · <a href="/news/">Short Study News</a> · <a href="/affiliate-products/">Affiliate Products</a> · <a href="/learn/python-programming/">Python Guide</a> · <a href="/learn/web-development/">Web Development</a> · <a href="/learn/computer-science-fundamentals/">CS Fundamentals</a></p>
          <p><strong>Information:</strong> <a href="/about/">About Us</a> · <a href="/contact/">Contact Us</a> · <a href="/privacy-policy/">Privacy Policy</a> · <a href="/terms-and-conditions/">Terms and Conditions</a> · <a href="/disclaimer/">Disclaimer</a> · <a href="/affiliate-disclosure/">Affiliate Disclosure</a> · <a href="/cookie-policy/">Cookie Policy</a></p>
        </nav>
        <p>© ${new Date().getFullYear()} Short Study · <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> · <a href="${INSTAGRAM_URL}" rel="noopener noreferrer">Instagram (${INSTAGRAM_HANDLE})</a></p>
      </footer>`;
}

function renderBreadcrumbsHtml(items) {
  return `<nav aria-label="Breadcrumb" style="font-size:0.875rem;margin-bottom:16px">${items
    .map((item) =>
      item.to ? `<a href="${escapeHtml(item.to)}">${escapeHtml(item.label)}</a>` : `<span>${escapeHtml(item.label)}</span>`
    )
    .join(' / ')}</nav>`;
}

function renderHomeStaticMainHtml(publishedArticles) {
  const latestNewsHtml =
    publishedArticles.length > 0
      ? `<section>
          <h2>Latest Technology News</h2>
          <ul>${publishedArticles
            .slice(0, 6)
            .map(
              (a) =>
                `<li><a href="/news/${escapeHtml(a.slug)}/">${escapeHtml(a.title)}</a> (${escapeHtml(
                  a.category
                )}) — ${escapeHtml(a.excerpt)}</li>`
            )
            .join('')}</ul>
          <p><a href="/news/">Browse all Short Study News articles</a></p>
        </section>`
      : `<section>
          <h2>Short Study News</h2>
          <p>Read verified reporting on programming languages, artificial intelligence, cybersecurity, web engineering, and developer tooling on <a href="/news/">Short Study News</a>.</p>
        </section>`;

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        <section>
          <p>Structured Programming &amp; Computer Science Education</p>
          <h1>Learn to Code. Build Your Future.</h1>
          <p>Explore programming notes, computer science concepts, practical learning resources, technology news, and carefully selected technology products — all in one place.</p>
          <p><a href="/coding-notes/">Explore Coding Notes</a> · <a href="/news/">Read Tech News</a> · <a href="/affiliate-products/">Browse Study Gear</a></p>
        </section>
        <section>
          <h2>Built for Clarity, Technical Accuracy, and Steady Progress</h2>
          <p>Short Study is an independent educational platform created for school learners, beginner programmers, computer science undergraduates, and working developers who want concise, well-structured study material without paywalls.</p>
          <p>Every study module pairs clear concept explanations with verified syntax examples, expected outputs, line-by-line breakdowns, downloadable PDF reference sheets, and transparently disclosed hardware recommendations.</p>
        </section>
        <section>
          <h2>Programming Languages &amp; Core Tracks</h2>
          <ul>
            <li><a href="/coding-notes/?category=Python">Python</a> — Variables, functions, data structures, OOP, and downloadable PDF study sheets.</li>
            <li><a href="/learn/c-programming/">C Programming</a> — Memory layout, arrays, functions, pointers, and structures.</li>
            <li><a href="/learn/cpp-object-oriented/">C++</a> — Classes, constructors, RAII, inheritance, and polymorphism.</li>
            <li><a href="/learn/web-development/">JavaScript</a> — Modern ES syntax, asynchronous patterns, and DOM safety.</li>
            <li><a href="/learn/web-development/">HTML &amp; CSS</a> — Semantic markup, Flexbox, CSS Grid, and responsive layouts.</li>
            <li><a href="/learn/computer-science-fundamentals/">SQL &amp; Databases</a> — Relational modeling, normalization, and structured queries.</li>
            <li><a href="/learn/computer-science-fundamentals/">Data Structures and Algorithms</a> — Complexity analysis, trees, graphs, sorting, and searching.</li>
            <li><a href="/learn/computer-science-fundamentals/">Computer Science Fundamentals</a> — Operating systems, networking protocols, and software engineering.</li>
          </ul>
        </section>
        <section>
          <h2>Original Programming Study Guides</h2>
          <ul>${CURRICULUM_MODULES.map(
            (mod) =>
              `<li><a href="/learn/${escapeHtml(mod.slug)}/">${escapeHtml(mod.title)}</a> — ${escapeHtml(
                mod.shortSummary
              )}</li>`
          ).join('')}</ul>
        </section>
        ${latestNewsHtml}
        <section>
          <h2>Recommended Tech &amp; Study Gear</h2>
          <p>Browse keyboards, laptops, audio equipment, storage devices, and developer accessories with specifications, advantages, limitations, and explicit affiliate disclosures on our <a href="/affiliate-products/">Affiliate Products</a> page. Learn how links are disclosed in our <a href="/affiliate-disclosure/">Affiliate Disclosure</a>.</p>
        </section>
        <section>
          <h2>Frequently Asked Questions</h2>
          <h3>Are the programming notes on Short Study free to read and download?</h3>
          <p>Yes. All published coding notes and reference PDFs on Short Study are freely accessible to students, beginners, and developers without requiring registration or paywalls.</p>
          <h3>How are PDF coding notes organized and kept accurate?</h3>
          <p>Every note is categorized by language or computer science subject, accompanied by clear explanations, verified syntax examples, and update timestamps.</p>
          <h3>How does Short Study select recommended technology products?</h3>
          <p>Our Affiliate Products section highlights practical hardware and tools relevant to programming students and developers, noting key specifications, suitable audiences, advantages, and limitations alongside transparent affiliate disclosures.</p>
          <h3>Can I request a specific programming topic or report a technical correction?</h3>
          <p>Yes. Use the <a href="/contact/">Contact Us</a> page or email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> to suggest new study guides or flag any technical improvement.</p>
        </section>
        <section>
          <h2>Educational Disclaimer</h2>
          <p>All programming notes, syntax examples, and computer science tutorials on Short Study are published strictly for educational reference. See our full <a href="/disclaimer/">Disclaimer</a>.</p>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function sanitizeEditorialDescriptionText(raw) {
  let text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  text = text
    .replace(
      /(?:^|\n)\s*---+\s*\n[\s\S]*?(?:didn['’]t claim|stronger comparison line|tell me what|work it in|as an ai|here is a |let me know if you want)[\s\S]*$/i,
      ''
    )
    .trim();
  text = text
    .replace(
      /(?:^|\n)\s*(?:I didn['’]t claim[^\n]*|If you want a stronger comparison[^\n]*|Let me know if you(?:'d| would) like[^\n]*)\s*$/gi,
      ''
    )
    .trim();
  text = text.replace(/\n\s*---+\s*$/, '').trim();
  text = text.replace(/\bBy Short study\./g, 'By Short Study.');
  text = text.replace(/,\s*$/, '.');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function formatCatalogPlainSummary(raw) {
  return sanitizeEditorialDescriptionText(raw)
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatCatalogSpecsText(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\t+/g, ': ').trim())
    .filter(Boolean)
    .join(' · ');
}

function renderCodingNotesStaticMainHtml(codingNotes = []) {
  const noteCounts = new Map();
  for (const note of codingNotes) {
    if (note?.language) {
      noteCounts.set(note.language, (noteCounts.get(note.language) || 0) + 1);
    }
  }
  const activeSubjects = CODING_SUBJECTS.filter((cat) => (noteCounts.get(cat) || 0) > 0);

  const publishedNotesSection =
    codingNotes.length > 0
      ? `<section>
          <h2>Published Coding Notes PDFs (${codingNotes.length})</h2>
          <ul>${codingNotes
            .map((note) => {
              const safeUrl = isSafeHttpOrSiteUrl(note.fileUrl) ? note.fileUrl : '';
              return `<li><article><h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(
                note.language
              )}</p><p>${escapeHtml(formatCatalogPlainSummary(note.description))}</p>${
                safeUrl
                  ? `<p><a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">Open PDF Resource</a></p>`
                  : ''
              }</article></li>`;
            })
            .join('')}</ul>
        </section>`
      : '';

  const activeSubjectsHtml =
    activeSubjects.length > 0
      ? `<section>
          <h2>Available PDF Categories</h2>
          <ul>${activeSubjects
            .map(
              (cat) =>
                `<li><a href="/coding-notes/?category=${encodeURIComponent(cat)}">${escapeHtml(
                  cat
                )} (${noteCounts.get(cat)})</a></li>`
            )
            .join('')}</ul>
        </section>`
      : '';

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'Coding Notes' }])}
        <h1>Coding Notes Library</h1>
        <p>Open concise programming PDFs directly in your browser or study interactive topic guides with verified code examples below.</p>
        ${activeSubjectsHtml}
        ${publishedNotesSection}
        <section>
          <h2>How to Use Short Study PDFs</h2>
          <ol>
            <li>Choose an available PDF resource or select a programming guide below.</li>
            <li>Open any study PDF directly inside a new browser tab for quick reading, or save the file locally for offline exam and interview revision.</li>
            <li>Pair downloadable PDF sheets with our interactive browser study guides below for line-by-line code explanations and concept checks.</li>
          </ol>
        </section>
        <section>
          <h2>Original Programming Study Guides</h2>
          <p>Read structured lessons with annotated code snippets, expected outputs, common mistakes, and practice exercises directly in your browser:</p>
          <ul>${CURRICULUM_MODULES.map(
            (mod) =>
              `<li><a href="/learn/${escapeHtml(mod.slug)}/">${escapeHtml(mod.title)}</a> (${escapeHtml(
                mod.category
              )} · ${mod.topics.length} lessons) — ${escapeHtml(mod.shortSummary)}</li>`
          ).join('')}</ul>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderVideosStaticMainHtml(videos = []) {
  const publishedVideosSection =
    videos.length > 0
      ? `<section>
          <h2>Published Study Videos (${videos.length})</h2>
          <ul>${videos
            .map(
              (video) =>
                `<li><article><h3><a href="/videos/${escapeHtml(video.id)}">${escapeHtml(
                  video.title
                )}</a></h3><p>${escapeHtml(formatCatalogPlainSummary(video.description))}</p></article></li>`
            )
            .join('')}</ul>
        </section>`
      : `<section>
          <h2>Published Study Video Lessons</h2>
          <p>No videos available yet. New videos will be added soon as structured programming walkthroughs and concept explanations are published.</p>
        </section>`;

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'Videos' }])}
        <h1>Study Videos</h1>
        <p>Watch concise programming tutorials, concept walkthroughs, and computer science lessons curated for students on Short Study.</p>
        ${publishedVideosSection}
        <section>
          <h2>Related Written Study Materials</h2>
          <p>Pair visual video walkthroughs with printable reference sheets in <a href="/coding-notes/">Coding Notes</a> or explore structured code guides including <a href="/learn/python-programming/">Python Programming</a> and <a href="/learn/computer-science-fundamentals/">Computer Science Fundamentals</a>.</p>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderNewsStaticMainHtml(publishedArticles) {
  const categoryCounts = new Map();
  for (const a of publishedArticles) {
    if (a?.category) {
      categoryCounts.set(a.category, (categoryCounts.get(a.category) || 0) + 1);
    }
  }
  const activeNewsCategories = NEWS_CATEGORIES_LIST.filter(
    (cat) => (categoryCounts.get(cat) || 0) > 0
  );

  const topicsSection =
    activeNewsCategories.length > 0
      ? `<section>
          <h2>Available News Topics</h2>
          <ul>${activeNewsCategories
            .map(
              (cat) =>
                `<li><a href="/news/?category=${encodeURIComponent(cat)}">${escapeHtml(cat)} (${categoryCounts.get(
                  cat
                )})</a></li>`
            )
            .join('')}</ul>
        </section>`
      : '';

  const articlesHtml =
    publishedArticles.length > 0
      ? `<section>
          <h2>Published News Coverage (${publishedArticles.length})</h2>
          <ul>${publishedArticles
            .slice(0, 50)
            .map(
              (a) =>
                `<li><article><h3><a href="/news/${escapeHtml(a.slug)}/">${escapeHtml(
                  a.title
                )}</a></h3><p>${escapeHtml(a.category)} · By ${escapeHtml(a.author)} · ${escapeHtml(
                  String(a.publishedAt || '').slice(0, 10)
                )} · ${a.readingTimeMinutes} min read</p><p>${escapeHtml(
                  a.excerpt
                )}</p></article></li>`
            )
            .join('')}</ul>
        </section>`
      : `<section>
          <h2>Editorial Coverage</h2>
          <p>Published stories covering Artificial Intelligence, Programming, Cybersecurity, Web Development, and Developer Tools appear here as soon as editorial reviews are published.</p>
        </section>`;

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'Short Study News' }])}
        <p>Editorial Coverage · IST (Asia/Kolkata)</p>
        <h1>Short Study News</h1>
        <p>Clear, verified reporting on programming languages, developer tooling, artificial intelligence, cybersecurity, and modern software engineering with transparent source attribution.</p>
        ${topicsSection}
        ${articlesHtml}
        <section>
          <h2>Related Learning Resources</h2>
          <p>Looking for foundational reference material alongside technology news? Explore our <a href="/coding-notes/">Coding Notes PDF library</a> and <a href="/learn/computer-science-fundamentals/">Computer Science Core Guide</a>.</p>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderAffiliateProductsStaticMainHtml(affiliateProducts = []) {
  const categoryCounts = new Map();
  for (const p of affiliateProducts) {
    if (p?.category) {
      categoryCounts.set(p.category, (categoryCounts.get(p.category) || 0) + 1);
    }
  }
  const activeProductCategories = PRODUCT_CATEGORIES_LIST.filter(
    (cat) => (categoryCounts.get(cat) || 0) > 0
  );

  const productsSection =
    affiliateProducts.length > 0
      ? `<section>
          <h2>Curated Hardware &amp; Study Tools (${affiliateProducts.length})</h2>
          <ul>${affiliateProducts
            .map((product) => {
              const safeUrl = isSafeHttpOrSiteUrl(product.affiliateUrl) ? product.affiliateUrl : '';
              const specsText = formatCatalogSpecsText(product.specifications);
              return `<li><article><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml(
                product.category
              )}</p><p>${escapeHtml(formatCatalogPlainSummary(product.description))}</p>${
                specsText
                  ? `<p><strong>Specifications:</strong> ${escapeHtml(specsText)}</p>`
                  : ''
              }${
                product.suitableAudience
                  ? `<p><strong>Suitable for:</strong> ${escapeHtml(product.suitableAudience)}</p>`
                  : ''
              }${
                product.advantages
                  ? `<p><strong>Advantages:</strong> ${escapeHtml(product.advantages)}</p>`
                  : ''
              }${
                product.limitations
                  ? `<p><strong>Limitations:</strong> ${escapeHtml(product.limitations)}</p>`
                  : ''
              }${
                safeUrl
                  ? `<p><a href="${escapeHtml(safeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer">Visit Product</a> (${
                      product.disclosureStatus ? 'Affiliate link' : 'External merchant link'
                    })</p>`
                  : ''
              }</article></li>`;
            })
            .join('')}</ul>
        </section>`
      : '';

  const categoriesSection =
    activeProductCategories.length > 0
      ? `<section>
          <h2>Listed Hardware Categories</h2>
          <ul>${activeProductCategories
            .map((cat) => `<li>${escapeHtml(cat)} (${categoryCounts.get(cat)})</li>`)
            .join('')}</ul>
          <p>For questions about how we evaluate and disclose recommended gear, visit <a href="/about/">About Short Study</a> or <a href="/contact/">Contact Us</a>.</p>
        </section>`
      : '';

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'Affiliate Products' }])}
        <h1>Technology &amp; Study Gear</h1>
        <p>Practical hardware, developer tools, and study accessories selected for coding students and software engineers.</p>
        <aside aria-label="Affiliate disclosure" style="border:1px solid rgba(99,102,241,0.35);padding:16px;margin:20px 0">
          <h2>Affiliate Disclosure</h2>
          <p>Short Study may earn a commission when you purchase products through outbound affiliate links featured on this page. This comes at no additional cost to you. Short Study does not manufacture these products or claim to independently lab-test every listed item; specifications reflect publicly available technical details and honest advantages alongside limitations. Read our full <a href="/affiliate-disclosure/">Affiliate Disclosure</a>.</p>
        </aside>
        ${productsSection}
        <section>
          <h2>Selection Criteria &amp; Editorial Standards</h2>
          <p>Every product featured on Short Study is selected with coding students, self-taught programmers, and developers in mind. We emphasize ergonomic durability, Linux/macOS/Windows compatibility, battery longevity, and genuine study utility. We do not accept paid placements or publish unverified claims.</p>
        </section>
        ${categoriesSection}
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderAboutStaticMainHtml() {
  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'About Us' }])}
        <h1>About Short Study</h1>
        <p>An independent coding and computer science education platform focused on clear study notes, verifiable code examples, and practical developer resources.</p>
        <section>
          <h2>What Short Study Is</h2>
          <p>Short Study is a dedicated educational website designed for school students exploring their first programming language, computer science undergraduates preparing for exams and technical interviews, and self-taught web or software developers building core engineering skills.</p>
          <p>Instead of burying foundational concepts under long, repetitive articles, Short Study organizes programming topics into focused study guides and downloadable PDF reference notes that learners can open immediately in a browser or save for offline study.</p>
        </section>
        <section>
          <h2>Why the Platform Was Created</h2>
          <p>Students learning programming often run into overly dense manuals or scattered posts with unverified snippets. Short Study bridges that gap with structured, concise, and technically reviewed study material freely available to everyone.</p>
        </section>
        <section>
          <h2>Editorial Principles &amp; Technology Recommendations</h2>
          <ul>
            <li><strong>Technical Accuracy:</strong> Topics pair verified syntax examples, expected output, line-by-line explanations, and common mistakes to avoid.</li>
            <li><strong>Accessible PDF Notes:</strong> Downloadable PDFs are categorized clearly by subject so learners can revise offline.</li>
            <li><strong>Transparent Gear Curation:</strong> Outbound product links in <a href="/affiliate-products/">Affiliate Products</a> include specifications, suitable audiences, advantages, limitations, and explicit <a href="/affiliate-disclosure/">affiliate disclosures</a>.</li>
          </ul>
        </section>
        <section>
          <h2>Reach Out</h2>
          <p>Questions, topic requests, or technical feedback? Visit our <a href="/contact/">Contact Us</a> page or email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderContactStaticMainHtml() {
  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:960px;margin:0 auto;padding:32px 24px">
        ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label: 'Contact Us' }])}
        <h1>Contact Short Study</h1>
        <p>Have a question about a coding guide, a suggestion for a new PDF topic, or a technical correction to share? Reach us directly through the official channels below or enable JavaScript to submit the contact form.</p>
        <section>
          <h2>Direct Channels</h2>
          <ul>
            <li><strong>Official Email:</strong> <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></li>
            <li><strong>Instagram:</strong> <a href="${INSTAGRAM_URL}" rel="noopener noreferrer">${INSTAGRAM_HANDLE}</a></li>
          </ul>
        </section>
        <section>
          <h2>Helpful Reasons to Reach Out</h2>
          <ul>
            <li>Requesting new programming PDF study sheets or topic coverage.</li>
            <li>Reporting a typo, broken link, or technical inaccuracy in a guide or news article.</li>
            <li>Questions regarding privacy, copyright, or affiliate disclosures.</li>
            <li>General educational feedback from students or educators.</li>
          </ul>
        </section>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderLegalStaticMainHtml(route) {
  const effectiveDate = '<p>Effective Date: December 1, 2026</p>';
  let body = '';

  if (route === 'privacy-policy') {
    body = `
        <h1>Privacy Policy</h1>
        ${effectiveDate}
        <section>
          <h2>1. Overview</h2>
          <p>Short Study respects your privacy and is committed to explaining clearly what information may be processed when you visit our educational platform, download programming notes, or contact us.</p>
        </section>
        <section>
          <h2>2. Information Collected</h2>
          <ul>
            <li><strong>Contact Form Submissions:</strong> When you submit an inquiry via our Contact Us form, we collect your name, email address, subject, and message and store them in our administrative inbox (Google Cloud Firestore <code>contact_messages</code>) solely so an administrator can review and reply to your request. Contact form submissions are not sent via an automated newsletter or external email relay.</li>
            <li><strong>Technical &amp; Server Logs:</strong> Our static host (GitHub Pages) and connected third-party services automatically process standard request metadata such as your IP address, browser user agent, referring URL, and timestamps for security, rate limiting, and reliability.</li>
            <li><strong>Consent &amp; Preference Storage:</strong> Your cookie preference selections are saved locally in your browser under <code>shortstudy_cookie_consent_v1</code> so we remember your privacy choices across visits.</li>
            <li><strong>Administrator Authentication:</strong> Authorized administrators signing into the private management dashboard authenticate via Google Firebase Authentication. Ordinary public visitors do not need an account to browse or download study notes.</li>
          </ul>
        </section>
        <section>
          <h2>3. Cookies, Analytics &amp; Third-Party Advertising (Google AdSense)</h2>
          <p>Short Study currently runs <strong>no active Google Analytics measurement tag</strong> on public pages. We include the <strong>Google AdSense verification and ad-serving script (<code>adsbygoogle.js</code> for publisher <code>ca-pub-8208662455546800</code>)</strong> in site headers to support AdSense site verification and advertising integration.</p>
          <p>When Google AdSense serves ads on this site, third-party vendors, including Google, use cookies to serve ads based on prior visits to this website or other websites. Where required for visitors in the EEA, the UK, or Switzerland, Short Study deploys a Google-certified Consent Management Platform (CMP) integrated with the IAB Transparency and Consent Framework prior to serving personalized ads.</p>
          <ul>
            <li>Opt out of personalized advertising via Google Ads Settings: <a href="https://adssettings.google.com/" rel="noopener noreferrer">https://adssettings.google.com/</a></li>
            <li>Opt out of third-party vendor cookies for personalized advertising: <a href="https://www.aboutads.info/" rel="noopener noreferrer">https://www.aboutads.info/</a></li>
            <li>Review how Google uses data on partner sites: <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">https://policies.google.com/technologies/partner-sites</a></li>
          </ul>
        </section>
        <section>
          <h2>4. Third-Party Services, Media Embeds &amp; Affiliate Links</h2>
          <p>Short Study relies on GitHub Pages for static website delivery, Google Firebase (Cloud Firestore and Firebase Authentication) for educational catalog records and contact inquiry storage, and Google Fonts for web typography. Downloadable coding notes may open via Google Drive when selected, and optional video embeds load only on user click.</p>
          <p>Additionally, our Affiliate Products page contains outbound <code>rel="sponsored nofollow noopener noreferrer"</code> links to external merchants whose own privacy policies govern your browsing once you leave Short Study.</p>
        </section>
        <section>
          <h2>5. Data Retention &amp; Your Rights</h2>
          <p>We retain contact form inquiries only as long as reasonably needed to address your question or maintain administrative records. Depending on your jurisdiction (including India, the EEA, and the UK), you may request access to, correction of, or deletion of personal information submitted to us, or update cookie consent preferences via the <a href="/cookie-policy/">Cookie Policy</a>.</p>
        </section>
        <section>
          <h2>6. Policy Updates &amp; Contact Information</h2>
          <p>Short Study · Official Email: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> · Online Form: <a href="/contact/">Contact Us</a></p>
        </section>`;
  } else if (route === 'terms-and-conditions') {
    body = `
        <h1>Terms and Conditions</h1>
        ${effectiveDate}
        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>By accessing or using Short Study, you agree to comply with these Terms and Conditions and all applicable laws. If you do not agree with any part of these terms, please discontinue use of the website.</p>
        </section>
        <section>
          <h2>2. Educational Use &amp; Intellectual Property</h2>
          <p>All original articles, code explanations, layout assets, and downloadable PDF study guides published on Short Study are provided for personal, non-commercial educational study unless explicitly stated otherwise. You may download and print PDFs for personal learning and classroom revision, but you may not republish, resell, or redistribute Short Study materials as your own work without prior written permission.</p>
        </section>
        <section>
          <h2>3. Acceptable Use &amp; Security</h2>
          <p>Visitors agree not to attempt unauthorized access to administrative endpoints, disrupt server availability, submit automated spam through the contact form, or scrape bulk resources in ways that degrade service for other learners.</p>
        </section>
        <section>
          <h2>4. Third-Party Links &amp; External Products</h2>
          <p>Short Study links to external technology retailers and documentation resources for convenience. We do not control external sites and are not responsible for pricing, shipping, warranties, or availability on third-party merchant websites.</p>
        </section>
        <section>
          <h2>5. Limitation of Liability</h2>
          <p>Educational notes and code examples are provided &ldquo;as is&rdquo; without warranties of any kind. Always test code carefully before deploying it into production environments.</p>
        </section>`;
  } else if (route === 'disclaimer') {
    body = `
        <h1>Disclaimer</h1>
        ${effectiveDate}
        <section>
          <h2>Educational Purpose Only</h2>
          <p>All coding notes, computer science tutorials, PDF downloads, and code snippets provided on Short Study are intended solely for general educational reference. While we review examples for technical accuracy, software languages, compilers, frameworks, and libraries evolve over time.</p>
        </section>
        <section>
          <h2>No Professional or Guarantee Claims</h2>
          <p>Short Study does not guarantee specific exam grades, job placements, or software system outcomes. Learners should consult official language documentation and perform independent verification before using code in commercial or safety-critical systems.</p>
        </section>
        <section>
          <h2>External Content &amp; Product Information</h2>
          <p>Product specifications and descriptions listed in our <a href="/affiliate-products/">Affiliate Products</a> section reflect publicly available technical details at the time of publication and may change on vendor websites. Always verify exact specifications on the merchant&apos;s page prior to purchase.</p>
        </section>`;
  } else if (route === 'affiliate-disclosure') {
    body = `
        <h1>Affiliate Disclosure</h1>
        ${effectiveDate}
        <section>
          <h2>Transparency Statement</h2>
          <p>Short Study may earn a commission when you purchase products through certain outbound links featured on this website, including on the <a href="/affiliate-products/">Affiliate Products</a> page. This comes at no additional cost to you.</p>
        </section>
        <section>
          <h2>Editorial Independence</h2>
          <p>Affiliate commissions help support the ongoing hosting and maintenance of free educational coding notes. Our inclusion of any keyboard, laptop, audio accessory, storage device, or developer tool is intended to help readers discover practical gear for study and coding—never as a paid endorsement or fabricated review. Where relevant, we explicitly note limitations alongside advantages.</p>
        </section>
        <section>
          <h2>Link Attributes</h2>
          <p>Outbound affiliate links are marked with standard <code>rel=&quot;sponsored nofollow noopener noreferrer&quot;</code> attributes in accordance with search engine and publisher transparency standards.</p>
        </section>`;
  } else {
    body = `
        <h1>Cookie Policy</h1>
        ${effectiveDate}
        <section>
          <h2>1. What Cookies Are</h2>
          <p>Cookies and browser storage keys are small data files stored on your device when you visit a website. They help websites remember user preferences, secure login sessions, and measure aggregate site performance.</p>
        </section>
        <section>
          <h2>2. Categories Used on Short Study</h2>
          <ul>
            <li><strong>Essential Browser Storage:</strong> Stores your consent state locally under <code>shortstudy_cookie_consent_v1</code> and maintains session security for authenticated administrative access.</li>
            <li><strong>Analytics &amp; Performance (Currently Inactive):</strong> No analytics tracking script is currently active on public pages. If enabled in the future, it will require consent where applicable.</li>
            <li><strong>Advertising Cookies (Google AdSense):</strong> The Google AdSense script (<code>ca-pub-8208662455546800</code>) is loaded in public page headers for AdSense site verification and ad delivery. When ads are active, Google and third-party vendors use cookies subject to your consent preferences and applicable EEA/UK/Switzerland CMP rules.</li>
          </ul>
        </section>
        <section>
          <h2>3. Managing Your Preferences</h2>
          <p>You can update or withdraw your consent preferences at any time using the Manage Cookie Preferences button in the website footer when JavaScript is enabled, or by clearing cookies directly in your browser settings. See also our <a href="/privacy-policy/">Privacy Policy</a>.</p>
        </section>`;
  }

  const label = STATIC_ROUTE_DEFS.find((d) => d.route === route)?.h1 || 'Legal';
  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:860px;margin:0 auto;padding:32px 24px">
        <article>
          ${renderBreadcrumbsHtml([{ label: 'Home', to: '/' }, { label }])}
          ${body}
        </article>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function renderStaticRouteMainHtml(route, publishedArticles, catalog = {}) {
  if (route === '') return renderHomeStaticMainHtml(publishedArticles);
  if (route === 'coding-notes') return renderCodingNotesStaticMainHtml(catalog.codingNotes || []);
  if (route === 'videos') return renderVideosStaticMainHtml(catalog.videos || []);
  if (route === 'news') return renderNewsStaticMainHtml(publishedArticles);
  if (route === 'affiliate-products') {
    return renderAffiliateProductsStaticMainHtml(catalog.affiliateProducts || []);
  }
  if (route === 'about') return renderAboutStaticMainHtml();
  if (route === 'contact') return renderContactStaticMainHtml();
  return renderLegalStaticMainHtml(route);
}

function renderLearnGuideStaticMainHtml(mod) {
  const relatedGuides = CURRICULUM_MODULES.filter((other) => other.slug !== mod.slug);

  const topicsHtml = mod.topics
    .map(
      (topic, idx) => `<section style="border-top:1px solid rgba(255,255,255,0.08);padding-top:24px;margin-top:24px">
          <h2>${idx + 1}. ${escapeHtml(topic.title)}</h2>
          <p>${escapeHtml(topic.explanation)}</p>
          <h3>Example (${escapeHtml(topic.syntaxLabel)})</h3>
          <pre><code>${escapeHtml(topic.code)}</code></pre>
          <h3>Expected Output</h3>
          <pre>${escapeHtml(topic.expectedOutput)}</pre>
          <h3>Line-by-Line Breakdown</h3>
          <ol>${topic.lineByLine.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
          <p><strong>Real-World Use Case:</strong> ${escapeHtml(topic.realWorldUseCase)}</p>
          <p><strong>Common Mistake to Avoid:</strong> ${escapeHtml(topic.commonMistake)}</p>
          <div>
            <h3>Quick Concept Check</h3>
            <p>${escapeHtml(topic.exercise.prompt)}</p>
            <details><summary>Show Hint</summary><p>${escapeHtml(topic.exercise.hint)}</p></details>
            <details><summary>Reveal Solution</summary><p>${escapeHtml(topic.exercise.answer)}</p></details>
          </div>
        </section>`
    )
    .join('\n        ');

  const faqsHtml =
    mod.faqs.length > 0
      ? `<section style="margin-top:32px">
          <h2>Topic Questions &amp; Answers</h2>
          ${mod.faqs
            .map((faq) => `<div><h3>${escapeHtml(faq.q)}</h3><p>${escapeHtml(faq.a)}</p></div>`)
            .join('')}
        </section>`
      : '';

  const refsHtml =
    mod.references.length > 0
      ? `<section style="margin-top:24px">
          <h2>Official Documentation References</h2>
          <ul>${mod.references
            .map(
              (ref) =>
                `<li><a href="${escapeHtml(ref.url)}" rel="noopener noreferrer">${escapeHtml(
                  ref.label
                )}</a></li>`
            )
            .join('')}</ul>
        </section>`
      : '';

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:860px;margin:0 auto;padding:32px 24px">
        <article>
          ${renderBreadcrumbsHtml([
            { label: 'Home', to: '/' },
            { label: 'Coding Notes', to: '/coding-notes/' },
            { label: mod.category }
          ])}
          <p>${escapeHtml(mod.category)}</p>
          <h1>${escapeHtml(mod.title)}</h1>
          <p>${escapeHtml(mod.shortSummary)}</p>
          <section>
            <h2>Learning Objectives</h2>
            <ul>${mod.learningObjectives.map((obj) => `<li>${escapeHtml(obj)}</li>`).join('')}</ul>
          </section>
          ${topicsHtml}
          ${faqsHtml}
          ${refsHtml}
          <section style="margin-top:32px">
            <h2>Related Learning Resources</h2>
            <p>${
              mod.category === 'Python'
                ? '<a href="/coding-notes/?category=Python">Open downloadable Python PDF notes</a>'
                : '<a href="/coding-notes/">Browse Coding Notes PDF library</a>'
            }</p>
            <ul>${relatedGuides
              .map(
                (other) =>
                  `<li><a href="/learn/${escapeHtml(other.slug)}/">${escapeHtml(
                    other.title
                  )}</a> — ${escapeHtml(other.shortSummary)}</li>`
              )
              .join('')}</ul>
          </section>
        </article>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function splitMarkdownLinesToBlocks(rawText) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push({ type: 'code', text: codeLines.join('\n').trimEnd() });
      continue;
    }
    if (trimmed.startsWith('### ')) {
      out.push({ type: 'subheading', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      out.push({ type: 'heading', text: trimmed.replace(/^#{1,2}\s+/, '').trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('> ')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        qLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      out.push({ type: 'quote', text: qLines.join(' ') });
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, '').trim());
        i += 1;
      }
      out.push({ type: 'bullet_list', items });
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      out.push({ type: 'numbered_list', items });
      continue;
    }
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    if (para.length > 0) {
      out.push({ type: 'paragraph', text: para.join(' ') });
    }
  }
  return out;
}

function renderArticleFallbackMainHtml(article) {
  const expandedBlocks = [];
  for (const block of article.content || []) {
    if (!block || typeof block !== 'object') continue;
    const raw = String(block.text || '');
    if (
      block.type === 'paragraph' &&
      raw &&
      (/(?:^|\n)\s*(?:#{1,3}\s+|[-*]\s+|\d+\.\s+|>\s+|```)/.test(raw) || raw.includes('\n\n'))
    ) {
      expandedBlocks.push(...splitMarkdownLinesToBlocks(raw));
    } else {
      expandedBlocks.push(block);
    }
  }

  const blocksHtml = [];
  let sawSectionH2 = false;
  for (const block of expandedBlocks) {
    if (!block || typeof block !== 'object') continue;
    const text = String(block.text || '').trim();
    if (block.type === 'heading' && text) {
      sawSectionH2 = true;
      blocksHtml.push(`<h2>${renderInlineMarkdownSafe(text)}</h2>`);
    } else if (block.type === 'subheading' && text) {
      if (!sawSectionH2) {
        sawSectionH2 = true;
        blocksHtml.push(`<h2>${renderInlineMarkdownSafe(text)}</h2>`);
      } else {
        blocksHtml.push(`<h3>${renderInlineMarkdownSafe(text)}</h3>`);
      }
    } else if (block.type === 'bullet_list' && Array.isArray(block.items)) {
      const items = block.items.map((item) => `<li>${renderInlineMarkdownSafe(item)}</li>`).join('');
      blocksHtml.push(`<ul>${items}</ul>`);
    } else if (block.type === 'numbered_list' && Array.isArray(block.items)) {
      const items = block.items.map((item) => `<li>${renderInlineMarkdownSafe(item)}</li>`).join('');
      blocksHtml.push(`<ol>${items}</ol>`);
    } else if (block.type === 'quote' && text) {
      const credit = block.credit ? `<footer>— ${escapeHtml(block.credit)}</footer>` : '';
      blocksHtml.push(`<blockquote><p>${renderInlineMarkdownSafe(text)}</p>${credit}</blockquote>`);
    } else if (block.type === 'code' && text) {
      blocksHtml.push(`<pre><code>${escapeHtml(text)}</code></pre>`);
    } else if (block.type === 'callout' && text) {
      blocksHtml.push(
        `<aside><p><strong>${escapeHtml(block.title || 'Key Note')}</strong></p><p>${renderInlineMarkdownSafe(text)}</p></aside>`
      );
    } else if (block.type === 'table') {
      const head =
        Array.isArray(block.headers) && block.headers.length > 0
          ? `<thead><tr>${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`
          : '';
      const rows = Array.isArray(block.rows)
        ? block.rows
            .map((r) => `<tr>${(r || []).map((c) => `<td>${renderInlineMarkdownSafe(c)}</td>`).join('')}</tr>`)
            .join('')
        : '';
      if (head || rows) {
        blocksHtml.push(`<table>${head}<tbody>${rows}</tbody></table>`);
      }
    } else if (block.type === 'image' && block.url && isSafeHttpOrSiteUrl(block.url)) {
      const caption = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '';
      blocksHtml.push(
        `<figure><img src="${escapeHtml(toAbsoluteUrl(block.url))}" alt="${escapeHtml(
          block.alt || block.caption || article.title
        )}" />${caption}</figure>`
      );
    } else if (block.type === 'video' && (block.sourceUrl || block.url)) {
      const vidUrl = block.sourceUrl || block.url;
      if (isSafeHttpOrSiteUrl(vidUrl)) {
        blocksHtml.push(
          `<p><a href="${escapeHtml(vidUrl)}" rel="noopener noreferrer">${escapeHtml(
            block.title || 'Watch referenced video'
          )}</a></p>`
        );
      }
    } else if (text) {
      blocksHtml.push(`<p>${renderInlineMarkdownSafe(text)}</p>`);
    }
  }

  const knownPublishers = {
    'thehackernews.com': 'The Hacker News',
    'techcrunch.com': 'TechCrunch',
    'theverge.com': 'The Verge',
    'arstechnica.com': 'Ars Technica',
    'wired.com': 'Wired',
    'engadget.com': 'Engadget'
  };

  let effectiveSourceUrl = '';
  for (const candidate of [article.sourceUrl, article.featuredImage?.sourceUrl]) {
    if (!candidate || !isSafeHttpOrSiteUrl(candidate)) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.hostname.toLowerCase() !== 'fartiyal821.github.io') {
        effectiveSourceUrl = candidate;
        break;
      }
    } catch {
      // ignore invalid URL
    }
  }

  let effectivePublisher = String(article.publisher || '').trim();
  if (!effectivePublisher && effectiveSourceUrl) {
    try {
      const host = new URL(effectiveSourceUrl).hostname.toLowerCase().replace(/^www\./, '');
      effectivePublisher = knownPublishers[host] || host;
    } catch {
      effectivePublisher = '';
    }
  }

  // Publisher attribution block for automated or summarized stories
  const publisherAttributionHtml =
    effectivePublisher || article.isAutomated || effectiveSourceUrl
      ? `<aside aria-label="Editorial source attribution" style="border:1px solid rgba(6,182,212,0.3);background:rgba(6,182,212,0.05);padding:14px 18px;margin:24px 0;border-radius:8px">
          <p><strong>Editorial Summary &amp; Source Attribution:</strong> This report is an editorial summary of technical developments originally reported by <strong>${escapeHtml(
            effectivePublisher || 'industry publishers'
          )}</strong>.${
            effectiveSourceUrl && isSafeHttpOrSiteUrl(effectiveSourceUrl)
              ? ` <a href="${escapeHtml(
                  effectiveSourceUrl
                )}" rel="noopener noreferrer" target="_blank">Read original reporting</a>.`
              : ''
          }</p>
        </aside>`
      : '';

  const featuredFigureHtml =
    article.featuredImage?.rawUrl && isSafeHttpOrSiteUrl(article.featuredImage.rawUrl)
      ? `<figure>
          <img src="${escapeHtml(article.featuredImage.url)}" alt="${escapeHtml(
          article.featuredImage.alt || article.title
        )}" />
          ${
            article.featuredImage.caption || article.featuredImage.credit
              ? `<figcaption>${escapeHtml(article.featuredImage.caption || '')}${
                  article.featuredImage.credit
                    ? ` (Credit: ${escapeHtml(article.featuredImage.credit)})`
                    : ''
                }</figcaption>`
              : ''
          }
        </figure>`
      : '';

  const galleryHtml =
    Array.isArray(article.images) && article.images.length > 0
      ? `<section><h2>Visual Gallery</h2>${article.images
          .filter((img) => img && isSafeHttpOrSiteUrl(img.url))
          .map(
            (img, idx) =>
              `<figure><img src="${escapeHtml(toAbsoluteUrl(img.url))}" alt="${escapeHtml(
                img.alt || img.caption || `${article.title} visual ${idx + 1}`
              )}" />${img.caption ? `<figcaption>${escapeHtml(img.caption)}</figcaption>` : ''}</figure>`
          )
          .join('')}</section>`
      : '';

  const displayedSources =
    Array.isArray(article.sources) && article.sources.length > 0
      ? article.sources
      : effectiveSourceUrl
      ? [
          {
            name: effectivePublisher || 'Original Reporting',
            title: article.title,
            url: effectiveSourceUrl
          }
        ]
      : [];

  const sourcesHtml =
    displayedSources.length > 0
      ? `<section><h2>Sources &amp; References</h2><ul>${displayedSources
          .map((src) => {
            const label = escapeHtml(
              [src.name, src.title].filter(Boolean).join(' — ') || src.url || 'Source'
            );
            return src.url && isSafeHttpOrSiteUrl(src.url)
              ? `<li><a href="${escapeHtml(src.url)}" rel="noopener noreferrer">${label}</a></li>`
              : `<li>${label}</li>`;
          })
          .join('')}</ul></section>`
      : '';

  return `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:860px;margin:0 auto;padding:32px 24px">
        <article>
          ${renderBreadcrumbsHtml([
            { label: 'Home', to: '/' },
            { label: 'Short Study News', to: '/news/' },
            { label: article.title }
          ])}
          <p>${escapeHtml(article.category)} · ${article.readingTimeMinutes} min read</p>
          <h1>${escapeHtml(article.title)}</h1>
          ${article.subtitle ? `<p>${escapeHtml(article.subtitle)}</p>` : ''}
          <p>By ${escapeHtml(article.author)} · Published ${escapeHtml(
            String(article.publishedAt || '').slice(0, 10)
          )}${
            article.updatedAt && article.updatedAt !== article.publishedAt
              ? ` · Updated ${escapeHtml(String(article.updatedAt).slice(0, 10))}`
              : ''
          }</p>
          ${featuredFigureHtml}
          ${article.excerpt ? `<p><strong>${renderInlineMarkdownSafe(article.excerpt)}</strong></p>` : ''}
          ${publisherAttributionHtml}
          ${blocksHtml.join('\n          ')}
          ${galleryHtml}
          ${sourcesHtml}
          <section style="margin-top:32px">
            <h2>Explore More on Short Study</h2>
            <p><a href="/news/">Back to Short Study News</a> · <a href="/news/?category=${encodeURIComponent(
              article.category
            )}">More in ${escapeHtml(article.category)}</a> · <a href="/coding-notes/">Coding Notes Library</a></p>
          </section>
        </article>
      </main>
      ${renderFooterFallbackHtml()}`;
}

function isValidExistingSitemapFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    validateSitemapXml(content, { origin: SITE_ORIGIN });
    return content.includes('/news/') || content.includes('/coding-notes');
  } catch {
    return false;
  }
}

function isValidExistingSearchIndexFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    validateNewsSearchIndex(parsed);
    return parsed.count > 0;
  } catch {
    return false;
  }
}

/**
 * @param {{
 *   rootDir?: string;
 *   outDir?: string;
 *   fetchImpl?: typeof globalThis.fetch;
 *   requireCompleteSitemap?: boolean;
 * }} [options]
 */
export async function generateAllSeoArtifacts({
  rootDir = process.cwd(),
  outDir = 'dist',
  fetchImpl = undefined,
  requireCompleteSitemap = process.env.REQUIRE_COMPLETE_SITEMAP === 'true' ||
    (process.env.CI === 'true' && process.env.ALLOW_PARTIAL_SEO_BUILD !== 'true')
} = {}) {
  const buildDir = path.resolve(rootDir, outDir);
  const srcAssets = path.resolve(rootDir, 'src/assets');
  const distAssets = path.resolve(buildDir, 'src/assets');
  if (fs.existsSync(buildDir) && fs.existsSync(srcAssets)) {
    fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
  }

  const indexFile = path.resolve(buildDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    return { status: 'FAILED', reason: `Missing ${indexFile}`, articlesCount: 0, routesWritten: 0 };
  }

  const rawBaseHtml = fs.readFileSync(indexFile, 'utf8');
  const buildDate = new Date().toISOString().slice(0, 10);

  // Preserve clean SPA 404.html fallback with explicit noindex, nofollow and semantic navigation
  const fallback404Html = renderStaticRouteHtml({
    baseHtml: rawBaseHtml,
    title: 'Page Not Found (404) – Short Study',
    description:
      'The requested page could not be found on Short Study. Explore our free Coding Notes PDF library, programming guides, or Short Study News.',
    robots: 'noindex, nofollow',
    mainFallbackHtml: `${renderNavHeaderHtml()}
      <main id="main-content" style="max-width:760px;margin:0 auto;padding:48px 24px">
        <p>404</p>
        <h1>Page Not Found</h1>
        <p>The page you requested does not exist or may have moved. Browse our Coding Notes library or return to the homepage.</p>
        <p><a href="/">Back to Home</a> · <a href="/coding-notes/">Explore Coding Notes</a> · <a href="/news/">Short Study News</a></p>
      </main>
      ${renderFooterFallbackHtml()}`
  });
  fs.writeFileSync(path.resolve(buildDir, '404.html'), fallback404Html, 'utf8');

  let firebaseConfig = null;
  const firebaseConfigPath = path.resolve(rootDir, 'firebase-applet-config.json');
  if (fs.existsSync(firebaseConfigPath)) {
    try {
      firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
    } catch {
      firebaseConfig = null;
    }
  }

  let fetchResult;
  if (process.env.SKIP_REMOTE_NEWS_FETCH === 'true') {
    fetchResult = {
      status: 'FAILED',
      articles: [],
      pagesFetched: 0,
      duplicateSlugs: [],
      validationErrors: [],
      reason: 'SKIP_REMOTE_NEWS_FETCH=true'
    };
  } else {
    fetchResult = await fetchPublishedNewsFromFirestore(firebaseConfig, fetchImpl);
  }

  const isComplete = fetchResult.status === 'COMPLETE';
  const seoStatus =
    fetchResult.status === 'COMPLETE'
      ? 'COMPLETE'
      : fetchResult.status === 'PARTIAL'
      ? 'PARTIAL'
      : 'FAILED';
  const publishedArticles = fetchResult.articles || [];

  if (!isComplete && requireCompleteSitemap) {
    throw new Error(
      `Strict SEO build aborted (status=${seoStatus}): ${fetchResult.reason || 'Firestore unreachable'}`
    );
  }

  if (fetchResult.duplicateSlugs?.length > 0) {
    throw new Error(
      `Duplicate published article slugs detected: ${fetchResult.duplicateSlugs.join(', ')}`
    );
  }
  if (fetchResult.validationErrors?.length > 0) {
    throw new Error(
      `Article metadata validation failed:\n- ${fetchResult.validationErrors.join('\n- ')}`
    );
  }

  const metadataErrors = validatePublishedArticles(publishedArticles);
  if (metadataErrors.length > 0) {
    throw new Error(`Published article audit failed:\n- ${metadataErrors.join('\n- ')}`);
  }

  const publicDir = path.resolve(rootDir, 'public');
  const adsTxtSource = fs.existsSync(path.resolve(publicDir, 'ads.txt'))
    ? path.resolve(publicDir, 'ads.txt')
    : fs.existsSync(path.resolve(rootDir, 'ads.txt'))
    ? path.resolve(rootDir, 'ads.txt')
    : '';
  if (adsTxtSource) {
    fs.copyFileSync(adsTxtSource, path.resolve(buildDir, 'ads.txt'));
  }

  const buildSitemapPath = path.resolve(buildDir, 'sitemap.xml');
  const buildSearchIndexPath = path.resolve(buildDir, 'news-search-index.json');
  const publicSitemapPath = path.resolve(publicDir, 'sitemap.xml');
  const publicSearchIndexPath = path.resolve(publicDir, 'news-search-index.json');

  let preservedCacheUsed = false;

  if (isComplete) {
    const sitemapXml = buildSitemapXml({
      origin: SITE_ORIGIN,
      newsArticles: publishedArticles,
      buildDate
    });
    validateSitemapXml(sitemapXml, {
      origin: SITE_ORIGIN,
      expectedArticleSlugs: publishedArticles.map((a) => a.slug)
    });
    fs.writeFileSync(buildSitemapPath, sitemapXml, 'utf8');

    const searchIndexJson = buildNewsSearchIndexJson(publishedArticles);
    validateNewsSearchIndex(searchIndexJson);
    const searchIndexText = `${JSON.stringify(searchIndexJson, null, 2)}\n`;
    fs.writeFileSync(buildSearchIndexPath, searchIndexText, 'utf8');

    if (fs.existsSync(publicDir)) {
      fs.writeFileSync(publicSitemapPath, sitemapXml, 'utf8');
      fs.writeFileSync(publicSearchIndexPath, searchIndexText, 'utf8');
    }
  } else {
    // Never overwrite a valid existing sitemap or search index with incomplete/empty output on FAILED/PARTIAL fetch.
    if (isValidExistingSitemapFile(publicSitemapPath)) {
      fs.copyFileSync(publicSitemapPath, buildSitemapPath);
      preservedCacheUsed = true;
    } else if (!isValidExistingSitemapFile(buildSitemapPath)) {
      const partialSitemapXml = buildSitemapXml({
        origin: SITE_ORIGIN,
        newsArticles: publishedArticles,
        buildDate
      });
      validateSitemapXml(partialSitemapXml, {
        origin: SITE_ORIGIN,
        expectedArticleSlugs: publishedArticles.map((a) => a.slug)
      });
      fs.writeFileSync(buildSitemapPath, partialSitemapXml, 'utf8');
    }

    if (isValidExistingSearchIndexFile(publicSearchIndexPath)) {
      fs.copyFileSync(publicSearchIndexPath, buildSearchIndexPath);
      preservedCacheUsed = true;
    } else if (!isValidExistingSearchIndexFile(buildSearchIndexPath)) {
      const partialSearchIndex = buildNewsSearchIndexJson(publishedArticles);
      validateNewsSearchIndex(partialSearchIndex);
      fs.writeFileSync(buildSearchIndexPath, `${JSON.stringify(partialSearchIndex, null, 2)}\n`, 'utf8');
    }
  }

  const catalog = isComplete
    ? await fetchPublishedCatalogForStaticHtml(firebaseConfig, fetchImpl)
    : { codingNotes: [], affiliateProducts: [], videos: [] };

  let routesWritten = 0;

  // Render root and static pages with rich, route-specific static HTML
  for (const def of STATIC_ROUTE_DEFS) {
    const canonicalUrl = def.route ? toCanonicalUrl(`/${def.route}`) : `${SITE_ORIGIN}/`;

    const structuredData =
      def.route === ''
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'Short Study',
              url: `${SITE_ORIGIN}/`,
              description: def.description,
              publisher: {
                '@type': 'Organization',
                name: 'Short Study',
                url: `${SITE_ORIGIN}/`,
                email: CONTACT_EMAIL,
                sameAs: [INSTAGRAM_URL]
              }
            },
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'Are the programming notes on Short Study free to read and download?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. All published coding notes and reference PDFs on Short Study are freely accessible to students, beginners, and developers without requiring registration or paywalls.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'How are PDF coding notes organized and kept accurate?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Every note is categorized by language or computer science subject, accompanied by clear explanations, verified syntax examples, and update timestamps.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'How does Short Study select recommended technology products?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Our Affiliate Products section highlights practical hardware and tools relevant to programming students and developers, noting key specifications, suitable audiences, advantages, and limitations alongside transparent affiliate disclosures.'
                  }
                },
                {
                  '@type': 'Question',
                  name: 'Can I request a specific programming topic or report a technical correction?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: `Yes. Use the Contact Us page or email ${CONTACT_EMAIL} to suggest new study guides or flag any technical improvement.`
                  }
                }
              ]
            }
          ]
        : def.route === 'news' || def.route === 'coding-notes' || def.route === 'videos' || def.route === 'affiliate-products'
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: def.h1,
              description: def.description,
              url: canonicalUrl
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: def.h1, item: canonicalUrl }
              ]
            }
          ]
        : [
            {
              '@context': 'https://schema.org',
              '@type':
                def.route === 'about'
                  ? 'AboutPage'
                  : def.route === 'contact'
                  ? 'ContactPage'
                  : 'WebPage',
              name: def.h1,
              description: def.description,
              url: canonicalUrl
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: def.h1, item: canonicalUrl }
              ]
            }
          ];

    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: def.title,
      description: def.description,
      robots: 'index, follow',
      structuredData,
      mainFallbackHtml: renderStaticRouteMainHtml(def.route, publishedArticles, catalog)
    });

    if (def.route === '') {
      fs.writeFileSync(indexFile, html, 'utf8');
    } else {
      const targetDir = path.resolve(buildDir, def.route);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.resolve(targetDir, 'index.html'), html, 'utf8');
    }
    routesWritten += 1;
  }

  // Render full educational HTML for all curriculum guides
  for (const mod of CURRICULUM_MODULES) {
    const canonicalUrl = toCanonicalUrl(`/learn/${mod.slug}`);
    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: mod.seoTitle || `${mod.title} – Short Study`,
      description: mod.shortSummary,
      robots: 'index, follow',
      ogType: 'article',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: mod.title,
          description: mod.shortSummary,
          mainEntityOfPage: canonicalUrl,
          author: { '@type': 'Organization', name: 'Short Study', url: `${SITE_ORIGIN}/` },
          publisher: {
            '@type': 'Organization',
            name: 'Short Study',
            url: `${SITE_ORIGIN}/`,
            logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}${DEFAULT_LOGO_URL}` }
          }
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Coding Notes', item: toCanonicalUrl('/coding-notes') },
            { '@type': 'ListItem', position: 3, name: mod.category, item: canonicalUrl }
          ]
        }
      ],
      mainFallbackHtml: renderLearnGuideStaticMainHtml(mod)
    });

    const guideDir = path.resolve(buildDir, 'learn', mod.slug);
    fs.mkdirSync(guideDir, { recursive: true });
    fs.writeFileSync(path.resolve(guideDir, 'index.html'), html, 'utf8');
    routesWritten += 1;
  }

  // Render every published news article statically
  for (const article of publishedArticles) {
    const canonicalUrl = toCanonicalUrl(`/news/${article.slug}`);
    const authorIsOrg = /\b(editorial|desk|team|short study|newsroom)\b|\//i.test(article.author);
    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: article.seo.title,
      description: article.seo.description,
      robots: 'index, follow',
      ogType: 'article',
      ogImage: article.seo.socialImage,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      author: article.author,
      section: article.category,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.title.slice(0, 110),
          description: article.seo.description,
          image: [article.seo.socialImage],
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          author: {
            '@type': authorIsOrg ? 'Organization' : 'Person',
            name: article.author
          },
          publisher: {
            '@type': 'Organization',
            name: 'Short Study',
            url: `${SITE_ORIGIN}/`,
            logo: {
              '@type': 'ImageObject',
              url: `${SITE_ORIGIN}${DEFAULT_LOGO_URL}`
            }
          },
          articleSection: article.category,
          keywords: article.keywords?.length ? article.keywords.join(', ') : undefined,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl
          }
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Short Study News', item: toCanonicalUrl('/news') },
            { '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl }
          ]
        }
      ],
      mainFallbackHtml: renderArticleFallbackMainHtml(article)
    });

    const articleDir = path.resolve(buildDir, 'news', article.slug);
    fs.mkdirSync(articleDir, { recursive: true });
    fs.writeFileSync(path.resolve(articleDir, 'index.html'), html, 'utf8');
    routesWritten += 1;
  }

  // Hygiene: Strip workspace Paste_* debug logs and unreferenced screenshots from deployed buildDir/assets/aistudio
  const builtAiStudioAssets = path.resolve(buildDir, 'assets', 'aistudio');
  if (fs.existsSync(builtAiStudioAssets)) {
    const keepFiles = new Set([
      'Minimal_Blue_Coding_Symbol_97742d69.png',
      'logo-64.png',
      'pcloud-vault-security.jpg'
    ]);
    for (const entry of fs.readdirSync(builtAiStudioAssets)) {
      if (entry.startsWith('Paste_') || !keepFiles.has(entry)) {
        fs.rmSync(path.resolve(builtAiStudioAssets, entry), { force: true, recursive: true });
      }
    }
  }

  console.log(
    `[SEO BUILD] STATUS=${seoStatus} pages=${fetchResult.pagesFetched || 0} publishedNews=${publishedArticles.length} codingNotes=${catalog.codingNotes.length} products=${catalog.affiliateProducts.length} staticRoutes=${routesWritten} preservedCache=${preservedCacheUsed}${
      fetchResult.reason ? ` reason="${fetchResult.reason}"` : ''
    }`
  );

  return {
    status: seoStatus,
    reason: fetchResult.reason || null,
    articlesCount: publishedArticles.length,
    pagesFetched: fetchResult.pagesFetched || 0,
    routesWritten,
    preservedCacheUsed
  };
}
