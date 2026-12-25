# LeadCS 13.0 | AIESEC in CS

Official event website for **LeadCS 13.0** (main landing page at `/`, merch at `/merch.html` (set `MERCH_ANNOUNCED` in `src/leadcs/data.ts` to reveal it), Conference Team at `/team.html` and the LeadCS 12.0 photo gallery at `/gallery.html`).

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
- The form needs a host that runs `api/register.js`, such as Vercel. On a static-only host the pages work but registrations do not.

## Registrations in Google Sheets

`/register` is the site's own form. It asks the questions of the OC's Tally form, and each registration becomes a row in a private Google Sheet, one column per question, as Tally does. There is no sign-in, admin page or database.

Links such as `/register?source=instagram` record where someone came from.

### Connecting the sheet (once)

1. Open the Google Sheet, then Extensions, Apps Script. Replace what is there with `google/Code.gs` and save.
2. Deploy, New deployment, type "Web app". Execute as: Me. Who has access: Anyone. Deploy, and allow access when Google asks.
3. Copy the address that ends in `/exec`. In Vercel, Settings, Environment Variables, add it as `SHEET_URL`. For your own computer, put it in `.env.local`.
4. Deploy the site again and register once as a test. Then delete the test row.

"Anyone" only lets the site add rows. Who can read the sheet is decided by its Share button: keep that to the OC, because it holds phone numbers.

If `google/Code.gs` changes: Deploy, Manage deployments, Edit, New version. The address stays the same.

### Working in the sheet

- Set **Payment** to "Slip received" or "Confirmed" by hand.
- **Notes** is yours. Rows can be sorted, filtered and deleted; please keep the order of the columns. New rows go to the tab "Website registrations", which the script makes by itself.
- To close registration: Deploy, Manage deployments, Archive.

The questions and their rules are in `shared/form.js`, the server part in `api/register.js`. `npm test` checks both, and the sheet's script.
