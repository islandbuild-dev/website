# Island Build Studio website

The Island Build landing page in English and Spanish, with the black and orange design, system light and dark themes, and Signal Flow canvas animation.

## Development

Use Bun 1.4.4 or newer.

```sh
bun install --frozen-lockfile
bun run dev
bun run verify
```

TanStack Start serves English at `/` and Spanish at `/es/`. Both routes render
the same landing page.

## Where to make changes

| Change | Location |
| --- | --- |
| URL mapping and document shell | `src/routes/` |
| Landing markup and section order | `src/features/landing/pages/LandingPage.tsx` |
| Responsive styles and system theme | `src/features/landing/pages/landing.css` |
| Header menus, hero, and contact link | `src/features/landing/components/` |
| Signal Flow particle geometry and painting | `src/features/landing/signal-flow/drawing.ts` |
| Signal Flow timing, preferences, and cleanup | `src/features/landing/signal-flow/useSignalFlow.ts` |
| English and Spanish copy | `src/lib/content/copy.json` |
| Localized SEO and canonical URLs | `src/lib/content/` |
| Shared brand and fallback UI | `src/ui/` |

The language menu and FAQ use native disclosures and work without JavaScript.
The canvas honors reduced motion and suspends when it goes offscreen or the
tab is hidden.

## Calendar booking

Booking uses the existing Cloudflare Pages project and the Island Build Google
Calendar. The site opens a localized email draft until the public
`VITE_TURNSTILE_SITE_KEY` build variable is configured.

1. In an Island Build Google Cloud project, enable Google Calendar API and
   configure Google Auth Platform for an internal audience. Create a Desktop
   OAuth client and download its JSON configuration outside this repository.
2. From this workspace, run `bun scripts/authorize-booking.ts /path/to/client.json`.
   Open the printed consent URL and approve access as `bryan@islandbuild.dev`.
   The helper uses a temporary loopback callback and writes the resulting
   credentials to the ignored, owner-only `.dev.vars.booking` file.
3. In Cloudflare, create a D1 database, apply
   `migrations/0001_booking_holds.sql`, and bind the database as `BOOKINGS` in
   the Pages project's Functions settings.
4. Create a Turnstile widget allowed on the site's hostnames. Add
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, and
   `TURNSTILE_SECRET_KEY` as encrypted Pages variables. Keep these values out of
   client builds. Set the widget's public site key as
   `VITE_TURNSTILE_SITE_KEY` for the preview build first.
5. On the configured preview, verify the displayed times and book a test call
   with an address you control. Confirm the invite and Meet link, cancel the test
   event in Google Calendar, then enable the site key for production.

The booking API offers weekdays 9 a.m.–5 p.m. Santo Domingo time. It checks the
authorized account's primary calendar and accepts 15-minute bookings from 24
hours to 14 days ahead. Availability and booking routes live in `functions/api/`.
D1 stores slot holds and Google event IDs. Names and email addresses are sent to
Google Calendar with the booking.

## Static production build

```sh
bun run build
```

Publish `dist/client/`. It contains prerendered HTML for both languages,
a bilingual 404, fingerprinted assets, robots.txt, a sitemap, and Cloudflare
Pages headers. The server bundle in `dist/server/` is used during prerendering.
The published site needs only a static host.

Canonical URLs default to `https://islandbuild.dev`. Set `SITE_ORIGIN` to a bare
HTTPS origin at build time to override the domain in page metadata and the sitemap.

### Production deployment

After an approved pull request merges into `main`, GitHub Actions runs
`bun run verify` and uploads `dist/client/` and the Pages Functions to the
`islandbuild` Direct Upload project. The GitHub `production` environment allows
deployments from `main` and holds these settings:

| Setting | Type | Value |
| --- | --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Variable | The account that owns the Pages project |
| `VITE_TURNSTILE_SITE_KEY` | Variable | The public Turnstile site key for production |
| `CLOUDFLARE_API_TOKEN` | Secret | An account token with Cloudflare Pages Edit access |

The build updates the static Content Security Policy with hashes of the inline
TanStack bootstrap scripts. `bun run verify` type-checks the project, checks the generated output,
localized metadata, CSP, and canvas and menu behavior, then scans for common
secret patterns.
