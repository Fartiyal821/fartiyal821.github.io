import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code2,
  Layers,
  ShieldCheck
} from 'lucide-react';
import { HeroCodeExplorer } from '../components/HeroCodeExplorer';
import { SeoHead } from '../components/SeoHead';
import { VideoCard } from '../components/VideoCard';
import { NewsCard } from '../components/news/NewsCard';
import { useAppContext } from '../context/AppContext';
import { CURRICULUM_MODULES } from '../data/curriculumContent';
import { useDetectedVideoDimensionsMap } from '../hooks/useVideoAspectRatio';
import { getVideoEnvironmentConfig } from '../lib/videoAspect';
import { fetchPublishedNewsPage, subscribePublishedVideos } from '../services/repository';
import {
  NEWS_CATEGORIES,
  SITE_ORIGIN,
  type NewsArticle,
  type NewsCategory,
  type VideoItem
} from '../types';

const LANGUAGE_TRACKS = [
  {
    name: 'Python',
    to: '/coding-notes?category=Python',
    summary: 'Variables, functions, data structures, OOP, and downloadable PDF study sheets.'
  },
  {
    name: 'C Programming',
    to: '/learn/c-programming',
    summary: 'Memory layout, arrays, functions, pointers, and structures.'
  },
  {
    name: 'C++',
    to: '/learn/cpp-object-oriented',
    summary: 'Classes, constructors, RAII, inheritance, and polymorphism.'
  },
  {
    name: 'JavaScript',
    to: '/learn/web-development',
    summary: 'Modern ES syntax, asynchronous patterns, and DOM safety.'
  },
  {
    name: 'HTML & CSS',
    to: '/learn/web-development',
    summary: 'Semantic markup, Flexbox, CSS Grid, and responsive layouts.'
  },
  {
    name: 'SQL & Databases',
    to: '/learn/computer-science-fundamentals',
    summary: 'Relational modeling, normalization, and structured queries.'
  },
  {
    name: 'Data Structures and Algorithms',
    to: '/learn/computer-science-fundamentals',
    summary: 'Complexity analysis, trees, graphs, sorting, and searching.'
  },
  {
    name: 'Computer Science Fundamentals',
    to: '/learn/computer-science-fundamentals',
    summary: 'Operating systems, networking protocols, and software engineering.'
  }
];

function getHomeFaqs(contactEmail: string) {
  return [
    {
      q: 'Are the programming notes on Short Study free to read and download?',
      a: 'Yes. All published coding notes and reference PDFs on Short Study are freely accessible to students, beginners, and developers without requiring registration or paywalls.'
    },
    {
      q: 'How are PDF coding notes organized and kept accurate?',
      a: 'Every note is categorized by language or computer science subject, accompanied by clear explanations, verified syntax examples, and last-updated dates managed directly through our content database.'
    },
    {
      q: 'How does Short Study select recommended technology products?',
      a: 'Our Affiliate Products section highlights practical hardware and tools relevant to programming students and developers, noting key specifications, suitable audiences, advantages, and limitations alongside a transparent affiliate disclosure.'
    },
    {
      q: 'Can I request a specific programming topic or report a technical correction?',
      a: `Yes. Use the Contact Us page or email ${contactEmail} to suggest new study guides or flag any technical improvement.`
    }
  ];
}

