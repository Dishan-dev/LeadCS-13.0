# Overnight notes: LEADCS 13.0 refactor

> **Update (23 Dec): real LeadCS 12.0 photos, new textures, slideshow and About.** Branch `design/textured-about-showcase`; everything below is now committed.
> - **Photos:** the 13 photos pushed to `main` replace the Unsplash stock on the homepage, the 96 generated gallery placeholders and the repeated pyramid crops on `/about`. All are listed in `content/gallery.ts`.
> - **Slideshow:** `components/ShowcaseStage.tsx`, five chapters in a stone frame (`SHOWCASE`), then a mosaic of the other eight photos (`SHOWCASE_MOSAIC`), none repeated. The homepage now uses the gallery's lightbox.
> - **Textures:** `public/assets/textures/`, baked by `scripts/make-textures.py`. `.stone` and `.stone--dark` use them, so every section with a stone background changed slightly.
> - **About:** homepage section on a lit temple wall with gold-leaf lettering and a stone facts tablet; `/about` has the Maat wall painting, a painted border, a torn papyrus sheet and framed photos.
> - **`main`'s other design** (commit `da5f77d`: horizontal navbar, doorway gallery, OC/FACIs team page) was deliberately not taken; only its photos were.

> **Update (15 Dec): merged `origin/kavinduJayyyy` (3D temple gate + tomb corridor intro).**
> `main` was fast-forwarded to `45c93dd`; the work below is still uncommitted on top of it.
> His `Loader.tsx`, `Prologue.tsx`, `TombScene.ts`, torch cursor, narration and `.gate-btn` CSS **replace**
> the splash redesign (update 2) and the night-Nile backdrop (update 3) described below; those parts of
> these notes are now historical. Kept from the overnight work: deep links from other pages (`/#venue` etc.)
> skip the temple and jump to the section, and sound resumes if the visitor had it on. Removed my unused
> `GoldDust.tsx` and the old gate/Nile CSS. Line endings of CRLF files restored so diffs are readable.
> Backup of the pre-merge work: `~/projects/leadcs-backup-20261215-0452/` (also kept as `git stash@{0}`).

> **Update (15 Dec, later): the intro's world carried into the rest of the site.**
> - **Venue:** `components/venue/VenueIsland.ts` (Three.js) + `VenueStage.tsx`: Sri Lanka as a 3D dark-stone tablet with the flat map's gold dots, gold edges, a hopping seal and the torch. Loaded only near the section, drawn only on screen, flat SVG map as fallback (reduced motion / no WebGL) and until it is ready.
> - **Merch:** cards are "relics" that tilt toward the mouse, catch light and turn over in real 3D (CSS 3D, no WebGL). Tap button on touch; keyboard-reachable.
> - **Hero:** waits under the intro and makes its entrance (land eases back from close in, title rises) when the tomb's light clears (`leadcs:intro-out`, fired in Prologue).
> - **Torch light** (`components/fx/TorchGlow.tsx`): a warm pool of light following the mouse over sections marked `data-torch="light|dark"`. **Dust** (`components/fx/Dust.tsx`) on dark sections. **Stone** (`.stone`, `.stone--dark`): the tomb sandstone texture under sections.
> - **Team:** portraits now sit in carved stone niches, dim until hovered (replaces the offset gold outline).
> - Checked with headless Chromium screenshots (software WebGL): venue, merch, team, about, schedule, FAQ, footer, gallery, and a full run through the intro into the hero. No console errors.
>
> **Update (15 Dec): page-switch lag.** Measured with headless Chrome: on the dev server every page loads 42-58 separate modules (vs ~8 files built), so test speed on `npm run build && npm run preview`. Fixes: Dust draws a pre-rendered sprite instead of new gradients every frame (page-load GC 71 ms -> 10 ms on /about); stone, torch, merch glare and gallery lamp no longer use CSS blend modes (cheaper to paint); pages crossfade with cross-document view transitions (`@view-transition` in leadcs.css); each HTML page paints its background colour inline so a switch never flashes white.
>
> **Update (15 Dec): team placeholder photos.** At the owner's request the Conference Team page now uses 15 **stock portraits from Unsplash** (Unsplash License) as stand-ins: `public/assets/placeholders/team/*.webp`, sources listed in `CREDITS.md` there. **They are not team members: replace every one before launch** (`src/leadcs/content/team.ts`, `photo`). Any card whose photo is under `/placeholders/` shows a small "Placeholder photo" tag. The niche's "dim until lit" effect is now an overlay instead of a CSS filter (filters on 15 photos failed to paint in testing and are costly on phones).
>
> **Update (15 Dec): merch lineup.** Merch is now the real range: Prophecy Tee, Sun Bucket Hat, Sticker Pack, each sold alone, plus **The Full Kit** (all three in one pack) shown first as a wide featured card. Data: `MERCH` and `MERCH_KIT` in `src/leadcs/data.ts`; prices are still `LKR -` placeholders. Illustrated stand-ins (new bucket hat and sticker sheet art) until photos exist: set `images: [front, back]` on an item (or on `MERCH_KIT`) to show real photos instead, e.g. files in `public/assets/merch/`. No stock photos were added: Unsplash blocks automated downloads (bot check), and openly licensed libraries had nothing usable (other brands' logos, children, a religious print).
>
> **Update (15 Dec): idle lag.** Measured with tracing while the page sat still. Fixed: (1) the intro's ember canvas kept a requestAnimationFrame loop alive for the whole visit after the gate closed, allocating a gradient per ember per frame; it now runs only while embers exist, stops with the gate, and uses a sprite. (2) CSS animations in off-screen sections (45 SVG stars in About, the venue map's pings) forced a style recalc every frame site-wide: new `fx/PauseOffscreen.tsx` sets `data-offscreen` on sections out of view and CSS pauses their animations; About's stars are now HTML dots (composited, no SVG repaint); the illustrated venue map stops animating (`data-still`) once the 3D island covers it. Result: Merch/FAQ/Contact went from 120-240 paints per 2 s idle to 0. The dev server (`npm run dev`) is much slower than the real build (unbundled modules, React dev mode, StrictMode mounting each 3D scene twice); judge smoothness on `npm run build && npx vite preview`.

