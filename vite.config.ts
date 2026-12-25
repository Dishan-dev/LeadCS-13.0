import { defineConfig, loadEnv, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

/** Link previews (WhatsApp, Instagram, Facebook) need the site's full address. Vercel and Netlify provide it; elsewhere set SITE_URL. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (process.env.SITE_URL || (vercel ? `https://${vercel}` : process.env.URL) || '').replace(/\/$/, '');

/** On your own computer: the same two addresses that Vercel serves, /register and /api/register. */
function local(middlewares: Connect.Server) {
  middlewares.use(async (req, res, next) => {
    const path = (req.url ?? '').split('?')[0];
    if (path === '/register') req.url = `/register.html${req.url!.slice(path.length)}`;
    if (path !== '/api/register' || req.method !== 'POST') return next();
    try {
      // read each time, so a changed .env.local counts at once
      const { SHEET_URL: before } = process.env;
      delete process.env.SHEET_URL;
      process.env.SHEET_URL = loadEnv('', __dirname, 'SHEET_URL').SHEET_URL || before || '';
      const { POST } = await import('./api/register.js');
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c);
      const { host: at = '', origin = '' } = req.headers;
      const answer = await POST(new Request(`http://${at}/api/register`, { method: 'POST', headers: { host: at, origin }, body: Buffer.concat(chunks) }));
      res.statusCode = answer.status;
      res.setHeader('content-type', 'application/json');
      res.end(await answer.text());
    } catch (e) {
      next(e);
    }
  });
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE%', siteUrl) },
    { name: 'local-registration', configureServer: (s) => local(s.middlewares), configurePreviewServer: (s) => local(s.middlewares) },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        team: resolve(__dirname, 'team.html'),
        gallery: resolve(__dirname, 'gallery.html'),
        merch: resolve(__dirname, 'merch.html'),
        register: resolve(__dirname, 'register.html'),
      },
    },
  },
});
