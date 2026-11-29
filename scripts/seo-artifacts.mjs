import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';

export const SITE_ORIGIN = 'https://fartiyal821.github.io';
export const DEFAULT_LOGO_URL = '/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png';

const SAFE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const STATIC_ROUTE_DEFS = [
  {
    route: '',
    title: 'Short Study – Coding Notes, CS Fundamentals & Developer Resources',
    description:
      'Explore original programming notes in PDF format, computer science guides, practical code examples, technology news, and curated tech recommendations on Short Study.',
    changefreq: 'weekly',
    priority: '1.0',
    h1: 'Short Study — Clear Coding Notes, CS Study Guides & Developer News',
    summary:
      'Independent programming education platform offering downloadable coding PDFs, structured Python, C, C++, Web Development, and Computer Science study guides, curated technology news, and transparent developer hardware reviews.'
  },
  {
    route: 'coding-notes',
    title: 'Coding Notes & Printable Programming PDFs – Short Study',
    description:
      'Search and download original programming PDF notes across Python, C, C++, JavaScript, HTML, CSS, SQL, DSA, and Computer Science fundamentals.',
    changefreq: 'weekly',
    priority: '0.9',
    h1: 'Coding Notes Library',
    summary:
      'Browse and download concise programming PDFs and interactive browser study guides across Python, C, C++, Web Development, SQL, Data Structures, and Algorithms.'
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
      'Editorial technology news covering Artificial Intelligence, Programming, Cybersecurity, Web Development, Developer Tools, and Software Engineering with transparent source attribution.'
  },
  {
    route: 'affiliate-products',
    title: 'Recommended Tech & Developer Hardware – Short Study',
    description:
      'Explore practical developer keyboards, laptops, audio equipment, storage devices, and study accessories with transparent specifications and disclosures.',
    changefreq: 'weekly',
    priority: '0.8',
    h1: 'Technology & Study Gear',
    summary:
      'Curated hardware, developer tools, and study accessories for coding students and software engineers, listed with honest trade-offs and visible affiliate disclosures.'
  },
  {
    route: 'about',
    title: 'About Us – Short Study',
    description:
      'Learn what Short Study is, why the platform was built for coding students and developers, and how we curate programming notes and tech recommendations.',
    changefreq: 'monthly',
    priority: '0.5',
    h1: 'About Short Study',
    summary:
      'An independent coding and computer science education platform focused on clear study notes, verifiable code examples, and practical developer resources.'
  },
  {
    route: 'contact',
    title: 'Contact Us – Short Study',
    description:
      'Contact Short Study to request coding notes, report technical corrections, or ask questions about educational resources.',
    changefreq: 'monthly',
    priority: '0.5',
    h1: 'Contact Short Study',
    summary:
      'Reach Short Study to suggest new programming study topics, request PDF resources, or report technical corrections via gauravfartiyal751@gmail.com.'
  },
  {
    route: 'privacy-policy',
    title: 'Privacy Policy – Short Study',
    description:
      'Privacy Policy explaining how Short Study handles visitor information, cookies, third-party services, Google advertising disclosures, and user privacy rights.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Privacy Policy',
    summary:
      'How Short Study handles visitor information, contact form submissions, cookie consent settings, third-party Firebase storage, and advertising disclosures.'
  },
  {
    route: 'terms-and-conditions',
    title: 'Terms and Conditions – Short Study',
    description:
      'Terms and Conditions governing educational use of Short Study programming notes, PDFs, and outbound product links.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Terms and Conditions',
    summary:
      'Terms governing non-commercial educational access to Short Study guides, PDF downloads, acceptable use, and external third-party links.'
  },
  {
    route: 'disclaimer',
    title: 'Disclaimer – Short Study',
    description:
      'Educational and technical disclaimer for Short Study coding notes, syntax examples, and product information.',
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
      'Transparent disclosure of affiliate relationships and product recommendation standards on Short Study.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Affiliate Disclosure',
    summary:
      'Short Study disclosure statement explaining affiliate link attribution, commission transparency, and independent editorial criteria.'
  },
  {
    route: 'cookie-policy',
    title: 'Cookie Policy – Short Study',
    description:
      'Details on how Short Study uses essential storage, optional analytics, and advertising cookies.',
    changefreq: 'monthly',
    priority: '0.3',
    h1: 'Cookie Policy',
    summary:
      'Overview of essential browser storage, consent preferences, optional analytics, and advertising cookie controls on Short Study.'
  }
];