Everything is left as **uncommitted changes** in the working tree; nothing was committed, pushed or branched (a stash was made only to apply the merge, see above).

**Status:** all six updates are implemented. `npm run build` passes with zero TypeScript errors. `npm run preview` served `/`, `/about`, `/gallery`, `/team`, `/conference-team`, `/team.html` and every built JS/CSS asset with HTTP 200, and the preview server was then stopped. Each page and each changed homepage section was also server-rendered through Vite to catch render errors (all OK).

**Not verified:** the server has no browser, so I could not look at the pages or test the interactions (animations, the lightbox, the mobile panel, audio). Please do a visual pass; the checklist is at the bottom.

---

## 1. What changed, file by file

### Routing and pages
| File | Change |
| --- | --- |
| `vite.config.ts` | Adds `about.html` and `gallery.html` as build inputs. Adds a small `leadcs-clean-urls` plugin so `/about`, `/gallery`, `/team` and `/conference-team` work in `npm run dev` and `npm run preview`. |
| `about.html`, `gallery.html` (new) | New HTML entries with their own titles and meta descriptions. |
| `index.html`, `team.html` | New branding in title and description; also loads **Cormorant Garamond** (an editorial italic serif paired with Cinzel and Cairo). |
| `vercel.json` (new) | `cleanUrls: true` (serves `about.html` at `/about` and so on) plus a rewrite from `/conference-team` to `team.html`. |
| `public/_redirects` (new) | The same rewrites for Netlify or Cloudflare Pages. Harmless on Vercel. |
| `src/leadcs/aboutMain.tsx`, `galleryMain.tsx` (new) | React mount points, the same pattern as `teamMain.tsx`. |
| `src/leadcs/AboutPage.tsx`, `GalleryPage.tsx` (new) | The new pages. |
| `src/leadcs/TeamPage.tsx` | Now just `<PageShell page="team"><Team/></PageShell>`. |
| `src/leadcs/components/PageShell.tsx` (new) | The shared frame for the sub-pages: skip link, cursor, scroll bar, navbar, footer and Lenis. |
| `src/leadcs/hooks/useSmoothScroll.ts` (new) | The Lenis + GSAP setup that used to be copied into App and TeamPage. |
| `src/leadcs/hooks/useReveal.ts` (new) | Scroll reveal for `[data-reveal]` elements, using only transform and opacity. |
| `src/leadcs/lib/nav.ts` (new) | `navHref` / `scrollsInPlace`: one place that decides whether a nav item is a page link, an in-page scroll or a `/#section` link back to the homepage. |
| `src/leadcs/lib/surface.ts` (new) | `toneAt(y)` reads `data-nav-tone="light"` or `"dark"` on sections, so the navbar and scroll bar know whether they sit on a light or dark surface on the sub-pages. |
| `src/leadcs/App.tsx` | Uses `useSmoothScroll`. Passes `currentPage="home"` to the navbar and footer. |

