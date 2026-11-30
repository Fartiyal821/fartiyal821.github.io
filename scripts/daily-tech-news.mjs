import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';

export const TIMEZONE = 'Asia/Kolkata';

export const DEFAULT_AUTOMATION_FEEDS = [
  {
    id: 'techcrunch',
    name: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    defaultCategory: 'Startups',
    enabled: true
  },
  {
    id: 'theverge',
    name: 'The Verge',
    url: 'https://www.theverge.com/rss/index.xml',
    defaultCategory: 'Technology',
    enabled: true
  },
  {
    id: 'arstechnica',
    name: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    defaultCategory: 'Science & Innovation',
    enabled: true
  },
  {
    id: 'wired',
    name: 'Wired',
    url: 'https://www.wired.com/feed/rss',
    defaultCategory: 'General Tech',
    enabled: true
  },
  {
    id: 'engadget',
    name: 'Engadget',
    url: 'https://www.engadget.com/rss.xml',
    defaultCategory: 'Technology',
    enabled: true
  }
];

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'ref',
  'ref_src',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'guccounter',
  'guce_referrer',
  'guce_referrer_sig',
  '_ga',
  'ncid'
]);

export function normalizeStoryUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    parsed.protocol = 'https:';
    parsed.hash = '';

    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
        parsed.searchParams.delete(key);
      }
    }

    let pathname = parsed.pathname;
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    parsed.pathname = pathname;

    return parsed.toString();
  } catch {
    return '';
  }
}

export function computeStoryContentHash(normalizedUrl, title) {
  const cleanTitle = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const raw = `${normalizedUrl.toLowerCase()}|${cleanTitle}`;
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

export function cleanTextSummary(rawHtml) {
  if (!rawHtml) return '';
  let text = String(rawHtml);

  // Remove scripts, styles, iframes
  text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

  // Strip all HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Decode common HTML/XML entities
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8230;/g, '...');

  // Strip boilerplate feed disclaimers
  text = text.replace(/\bThe post .* appeared first on .*/gi, '');
  text = text.replace(/\bRead full article on .*/gi, '');
  text = text.replace(/\bRead more\b\.?/gi, '');
  text = text.replace(/\bContinue reading\b\.?/gi, '');

  // Normalize whitespace
  text = text.replace(/\s+/g, ' ').trim();

  if (text.length > 450) {
    const truncated = text.slice(0, 440);
    const lastPeriod = Math.max(truncated.lastIndexOf('. '), truncated.lastIndexOf('! '), truncated.lastIndexOf('? '));
    if (lastPeriod > 160) {
      return `${truncated.slice(0, lastPeriod + 1).trim()}`;
    }
    return `${truncated.trim()}...`;
  }

  return text;
}

export function slugifyHeadline(title) {
  const base = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
  return base || `tech-news-${Date.now().toString(36)}`;
}

