# LeadCS 13.0 | AIESEC in University of Moratuwa

Official event website for **LeadCS 13.0**, the leadership conference by AIESEC in University of Moratuwa.

| Page | URL | Entry |
| --- | --- | --- |
| Home | `/` | `index.html` → `src/leadcs/main.tsx` |
| About | `/about` | `about.html` → `src/leadcs/aboutMain.tsx` |
| Gallery | `/gallery` | `gallery.html` → `src/leadcs/galleryMain.tsx` |
| Conference Team | `/team` (also `/conference-team`) | `team.html` → `src/leadcs/teamMain.tsx` |

## Development

```bash
npm install
npm run dev
```

Clean URLs (`/about`, `/gallery`, `/team`) work in `npm run dev` and `npm run preview` through a small plugin in `vite.config.ts`.

## Editing content

All copy and media live in data files; components never need to change to swap content.

- `src/leadcs/data.ts`: site settings (name, dates, register links, socials), navigation, merch, venue, FAQ.
- `src/leadcs/content/about.ts`: `/about` intro, signature events, rough schedule.
- `src/leadcs/content/gallery.ts`: every event photo: the `/gallery` list and filters, and which ones the homepage slideshow (`SHOWCASE`) and mosaic (`SHOWCASE_MOSAIC`) use.
- `src/leadcs/content/team.ts`: `ocMembers` and `faciMembers` for the Conference Team page.

## Textures

The stone, papyrus, gold leaf and painted border in `public/assets/textures/` are baked from the intro's stone by `python3 scripts/make-textures.py` (needs numpy and Pillow).

## Production Build

```bash
npm run build
```

Outputs static files to `dist/`. Hosting needs clean-URL rewrites for the extra pages:

- **Vercel**: `vercel.json` (already included).
- **Netlify / Cloudflare Pages**: `public/_redirects` (already included, copied into `dist/`).
- **GitHub Pages / other static hosts**: link to `/about.html`, `/gallery.html` and `/team.html`, or add equivalent rewrites.
