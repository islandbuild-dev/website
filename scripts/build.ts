import { rm } from 'node:fs/promises';
import { createBuilder } from 'vite';
import metadata from '../src/lib/content/metadata.json' with { type: 'json' };
import { siteOrigin } from '../src/lib/site-origin.ts';

const origin = siteOrigin(Bun.env.SITE_ORIGIN);
const output = new URL('../dist/', import.meta.url);
const client = new URL('client/', output);

await rm(output, { recursive: true, force: true });
await (await createBuilder()).buildApp();

const url = (path: string) => new URL(path, origin).href;
const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const alternates = [
  ...Object.entries(metadata).map(([lang, page]) => [lang, page.route]),
  ['x-default', '/'],
].map(([lang, route]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${xml(url(route))}"/>`).join('');

const entries = Object.values(metadata).map(({ route }) => (
  `  <url><loc>${xml(url(route))}</loc>${alternates}</url>`
));

await Bun.write(new URL('robots.txt', client), `User-agent: *\nAllow: /\nSitemap: ${url('/sitemap.xml')}\n`);
await Bun.write(new URL('sitemap.xml', client), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...entries,
  '</urlset>',
  '',
].join('\n'));

// Cloudflare serves this document at any missing URL, where the /404 route
// state would not match. Skip hydration for this document.
const fallback = new URL('404.html', client);
const fallbackHtml = await Bun.file(fallback).text();
await Bun.write(fallback, fallbackHtml
  .replace(/<script\b[^>]*(?:data-tsr-stream-part|type="module")[^>]*>[^]*?<\/script>/gi, '')
  .replace(/<link\b[^>]*rel="modulepreload"[^>]*>/gi, ''));

// Authorize the exact bootstrap emitted in each static document.
const hashes = new Set<string>();
const pages = [...Object.values(metadata).map(({ route }) => `${route.slice(1)}index.html`), '404.html'];
for (const page of pages) {
  const html = await Bun.file(new URL(page, client)).text();
  for (const [, script] of html.matchAll(/<script\b[^>]*>([^]*?)<\/script>/gi)) {
    if (script) hashes.add(`'sha256-${new Bun.CryptoHasher('sha256').update(script).digest('base64')}'`);
  }
}
const headersFile = new URL('_headers', client);
const headers = await Bun.file(headersFile).text();
const scriptPolicy = ["script-src 'self'", ...hashes].join(' ');
await Bun.write(headersFile, headers.replace("script-src 'self'", scriptPolicy));

console.log('Static Cloudflare Pages output is ready in dist/client/.');