export function HomePage() {
  const { settings } = useAppContext();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [latestNews, setLatestNews] = useState<NewsArticle[]>([]);
  const [newsLoaded, setNewsLoaded] = useState(false);
  const [latestVideos, setLatestVideos] = useState<VideoItem[]>([]);
  const [videosLoaded, setVideosLoaded] = useState(false);
  const { recordDimensions: recordVideoDimensions, getAspectRatio: getVideoAspectRatio } =
    useDetectedVideoDimensionsMap(latestVideos);
  const homeFaqs = getHomeFaqs(settings.contactEmail);

  useEffect(() => {
    const unsubVideos = subscribePublishedVideos(
      (items) => {
        setLatestVideos(items.slice(0, 3));
        setVideosLoaded(true);
      },
      () => {
        setVideosLoaded(true);
      }
    );
    return () => unsubVideos();
  }, []);

  useEffect(() => {
    let active = true;
    const loadLatestNews = async () => {
      try {
        const res = await fetchPublishedNewsPage({ category: 'All', pageSize: 3 });
        if (active && res.items.length > 0) {
          setLatestNews(res.items.slice(0, 3));
          setNewsLoaded(true);
          return;
        }
      } catch {
        // Silent fallback to static news-search-index.json if Firestore is unreachable
      }

      try {
        const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
        const idxRes = await fetch(`${base}/news-search-index.json`, { cache: 'default' });
        if (!idxRes.ok) {
          if (active) setNewsLoaded(true);
          return;
        }
        const data = (await idxRes.json()) as {
          articles?: Array<{
            id: string;
            slug: string;
            title: string;
            subtitle?: string;
            excerpt: string;
            category: string;
            author: string;
            isFeatured?: boolean;
            readingTimeMinutes?: number;
            publishedAt?: string;
            updatedAt?: string;
            featuredImageUrl?: string;
            featuredImageAlt?: string;
          }>;
        };
        if (active && Array.isArray(data?.articles)) {
          const parsed: NewsArticle[] = data.articles.slice(0, 3).map((rec) => {
            const pubDate = rec.publishedAt ? new Date(rec.publishedAt) : new Date();
            const updDate = rec.updatedAt ? new Date(rec.updatedAt) : pubDate;
            const category: NewsCategory = NEWS_CATEGORIES.includes(rec.category as NewsCategory)
              ? (rec.category as NewsCategory)
              : 'Technology';
            return {
              id: rec.id,
              slug: rec.slug,
              title: rec.title,
              subtitle: rec.subtitle || '',
              category,
              excerpt: rec.excerpt,
              content: [],
              featuredImage: {
                url: rec.featuredImageUrl || '',
                alt: rec.featuredImageAlt || rec.title,
                caption: '',
                credit: '',
                sourceUrl: ''
              },
              images: [],
              videos: [],
              sources: [],
              author: rec.author || 'Short Study Editorial',
              status: 'published',
              isFeatured: Boolean(rec.isFeatured),
              readingTimeMinutes: rec.readingTimeMinutes || 2,
              publishedAt: pubDate,
              scheduledAt: null,
              createdAt: pubDate,
              updatedAt: updDate,
              authorUid: '',
              seo: { title: '', description: '', canonicalUrl: '', socialImage: '' }
            };
          });
          setLatestNews(parsed);
        }
      } catch {
        // Non-blocking fallback
      } finally {
        if (active) setNewsLoaded(true);
      }
    };

    void loadLatestNews();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <SeoHead
        title={settings.seoTitle}
        description={settings.seoDescription}
        canonicalUrl={`${SITE_ORIGIN}/`}
        structuredData={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: settings.siteName,
            description: settings.seoDescription,
            url: `${SITE_ORIGIN}/`,
            publisher: {
              '@type': 'Organization',
              name: settings.siteName,
              url: `${SITE_ORIGIN}/`,
              email: settings.contactEmail,
              sameAs: [settings.instagramUrl]
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: homeFaqs.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a
              }
            }))
          }
        ]}
      />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#030712]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 h-96 bg-gradient-to-b from-indigo-600/15 via-cyan-500/5 to-transparent blur-3xl"
        />
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-9 lg:gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6">
              <p className="text-sm font-medium text-[#06B6D4]">
                Structured Programming &amp; Computer Science Education
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#F9FAFB] sm:text-5xl text-balance leading-[1.12]">
                Learn to Code. Build Your Future.
              </h1>
              <p className="text-base leading-relaxed text-[#9CA3AF] sm:text-lg max-w-xl">
                Explore programming notes, computer science concepts, practical learning resources,
                and carefully selected technology products &mdash; all in one place.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
                <Link
                  to="/coding-notes"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
                >
                  <span>Explore Coding Notes</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/news"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#090F1C] px-5 py-3 text-sm font-semibold text-[#F9FAFB] transition-colors hover:border-white/30 hover:bg-[#111827] whitespace-nowrap"
                >
                  <span>Read Tech News</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <HeroCodeExplorer />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Introduction to Short Study */}
      <section className="border-b border-white/[0.08] bg-[#090F1C]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl text-balance">
                Built for clarity, technical accuracy, and steady progress
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base leading-relaxed text-[#9CA3AF]">
              <p>
                Short Study is an educational platform created for school learners, beginner
                programmers, computer science undergraduates, and working developers who want concise,
                well-structured study material without clutter or paywalls.
              </p>
              <p>
                Every study module pairs clear concept explanations with verified code examples,
                real-world engineering context, and downloadable PDF reference sheets, alongside
                transparently disclosed technology hardware recommendations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Programming Languages */}
      <section className="border-b border-white/[0.08] bg-[#030712]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 sm:mb-8 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
              Programming Languages &amp; Core Tracks
            </h2>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              Browse notes by language or computer science subject to focus on what you are learning next.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LANGUAGE_TRACKS.map((track) => (
              <Link
                key={track.name}
                to={track.to}
                className="group rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 transition-colors hover:border-indigo-500/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#F9FAFB] group-hover:text-indigo-300 transition-colors">
                    {track.name}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-[#6B7280] group-hover:text-[#06B6D4] transition-colors shrink-0" />
                </div>
                <p className="mt-2 text-sm sm:text-xs leading-relaxed text-[#9CA3AF]">{track.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Latest Learning Resources (Original Curriculum Modules) */}
      <section className="border-b border-white/[0.08] bg-[#090F1C]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 sm:mb-8 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
              Latest Learning Resources
            </h2>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              Original concept guides featuring syntax examples, common pitfalls, and practical use cases.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CURRICULUM_MODULES.map((mod) => (
              <article
                key={mod.slug}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 transition-colors hover:border-white/20"
              >
                <div>
                  <p className="text-xs font-medium text-[#06B6D4]">
                    {mod.category} <span aria-hidden="true">&middot;</span> {mod.topics.length} lessons
                  </p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#F9FAFB] leading-snug">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#9CA3AF]">
                    {mod.shortSummary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/[0.06]">
                  <Link
                    to={`/learn/${mod.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-300 hover:text-white transition-colors"
                  >
                    <span>Read Study Guide</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Latest Technology News */}
      <section className="border-b border-white/[0.08] bg-[#030712]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
                Latest Technology News
              </h2>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Editorial summaries covering cybersecurity advisories, programming languages, AI, and developer tools.
              </p>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#06B6D4] hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>Browse all news</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!newsLoaded ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 rounded-xl border border-white/[0.06] bg-[#111827] animate-pulse"
                />
              ))}
            </div>
          ) : latestNews.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {latestNews.map((article) => (
                <NewsCard key={article.id} article={article} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-sm text-[#9CA3AF]">
                Explore technology updates, cybersecurity advisories, and software engineering coverage on Short Study News.
              </p>
              <Link
                to="/news"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/5 shrink-0"
              >
                <span>Open Short Study News</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. Latest Videos */}
      <section className="border-b border-white/[0.08] bg-[#090F1C]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
                Latest Videos
              </h2>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Step-by-step programming tutorials and concept walkthroughs ready to watch on Short Study.
              </p>
            </div>
            <Link
              to="/videos"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#06B6D4] hover:text-cyan-300 transition-colors shrink-0"
            >
              <span>View All Videos</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!videosLoaded ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 rounded-xl border border-white/[0.06] bg-[#111827] animate-pulse"
                />
              ))}
            </div>
          ) : latestVideos.length > 0 ? (
            <div className="space-y-6">
              {latestVideos.some(
                (v) => getVideoEnvironmentConfig(getVideoAspectRatio(v)).isVertical
              ) && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {latestVideos
                    .filter((v) => getVideoEnvironmentConfig(getVideoAspectRatio(v)).isVertical)
                    .map((video) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        aspectRatio={getVideoAspectRatio(video)}
                        onDimensions={recordVideoDimensions}
                      />
                    ))}
                </div>
              )}
              {latestVideos.some(
                (v) => !getVideoEnvironmentConfig(getVideoAspectRatio(v)).isVertical
              ) && (
                <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {latestVideos
                    .filter((v) => !getVideoEnvironmentConfig(getVideoAspectRatio(v)).isVertical)
                    .map((video) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        aspectRatio={getVideoAspectRatio(video)}
                        onDimensions={recordVideoDimensions}
                      />
                    ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-sm text-[#9CA3AF]">
                No videos available yet. New videos will be added soon.
              </p>
              <Link
                to="/videos"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090F1C] px-4 py-2 text-xs font-medium text-[#F9FAFB] hover:bg-white/5 shrink-0"
              >
                <span>Open Videos Section</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 7. Why Learn With Short Study? */}
      <section className="border-b border-white/[0.08] bg-[#030712]">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
          <div className="mb-8 sm:mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
              Why Learn With Short Study?
            </h2>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              Designed around how students and engineers actually study, review, and build.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 space-y-3">
              <Code2 className="h-6 w-6 text-[#6366F1]" />
              <h3 className="font-display text-base font-semibold text-[#F9FAFB]">
                Code-First Explanations
              </h3>
              <p className="text-sm leading-relaxed text-[#9CA3AF]">
                Concepts are paired directly with clean syntax examples, common mistakes to avoid,
                and realistic engineering scenarios rather than filler prose.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 space-y-3">
              <BookOpen className="h-6 w-6 text-[#06B6D4]" />
              <h3 className="font-display text-base font-semibold text-[#F9FAFB]">
                Offline-Ready PDF Notes
              </h3>
              <p className="text-sm leading-relaxed text-[#9CA3AF]">
                Open notes immediately in your browser tab or download genuine PDF files organized by
                language for exam revision and interview prep.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6 space-y-3">
              <ShieldCheck className="h-6 w-6 text-[#10B981]" />
              <h3 className="font-display text-base font-semibold text-[#F9FAFB]">
                Transparent Disclosures
              </h3>
              <p className="text-sm leading-relaxed text-[#9CA3AF]">
                Clear privacy policies, honest hardware trade-offs, and explicit affiliate
                disclosures so learners know exactly how the platform operates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Frequently Asked Questions */}
      <section className="border-b border-white/[0.08] bg-[#090F1C]">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-6 sm:py-16">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl mb-6 sm:mb-8">
            Frequently Asked Questions
          </h2>

          <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#111827]">
            {homeFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `home-faq-panel-${idx}`;
              const btnId = `home-faq-btn-${idx}`;
              return (
                <div key={idx}>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 text-left text-sm sm:text-base font-medium text-[#F9FAFB] hover:bg-white/[0.02]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      className="px-5 pb-5 sm:px-6 text-sm leading-relaxed text-[#9CA3AF]"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Educational Disclaimer */}
      <section className="bg-[#030712]">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#030712] p-5 sm:p-6 sm:flex-row sm:items-start sm:gap-4">
            <Layers className="h-5 w-5 shrink-0 text-[#9CA3AF] mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-sm font-semibold text-[#F9FAFB]">
                Educational Disclaimer
              </h2>
              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                All programming notes, syntax examples, and computer science tutorials on Short Study
                are published strictly for educational reference. While content is checked for
                technical accuracy, verify compiler versions, API behaviors, and production security
                requirements in your target environment. See our full{' '}
                <Link to="/disclaimer" className="text-indigo-300 underline hover:text-white">
                  Disclaimer
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
