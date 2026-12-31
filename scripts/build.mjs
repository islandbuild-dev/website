import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const metadata = JSON.parse(await readFile(join(src, 'metadata.json'), 'utf8'));
const origin = new URL(process.env.SITE_ORIGIN || 'https://islandbuild.dev');
if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
  throw new Error('SITE_ORIGIN must be a bare HTTPS origin.');
}
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const url = path => new URL(path, origin).href;
await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'assets'), { recursive: true });
await mkdir(join(dist, 'es'), { recursive: true });

async function asset(base, ext, content) {
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 16);
  const name = base + '.' + hash + '.' + ext;
  await writeFile(join(dist, 'assets', name), content);
  return '/assets/' + name;
}
const css = await asset('studio', 'css', await readFile(join(src, 'site.css'), 'utf8'));
const init = await asset('theme', 'js', await readFile(join(src, 'theme-init.js'), 'utf8'));
const runtime = await asset('studio', 'js', (await readFile(join(src, 'runtime.js'), 'utf8'))
  .replace('/* MOTION_LABELS */{}', JSON.stringify(Object.fromEntries(Object.entries(metadata).map(([lang, meta]) => [lang, meta.motion])))));
const icon = await asset('favicon', 'svg', await readFile(join(root, 'public', 'favicon.svg'), 'utf8'));
const alternates = Object.entries(metadata).map(([lang, meta]) => '<link rel="alternate" hreflang="' + lang + '" href="' + escape(url(meta.route)) + '">').join('\n');
const head = (lang, m) => `<!doctype html>
<html lang="${lang}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${escape(m.title)}</title>
<meta name="description" content="${escape(m.description)}">
<link rel="canonical" href="${escape(url(m.route))}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${escape(url('/'))}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(m.title)}">
<meta property="og:description" content="${escape(m.description)}">
<meta property="og:url" content="${escape(url(m.route))}">
<meta property="og:site_name" content="Island Build">
<meta property="og:locale" content="${lang === 'es' ? 'es_DO' : 'en_US'}">
<link rel="icon" type="image/svg+xml" href="${icon}">
<script src="${init}"></script>
<link rel="stylesheet" href="${css}">
<script defer src="${runtime}"></script>
</head>
<body>
`;
for (const [lang, meta] of Object.entries(metadata)) {
  const body = await readFile(join(src, 'pages', lang + '.html'), 'utf8');
  const file = join(dist, lang === 'en' ? 'index.html' : 'es/index.html');
  await writeFile(file, head(lang, meta) + body + '</body>\n</html>\n');
}
const notFound = `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Island Build — Page not found / Página no encontrada</title><script src="${init}"></script><link rel="stylesheet" href="${css}"></head><body><main class="wrap section"><h1>Page not found.</h1><p lang="es">Página no encontrada.</p><p><a class="primary" href="/">English →</a> <a class="secondary" href="/es/" lang="es">Español →</a></p></main></body></html>`;
await writeFile(join(dist, '404.html'), notFound + '\n');
await copyFile(join(root, 'public', '_headers'), join(dist, '_headers'));
await writeFile(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + url('/sitemap.xml') + '\n');
await writeFile(join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + Object.values(metadata).map(meta => '  <url><loc>' + escape(url(meta.route)) + '</loc>' + Object.entries(metadata).map(([lang,m]) => '<xhtml:link rel="alternate" hreflang="' + lang + '" href="' + escape(url(m.route)) + '"/>').join('') + '<xhtml:link rel="alternate" hreflang="x-default" href="' + escape(url('/')) + '"/></url>').join('\n') + '\n</urlset>\n');
console.log('Built both static locale pages, shared fingerprinted assets, 404, SEO files, and Cloudflare Pages headers in dist/.');
