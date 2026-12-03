import type { VideoAspectRatio, VideoFormat, VideoItem } from '../types';

export const VALID_VIDEO_ASPECT_RATIOS: readonly VideoAspectRatio[] = [
  '9:16',
  '4:5',
  '1:1',
  '4:3',
  '16:9',
  '21:9'
] as const;

export interface VideoDimensions {
  width: number;
  height: number;
}

export interface VideoEnvironmentConfig {
  aspectRatio: VideoAspectRatio;
  isVertical: boolean;
  isSquareOrClassic: boolean;
  isWidescreen: boolean;
  aspectClass: string;
  playerMaxWidthClass: string;
  frameRoundedClass: string;
  stageBackdropClass: string;
  stagePaddingClass: string;
  badgeText: string;
  ctaLabel: string;
}

export function isValidVideoAspectRatio(value: unknown): value is VideoAspectRatio {
  return (
    typeof value === 'string' &&
    (VALID_VIDEO_ASPECT_RATIOS as readonly string[]).includes(value)
  );
}

export function normalizeVideoFormat(raw?: unknown): VideoFormat {
  if (raw === 'short') return 'short';
  if (raw === 'standard') return 'standard';
  return 'auto';
}

export function normalizeVideoAspectRatio(raw?: unknown): VideoAspectRatio | undefined {
  return isValidVideoAspectRatio(raw) ? raw : undefined;
}

export function hasShortKeywords(title: string, description: string): boolean {
  return /(#(?:shorts?|reels?)\b|\b9\s*[:x]\s*16\b)/i.test(`${title} ${description}`);
}

export function classifyDimensionsToAspectRatio(
  width: number,
  height: number
): VideoAspectRatio {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '16:9';
  }
  const ratio = width / height;
  if (ratio <= 0.68) return '9:16';
  if (ratio <= 0.88) return '4:5';
  if (ratio <= 1.15) return '1:1';
  if (ratio <= 1.55) return '4:3';
  if (ratio <= 2.05) return '16:9';
  return '21:9';
}

export function predictVideoAspectRatio(
  video: Pick<VideoItem, 'format' | 'aspectRatio' | 'hasExplicitAspect' | 'title' | 'description'>,
  measured?: VideoDimensions | null
): VideoAspectRatio {
  if (video.format === 'short') {
    if (video.aspectRatio === '4:5') return '4:5';
    if (measured && measured.width > 0 && measured.height > 0) {
      const detected = classifyDimensionsToAspectRatio(measured.width, measured.height);
      if (detected === '9:16' || detected === '4:5') return detected;
    }
    return '9:16';
  }

  // If the admin explicitly locked a non-auto format with an explicit ratio, honor it
  if (video.format === 'standard' && video.hasExplicitAspect && video.aspectRatio) {
    return video.aspectRatio;
  }

  // Auto-predict from actual thumbnail dimensions when available
  if (measured && measured.width > 0 && measured.height > 0) {
    return classifyDimensionsToAspectRatio(measured.width, measured.height);
  }

  // Fall back to stored predicted aspectRatio, then text cues, then 16:9
  if (video.aspectRatio) return video.aspectRatio;
  if (hasShortKeywords(video.title, video.description)) return '9:16';
  return '16:9';
}

export function getVideoEnvironmentConfig(
  aspectRatio: VideoAspectRatio
): VideoEnvironmentConfig {
  switch (aspectRatio) {
    case '9:16':
      return {
        aspectRatio: '9:16',
        isVertical: true,
        isSquareOrClassic: false,
        isWidescreen: false,
        aspectClass: 'aspect-[9/16]',
        playerMaxWidthClass: 'max-w-[350px] sm:max-w-[375px]',
        frameRoundedClass: 'rounded-2xl',
        stageBackdropClass:
          'border-cyan-500/20 bg-[radial-gradient(circle_at_top,rgba(6,182,212,0.16),transparent_65%),#060B16]',
        stagePaddingClass: 'px-4 py-6 sm:py-8',
        badgeText: 'Short · 9:16',
        ctaLabel: 'Watch Short'
      };
    case '4:5':
      return {
        aspectRatio: '4:5',
        isVertical: true,
        isSquareOrClassic: false,
        isWidescreen: false,
        aspectClass: 'aspect-[4/5]',
        playerMaxWidthClass: 'max-w-[400px] sm:max-w-[430px]',
        frameRoundedClass: 'rounded-2xl',
        stageBackdropClass:
          'border-cyan-500/20 bg-[radial-gradient(circle_at_top,rgba(6,182,212,0.14),transparent_65%),#060B16]',
        stagePaddingClass: 'px-4 py-6 sm:py-8',
        badgeText: 'Vertical · 4:5',
        ctaLabel: 'Watch Reel'
      };
    case '1:1':
      return {
        aspectRatio: '1:1',
        isVertical: false,
        isSquareOrClassic: true,
        isWidescreen: false,
        aspectClass: 'aspect-square',
        playerMaxWidthClass: 'max-w-[540px]',
        frameRoundedClass: 'rounded-xl',
        stageBackdropClass:
          'border-indigo-500/20 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.14),transparent_70%),#070C18]',
        stagePaddingClass: 'px-4 py-6 sm:py-8',
        badgeText: 'Square · 1:1',
        ctaLabel: 'Watch Video'
      };
    case '4:3':
      return {
        aspectRatio: '4:3',
        isVertical: false,
        isSquareOrClassic: true,
        isWidescreen: false,
        aspectClass: 'aspect-[4/3]',
        playerMaxWidthClass: 'max-w-3xl',
        frameRoundedClass: 'rounded-xl',
        stageBackdropClass:
          'border-white/10 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.12),transparent_70%),#070C18]',
        stagePaddingClass: 'px-4 py-5 sm:py-7',
        badgeText: 'Classic · 4:3',
        ctaLabel: 'Watch Video'
      };
    case '21:9':
      return {
        aspectRatio: '21:9',
        isVertical: false,
        isSquareOrClassic: false,
        isWidescreen: true,
        aspectClass: 'aspect-[21/9]',
        playerMaxWidthClass: 'max-w-full',
        frameRoundedClass: 'rounded-xl',
        stageBackdropClass: 'border-white/10 bg-[#050912]',
        stagePaddingClass: 'p-2 sm:p-3',
        badgeText: 'Cinema · 21:9',
        ctaLabel: 'Watch Video'
      };
    case '16:9':
    default:
      return {
        aspectRatio: '16:9',
        isVertical: false,
        isSquareOrClassic: false,
        isWidescreen: true,
        aspectClass: 'aspect-video',
        playerMaxWidthClass: 'max-w-full',
        frameRoundedClass: 'rounded-xl',
        stageBackdropClass: 'border-white/10 bg-[#050912]',
        stagePaddingClass: 'p-0',
        badgeText: 'Widescreen · 16:9',
        ctaLabel: 'Watch Video'
      };
  }
}
