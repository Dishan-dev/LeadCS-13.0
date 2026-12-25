import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

/** Link previews (WhatsApp, Instagram, Facebook) need the site's full address. Vercel and Netlify provide it; elsewhere set SITE_URL. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (process.env.SITE_URL || (vercel ? `https://${vercel}` : process.env.URL) || '').replace(/\/$/, '');

export default defineConfig({
  plugins: [react(), tailwindcss(), { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE%', siteUrl) }],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        team: resolve(__dirname, 'team.html'),
        gallery: resolve(__dirname, 'gallery.html'),
        merch: resolve(__dirname, 'merch.html'),
      },
    },
  },
});
