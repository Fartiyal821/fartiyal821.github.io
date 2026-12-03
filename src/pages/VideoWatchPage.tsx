import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ExternalLink, Loader2, Video } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { formatShortDate } from '../components/PdfNoteCard';
import { SeoHead } from '../components/SeoHead';
import { VideoCard } from '../components/VideoCard';
import { getGoogleDriveVideoViewUrl, validateGoogleDriveVideoLink } from '../lib/googleDrive';
import { subscribePublishedVideoById, subscribePublishedVideos } from '../services/repository';
import { SITE_ORIGIN, toCanonicalSiteUrl, type VideoItem } from '../types';

export function VideoWatchPage() {
  const { id } = useParams<{ id: string }>();
  const [video, setVideo] = useState<VideoItem | null>(null);
  const [otherVideos, setOtherVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [iframeLoading, setIframeLoading] = useState(true);
  const [iframeError, setIframeError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setIframeLoading(true);
    setIframeError(false);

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
        setOtherVideos(items.filter((v) => v.id !== id).slice(0, 3));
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

  // Clear loading overlay after reasonable timeout even if third-party Drive frame delays onLoad
  useEffect(() => {
    if (!iframeLoading) return;
    const timer = window.setTimeout(() => {
      setIframeLoading(false);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [iframeLoading, id]);

  const validatedDrive = useMemo(() => {
    if (!video?.videoUrl) return null;
    const res = validateGoogleDriveVideoLink(video.videoUrl);
    return res.ok ? res : null;
  }, [video?.videoUrl]);

  const driveViewUrl = video?.videoUrl ? getGoogleDriveVideoViewUrl(video.videoUrl) : null;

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
            embedUrl: validatedDrive?.embedUrl || video.videoUrl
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

      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-12 space-y-8">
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

        {/* Video Player Container */}
        <section aria-label="Video player" className="space-y-4">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#090F1C] shadow-2xl">
            {validatedDrive && !iframeError ? (
              <>
                {iframeLoading && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#090F1C]/90 text-xs text-[#9CA3AF]">
                    <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
                    <span>Loading Google Drive video player...</span>
                  </div>
                )}
                <iframe
                  src={validatedDrive.embedUrl}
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
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertTriangle className="h-9 w-9 text-amber-400" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-[#F9FAFB]">
                  Video playback unavailable inline
                </h2>
                <p className="max-w-md text-sm text-[#9CA3AF]">
                  This Google Drive video could not be embedded inline, possibly due to browser
                  blocking or Google Drive sharing permissions.
                </p>
                {driveViewUrl && (
                  <a
                    href={driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                  >
                    <span>Open Video in Google Drive</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Drive Playback Fallback Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#111827] px-4 py-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#9CA3AF]">
            <span>
              If Google Drive shows an access message or does not start playing, ensure third-party
              cookies/frames are enabled or open the video directly in Drive.
            </span>
            {driveViewUrl && (
              <a
                href={driveViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#06B6D4] hover:text-cyan-300 whitespace-nowrap shrink-0"
              >
                <span>Open in Google Drive</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>

        {/* Title & Description */}
        <article className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF] tabular-nums">
            <span className="font-medium text-[#06B6D4]">Short Study Video</span>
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {otherVideos.map((item) => (
                <VideoCard key={item.id} video={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
