/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { CookieConsent } from './components/CookieConsent';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider } from './context/AppContext';
import { HomePage } from './pages/HomePage';

const CodingNotesPage = lazy(() =>
  import('./pages/CodingNotesPage').then((m) => ({ default: m.CodingNotesPage }))
);
const VideosPage = lazy(() =>
  import('./pages/VideosPage').then((m) => ({ default: m.VideosPage }))
);
const VideoWatchPage = lazy(() =>
  import('./pages/VideoWatchPage').then((m) => ({ default: m.VideoWatchPage }))
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage').then((m) => ({ default: m.NewsPage }))
);
const NewsArticlePage = lazy(() =>
  import('./pages/NewsArticlePage').then((m) => ({ default: m.NewsArticlePage }))
);
const LearnGuidePage = lazy(() =>
  import('./pages/LearnGuidePage').then((m) => ({ default: m.LearnGuidePage }))
);
const AffiliateProductsPage = lazy(() =>
  import('./pages/AffiliateProductsPage').then((m) => ({ default: m.AffiliateProductsPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.TermsPage }))
);
const DisclaimerPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.DisclaimerPage }))
);
const AffiliateDisclosurePage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.AffiliateDisclosurePage }))
);
const CookiePolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.CookiePolicyPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 space-y-6" aria-busy="true">
      <div className="h-8 w-56 rounded bg-[#111827] animate-pulse" />
      <div className="h-44 w-full rounded-xl bg-[#111827] animate-pulse" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-36 rounded-xl bg-[#111827] animate-pulse" />
        <div className="h-36 rounded-xl bg-[#111827] animate-pulse" />
        <div className="h-36 rounded-xl bg-[#111827] animate-pulse" />
      </div>
    </div>
  );
}

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#030712] text-[#F9FAFB] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#6366F1] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1 min-w-0">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CookieConsent />
    </div>
  );
}

export default function App() {
  const routerBasename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/';

  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter basename={routerBasename}>
          <ScrollToTop />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/news" element={<AdminDashboardPage initialTab="news" />} />
              <Route path="/admin/videos" element={<AdminDashboardPage initialTab="videos" />} />

              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/coding-notes" element={<CodingNotesPage />} />
                <Route path="/videos" element={<VideosPage />} />
                <Route path="/videos/:id" element={<VideoWatchPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/news/:slug" element={<NewsArticlePage />} />
                <Route path="/learn/:slug" element={<LearnGuidePage />} />
                <Route path="/affiliate-products" element={<AffiliateProductsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms-and-conditions" element={<TermsPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/affiliate-disclosure" element={<AffiliateDisclosurePage />} />
                <Route path="/cookie-policy" element={<CookiePolicyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
