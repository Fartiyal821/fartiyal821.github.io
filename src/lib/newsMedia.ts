import { normalizeImageInputUrl } from './googleDrive';
import type { NewsVideoProvider } from '../types';

export interface ValidatedVideoResult {
  url: string;
  embedUrl: string;
  provider: NewsVideoProvider;
  thumbnailUrl: string;
}

export function validateSafeHref(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/<[^>]+>/.test(trimmed)) {
    throw new Error('HTML tags are not permitted inside URLs.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Please enter a valid URL starting with https://');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs must not contain embedded credentials.');
  }
  return parsed.toString();
}

export function isSafeRenderableHref(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function validateNewsImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/<[^>]+>/.test(trimmed)) {
    throw new Error('HTML tags are not permitted inside image URLs.');
  }
  const normalized = normalizeImageInputUrl(trimmed);
  const isLocalAsset =
    /^\/assets\/[a-zA-Z0-9_.\-/]+$/.test(normalized) && !normalized.includes('..');
  if (isLocalAsset) return normalized;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('Image URL must be a valid https:// URL or /assets/ path.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Image URL must use secure HTTPS (https://).');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Image URL must not contain credentials.');
  }
  return parsed.toString().slice(0, 600);
}

export function validateTrustedVideoUrl(rawUrl: string): ValidatedVideoResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Video URL is required.');
  }
  if (/<[^>]+>/.test(trimmed)) {
    throw new Error('Paste a direct video HTTPS URL rather than raw <iframe> HTML.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Please enter a valid HTTPS video URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Video URL must use secure HTTPS (https://).');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Video URL must not contain embedded credentials.');
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube & YouTube Shorts
  const youtubeHosts = [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'youtu.be',
    'youtube-nocookie.com',
    'www.youtube-nocookie.com'
  ];

  if (youtubeHosts.includes(host)) {
    let videoId = '';
    let isShorts = false;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.replace('/shorts/', '').split('/')[0] || '';
      isShorts = true;
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.replace('/embed/', '').split('/')[0] || '';
    } else if (parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.replace('/live/', '').split('/')[0] || '';
    } else if (parsed.searchParams.get('v')) {
      videoId = parsed.searchParams.get('v') || '';
    }

    if (!videoId || !/^[a-zA-Z0-9_-]{6,32}$/.test(videoId)) {
      throw new Error('Could not extract a valid YouTube video or Shorts ID.');
    }

    return {
      url: parsed.toString(),
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      provider: isShorts ? 'youtube_shorts' : 'youtube',
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    let vimeoId = '';
    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      vimeoId = parsed.pathname.replace('/video/', '').split('/')[0] || '';
    } else {
      vimeoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    }
    if (!/^\d{4,15}$/.test(vimeoId)) {
      throw new Error('Could not extract a valid Vimeo video ID.');
    }
    return {
      url: parsed.toString(),
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      provider: 'vimeo',
      thumbnailUrl: ''
    };
  }

  throw new Error(
    'Only trusted YouTube (including YouTube Shorts) and Vimeo HTTPS URLs are allowed.'
  );
}
