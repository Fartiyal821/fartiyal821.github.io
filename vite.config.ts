import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {defineConfig} from 'vite';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function resolveBasePath(): string {
  if (process.env.VITE_BASE_PATH) return process.env.VITE_BASE_PATH;
  if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY) {
    const repo = process.env.GITHUB_REPOSITORY.split('/')[1];
    if (repo && !repo.endsWith('.github.io')) {
      return `/${repo}/`;
    }
  }
  return '/';
}

const STATIC_ROUTE_META: Array<{
  route: string;
  title: string;
  description: string;
}> = [
  {
    route: 'news',
    title: 'Short Study News – Technology, AI & Programming Updates',
    description:
      'Read curated technology news, developer tooling updates, programming language releases, and computer science developments on Short Study News.',
  },
  {
    route: 'coding-notes',
    title: 'Coding Notes & Printable Programming PDFs – Short Study',
    description:
      'Search and download original programming PDF notes across Python, C, C++, JavaScript, HTML, CSS, SQL, DSA, and Computer Science fundamentals.',
  },
  {
    route: 'affiliate-products',
    title: 'Recommended Tech & Developer Hardware – Short Study',
    description:
      'Transparently reviewed laptops, keyboards, accessories, and developer tools curated for programming learners.',
  },
  {
    route: 'about',
    title: 'About Short Study – Programming Education Platform',
    description:
      'Learn about Short Study’s mission to provide clear programming notes, computer science study guides, and tech coverage.',
  },
  {
    route: 'contact',
    title: 'Contact Short Study',
    description:
      'Get in touch with Short Study to request coding notes, suggest news coverage, or report technical feedback.',
  },
];

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default defineConfig(() => {
  let outDir = 'dist';

  return {
    base: resolveBasePath(),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'shortstudy-static-route-shells',
        apply: 'build',
        configResolved(resolved) {
          outDir = resolved.build.outDir || 'dist';
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const buildDir = path.resolve(ROOT_DIR, outDir);
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(buildDir, 'src/assets');
          if (fs.existsSync(buildDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const indexFile = path.resolve(buildDir, 'index.html');
          if (!fs.existsSync(indexFile)) return;
          const baseHtml = fs.readFileSync(indexFile, 'utf8');

          for (const entry of STATIC_ROUTE_META) {
            const canonical = `https://fartiyal821.github.io/${entry.route}`;
            const routeDir = path.resolve(buildDir, entry.route);
            fs.mkdirSync(routeDir, {recursive: true});

            let html = baseHtml
              .replace(/<title>[^<]*<\/title>/i, `<title>${escapeAttr(entry.title)}</title>`)
              .replace(
                /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
                `<meta name="description" content="${escapeAttr(entry.description)}" />`
              )
              .replace(
                /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
                `<meta property="og:title" content="${escapeAttr(entry.title)}" />`
              )
              .replace(
                /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
                `<meta property="og:description" content="${escapeAttr(entry.description)}" />`
              )
              .replace(
                /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
                `<meta name="twitter:title" content="${escapeAttr(entry.title)}" />`
              )
              .replace(
                /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
                `<meta name="twitter:description" content="${escapeAttr(entry.description)}" />`
              )
              .replace(
                /<\/head>/i,
                `  <link rel="canonical" href="${canonical}" />\n    <meta property="og:url" content="${canonical}" />\n  </head>`
              );

            fs.writeFileSync(path.resolve(routeDir, 'index.html'), html, 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
