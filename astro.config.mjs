import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import site from './src/data/site.json' with { type: 'json' };

// Static output. No adapter, no SSR — see SPEC.md §6.
export default defineConfig({
  site: site.seo.siteUrl,
  output: 'static',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'auto' },
  // Issue 35: a link marked data-astro-prefetch loads its page when the
  // visitor hovers over it or focuses it. Touch is in Base.astro.
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
