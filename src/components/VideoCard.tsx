import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Smartphone } from 'lucide-react';
import { formatShortDate } from './PdfNoteCard';
import { VideoThumbnailImage } from './VideoThumbnailImage';
import { getVideoEnvironmentConfig, predictVideoAspectRatio } from '../lib/videoAspect';
import type { VideoAspectRatio, VideoItem } from '../types';

interface VideoCardProps {
  video: VideoItem;
  aspectRatio?: VideoAspectRatio;
  onDimensions?: (videoId: string, width: number, height: number) => void;
}

export function VideoCard({ video, aspectRatio, onDimensions }: VideoCardProps) {
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);

  const resolvedRatio = aspectRatio ?? predictVideoAspectRatio(video, measured);
  const env = getVideoEnvironmentConfig(resolvedRatio);

  const handleThumbDimensions = (width: number, height: number) => {
    setMeasured((prev) =>
      prev && prev.width === width && prev.height === height ? prev : { width, height }
    );
    onDimensions?.(video.id, width, height);
  };

  return (
    <article
      className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-[#111827] transition-colors duration-150 ${
        env.isVertical
          ? 'border-cyan-500/20 hover:border-[#06B6D4]/50'
          : env.isSquareOrClassic
          ? 'border-indigo-500/20 hover:border-indigo-400/50'
          : 'border-white/[0.08] hover:border-indigo-500/40'
      }`}
    >
      <Link
        to={`/videos/${video.id}`}
        aria-label={`Watch ${video.title}`}
        className={`relative block w-full overflow-hidden border-b border-white/[0.06] bg-[#090F1C] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6366F1] ${env.aspectClass}`}
      >
        <VideoThumbnailImage
          src={video.thumbnailUrl}
          alt={video.title}
          fallbackTitle={video.title}
          isPortrait={env.isVertical}
          onDimensions={handleThumbDimensions}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {(env.isVertical || resolvedRatio !== '16:9') && (
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#030712]/80 px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
              env.isVertical ? 'text-[#06B6D4]' : 'text-indigo-200'
            }`}
          >
            {env.isVertical && <Smartphone className="h-3 w-3" aria-hidden="true" />}
            <span>{env.badgeText}</span>
          </span>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-90 transition-opacity group-hover:bg-black/35 group-hover:opacity-100"
        >
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#030712]/85 text-white shadow-lg transition-transform duration-150 group-hover:scale-105 ${
              env.isVertical
                ? 'group-hover:bg-[#06B6D4] group-hover:text-[#030712]'
                : 'group-hover:bg-[#6366F1]'
            }`}
          >
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </span>
        </span>
      </Link>

      <div
        className={`flex flex-1 flex-col justify-between ${
          env.isVertical ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
        }`}
      >
        <div className="space-y-1.5">
          <h3
            className={`font-display font-bold leading-snug text-[#F9FAFB] line-clamp-2 transition-colors ${
              env.isVertical
                ? 'text-base group-hover:text-[#06B6D4]'
                : 'text-lg group-hover:text-indigo-300'
            }`}
          >
            <Link to={`/videos/${video.id}`}>{video.title}</Link>
          </h3>

          <p
            className={`text-sm leading-relaxed text-[#9CA3AF] break-words ${
              env.isVertical ? 'line-clamp-2' : 'line-clamp-3'
            }`}
          >
            {video.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-xs text-[#9CA3AF] tabular-nums">
          <span>{formatShortDate(video.createdAt)}</span>
          <Link
            to={`/videos/${video.id}`}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              env.isVertical
                ? 'bg-[#06B6D4] text-[#030712] hover:bg-cyan-300'
                : 'bg-[#6366F1] text-white hover:bg-indigo-500'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{env.ctaLabel}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
