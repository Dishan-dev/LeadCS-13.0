# LeadCS 13.0 | AIESEC in CS

Official event website for **LeadCS 13.0** (main landing page at `/`, everything about the event at `/about.html`, merch at `/merch.html` (set `MERCH_ANNOUNCED` in `src/leadcs/data.ts` to reveal it), Conference Team at `/team.html` and the LeadCS 12.0 photo gallery at `/gallery.html`).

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
- The registration form needs a host that runs `api/register.js`, such as Vercel. On a static-only host the pages work but registrations do not.

## Registrations

`/register` is the site's own page, but the registrations go to the OC's Tally form (tally.so/r/YjGEo0). Everything set up in Tally, such as its Google Sheet or emails, keeps working. There is nothing to configure.

- The questions and their rules are in `shared/form.js`. Which Tally question and option each answer belongs to is in `shared/tally.js`.
- If a question or option is added, removed or replaced in Tally, change both files. Changing only the wording in Tally is fine.
- Tally has no official way to submit from another site. `api/register.js` sends what Tally's own page sends, so register once as a test before every big announcement.
- `npm test` checks the form and the server part with a pretend Tally.