export function categorizeStory(title, summary, tags = [], fallback = 'Technology') {
  const haystack = `${title} ${summary} ${tags.join(' ')}`.toLowerCase();

  const rules = [
    {
      category: 'Artificial Intelligence',
      keywords: [
        'artificial intelligence', 'openai', 'anthropic', 'claude', 'chatgpt',
        'gemini', 'deepseek', 'copilot', 'llm', 'generative ai', 'machine learning',
        'neural network', 'deep learning', 'groq', 'nvidia ai', 'ai chip', 'tensor processor', 'npu'
      ]
    },
    {
      category: 'Cybersecurity',
      keywords: [
        'cybersecurity', 'ransomware', 'malware', 'zero-day', 'vulnerability',
        'data breach', 'hacker', 'phishing', 'cve-', 'spyware', 'exploit',
        'credential', 'ddos', 'infosec', 'infostealer'
      ]
    },
    {
      category: 'Developer Tools',
      keywords: [
        'developer tool', 'devops', 'docker', 'kubernetes', 'github', 'gitlab',
        'vs code', 'visual studio', 'ide', 'ci/cd', 'sdk', 'terminal', 'npm'
      ]
    },
    {
      category: 'Programming',
      keywords: [
        'programming', 'python', 'rust', 'typescript', 'javascript', 'golang',
        'c++', 'c programming', 'java', 'compiler', 'framework', 'runtime',
        'open-source', 'linux kernel', 'sql'
      ]
    },
    {
      category: 'Web Development',
      keywords: [
        'web development', 'browser', 'chrome', 'firefox', 'webkit', 'safari',
        'html', 'css', 'dom', 'webassembly', 'wasm', 'frontend'
      ]
    },
    {
      category: 'Startups',
      keywords: [
        'startup', 'funding round', 'venture capital', 'seed round', 'series a',
        'series b', 'valuation', 'y combinator', 'acquisition', 'angel investor'
      ]
    },
    {
      category: 'Science & Innovation',
      keywords: [
        'science', 'nasa', 'space', 'quantum', 'astronomy', 'telescope', 'spacex',
        'fusion energy', 'biotech', 'mars', 'satellite', 'physics'
      ]
    },
    {
      category: 'Technology',
      keywords: [
        'apple', 'google', 'microsoft', 'intel', 'amd', 'qualcomm', 'semiconductor',
        'smartphone', 'chipset', 'hardware', 'laptop', 'tablet'
      ]
    }
  ];

  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (haystack.includes(kw)) {
        return rule.category;
      }
    }
  }

  return fallback;
}

export function parseRssOrAtomXml(xmlText, publisherName) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    trimValues: true
  });

  const parsed = parser.parse(xmlText);
  const items = [];

  // 1. RSS 2.0 format (<rss><channel><item>...)
  const rssChannel = parsed?.rss?.channel;
  if (rssChannel) {
    const rawItems = Array.isArray(rssChannel.item)
      ? rssChannel.item
      : rssChannel.item
      ? [rssChannel.item]
      : [];

    for (const raw of rawItems) {
      const title = String(raw.title || '').trim();
      let link = '';
      if (typeof raw.link === 'string') {
        link = raw.link.trim();
      } else if (raw.link?.['#text']) {
        link = String(raw.link['#text']).trim();
      } else if (typeof raw.guid === 'string' && raw.guid.startsWith('http')) {
        link = raw.guid.trim();
      } else if (raw.guid?.['#text'] && String(raw.guid['#text']).startsWith('http')) {
        link = String(raw.guid['#text']).trim();
      }

      const pubDateStr = raw.pubDate || raw['dc:date'] || '';
      const pubDate = pubDateStr ? new Date(pubDateStr) : new Date();

      const rawDescription =
        raw['content:encoded'] || raw.description || raw['content:encoded']?.[0] || '';
      const summary = cleanTextSummary(rawDescription);

      // Extract image if available
      let imageUrl = '';
      if (raw['media:content']?.['@_url']) {
        imageUrl = raw['media:content']['@_url'];
      } else if (raw.enclosure?.['@_type']?.startsWith('image/') && raw.enclosure?.['@_url']) {
        imageUrl = raw.enclosure['@_url'];
      } else if (raw['media:thumbnail']?.['@_url']) {
        imageUrl = raw['media:thumbnail']['@_url'];
      }

      // Collect tags/categories
      const tags = [];
      if (Array.isArray(raw.category)) {
        for (const cat of raw.category) {
          if (typeof cat === 'string') tags.push(cat);
          else if (cat?.['#text']) tags.push(String(cat['#text']));
        }
      } else if (typeof raw.category === 'string') {
        tags.push(raw.category);
      }

      items.push({
        title,
        link,
        pubDate: Number.isNaN(pubDate.getTime()) ? new Date() : pubDate,
        summary,
        imageUrl: typeof imageUrl === 'string' && imageUrl.startsWith('https://') ? imageUrl : '',
        tags,
        publisher: publisherName
      });
    }
    return items;
  }

  // 2. Atom format (<feed><entry>...)
  const atomFeed = parsed?.feed;
  if (atomFeed) {
    const rawEntries = Array.isArray(atomFeed.entry)
      ? atomFeed.entry
      : atomFeed.entry
      ? [atomFeed.entry]
      : [];

    for (const raw of rawEntries) {
      const title = typeof raw.title === 'string' ? raw.title : raw.title?.['#text'] || '';
      let link = '';
      if (Array.isArray(raw.link)) {
        const alt = raw.link.find((l) => l?.['@_rel'] === 'alternate') || raw.link[0];
        link = alt?.['@_href'] || '';
      } else if (raw.link?.['@_href']) {
        link = raw.link['@_href'];
      } else if (typeof raw.id === 'string' && raw.id.startsWith('http')) {
        link = raw.id;
      }

      const pubDateStr = raw.published || raw.updated || '';
      const pubDate = pubDateStr ? new Date(pubDateStr) : new Date();

      const rawContent = raw.content?.['#text'] || raw.summary?.['#text'] || raw.summary || '';
      const summary = cleanTextSummary(rawContent);

      const tags = [];
      if (Array.isArray(raw.category)) {
        for (const c of raw.category) {
          if (c?.['@_term']) tags.push(c['@_term']);
        }
      } else if (raw.category?.['@_term']) {
        tags.push(raw.category['@_term']);
      }

      items.push({
        title: String(title).trim(),
        link: String(link).trim(),
        pubDate: Number.isNaN(pubDate.getTime()) ? new Date() : pubDate,
        summary,
        imageUrl: '',
        tags,
        publisher: publisherName
      });
    }
    return items;
  }

  return items;
}

