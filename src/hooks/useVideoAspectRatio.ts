import { useCallback, useEffect, useState } from 'react';
import { getGoogleDriveThumbnailFallbackUrl } from '../lib/googleDrive';
import {
  getVideoEnvironmentConfig,
  predictVideoAspectRatio,
  type VideoDimensions,
  type VideoEnvironmentConfig
} from '../lib/videoAspect';
import type { VideoAspectRatio, VideoItem } from '../types';

export function useDetectedVideoDimensionsMap(videos: VideoItem[]) {
  const [dimensionsById, setDimensionsById] = useState<Record<string, VideoDimensions>>({});

  const recordDimensions = useCallback((videoId: string, width: number, height: number) => {
    if (!videoId || width <= 0 || height <= 0) return;
    setDimensionsById((prev) => {
      const existing = prev[videoId];
      if (existing && existing.width === width && existing.height === height) {
        return prev;
      }
      return { ...prev, [videoId]: { width, height } };
    });
  }, []);

  const getAspectRatio = useCallback(
    (video: VideoItem): VideoAspectRatio => {
      return predictVideoAspectRatio(video, dimensionsById[video.id]);
    },
    [dimensionsById]
  );

  return {
    dimensionsById,
    recordDimensions,
    getAspectRatio
  };
}

export function useAutoPredictedVideoEnvironment(
  video: VideoItem | null,
  overrideRatio: VideoAspectRatio | null = null
): {
  predictedAspectRatio: VideoAspectRatio;
  activeAspectRatio: VideoAspectRatio;
  env: VideoEnvironmentConfig;
} {
  const [measured, setMeasured] = useState<VideoDimensions | null>(null);

  useEffect(() => {
    setMeasured(null);
    if (!video?.thumbnailUrl) return;
    // Skip probe only if admin explicitly locked an exact non-auto ratio
    if (video.format === 'short' || (video.format === 'standard' && video.hasExplicitAspect)) {
      return;
    }

    let cancelled = false;
    const primaryUrl = video.thumbnailUrl;
    const fallbackUrl = getGoogleDriveThumbnailFallbackUrl(primaryUrl);

    const probe = (src: string, allowFallback: boolean) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (!cancelled && img.naturalWidth > 0 && img.naturalHeight > 0) {
          setMeasured({ width: img.naturalWidth, height: img.naturalHeight });
        }
      };
      img.onerror = () => {
        if (!cancelled && allowFallback && fallbackUrl && fallbackUrl !== src) {
          probe(fallbackUrl, false);
        }
      };
      img.src = src;
    };

    probe(primaryUrl, true);

    return () => {
      cancelled = true;
    };
  }, [video?.id, video?.thumbnailUrl, video?.format, video?.hasExplicitAspect]);

  const predictedAspectRatio: VideoAspectRatio = video
    ? predictVideoAspectRatio(video, measured)
    : '16:9';
  const activeAspectRatio = overrideRatio ?? predictedAspectRatio;

  return {
    predictedAspectRatio,
    activeAspectRatio,
    env: getVideoEnvironmentConfig(activeAspectRatio)
  };
}
