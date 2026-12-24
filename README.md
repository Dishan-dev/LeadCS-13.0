# LeadCS 13.0 | AIESEC in CS

Official event website for **LeadCS 13.0** (main landing page at `/`, Conference Team at `/team.html` and the LeadCS 12.0 photo gallery at `/gallery.html`).

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

Outputs static assets to `dist/` (ready for Vercel, Netlify or Cloudflare Pages).

## Hosting

- Host at the root of a domain (`/`). Asset links start with `/assets`, so a sub-path such as `user.github.io/repo/` will not work.
- Link previews need the full address. Vercel and Netlify provide it by themselves; anywhere else, build with `SITE_URL=https://your-domain npm run build`.
- Attribution required by the 3D model licences lives in `public/credits.html`.
