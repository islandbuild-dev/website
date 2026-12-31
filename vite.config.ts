import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import metadata from './src/lib/content/metadata.json' with { type: 'json' };
import { siteOrigin } from './src/lib/site-origin.ts';

export default defineConfig({
  build: { cssMinify: false },
  define: {
    'import.meta.env.SITE_ORIGIN': JSON.stringify(siteOrigin(process.env.SITE_ORIGIN)),
  },
  plugins: [
    tanstackStart({
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        failOnError: true,
      },
      pages: [
        ...Object.values(metadata).map(({ route }) => ({ path: route })),
        { path: '/404', prerender: { outputPath: '/404.html' } },
      ],
    }),
    react(),
  ],
});
