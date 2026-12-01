import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Play,
  Share2,
  Video as VideoIcon
} from 'lucide-react';
import {
  expandNewsContentBlock,
  formatKolkataDate,
  formatKolkataLongDate,
  formatKolkataTime
} from '../../lib/newsFormat';
import { isSafeRenderableHref } from '../../lib/newsMedia';
import {
  resolvePublicAssetUrl,
  toCanonicalSiteUrl,
  type NewsArticle,
  type NewsContentBlock,
  type NewsSourceItem,
  type NewsSourceRole,
  type NewsVideoItem
} from '../../types';
import { NewsCard } from './NewsCard';

interface NewsArticleRendererProps {
  article: NewsArticle;
  relatedArticles?: NewsArticle[];
  isPreview?: boolean;
}

const SOURCE_ROLE_LABELS: Record<NewsSourceRole, string> = {
  original_source: 'Original Source',
  additional_reference: 'Additional Reference',
  image_credit: 'Image Credit',
  video_source: 'Video Source'
};

const KNOWN_PUBLISHER_NAMES: Record<string, string> = {
  'thehackernews.com': 'The Hacker News',
  'techcrunch.com': 'TechCrunch',
  'theverge.com': 'The Verge',
  'arstechnica.com': 'Ars Technica',
  'wired.com': 'Wired',
  'engadget.com': 'Engadget'
};

function resolveEffectiveSourceAttribution(article: NewsArticle): {
  effectiveSourceUrl: string;
  effectivePublisher: string;
} {
  const candidates = [article.sourceUrl, article.featuredImage.sourceUrl];
  let effectiveSourceUrl = '';
  for (const candidate of candidates) {
    if (!candidate || !isSafeRenderableHref(candidate)) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.hostname.toLowerCase() !== 'fartiyal821.github.io') {
        effectiveSourceUrl = candidate;
        break;
      }
    } catch {
      // ignore invalid URL
    }
  }

  let effectivePublisher = (article.publisher || '').trim();
  if (!effectivePublisher && effectiveSourceUrl) {
    try {
      const host = new URL(effectiveSourceUrl).hostname.toLowerCase().replace(/^www\./, '');
      effectivePublisher = KNOWN_PUBLISHER_NAMES[host] || host;
    } catch {
      effectivePublisher = '';
    }
  }

  return { effectiveSourceUrl, effectivePublisher };
}

/**
 * Safely renders inline formatting (**bold**, *italic*, `code`, [label](https://...))
 * using pure React nodes with zero raw HTML injection.
 */
