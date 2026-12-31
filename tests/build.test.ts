import meta from '../src/lib/content/metadata.json';
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const dist = new URL('../dist/client/', import.meta.url);
const get = (name: string) => readFileSync(new URL(name, dist), 'utf8');
const origin = new URL(Bun.env.SITE_ORIGIN || 'https://islandbuild.dev').origin;

const assetNames = readdirSync(new URL('assets/', dist));

test('two complete standalone static pages, localized SEO, mailto and route navigation', () => {
  for (const [lang, route, path, mainCopy] of [
    ['en', '/', 'index.html', 'Software built<span>around your business.'],
    ['es', '/es/', 'es/index.html', 'Software diseñado'],
  ] as const) {
    const html = get(path);
    assert.ok(html.includes('<html lang="' + lang + '"'));
    assert.ok(html.includes('href="' + origin + route + '"'));
    assert.ok(html.includes(mainCopy));
    assert.ok(html.includes(meta[lang].description));
    assert.ok(
      html.includes('hrefLang="en"') &&
        html.includes('hrefLang="es"') &&
        html.includes('hrefLang="x-default"'),
    );
    assert.ok(html.includes('href="/" hrefLang="en"'));
    assert.ok(html.includes('href="/es/" hrefLang="es"'));
    assert.ok(
      html.match(new RegExp('data-lang="' + lang + '" aria-current="page"')),
    );
    for (const section of [
      'services',
      'examples',
      'process',
      'about',
      'faq',
      'contact',
    ])
      assert.ok(html.includes('id="' + section + '"'));
    assert.ok(html.includes('<details class="lang-picker"><summary'));
    assert.ok(
      html.includes(
        lang === 'en'
          ? 'aria-label="Language: English"'
          : 'aria-label="Idioma: Español"',
      ),
    );
    assert.ok(
      !/data-theme-choice|theme-switch|hero-status|motion-button|id="pause"|id="speed"|value="100"/.test(
        html,
      ),
      'no prototype controls',
    );
    assert.ok(
      !/<html[^>]*data-theme=/.test(html),
      'no pinned server-rendered theme',
    );
    assert.ok(
      html.includes(
        '<canvas class="scene" id="scene" aria-hidden="true"></canvas>',
      ),
      'Signal Flow retained',
    );
    const bookingButtons = html.match(/aria-haspopup="dialog"/g) ?? [];
    if (bookingButtons.length) {
      assert.equal(bookingButtons.length, 2);
      assert.match(html, /<dialog[^>]+aria-labelledby="booking-title"/);
      assert.ok(!html.includes('<iframe'), 'load the booking form on request');
    }
    const subjects = [
      ...html.matchAll(/mailto:bryan@islandbuild.dev\?subject=([^&"]+)/g),
    ].map((m) => decodeURIComponent(m[1]));
    assert.equal(subjects.length, 2);
    assert.ok(
      subjects.every((s) =>
        s.includes(lang === 'es' ? 'Llamada' : '15-minute call'),
      ),
    );
    assert.equal((html.match(/<details>/g) || []).length, 4);
    assert.equal((html.match(/<h1>/g) || []).length, 1);
    assert.ok(!/<template|\sstyle=|\son(?:click|load|error)=/i.test(html));
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size, 'no duplicate IDs');
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g))
      assert.ok(ids.includes(id), 'anchor target ' + id);
    for (const [, asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))
      assert.ok(existsSync(new URL(asset.slice(1), dist)), 'asset ' + asset);
    assert.match(
      html,
      /<script type="module"[^>]*src="\/assets\//,
      'local hydration entry',
    );
    assert.match(
      html,
      /<script[^>]*data-tsr-stream-part/,
      'prerendered route state',
    );
  }
});
test('assets are local, hashed, CSP-compatible', () => {
  for (const name of assetNames) {
    assert.match(name, /-[\w-]{8}\.(?:css|js|svg)$/);
    if (name.endsWith('.css'))
      assert.ok(!/@import\b|url\(\s*["']?https?:/i.test(get('assets/' + name)));
  }
  const headers = get('_headers');
  for (const value of [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "connect-src 'self'",
    'frame-src https://challenges.cloudflare.com',
    "frame-ancestors 'none'",
    'immutable',
  ]) {
    assert.ok(headers.includes(value));
  }
  assert.ok(
    !headers.includes("'unsafe-inline'") && !headers.includes("'unsafe-eval'"),
  );
  const csp = headers
    .split('\n')
    .find((line) => line.includes('Content-Security-Policy:'));
  assert.ok(csp, 'Content-Security-Policy header');
  assert.ok(csp.length <= 2000, 'Cloudflare Pages header limit');
  const expected = ['index.html', 'es/index.html'].flatMap((path) =>
    [...get(path).matchAll(/<script\b[^>]*>([^]*?)<\/script>/gi)]
      .filter(([, script]) => script)
      .map(
        ([, script]) =>
          `'sha256-${new Bun.CryptoHasher('sha256').update(script).digest('base64')}'`,
      ),
  );
  assert.equal(expected.length, 2);
  assert.deepEqual(new Set(csp.match(/'sha256-[^']+'/g)), new Set(expected));
  const css = get('assets/' + assetNames.find((name) => name.endsWith('.css')));
  assert.ok(
    css.includes('@media(prefers-color-scheme:light){:root:not([data-theme])'),
  );
  assert.ok(
    css.includes('.lang-picker summary') &&
      css.includes('.lang-options a[aria-current=page]'),
  );
  assert.ok(
    !/\.(?:theme-btn|theme-switch|hero-status|motion-button)\b/.test(css),
  );
});
test('output has no server entrypoint or credentials; 404, sitemap, robots present', () => {
  assert.deepEqual(
    readdirSync(dist).sort(),
    [
      '404.html',
      '_headers',
      '_routes.json',
      'assets',
      'es',
      'index.html',
      'robots.txt',
      'sitemap.xml',
    ].sort(),
  );
  assert.deepEqual(JSON.parse(get('_routes.json')), {
    version: 1,
    include: ['/api/availability', '/api/book'],
    exclude: [],
  });
  assert.deepEqual(readdirSync(new URL('es/', dist)), ['index.html']);
  assert.ok(get('404.html').includes('name="robots" content="noindex"'));
  assert.ok(get('robots.txt').includes(origin + '/sitemap.xml'));
  assert.ok(get('sitemap.xml').includes('<loc>' + origin + '/</loc>'));
  assert.ok(get('sitemap.xml').includes('<loc>' + origin + '/es/</loc>'));
  const pkg = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  assert.match(pkg.packageManager, /^bun@/);
  assert.ok(pkg.dependencies['@tanstack/react-start']);
  assert.ok(existsSync(new URL('../bun.lock', import.meta.url)));
  assert.ok(!existsSync(new URL('../package-lock.json', import.meta.url)));
  assert.doesNotMatch(
    get('404.html'),
    /data-tsr-stream-part|rel="modulepreload"|<script type="module"/,
  );
});