export const LEARN_ROUTE_DEFS = [
  {
    slug: 'python-programming',
    category: 'Python',
    title: 'Python Programming: Core Syntax to Object-Oriented Design',
    description:
      'Master Python from variables, operators, and control flow through functions, collections, OOP, file handling, and safe exception management.',
    topics: [
      'Introduction to Python, Variables & Data Types',
      'Operators, Conditionals & Loops',
      'Functions, Lists, Tuples, Dictionaries & Sets',
      'Object-Oriented Programming, File Handling & Exceptions'
    ]
  },
  {
    slug: 'c-programming',
    category: 'C Programming',
    title: 'C Programming: Memory Model, Pointers & Structures',
    description:
      'Build rock-solid systems foundations in C: compilation, scalar types, arrays, functions, pointer arithmetic, and struct memory layout.',
    topics: [
      'Introduction to C, Data Types & Operators',
      'Conditionals, Loops, Arrays & Functions',
      'Pointers & Structures'
    ]
  },
  {
    slug: 'cpp-object-oriented',
    category: 'C++',
    title: 'C++ Object-Oriented Programming & Polymorphism',
    description:
      'Learn C++ data types, references, classes, member initializer constructors, inheritance hierarchies, and runtime virtual polymorphism.',
    topics: [
      'Introduction to C++, Data Types & Functions',
      'Classes, Objects & Constructors',
      'Inheritance & Polymorphism'
    ]
  },
  {
    slug: 'web-development',
    category: 'Web Development',
    title: 'Web Development: Semantic HTML, CSS Layout & JavaScript DOM',
    description:
      'Build accessible, responsive websites using semantic HTML5, modern CSS Flexbox/Grid, ES6+ JavaScript, and safe DOM manipulation.',
    topics: [
      'HTML Fundamentals & Accessibility',
      'CSS Fundamentals & Responsive Web Design',
      'JavaScript Fundamentals & Safe DOM Manipulation'
    ]
  },
  {
    slug: 'computer-science-fundamentals',
    category: 'Computer Science Fundamentals',
    title: 'Computer Science Core: DSA, OS, Databases & Networks',
    description:
      'Connect software theory to production engineering across Data Structures, Algorithms, Operating Systems, Relational Databases, and TCP/IP.',
    topics: [
      'Data Structures & Algorithms',
      'Operating Systems & Database Fundamentals',
      'Computer Networks & Software Development Fundamentals'
    ]
  }
];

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

