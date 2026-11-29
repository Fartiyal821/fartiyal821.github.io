import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bot,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  Image as ImageIcon,
  Link2,
  Newspaper,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Video as VideoIcon,
  X,
  XCircle
} from 'lucide-react';
import {
  createBlockId,
  estimateReadingTime,
  formatKolkataDate,
  formatKolkataTime,
  fromKolkataInputParts,
  parseProseToBlocks,
  toKolkataInputParts
} from '../../lib/newsFormat';
import { validateNewsImageUrl, validateTrustedVideoUrl } from '../../lib/newsMedia';
import {
  createNewsArticle,
  deleteNewsArticle,
  duplicateNewsArticleAsDraft,
  fetchNewsAutomationSettings,
  fetchRecentNewsAutomationLogs,
  publishNewsArticle,
  rejectNewsArticle,
  slugify,
  toggleNewsFeatured,
  unpublishNewsArticle,
  updateNewsArticle,
  updateNewsAutomationSettings,
  type NewsArticleInput
} from '../../services/repository';
import {
  DEFAULT_AUTOMATION_SETTINGS,
  NEWS_CATEGORIES,
  resolvePublicAssetUrl,
  type NewsAdditionalImage,
  type NewsArticle,
  type NewsAutomationLog,
  type NewsAutomationSettings,
  type NewsAutomationSource,
  type NewsBlockType,
  type NewsCategory,
  type NewsContentBlock,
  type NewsSourceItem,
  type NewsSourceRole,
  type NewsStatus,
  type NewsVideoItem
} from '../../types';
import { NewsArticleRenderer } from '../news/NewsArticleRenderer';

