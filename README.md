# Island Build — Studio website

The approved Island Build Studio landing page, English and Spanish, with the
original black/orange design, automatic system light/dark theme and Signal Flow canvas
animation. This repository is private; no deployment is configured here.

## Development and production

Requirements: Bun 1.4.4 or compatible newer version. There are no third-party dependencies. Bun 1.4.4 intentionally omits an empty lockfile for this dependency-free project; commit bun.lock if dependencies are introduced later.

```sh
bun run build
bun run verify
```

The build and regression tests run exclusively with Bun (including its native test runner). There is no Node.js or npm requirement. The build writes `dist/`. Verification builds, tests the HTML/output contract,
exercises the actual emitted JavaScript using DOM and Canvas mocks, and checks
source and generated files for common secret patterns and sensitive filenames.

- `src/pages/en.html` and `src/pages/es.html`: localized content and markup.
- `src/metadata.json`: localized SEO metadata.
- `src/site.css`: approved responsive visual design.
- `src/runtime.js`: original Signal Flow geometry, system theme and motion preferences.
- `src/theme-init.js`: applies the system theme before first paint.
- `public/_headers`: Cloudflare Pages security headers and immutable asset cache.
- `scripts/build.mjs`: reproducible static build; no network requests.
- `tests/`: static output and interaction regression tests.

Canonical metadata defaults to the intended business domain
`https://islandbuild.dev`. Override with a bare HTTPS `SITE_ORIGIN` at build time
if a different canonical hostname is chosen.

## Cloudflare Pages configuration (not deployed)

| Setting | Value |
| --- | --- |
| Production branch | main |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `bun run build` |
| Build output directory | `dist` |
| Build image | Version 3 |
| Environment variable | `BUN_VERSION=1.4.4` |
| Environment variable | `SKIP_DEPENDENCY_INSTALL=1` |

Disable automatic dependency installation on Pages to avoid invoking another package manager. No install step is needed for this zero-dependency build.

Deployable output is static HTML, CSS, JavaScript, favicon, XML/text and headers.
English is `/`; Spanish is `/es/` (Pages serves directory index files).
The compact language dropdown uses regular links and works with JS disabled.
The theme always follows the system light/dark preference, including when
JavaScript is disabled; saved manual theme and motion settings are ignored.
Signal Flow runs at the original maximum speed without the prototype controls,
honors the system reduced-motion preference, and suspends when the hero is
offscreen or the document is hidden. The contact
buttons open localized email drafts; no message is sent automatically.
No server, database, API keys, Pages Functions or Workers runtime required.

The earlier Laravel Rust v0.1.3 starter overlay is not the deployment runtime:
the approved landing content and Canvas geometry do not need a backend, so this
build produces genuinely static Pages output without Laravel or Rust.

## Verification scope

The static build and tests are executable without network dependencies. The
local checks exercise layout-independent particle geometry at five widths,
system theme, reduced-motion and menu behavior, both navigation destinations
and locale metadata, links and local assets. They do not replace live visual
or accessibility testing in a browser. The secret check is a heuristic,
not a guarantee against every possible credential format. No cloud deployment
or live Cloudflare environment has been tested or enabled.
