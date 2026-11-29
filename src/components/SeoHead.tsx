import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import {
  DEFAULT_LOGO_URL,
  SITE_ORIGIN,
  resolvePublicAssetUrl,
  toAbsoluteSiteUrl
} from '../types';

interface SeoHeadProps {
  title: string;
  description: string;
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  ogImage?: string;
  canonicalUrl?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string) {
  const el = document.querySelector(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertLink(rel: string, href: string, type?: string) {
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  if (type) {
    el.setAttribute('type', type);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  noIndex = false,
  ogType = 'website',
  ogImage,
  canonicalUrl: canonicalOverride,
  publishedTime,
  modifiedTime,
  author,
  section,
  structuredData
}: SeoHeadProps) {
  const location = useLocation();
  const { settings } = useAppContext();
  const logoHref = resolvePublicAssetUrl(settings.logoUrl || DEFAULT_LOGO_URL);

  useEffect(() => {
    document.title = title;
    const cleanPath = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '');
    const canonicalUrl = canonicalOverride || `${SITE_ORIGIN}${cleanPath}`;
    const rawSocialImage = ogImage || settings.logoUrl || DEFAULT_LOGO_URL;
    const absoluteImageUrl = toAbsoluteSiteUrl(rawSocialImage);

    upsertLink('icon', logoHref, 'image/png');
    upsertLink('shortcut icon', logoHref, 'image/png');
    upsertLink('apple-touch-icon', logoHref);

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', settings.siteName || 'Short Study');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', absoluteImageUrl);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', absoluteImageUrl);

    if (ogType === 'article') {
      if (publishedTime) upsertMeta('property', 'article:published_time', publishedTime);
      else removeMeta('property', 'article:published_time');
      if (modifiedTime) upsertMeta('property', 'article:modified_time', modifiedTime);
      else removeMeta('property', 'article:modified_time');
      if (author) upsertMeta('property', 'article:author', author);
      else removeMeta('property', 'article:author');
      if (section) upsertMeta('property', 'article:section', section);
      else removeMeta('property', 'article:section');
    } else {
      removeMeta('property', 'article:published_time');
      removeMeta('property', 'article:modified_time');
      removeMeta('property', 'article:author');
      removeMeta('property', 'article:section');
    }

    let robotsEl = document.querySelector('meta[name="robots"]');
    if (noIndex) {
      if (!robotsEl) {
        robotsEl = document.createElement('meta');
        robotsEl.setAttribute('name', 'robots');
        document.head.appendChild(robotsEl);
      }
      robotsEl.setAttribute('content', 'noindex, nofollow');
    } else if (robotsEl) {
      robotsEl.remove();
    }

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const existingLd = document.getElementById('shortstudy-jsonld');
    if (existingLd) existingLd.remove();

    if (structuredData) {
      const script = document.createElement('script');
      script.id = 'shortstudy-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }
  }, [
    title,
    description,
    noIndex,
    ogType,
    ogImage,
    canonicalOverride,
    publishedTime,
    modifiedTime,
    author,
    section,
    location.pathname,
    structuredData,
    logoHref,
    settings.siteName,
    settings.logoUrl
  ]);

  return null;
}
