import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { NewsArticleRenderer } from '../components/news/NewsArticleRenderer';
import { fetchPublishedNewsBySlug, fetchRelatedNews } from '../services/repository';
import {
  DEFAULT_LOGO_URL,
  SITE_ORIGIN,
  toAbsoluteSiteUrl,
  toCanonicalSiteUrl,
  type NewsArticle
} from '../types';

export function NewsArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [related, setRelated] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArticle = async () => {
    if (!slug) {
      setArticle(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const found = await fetchPublishedNewsBySlug(slug);
      setArticle(found);
      if (found) {
        const rel = await fetchRelatedNews(found.category, found.id, 3).catch(() => []);
        setRelated(rel);
      } else {
        setRelated([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this news article.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadArticle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (!error) return;
    const handleOnline = () => {
      void loadArticle();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-6 sm:py-12 space-y-6">
        <div className="h-5 w-48 rounded bg-[#111827] animate-pulse" />
        <div className="h-12 w-3/4 rounded bg-[#111827] animate-pulse" />
        <div className="h-72 w-full rounded-xl bg-[#111827] animate-pulse" />
        <div className="space-y-3 pt-4">
          <div className="h-4 w-full rounded bg-[#111827] animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-[#111827] animate-pulse" />
          <div className="h-4 w-4/6 rounded bg-[#111827] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <SeoHead
          title="Unable to Load Article – Short Study News"
          description="Temporary error loading the requested article."
          noIndex
        />
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-rose-300">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h1 className="font-display text-lg font-semibold">Unable to Load Article</h1>
          </div>
          <p className="text-sm text-rose-200">{error}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void loadArticle()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <Link
              to="/news"
              className="rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/10"
            >
              Back to Short Study News
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 text-center space-y-4">
        <SeoHead
          title="Article Not Found – Short Study News"
          description="The requested news article is unavailable or not yet published."
          noIndex
        />
        <p className="font-mono text-xs uppercase tracking-wider text-[#06B6D4]">404</p>
        <h1 className="font-display text-3xl font-bold text-[#F9FAFB]">
          News Article Not Found
        </h1>
        <p className="text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
          This article may have been moved, renamed, or saved as a private draft by the editorial
          team.
        </p>
        <div className="pt-2">
          <Link
            to="/news"
            className="inline-flex items-center justify-center rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Browse Short Study News
          </Link>
        </div>
      </div>
    );
  }

  const seoTitle = article.seo.title || `${article.title} – Short Study News`;
  const seoDesc = article.seo.description || article.excerpt;
  const canonicalUrl = toCanonicalSiteUrl(article.seo.canonicalUrl || `/news/${article.slug}`);
  const socialImageRaw = article.seo.socialImage || article.featuredImage.url || DEFAULT_LOGO_URL;
  const socialImageAbs = toAbsoluteSiteUrl(socialImageRaw);
  const authorIsOrg = /\b(editorial|desk|team|short study|newsroom)\b|\//i.test(article.author);

  const publishedIso = article.publishedAt
    ? article.publishedAt.toISOString()
    : article.createdAt.toISOString();
  const modifiedIso = article.updatedAt.toISOString();

  const newsJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title.slice(0, 110),
    description: seoDesc,
    articleSection: article.category,
    datePublished: publishedIso,
    dateModified: modifiedIso,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl
    },
    author: {
      '@type': authorIsOrg ? 'Organization' : 'Person',
      name: article.author
    },
    publisher: {
      '@type': 'Organization',
      name: 'Short Study',
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteSiteUrl(DEFAULT_LOGO_URL)
      }
    },
    image: [socialImageAbs],
    ...(article.keywords && article.keywords.length > 0
      ? { keywords: article.keywords.join(', ') }
      : {})
  };

  const breadcrumbJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_ORIGIN}/`
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Short Study News',
        item: toCanonicalSiteUrl('/news')
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: article.title,
        item: canonicalUrl
      }
    ]
  };

  return (
    <>
      <SeoHead
        title={seoTitle}
        description={seoDesc}
        ogType="article"
        ogImage={socialImageRaw}
        canonicalUrl={canonicalUrl}
        publishedTime={publishedIso}
        modifiedTime={modifiedIso}
        author={article.author}
        section={article.category}
        structuredData={[newsJsonLd, breadcrumbJsonLd]}
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Short Study News', to: '/news' },
              { label: article.title }
            ]}
          />
        </div>

        <NewsArticleRenderer article={article} relatedArticles={related} />
      </div>
    </>
  );
}
