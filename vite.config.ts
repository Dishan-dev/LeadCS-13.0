import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

/**
 * Clean URLs for the multi-page build. Each page is its own HTML entry; these
 * pretty paths map onto them in `npm run dev` and `npm run preview`.
 * Production hosting does the same through vercel.json (Vercel) or
 * public/_redirects (Netlify). Keep all three lists in sync.
 */
const CLEAN_URLS: Record<string, string> = {
  '/about': '/about.html',
  '/gallery': '/gallery.html',
  '/team': '/team.html',
  '/conference-team': '/team.html',
};

const rewriteCleanUrls: Connect.NextHandleFunction = (req, _res, next) => {
  if (req.url) {
    const [path, query] = req.url.split('?');
    const target = CLEAN_URLS[path.replace(/\/+$/, '') || '/'];
    if (target) req.url = query ? `${target}?${query}` : target;
  }
  next();
};

function cleanUrls(): Plugin {
  return {
    name: 'leadcs-clean-urls',
    configureServer(server) {
      server.middlewares.use(rewriteCleanUrls);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteCleanUrls);
    },
  };
}

export default defineConfig({
  plugins: [cleanUrls(), react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        about: resolve(__dirname, 'about.html'),
        gallery: resolve(__dirname, 'gallery.html'),
        team: resolve(__dirname, 'team.html'),
      },
    },
  },
});
