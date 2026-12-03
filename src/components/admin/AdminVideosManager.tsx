import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Play,
  Plus,
  Trash2,
  Video
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatShortDate } from '../PdfNoteCard';
import { VideoThumbnailImage } from '../VideoThumbnailImage';
import {
  validateGoogleDriveThumbnailLink,
  validateGoogleDriveVideoLink
} from '../../lib/googleDrive';
import { createVideo, updateVideo } from '../../services/repository';
import type { VideoItem } from '../../types';

interface AdminVideosManagerProps {
  videos: VideoItem[];
  onNotice: (kind: 'success' | 'error', text: string) => void;
  onRequestDelete: (video: VideoItem, onDeleted?: () => void) => void;
}

export function AdminVideosManager({
  videos,
  onNotice,
  onRequestDelete
}: AdminVideosManagerProps) {
  // Start with a clean blank video form ready immediately for admin input
  const [formOpen, setFormOpen] = useState(true);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);

  const [videoLink, setVideoLink] = useState('');
  const [thumbnailLink, setThumbnailLink] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [published, setPublished] = useState(true);

  const [showVideoEmbedPreview, setShowVideoEmbedPreview] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const videoValidation = useMemo(() => {
    if (!videoLink.trim()) return null;
    return validateGoogleDriveVideoLink(videoLink);
  }, [videoLink]);

  const thumbnailValidation = useMemo(() => {
    if (!thumbnailLink.trim()) return null;
    return validateGoogleDriveThumbnailLink(thumbnailLink);
  }, [thumbnailLink]);

  const resetToBlankForm = (keepOpen = true) => {
    setEditingVideo(null);
    setVideoLink('');
    setThumbnailLink('');
    setTitle('');
    setDescription('');
    setPublished(true);
    setShowVideoEmbedPreview(false);
    setFormError('');
    setFormOpen(keepOpen);
  };

  const handleOpenAddNew = () => {
    resetToBlankForm(true);
  };

  const handleStartEdit = (video: VideoItem) => {
    setEditingVideo(video);
    setVideoLink(video.videoUrl);
    setThumbnailLink(video.thumbnailUrl);
    setTitle(video.title);
    setDescription(video.description);
    setPublished(video.published);
    setShowVideoEmbedPreview(false);
    setFormError('');
    setFormOpen(true);
  };

  const handleCancelForm = () => {
    resetToBlankForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const vCheck = validateGoogleDriveVideoLink(videoLink);
    if (!vCheck.ok) {
      const msg = `Video Google Drive Link: ${vCheck.error}`;
      setFormError(msg);
      onNotice('error', msg);
      return;
    }

    const tCheck = validateGoogleDriveThumbnailLink(thumbnailLink);
    if (!tCheck.ok) {
      const msg = `Thumbnail Google Drive Link: ${tCheck.error}`;
      setFormError(msg);
      onNotice('error', msg);
      return;
    }

    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      const msg = 'Video Title must be at least 2 characters.';
      setFormError(msg);
      onNotice('error', msg);
      return;
    }

    const cleanDescription = description.trim();
    if (cleanDescription.length < 10) {
      const msg = 'Video Description must be at least 10 characters.';
      setFormError(msg);
      onNotice('error', msg);
      return;
    }

    setSaving(true);
    try {
      if (editingVideo) {
        await updateVideo(editingVideo.id, {
          videoUrl: vCheck.embedUrl,
          thumbnailUrl: tCheck.thumbnailUrl,
          title: cleanTitle,
          description: cleanDescription,
          published
        });
        onNotice('success', 'Video updated and confirmed in database.');
        resetToBlankForm(false);
      } else {
        await createVideo({
          videoUrl: vCheck.embedUrl,
          thumbnailUrl: tCheck.thumbnailUrl,
          title: cleanTitle,
          description: cleanDescription,
          published
        });
        onNotice('success', 'New video saved and confirmed in database.');
        resetToBlankForm(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save video to database.';
      setFormError(msg);
      onNotice('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (video: VideoItem) => {
    try {
      await updateVideo(video.id, { published: !video.published });
      onNotice(
        'success',
        video.published
          ? 'Video unpublished from public site.'
          : 'Video published publicly on Videos page and Homepage.'
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to update video visibility.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F9FAFB]">Manage Videos</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Add Google Drive video links, preview thumbnails, edit details, and control public
            visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddNew}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 sm:py-2 text-sm font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Video</span>
        </button>
      </div>

      {/* Video Add / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-xl border border-white/[0.1] bg-[#111827] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F9FAFB]">
                {editingVideo ? `Edit Video: ${editingVideo.title}` : 'Add New Video'}
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-0.5">
                Ensure both the Google Drive video and thumbnail image files have sharing set to{' '}
                <span className="text-[#F9FAFB]">Anyone with the link can view</span>.
              </p>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Field 1 — Video Google Drive Link */}
          <div className="space-y-1.5">
            <label
              htmlFor="video-drive-url"
              className="block text-xs font-medium text-[#D1D5DB]"
            >
              1. Video Google Drive Link
            </label>
            <input
              id="video-drive-url"
              type="url"
              required
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
              placeholder="Paste Google Drive Video Link"
              className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
            {videoValidation && (
              videoValidation.ok ? (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#10B981] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        Valid Drive Video &middot; ID:{' '}
                        <span className="font-mono">{videoValidation.fileId}</span>
                      </span>
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowVideoEmbedPreview((prev) => !prev)}
                        className="text-[#06B6D4] hover:underline font-medium"
                      >
                        {showVideoEmbedPreview ? 'Hide Video Preview' : 'Test Video Preview'}
                      </button>
                      <a
                        href={videoValidation.viewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-300 hover:underline"
                      >
                        <span>Open Drive File</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  {showVideoEmbedPreview && (
                    <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-lg border border-white/10 bg-[#030712]">
                      <iframe
                        src={videoValidation.embedUrl}
                        title="Google Drive Video Embed Preview"
                        className="h-full w-full border-0"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-rose-300">{videoValidation.error}</p>
              )
            )}
          </div>

          {/* Field 2 — Thumbnail Google Drive Link */}
          <div className="space-y-2">
            <label
              htmlFor="video-thumbnail-drive-url"
              className="block text-xs font-medium text-[#D1D5DB]"
            >
              2. Thumbnail Google Drive Link
            </label>
            <input
              id="video-thumbnail-drive-url"
              type="url"
              required
              value={thumbnailLink}
              onChange={(e) => setThumbnailLink(e.target.value)}
              placeholder="Paste Google Drive Thumbnail Image Link"
              className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
            {thumbnailValidation && (
              thumbnailValidation.ok ? (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#10B981] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        Valid Drive Thumbnail &middot; Preview below (ID:{' '}
                        <span className="font-mono">{thumbnailValidation.fileId}</span>)
                      </span>
                    </span>
                  </div>
                  <div className="w-full max-w-xs aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#090F1C]">
                    <VideoThumbnailImage
                      src={thumbnailValidation.thumbnailUrl}
                      alt={title.trim() || 'Video thumbnail preview'}
                      fallbackTitle="Preview unavailable (verify Google Drive sharing permissions)"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-rose-300">{thumbnailValidation.error}</p>
              )
            )}
          </div>

          {/* Field 3 — Video Title */}
          <div className="space-y-1.5">
            <label htmlFor="video-title-input" className="block text-xs font-medium text-[#D1D5DB]">
              3. Video Title
            </label>
            <input
              id="video-title-input"
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter Video Title"
              className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {/* Field 4 — Video Description */}
          <div className="space-y-1.5">
            <label
              htmlFor="video-description-input"
              className="block text-xs font-medium text-[#D1D5DB]"
            >
              4. Video Description
            </label>
            <textarea
              id="video-description-input"
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write Video Description"
              className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#D1D5DB] pt-1">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#090F1C] text-[#6366F1]"
            />
            <span>Publish publicly on Videos page and Homepage</span>
          </label>

          {/* Contextual Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <div className="flex flex-wrap items-center gap-3">
              {editingVideo ? (
                <>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#6366F1] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {saving ? 'Updating Video...' : 'Update Video'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => onRequestDelete(editingVideo, () => resetToBlankForm(false))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-950/50 disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Video</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelForm}
                    className="rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-sm font-medium text-[#F9FAFB] hover:bg-white/10 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#6366F1] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {saving ? 'Saving Video...' : 'Save Video'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelForm}
                    className="rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-sm font-medium text-[#F9FAFB] hover:bg-white/10 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Existing Videos List */}
      {videos.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-8 text-center space-y-3">
          <Video className="mx-auto h-8 w-8 text-[#06B6D4]" aria-hidden="true" />
          <p className="text-sm text-[#9CA3AF]">
            No videos saved in database yet. Fill out the form above and click Save Video to add
            your first video.
          </p>
          {!formOpen && (
            <button
              type="button"
              onClick={handleOpenAddNew}
              className="rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Add New Video
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111827]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-[#090F1C] text-xs text-[#9CA3AF]">
              <tr>
                <th className="px-4 py-3 font-medium">Video</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {videos.map((vid) => (
                <tr key={vid.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-[240px]">
                      <div className="h-12 w-20 shrink-0 overflow-hidden rounded-md border border-white/10 bg-[#090F1C]">
                        <VideoThumbnailImage
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          fallbackTitle={vid.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[#F9FAFB] truncate max-w-md">{vid.title}</p>
                        <p className="text-xs text-[#9CA3AF] truncate max-w-md">
                          {vid.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#9CA3AF] whitespace-nowrap tabular-nums">
                    {formatShortDate(vid.updatedAt)}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <span
                      className={
                        vid.published
                          ? 'font-medium text-[#10B981]'
                          : 'font-medium text-amber-400'
                      }
                    >
                      {vid.published ? 'Published' : 'Unpublished'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {vid.published && (
                        <Link
                          to={`/videos/${vid.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Watch on Public Site"
                          className="rounded-md p-1.5 text-[#06B6D4] hover:bg-white/10"
                        >
                          <Play className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(vid)}
                        title={vid.published ? 'Unpublish Video' : 'Publish Video'}
                        className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                      >
                        {vid.published ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(vid)}
                        title="Edit Video"
                        className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(vid)}
                        title="Delete Video"
                        className="rounded-md p-1.5 text-rose-400 hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
