import type { NewsArticle } from '../types';

export const PCLOUD_ARTICLE_ID: string;
export const PCLOUD_ARTICLE_SLUG: string;
export const PCLOUD_OWNED_IMAGE_PATH: string;

export function applyNewsEditorialCorrections<T extends NewsArticle>(
  article: T,
  options?: { toAbsoluteUrl?: (url: string) => string; isStaticBuild?: boolean }
): T;
