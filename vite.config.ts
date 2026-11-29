import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { generateAllSeoArtifacts } from './scripts/seo-artifacts.mjs';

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

export default defineConfig(() => {
  let outDir = 'dist';

  return {
    base: resolveBasePath(),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'shortstudy-static-seo-and-sitemap',
        apply: 'build',
        configResolved(resolved) {
          outDir = resolved.build.outDir || 'dist';
        },
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }
          await generateAllSeoArtifacts({
            rootDir: ROOT_DIR,
            outDir
          });
        }
      }
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase/firestore') || id.includes('@firebase/firestore')) {
              return 'firebase-firestore';
            }
            if (id.includes('node_modules/firebase/auth') || id.includes('@firebase/auth')) {
              return 'firebase-auth';
            }
            if (id.includes('node_modules/firebase') || id.includes('@firebase/')) {
              return 'firebase-core';
            }
            if (
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/react/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            if (id.includes('node_modules/motion')) {
              return 'motion-vendor';
            }
            return undefined;
          }
        }
      }
    },
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.')
      }
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {}
    }
  };
});
