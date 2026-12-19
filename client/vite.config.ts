import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const api = 'http://localhost:4000';

export default defineConfig({
  // GitHub Pages serves the preview from /<repo>/; everywhere else the site lives at /
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    proxy: {
      '/api': api,
      '/uploads': api,
      '/sitemap.xml': api,
      '/robots.txt': api,
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1000, // three.js (~260 kB gzip) is lazy-loaded on the homepage only
    rolldownOptions: {
      output: {
        // Heavy libraries get their own chunks so each page only loads what it uses:
        // three.js only on the homepage, recharts only in the admin dashboard.
        // Higher priority wins, so React and small shared helpers never get pulled into a heavy chunk.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|clsx|react-is|use-sync-external-store)[\\/]/, priority: 30 },
            { name: 'three', test: /node_modules[\\/](three|@react-three|three-stdlib|maath|troika-[^\\/]+|meshline|camera-controls|@monogrid|stats-gl|suspend-react|its-fine|zustand)[\\/]/, priority: 20 },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|@reduxjs|react-redux|redux|immer|reselect|es-toolkit|decimal\.js-light|eventemitter3|tiny-invariant)[\\/]/, priority: 20 },
            { name: 'motion-scroll', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 10 },
            { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
});
