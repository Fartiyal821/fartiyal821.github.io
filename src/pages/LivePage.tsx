import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Radio,
  Tv,
  Users,
  Video
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import {
  incrementStreamView,
  MAX_LIVE_STREAM_DURATION_SECONDS,
  subscribePublicLiveStreams
} from '../services/repository';
import { resolvePublicAssetUrl, type LiveStream } from '../types';

function isStreamExpired(stream: LiveStream, nowMs: number): boolean {
  if (stream.status !== 'live' || !stream.startedAt) return false;
  const elapsedSec = Math.floor((nowMs - stream.startedAt.getTime()) / 1000);
  return elapsedSec >= MAX_LIVE_STREAM_DURATION_SECONDS;
}

function getSafePlayerUrl(embedUrl: string): string {
  try {
    const parsed = new URL(embedUrl);
    parsed.searchParams.delete('autoplay');
    return parsed.toString();
  } catch {
    return embedUrl;
  }
}

export function LivePage() {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const unsub = subscribePublicLiveStreams(
      (items) => {
        setStreams(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Unable to load live streams.');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const rawLiveStream = streams.find((s) => s.status === 'live');
  const expiredLiveStream =
    rawLiveStream && isStreamExpired(rawLiveStream, nowMs) ? rawLiveStream : undefined;
  const activeStream =
    rawLiveStream && !isStreamExpired(rawLiveStream, nowMs) ? rawLiveStream : undefined;

  const scheduledStreams = streams.filter((s) => s.status === 'scheduled');
  const completedStreams = streams
    .filter((s) => s.status === 'ended' || isStreamExpired(s, nowMs))
    .map((s) =>
      isStreamExpired(s, nowMs)
        ? {
            ...s,
            status: 'ended' as const,
            durationSeconds: MAX_LIVE_STREAM_DURATION_SECONDS
          }
        : s
    );

  // Track view once per session for active stream
  useEffect(() => {
    if (!activeStream) return;
    const sessionKey = `ss_stream_viewed_${activeStream.id}`;
    if (!sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, 'true');
      void incrementStreamView(activeStream.id);
    }
  }, [activeStream?.id]);

  // Provisional stream duration ticker for active stream (max 90 mins / 5400s)
  useEffect(() => {
    if (!rawLiveStream || !rawLiveStream.startedAt) {
      return;
    }
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [rawLiveStream?.id, rawLiveStream?.startedAt]);

  const elapsedSeconds =
    activeStream && activeStream.startedAt
      ? Math.max(
          0,
          Math.min(
            MAX_LIVE_STREAM_DURATION_SECONDS,
            Math.floor((nowMs - activeStream.startedAt.getTime()) / 1000)
          )
        )
      : 0;

  const formatDuration = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs > 0) {
      return `${hrs}h ${remMins}m ${secs < 10 ? '0' : ''}${secs}s`;
    }
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  return (
    <>
      <SeoHead
        title="Live Programming Streams & Workshops – Short Study"
        description="Watch live coding sessions, computer science workshops, and Q&A broadcasts hosted by Short Study."
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Live Streams' }]} />

        {/* Header */}
        <div className="flex flex-col gap-3 sm:gap-4 border-b border-white/[0.08] pb-6 sm:pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="flex h-3 w-3 relative">
                {activeStream && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    activeStream ? 'bg-rose-500' : 'bg-[#6B7280]'
                  }`}
                />
              </span>
              <span
                className={`font-mono text-xs font-semibold tracking-wider uppercase ${
                  activeStream ? 'text-rose-400' : 'text-[#9CA3AF]'
                }`}
              >
                Short Study Live Broadcasts
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F9FAFB] sm:text-4xl">
              Live Programming Streams
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
              Join interactive coding workshops, algorithm deep-dives, and computer science study
              sessions. Maximum single stream duration is 90 minutes.
            </p>
          </div>
          <div className="text-sm text-[#9CA3AF] tabular-nums shrink-0">
            <span className="font-mono font-semibold text-[#F9FAFB]">
              {activeStream ? 1 : 0}
            </span>{' '}
            active broadcast
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-6">
            <div className="h-96 rounded-2xl border border-white/[0.08] bg-[#111827] animate-pulse" />
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {/* Active Live Stream Section */}
            {activeStream ? (
              <section className="rounded-2xl border border-rose-500/40 bg-[#111827] overflow-hidden shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#090F1C] px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/25 px-3 py-1 font-mono text-xs font-semibold text-rose-300 border border-rose-500/30">
                      <Radio className="h-3.5 w-3.5 animate-pulse text-rose-400" />
                      <span>LIVE NOW</span>
                    </span>
                    <span className="text-xs text-[#9CA3AF] font-medium">
                      Provider: <span className="uppercase text-[#F9FAFB]">{activeStream.provider}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono text-[#9CA3AF]">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-[#06B6D4]" />
                      <span>{activeStream.viewCount} views</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-amber-400" />
                      <span>Elapsed: {formatDuration(elapsedSeconds)} / 90m 00s max</span>
                    </div>
                  </div>
                </div>

                {/* 16:9 Responsive Video Player (autoplay disabled) */}
                <div className="relative aspect-video w-full bg-black">
                  <iframe
                    src={getSafePlayerUrl(activeStream.embedUrl)}
                    title={activeStream.title}
                    className="absolute inset-0 h-full w-full border-0"
                    allow="encrypted-media; picture-in-picture; web-share"
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                    allowFullScreen
                  />
                </div>

                <div className="p-6 space-y-3">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F9FAFB]">
                    {activeStream.title}
                  </h2>
                  <p className="text-sm sm:text-base leading-relaxed text-[#D1D5DB] whitespace-pre-wrap">
                    {activeStream.description}
                  </p>
                  <p className="text-xs text-[#9CA3AF] pt-2 border-t border-white/[0.06]">
                    Single stream duration limit: 90 minutes. Streams automatically conclude when the time limit is reached.
                  </p>
                </div>
              </section>
            ) : expiredLiveStream ? (
              /* Ended / Expired State (after reaching 90-minute limit) */
              <section className="rounded-2xl border border-amber-500/30 bg-[#111827] p-10 sm:p-14 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/25 bg-[#090F1C] text-amber-400">
                  <Clock className="h-8 w-8" />
                </div>
                <span className="inline-block rounded-full bg-amber-950/60 border border-amber-500/30 px-3 py-1 font-mono text-xs font-medium text-amber-300">
                  Stream Ended &middot; 90-Minute Limit Reached
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F9FAFB]">
                  {expiredLiveStream.title} Has Concluded
                </h2>
                <p className="text-sm text-[#9CA3AF] max-w-lg mx-auto leading-relaxed">
                  This broadcast reached the 90-minute maximum session duration and is now closed.
                  Check upcoming streams or explore our free coding notes library below.
                </p>
                <div className="pt-2">
                  <Link
                    to="/coding-notes"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
                  >
                    <span>Explore Coding Notes</span>
                  </Link>
                </div>
              </section>
            ) : (
              /* Offline State */
              <section className="rounded-2xl border border-white/[0.08] bg-[#111827] p-10 sm:p-14 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/25 bg-[#090F1C] text-indigo-400">
                  <Tv className="h-8 w-8" />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F9FAFB]">
                  No Live Stream Currently Active
                </h2>
                <p className="text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
                  We are currently between broadcasts. Check out our scheduled upcoming streams below or
                  browse our free coding notes library while you wait.
                </p>
                <div className="pt-2">
                  <Link
                    to="/coding-notes"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
                  >
                    <span>Explore Coding Notes</span>
                  </Link>
                </div>
              </section>
            )}

            {/* Scheduled Upcoming Streams */}
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-5 w-5 text-[#06B6D4]" />
                  <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
                    Upcoming Scheduled Streams
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#9CA3AF]">
                  {scheduledStreams.length} {scheduledStreams.length === 1 ? 'session' : 'sessions'}
                </span>
              </div>

              {scheduledStreams.length === 0 ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 text-center text-sm text-[#9CA3AF]">
                  No upcoming streams scheduled at the moment. Check back soon!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {scheduledStreams.map((stream) => (
                    <article
                      key={stream.id}
                      className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#111827] overflow-hidden"
                    >
                      {stream.thumbnailUrl && (
                        <div className="aspect-video w-full bg-[#090F1C] border-b border-white/[0.06] overflow-hidden">
                          <img
                            src={resolvePublicAssetUrl(stream.thumbnailUrl)}
                            alt={stream.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex-1 flex flex-col justify-between p-6 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#06B6D4] uppercase">
                              {stream.provider}
                            </span>
                            <span className="rounded bg-indigo-950/60 px-2 py-0.5 font-mono text-indigo-300">
                              Scheduled
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#F9FAFB] leading-snug">
                            {stream.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-[#9CA3AF] line-clamp-3">
                            {stream.description}
                          </p>
                        </div>

                        <div className="border-t border-white/[0.06] pt-3 text-xs text-[#9CA3AF]">
                          {stream.scheduledAt ? (
                            <p className="flex items-center gap-1.5 font-medium text-[#D1D5DB]">
                              <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                              <span>{stream.scheduledAt.toLocaleString()}</span>
                            </p>
                          ) : (
                            <p>To be announced</p>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Recently Completed / Historical Streams */}
            <section className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <Video className="h-5 w-5 text-emerald-400" />
                  <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
                    Recently Completed Streams &amp; Recordings
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#9CA3AF]">
                  {completedStreams.length} recorded
                </span>
              </div>

              {completedStreams.length === 0 ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 text-center text-sm text-[#9CA3AF]">
                  No completed stream archives available yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {completedStreams.map((stream) => (
                    <article
                      key={stream.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#111827] p-5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-medium text-[#06B6D4] uppercase">
                            {stream.provider}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Completed
                          </span>
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#F9FAFB] truncate">
                          {stream.title}
                        </h3>
                        <p className="text-xs text-[#9CA3AF] line-clamp-1">{stream.description}</p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-xs text-[#9CA3AF] font-mono">
                        <div className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-indigo-400" />
                          <span>{stream.viewCount} views</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-400" />
                          <span>{Math.round((stream.durationSeconds || 0) / 60)} mins</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
