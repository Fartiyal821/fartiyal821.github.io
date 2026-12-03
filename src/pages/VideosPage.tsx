import { useEffect, useMemo, useState } from 'react';
import { MonitorPlay, Search, Smartphone, Video } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { VideoCard } from '../components/VideoCard';
import { useDetectedVideoDimensionsMap } from '../hooks/useVideoAspectRatio';
import { getVideoEnvironmentConfig } from '../lib/videoAspect';
import { subscribePublishedVideos } from '../services/repository';
import { SITE_ORIGIN, toCanonicalSiteUrl, type VideoItem } from '../types';

type FormatFilter = 'all' | 'short' | 'standard';

export function VideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');

  const { recordDimensions, getAspectRatio } = useDetectedVideoDimensionsMap(videos);

  useEffect(() => {
    const unsub = subscribePublishedVideos(
      (items) => {
        setVideos(items);
        setError('');
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Unable to load videos right now.');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      const ratio = getAspectRatio(v);
      const isVertical = getVideoEnvironmentConfig(ratio).isVertical;
      if (formatFilter === 'short' && !isVertical) return false;
      if (formatFilter === 'standard' && isVertical) return false;
      if (!q) return true;
      return v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q);
    });
  }, [videos, searchQuery, formatFilter, getAspectRatio]);

  const verticalVideos = useMemo(
    () => filteredVideos.filter((v) => getVideoEnvironmentConfig(getAspectRatio(v)).isVertical),
    [filteredVideos, getAspectRatio]
  );
  const standardVideos = useMemo(
    () => filteredVideos.filter((v) => !getVideoEnvironmentConfig(getAspectRatio(v)).isVertical),
    [filteredVideos, getAspectRatio]
  );

  const hasBothFormats = useMemo(() => {
    let seenVertical = false;
    let seenNonVertical = false;
    for (const v of videos) {
      if (getVideoEnvironmentConfig(getAspectRatio(v)).isVertical) {
        seenVertical = true;
      } else {
        seenNonVertical = true;
      }
      if (seenVertical && seenNonVertical) return true;
    }
    return false;
  }, [videos, getAspectRatio]);

  return (
    <>
      <SeoHead
        title="Study Videos – Programming Tutorials & Walkthroughs – Short Study"
        description="Watch educational programming videos, step-by-step coding walkthroughs, and short study reels on Short Study."
        canonicalUrl={toCanonicalSiteUrl('/videos')}
        structuredData={[
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Study Videos',
            description:
              'Watch educational programming videos, step-by-step coding walkthroughs, and short study reels on Short Study.',
            url: toCanonicalSiteUrl('/videos')
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Videos',
                item: toCanonicalSiteUrl('/videos')
              }
            ]
          }
        ]}
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Videos' }]} />

        <div className="flex flex-col gap-3 sm:gap-4 border-b border-white/[0.08] pb-6 sm:pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F9FAFB] sm:text-4xl">
              Study Videos
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
              Watch concise programming walkthroughs, computer science visual explanations, and
              quick coding Shorts directly on Short Study.
            </p>
          </div>
          <div className="text-sm text-[#9CA3AF] tabular-nums shrink-0">
            <span className="font-mono font-semibold text-[#F9FAFB]">{filteredVideos.length}</span>{' '}
            {filteredVideos.length === 1 ? 'video' : 'videos'} available
          </div>
        </div>

        {videos.length > 0 && (
          <div className="mt-6 sm:mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos by title or topic..."
                aria-label="Search study videos"
                className="w-full rounded-lg border border-white/10 bg-[#090F1C] py-2.5 pl-10 pr-4 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            {hasBothFormats && (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by video format"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'short', label: 'Shorts & Reels' },
                    { id: 'standard', label: 'Full Videos' }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFormatFilter(tab.id)}
                    aria-pressed={formatFilter === tab.id}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      formatFilter === tab.id
                        ? 'border-[#06B6D4] bg-cyan-500/15 text-[#F9FAFB]'
                        : 'border-white/10 bg-[#090F1C] text-[#9CA3AF] hover:border-white/25 hover:text-[#F9FAFB]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-8 space-y-12">
          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 text-sm text-rose-200">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#111827] animate-pulse"
                >
                  <div className="aspect-video w-full bg-[#090F1C]" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 w-3/4 rounded bg-white/10" />
                    <div className="h-4 w-full rounded bg-white/5" />
                    <div className="h-4 w-2/3 rounded bg-white/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredVideos.length > 0 ? (
            <>
              {verticalVideos.length > 0 && (
                <section aria-label="Shorts and Reels" className="space-y-5">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
                    <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
                      Shorts &amp; Reels
                    </h2>
                    <span className="text-xs text-[#9CA3AF] tabular-nums">
                      ({verticalVideos.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                    {verticalVideos.map((video) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        aspectRatio={getAspectRatio(video)}
                        onDimensions={recordDimensions}
                      />
                    ))}
                  </div>
                </section>
              )}

              {standardVideos.length > 0 && (
                <section aria-label="Full Study Videos" className="space-y-5">
                  {verticalVideos.length > 0 && (
                    <div className="flex items-center gap-2.5">
                      <MonitorPlay className="h-5 w-5 text-[#6366F1]" aria-hidden="true" />
                      <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
                        Full Study Videos
                      </h2>
                      <span className="text-xs text-[#9CA3AF] tabular-nums">
                        ({standardVideos.length})
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {standardVideos.map((video) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        aspectRatio={getAspectRatio(video)}
                        onDimensions={recordDimensions}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-10 text-center">
              <Video className="mx-auto h-9 w-9 text-[#06B6D4]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#F9FAFB]">
                {videos.length === 0
                  ? 'No videos available yet. New videos will be added soon.'
                  : 'No videos match your search'}
              </h2>
              {videos.length > 0 && (searchQuery || formatFilter !== 'all') ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFormatFilter('all');
                  }}
                  className="mt-5 rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-sm font-medium text-[#F9FAFB] hover:bg-white/5"
                >
                  Reset Filters
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