export async function fetchFeedXmlWithTimeout(url, timeoutMs = 15000, fetchImpl = globalThis.fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'ShortStudy-NewsAutomation/1.0 (+https://fartiyal821.github.io/about)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
      },
      signal: controller.signal
    });

    if (!res.ok) {
      throw new Error(`Feed request failed with HTTP ${res.status} ${res.statusText}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Main automated tech news collection runner.
 * Safe for dry-run simulation or execution via GitHub Actions with FIREBASE_SERVICE_ACCOUNT_JSON.
 */
export async function runDailyTechNewsAutomation(options = {}) {
  const {
    dryRun = process.env.DRY_RUN === 'true' || process.argv.includes('--dry-run'),
    maxStories = Number(process.env.MAX_STORIES || 10),
    feeds = DEFAULT_AUTOMATION_FEEDS,
    fetchXmlImpl = fetchFeedXmlWithTimeout,
    serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  } = options;

  const runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const startedAt = new Date();
  console.log(`[NEWS AUTOMATION] Starting daily tech news run: ${runId} (dryRun=${dryRun})`);

  let db = null;
  let admin = null;

  if (!dryRun) {
    if (!serviceAccountJson) {
      console.warn(
        '[NEWS AUTOMATION] Warning: FIREBASE_SERVICE_ACCOUNT_JSON secret is not set. Running in DRY-RUN mode. Set FIREBASE_SERVICE_ACCOUNT_JSON in GitHub repository secrets to enable production Firestore storage.'
      );
    } else {
      try {
        const adminModule = await import('firebase-admin');
        admin = adminModule.default;
        let creds;
        if (typeof serviceAccountJson === 'string' && serviceAccountJson.trim().startsWith('{')) {
          creds = JSON.parse(serviceAccountJson);
        } else if (fs.existsSync(serviceAccountJson)) {
          creds = JSON.parse(fs.readFileSync(serviceAccountJson, 'utf8'));
        } else {
          throw new Error('Invalid service account JSON payload or file path.');
        }

        if (!admin.apps.length) {
          admin.initializeApp({
            credential: admin.credential.cert(creds)
          });
        }
        db = admin.firestore();
      } catch (err) {
        console.error('[NEWS AUTOMATION] Failed to initialize Firebase Admin SDK:', err.message);
        throw err;
      }
    }
  }

  const enabledFeeds = feeds.filter((f) => f && f.enabled !== false);
  const stats = {
    runId,
    startedAt,
    timezone: TIMEZONE,
    sourcesAttempted: enabledFeeds.length,
    sourcesSuccessful: 0,
    sourcesFailed: 0,
    storiesFetched: 0,
    storiesAccepted: 0,
    duplicatesSkipped: 0,
    draftsCreated: 0,
    failedSources: [],
    errors: [],
    status: 'success'
  };

  const processedHashes = new Set();
  const collectedStories = [];

  for (const feed of enabledFeeds) {
    console.log(`[NEWS AUTOMATION] Fetching RSS feed: ${feed.name} (${feed.url})`);
    try {
      const xml = await fetchXmlImpl(feed.url);
      const items = parseRssOrAtomXml(xml, feed.name);
      stats.sourcesSuccessful += 1;
      stats.storiesFetched += items.length;

      for (const item of items) {
        const normalizedUrl = normalizeStoryUrl(item.link);
        if (!normalizedUrl || !item.title || item.title.trim().length < 5) {
          continue;
        }

        const contentHash = computeStoryContentHash(normalizedUrl, item.title);
        if (processedHashes.has(contentHash)) {
          stats.duplicatesSkipped += 1;
          continue;
        }
        processedHashes.add(contentHash);

        // Check if previously rejected, deleted, or stored in Firestore
        if (db) {
          const histDoc = await db.collection('news_automation_history').doc(contentHash).get();
          if (histDoc.exists) {
            const histData = histDoc.data();
            // Crucial requirement: rejected or deleted stories must never be re-created automatically!
            if (histData.status === 'rejected' || histData.status === 'deleted' || histData.status === 'draft_created' || histData.status === 'published') {
              stats.duplicatesSkipped += 1;
              continue;
            }
          }

          // Check existing news by sourceUrl
          const existingUrlSnap = await db.collection('news').where('sourceUrl', '==', normalizedUrl).limit(1).get();
          if (!existingUrlSnap.empty) {
            stats.duplicatesSkipped += 1;
            continue;
          }
        }

        const summary = item.summary || `${item.title}. Reported by ${feed.name}.`;
        if (summary.length < 25) {
          continue;
        }

        const category = categorizeStory(item.title, summary, item.tags, feed.defaultCategory);
        const slug = slugifyHeadline(item.title);

        collectedStories.push({
          contentHash,
          title: item.title.trim().slice(0, 180),
          slug,
          subtitle: `Reported by ${feed.name}`,
          category,
          excerpt: summary.slice(0, 480),
          normalizedUrl,
          imageUrl: item.imageUrl,
          publisher: feed.name,
          pubDate: item.pubDate,
          tags: item.tags
        });

        stats.storiesAccepted += 1;
        if (collectedStories.length >= maxStories) {
          break;
        }
      }
    } catch (err) {
      stats.sourcesFailed += 1;
      stats.failedSources.push(feed.name);
      const errMsg = `Feed ${feed.name} (${feed.url}): ${err instanceof Error ? err.message : String(err)}`;
      stats.errors.push(errMsg);
      console.warn(`[NEWS AUTOMATION] Error fetching feed: ${errMsg}`);
    }

    if (collectedStories.length >= maxStories) {
      break;
    }
  }

  // Insert verified stories into Firestore as DRAFTS
  if (db && collectedStories.length > 0) {
    const FieldValue = admin.firestore.FieldValue;
    const batch = db.batch();

    for (const story of collectedStories) {
      const articleId = `news-auto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const docRef = db.collection('news').doc(articleId);

      const payload = {
        title: story.title,
        slug: story.slug,
        subtitle: story.subtitle,
        category: story.category,
        excerpt: story.excerpt,
        content: [
          {
            id: 'lead-summary',
            type: 'paragraph',
            text: story.excerpt
          },
          {
            id: 'callout-notice',
            type: 'callout',
            title: 'Editorial Feed Summary',
            text: `This report is an editorial summary based on coverage by ${story.publisher}. Review before publishing.`
          },
          {
            id: 'source-link',
            type: 'paragraph',
            text: `Read the full reporting and context at [${story.publisher}](${story.normalizedUrl}).`
          }
        ],
        featuredImage: {
          url: story.imageUrl || '',
          alt: story.title,
          caption: '',
          credit: story.publisher,
          sourceUrl: story.normalizedUrl
        },
        images: [],
        videos: [],
        sources: [
          {
            name: story.publisher,
            title: story.title,
            url: story.normalizedUrl,
            publishedDate: story.pubDate.toISOString().slice(0, 10),
            role: 'original_source'
          }
        ],
        author: `${story.publisher} / Short Study News Desk`,
        status: 'draft', // DRAFT APPROVAL MODE: never automatically published
        isFeatured: false,
        readingTimeMinutes: 2,
        publishedAt: null,
        scheduledAt: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        authorUid: 'system-automation',
        seo: {
          title: story.title,
          description: story.excerpt,
          canonicalUrl: `https://fartiyal821.github.io/news/${story.slug}/`,
          socialImage: story.imageUrl || ''
        },
        keywords: [story.category, story.publisher, 'Technology'],
        searchTokens: [
          ...story.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3),
          story.category.toLowerCase(),
          story.publisher.toLowerCase()
        ].slice(0, 30),
        contentHash: story.contentHash,
        publisher: story.publisher,
        sourceUrl: story.normalizedUrl,
        isAutomated: true
      };

      batch.set(docRef, payload);

      // Record in news_automation_history so it is never re-created
      const histRef = db.collection('news_automation_history').doc(story.contentHash);
      batch.set(
        histRef,
        {
          contentHash: story.contentHash,
          normalizedUrl: story.normalizedUrl,
          title: story.title,
          publisher: story.publisher,
          status: 'draft_created',
          firstSeenAt: FieldValue.serverTimestamp(),
          lastSeenAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );

      stats.draftsCreated += 1;
    }

    // Save execution log
    const logRef = db.collection('news_automation_logs').doc(runId);
    batch.set(logRef, {
      ...stats,
      completedAt: FieldValue.serverTimestamp(),
      status: stats.sourcesFailed === 0 ? 'success' : stats.sourcesSuccessful > 0 ? 'partial' : 'failed',
      triggeredBy: process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' ? 'manual_dispatch' : 'cron_schedule'
    });

    // Update settings summary
    const settingsRef = db.collection('news_automation_settings').doc('config');
    batch.set(
      settingsRef,
      {
        lastAttemptedSyncAt: FieldValue.serverTimestamp(),
        lastSuccessfulSyncAt: stats.sourcesSuccessful > 0 ? FieldValue.serverTimestamp() : null,
        lastSyncStatus: stats.sourcesFailed === 0 ? 'success' : stats.sourcesSuccessful > 0 ? 'partial' : 'failed',
        totalCollected: FieldValue.increment(stats.draftsCreated),
        totalDuplicatesSkipped: FieldValue.increment(stats.duplicatesSkipped),
        failedSourcesCount: stats.sourcesFailed,
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    await batch.commit();
    console.log(`[NEWS AUTOMATION] Successfully committed ${stats.draftsCreated} drafts to Firestore.`);
  }

  const completedAt = new Date();
  stats.completedAt = completedAt;
  stats.status = stats.sourcesFailed === 0 ? 'success' : stats.sourcesSuccessful > 0 ? 'partial' : 'failed';

  console.log('--------------------------------------------------');
  console.log(`[NEWS AUTOMATION SUMMARY: ${runId}]`);
  console.log(`  Timezone:          ${TIMEZONE}`);
  console.log(`  Sources Attempted: ${stats.sourcesAttempted}`);
  console.log(`  Sources Succeeded: ${stats.sourcesSuccessful}`);
  console.log(`  Sources Failed:    ${stats.sourcesFailed} (${stats.failedSources.join(', ') || 'none'})`);
  console.log(`  Stories Fetched:   ${stats.storiesFetched}`);
  console.log(`  Duplicates Skipped:${stats.duplicatesSkipped}`);
  console.log(`  Drafts Created:    ${stats.draftsCreated} (Status: draft, awaiting admin review)`);
  console.log(`  Overall Status:    ${stats.status.toUpperCase()}`);
  console.log('--------------------------------------------------');

  return stats;
}

// Auto-run if executed directly
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  runDailyTechNewsAutomation()
    .then((result) => {
      if (result.status === 'failed') process.exitCode = 1;
    })
    .catch((err) => {
      console.error('[NEWS AUTOMATION FATAL ERROR]:', err);
      process.exitCode = 1;
    });
}