export function toAbsoluteUrl(pathOrUrl, origin = SITE_ORIGIN) {
  const trimmed = String(pathOrUrl || '').trim();
  if (!trimmed) return origin;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin.replace(/\/+$/, '')}${normalized}`;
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

  const socialImage = toAbsoluteUrl(
    seoObj.socialImage || featuredImageObj.url || DEFAULT_LOGO_URL
  );
  const canonicalUrl = `${SITE_ORIGIN}/news/${slug}`;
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
  const sources = Array.isArray(raw.sources) ? raw.sources : [];

  return {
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
      url: featuredImageObj.url ? toAbsoluteUrl(featuredImageObj.url) : toAbsoluteUrl(DEFAULT_LOGO_URL),
      alt: String(featuredImageObj.alt || title),
      caption: String(featuredImageObj.caption || ''),
      credit: String(featuredImageObj.credit || ''),
      sourceUrl: String(featuredImageObj.sourceUrl || '')
    },
    content,
    sources,
    keywords,
    searchTokens,
    seo: {
      title: seoTitle,
      description: seoDescription,
      canonicalUrl,
      socialImage
    }
  };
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

export async function fetchPublishedNewsFromFirestore(firebaseConfig, fetchImpl) {
  if (!firebaseConfig?.projectId || !firebaseConfig?.apiKey) {
    return {
      status: 'FAILED',
      articles: [],
      reason: 'Missing projectId or apiKey in firebase-applet-config.json'
    };
  }

  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents:runQuery?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;

  const queryPayload = {
    structuredQuery: {
      from: [{ collectionId: 'news' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'status' },
          op: 'EQUAL',
          value: { stringValue: 'published' }
        }
      },
      limit: 500
    }
  };

  try {
    const response =
      typeof fetchImpl === 'function'
        ? await fetchImpl(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(queryPayload),
            signal:
              typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                ? AbortSignal.timeout(10000)
                : undefined
          })
        : await postJsonNoKeepAlive(endpoint, queryPayload, 10000);

    if (!response.ok) {
      return {
        status: 'FAILED',
        articles: [],
        reason: `Firestore REST API returned HTTP ${response.status}`
      };
    }

    const payload = await response.json();
    if (!Array.isArray(payload)) {
      return {
        status: 'FAILED',
        articles: [],
        reason: 'Unexpected non-array JSON payload from Firestore runQuery'
      };
    }

    const bySlug = new Map();
    for (const row of payload) {
      if (!row?.document) continue;
      const normalized = normalizeArticleFromFirestoreDoc(row.document);
      if (normalized && !bySlug.has(normalized.slug)) {
        bySlug.set(normalized.slug, normalized);
      }
    }

    const articles = Array.from(bySlug.values()).sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    return {
      status: 'COMPLETE',
      articles
    };
  } catch (err) {
    return {
      status: 'FAILED',
      articles: [],
      reason: err instanceof Error ? err.message : String(err)
    };
  }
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
    const loc = def.route ? `${cleanOrigin}/${def.route}` : `${cleanOrigin}/`;
    pushEntry({
      loc,
      lastmod: buildDate,
      changefreq: def.changefreq,
      priority: def.priority
    });
  }

  for (const guide of LEARN_ROUTE_DEFS) {
    pushEntry({
      loc: `${cleanOrigin}/learn/${guide.slug}`,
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
      loc: `${cleanOrigin}/news/${slug}`,
      lastmod: toSitemapDate(article.updatedAt || article.publishedAt, buildDate),
      changefreq: 'weekly',
      priority: '0.8'
    });
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.com/schemas/sitemap/0.9">'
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
        <nav aria-label="Primary">
          <a href="/">Short Study</a> ·
          <a href="/news">Tech News</a> ·
          <a href="/coding-notes">Coding Notes</a> ·
          <a href="/affiliate-products">Affiliate Products</a> ·
          <a href="/about">About</a> ·
          <a href="/contact">Contact</a>
        </nav>
      </header>`;
}

