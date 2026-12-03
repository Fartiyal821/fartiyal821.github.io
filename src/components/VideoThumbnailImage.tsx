import { useEffect, useState } from 'react';
import { Video } from 'lucide-react';
import { getGoogleDriveThumbnailFallbackUrl } from '../lib/googleDrive';

interface VideoThumbnailImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  isPortrait?: boolean;
  onDimensions?: (width: number, height: number) => void;
}

export function VideoThumbnailImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle,
  isPortrait = false,
  onDimensions
}: VideoThumbnailImageProps) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  useEffect(() => {
    setStage(src.trim() ? 'primary' : 'failed');
  }, [src]);

  const fallbackSrc = getGoogleDriveThumbnailFallbackUrl(src);
  const currentSrc =
    stage === 'primary'
      ? src
      : stage === 'fallback' && fallbackSrc && fallbackSrc !== src
      ? fallbackSrc
      : '';

  if (stage === 'failed' || !currentSrc) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.18),transparent_60%),linear-gradient(135deg,#090F1C_0%,#111827_100%)] p-5 text-center">
        <Video className="h-8 w-8 text-[#06B6D4]" aria-hidden="true" />
        <p className="font-display text-xs font-medium text-[#D1D5DB] line-clamp-2 max-w-[240px]">
          {fallbackTitle || 'Video thumbnail unavailable'}
        </p>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      width={isPortrait ? 720 : 1280}
      height={isPortrait ? 1280 : 720}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          onDimensions?.(img.naturalWidth, img.naturalHeight);
        }
      }}
      onError={() => {
        if (stage === 'primary' && fallbackSrc && fallbackSrc !== src) {
          setStage('fallback');
        } else {
          setStage('failed');
        }
      }}
      className={className}
    />
  );
}
