export const CODING_CATEGORIES = [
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
] as const;

export type CodingCategory = (typeof CODING_CATEGORIES)[number];

export const PRODUCT_CATEGORIES = [
  'Programming Accessories',
  'Keyboards and Mice',
  'Laptops and Computers',
  'Developer Tools',
  'Audio Equipment',
  'Study Accessories',
  'Storage Devices',
  'Other Technology Products'
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface CodingNote {
  id: string;
  title: string;
  slug: string;
  description: string;
  language: CodingCategory;
  fileUrl: string;
  fileSize: number;
  filename: string;
  isPublished: boolean;
  authorUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export type VideoFormat = 'auto' | 'standard' | 'short';

export type VideoAspectRatio = '9:16' | '4:5' | '1:1' | '4:3' | '16:9' | '21:9';

export interface VideoItem {
  id: string;
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  description: string;
  format: VideoFormat;
  aspectRatio?: VideoAspectRatio;
  hasExplicitAspect?: boolean;
  published: boolean;
  authorUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AffiliateProduct {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  category: ProductCategory;
  features: string[];
  specifications: string;
  suitableAudience: string;
  advantages: string;
  limitations: string;
  affiliateUrl: string;
  disclosureStatus: boolean;
  isPublished: boolean;
  authorUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaFile {
  id: string;
  filename: string;
  originalName: string;
  storageUrl: string;
  fileType: 'pdf' | 'image';
  mimeType: string;
  fileSize: number;
  uploadedByUid: string;
  createdAt: Date;
}

export interface WebsiteSettings {
  siteName: string;
  siteDescription: string;
  logoText: string;
  logoUrl: string;
  contactEmail: string;
  instagramHandle: string;
  instagramUrl: string;
  footerDescription: string;
  seoTitle: string;
  seoDescription: string;
  upiId: string;
  updatedByUid?: string;
  updatedAt?: Date;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: Date;
  status: 'new' | 'reviewed';
}

export const NEWS_CATEGORIES = [
  'Artificial Intelligence',
  'Programming',
  'Web Development',
  'Cybersecurity',
  'Technology',
  'Startups',
  'Developer Tools',
  'Science & Innovation',
  'General Tech'
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
export type NewsStatus = 'draft' | 'published' | 'scheduled';

export type NewsBlockType =
  | 'paragraph'
  | 'heading'
  | 'subheading'
  | 'bullet_list'
  | 'numbered_list'
  | 'quote'
  | 'code'
  | 'callout'
  | 'table'
  | 'image'
  | 'video';

export interface NewsContentBlock {
  id: string;
  type: NewsBlockType;
  text?: string;
  items?: string[];
  language?: string;
  title?: string;
  caption?: string;
  credit?: string;
  alt?: string;
  url?: string;
  sourceUrl?: string;
  headers?: string[];
  rows?: string[][];
}

export interface NewsFeaturedImage {
  url: string;
  alt: string;
  caption: string;
  credit: string;
  sourceUrl: string;
}

export interface NewsAdditionalImage {
  url: string;
  alt: string;
  caption: string;
  credit: string;
  sourceUrl: string;
  order: number;
}

export type NewsVideoProvider = 'youtube' | 'youtube_shorts' | 'vimeo';

export interface NewsVideoItem {
  url: string;
  embedUrl: string;
  provider: NewsVideoProvider;
  title: string;
  description: string;
  thumbnailUrl: string;
  sourceUrl: string;
}

export type NewsSourceRole =
  | 'original_source'
  | 'additional_reference'
  | 'image_credit'
  | 'video_source';

export interface NewsSourceItem {
  name: string;
  title: string;
  url: string;
  publishedDate: string;
  role: NewsSourceRole;
}

export interface NewsSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  socialImage: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  category: NewsCategory;
  excerpt: string;
  content: NewsContentBlock[];
  featuredImage: NewsFeaturedImage;
  images: NewsAdditionalImage[];
  videos: NewsVideoItem[];
  sources: NewsSourceItem[];
  author: string;
  status: NewsStatus;
  isFeatured: boolean;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  scheduledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  authorUid: string;
  seo: NewsSeoMetadata;
  keywords?: string[];
  searchTokens?: string[];
  contentHash?: string;
  publisher?: string;
  sourceUrl?: string;
  isAutomated?: boolean;
}

export interface NewsAutomationSource {
  id: string;
  name: string;
  url: string;
  defaultCategory: NewsCategory;
  enabled: boolean;
}

export interface NewsAutomationSettings {
  autoFetchEnabled: boolean;
  dailyFetchTimeIst: string; // e.g. "04:00 AM"
  timezone: string; // "Asia/Kolkata"
  maxStoriesPerRun: number;
  draftApprovalMode: boolean; // default true
  sources: NewsAutomationSource[];
  lastAttemptedSyncAt?: Date | null;
  lastSuccessfulSyncAt?: Date | null;
  lastSyncStatus?: 'success' | 'partial' | 'failed' | 'idle';
  totalCollected: number;
  totalDuplicatesSkipped: number;
  failedSourcesCount: number;
  updatedAt?: Date;
}

export interface NewsAutomationLog {
  id: string;
  runId: string;
  startedAt: Date;
  completedAt: Date;
  timezone: string;
  sourcesAttempted: number;
  sourcesSuccessful: number;
  sourcesFailed: number;
  storiesFetched: number;
  storiesAccepted: number;
  duplicatesSkipped: number;
  draftsCreated: number;
  failedSources: string[];
  errors: string[];
  status: 'success' | 'partial' | 'failed';
  triggeredBy: 'cron_schedule' | 'manual_dispatch';
}

export interface NewsAutomationHistoryItem {
  contentHash: string;
  normalizedUrl: string;
  title: string;
  publisher: string;
  status: 'draft_created' | 'published' | 'rejected' | 'deleted';
  firstSeenAt: Date;
  lastSeenAt: Date;
}

export const DEFAULT_AUTOMATION_FEEDS: NewsAutomationSource[] = [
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

export const DEFAULT_AUTOMATION_SETTINGS: NewsAutomationSettings = {
  autoFetchEnabled: true,
  dailyFetchTimeIst: '04:00 AM',
  timezone: 'Asia/Kolkata',
  maxStoriesPerRun: 10,
  draftApprovalMode: true,
  sources: DEFAULT_AUTOMATION_FEEDS,
  lastAttemptedSyncAt: null,
  lastSuccessfulSyncAt: null,
  lastSyncStatus: 'idle',
  totalCollected: 0,
  totalDuplicatesSkipped: 0,
  failedSourcesCount: 0
};

export const SITE_ORIGIN = 'https://fartiyal821.github.io';

export const DEFAULT_LOGO_URL = '/assets/aistudio/Minimal_Blue_Coding_Symbol_97742d69.png';
export const DEFAULT_UI_LOGO_URL = '/assets/aistudio/logo-64.png';

export function resolvePublicAssetUrl(url: string): string {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
  if (url.startsWith('/assets/') || url.startsWith('/pdfs/')) {
    return `${base}${url}`;
  }
  return url;
}

export function resolveBrandUiLogoUrl(logoUrl?: string): string {
  const trimmed = (logoUrl || '').trim();
  if (!trimmed || trimmed === DEFAULT_LOGO_URL) {
    return resolvePublicAssetUrl(DEFAULT_UI_LOGO_URL);
  }
  return resolvePublicAssetUrl(trimmed);
}

export function toAbsoluteSiteUrl(pathOrUrl: string): string {
  const trimmed = (pathOrUrl || '').trim();
  if (!trimmed) return `${SITE_ORIGIN}/`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${SITE_ORIGIN}${normalizedPath}`;
}

/**
 * Produces canonical GitHub Pages URLs matching directory-backed 200 OK responses:
 * - Root: https://fartiyal821.github.io/
 * - Routes: https://fartiyal821.github.io/news/ (trailing slash, no query/hash)
 */
export function toCanonicalSiteUrl(pathOrUrl: string): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw || raw === '/') return `${SITE_ORIGIN}/`;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const origin = `${parsed.protocol}//${parsed.host}`;
      const cleanPath = parsed.pathname.replace(/\/+$/, '');
      return cleanPath ? `${origin}${cleanPath}/` : `${origin}/`;
    } catch {
      return `${SITE_ORIGIN}/`;
    }
  }

  const withoutQuery = raw.split(/[?#]/)[0] || '/';
  const normalized = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const cleanPath = normalized.replace(/\/+$/, '');
  return cleanPath ? `${SITE_ORIGIN}${cleanPath}/` : `${SITE_ORIGIN}/`;
}

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  siteName: 'Short Study',
  siteDescription:
    'Explore programming notes, computer science concepts, practical learning resources, and carefully selected technology products — all in one place.',
  logoText: 'Short Study',
  logoUrl: DEFAULT_LOGO_URL,
  contactEmail: 'gauravfartiyal751@gmail.com',
  instagramHandle: '@shortstudy999',
  instagramUrl: 'https://www.instagram.com/shortstudy999/',
  footerDescription:
    'An educational platform dedicated to clear programming notes, computer science fundamentals, and practical developer resources.',
  seoTitle: 'Short Study – Coding Notes, CS Guides & Tech News',
  seoDescription:
    'Free programming PDF notes, computer science guides, verified code examples, technology news, and curated developer gear on Short Study.',
  upiId: '9315671951@paytm'
};
