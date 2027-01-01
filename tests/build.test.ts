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
    ['en', '/', 'index.html', 'Tell me what slows your business down. <span>I’ll build the fix.</span>'],
    ['es', '/es/', 'es/index.html', 'Dime qué frena tu negocio. <span>Yo construyo la solución.</span>'],
  ] as const) {
    const html = get(path);
    assert.ok(html.includes('<html lang="' + lang + '"'));
    assert.ok(html.includes('href="' + origin + route + '"'));
    assert.ok(html.replaceAll('&#x27;', "'").includes(`<h1>${mainCopy}</h1>`));
    assert.ok(html.includes(`<title>${meta[lang].title}</title>`));
    assert.ok(html.includes('href="https://www.linkedin.com/in/brya0x"'));
    assert.doesNotMatch(html, /whatsapp|wa\.me/i);
    assert.ok(html.includes(lang === 'es' ? 'Ejemplo conceptual' : 'Conceptual example'));
    assert.ok(html.includes(lang === 'es' ? '10 años de experiencia' : '10 years of software'));
    assert.ok(html.includes('© 2027 Island Build'));
    const services = html.split('id="services"')[1].split('</section>')[0];
    const development = html.split('id="development"')[1].split('</section>')[0];
    assert.ok(development.includes(lang === 'es' ? 'Desarrollo con agentes de IA' : 'Agentic development'));
    assert.ok(development.includes('Model Context Protocol') && development.includes('skills'));
    const flow = development.split('id="idea-to-solution"')[1].split('</figure>')[0];
    assert.ok(flow.includes(lang === 'es' ? 'De la idea a la solución' : 'From idea to solution'));
    const steps = [...flow.matchAll(/<small aria-hidden="true">(\d+)<\/small>([^<]+)<\/strong>/g)];
    assert.deepEqual(steps.map((step) => step[1]), ['01', '02', '03', '04', '05', '06']);
    assert.deepEqual(steps.slice(3, 5).map((step) => step[2]), lang === 'es' ? ['Pruebas', 'Revisión'] : ['Testing', 'Review']);
    const groups = [...flow.matchAll(/<ul role="list">(.*?)<\/ul>/g)];
    assert.equal(groups.length, 2);
    for (const group of groups) assert.equal(group[1].match(/class="check-icon"/g)?.length, 3);
    const titles = (html: string) => [...html.matchAll(/<strong>([^<]+)<\/strong>/g)].map((match) => match[1]);
    assert.deepEqual(titles(groups[0][1]), lang === 'es'
      ? ['Pruebas unitarias', 'Pruebas de integración', 'Pruebas de UX']
      : ['Unit tests', 'Integration tests', 'UX testing']);
    assert.deepEqual(titles(groups[1][1]), lang === 'es'
      ? ['Revisión de seguridad', 'SEO y observabilidad', 'Experiencia UX/UI']
      : ['Security reviews', 'SEO &amp; observability', 'UX/UI experience']);
    assert.equal(development.match(/<h3>/g)?.length, 3);
    assert.equal(services.match(/<li>/g)?.length, 3);
    assert.ok(services.includes(lang === 'es' ? 'borradores de cotizaciones' : 'Draft quotes from a request'));
    assert.ok(services.includes(lang === 'es' ? 'Tu primera automatización en dos semanas.' : 'Your first automation in two weeks, from US$1,500.'));
    const liveBooking = Boolean(Bun.env.VITE_TURNSTILE_SITE_KEY?.trim());
    const call = lang === 'es'
      ? (liveBooking ? 'Reserva 15 minutos' : 'Solicita una llamada de 15 minutos')
      : (liveBooking ? 'Book 15 minutes' : 'Request a 15-minute call');
    for (const id of ['hero', 'contact', 'faq']) {
      const section = html.split(`id="${id}"`)[1].split('</section>')[0];
      if (id !== 'faq') {
        assert.ok(section.includes('href="mailto:bryan@islandbuild.dev">bryan@islandbuild.dev</a>'));
        assert.ok(section.includes(call));
      }
      if (id === 'contact') {
        assert.ok(section.includes('Santo Domingo'));
        assert.ok(section.includes(lang === 'es' ? 'Este de EE. UU.' : 'US Eastern'));
        assert.ok(section.includes('(EST)') && section.includes('(EDT)'));
      }
      if (id !== 'contact') {
        if (id === 'hero') {
          assert.ok(section.includes(lang === 'es'
            ? 'Aplicaciones, sitios web y automatizaciones, con 10 años de experiencia en software.'
            : 'Apps, websites and automations, built on 10 years of software experience.'));
        } else {
          assert.ok(section.includes(lang === 'es' ? 'hasta dos herramientas conectadas' : 'up to two connected tools'));
        }
        assert.equal(section.includes(lang === 'es' ? 'cuando me das los accesos' : 'when you provide the required access'), id === 'faq');
        assert.equal(section.includes(lang === 'es' ? 'no incluye suscripciones de terceros' : 'Third-party subscriptions are not included'), id === 'faq');
        if (lang === 'en' && id === 'faq') assert.ok(section.includes('From US$1,500'));
      }
    }
    if (lang === 'es') assert.doesNotMatch(html, /US\$|USD|1,500/);
    assert.ok(html.includes(meta[lang].description));
    const card = `share-${lang}.png`;
    assert.ok(html.includes(`property="og:image" content="${origin}/${card}"`));
    assert.ok(html.includes(`name="twitter:image" content="${origin}/${card}"`));
    const png = readFileSync(new URL(card, dist));
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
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
    assert.equal(subjects.length, liveBooking ? 3 : 2);
    assert.ok(
      subjects.every((s) =>
        s.includes(lang === 'es' ? 'Llamada' : '15-minute call'),
      ),
    );
    assert.equal((html.match(/<details open="">/g) || []).length, 4);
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
test('About uses the optimized portrait with localized alt text and reserved space', () => {
  const portrait = readFileSync(new URL('bryan-astacio.webp', dist));
  assert.equal(portrait.toString('ascii', 8, 12), 'WEBP');
  assert.ok(portrait.length < 100_000);
  for (const [path, alt] of [
    ['index.html', 'Bryan Astacio, founder of Island Build'],
    ['es/index.html', 'Bryan Astacio, fundador de Island Build'],
  ]) {
    const about = get(path).split('id="about"')[1].split('</section>')[0];
    const img = about.match(/<img\b[^>]+>/)?.[0];
    assert.ok(img);
    assert.ok(img.includes('src="/bryan-astacio.webp"'));
    assert.ok(img.includes(`alt="${alt}"`));
    assert.match(img, /width="800"/);
    assert.match(img, /height="800"/);
    assert.match(img, /loading="lazy"/);
    assert.doesNotMatch(about, />BA</);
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
      'bryan-astacio.webp',
      'es',
      'index.html',
      'robots.txt',
      'share-en.png',
      'share-es.png',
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

test('both languages prerender the interactive sections and expanded native FAQ', () => {
  for (const path of ['index.html', 'es/index.html']) {
    const html = get(path);
    const section = (id: string) => html.split(`id="${id}"`)[1].split('</section>')[0];
    const services = section('services');
    assert.equal(services.match(/aria-pressed=/g)?.length, 3);
    assert.ok(services.includes('<figcaption>'));
    assert.ok(!services.includes('<select'));
    const example = section('examples');
    assert.equal(example.match(/type="radio"/g)?.length, 2);
    assert.equal(example.match(/class="manual"/g)?.length, 3);
    assert.equal(example.match(/class="automatic"/g)?.length, 3);
    assert.equal(section('process').match(/class="workflow-art"/g)?.length, 3);
    assert.match(section('faq'), /aria-controls="answers"/);
    assert.match(section('contact'), /<textarea\b/);
  }
});
