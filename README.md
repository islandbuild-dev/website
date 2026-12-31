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
tab is hidden. Contact links open a localized email draft.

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

### Cloudflare Pages settings

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `bun install --frozen-lockfile && bun run build` |
| Build output directory | `dist/client` |
| Build image | Version 3 |
| Environment variables | `BUN_VERSION=1.4.4`, `SKIP_DEPENDENCY_INSTALL=1` |

The build updates the static Content Security Policy with hashes of the inline
TanStack bootstrap scripts. `bun run verify` type-checks the project, checks the generated output,
localized metadata, CSP, and canvas and menu behavior, then scans for common
secret patterns.
