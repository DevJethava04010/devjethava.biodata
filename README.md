# Welcome to the Biodata Project

## Project info

**URL**: https://devjethava-biodata.vercel.app/

## Features

- **The biodata page itself** — personal/family/contact details, a photo gallery, and a
  one-click **Download PDF** that renders the page to a multi-page PDF client-side.
- **[Visitor analytics](#visitor-analytics)** — every page load is recorded (device, browser,
  approximate location, referrer, UTM tags, time on page) into a private `/analytics` dashboard,
  with no browser permission prompt involved.
- **[Homepage photo gallery](#homepage-photo-gallery)** — which photos show on the homepage, and
  in what order, is picked from the dashboard, not hardcoded; a lightbox with left/right
  navigation lets visitors view them full-size.
- **[Visitor reviews](#visitor-reviews)** — a once-per-device popup asks for a quick star rating
  and optional comment, shown in the dashboard linked to that visitor's device info.
- **Sign-in with email + password** — the dashboard is protected by a sign-in form (not a raw
  token), with a **Log out** button and a loading screen instead of a flash of zeroed stats while
  the first request is in flight.
- **[Flushing all data](#flushing-all-data)** — a "Danger zone" in the dashboard can permanently
  delete all collected visits and reviews, gated by re-entering your email and password on top of
  an already-valid session.
- **[A shared frosted-glass icon button style](#design-tokens-glass)** — reusable design tokens
  for any icon button placed over a photo or other media, not just a one-off style.

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone https://github.com/DevJethava04010/devjethava.biodata.git

# Step 2: Navigate to the project directory.
cd devjethava.biodata

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Recharts (visitor analytics charts)
- Vercel Serverless Functions (`api/*.ts`) + Neon Postgres (`@neondatabase/serverless`) for the
  analytics/photo backend

## Project architecture

This is a single-page app (Vite + React Router) with a small serverless backend living
alongside it in `api/`. Routes are thin — each page composes hooks and components rather than
doing its own data-fetching and formatting inline.

```
api/                        Vercel serverless functions (one file = one endpoint)
  _auth.ts                  shared ANALYTICS_TOKEN check + email/password re-verification
                             (timing-safe; token via header or ?token=)
  _http.ts                  shared request-parsing helpers (first/text/int/parseJsonBody)
  _db.ts                    Neon client + schema creation for `visits`/`photos`/`reviews` tables
  _geo.ts                   IP → approximate location (Vercel edge headers; no browser prompt)
  _ua.ts                    dependency-free user-agent parser (browser/OS/device)
  _photos-manifest.ts       the fixed list of photos an admin can pick from
  login.ts                  POST /api/login   — email+password -> ANALYTICS_TOKEN
  track.ts                  POST /api/track   — records one visit per page load
  stats.ts                  GET  /api/stats   — aggregated dashboard data (token-gated)
  photos.ts                 GET/PUT/DELETE /api/photos — public list / admin selection / delete
  reviews.ts                POST /api/reviews (public) / GET (token-gated) — visitor reviews
  flush.ts                  POST /api/flush — deletes all visits+reviews; token AND a fresh
                             email/password re-check both required

src/
  pages/                    one file per route — Index (the biodata page), Analytics
                             (the admin dashboard), NotFound
  components/
    analytics/              dashboard building blocks: StatTile, BarList, VisitsChart,
                             RecentVisitsTable, ReviewsTable, PhotoManager, LoginGate,
                             FlushDataButton
    ui/                     shadcn primitives (Button, Card, Dialog, …)
    StarRating.tsx          read-only star display, used by ReviewsTable (the popup's
                             interactive picker stays separate — it needs per-star
                             click/hover handlers a display-only component doesn't)
    PhotoGallery.tsx, ReviewPrompt.tsx, DetailRow.tsx, SectionTitle.tsx,
    NavLink.tsx — biodata-page pieces
  hooks/
    use-analytics-token.ts  localStorage-backed /analytics access token + logout
    use-stats.ts            fetches /api/stats, handles 401 by logging out
    use-reviews.ts          fetches /api/reviews, same 401-handling pattern
    use-pdf-download.ts     renders the biodata page to a multi-page PDF
    use-mobile.tsx, use-toast.ts
  lib/
    api-client.ts           authedFetch() — the one place that attaches the analytics
                             token header and normalizes fetch/HTTP/JSON errors
    analytics.ts            trackVisit() — fires once per page load from App.tsx
    visitor-id.ts           getVisitorId()/getSessionId() — shared by trackVisit() and
                             the review popup so both tag requests with the same ids
    review-prompt-state.ts  localStorage flag: has this device already dealt with
                             the review popup (submitted or dismissed)?
    format.ts               formatDuration/formatDay shared by the dashboard
    utils.ts                cn() class-merging helper
  types/
    analytics.ts, photo.ts, review.ts — shapes shared between components (mirror
    what each API returns)
```

Why it's split this way: `stats.ts` and `photos.ts` both need the same token check and the
same request-parsing, so those live once in `_auth.ts`/`_http.ts` instead of being copy-pasted.
On the frontend, the dashboard's stats-loading and photo-management both need the same
fetch-with-token-header-and-handle-401 behavior, so that lives once in `lib/api-client.ts` +
`hooks/use-stats.ts`, and `PhotoGallery.tsx` / `PhotoManager.tsx` share one `Photo` type instead
of each declaring their own.

## Visitor analytics

Every page load is recorded by `api/track.ts` into a Postgres table (`visits`), and the
dashboard lives at `/analytics`.

What gets stored: browser, browser version, OS, device type and model, screen and viewport
size, language, timezone, CPU cores, memory, network type, referrer, UTM tags, time on page,
and the visitor's approximate location (country / region / city / lat-long) resolved
server-side from the request IP — no browser location permission is involved, so the visitor
sees no prompt.

### Setup on Vercel

1. **Database** — project → Storage → Create Database → Postgres (Neon). Vercel injects
   `DATABASE_URL` automatically. The `visits` and `photos` tables are created on first use.
2. **Dashboard login** — project → Settings → Environment Variables → add:
   - `ANALYTICS_TOKEN` — a long random string (e.g. `openssl rand -hex 32`). This is what every
     analytics/photos API call checks internally; without it `/api/stats` returns 503 and
     `/api/photos` only serves its public (read-only) view.
   - `ANALYTICS_EMAIL` / `ANALYTICS_PASSWORD` — the credentials the `/analytics` sign-in form
     checks. On success, `api/login.ts` hands back `ANALYTICS_TOKEN` to the browser, which stores
     it and uses it for every later request — the admin only ever types an email and password,
     never the raw token.
3. Redeploy, open `https://<your-domain>/analytics` and sign in.

Signing in stores the token in the browser's `localStorage`, so you stay signed in across
reloads until you hit **Log out** (top-right of the dashboard) or the token stops being valid.
The first `/api/stats` response after signing in is awaited behind a plain loading screen —
the dashboard never renders mid-load with every stat sitting at 0.

### Environment variables

All of these also live in `.env.example`.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes (for analytics/photos to work) | Injected automatically by Vercel's Postgres/Neon integration |
| `ANALYTICS_TOKEN` | Yes, to use `/analytics` | The bearer token every analytics/photos API call checks; handed to the browser by `/api/login` after a correct sign-in |
| `ANALYTICS_EMAIL` / `ANALYTICS_PASSWORD` | Yes, to use `/analytics` | The sign-in credentials checked by `api/login.ts` |
| `ANALYTICS_SALT` | No | Extra salt mixed into the stored IP hash |
| `ANALYTICS_STORE_IP` | No | Set to `false` to store a truncated IP (last octet zeroed) instead of the full address |
| `ANALYTICS_GEO_FALLBACK` | No | Set to `true` to let the server fall back to a third-party IP-geolocation lookup when Vercel's own edge headers carry no city (off by default — keeps visitor IPs from leaving Vercel) |
| `VITE_DISABLE_ANALYTICS` | No | Set to `true` client-side to disable visit tracking entirely (useful for local dev) |

### Troubleshooting: "sign in succeeds, then immediately says session expired"

This happens if `ANALYTICS_TOKEN` (or `ANALYTICS_EMAIL`/`ANALYTICS_PASSWORD`) has an invisible
trailing newline — easy to pick up by copy-pasting straight from a terminal (e.g. the output of
`openssl rand -hex 32` always ends with one). The browser strips that from an outgoing header,
so the token it sends no longer matches the untrimmed value the server compares against — a
deterministic, permanent mismatch, not an intermittent one. The code (`api/_auth.ts`,
`api/login.ts`) already `.trim()`s these values server-side, so this shouldn't happen going
forward regardless of how the env var was pasted in — but if you ever see this again, re-check
those three values for stray whitespace first.

### A note on privacy

IP-derived location and device details are personal data under GDPR/DPDP. The site has no
consent banner, so if visitors from the EU/UK matter to you, either add one or set
`ANALYTICS_STORE_IP=false` and drop the lat/long columns.

## Homepage photo gallery

The "Photo Gallery" section on the biodata page isn't hardcoded — which photos show, and in
what order, is controlled from the `/analytics` dashboard and stored in the `photos` Postgres
table, so you can change the gallery without a redeploy.

- **`public/photos/`** holds the actual image files, served as plain static files (not bundled
  into the JS, so swapping the selection doesn't require a rebuild).
- **`api/_photos-manifest.ts`** lists every photo an admin is allowed to pick from. Adding a new
  photo means adding the file to `public/photos/` and an entry here — it becomes pickable after
  the next deploy, defaulting to hidden until an admin turns it on.
- **`GET /api/photos`** is public and returns only the currently-visible photos, in order — this
  is what `PhotoGallery.tsx` on the homepage fetches. If the database isn't set up yet, it falls
  back to a small built-in default list so the gallery is never empty.
  With a valid `ANALYTICS_TOKEN`, the same endpoint also returns the hidden photos, for the
  admin UI.
- **`PUT /api/photos`** (token-gated) saves a new visible/order selection — this is what the
  dashboard's **Homepage gallery** card calls when you check/uncheck photos and hit
  **Save changes**.
- **`DELETE /api/photos`** (token-gated, `{ filename }` body) soft-deletes a photo — the
  dashboard's trash icon on each thumbnail calls this after you confirm in the dialog. It's a
  `deleted` flag on the row, not a file/manifest change, so it survives redeploys without the
  manifest-seeding step resurrecting it; the photo stays out of both the public gallery and the
  admin picker from then on.

**Lightbox:** clicking a thumbnail opens it full-size with left/right navigation — click wraps
around (last photo → next goes back to first), arrow keys work while it's open, and each
transition slides/fades in from the direction you navigated. Close/prev/next all share one
frosted-glass icon button style (see below).

## Visitor reviews

A popup in the bottom-right corner asks homepage visitors for a quick star rating and (optional)
comment — shown once per device, not on every refresh.

- **Shows once, non-intrusively.** It appears a few seconds after the page loads (not instantly),
  and only if this browser has never submitted or dismissed it before — tracked by a
  `biodata.reviewPrompt` flag in `localStorage` (`src/lib/review-prompt-state.ts`), separate from
  the visit-tracking id. Closing it without submitting counts as "dealt with," same as submitting.
- **Name and a 1–5 star rating are both required** before **Submit** enables; a comment is
  optional. The star picker also shows a matching emoji/label (😞 → 😍) for the hovered/selected
  value.
- **`POST /api/reviews`** is public (any visitor can submit) and records the same device/location
  details as `api/track.ts` — browser, OS, device type, approximate location — tagged with the
  same `visitorId`/`sessionId` as that visitor's tracked visits (`src/lib/visitor-id.ts`), so a
  review can be cross-referenced with that device's visit history.
- **`GET /api/reviews`** is token-gated, same as stats — reviews are only ever visible in the
  `/analytics` dashboard, never displayed publicly on the homepage. The dashboard's **Reviews**
  card shows reviewer name, star rating, comment, and the linked device/location (expand a row for
  IP/OS/user-agent detail), plus two stat tiles for review count and average rating.

## Flushing all data

The dashboard's **Danger zone** card (bottom of `/analytics`) permanently deletes every recorded
visit and review. The homepage photo gallery selection is untouched — it's the admin's own
curated content, not collected visitor data, so it isn't part of this.

This needs two separate proofs, not one: your session token (already required for `/analytics`)
*and* your email+password typed again into the confirmation dialog. `api/flush.ts` checks both —
a valid token alone isn't enough for something this destructive. The two failure modes are
deliberately distinguishable: an invalid/expired **token** returns 401 and bounces you to the
sign-in screen (consistent with every other endpoint), while **wrong email/password** in the
confirmation dialog returns 403 and just shows an inline error in the still-open dialog, so one
typo doesn't throw you out of the dashboard entirely.

## Design tokens (`glass`)

The lightbox's close/prev/next buttons share one reusable look — an iOS-style frosted glass
circle with a golden frame matching the profile photo's own border — defined as actual tokens,
not a one-off class string, so any future icon button placed over a photo or other media can
reuse it directly:

- `src/index.css`: `--glass` (the tint base) and `--shadow-glass` (the depth shadow), kept
  constant across light/dark mode since these controls sit on top of arbitrary photo content,
  not the page background.
- `tailwind.config.ts`: wires those in as `colors.glass` (usable as `bg-glass/15`, `bg-glass/25`,
  …) and `boxShadow.glass`.
- `src/components/ui/button.tsx`: the `glass` variant on the shared `Button` — just add
  `<Button variant="glass" size="icon">` to match.

## How can I deploy this project?

Simply open [Vercel](https://vercel.com/) and click on connect git repo.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Deployments > Projects Name > Assign Domain.
