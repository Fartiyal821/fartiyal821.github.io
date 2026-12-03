import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  RotateCcw,
  Smartphone,
  Sparkles,
  Video
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { formatShortDate } from '../components/PdfNoteCard';
import { SeoHead } from '../components/SeoHead';
import { VideoCard } from '../components/VideoCard';
import {
  useAutoPredictedVideoEnvironment,
  useDetectedVideoDimensionsMap
} from '../hooks/useVideoAspectRatio';
import { validateGoogleDriveVideoLink } from '../lib/googleDrive';
import { getVideoEnvironmentConfig } from '../lib/videoAspect';
import { subscribePublishedVideoById, subscribePublishedVideos } from '../services/repository';
import { SITE_ORIGIN, toCanonicalSiteUrl, type VideoAspectRatio, type VideoItem } from '../types';

const PLAYER_RATIO_PRESETS: readonly VideoAspectRatio[] = ['9:16', '4:5', '1:1', '4:3', '16:9'];

export function VideoWatchPage() {
  const { id } = useParams<{ id: string }>();
  const [video, setVideo] = useState<VideoItem | null>(null);
  const [otherVideos, setOtherVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [iframeLoading, setIframeLoading] = useState(true);
  const [iframeError, setIframeError] = useState(false);
  const [playerNonce, setPlayerNonce] = useState(0);
  const [frameModeOverride, setFrameModeOverride] = useState<VideoAspectRatio | null>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    setIframeLoading(true);
    setIframeError(false);
    setPlayerNonce(0);
    setFrameModeOverride(null);

    if (!id) {
      setVideo(null);
      setLoading(false);
      return;
    }

    const unsubVideo = subscribePublishedVideoById(
      id,
      (item) => {
        setVideo(item);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Unable to load this video right now.');
        setLoading(false);
      }
    );

    const unsubList = subscribePublishedVideos(
      (items) => {
        setOtherVideos(items.filter((v) => v.id !== id).slice(0, 4));
      },
      () => {
        // Non-blocking related videos fallback
      }
    );

    return () => {
      unsubVideo();
      unsubList();
    };
  }, [id]);

  // Clear loading overlay after reasonable timeout even if embed frame delays onLoad
  useEffect(() => {
    if (!iframeLoading) return;
    const timer = window.setTimeout(() => {
      setIframeLoading(false);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [iframeLoading, id, playerNonce]);

  const validatedEmbed = useMemo(() => {
    if (!video?.videoUrl) return null;
    const res = validateGoogleDriveVideoLink(video.videoUrl);
    return res.ok ? res : null;
  }, [video?.videoUrl]);

  const { predictedAspectRatio, activeAspectRatio, env } = useAutoPredictedVideoEnvironment(
    video,
    frameModeOverride
  );

  const { recordDimensions: recordRelatedDimensions, getAspectRatio: getRelatedAspectRatio } =
    useDetectedVideoDimensionsMap(otherVideos);

  const relatedShorts = useMemo(
    () =>
      otherVideos.filter(
        (item) => getVideoEnvironmentConfig(getRelatedAspectRatio(item)).isVertical
      ),
    [otherVideos, getRelatedAspectRatio]
  );
  const relatedStandard = useMemo(
    () =>
      otherVideos.filter(
        (item) => !getVideoEnvironmentConfig(getRelatedAspectRatio(item)).isVertical
      ),
    [otherVideos, getRelatedAspectRatio]
  );

  const handleReloadPlayer = () => {
    setIframeError(false);
    setIframeLoading(true);
    setPlayerNonce((n) => n + 1);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-12 space-y-6">
        <div className="h-5 w-48 rounded bg-[#111827] animate-pulse" />
        <div className="aspect-video w-full rounded-xl bg-[#111827] animate-pulse" />
        <div className="h-8 w-2/3 rounded bg-[#111827] animate-pulse" />
        <div className="h-4 w-full rounded bg-[#111827] animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <SeoHead
          title="Unable to Load Video – Short Study"
          description="Temporary error loading the requested study video."
          noIndex
        />
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-rose-300">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h1 className="font-display text-lg font-semibold">Unable to Load Video</h1>
          </div>
          <p className="text-sm text-rose-200">{error}</p>
          <Link
            to="/videos"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Videos</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 text-center space-y-4">
        <SeoHead
          title="Video Unavailable – Short Study"
          description="The requested video is unavailable or not yet published."
          noIndex
        />
        <Video className="mx-auto h-10 w-10 text-[#06B6D4]" aria-hidden="true" />
        <h1 className="font-display text-3xl font-bold text-[#F9FAFB]">Video Unavailable</h1>
        <p className="text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
          This video may have been removed or unpublished. Explore our other available study videos.
        </p>
        <div className="pt-2">
          <Link
            to="/videos"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Videos</span>
          </Link>
        </div>
      </div>
    );
  }

  const canonicalUrl = toCanonicalSiteUrl(`/videos/${video.id}`);

  const playerStage = (
    <section aria-label="Video player" className="space-y-3.5">
      <div
        className={`relative overflow-hidden rounded-2xl border ${env.stageBackdropClass} ${env.stagePaddingClass}`}
      >
        {video.thumbnailUrl && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={video.thumbnailUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full scale-110 object-cover opacity-20 blur-3xl saturate-150"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#030712]/55 via-[#030712]/70 to-[#030712]/90" />
          </div>
        )}

        <div
          className={`relative z-10 mx-auto w-full overflow-hidden border bg-[#030712] shadow-2xl ${
            env.aspectClass
          } ${env.playerMaxWidthClass} ${env.frameRoundedClass} ${
            env.isVertical
              ? 'border-cyan-500/35'
              : env.isSquareOrClassic
              ? 'border-indigo-500/30'
              : 'border-white/15'
          }`}
        >
          {/* Short Study top player cap masking upstream iframe bar */}
          <div className="pointer-events-auto absolute inset-x-0 top-0 z-20 flex h-12 sm:h-14 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#050A15] px-3.5 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  env.isVertical ? 'bg-[#06B6D4]' : 'bg-[#6366F1]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate font-display text-xs sm:text-sm font-semibold text-[#F9FAFB]">
                {video.title}
              </span>
            </div>
            <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#D1D5DB]">
              {env.badgeText}
            </span>
          </div>

          {validatedEmbed && !iframeError ? (
            <>
              {iframeLoading && (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#090F1C]/95 text-xs text-[#9CA3AF]">
                  <Loader2
                    className={`h-6 w-6 animate-spin ${
                      env.isVertical ? 'text-[#06B6D4]' : 'text-[#6366F1]'
                    }`}
                  />
                  <span>{env.isVertical ? 'Loading Reel...' : 'Loading Video...'}</span>
                </div>
              )}
              <iframe
                key={`${validatedEmbed.embedUrl}-${playerNonce}`}
                src={validatedEmbed.embedUrl}
                title={video.title}
                className="h-full w-full border-0"
                allow="autoplay; fullscreen"
                allowFullScreen
                onLoad={() => setIframeLoading(false)}
                onError={() => {
                  setIframeLoading(false);
                  setIframeError(true);
                }}
              />
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 pt-16 text-center">
              <AlertTriangle className="h-9 w-9 text-amber-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#F9FAFB]">
                Video playback unavailable
              </h2>
              <p className="max-w-xs text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                This video could not be loaded right now. Check your connection or reload the
                player.
              </p>
              <button
                type="button"
                onClick={handleReloadPlayer}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                  env.isVertical
                    ? 'bg-[#06B6D4] text-[#030712] hover:bg-cyan-300'
                    : 'bg-[#6366F1] text-white hover:bg-indigo-500'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reload Player</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Adaptive Frame Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#111827] px-4 py-3 sm:flex-row sm:items-center sm:justify-between text-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#10B981]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {frameModeOverride === null
                ? `Auto-Detected (${predictedAspectRatio})`
                : `Custom Frame (${activeAspectRatio})`}
            </span>
          </span>
          <span aria-hidden="true">&middot;</span>
          <button
            type="button"
            onClick={handleReloadPlayer}
            className="inline-flex items-center gap-1 text-[#D1D5DB] hover:text-white transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reload</span>
          </button>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Adjust video frame aspect ratio"
        >
          <button
            type="button"
            onClick={() => setFrameModeOverride(null)}
            aria-pressed={frameModeOverride === null}
            className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
              frameModeOverride === null
                ? 'border-emerald-500/50 bg-emerald-500/15 text-[#F9FAFB]'
                : 'border-white/10 bg-[#090F1C] text-[#9CA3AF] hover:text-[#F9FAFB]'
            }`}
          >
            Auto ({predictedAspectRatio})
          </button>
          {PLAYER_RATIO_PRESETS.map((ratio) => (
            <button
              key={ratio}
              type="button"
              onClick={() => setFrameModeOverride(ratio)}
              aria-pressed={frameModeOverride === ratio}
              className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                frameModeOverride === ratio
                  ? 'border-[#06B6D4] bg-cyan-500/15 text-[#F9FAFB]'
                  : 'border-white/10 bg-[#090F1C] text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>
    </section>
  );

  const detailsCard = (
    <article
      className={`rounded-xl border bg-[#111827] p-6 sm:p-8 space-y-4 ${
        env.isVertical ? 'border-cyan-500/20' : 'border-white/[0.08]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF] tabular-nums">
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            env.isVertical ? 'text-[#06B6D4]' : 'text-indigo-300'
          }`}
        >
          {env.isVertical && <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>Short Study &middot; {env.badgeText}</span>
        </span>
        <span aria-hidden="true">&middot;</span>
        <span>Added {formatShortDate(video.createdAt)}</span>
      </div>

      <h1 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl leading-tight">
        {video.title}
      </h1>

      <p className="text-sm sm:text-base leading-relaxed text-[#D1D5DB] whitespace-pre-line">
        {video.description}
      </p>
    </article>
  );

  return (
    <>
      <SeoHead
        title={`${video.title} – Short Study Videos`}
        description={video.description.slice(0, 160)}
        ogImage={video.thumbnailUrl}
        canonicalUrl={canonicalUrl}
        structuredData={[
          {
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: video.title,
            description: video.description,
            thumbnailUrl: [video.thumbnailUrl],
            uploadDate: video.createdAt.toISOString(),
            url: canonicalUrl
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
              },
              { '@type': 'ListItem', position: 3, name: video.title, item: canonicalUrl }
            ]
          }
        ]}
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12 space-y-8">
        <div>
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Videos', to: '/videos' },
              { label: video.title }
            ]}
          />

          <Link
            to="/videos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#06B6D4] hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Videos</span>
          </Link>
        </div>

        {/* Adaptive Watch Environment: 2-Column Shorts/Reels Studio vs Centered/Widescreen Cinema */}
        {env.isVertical ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6 xl:col-span-5 min-w-0">{playerStage}</div>
            <div className="lg:col-span-6 xl:col-span-7 min-w-0 space-y-6">{detailsCard}</div>
          </div>
        ) : (
          <div className="mx-auto max-w-5xl space-y-8">
            {playerStage}
            {detailsCard}
          </div>
        )}

        {/* More Videos */}
        {otherVideos.length > 0 && (
          <section className="border-t border-white/[0.08] pt-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-[#F9FAFB]">More Study Videos</h2>
              <Link
                to="/videos"
                className="text-sm font-medium text-[#06B6D4] hover:text-cyan-300"
              >
                View All Videos
              </Link>
            </div>
            {relatedShorts.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {relatedShorts.map((item) => (
                  <VideoCard
                    key={item.id}
                    video={item}
                    aspectRatio={getRelatedAspectRatio(item)}
                    onDimensions={recordRelatedDimensions}
                  />
                ))}
              </div>
            )}
            {relatedStandard.length > 0 && (
              <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-3">
                {relatedStandard.map((item) => (
                  <VideoCard
                    key={item.id}
                    video={item}
                    aspectRatio={getRelatedAspectRatio(item)}
                    onDimensions={recordRelatedDimensions}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