function renderInlineText(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('[') && token.includes('](') && token.endsWith(')')) {
      const splitIdx = token.indexOf('](');
      const label = token.slice(1, splitIdx);
      const url = token.slice(splitIdx + 2, -1).trim();
      if (isSafeRenderableHref(url)) {
        nodes.push(
          <a
            key={`lnk-${keyIdx++}`}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#06B6D4] underline underline-offset-4 hover:text-cyan-200 transition-colors break-words"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    } else if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#F9FAFB]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded border border-white/10 bg-[#090F1C] px-1.5 py-0.5 font-mono text-[0.875em] text-cyan-200 break-words"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic text-[#E5E7EB]">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
}

function CodeBlockView({ text, language }: { text: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-white/[0.1] bg-[#090F1C]">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#111827] px-4 py-2 text-xs text-[#9CA3AF]">
        <span className="font-mono uppercase tracking-wider text-[#06B6D4]">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-[#D1D5DB] hover:bg-white/10 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs sm:text-sm leading-relaxed text-[#E5E7EB]">
        <code>{text}</code>
      </pre>
    </div>
  );
}

function SafeVideoPlayerCard({
  embedUrl,
  title,
  description,
  thumbnailUrl,
  sourceUrl,
  provider
}: {
  embedUrl: string;
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  sourceUrl?: string;
  provider?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const safeEmbed = isSafeRenderableHref(embedUrl) ? embedUrl : '';
  const safeThumb = thumbnailUrl ? resolvePublicAssetUrl(thumbnailUrl) : '';
  const safeSource = sourceUrl && isSafeRenderableHref(sourceUrl) ? sourceUrl : '';

  if (!safeEmbed) return null;

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111827]">
      <div className="relative aspect-video w-full bg-[#030712]">
        {loaded ? (
          <iframe
            src={safeEmbed}
            title={title || 'Embedded video'}
            className="absolute inset-0 h-full w-full border-0"
            allow="encrypted-media; picture-in-picture; web-share"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="group relative flex h-full w-full items-center justify-center overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
            aria-label={`Load video player${title ? `: ${title}` : ''}`}
          >
            {safeThumb ? (
              <img
                src={safeThumb}
                alt={title || 'Video thumbnail'}
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-75 transition-opacity group-hover:opacity-90"
              />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.2),#090F1C_75%)]" />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <span className="relative z-10 inline-flex items-center gap-2.5 rounded-lg border border-white/20 bg-[#030712]/90 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform group-hover:scale-105">
              <Play className="h-4 w-4 fill-current text-[#06B6D4]" />
              <span>Load Video Player</span>
            </span>
          </button>
        )}
      </div>

      {(title || description || safeSource) && (
        <figcaption className="border-t border-white/[0.06] px-4 py-3 text-xs text-[#9CA3AF] space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {title && (
              <span className="font-display text-sm font-semibold text-[#F9FAFB]">{title}</span>
            )}
            {provider && (
              <span className="font-mono uppercase text-[11px] text-[#06B6D4]">
                {provider.replace('_', ' ')}
              </span>
            )}
          </div>
          {description && <p className="text-xs leading-relaxed text-[#9CA3AF]">{description}</p>}
          {safeSource && (
            <p className="pt-0.5">
              <a
                href={safeSource}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#06B6D4] hover:underline"
              >
                <span>Open original video source</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </p>
          )}
        </figcaption>
      )}
    </figure>
  );
}

function ArticleContentBlockView({ block }: { block: NewsContentBlock }) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 className="mt-10 mb-4 font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-[1.65rem] text-balance">
          {block.text}
        </h2>
      );

    case 'subheading':
      return (
        <h3 className="mt-7 mb-3 font-display text-xl font-semibold text-[#F9FAFB] text-balance">
          {block.text}
        </h3>
      );

    case 'paragraph':
      return (
        <p className="my-5 text-base sm:text-[1.0625rem] leading-[1.75] text-[#D1D5DB]">
          {renderInlineText(block.text || '')}
        </p>
      );

    case 'bullet_list':
      return (
        <ul className="my-5 space-y-2.5 pl-5 list-disc text-base sm:text-[1.0625rem] leading-[1.7] text-[#D1D5DB] marker:text-[#06B6D4]">
          {(block.items || []).map((item, idx) => (
            <li key={idx}>{renderInlineText(item)}</li>
          ))}
        </ul>
      );

    case 'numbered_list':
      return (
        <ol className="my-5 space-y-2.5 pl-5 list-decimal text-base sm:text-[1.0625rem] leading-[1.7] text-[#D1D5DB] marker:text-indigo-400 marker:font-mono">
          {(block.items || []).map((item, idx) => (
            <li key={idx}>{renderInlineText(item)}</li>
          ))}
        </ol>
      );

    case 'quote':
      return (
        <blockquote className="my-7 border-y border-white/[0.12] py-5 px-2 text-lg font-medium leading-relaxed text-[#F9FAFB]">
          <p>&ldquo;{renderInlineText(block.text || '')}&rdquo;</p>
          {block.credit && (
            <footer className="mt-2 text-xs font-normal text-[#9CA3AF]">
              &mdash; {block.credit}
            </footer>
          )}
        </blockquote>
      );

    case 'code':
      return <CodeBlockView text={block.text || ''} language={block.language} />;

    case 'callout':
      return (
        <aside className="my-6 rounded-xl border border-indigo-500/25 bg-[#090F1C] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#06B6D4]">
            <Info className="h-4 w-4 shrink-0" />
            <span>{block.title || 'Key Note'}</span>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-[#D1D5DB]">
            {renderInlineText(block.text || '')}
          </p>
        </aside>
      );

    case 'table':
      return (
        <div className="my-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090F1C]">
          <table className="w-full text-left text-sm">
            {block.headers && block.headers.length > 0 && (
              <thead className="border-b border-white/[0.08] bg-[#111827] text-xs font-semibold text-[#F9FAFB]">
                <tr>
                  {block.headers.map((h, i) => (
                    <th key={i} className="px-4 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-white/[0.06] text-[#D1D5DB]">
              {(block.rows || []).map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-white/[0.02]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-3 align-top">
                      {renderInlineText(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'image': {
      const imgUrl = block.url ? resolvePublicAssetUrl(block.url) : '';
      if (!imgUrl) return null;
      const safeSource = block.sourceUrl && isSafeRenderableHref(block.sourceUrl) ? block.sourceUrl : '';
      return (
        <figure className="my-7 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111827]">
          <img
            src={imgUrl}
            alt={block.alt || block.caption || 'Article figure'}
            width={1200}
            height={675}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full max-h-[520px] object-cover bg-[#090F1C]"
          />
          {(block.caption || block.credit || safeSource) && (
            <figcaption className="border-t border-white/[0.06] px-4 py-3 text-xs text-[#9CA3AF] flex flex-wrap items-center justify-between gap-2">
              <span>{block.caption}</span>
              <span className="flex items-center gap-2 text-[#9CA3AF]">
                {block.credit && <span>Credit: {block.credit}</span>}
                {safeSource && (
                  <a
                    href={safeSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#06B6D4] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Source</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </span>
            </figcaption>
          )}
        </figure>
      );
    }

    case 'video':
      return (
        <SafeVideoPlayerCard
          embedUrl={block.url || ''}
          title={block.title}
          description={block.caption}
          sourceUrl={block.sourceUrl}
        />
      );

    default:
      return null;
  }
}

export function NewsArticleRenderer({
  article,
  relatedArticles = [],
  isPreview = false
}: NewsArticleRendererProps) {
  const [linkCopied, setLinkCopied] = useState(false);

  const primaryDate = article.publishedAt || article.scheduledAt || article.updatedAt || article.createdAt;
  const pubDateLong = formatKolkataLongDate(primaryDate);
  const pubTimeIst = formatKolkataTime(primaryDate);
  const showUpdatedDate =
    article.publishedAt &&
    article.updatedAt &&
    article.updatedAt.getTime() - article.publishedAt.getTime() > 5 * 60 * 1000;

  const featuredImgUrl = article.featuredImage.url
    ? resolvePublicAssetUrl(article.featuredImage.url)
    : '';
  const featuredImgSource =
    article.featuredImage.sourceUrl && isSafeRenderableHref(article.featuredImage.sourceUrl)
      ? article.featuredImage.sourceUrl
      : '';

  const canonicalShareUrl = toCanonicalSiteUrl(`/news/${article.slug}`);
  const expandedContentBlocks = article.content.flatMap((block) => expandNewsContentBlock(block));
  const { effectiveSourceUrl, effectivePublisher } = resolveEffectiveSourceAttribution(article);
  const displayedSources: NewsSourceItem[] =
    article.sources.length > 0
      ? article.sources
      : effectiveSourceUrl
      ? [
          {
            name: effectivePublisher || 'Original Reporting',
            title: article.title,
            url: effectiveSourceUrl,
            publishedDate: primaryDate ? formatKolkataDate(primaryDate) : '',
            role: 'original_source'
          }
        ]
      : [];

  const handleCopyArticleUrl = () => {
    const shareTarget =
      typeof window !== 'undefined' && !isPreview ? window.location.href : canonicalShareUrl;
    void navigator.clipboard.writeText(shareTarget).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    });
  };

  const additionalImagesCount = article.images.length;
  const galleryGridClass =
    additionalImagesCount <= 1
      ? 'grid-cols-1'
      : additionalImagesCount === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <article className="mx-auto max-w-4xl">
      {/* Article Header */}
      <header className="space-y-4 border-b border-white/[0.08] pb-8">
        {/* Top-left Publication Date & Time (Asia/Kolkata IST) + Category (zero pill badges) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-medium text-[#9CA3AF] tabular-nums">
          {primaryDate && (
            <time dateTime={primaryDate.toISOString()} className="text-[#E5E7EB]">
              {pubDateLong} &middot; {pubTimeIst}
            </time>
          )}
          <span aria-hidden="true">&middot;</span>
          <span className="text-[#06B6D4]">{article.category}</span>
          {article.isFeatured && (
            <>
              <span aria-hidden="true">&middot;</span>
              <span className="text-indigo-300">Featured</span>
            </>
          )}
          <span aria-hidden="true">&middot;</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" />
            <span>{article.readingTimeMinutes} min read</span>
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F9FAFB] sm:text-4xl lg:text-[2.65rem] leading-[1.15] text-balance">
          {article.title}
        </h1>

        {article.subtitle && (
          <p className="text-lg sm:text-xl leading-relaxed text-[#9CA3AF] text-balance">
            {article.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs sm:text-sm text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              By <span className="font-medium text-[#F9FAFB]">{article.author}</span>
            </span>
            {showUpdatedDate && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">
                  Updated {formatKolkataDate(article.updatedAt)} ({formatKolkataTime(article.updatedAt)})
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyArticleUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090F1C] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:border-white/25 hover:text-white transition-colors"
          >
            {linkCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Featured Hero Image */}
      {featuredImgUrl && (
        <figure className="mt-8 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111827]">
          <img
            src={featuredImgUrl}
            alt={article.featuredImage.alt || article.title}
            width={1200}
            height={675}
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="aspect-[16/9] w-full max-h-[540px] object-cover bg-[#090F1C]"
          />
          {(article.featuredImage.caption ||
            article.featuredImage.credit ||
            featuredImgSource) && (
            <figcaption className="border-t border-white/[0.06] px-4 py-3 text-xs text-[#9CA3AF] flex flex-wrap items-center justify-between gap-2">
              <span>{article.featuredImage.caption}</span>
              <span className="flex flex-wrap items-center gap-2">
                {article.featuredImage.credit && (
                  <span>Credit: {article.featuredImage.credit}</span>
                )}
                {featuredImgSource && (
                  <a
                    href={featuredImgSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#06B6D4] hover:underline"
                  >
                    <span>Source</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </span>
            </figcaption>
          )}
        </figure>
      )}

      {/* Article Body Content (Optimal editorial reading column) */}
      <div className="mx-auto mt-8 max-w-[70ch] min-w-0 break-words">
        {/* Lead Summary */}
        <p className="text-lg leading-[1.7] font-medium text-[#E5E7EB] border-b border-white/[0.08] pb-6 mb-6">
          {article.excerpt}
        </p>

        {/* Editorial Source Attribution Notice */}
        {(effectivePublisher || article.isAutomated || effectiveSourceUrl) && (
          <aside
            aria-label="Editorial source attribution"
            className="mb-8 rounded-xl border border-cyan-500/25 bg-cyan-950/15 p-4 sm:p-5 text-xs sm:text-sm text-[#D1D5DB] space-y-1.5"
          >
            <div className="flex items-center gap-2 font-semibold text-[#06B6D4]">
              <Info className="h-4 w-4 shrink-0" />
              <span>Editorial Summary &amp; Source Attribution</span>
            </div>
            <p className="leading-relaxed">
              This report is an editorial summary of technical developments originally reported by{' '}
              <strong className="text-white">{effectivePublisher || 'industry publishers'}</strong>.
              {effectiveSourceUrl && (
                <>
                  {' '}
                  <a
                    href={effectiveSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#06B6D4] underline underline-offset-4 hover:text-cyan-200 transition-colors"
                  >
                    <span>Read original reporting</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </>
              )}
            </p>
          </aside>
        )}

        {expandedContentBlocks.length > 0 ? (
          expandedContentBlocks.map((block) => (
            <ArticleContentBlockView key={block.id} block={block} />
          ))
        ) : (
          <p className="text-sm text-[#9CA3AF] italic">
            Full article body has not been added yet.
          </p>
        )}
      </div>

      {/* Additional Images Gallery */}
      {article.images.length > 0 && (
        <section
          aria-label="Article image gallery"
          className="mt-12 border-t border-white/[0.08] pt-8 space-y-5"
        >
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#06B6D4]" />
            <h2 className="font-display text-lg font-bold text-[#F9FAFB]">Visual Gallery</h2>
          </div>

          <div className={`grid gap-5 ${galleryGridClass}`}>
            {article.images.map((img, idx) => {
              const imgUrl = resolvePublicAssetUrl(img.url);
              const safeSrc = img.sourceUrl && isSafeRenderableHref(img.sourceUrl) ? img.sourceUrl : '';
              return (
                <figure
                  key={`${img.url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111827]"
                >
                  <img
                    src={imgUrl}
                    alt={img.alt || img.caption || `${article.title} visual ${idx + 1}`}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover bg-[#090F1C]"
                  />
                  {(img.caption || img.credit || safeSrc) && (
                    <figcaption className="border-t border-white/[0.06] px-4 py-3 text-xs text-[#9CA3AF] space-y-1">
                      {img.caption && <p className="text-[#D1D5DB]">{img.caption}</p>}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {img.credit && <span>Credit: {img.credit}</span>}
                        {safeSrc && (
                          <a
                            href={safeSrc}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#06B6D4] hover:underline"
                          >
                            <span>Source</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {/* Embedded Videos Gallery */}
      {article.videos.length > 0 && (
        <section
          aria-label="Related videos"
          className="mt-12 border-t border-white/[0.08] pt-8 space-y-5"
        >
          <div className="flex items-center gap-2">
            <VideoIcon className="h-4 w-4 text-indigo-400" />
            <h2 className="font-display text-lg font-bold text-[#F9FAFB]">Video Coverage</h2>
          </div>

          <div className="space-y-6">
            {article.videos.map((vid: NewsVideoItem, idx) => (
              <SafeVideoPlayerCard
                key={`${vid.embedUrl}-${idx}`}
                embedUrl={vid.embedUrl}
                title={vid.title}
                description={vid.description}
                thumbnailUrl={vid.thumbnailUrl}
                sourceUrl={vid.sourceUrl || vid.url}
                provider={vid.provider}
              />
            ))}
          </div>
        </section>
      )}

      {/* Categorized Sources & References */}
      {displayedSources.length > 0 && (
        <section
          aria-label="Sources and references"
          className="mt-12 rounded-xl border border-white/[0.08] bg-[#090F1C] p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h2 className="font-display text-base font-bold text-[#F9FAFB]">
              Sources &amp; References
            </h2>
            <span className="font-mono text-xs text-[#9CA3AF] tabular-nums">
              {displayedSources.length} {displayedSources.length === 1 ? 'citation' : 'citations'}
            </span>
          </div>

          <ul className="divide-y divide-white/[0.06]">
            {displayedSources.map((src, idx) => {
              const safeUrl = isSafeRenderableHref(src.url) ? src.url : '';
              return (
                <li
                  key={`${src.url}-${idx}`}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-[#06B6D4]">
                      {SOURCE_ROLE_LABELS[src.role]}
                      {src.publishedDate ? ` · ${src.publishedDate}` : ''}
                    </p>
                    <p className="font-medium text-[#F9FAFB]">
                      {src.name}
                      {src.title ? (
                        <span className="font-normal text-[#9CA3AF]"> &mdash; {src.title}</span>
                      ) : null}
                    </p>
                  </div>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 hover:text-white shrink-0"
                    >
                      <span>Visit Source</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Article Footer: Share & Return */}
      <footer className="mt-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-white/[0.08] pt-6">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyArticleUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10 transition-colors"
          >
            {linkCopied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{linkCopied ? 'Copied Article URL' : 'Share / Copy URL'}</span>
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(canonicalShareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090F1C] px-3.5 py-2 text-xs font-medium text-[#D1D5DB] hover:border-white/25 hover:text-white transition-colors"
          >
            <span>Share on X</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {!isPreview && (
          <Link
            to="/news"
            className="text-xs font-medium text-[#06B6D4] hover:underline"
          >
            &larr; Back to Short Study News
          </Link>
        )}
      </footer>

      {/* Related Articles */}
      {!isPreview && relatedArticles.length > 0 && (
        <section className="mt-14 border-t border-white/[0.08] pt-10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#F9FAFB]">
              Related News &amp; Analysis
            </h2>
            <Link to="/news" className="text-xs font-medium text-[#06B6D4] hover:underline">
              View all news
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((item) => (
              <NewsCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
