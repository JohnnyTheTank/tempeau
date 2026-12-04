import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL in CI once the domain is chosen.
export default defineConfig({
  site: process.env.SITE_URL || 'https://seatemp.eu',
  trailingSlash: 'always',
  // Site CSS inlined in each page (~7 kB gzipped): no render-blocking request on the first visit from a search.
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap()],
  vite: {
    // MapLibre is imported dynamically (only when a map scrolls into view): pre-bundle it at dev-server
    // start, otherwise Vite discovers it late, re-optimizes and serves "504 Outdated Optimize Dep".
    optimizeDeps: { include: ['maplibre-gl'] },
  },
});
