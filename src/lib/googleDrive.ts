import { resolvePublicAssetUrl, type VideoAspectRatio, type VideoFormat } from '../types';
import { normalizeVideoAspectRatio, normalizeVideoFormat } from './videoAspect';

export interface ParsedGoogleDriveFile {
  fileId: string;
  previewUrl: string;
  downloadUrl: string;
  imageUrl: string;
}

export type GoogleDriveValidationResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{10,120}$/;

function extractCandidateUrl(rawInput: string): string {
  const input = rawInput.trim();
  if (!input) return '';
  const iframeSrcMatch = input.match(/src\s*=\s*["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    return iframeSrcMatch[1].trim();
  }
  return input;
}

function inspectGoogleDriveUrl(
  rawInput: string
): { ok: true; fileId: string } | { ok: false; error: string } {
  const candidateUrl = extractCandidateUrl(rawInput);
  if (!candidateUrl) {
    return { ok: false, error: 'Please paste a Google Drive link.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return {
      ok: false,
      error: 'Please enter a valid URL starting with https://drive.google.com/...'
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only HTTPS Google Drive links are allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return {
      ok: false,
      error: 'Please paste a valid Google Drive link (drive.google.com).'
    };
  }

  if (/\/folders\//i.test(parsed.pathname)) {
    return {
      ok: false,
      error: 'Google Drive folder links cannot be embedded. Share an individual file link instead.'
    };
  }

  // Pattern 1: /file/d/<ID>/...
  const filePathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch && DRIVE_ID_REGEX.test(filePathMatch[1])) {
    return { ok: true, fileId: filePathMatch[1] };
  }

  // Pattern 2: /document/d/<ID>/... or /presentation/d/<ID>/...
  const docsPathMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (docsPathMatch && DRIVE_ID_REGEX.test(docsPathMatch[1])) {
    return { ok: true, fileId: docsPathMatch[1] };
  }

  // Pattern 3: ?id=<ID> (open?id=... or uc?id=... or thumbnail?id=...)
  const queryId = parsed.searchParams.get('id');
  if (queryId && DRIVE_ID_REGEX.test(queryId)) {
    return { ok: true, fileId: queryId };
  }

  return {
    ok: false,
    error:
      'Could not detect a valid Google Drive file ID. Expected a link like https://drive.google.com/file/d/FILE_ID/view'
  };
}

export function extractGoogleDriveFileId(rawInput: string): string | null {
  const result = inspectGoogleDriveUrl(rawInput);
  return result.ok ? result.fileId : null;
}

export function parseGoogleDriveInput(rawInput: string): ParsedGoogleDriveFile | null {
  const fileId = extractGoogleDriveFileId(rawInput);
  if (!fileId) return null;
  return {
    fileId,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    imageUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`
  };
}

export function validateGoogleDriveVideoLink(rawInput: string): GoogleDriveValidationResult<{
  fileId: string;
  embedUrl: string;
  viewUrl: string;
}> {
  const inspected = inspectGoogleDriveUrl(rawInput);
  if (!inspected.ok) return inspected;
  return {
    ok: true,
    fileId: inspected.fileId,
    embedUrl: `https://drive.google.com/file/d/${inspected.fileId}/preview`,
    viewUrl: `https://drive.google.com/file/d/${inspected.fileId}/view?usp=sharing`
  };
}

export function validateGoogleDriveThumbnailLink(rawInput: string): GoogleDriveValidationResult<{
  fileId: string;
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
  viewUrl: string;
}> {
  const inspected = inspectGoogleDriveUrl(rawInput);
  if (!inspected.ok) return inspected;
  return {
    ok: true,
    fileId: inspected.fileId,
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${inspected.fileId}&sz=w1200`,
    fallbackThumbnailUrl: `https://drive.google.com/uc?export=view&id=${inspected.fileId}`,
    viewUrl: `https://drive.google.com/file/d/${inspected.fileId}/view?usp=sharing`
  };
}

export function getGoogleDriveThumbnailFallbackUrl(thumbnailUrl: string): string | null {
  const fileId = extractGoogleDriveFileId(thumbnailUrl);
  if (!fileId) return null;
  return `https://drive.google.com/uc?export=view&id=${fileId}`;
}

export function getGoogleDriveVideoViewUrl(videoUrl: string): string | null {
  const fileId = extractGoogleDriveFileId(videoUrl);
  if (!fileId) return null;
  return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
}

export interface VideoInput {
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  description: string;
  format?: VideoFormat;
  aspectRatio?: VideoAspectRatio;
  published: boolean;
}

export function buildValidatedVideoPayload(input: VideoInput): {
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  description: string;
  format: VideoFormat;
  aspectRatio?: VideoAspectRatio;
  published: boolean;
} {
  const videoCheck = validateGoogleDriveVideoLink(input.videoUrl);
  if (!videoCheck.ok) {
    throw new Error(`Video Link: ${videoCheck.error}`);
  }

  const thumbCheck = validateGoogleDriveThumbnailLink(input.thumbnailUrl);
  if (!thumbCheck.ok) {
    throw new Error(`Thumbnail Link: ${thumbCheck.error}`);
  }

  const title = input.title.trim().slice(0, 160);
  if (title.length < 2) {
    throw new Error('Video Title must be at least 2 characters.');
  }

  const description = input.description.trim().slice(0, 2000);
  if (description.length < 10) {
    throw new Error('Video Description must be at least 10 characters.');
  }

  const format = normalizeVideoFormat(input.format);
  const normalizedAspect = normalizeVideoAspectRatio(input.aspectRatio);
  const resolvedAspect =
    format === 'short' ? (normalizedAspect === '4:5' ? '4:5' : '9:16') : normalizedAspect;

  const payload: {
    videoUrl: string;
    thumbnailUrl: string;
    title: string;
    description: string;
    format: VideoFormat;
    aspectRatio?: VideoAspectRatio;
    published: boolean;
  } = {
    videoUrl: videoCheck.embedUrl,
    thumbnailUrl: thumbCheck.thumbnailUrl,
    title,
    description,
    format,
    published: Boolean(input.published)
  };

  if (resolvedAspect) {
    payload.aspectRatio = resolvedAspect;
  }

  return payload;
}

export function normalizeImageInputUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  const drive = parseGoogleDriveInput(trimmed);
  if (drive) return drive.imageUrl;
  return trimmed;
}

export function getPdfDisplayUrls(
  fileUrl: string,
  _downloadName: string
): {
  isDrive: boolean;
  previewUrl: string;
  openUrl: string;
  downloadUrl: string;
} {
  const drive = parseGoogleDriveInput(fileUrl);
  if (drive) {
    return {
      isDrive: true,
      previewUrl: drive.previewUrl,
      openUrl: drive.previewUrl,
      downloadUrl: drive.downloadUrl
    };
  }

  const resolvedUrl = resolvePublicAssetUrl(fileUrl);
  return {
    isDrive: false,
    previewUrl: resolvedUrl,
    openUrl: resolvedUrl,
    downloadUrl: resolvedUrl
  };
}