function renderFooterFallbackHtml() {
  return `<footer style="border-top:1px solid rgba(255,255,255,0.08);padding:20px 24px;margin-top:40px">
        <p>© ${new Date().getFullYear()} Short Study · <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms-and-conditions">Terms</a> · <a href="/disclaimer">Disclaimer</a> · <a href="/affiliate-disclosure">Affiliate Disclosure</a> · <a href="/cookie-policy">Cookie Policy</a></p>
      </footer>`;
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
  for (const block of expandedBlocks) {
    if (!block || typeof block !== 'object') continue;
    const text = String(block.text || '').trim();
    if (block.type === 'heading' && text) {
      blocksHtml.push(`<h2>${escapeHtml(text)}</h2>`);
    } else if (block.type === 'subheading' && text) {
      blocksHtml.push(`<h3>${escapeHtml(text)}</h3>`);
    } else if (block.type === 'bullet_list' && Array.isArray(block.items)) {
      const items = block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
      blocksHtml.push(`<ul>${items}</ul>`);
    } else if (block.type === 'numbered_list' && Array.isArray(block.items)) {
      const items = block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
      blocksHtml.push(`<ol>${items}</ol>`);
    } else if (block.type === 'quote' && text) {
      blocksHtml.push(`<blockquote>${escapeHtml(text)}</blockquote>`);
    } else if (block.type === 'code' && text) {
      blocksHtml.push(`<pre><code>${escapeHtml(text)}</code></pre>`);
    } else if (text) {
      blocksHtml.push(`<p>${escapeHtml(text)}</p>`);
    }
  }

  const sourcesHtml =
    Array.isArray(article.sources) && article.sources.length > 0
      ? `<section><h2>Sources &amp; References</h2><ul>${article.sources
          .map((src) => {
            const label = escapeHtml(src.title || src.name || src.url || 'Source');
            return src.url
              ? `<li><a href="${escapeHtml(src.url)}" rel="noopener noreferrer">${label}</a></li>`
              : `<li>${label}</li>`;
          })
          .join('')}</ul></section>`
      : '';

  return `${renderNavHeaderHtml()}
      <main style="max-width:860px;margin:0 auto;padding:32px 24px">
        <p>${escapeHtml(article.category)} · ${article.readingTimeMinutes} min read</p>
        <h1>${escapeHtml(article.title)}</h1>
        ${article.subtitle ? `<p>${escapeHtml(article.subtitle)}</p>` : ''}
        <p>By ${escapeHtml(article.author)} · Published ${escapeHtml(
          String(article.publishedAt || '').slice(0, 10)
        )}</p>
        ${article.excerpt ? `<p>${escapeHtml(article.excerpt)}</p>` : ''}
        ${blocksHtml.join('\n        ')}
        ${sourcesHtml}
      </main>
      ${renderFooterFallbackHtml()}`;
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
  requireCompleteSitemap = process.env.REQUIRE_COMPLETE_SITEMAP === 'true'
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

  // Preserve clean SPA 404.html fallback for dynamic routes not yet prerendered
  const fallback404Html = renderStaticRouteHtml({
    baseHtml: rawBaseHtml,
    title: 'Short Study – Coding Notes, CS Fundamentals & Developer Resources',
    description:
      'Explore original programming notes in PDF format, computer science guides, practical code examples, technology news, and curated tech recommendations on Short Study.'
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
      reason: 'SKIP_REMOTE_NEWS_FETCH=true'
    };
  } else {
    fetchResult = await fetchPublishedNewsFromFirestore(firebaseConfig, fetchImpl);
  }

  const isComplete = fetchResult.status === 'COMPLETE';
  const seoStatus = isComplete ? 'COMPLETE' : 'PARTIAL';
  const publishedArticles = fetchResult.articles || [];

  if (!isComplete && requireCompleteSitemap) {
    throw new Error(`Strict SEO build aborted: ${fetchResult.reason || 'Firestore unreachable'}`);
  }

  const sitemapXml = buildSitemapXml({
    origin: SITE_ORIGIN,
    newsArticles: publishedArticles,
    buildDate
  });
  fs.writeFileSync(path.resolve(buildDir, 'sitemap.xml'), sitemapXml, 'utf8');

  const searchIndexJson = buildNewsSearchIndexJson(publishedArticles);
  fs.writeFileSync(
    path.resolve(buildDir, 'news-search-index.json'),
    `${JSON.stringify(searchIndexJson, null, 2)}\n`,
    'utf8'
  );

  // Keep public/sitemap.xml & public/news-search-index.json fresh only when remote fetch succeeded
  const publicDir = path.resolve(rootDir, 'public');
  if (isComplete && fs.existsSync(publicDir)) {
    fs.writeFileSync(path.resolve(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
    fs.writeFileSync(
      path.resolve(publicDir, 'news-search-index.json'),
      `${JSON.stringify(searchIndexJson, null, 2)}\n`,
      'utf8'
    );
  }

  let routesWritten = 0;

  // Render root and static pages
  for (const def of STATIC_ROUTE_DEFS) {
    const canonicalUrl = def.route ? `${SITE_ORIGIN}/${def.route}` : `${SITE_ORIGIN}/`;
    const extraLinks =
      def.route === 'news' && publishedArticles.length > 0
        ? `<section><h2>Latest Published Articles</h2><ul>${publishedArticles
            .slice(0, 20)
            .map(
              (a) =>
                `<li><a href="/news/${escapeHtml(a.slug)}">${escapeHtml(
                  a.title
                )}</a> — ${escapeHtml(a.category)}</li>`
            )
            .join('')}</ul></section>`
        : def.route === ''
        ? `<section><h2>Study Guides</h2><ul>${LEARN_ROUTE_DEFS.map(
            (g) => `<li><a href="/learn/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a></li>`
          ).join('')}</ul></section>`
        : '';

    const structuredData =
      def.route === ''
        ? {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Short Study',
            url: `${SITE_ORIGIN}/`,
            description: def.description,
            publisher: {
              '@type': 'Organization',
              name: 'Short Study',
              url: `${SITE_ORIGIN}/`
            }
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: def.h1, item: canonicalUrl }
            ]
          };

    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: def.title,
      description: def.description,
      structuredData,
      mainFallbackHtml: `${renderNavHeaderHtml()}
      <main style="max-width:960px;margin:0 auto;padding:32px 24px">
        <h1>${escapeHtml(def.h1)}</h1>
        <p>${escapeHtml(def.summary)}</p>
        ${extraLinks}
      </main>
      ${renderFooterFallbackHtml()}`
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

  // Render learn guides
  for (const guide of LEARN_ROUTE_DEFS) {
    const canonicalUrl = `${SITE_ORIGIN}/learn/${guide.slug}`;
    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: `${guide.title} – Short Study`,
      description: guide.description,
      ogType: 'article',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: guide.title,
          description: guide.description,
          mainEntityOfPage: canonicalUrl,
          author: { '@type': 'Organization', name: 'Short Study', url: SITE_ORIGIN },
          publisher: {
            '@type': 'Organization',
            name: 'Short Study',
            url: SITE_ORIGIN,
            logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}${DEFAULT_LOGO_URL}` }
          }
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Coding Notes', item: `${SITE_ORIGIN}/coding-notes` },
            { '@type': 'ListItem', position: 3, name: guide.category, item: canonicalUrl }
          ]
        }
      ],
      mainFallbackHtml: `${renderNavHeaderHtml()}
      <main style="max-width:960px;margin:0 auto;padding:32px 24px">
        <p>${escapeHtml(guide.category)}</p>
        <h1>${escapeHtml(guide.title)}</h1>
        <p>${escapeHtml(guide.description)}</p>
        <h2>Core Topics Covered</h2>
        <ul>${guide.topics.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </main>
      ${renderFooterFallbackHtml()}`
    });

    const guideDir = path.resolve(buildDir, 'learn', guide.slug);
    fs.mkdirSync(guideDir, { recursive: true });
    fs.writeFileSync(path.resolve(guideDir, 'index.html'), html, 'utf8');
    routesWritten += 1;
  }

  // Render every published news article statically
  for (const article of publishedArticles) {
    const canonicalUrl = `${SITE_ORIGIN}/news/${article.slug}`;
    const html = renderStaticRouteHtml({
      baseHtml: rawBaseHtml,
      canonicalUrl,
      title: article.seo.title,
      description: article.seo.description,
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
          headline: article.title,
          description: article.seo.description,
          image: [article.seo.socialImage],
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          author: { '@type': 'Person', name: article.author },
          publisher: {
            '@type': 'Organization',
            name: 'Short Study',
            url: SITE_ORIGIN,
            logo: {
              '@type': 'ImageObject',
              url: `${SITE_ORIGIN}${DEFAULT_LOGO_URL}`
            }
          },
          articleSection: article.category,
          keywords: article.keywords?.length ? article.keywords.join(', ') : undefined,
          mainEntityOfPage: canonicalUrl
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'News', item: `${SITE_ORIGIN}/news` },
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

  console.log(
    `[SEO BUILD] STATUS=${seoStatus} publishedNews=${publishedArticles.length} staticRoutes=${routesWritten}${
      fetchResult.reason ? ` reason="${fetchResult.reason}"` : ''
    }`
  );

  return {
    status: seoStatus,
    reason: fetchResult.reason || null,
    articlesCount: publishedArticles.length,
    routesWritten
  };
}
