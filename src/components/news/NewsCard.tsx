import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper } from 'lucide-react';
import { formatKolkataDate, formatKolkataTime } from '../../lib/newsFormat';
import { resolvePublicAssetUrl, type NewsArticle } from '../../types';

interface NewsCardProps {
  article: NewsArticle;
  featuredVariant?: boolean;
}

export function NewsCard({ article, featuredVariant = false }: NewsCardProps) {
  const [imgError, setImgError] = useState(false);
  const displayDate = article.publishedAt || article.updatedAt || article.createdAt;
  const dateLabel = formatKolkataDate(displayDate);
  const timeLabel = formatKolkataTime(displayDate);
  const imageSrc = article.featuredImage.url
    ? resolvePublicAssetUrl(article.featuredImage.url)
    : '';
  const hasImage = Boolean(imageSrc) && !imgError;

  return (
    <article
      className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-[#111827] transition-colors ${
        featuredVariant
          ? 'border-indigo-500/30 hover:border-indigo-400/50'
          : 'border-white/[0.08] hover:border-white/25'
      }`}
    >
      <Link
        to={`/news/${article.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6366F1]"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.06] bg-[#090F1C]">
          {hasImage ? (
            <img
              src={imageSrc}
              alt={article.featuredImage.alt || article.title}
              width={800}
              height={500}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.18),transparent_60%),linear-gradient(135deg,#090F1C_0%,#111827_100%)] p-5">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#06B6D4]">
                <span>{article.category}</span>
                <Newspaper className="h-4 w-4 text-[#6B7280]" />
              </div>
              <p className="font-display text-sm font-semibold text-[#D1D5DB] line-clamp-2">
                {article.title}
              </p>
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div className="space-y-2.5">
          {/* Unboxed editorial metadata line (zero pill badges) */}
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-[#9CA3AF] tabular-nums">
            <span className="text-[#06B6D4]">{article.category}</span>
            {article.isFeatured && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="text-indigo-300">Featured</span>
              </>
            )}
            {dateLabel && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span>{dateLabel}</span>
              </>
            )}
            {timeLabel && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span>{timeLabel}</span>
              </>
            )}
          </p>

          <h3 className="font-display text-lg font-bold leading-snug text-[#F9FAFB] line-clamp-2 group-hover:text-indigo-300 transition-colors">
            <Link to={`/news/${article.slug}`}>{article.title}</Link>
          </h3>

          <p className="text-sm leading-relaxed text-[#9CA3AF] line-clamp-3">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-[#9CA3AF] tabular-nums">
          <span className="truncate">
            By <span className="text-[#D1D5DB]">{article.author}</span> &middot;{' '}
            {article.readingTimeMinutes} min read
          </span>
          <Link
            to={`/news/${article.slug}`}
            className="inline-flex items-center gap-1 font-medium text-indigo-300 hover:text-white shrink-0 ml-3"
          >
            <span>Read</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
