import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { formatShortDate } from './PdfNoteCard';
import { VideoThumbnailImage } from './VideoThumbnailImage';
import type { VideoItem } from '../types';

export function VideoCard({ video }: { video: VideoItem }) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#111827] transition-colors duration-150 hover:border-indigo-500/40">
      <Link
        to={`/videos/${video.id}`}
        aria-label={`Watch ${video.title}`}
        className="relative block aspect-video w-full overflow-hidden border-b border-white/[0.06] bg-[#090F1C] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6366F1]"
      >
        <VideoThumbnailImage
          src={video.thumbnailUrl}
          alt={video.title}
          fallbackTitle={video.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-90 transition-opacity group-hover:bg-black/35 group-hover:opacity-100"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#030712]/85 text-white shadow-lg transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#6366F1]">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div className="space-y-2">
          <h3 className="font-display text-lg font-bold leading-snug text-[#F9FAFB] line-clamp-2 group-hover:text-indigo-300 transition-colors">
            <Link to={`/videos/${video.id}`}>{video.title}</Link>
          </h3>

          <p className="text-sm leading-relaxed text-[#9CA3AF] line-clamp-3 break-words">
            {video.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs text-[#9CA3AF] tabular-nums">
          <span>{formatShortDate(video.createdAt)}</span>
          <Link
            to={`/videos/${video.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Watch Video</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