### 1. Navbar and Register CTA
- **`components/Navbar.tsx`** (rewritten)
  - **lg and up:** logo, then the inline links `HOME · ABOUT · GALLERY · VENUE · MERCH · FAQ · CONFERENCE TEAM · CONTACT`, then the audio toggle and **Register** on the far right.
  - **Hover and current state:** hovering draws a hairline from the centre; the current item keeps the hairline and gets a small diamond.
  - **On scroll:** past 24 px the bar turns into a frosted bar tinted to the surface beneath (warm papyrus glass on light sections, obsidian glass on dark ones), and gets slightly shorter.
  - **Below lg:** logo, audio, Register and a menu button. The menu button opens a **slide-over panel** from the right with numbered links, the audio toggle and Register. Esc closes it, focus is trapped and returned to the button, page scroll is locked, and the panel closes itself if the window grows to lg.
  - **Kept as before:** the canvas sine-wave audio toggle (it now recolours for light and dark surfaces), and the homepage logic that hides the navbar during the prologue and shows the cream pill over the hero.
- **Register CTA** (`.register-cta` in `leadcs.css`)
  - Replaced the rotating conic glow ring and the heavy drop shadow with a slim obsidian-glass pill: thin gilded border, 11 px Cinzel at 0.26 em tracking, and a small gold diamond.
  - Hover adds a soft gold halo and brightens the border.
  - It is a dark pill with a gold edge, so it stays legible on both light and dark sections.
- **`components/Logo.tsx`:** the wordmark now reads `aiesec | IN UNIVERSITY / OF MORATUWA` (stacked) and is labelled with the full name for screen readers. The small text hides below 360 px so the mobile header fits.
- **`components/Contact.tsx`:** the footer "Explore" links use the same `navHref` logic, `data-nav-tone="dark"` is added, and the footer takes a `page` prop.
- **`components/ScrollProgress.tsx`:** uses `toneAt()` for its light and dark colours, falling back to the old logic.

### 2. Splash / entry screen (`components/intro/Loader.tsx`, rewritten, and `components/intro/GoldDust.tsx`, new)
- **The petal ring is gone.** The emblem is now a **thin double gold ring**:
  - The outer ring fills as the page loads, showing a small tabular percentage and "LOADING".
  - Once loaded, the centre becomes an ankh glyph, **ENTER** in Cinzel with 0.42 em tracking, and a short gold rule.
  - Hover or focus warms the glow, tightens the inner ring, widens the rule and pauses the very slow (90 s) drift of the four cardinal diamonds.
- **Atmosphere:** I added four layers without cluttering the centre:
  - A faint monumental horizon: the hero watercolour burnt down to a dim bronze silhouette, masked into the bottom of the screen.
  - Hieroglyph edge rails with hairlines (md and up).
  - A hairline frame with corner marks.
  - A warm lamplight glow behind the emblem with an edge vignette, plus slow drifting gold dust: about 46 soft motes on a canvas, paused when the tab is hidden and turned off for reduced motion.
- **Copy kept:**
  - `LEADCS 13.0` top-left (the dates were added top-right).
  - "Best experienced with sound on", now in the editorial italic.
  - `ENTER WITHOUT SOUND`.
  - `AIESEC IN UNIVERSITY OF MORATUWA` bottom-centre between hairlines.

### 3. Intro narrative backdrop (`components/intro/Prologue.tsx` → `NightScene`, plus CSS)
- Removed the flat blue SVG dune waves, the purple sky gradient and the clip-art crescent moon.
- **New backdrop:** the hero's painted landscape, seen at night (the same file, so it is already cached). It is graded with an SVG tritone filter into moonlit ink, indigo and slate. On top of it:
  - a deepening zenith;
  - the last ember of dusk along the horizon;
  - soft moonlight (a glow, not a moon disc);
  - about 70 restrained stars that fade out towards the horizon;
  - slow light glints on the painting's own river (clipped to the water);
  - drifting low mist;
  - grain, and a soft shadow pool behind the text.

  The narrative now flows from the Nile at night through the sandstorm to the same landscape by day in the hero.
