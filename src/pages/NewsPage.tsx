import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { Newspaper, RefreshCw, Search } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { NewsCard } from '../components/news/NewsCard';
import {
  fetchFeaturedNews,
  fetchPublishedNewsCategories,
  fetchPublishedNewsPage
} from '../services/repository';
import { NEWS_CATEGORIES, type NewsArticle, type NewsCategory } from '../types';

const PAGE_SIZE = 9;

export function NewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCategoryParam = searchParams.get('category') || 'All';
  const initialCategory: NewsCategory | 'All' = NEWS_CATEGORIES.includes(
    rawCategoryParam as NewsCategory
  )
    ? (rawCategoryParam as NewsCategory)
    : 'All';

  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | 'All'>(initialCategory);
  const [availableCategories, setAvailableCategories] = useState<NewsCategory[]>([]);
  const [featuredArticles, setFeaturedArticles] = useState<NewsArticle[]>([]);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'All';
    if (paramCat === 'All' || NEWS_CATEGORIES.includes(paramCat as NewsCategory)) {
      setSelectedCategory(paramCat as NewsCategory | 'All');
    }
  }, [searchParams]);

  const loadInitialNews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cats, featured, page] = await Promise.all([
        fetchPublishedNewsCategories(),
        fetchFeaturedNews(3),
        fetchPublishedNewsPage({ category: selectedCategory, pageSize: PAGE_SIZE })
      ]);
      setAvailableCategories(cats);
      setFeaturedArticles(featured);
      setArticles(page.items);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Short Study News.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    void loadInitialNews();
  }, [loadInitialNews]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchPublishedNewsPage({
        category: selectedCategory,
        pageSize: PAGE_SIZE,
        cursor
      });
      setArticles((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const additions = next.items.filter((item) => !seen.has(item.id));
        return [...prev, ...additions];
      });
      setHasMore(next.hasMore);
      setCursor(next.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load additional articles.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleCategorySelect = (cat: NewsCategory | 'All') => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q)
    );
  }, [articles, searchQuery]);

  const showFeaturedSection =
    selectedCategory === 'All' && !searchQuery.trim() && featuredArticles.length > 0;

  return (
    <>
      <SeoHead
        title="Short Study News – Technology, AI & Programming Updates"
        description="Read curated technology news, developer tooling updates, programming language releases, and computer science developments on Short Study News."
        canonicalUrl="https://fartiyal821.github.io/news"
        structuredData={[
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Short Study News',
            description:
              'Technology, artificial intelligence, programming, and developer tools journalism and analysis on Short Study.',
            url: 'https://fartiyal821.github.io/news'
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://fartiyal821.github.io/'
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Short Study News',
                item: 'https://fartiyal821.github.io/news'
              }
            ]
          }
        ]}
      />

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Short Study News' }]} />

        {/* Editorial Masthead */}
        <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-7 sm:pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#06B6D4]">
              Editorial Coverage &middot; IST (Asia/Kolkata)
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F9FAFB] sm:text-4xl lg:text-[2.6rem] text-balance">
              Short Study News
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#9CA3AF]">
              Clear, verified reporting on programming languages, developer tooling, artificial
              intelligence, cybersecurity, and modern software engineering.
            </p>
          </div>
          <div className="text-sm text-[#9CA3AF] tabular-nums shrink-0">
            <span className="font-mono font-semibold text-[#F9FAFB]">{filteredArticles.length}</span>{' '}
            {filteredArticles.length === 1 ? 'published article' : 'published articles'}
          </div>
        </header>

        {/* Search & Dynamic Category Filter Bar */}
        <div className="mt-6 space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search news by headline, topic, or author..."
              aria-label="Search Short Study News"
              className="w-full rounded-lg border border-white/10 bg-[#090F1C] py-2.5 pl-10 pr-4 text-sm text-[#F9FAFB] placeholder-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          {availableCategories.length > 0 && (
            <div
              role="tablist"
              aria-label="Published news categories"
              className="-mx-5 px-5 md:mx-0 md:px-0 flex overflow-x-auto no-scrollbar md:flex-wrap items-center gap-2 border-b border-white/[0.06] pb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'All'}
                onClick={() => handleCategorySelect('All')}
                className={`shrink-0 rounded-lg px-3.5 py-2 md:px-3 md:py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === 'All'
                    ? 'bg-[#6366F1] text-white'
                    : 'bg-[#111827] text-[#9CA3AF] border border-white/[0.08] hover:text-[#F9FAFB] hover:border-white/20'
                }`}
              >
                All
              </button>
              {availableCategories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleCategorySelect(cat)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 md:px-3 md:py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#6366F1] text-white'
                        : 'bg-[#111827] text-[#9CA3AF] border border-white/[0.08] hover:text-[#F9FAFB] hover:border-white/20'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Content States */}
        {error ? (
          <div className="mt-8 rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={() => void loadInitialNews()}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-[#090F1C] px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-950/40 shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl border border-white/[0.06] bg-[#111827] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {/* Featured Stories Section */}
            {showFeaturedSection && (
              <section aria-label="Featured stories" className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h2 className="font-display text-lg font-bold text-[#F9FAFB]">
                    Featured Coverage
                  </h2>
                  <span className="font-mono text-xs text-[#9CA3AF]">Editor Highlights</span>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {featuredArticles.map((article) => (
                    <NewsCard key={article.id} article={article} featuredVariant />
                  ))}
                </div>
              </section>
            )}

            {/* Latest News Grid */}
            <section aria-label="Latest news articles" className="space-y-5">
              {showFeaturedSection && (
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h2 className="font-display text-lg font-bold text-[#F9FAFB]">
                    Latest Stories
                  </h2>
                </div>
              )}

              {filteredArticles.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredArticles.map((article) => (
                      <NewsCard key={article.id} article={article} />
                    ))}
                  </div>

                  {hasMore && !searchQuery.trim() && (
                    <div className="flex justify-center pt-4">
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={() => void handleLoadMore()}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#111827] px-5 py-2.5 text-sm font-medium text-[#F9FAFB] hover:border-indigo-400/50 hover:bg-[#090F1C] disabled:opacity-60 transition-colors"
                      >
                        {loadingMore ? 'Loading more articles...' : 'Load More Articles'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-12 text-center space-y-3">
                  <Newspaper className="mx-auto h-10 w-10 text-indigo-400" />
                  <h2 className="font-display text-lg font-semibold text-[#F9FAFB]">
                    {articles.length === 0
                      ? 'No published news articles yet'
                      : 'No articles match your search'}
                  </h2>
                  <p className="text-sm text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
                    {articles.length === 0
                      ? 'Technology and programming news published through the Admin Panel will appear here.'
                      : 'Try clearing your search keywords or switching back to All categories.'}
                  </p>
                  {(searchQuery || selectedCategory !== 'All') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        handleCategorySelect('All');
                      }}
                      className="mt-2 rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/5"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