interface AdminNewsManagerProps {
  articles: NewsArticle[];
  onNotice: (kind: 'success' | 'error', text: string) => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const LOCAL_AUTOSAVE_KEY = 'shortstudy_news_editor_autosave_v1';

interface EditorFormState {
  editingId: string | null;
  title: string;
  slug: string;
  slugManuallyEdited: boolean;
  subtitle: string;
  category: NewsCategory;
  excerpt: string;
  author: string;
  status: NewsStatus;
  isFeatured: boolean;
  publishedDateStr: string;
  publishedTimeStr: string;
  scheduledDateStr: string;
  scheduledTimeStr: string;
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  featuredImageSourceUrl: string;
  content: NewsContentBlock[];
  images: NewsAdditionalImage[];
  videos: Array<{
    url: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    sourceUrl: string;
  }>;
  sources: NewsSourceItem[];
  seoTitle: string;
  seoDescription: string;
  seoCanonicalUrl: string;
  seoSocialImage: string;
  keywordsText: string;
}

function createEmptyEditorState(): EditorFormState {
  return {
    editingId: null,
    title: '',
    slug: '',
    slugManuallyEdited: false,
    subtitle: '',
    category: 'Technology',
    excerpt: '',
    author: 'Short Study Editorial',
    status: 'draft',
    isFeatured: false,
    publishedDateStr: '',
    publishedTimeStr: '',
    scheduledDateStr: '',
    scheduledTimeStr: '',
    featuredImageUrl: '',
    featuredImageAlt: '',
    featuredImageCaption: '',
    featuredImageCredit: '',
    featuredImageSourceUrl: '',
    content: [
      {
        id: createBlockId(),
        type: 'paragraph',
        text: ''
      }
    ],
    images: [],
    videos: [],
    sources: [],
    seoTitle: '',
    seoDescription: '',
    seoCanonicalUrl: '',
    seoSocialImage: '',
    keywordsText: ''
  };
}

function articleToEditorState(article: NewsArticle): EditorFormState {
  const pubParts = toKolkataInputParts(article.publishedAt);
  const schedParts = toKolkataInputParts(article.scheduledAt);
  return {
    editingId: article.id,
    title: article.title,
    slug: article.slug,
    slugManuallyEdited: true,
    subtitle: article.subtitle,
    category: article.category,
    excerpt: article.excerpt,
    author: article.author || 'Short Study Editorial',
    status: article.status,
    isFeatured: article.isFeatured,
    publishedDateStr: pubParts.dateStr,
    publishedTimeStr: pubParts.timeStr,
    scheduledDateStr: schedParts.dateStr,
    scheduledTimeStr: schedParts.timeStr,
    featuredImageUrl: article.featuredImage.url,
    featuredImageAlt: article.featuredImage.alt,
    featuredImageCaption: article.featuredImage.caption,
    featuredImageCredit: article.featuredImage.credit,
    featuredImageSourceUrl: article.featuredImage.sourceUrl,
    content:
      article.content.length > 0
        ? article.content
        : [{ id: createBlockId(), type: 'paragraph', text: '' }],
    images: article.images,
    videos: article.videos.map((v) => ({
      url: v.url,
      title: v.title,
      description: v.description,
      thumbnailUrl: v.thumbnailUrl,
      sourceUrl: v.sourceUrl
    })),
    sources: article.sources,
    seoTitle: article.seo.title,
    seoDescription: article.seo.description,
    seoCanonicalUrl: article.seo.canonicalUrl,
    seoSocialImage: article.seo.socialImage,
    keywordsText: (article.keywords || []).join(', ')
  };
}

function editorStateToPreviewArticle(form: EditorFormState): NewsArticle {
  const now = new Date();
  const publishedAt =
    fromKolkataInputParts(form.publishedDateStr, form.publishedTimeStr) ||
    (form.status === 'published' ? now : null);
  const scheduledAt = fromKolkataInputParts(form.scheduledDateStr, form.scheduledTimeStr);

  const previewVideos: NewsVideoItem[] = [];
  for (const v of form.videos) {
    if (!v.url.trim()) continue;
    try {
      const checked = validateTrustedVideoUrl(v.url);
      previewVideos.push({
        url: checked.url,
        embedUrl: checked.embedUrl,
        provider: checked.provider,
        title: v.title,
        description: v.description,
        thumbnailUrl: v.thumbnailUrl || checked.thumbnailUrl,
        sourceUrl: v.sourceUrl || checked.url
      });
    } catch {
      // ignore invalid video in preview
    }
  }

  return {
    id: form.editingId || 'preview-draft',
    title: form.title.trim() || 'Untitled News Article',
    slug: slugify(form.slug || form.title || 'untitled-article'),
    subtitle: form.subtitle.trim(),
    category: form.category,
    excerpt:
      form.excerpt.trim() ||
      'Article summary will appear here once you add an excerpt in the editor.',
    content: form.content.filter((b) => {
      if (b.type === 'image' || b.type === 'video') return Boolean(b.url);
      if (b.type === 'bullet_list' || b.type === 'numbered_list') {
        return Boolean(b.items && b.items.length > 0);
      }
      if (b.type === 'table') {
        return Boolean((b.headers && b.headers.length) || (b.rows && b.rows.length));
      }
      return Boolean(b.text || b.title);
    }),
    featuredImage: {
      url: form.featuredImageUrl.trim(),
      alt: form.featuredImageAlt.trim(),
      caption: form.featuredImageCaption.trim(),
      credit: form.featuredImageCredit.trim(),
      sourceUrl: form.featuredImageSourceUrl.trim()
    },
    images: form.images.filter((i) => i.url.trim()),
    videos: previewVideos,
    sources: form.sources.filter((s) => s.name.trim() && s.url.trim()),
    author: form.author.trim() || 'Short Study Editorial',
    status: form.status,
    isFeatured: form.isFeatured,
    readingTimeMinutes: estimateReadingTime(form.excerpt, form.content),
    publishedAt,
    scheduledAt,
    createdAt: now,
    updatedAt: now,
    authorUid: 'preview',
    seo: {
      title: form.seoTitle.trim(),
      description: form.seoDescription.trim(),
      canonicalUrl: form.seoCanonicalUrl.trim(),
      socialImage: form.seoSocialImage.trim()
    }
  };
}

const BLOCK_TYPE_OPTIONS: Array<{ type: NewsBlockType; label: string }> = [
  { type: 'paragraph', label: 'Paragraph' },
  { type: 'heading', label: 'Heading (H2)' },
  { type: 'subheading', label: 'Subheading (H3)' },
  { type: 'bullet_list', label: 'Bullet List' },
  { type: 'numbered_list', label: 'Numbered List' },
  { type: 'quote', label: 'Pull Quote' },
  { type: 'code', label: 'Code Block' },
  { type: 'callout', label: 'Callout / Key Box' },
  { type: 'table', label: 'Data Table' },
  { type: 'image', label: 'Inline Image' },
  { type: 'video', label: 'Inline Video' }
];

export function AdminNewsManager({
  articles,
  onNotice,
  onRequestDelete
}: AdminNewsManagerProps) {
  // List filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | NewsStatus>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'updated'>('updated');

  // Editor state
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [form, setForm] = useState<EditorFormState>(createEmptyEditorState);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [proseDraft, setProseDraft] = useState('');
  const [showProseImporter, setShowProseImporter] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<NewsArticle | null>(null);
  const [savedLocalDraftAvailable, setSavedLocalDraftAvailable] = useState(false);

  // Automation state
  const [adminTab, setAdminTab] = useState<'articles' | 'automation'>('articles');
  const [autoSettings, setAutoSettings] = useState<NewsAutomationSettings>(DEFAULT_AUTOMATION_SETTINGS);
  const [maxStoriesInput, setMaxStoriesInput] = useState<number>(DEFAULT_AUTOMATION_SETTINGS.maxStoriesPerRun || 8);
  const [autoLogs, setAutoLogs] = useState<NewsAutomationLog[]>([]);
  const [loadingAuto, setLoadingAuto] = useState(false);
  const [savingAuto, setSavingAuto] = useState(false);
  const [showRunGuideModal, setShowRunGuideModal] = useState(false);

  useEffect(() => {
    if (adminTab !== 'automation') return;
    setLoadingAuto(true);
    Promise.all([fetchNewsAutomationSettings(), fetchRecentNewsAutomationLogs(10)])
      .then(([s, l]) => {
        setAutoSettings(s);
        setMaxStoriesInput(s.maxStoriesPerRun || 8);
        setAutoLogs(l);
      })
      .catch(() => {
        // non-blocking
      })
      .finally(() => setLoadingAuto(false));
  }, [adminTab]);

  const handleToggleAutoMaster = async () => {
    const next = !autoSettings.autoFetchEnabled;
    setAutoSettings((prev) => ({ ...prev, autoFetchEnabled: next }));
    try {
      await updateNewsAutomationSettings({ autoFetchEnabled: next });
      onNotice(
        'success',
        next
          ? 'Automatic Daily News is enabled (04:00 AM IST).'
          : 'Automatic Daily News disabled.'
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to update automation state.');
    }
  };

  const handleToggleFeedSource = async (sourceId: string) => {
    const updated = autoSettings.sources.map((s) =>
      s.id === sourceId ? { ...s, enabled: !s.enabled } : s
    );
    setAutoSettings((prev) => ({ ...prev, sources: updated }));
    try {
      await updateNewsAutomationSettings({ sources: updated });
      onNotice('success', 'Source list updated.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to update sources.');
    }
  };

  const handleSaveAutomationSettings = async (maxStories: number) => {
    setSavingAuto(true);
    try {
      await updateNewsAutomationSettings({ maxStoriesPerRun: maxStories });
      setAutoSettings((prev) => ({ ...prev, maxStoriesPerRun: maxStories }));
      onNotice('success', 'Daily news automation settings saved.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingAuto(false);
    }
  };

  const handleRejectDraft = async (article: NewsArticle) => {
    try {
      await rejectNewsArticle(article.id, article.contentHash);
      onNotice(
        'success',
        `Draft "${article.title}" rejected and recorded so automation will not re-fetch it.`
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to reject draft.');
    }
  };

  // Check if a saved localStorage draft exists on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as EditorFormState;
        if (parsed && (parsed.title || parsed.excerpt)) {
          setSavedLocalDraftAvailable(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Autosave to localStorage when editor is open and dirty
  useEffect(() => {
    if (mode !== 'editor' || !isDirty) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(LOCAL_AUTOSAVE_KEY, JSON.stringify(form));
        setSavedLocalDraftAvailable(true);
      } catch {
        // ignore storage quota errors
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [form, mode, isDirty]);

  // Warn before unloading browser tab when unsaved changes exist
  useEffect(() => {
    if (mode !== 'editor' || !isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [mode, isDirty]);

  const updateForm = (patch: Partial<EditorFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };

  // Metrics
  const stats = useMemo(() => {
    const published = articles.filter((a) => a.status === 'published').length;
    const drafts = articles.filter((a) => a.status === 'draft').length;
    const scheduled = articles.filter((a) => a.status === 'scheduled').length;
    const featured = articles.filter((a) => a.isFeatured).length;
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const updatedRecently = articles.filter((a) => a.updatedAt.getTime() >= oneDayAgo).length;
    return {
      total: articles.length,
      published,
      drafts,
      scheduled,
      featured,
      updatedRecently
    };
  }, [articles]);

  // Filtered articles list
  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = articles.filter((a) => {
      const matchCat = categoryFilter === 'All' || a.category === categoryFilter;
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        const at = (a.publishedAt || a.createdAt).getTime();
        const bt = (b.publishedAt || b.createdAt).getTime();
        return at - bt;
      }
      if (sortOrder === 'newest') {
        const at = (a.publishedAt || a.createdAt).getTime();
        const bt = (b.publishedAt || b.createdAt).getTime();
        return bt - at;
      }
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });
  }, [articles, searchTerm, categoryFilter, statusFilter, sortOrder]);

  // Duplicate slug check against currently synced articles
  const duplicateSlugExists = useMemo(() => {
    const clean = slugify(form.slug || form.title);
    if (!clean) return false;
    return articles.some((a) => a.slug === clean && a.id !== form.editingId);
  }, [articles, form.slug, form.title, form.editingId]);

  const openCreateEditor = () => {
    setForm(createEmptyEditorState());
    setProseDraft('');
    setShowProseImporter(false);
    setIsDirty(false);
    setMode('editor');
  };

  const openEditEditor = (article: NewsArticle) => {
    setForm(articleToEditorState(article));
    setProseDraft('');
    setShowProseImporter(false);
    setIsDirty(false);
    setMode('editor');
  };

  const handleRestoreLocalDraft = () => {
    try {
      const raw = localStorage.getItem(LOCAL_AUTOSAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as EditorFormState;
      setForm(parsed);
      setIsDirty(true);
      setMode('editor');
      onNotice('success', 'Restored unsaved local draft from browser storage.');
    } catch {
      onNotice('error', 'Unable to restore local draft.');
    }
  };

  const handleClearLocalDraft = () => {
    try {
      localStorage.removeItem(LOCAL_AUTOSAVE_KEY);
      setSavedLocalDraftAvailable(false);
    } catch {
      // ignore
    }
  };

  const handleBackToList = () => {
    if (isDirty) {
      handleClearLocalDraft();
    }
    setIsDirty(false);
    setMode('list');
  };

  // Block builder mutations
  const addBlock = (type: NewsBlockType) => {
    const newBlock: NewsContentBlock = {
      id: createBlockId(),
      type,
      ...(type === 'bullet_list' || type === 'numbered_list' ? { items: [''] } : {}),
      ...(type === 'code' ? { language: 'typescript', text: '' } : {}),
      ...(type === 'table'
        ? { headers: ['Column 1', 'Column 2'], rows: [['Value 1', 'Value 2']] }
        : {}),
      ...(type === 'callout' ? { title: 'Key Takeaway', text: '' } : {}),
      ...(type !== 'bullet_list' &&
      type !== 'numbered_list' &&
      type !== 'table' &&
      type !== 'code' &&
      type !== 'callout'
        ? { text: '' }
        : {})
    };
    updateForm({ content: [...form.content, newBlock] });
  };

  const updateBlock = (index: number, patch: Partial<NewsContentBlock>) => {
    const next = form.content.map((b, i) => (i === index ? { ...b, ...patch } : b));
    updateForm({ content: next });
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= form.content.length) return;
    const next = [...form.content];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    updateForm({ content: next });
  };

  const removeBlock = (index: number) => {
    const next = form.content.filter((_, i) => i !== index);
    updateForm({ content: next });
  };

  const handleApplyProseImport = (replaceExisting: boolean) => {
    const parsed = parseProseToBlocks(proseDraft);
    if (parsed.length === 0) {
      onNotice('error', 'Paste some article text before converting into blocks.');
      return;
    }
    updateForm({
      content: replaceExisting ? parsed : [...form.content, ...parsed]
    });
    setProseDraft('');
    setShowProseImporter(false);
    onNotice('success', `Converted text into ${parsed.length} structured content blocks.`);
  };

  const handleSaveArticle = async (e: FormEvent, overrideStatus?: NewsStatus) => {
    e.preventDefault();
    const targetStatus = overrideStatus || form.status;
    setSaving(true);

    try {
      const publishedAt = form.publishedDateStr
        ? fromKolkataInputParts(form.publishedDateStr, form.publishedTimeStr || '09:00')
        : null;
      const scheduledAt = form.scheduledDateStr
        ? fromKolkataInputParts(form.scheduledDateStr, form.scheduledTimeStr || '09:00')
        : null;

      const payload: NewsArticleInput = {
        title: form.title,
        slug: form.slug || slugify(form.title),
        subtitle: form.subtitle,
        category: form.category,
        excerpt: form.excerpt,
        content: form.content,
        featuredImage: {
          url: form.featuredImageUrl,
          alt: form.featuredImageAlt,
          caption: form.featuredImageCaption,
          credit: form.featuredImageCredit,
          sourceUrl: form.featuredImageSourceUrl
        },
        images: form.images.map((img, idx) => ({ ...img, order: idx })),
        videos: form.videos.map((v) => ({
          url: v.url,
          embedUrl: '',
          provider: 'youtube',
          title: v.title,
          description: v.description,
          thumbnailUrl: v.thumbnailUrl,
          sourceUrl: v.sourceUrl
        })),
        sources: form.sources,
        author: form.author,
        status: targetStatus,
        isFeatured: form.isFeatured,
        publishedAt,
        scheduledAt,
        keywords: form.keywordsText
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
          .slice(0, 15),
        seo: {
          title: form.seoTitle,
          description: form.seoDescription,
          canonicalUrl: form.seoCanonicalUrl,
          socialImage: form.seoSocialImage
        }
      };

      if (form.editingId) {
        await updateNewsArticle(form.editingId, payload);
        onNotice(
          'success',
          targetStatus === 'published'
            ? 'News article updated and published.'
            : 'News article changes saved.'
        );
      } else {
        await createNewsArticle(payload);
        onNotice(
          'success',
          targetStatus === 'published'
            ? 'News article created and published.'
            : 'News article saved.'
        );
      }

      handleClearLocalDraft();
      setIsDirty(false);
      setMode('list');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to save news article.');
    } finally {
      setSaving(false);
    }
  };

  // Quick row actions
  const handleQuickPublish = async (article: NewsArticle) => {
    try {
      await publishNewsArticle(article.id);
      onNotice('success', `"${article.title}" is now published on /news.`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to publish article.');
    }
  };

  const handleQuickUnpublish = async (article: NewsArticle) => {
    try {
      await unpublishNewsArticle(article.id);
      onNotice('success', `"${article.title}" moved to draft.`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to unpublish article.');
    }
  };

  const handleQuickToggleFeatured = async (article: NewsArticle) => {
    try {
      await toggleNewsFeatured(article.id, !article.isFeatured);
      onNotice(
        'success',
        !article.isFeatured ? 'Marked as Featured news.' : 'Removed Featured flag.'
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to update featured status.');
    }
  };

  const handleDuplicate = async (article: NewsArticle) => {
    try {
      await duplicateNewsArticleAsDraft(article);
      onNotice('success', `Created a draft copy of "${article.title}".`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to duplicate article.');
    }
  };

  // Validate featured image preview cleanly
  let validatedFeaturedPreview = '';
  let featuredImageError = '';
  if (form.featuredImageUrl.trim()) {
    try {
      validatedFeaturedPreview = resolvePublicAssetUrl(
        validateNewsImageUrl(form.featuredImageUrl)
      );
    } catch (err) {
      featuredImageError = err instanceof Error ? err.message : 'Invalid image URL';
    }
  }

  return (
    <div className="space-y-6">
      {mode === 'list' ? (
        <>
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#F9FAFB]">
                Manage Short Study News
              </h1>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Create, edit, preview, schedule, feature, and publish editorial technology articles.
                All timestamps use <span className="text-[#F9FAFB]">Asia/Kolkata (IST)</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/news"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
              >
                <span>Open /news</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={openCreateEditor}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Create News Article</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex border-b border-white/[0.08] gap-6">
            <button
              type="button"
              onClick={() => setAdminTab('articles')}
              className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors ${
                adminTab === 'articles'
                  ? 'border-[#6366F1] text-white'
                  : 'border-transparent text-[#9CA3AF] hover:text-[#D1D5DB]'
              }`}
            >
              <Newspaper className="h-4 w-4" />
              <span>Articles Catalog ({articles.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('automation')}
              className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors ${
                adminTab === 'automation'
                  ? 'border-[#6366F1] text-white'
                  : 'border-transparent text-[#9CA3AF] hover:text-[#D1D5DB]'
              }`}
            >
              <Bot className="h-4 w-4" />
              <span>Daily Tech News Automation</span>
              <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                04:00 AM IST
              </span>
              {stats.drafts > 0 && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {stats.drafts} Drafts to Review
                </span>
              )}
            </button>
          </div>

          {adminTab === 'articles' ? (
            <>
              {/* Local Autosave Restore Notice */}
          {savedLocalDraftAvailable && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/25 px-4 py-3 text-xs text-indigo-200">
              <span className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 shrink-0 text-[#06B6D4]" />
                <span>An autosaved draft was found in this browser.</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestoreLocalDraft}
                  className="rounded-md bg-[#6366F1] px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
                >
                  Restore Draft
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalDraft}
                  className="rounded-md border border-white/15 px-3 py-1.5 text-[#D1D5DB] hover:bg-white/10"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {/* Overview Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Total Articles</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#F9FAFB] tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Published</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#10B981] tabular-nums">
                {stats.published}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Drafts</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                {stats.drafts}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Scheduled</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#06B6D4] tabular-nums">
                {stats.scheduled}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Featured</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-indigo-300 tabular-nums">
                {stats.featured}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-4">
              <p className="text-xs text-[#9CA3AF]">Updated 24h</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#F9FAFB] tabular-nums">
                {stats.updatedRecently}
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title, slug, or author..."
                className="w-full rounded-lg border border-white/10 bg-[#090F1C] py-2 pl-9 pr-3 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
              >
                <option value="All">All Categories</option>
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | NewsStatus)}
                aria-label="Filter by status"
                className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest' | 'updated')}
                aria-label="Sort articles"
                className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
              >
                <option value="updated">Recently Updated</option>
                <option value="newest">Newest Published</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {/* Articles Table */}
          {filteredArticles.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-10 text-center space-y-3">
              <Newspaper className="mx-auto h-9 w-9 text-indigo-400" />
              <h2 className="font-display text-lg font-semibold text-[#F9FAFB]">
                {articles.length === 0 ? 'No news articles created yet' : 'No matching articles'}
              </h2>
              <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
                {articles.length === 0
                  ? 'Write your first technology or programming news story with structured blocks, verified sources, and rich media.'
                  : 'Try adjusting your search query or status/category filter.'}
              </p>
              {articles.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateEditor}
                  className="rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Create First Article
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111827]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-[#090F1C] text-xs text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Article</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date (IST)</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredArticles.map((article) => {
                    const timestampDate =
                      article.status === 'published'
                        ? article.publishedAt || article.updatedAt
                        : article.status === 'scheduled'
                        ? article.scheduledAt || article.updatedAt
                        : article.updatedAt;
                    return (
                      <tr key={article.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 min-w-[240px]">
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => void handleQuickToggleFeatured(article)}
                              title={
                                article.isFeatured ? 'Remove Featured' : 'Mark as Featured'
                              }
                              className={`mt-0.5 shrink-0 transition-colors ${
                                article.isFeatured
                                  ? 'text-amber-400'
                                  : 'text-[#4B5563] hover:text-amber-300'
                              }`}
                            >
                              <Star
                                className={`h-4 w-4 ${article.isFeatured ? 'fill-current' : ''}`}
                              />
                            </button>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="font-medium text-[#F9FAFB] line-clamp-1">
                                  {article.title}
                                </p>
                                {article.isAutomated && (
                                  <span className="inline-flex items-center gap-1 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                                    <Bot className="h-3 w-3" />
                                    {article.publisher || 'Automated'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-[#9CA3AF] truncate max-w-md">
                                /news/{article.slug} &middot; {article.readingTimeMinutes} min read
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#D1D5DB] whitespace-nowrap">
                          {article.category}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              article.status === 'published'
                                ? 'text-[#10B981]'
                                : article.status === 'scheduled'
                                ? 'text-[#06B6D4]'
                                : 'text-amber-400'
                            }`}
                          >
                            {article.status === 'published'
                              ? 'Published'
                              : article.status === 'scheduled'
                              ? 'Scheduled'
                              : 'Draft'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          <div>{formatKolkataDate(timestampDate)}</div>
                          <div className="text-[11px] text-[#6B7280]">
                            {formatKolkataTime(timestampDate)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewArticle(article)}
                              title="Preview Article"
                              className="rounded-md px-2 py-1 text-xs font-medium text-[#06B6D4] hover:bg-white/10"
                            >
                              Preview
                            </button>
                            {article.status === 'published' ? (
                              <>
                                <Link
                                  to={`/news/${article.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open Live Article"
                                  className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => void handleQuickUnpublish(article)}
                                  title="Unpublish to Draft"
                                  className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                                >
                                  <EyeOff className="h-4 w-4" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleQuickPublish(article)}
                                title="Publish Now"
                                className="rounded-md p-1.5 text-emerald-400 hover:bg-emerald-950/40"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}
                            {article.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => void handleRejectDraft(article)}
                                title="Reject Draft (Permanently prevents re-fetching)"
                                className="rounded-md p-1.5 text-amber-400 hover:bg-amber-950/40"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(article)}
                              title="Duplicate as Draft"
                              className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditEditor(article)}
                              title="Edit Article"
                              className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onRequestDelete(
                                  `Delete news article "${article.title}" permanently?`,
                                  async () => {
                                    await deleteNewsArticle(article.id, article.contentHash);
                                    onNotice('success', 'News article deleted.');
                                  }
                                )
                              }
                              title="Delete Article"
                              className="rounded-md p-1.5 text-rose-400 hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Honest architecture limitation note for static hosting */}
          <p className="text-xs text-[#9CA3AF] rounded-xl border border-white/[0.06] bg-[#090F1C] px-4 py-3 leading-relaxed">
            Publishing Note: Because Short Study runs strictly on Cloud Firestore and static hosting
            without a custom server or Cloud Functions cron scheduler,{' '}
            <strong className="text-[#D1D5DB]">Scheduled</strong> articles store your target IST
            release time and stay hidden from <span className="font-mono">/news</span> until an
            administrator publishes them manually.
          </p>
        </>
      ) : (
        /* DAILY TECH NEWS AUTOMATION VIEW */
        <div className="space-y-6">
          {/* Status & Architecture Banner */}
          <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/30 via-[#090F1C] to-cyan-950/20 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Scheduled Runner: GitHub Actions
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                    <Clock className="h-3.5 w-3.5" />
                    04:00 AM IST (22:30 UTC Daily)
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Strict Draft Approval Mode
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
                  Daily Technology News Automation System
                </h2>
                <p className="text-sm text-[#9CA3AF] max-w-3xl leading-relaxed">
                  Every morning at 04:00 AM IST, a serverless GitHub Actions runner fetches trusted publisher feeds, sanitizes tracking URLs, checks SHA-256 content hashes against past history (including rejected and deleted stories), and writes clean drafts into Cloud Firestore.
                  <strong className="text-white"> All stories require your review and manual approval before publishing.</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRunGuideModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Setup &amp; Manual Dispatch</span>
                </button>
                <button
                  type="button"
                  disabled={loadingAuto}
                  onClick={() => {
                    setLoadingAuto(true);
                    Promise.all([fetchNewsAutomationSettings(), fetchRecentNewsAutomationLogs(10)])
                      .then(([s, l]) => {
                        setAutoSettings(s);
                        setMaxStoriesInput(s.maxStoriesPerRun || 8);
                        setAutoLogs(l);
                        onNotice('success', 'Automation status and logs reloaded.');
                      })
                      .catch(() => onNotice('error', 'Failed to refresh logs.'))
                      .finally(() => setLoadingAuto(false));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-white/10 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingAuto ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </div>

          {/* Master Settings & Queue Card */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Master Switch */}
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#9CA3AF]">Master Switch</p>
                  <h3 className="font-medium text-[#F9FAFB]">Automatic Daily Ingestion</h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleAutoMaster()}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    autoSettings.autoFetchEnabled ? 'bg-indigo-600' : 'bg-gray-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      autoSettings.autoFetchEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                {autoSettings.autoFetchEnabled
                  ? 'Enabled: The scheduled GitHub Actions runner will ingest fresh stories at 04:00 AM IST daily.'
                  : 'Disabled: Ingestion will be skipped during scheduled cron runs until re-enabled.'}
              </p>
            </div>

            {/* Daily Story Cap */}
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-3">
              <div>
                <p className="text-xs text-[#9CA3AF]">Daily Story Limit</p>
                <h3 className="font-medium text-[#F9FAFB]">Max Drafts Per Run</h3>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={maxStoriesInput}
                  onChange={(e) => setMaxStoriesInput(Math.max(1, Math.min(25, Number(e.target.value) || 1)))}
                  className="w-24 rounded-lg border border-white/10 bg-[#090F1C] px-3 py-1.5 text-sm font-mono text-[#F9FAFB]"
                />
                <button
                  type="button"
                  disabled={savingAuto || maxStoriesInput === autoSettings.maxStoriesPerRun}
                  onClick={() => void handleSaveAutomationSettings(maxStoriesInput)}
                  className="rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {savingAuto ? 'Saving...' : 'Save Limit'}
                </button>
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                Recommended: 6–10 stories per day to maintain high editorial quality without cluttering drafts.
              </p>
            </div>

            {/* Drafts Review Queue */}
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#9CA3AF]">Drafts Waiting Review</p>
                  <h3 className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                    {stats.drafts}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('articles');
                    setStatusFilter('draft');
                  }}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
                >
                  Review Drafts Queue &rarr;
                </button>
              </div>
              <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                Automated stories wait in draft state. You can edit content, adjust categories, or click "Reject" to remove and permanently prevent re-fetching.
              </p>
            </div>
          </div>

          {/* Feed Sources Management */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111827] overflow-hidden">
            <div className="border-b border-white/[0.08] px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="font-medium text-[#F9FAFB]">Trusted Publisher Sources (RSS / Atom)</h3>
                <p className="text-xs text-[#9CA3AF]">
                  5 verified public feeds configured with tracking sanitization and source attribution.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#090F1C] text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Source / Publisher</th>
                    <th className="px-4 py-3 font-medium">Feed Endpoint</th>
                    <th className="px-4 py-3 font-medium">Primary Topic</th>
                    <th className="px-4 py-3 font-medium">Format</th>
                    <th className="px-4 py-3 text-right font-medium">Status / Toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {autoSettings.sources.map((src) => (
                    <tr key={src.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium text-[#F9FAFB] whitespace-nowrap">
                        {src.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#9CA3AF] truncate max-w-xs">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-300 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{src.url}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                      <td className="px-4 py-3 text-[#D1D5DB] whitespace-nowrap">
                        {src.defaultCategory}
                      </td>
                      <td className="px-4 py-3 text-[#9CA3AF] uppercase font-mono">
                        RSS / Atom
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeedSource(src.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            src.enabled
                              ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-white/10 text-[#9CA3AF] hover:bg-white/15'
                          }`}
                        >
                          {src.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Execution History & Logs */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111827] overflow-hidden">
            <div className="border-b border-white/[0.08] px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="font-medium text-[#F9FAFB]">Recent Automation Runs</h3>
                <p className="text-xs text-[#9CA3AF]">
                  Audit logs recorded by the GitHub Actions ingestion runner in Firestore collection `news_automation_logs`.
                </p>
              </div>
              <span className="text-xs font-mono text-[#9CA3AF]">
                {autoLogs.length} recent runs
              </span>
            </div>
            {autoLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#9CA3AF]">
                No automation logs recorded yet. Once your GitHub Actions workflow runs at 04:00 AM IST or via manual dispatch, execution logs will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] bg-[#090F1C] text-[#9CA3AF]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp (IST)</th>
                      <th className="px-4 py-3 font-medium">Trigger</th>
                      <th className="px-4 py-3 font-medium">Result</th>
                      <th className="px-4 py-3 font-medium tabular-nums">Fetched</th>
                      <th className="px-4 py-3 font-medium tabular-nums">Drafts Created</th>
                      <th className="px-4 py-3 font-medium tabular-nums">Duplicates Skipped</th>
                      <th className="px-4 py-3 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {autoLogs.map((log) => {
                      const logDate = log.startedAt instanceof Date ? log.startedAt : new Date(log.startedAt);
                      const durationMs = log.completedAt && log.startedAt ? new Date(log.completedAt).getTime() - new Date(log.startedAt).getTime() : 0;
                      return (
                        <tr key={log.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 text-[#D1D5DB] whitespace-nowrap font-mono">
                            <div>{formatKolkataDate(logDate)}</div>
                            <div className="text-[11px] text-[#6B7280]">
                              {formatKolkataTime(logDate)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF] whitespace-nowrap">
                            <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[11px]">
                              {log.triggeredBy}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                log.status === 'success'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : log.status === 'partial'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {log.status === 'success' && <CheckCircle2 className="h-3 w-3" />}
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[#D1D5DB] tabular-nums">
                            {log.storiesFetched}
                          </td>
                          <td className="px-4 py-3 font-mono text-emerald-400 font-semibold tabular-nums">
                            +{log.draftsCreated}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#9CA3AF] tabular-nums">
                            {log.duplicatesSkipped}
                          </td>
                          <td className="px-4 py-3 text-[#9CA3AF] max-w-xs truncate">
                            {log.errors && log.errors.length > 0 ? (
                              <span className="text-amber-400 truncate block">
                                {log.errors.join('; ')}
                              </span>
                            ) : (
                              <span>{durationMs}ms</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  ) : (
        /* ARTICLE EDITOR WORKSPACE */
        <form onSubmit={(e) => void handleSaveArticle(e)} className="space-y-6">
          {/* Top Sticky Action Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBackToList}
                className="rounded-lg border border-white/15 bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:bg-white/10"
              >
                &larr; All Articles
              </button>
              <h1 className="font-display text-xl font-bold text-[#F9FAFB]">
                {form.editingId ? 'Edit News Article' : 'Create News Article'}
              </h1>
              {isDirty && (
                <span className="text-xs text-amber-300 font-mono">Unsaved changes</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewArticle(editorStateToPreviewArticle(form))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#06B6D4] hover:bg-white/10"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview Layout</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={(e) => void handleSaveArticle(e, 'draft')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="submit"
                disabled={saving || duplicateSlugExists}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                <span>
                  {saving
                    ? 'Saving...'
                    : form.status === 'published'
                    ? 'Publish / Update Live'
                    : form.status === 'scheduled'
                    ? 'Save Schedule'
                    : 'Save Article'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Main Editorial Column */}
            <div className="xl:col-span-8 space-y-6">
              {/* Headline, Slug, Subtitle, Summary */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                  1. Headline &amp; Core Summary
                </h2>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Article Title (3–180 characters) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={180}
                    value={form.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateForm({
                        title: val,
                        ...(form.slugManuallyEdited ? {} : { slug: slugify(val) })
                      });
                    }}
                    placeholder="e.g. TypeScript 5.8 Introduces Faster Checked Return Branches"
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2.5 text-sm text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#D1D5DB]">
                      URL Slug (/news/slug) *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateForm({
                          slug: slugify(form.title),
                          slugManuallyEdited: false
                        })
                      }
                      className="text-[11px] text-[#06B6D4] hover:underline"
                    >
                      Generate from title
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={180}
                    value={form.slug}
                    onChange={(e) =>
                      updateForm({
                        slug: slugify(e.target.value),
                        slugManuallyEdited: true
                      })
                    }
                    placeholder="typescript-5-8-checked-return-branches"
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2 font-mono text-xs text-[#F9FAFB]"
                  />
                  {duplicateSlugExists && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Another article already uses this slug. Change the slug before saving.
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Subtitle / Deck (Optional, up to 240 chars)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={form.subtitle}
                    onChange={(e) => updateForm({ subtitle: e.target.value })}
                    placeholder="Concise editorial subheadline explaining why this matters..."
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2 text-sm text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#D1D5DB]">
                      Excerpt / Lead Summary (10–500 chars) *
                    </label>
                    <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                      {form.excerpt.length}/500
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    maxLength={500}
                    value={form.excerpt}
                    onChange={(e) => updateForm({ excerpt: e.target.value })}
                    placeholder="Two to three sentences summarizing the core development and takeaways..."
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2 text-sm text-[#F9FAFB]"
                  />
                </div>
              </section>

              {/* Featured Hero Image */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                    2. Featured Image (Optional)
                  </h2>
                  <ImageIcon className="h-4 w-4 text-[#06B6D4]" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                      Featured Image URL (https://, Google Drive link, or /assets/ path)
                    </label>
                    <input
                      type="text"
                      value={form.featuredImageUrl}
                      onChange={(e) => updateForm({ featuredImageUrl: e.target.value })}
                      placeholder="https://... or /assets/..."
                      className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                    />
                    {featuredImageError && (
                      <p className="mt-1 text-xs text-rose-300">{featuredImageError}</p>
                    )}
                  </div>

                  {validatedFeaturedPreview && (
                    <div className="sm:col-span-2 overflow-hidden rounded-lg border border-white/10 bg-[#090F1C]">
                      <img
                        src={validatedFeaturedPreview}
                        alt={form.featuredImageAlt || 'Featured preview'}
                        referrerPolicy="no-referrer"
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                      Alt Text (Accessibility &amp; SEO)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={form.featuredImageAlt}
                      onChange={(e) => updateForm({ featuredImageAlt: e.target.value })}
                      placeholder="Describe the image clearly..."
                      className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                      Image Credit / Photographer
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={form.featuredImageCredit}
                      onChange={(e) => updateForm({ featuredImageCredit: e.target.value })}
                      placeholder="e.g. Official Announcement / Photographer"
                      className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                      Caption (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      value={form.featuredImageCaption}
                      onChange={(e) => updateForm({ featuredImageCaption: e.target.value })}
                      placeholder="Brief visual caption..."
                      className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                      Image Source URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={form.featuredImageSourceUrl}
                      onChange={(e) => updateForm({ featuredImageSourceUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                    />
                  </div>
                </div>
              </section>

              {/* Structured Content Blocks Builder */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                      3. Structured Article Body ({form.content.length} blocks)
                    </h2>
                    <p className="text-xs text-[#9CA3AF]">
                      Supports inline <span className="font-mono">**bold**</span>,{' '}
                      <span className="font-mono">*italic*</span>,{' '}
                      <span className="font-mono">`code`</span>, and{' '}
                      <span className="font-mono">[link](https://...)</span> safely with zero raw
                      HTML. Estimated reading time:{' '}
                      <span className="font-mono text-[#06B6D4]">
                        {estimateReadingTime(form.excerpt, form.content)} min
                      </span>
                      .
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowProseImporter((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-[#090F1C] px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-950/40"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{showProseImporter ? 'Hide Prose Parser' : 'Paste & Auto-Format Prose'}</span>
                  </button>
                </div>

                {showProseImporter && (
                  <div className="rounded-xl border border-indigo-500/30 bg-[#090F1C] p-4 space-y-3">
                    <p className="text-xs text-[#9CA3AF]">
                      Paste Markdown-formatted article text (## Headings, ### Subheadings, - Bullet
                      lists, 1. Numbered lists, &gt; Quotes, ```code blocks```).
                    </p>
                    <textarea
                      rows={6}
                      value={proseDraft}
                      onChange={(e) => setProseDraft(e.target.value)}
                      placeholder="## Key Architecture Highlights&#10;&#10;Developers can now configure...&#10;&#10;- Faster cold starts&#10;- Lower memory overhead"
                      className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleApplyProseImport(false)}
                        className="rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                      >
                        Append Blocks
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyProseImport(true)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
                      >
                        Replace All Blocks
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {form.content.map((block, idx) => (
                    <div
                      key={block.id}
                      className="rounded-xl border border-white/[0.08] bg-[#090F1C] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                            #{idx + 1}
                          </span>
                          <select
                            value={block.type}
                            onChange={(e) => {
                              const nextType = e.target.value as NewsBlockType;
                              const patch: Partial<NewsContentBlock> = { type: nextType };
                              if (
                                (nextType === 'bullet_list' || nextType === 'numbered_list') &&
                                !block.items
                              ) {
                                patch.items = block.text
                                  ? block.text.split('\n').filter(Boolean)
                                  : [''];
                              }
                              if (nextType === 'table' && !block.headers) {
                                patch.headers = ['Column 1', 'Column 2'];
                                patch.rows = [['', '']];
                              }
                              updateBlock(idx, patch);
                            }}
                            className="rounded-md border border-white/10 bg-[#111827] px-2.5 py-1 text-xs font-medium text-[#06B6D4]"
                          >
                            {BLOCK_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.type} value={opt.type}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBlock(idx, -1)}
                            title="Move block up"
                            className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.content.length - 1}
                            onClick={() => moveBlock(idx, 1)}
                            title="Move block down"
                            className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(idx)}
                            title="Remove block"
                            className="rounded p-1 text-rose-400 hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Block-specific fields */}
                      {(block.type === 'heading' || block.type === 'subheading') && (
                        <input
                          type="text"
                          value={block.text || ''}
                          onChange={(e) => updateBlock(idx, { text: e.target.value })}
                          placeholder={
                            block.type === 'heading'
                              ? 'Section Heading (H2)...'
                              : 'Subheading (H3)...'
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm font-semibold text-[#F9FAFB]"
                        />
                      )}

                      {block.type === 'paragraph' && (
                        <textarea
                          rows={3}
                          value={block.text || ''}
                          onChange={(e) => updateBlock(idx, { text: e.target.value })}
                          placeholder="Write paragraph text..."
                          className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-[#F9FAFB]"
                        />
                      )}

                      {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                        <div>
                          <label className="block text-[11px] text-[#9CA3AF] mb-1">
                            List Items (one item per line)
                          </label>
                          <textarea
                            rows={4}
                            value={(block.items || []).join('\n')}
                            onChange={(e) =>
                              updateBlock(idx, {
                                items: e.target.value.split('\n')
                              })
                            }
                            placeholder="First key point&#10;Second key point"
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-[#F9FAFB]"
                          />
                        </div>
                      )}

                      {block.type === 'quote' && (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={block.text || ''}
                            onChange={(e) => updateBlock(idx, { text: e.target.value })}
                            placeholder="Quoted statement..."
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.credit || ''}
                            onChange={(e) => updateBlock(idx, { credit: e.target.value })}
                            placeholder="Attribution / Speaker (optional)"
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                        </div>
                      )}

                      {block.type === 'code' && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={block.language || ''}
                            onChange={(e) => updateBlock(idx, { language: e.target.value })}
                            placeholder="Language (e.g. typescript, python, bash)"
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 font-mono text-xs text-[#06B6D4]"
                          />
                          <textarea
                            rows={5}
                            value={block.text || ''}
                            onChange={(e) => updateBlock(idx, { text: e.target.value })}
                            placeholder="Paste code snippet..."
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                          />
                        </div>
                      )}

                      {block.type === 'callout' && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={block.title || ''}
                            onChange={(e) => updateBlock(idx, { title: e.target.value })}
                            placeholder="Callout Title (e.g. Key Note)"
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-[#F9FAFB]"
                          />
                          <textarea
                            rows={3}
                            value={block.text || ''}
                            onChange={(e) => updateBlock(idx, { text: e.target.value })}
                            placeholder="Callout details..."
                            className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-[#F9FAFB]"
                          />
                        </div>
                      )}

                      {block.type === 'table' && (
                        <div className="space-y-2">
                          <div>
                            <label className="block text-[11px] text-[#9CA3AF] mb-1">
                              Headers (separate columns with | )
                            </label>
                            <input
                              type="text"
                              value={(block.headers || []).join(' | ')}
                              onChange={(e) =>
                                updateBlock(idx, {
                                  headers: e.target.value.split('|').map((s) => s.trim())
                                })
                              }
                              placeholder="Feature | Before | After"
                              className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 font-mono text-xs text-[#F9FAFB]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#9CA3AF] mb-1">
                              Rows (one row per line, separate columns with | )
                            </label>
                            <textarea
                              rows={4}
                              value={(block.rows || []).map((r) => r.join(' | ')).join('\n')}
                              onChange={(e) =>
                                updateBlock(idx, {
                                  rows: e.target.value
                                    .split('\n')
                                    .filter((line) => line.trim() !== '')
                                    .map((line) => line.split('|').map((c) => c.trim()))
                                })
                              }
                              placeholder="Cold Start | 420ms | 140ms&#10;Bundle Size | 120KB | 84KB"
                              className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                            />
                          </div>
                        </div>
                      )}

                      {block.type === 'image' && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={block.url || ''}
                            onChange={(e) => updateBlock(idx, { url: e.target.value })}
                            placeholder="Image URL (https://... or /assets/...)"
                            className="sm:col-span-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.alt || ''}
                            onChange={(e) => updateBlock(idx, { alt: e.target.value })}
                            placeholder="Alt text"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.credit || ''}
                            onChange={(e) => updateBlock(idx, { credit: e.target.value })}
                            placeholder="Image credit"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.caption || ''}
                            onChange={(e) => updateBlock(idx, { caption: e.target.value })}
                            placeholder="Caption"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="url"
                            value={block.sourceUrl || ''}
                            onChange={(e) => updateBlock(idx, { sourceUrl: e.target.value })}
                            placeholder="Source URL (https://...)"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                        </div>
                      )}

                      {block.type === 'video' && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="url"
                            value={block.sourceUrl || block.url || ''}
                            onChange={(e) =>
                              updateBlock(idx, { url: e.target.value, sourceUrl: e.target.value })
                            }
                            placeholder="YouTube, YouTube Shorts, or Vimeo HTTPS URL"
                            className="sm:col-span-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.title || ''}
                            onChange={(e) => updateBlock(idx, { title: e.target.value })}
                            placeholder="Video title"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                          <input
                            type="text"
                            value={block.caption || ''}
                            onChange={(e) => updateBlock(idx, { caption: e.target.value })}
                            placeholder="Video caption"
                            className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Block Buttons */}
                <div className="pt-2 border-t border-white/[0.08]">
                  <p className="text-xs font-medium text-[#9CA3AF] mb-2">Add Content Block:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOCK_TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.type}
                        type="button"
                        onClick={() => addBlock(opt.type)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090F1C] px-2.5 py-1.5 text-xs font-medium text-[#D1D5DB] hover:border-[#6366F1]/50 hover:text-white transition-colors"
                      >
                        <FilePlus2 className="h-3 w-3 text-[#06B6D4]" />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Additional Images Gallery Builder */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                      4. Additional Images Gallery ({form.images.length})
                    </h2>
                    <p className="text-xs text-[#9CA3AF]">
                      Add supporting diagrams, screenshots, or product visuals with attribution.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateForm({
                        images: [
                          ...form.images,
                          {
                            url: '',
                            alt: '',
                            caption: '',
                            credit: '',
                            sourceUrl: '',
                            order: form.images.length
                          }
                        ]
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Image</span>
                  </button>
                </div>

                {form.images.map((img, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/[0.08] bg-[#090F1C] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <div className="sm:col-span-2 flex items-center justify-between">
                      <span className="text-xs font-mono text-[#06B6D4]">Image #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateForm({
                            images: form.images.filter((_, i) => i !== idx)
                          })
                        }
                        className="text-xs text-rose-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={img.url}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, url: e.target.value };
                        updateForm({ images: next });
                      }}
                      placeholder="https://... or Google Drive /assets/ URL"
                      className="sm:col-span-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="text"
                      value={img.alt}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, alt: e.target.value };
                        updateForm({ images: next });
                      }}
                      placeholder="Alt text"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="text"
                      value={img.credit}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, credit: e.target.value };
                        updateForm({ images: next });
                      }}
                      placeholder="Image credit"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="text"
                      value={img.caption}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, caption: e.target.value };
                        updateForm({ images: next });
                      }}
                      placeholder="Caption"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="url"
                      value={img.sourceUrl}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, sourceUrl: e.target.value };
                        updateForm({ images: next });
                      }}
                      placeholder="Source URL (https://...)"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                  </div>
                ))}
              </section>

              {/* Trusted Video Links Builder */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                      5. Trusted Embedded Videos ({form.videos.length})
                    </h2>
                    <p className="text-xs text-[#9CA3AF]">
                      Paste YouTube, YouTube Shorts, or Vimeo HTTPS links (no raw &lt;iframe&gt;
                      HTML allowed).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateForm({
                        videos: [
                          ...form.videos,
                          { url: '', title: '', description: '', thumbnailUrl: '', sourceUrl: '' }
                        ]
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
                  >
                    <VideoIcon className="h-3.5 w-3.5" />
                    <span>Add Video</span>
                  </button>
                </div>

                {form.videos.map((vid, idx) => {
                  let checkMsg = '';
                  let checkOk = false;
                  if (vid.url.trim()) {
                    try {
                      const res = validateTrustedVideoUrl(vid.url);
                      checkOk = true;
                      checkMsg = `Verified ${res.provider.replace('_', ' ')} embed: ${res.embedUrl}`;
                    } catch (err) {
                      checkMsg = err instanceof Error ? err.message : 'Invalid video URL';
                    }
                  }

                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-white/[0.08] bg-[#090F1C] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      <div className="sm:col-span-2 flex items-center justify-between">
                        <span className="text-xs font-mono text-indigo-300">Video #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateForm({
                              videos: form.videos.filter((_, i) => i !== idx)
                            })
                          }
                          className="text-xs text-rose-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="url"
                          value={vid.url}
                          onChange={(e) => {
                            const next = [...form.videos];
                            next[idx] = { ...vid, url: e.target.value };
                            updateForm({ videos: next });
                          }}
                          placeholder="https://www.youtube.com/watch?v=... or /shorts/... or vimeo.com/..."
                          className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                        />
                        {checkMsg && (
                          <p
                            className={`mt-1 text-[11px] ${
                              checkOk ? 'text-[#10B981]' : 'text-rose-300'
                            }`}
                          >
                            {checkMsg}
                          </p>
                        )}
                      </div>
                      <input
                        type="text"
                        value={vid.title}
                        onChange={(e) => {
                          const next = [...form.videos];
                          next[idx] = { ...vid, title: e.target.value };
                          updateForm({ videos: next });
                        }}
                        placeholder="Video title"
                        className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                      />
                      <input
                        type="url"
                        value={vid.sourceUrl}
                        onChange={(e) => {
                          const next = [...form.videos];
                          next[idx] = { ...vid, sourceUrl: e.target.value };
                          updateForm({ videos: next });
                        }}
                        placeholder="Source channel/article link (optional)"
                        className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                      />
                      <input
                        type="text"
                        value={vid.description}
                        onChange={(e) => {
                          const next = [...form.videos];
                          next[idx] = { ...vid, description: e.target.value };
                          updateForm({ videos: next });
                        }}
                        placeholder="Brief video description"
                        className="sm:col-span-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                      />
                    </div>
                  );
                })}
              </section>

              {/* Categorized Sources & References Builder */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                      6. Sources &amp; References ({form.sources.length})
                    </h2>
                    <p className="text-xs text-[#9CA3AF]">
                      Cite primary sources, official announcements, image credits, or video
                      references transparently.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateForm({
                        sources: [
                          ...form.sources,
                          {
                            name: '',
                            title: '',
                            url: '',
                            publishedDate: '',
                            role: 'original_source'
                          }
                        ]
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Add Source</span>
                  </button>
                </div>

                {form.sources.map((src, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/[0.08] bg-[#090F1C] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <div className="sm:col-span-2 flex items-center justify-between">
                      <span className="text-xs font-mono text-[#06B6D4]">Source #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateForm({
                            sources: form.sources.filter((_, i) => i !== idx)
                          })
                        }
                        className="text-xs text-rose-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={src.name}
                      onChange={(e) => {
                        const next = [...form.sources];
                        next[idx] = { ...src, name: e.target.value };
                        updateForm({ sources: next });
                      }}
                      placeholder="Publication / Organization Name *"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <select
                      value={src.role}
                      onChange={(e) => {
                        const next = [...form.sources];
                        next[idx] = { ...src, role: e.target.value as NewsSourceRole };
                        updateForm({ sources: next });
                      }}
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    >
                      <option value="original_source">Original Source</option>
                      <option value="additional_reference">Additional Reference</option>
                      <option value="image_credit">Image Credit</option>
                      <option value="video_source">Video Source</option>
                    </select>
                    <input
                      type="text"
                      value={src.title}
                      onChange={(e) => {
                        const next = [...form.sources];
                        next[idx] = { ...src, title: e.target.value };
                        updateForm({ sources: next });
                      }}
                      placeholder="Referenced Page / Release Title"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="text"
                      value={src.publishedDate}
                      onChange={(e) => {
                        const next = [...form.sources];
                        next[idx] = { ...src, publishedDate: e.target.value };
                        updateForm({ sources: next });
                      }}
                      placeholder="Source date (e.g. Nov 2026)"
                      className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs text-[#F9FAFB]"
                    />
                    <input
                      type="url"
                      value={src.url}
                      onChange={(e) => {
                        const next = [...form.sources];
                        next[idx] = { ...src, url: e.target.value };
                        updateForm({ sources: next });
                      }}
                      placeholder="Source URL (https://...) *"
                      className="sm:col-span-2 rounded-lg border border-white/10 bg-[#111827] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                    />
                  </div>
                ))}
              </section>
            </div>

            {/* Sidebar Settings Column */}
            <aside className="xl:col-span-4 space-y-6">
              {/* Publication & Scheduling Card */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                  Publishing &amp; IST Schedule
                </h2>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Publication Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => updateForm({ status: e.target.value as NewsStatus })}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                  >
                    <option value="draft">Draft (Hidden)</option>
                    <option value="published">Published (Live on /news)</option>
                    <option value="scheduled">Scheduled (Hold for manual publish)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => updateForm({ category: e.target.value as NewsCategory })}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                  >
                    {NEWS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">Author *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.author}
                    onChange={(e) => updateForm({ author: e.target.value })}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-sm text-[#F9FAFB]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-sm text-[#D1D5DB] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => updateForm({ isFeatured: e.target.checked })}
                    className="h-4 w-4 accent-[#6366F1]"
                  />
                  <span>Feature this story on /news</span>
                </label>

                {form.status === 'published' && (
                  <div className="rounded-lg border border-white/[0.08] bg-[#090F1C] p-3 space-y-2">
                    <p className="text-xs font-medium text-[#D1D5DB]">
                      Publish Date &amp; Time (Asia/Kolkata IST)
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      Leave blank to stamp automatically with current server time.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={form.publishedDateStr}
                        onChange={(e) => updateForm({ publishedDateStr: e.target.value })}
                        className="rounded-lg border border-white/10 bg-[#111827] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                      />
                      <input
                        type="time"
                        value={form.publishedTimeStr}
                        onChange={(e) => updateForm({ publishedTimeStr: e.target.value })}
                        className="rounded-lg border border-white/10 bg-[#111827] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                      />
                    </div>
                  </div>
                )}

                {form.status === 'scheduled' && (
                  <div className="rounded-lg border border-cyan-500/30 bg-[#090F1C] p-3 space-y-2">
                    <p className="text-xs font-medium text-[#06B6D4]">
                      Target Release Date &amp; Time (Asia/Kolkata IST) *
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        required
                        value={form.scheduledDateStr}
                        onChange={(e) => updateForm({ scheduledDateStr: e.target.value })}
                        className="rounded-lg border border-white/10 bg-[#111827] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                      />
                      <input
                        type="time"
                        required
                        value={form.scheduledTimeStr}
                        onChange={(e) => updateForm({ scheduledTimeStr: e.target.value })}
                        className="rounded-lg border border-white/10 bg-[#111827] px-2.5 py-1.5 text-xs text-[#F9FAFB]"
                      />
                    </div>
                    <p className="text-[11px] text-[#9CA3AF]">
                      Scheduled stories remain hidden until manually published (static site mode).
                    </p>
                  </div>
                )}
              </section>

              {/* SEO Metadata Card */}
              <section className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#F9FAFB]">
                  Search &amp; Social SEO
                </h2>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Custom SEO Title (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={form.seoTitle}
                    onChange={(e) => updateForm({ seoTitle: e.target.value })}
                    placeholder={form.title || 'Defaults to article title'}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-xs text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Custom Meta Description (Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={320}
                    value={form.seoDescription}
                    onChange={(e) => updateForm({ seoDescription: e.target.value })}
                    placeholder={form.excerpt || 'Defaults to article excerpt'}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-xs text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Canonical URL Override (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={form.seoCanonicalUrl}
                    onChange={(e) => updateForm({ seoCanonicalUrl: e.target.value })}
                    placeholder={`https://fartiyal821.github.io/news/${form.slug || 'article-slug'}`}
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 font-mono text-xs text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Social Share Image URL Override (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={600}
                    value={form.seoSocialImage}
                    onChange={(e) => updateForm({ seoSocialImage: e.target.value })}
                    placeholder="Defaults to featured image"
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-xs text-[#F9FAFB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Keywords / Search Tags (comma-separated, optional)
                  </label>
                  <input
                    type="text"
                    maxLength={400}
                    value={form.keywordsText}
                    onChange={(e) => updateForm({ keywordsText: e.target.value })}
                    placeholder="typescript, compiler, benchmarks, web-dev"
                    className="w-full rounded-lg border border-white/10 bg-[#090F1C] px-3 py-2 text-xs text-[#F9FAFB]"
                  />
                </div>

                {/* Live Search Snippet Preview */}
                <div className="rounded-lg border border-white/[0.08] bg-[#090F1C] p-3.5 space-y-1">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
                    Search Result Preview
                  </p>
                  <p className="text-[11px] font-mono text-[#10B981] truncate">
                    https://fartiyal821.github.io/news/{form.slug || 'article-slug'}
                  </p>
                  <p className="text-sm font-semibold text-indigo-300 line-clamp-1">
                    {form.seoTitle || form.title || 'Article Headline'} &ndash; Short Study News
                  </p>
                  <p className="text-xs text-[#9CA3AF] line-clamp-2">
                    {form.seoDescription ||
                      form.excerpt ||
                      'Article meta description preview will appear here.'}
                  </p>
                </div>

                {/* Editorial Quality Checklist */}
                <div className="rounded-lg border border-white/[0.08] bg-[#090F1C] p-3.5 space-y-2">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#06B6D4]">
                    Editorial Quality Checklist
                  </p>
                  <ul className="space-y-1 text-xs text-[#9CA3AF]">
                    <li className={form.excerpt.trim().length >= 50 ? 'text-[#10B981]' : ''}>
                      {form.excerpt.trim().length >= 50 ? '✓' : '○'} Clear lead summary (what happened &amp; why it matters)
                    </li>
                    <li
                      className={
                        form.content.some((b) => b.type === 'heading' || b.type === 'bullet_list')
                          ? 'text-[#10B981]'
                          : ''
                      }
                    >
                      {form.content.some((b) => b.type === 'heading' || b.type === 'bullet_list')
                        ? '✓'
                        : '○'}{' '}
                      Structured sections (headings / key takeaways)
                    </li>
                    <li className={form.sources.some((s) => s.url.trim()) ? 'text-[#10B981]' : ''}>
                      {form.sources.some((s) => s.url.trim()) ? '✓' : '○'} Primary verification source cited
                    </li>
                    <li
                      className={
                        !form.featuredImageUrl.trim() || form.featuredImageAlt.trim().length >= 8
                          ? 'text-[#10B981]'
                          : 'text-amber-300'
                      }
                    >
                      {!form.featuredImageUrl.trim() || form.featuredImageAlt.trim().length >= 8
                        ? '✓'
                        : '!'}{' '}
                      Featured image alt text provided
                    </li>
                  </ul>
                </div>
              </section>
            </aside>
          </div>
        </form>
      )}

      {/* Article Preview Modal */}
      {previewArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="News Article Preview"
          className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div className="mx-auto max-w-5xl rounded-2xl border border-white/15 bg-[#030712] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.08] bg-[#090F1C]/95 px-5 py-3.5 backdrop-blur-md rounded-t-2xl">
              <div className="text-xs text-[#9CA3AF]">
                <span className="font-semibold text-[#06B6D4]">Article Preview</span> &middot;{' '}
                <span className="font-mono">/news/{previewArticle.slug}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close Preview</span>
              </button>
            </div>
            <div className="px-5 py-8 sm:px-8 sm:py-10">
              <NewsArticleRenderer article={previewArticle} isPreview />
            </div>
          </div>
        </div>
      )}

      {/* GitHub Actions & Secret Setup Modal */}
      {showRunGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daily News Automation Setup Guide"
          className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div className="mx-auto max-w-2xl rounded-2xl border border-white/15 bg-[#030712] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F9FAFB]">
                  Daily Tech News Automation Guide
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  How GitHub Actions runs the daily ingestion engine safely.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRunGuideModal(false)}
                className="rounded-lg border border-white/15 p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-[#D1D5DB] leading-relaxed">
              <div className="rounded-lg border border-indigo-500/20 bg-indigo-950/20 p-3.5 space-y-1.5">
                <p className="font-semibold text-indigo-300">1. GitHub Actions Schedule</p>
                <p className="text-[#9CA3AF]">
                  The workflow <code className="text-white bg-black/40 px-1 py-0.5 rounded">.github/workflows/daily-tech-news.yml</code> is configured to run daily at <strong className="text-white">04:00 AM IST</strong> (which corresponds to <strong className="text-white">22:30 UTC</strong> via <code className="text-white bg-black/40 px-1 py-0.5 rounded">30 22 * * *</code>).
                </p>
              </div>

              <div className="rounded-lg border border-amber-500/20 bg-amber-950/20 p-3.5 space-y-1.5">
                <p className="font-semibold text-amber-300">2. Required GitHub Repository Secret</p>
                <p className="text-[#9CA3AF]">
                  To allow the GitHub Actions runner to write drafts into Firestore securely without exposing any secrets in the frontend bundle:
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-[#9CA3AF]">
                  <li>Go to your GitHub repository &rarr; <strong>Settings</strong> &rarr; <strong>Secrets and variables</strong> &rarr; <strong>Actions</strong>.</li>
                  <li>Click <strong>New repository secret</strong>.</li>
                  <li>Name: <code className="text-amber-200 font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code></li>
                  <li>Value: Paste the entire JSON service account key downloaded from Firebase Console (Project Settings &rarr; Service Accounts &rarr; Generate New Private Key).</li>
                </ol>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-3.5 space-y-1.5">
                <p className="font-semibold text-emerald-300">3. Triggering a Manual Run Immediately</p>
                <p className="text-[#9CA3AF]">
                  You do not have to wait for 04:00 AM IST to test:
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-[#9CA3AF]">
                  <li>In GitHub, click the <strong>Actions</strong> tab.</li>
                  <li>Select <strong>Daily Tech News Automation</strong> on the left.</li>
                  <li>Click <strong>Run workflow</strong> dropdown.</li>
                  <li>(Optional) Leave <em>dry_run</em> unchecked to create drafts, or check it to test without saving.</li>
                  <li>Click <strong>Run workflow</strong>.</li>
                </ol>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#090F1C] p-3.5 space-y-1.5">
                <p className="font-semibold text-[#F9FAFB]">4. Anti-Duplicate &amp; Rejection Protection</p>
                <p className="text-[#9CA3AF]">
                  Every ingested story has its canonical URL and headline hashed via SHA-256. If you reject or delete a draft in this Admin Panel, the hash is marked as <code className="text-white">rejected</code> or <code className="text-white">deleted</code> in Firestore. Subsequent runs will permanently skip that story so you never see unwanted news repeatedly.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowRunGuideModal(false)}
                className="rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