- **Depth parallax:** the painting, the stars and the mist rise at different rates as the visitor scrolls (`data-depth`).
- **Typography:** the story lines are warmer and brighter, with a tighter double text-shadow. The scroll cue is now an editorial italic "Scroll to begin the journey" over a hairline with a travelling gold light (no arrow-in-a-circle).
- **New behaviour:** arriving at the homepage with a section hash from another page (e.g. `/#venue` from the About page) skips the gate and the prologue and scrolls straight to that section. Before this, those links landed on the entry gate and the section was lost.

### 4. Homepage cleanup and `/about`
- **`components/PhotoSlideshow.tsx`:**
  - Removed the 4-item Opening / Sessions / Theme Party / OBT block: the moment headings, their 2-column photo grid and its scroll animations.
  - Kept the "LEADCS 12.0" mosaic teaser and its lightbox.
  - "View Full Showcase" is now **"Explore the Full Gallery"** and links to `/gallery`.
- **`data.ts`:** removed `MOMENTS` / `MomentId` and the `moment` field on `PHOTOS`. Moved the team data out (see below). The NAV items now carry `page` or `section`.
- **`/about`** (`AboutPage.tsx` with `components/about/AboutHero.tsx`, `SignatureEvents.tsx`, `Schedule.tsx`):
  1. **"What is LeadCS?"**: a dark painterly hero with a two-line headline, the lead paragraph in editorial italic and a facts strip (Edition, Duration, Dates, Venue). Below it, a papyrus section with the legacy copy (drop cap, hieroglyph mark).
  2. **Signature experiences:** one large feature (Conference Sessions), then alternating editorial rows with big italic numerals (OBT, Theme Party, Opening Ceremony, Closing Circle). It uses hairline dividers rather than boxed cards.
  3. **Rough schedule:** Day 01 and Day 02 as two hairline timelines with diamond nodes. Items that belong to a signature event get a gold node and a link back up to that event's card.
  4. A closing "keep exploring" strip linking to the Gallery and the Conference Team.

### 5. `/gallery` (`GalleryPage.tsx`, `components/gallery/GalleryTile.tsx`, `components/gallery/Lightbox.tsx`)
- **Masonry layout:** shortest-column masonry with 1 to 4 columns depending on width. It uses each photo's width and height, so space is reserved before images load and nothing jumps. "Load more" only ever adds to the bottom; existing photos never reshuffle.
- **Filter tabs:** All, Sessions, OBT, Theme Party, Moments, each with a count. They are built from `GALLERY_CATEGORIES`, use proper `tablist`/`tab` roles, support ← → Home End, and stick under the navbar.
- **Loading:** `loading="lazy"` and `decoding="async"` on every image. While an image loads, its tile shows the photo's `tone` colour with a shimmer, then the image fades in from a blur. If the data supplies a tiny `thumb`, it is shown blurred underneath first.
- **Paging:** 24 photos per page (`GALLERY_PAGE_SIZE`), a "Load more" button and a "Showing X of Y" line read out to screen readers.
- **Lightbox:** a full-screen dialog with ← → and Esc, swipe on touch, previous and next buttons, a counter, caption, category and edition. It has slide and fade transitions, preloads the photos either side, traps focus, locks page scroll and returns focus to the tile you opened it from. It browses the whole filtered set, not only the photos already loaded.

### 6. Conference Team: The OC and The Faci (`components/Team.tsx`, rewritten, and `components/Portrait.tsx`, new)
- **Page header:** "The Conference Team", followed by a sticky in-page switcher (**The OC** / **The Faci**) that highlights whichever section is in view.
- **Each section:** a roman numeral, an eyebrow, a title, an intro line and a member count, followed by a hierarchy-aware layout:
  - the **OCP**, or the **Head Facilitator** for The Faci, as a large featured card at the top;
  - then the OCVPs or facilitators in a 1 to 4 column grid.
- **Each card:** an arch-topped portrait with an offset gold hairline frame that settles onto the portrait on hover or focus, name, role, a short italic bio, and optional LinkedIn, Instagram and email icon links. Missing photos show a placeholder portrait with the person's initials.

---

## 2. Decisions I made

1. **Routing: kept the multi-page setup instead of adding a client router.** The homepage has a fragile pinned prologue (Lenis, ScrollTrigger, and the prologue removing itself), and an SPA route change would need all of that torn down and rebuilt. Separate HTML pages are what the repo already does for the team page, need no new dependency, and give each page its own `<title>` and meta description. The cost is that music can't play continuously across a page load, so I added this:
2. **Audio continuity across pages** (`lib/audio.ts`). If the visitor turned sound on, the choice and the track position are kept in `sessionStorage` for that tab. The next page resumes the music; if the browser blocks autoplay, it resumes on the first click or key press. "Enter without sound" and the mute button record "off". Delete `resumeMusicIfWanted()` from `Navbar.tsx` and `Loader.tsx` if you'd rather each page start silent.
3. **The team page URL is `/team`.** `/conference-team` (Catalyst's path) and `/team.html` both work too.
4. **"ABOUT" now goes to `/about`.** The homepage "Prophecy / aftermovie" section (`#about` on the homepage) is unchanged: only the event block was asked to be removed. The hero's "scroll to continue" cue still scrolls to it.
5. **Catalyst 7.0 reference:** the site renders entirely client-side, so fetching it gave only a page title (`Catalyst 7.0 | AIESEC in SLIIT`). I could confirm only its nav order (Home, About, Conference Team, Register, Gallery…). The section and card structures follow the brief's written description instead. Please compare against your screenshots.
6. **No reference images were attached** (no `reference/` folder), so I used the fallback directions for the splash screen and the Nile backdrop.
7. **Painterly look without new image assets:** the night Nile, the splash horizon, the About and Gallery hero backgrounds and the event-card images all reuse `public/assets/hero-egypt-watercolor.webp`, graded or cropped. I could not create new painted artwork overnight. If you get dedicated night or event art, set it in the content files.
8. **Fonts:** added Cormorant Garamond (italic) as the editorial voice for intros, bios and captions. The theme now has `--font-editorial` and `--font-hiero` tokens (`font-editorial`, `font-hiero` classes).
9. **Data moved out of `data.ts`:** `TEAM` → `content/team.ts` (`ocMembers`, `faciMembers`). The old moment-grouped photo data was removed.

---

## 3. Where content lives and how to edit it

| What | File | Notes |
| --- | --- | --- |
| Site settings, register links, socials, nav order | `src/leadcs/data.ts` | `SITE.registerUrl` is still `#contact` and `SITE.registerFormUrl` is still `#`. |
| About intro, facts, legacy copy | `src/leadcs/content/about.ts` → `ABOUT_INTRO` | `body` is one string per paragraph. |
| Signature events | `content/about.ts` → `SIGNATURE_EVENTS` | The first item is the large feature. `image` + `imagePosition` (CSS object-position). `glyph` = decorative hieroglyph. |
| Rough schedule | `content/about.ts` → `SCHEDULE`, `SCHEDULE_NOTE` | `event: 'obt'` links an item to a signature event card. |
| Gallery photos and filter tabs | `src/leadcs/content/gallery.ts` | Instructions are at the top of the file. Each photo: `src`, `width`, `height`, `category`, `alt` (+ optional `caption`, `edition`, `thumb`, `tone`). `GALLERY_PAGE_SIZE` = photos per "Load more". |
| OC and Faci | `src/leadcs/content/team.ts` | `tier: 'ocp'` / `'lead'` = featured card. `photo: ''` = placeholder portrait. `links` = any of linkedin / instagram / email. Section intros are in `OC_INTRO` / `FACI_INTRO`. |
| Clean URLs | `vite.config.ts` (`CLEAN_URLS`), `vercel.json`, `public/_redirects` | Keep all three in sync when adding a page. |

To **add a new page**: create `name.html`, `src/leadcs/nameMain.tsx` and a page component wrapped in `<PageShell page="...">`. Add it to `rollupOptions.input`, the clean-URL lists, `PageId` and `NAV` in `data.ts`.

---

## 4. Placeholder content you need to replace

- **Gallery:** all 96 entries in `content/gallery.ts` are generated placeholder tiles (`public/assets/placeholders/gallery/*.svg`, 16 files reused). Each says "PLACEHOLDER". They are all marked `edition: 'LeadCS 12.0'`. Delete the placeholders folder once real photos are in.
- **Team:** every OC and Faci entry ("Member Name", "Facilitator Name", placeholder bio, `linkedin: '#'`). The OCVP portfolio names are carried over from the old site; the facilitator count (1 head + 6) is a guess.
- **Signature event images:** crops of the hero watercolour. Swap in real event photos.
- **About copy:** `ABOUT_INTRO.body` (the legacy paragraphs) is written by me and generic. It doesn't make any specific claims (founding year, delegate numbers), but please check the wording. The facts strip uses what the site already said (Feb 13 & 14, 2 days, venue TBA).
- **Schedule:** a rough outline built only from what the site already stated: 8:00 AM check-in, the meals listed in the FAQ, OBT on Day 01, the night/cultural party, and the breakout workshops. Times other than check-in are phases ("Morning", "Afternoon"…). **The order and timing need the OC's confirmation.**
- **Carried over from before and still placeholders:**
  - the homepage mosaic still uses the Unsplash stock photos in `PHOTOS` (`data.ts`);
  - the FAQ contact names and numbers ("Kasun Perera", "Nethmi Fernando", +94 77 000 000x) are marked PLACEHOLDER in `data.ts`;
  - the email is `hello@leadcs.example`;
  - the social links are `#`;
  - `SITE.registerFormUrl` is `#`;
  - `SITE.logoSrc` is empty, so the text wordmark is used.

---

## 5. Unfinished, or needs your eyes

1. **Visual check:** nothing was seen in a browser. Priorities:
   - the night Nile grade (filter values are in `NightScene`, `#nile-night`; the river glints assume the river sits around x 835–1265, y 850–890 of the 1792×1008 painting);
   - the splash screen;
   - the navbar at **1024–1200 px**, where eight links plus logo, audio and Register are tight. Labels drop to 10.5 px at lg. If it crowds, either raise the inline breakpoint to `xl` (change `lg:` to `xl:` in `Navbar.tsx`) or shorten "Conference Team" to "Team".
2. **Mobile header at 320–360 px:** sized to fit 360 px. Below 360 px the logo's "in University of Moratuwa" text hides.
3. **Files and CSS left in place but no longer used** (I didn't delete anything you might want back):
   - `components/InfiniteLayersShowcase.tsx`;
   - `AvatarArt` / `PhotoArt` in `components/Placeholders.tsx`;
   - CSS for `.s3d-grid` / `.s3d-group*`, `.showcase-modal*`, `#ilg-*` and `.register-glow-ring`.

   They are safe to delete once you're happy.
4. **Bundle size:** the main JS chunk is still over 500 kB (it includes three.js). That was already true before my changes; Vite warns about it but the build succeeds.
5. **`dist/` is in `.gitignore`.** The build output there is just from my verification runs.

---

## 6. How to test

```bash
cd /home/kavi-athena/projects/LeadCS-13.0
npm run dev            # http://localhost:5173 : /, /about, /gallery, /team
npm run build          # tsc + vite build (should end "✓ built")
npm run preview        # serves dist/ with the same clean URLs
```

Checklist:
- [ ] Splash: the ring fills, then ENTER; hover the emblem; try "Enter without sound"; the dust drifts.
- [ ] Prologue: the night Nile reads as painted, not flat; the story lines are crisp; the scroll cue animates; the sandstorm still hands over to the hero.
- [ ] Navbar at ≥1024 px: links inline, the frosted bar appears on scroll and reads on both the cream and dark sections, Register sits on the far right next to audio. Below 1024 px: the slide-over panel opens, Esc closes it, Tab stays inside it.
- [ ] From `/about`, click VENUE: it should land on the homepage's venue section, skipping the gate.
- [ ] `/about`: hero, signature events, schedule (the "Signature experience ↑" links scroll back up to the cards).
- [ ] `/gallery`: switch tabs (also with the arrow keys), Load more, open the lightbox, use ← → Esc, swipe on a phone.
- [ ] `/team`: OCP and Head Facilitator featured cards, the OC/Faci switcher, the hover frame on the portraits.
- [ ] Sound: turn music on at the gate, go to `/about`; it should resume (immediately or on the first click).
- [ ] `prefers-reduced-motion`: pages are still fully usable, with motion removed.
