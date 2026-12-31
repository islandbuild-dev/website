import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url);
const get = name => readFileSync(new URL(name, dist), 'utf8');
const origin = new URL(Bun.env.SITE_ORIGIN || 'https://islandbuild.dev').origin;
const meta = JSON.parse(readFileSync(new URL('../src/metadata.json', import.meta.url), 'utf8'));
const assetNames = readdirSync(new URL('assets/', dist));

test('two complete standalone static pages, localized SEO, mailto and route navigation', () => {
  for (const [lang, route, path, mainCopy] of [
    ['en','/','index.html','Software built<span>around your business.'],
    ['es','/es/','es/index.html','Software diseñado']
  ]) {
    const html = get(path);
    assert.ok(html.includes('<html lang="' + lang + '"'));
    assert.ok(html.includes('href="' + origin + route + '"'));
    assert.ok(html.includes(mainCopy));
    assert.ok(html.includes(meta[lang].description));
    assert.ok(html.includes('hreflang="en"') && html.includes('hreflang="es"') && html.includes('hreflang="x-default"'));
    assert.ok(html.includes('href="/" hreflang="en"'));
    assert.ok(html.includes('href="/es/" hreflang="es"'));
    assert.ok(html.match(new RegExp('data-lang="' + lang + '" aria-current="page"')));
    for (const section of ['services','examples','process','about','faq','contact']) assert.ok(html.includes('id="' + section + '"'));
    assert.ok(html.includes('<details class="lang-picker"><summary'));
    assert.ok(html.includes(lang==='en'?'aria-label="Language: English"':'aria-label="Idioma: Español"'));
    assert.ok(!/data-theme-choice|theme-switch|hero-status|motion-button|id="pause"|id="speed"|value="100"/.test(html),'no prototype controls');
    assert.ok(!/<html[^>]*data-theme=/.test(html),'no pinned server-rendered theme');
    assert.ok(html.includes('<canvas class="scene" id="scene" aria-hidden="true"></canvas>'),'Signal Flow retained');
    assert.equal((html.match(/mailto:bryan@islandbuild.dev\?subject=/g)||[]).length, 2);
    const subjects = [...html.matchAll(/mailto:bryan@islandbuild.dev\?subject=([^&"]+)/g)].map(m=>decodeURIComponent(m[1]));
    assert.ok(subjects.every(s => s.includes(lang === 'es' ? 'Llamada' : '15-minute call')));
    assert.equal((html.match(/<details>/g)||[]).length, 4);
    assert.equal((html.match(/<h1>/g)||[]).length, 1);
    assert.ok(!/<template|<script>(?!\s*<\/script>)|\sstyle=|\son(?:click|load|error)=/i.test(html));
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,'no duplicate IDs');
    for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id),'anchor target ' + id);
    for (const [,asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assert.ok(existsSync(new URL(asset.slice(1),dist)), 'asset ' + asset);
    // Approved copy and all content structure remain unchanged from localized source.
    assert.ok(html.includes(readFileSync(new URL('../src/pages/' + lang + '.html',import.meta.url),'utf8')));
  }
});
test('assets are local, hashed, CSP-compatible and executable', async () => {
  assert.equal(assetNames.length,4);
  for(const name of assetNames){
    const bytes=readFileSync(new URL('assets/'+name,dist));
    const digest=new Bun.CryptoHasher('sha256').update(bytes).digest('hex').slice(0,16);
    assert.ok(name.includes('.'+digest+'.'));
    if(name.endsWith('.js')) {
      const result = await Bun.build({entrypoints:[new URL('assets/'+name,dist).pathname],target:'browser',write:false});
      assert.ok(result.success, 'Bun compilation: ' + name);
    }
    if(name.endsWith('.css')) assert.ok(!/@import\b|url\(\s*["']?https?:/i.test(bytes.toString()));
  }
  const headers=get('_headers');
  for(const value of ["default-src 'none'","script-src 'self'","style-src 'self'","connect-src 'none'","frame-ancestors 'none'","immutable"]) assert.ok(headers.includes(value));
  assert.ok(!headers.includes("'unsafe-inline'")&&!headers.includes("'unsafe-eval'"));
  const css=get('assets/'+assetNames.find(name=>name.endsWith('.css')));
  assert.ok(css.includes('@media(prefers-color-scheme:light){:root:not([data-theme])'));
  assert.ok(css.includes('.lang-picker summary')&&css.includes('.lang-options a[aria-current=page]'));
  assert.ok(!/\.(?:theme-btn|theme-switch|hero-status|motion-button)\b/.test(css));
});
test('output has no server entrypoint or credentials; 404, sitemap, robots present', () => {
 assert.deepEqual(readdirSync(dist).sort(),['404.html','_headers','assets','es','index.html','robots.txt','sitemap.xml'].sort());
 assert.deepEqual(readdirSync(new URL('es/',dist)),['index.html']);
 assert.ok(get('404.html').includes('name="robots" content="noindex"'));
 assert.ok(get('robots.txt').includes(origin + '/sitemap.xml'));
 assert.ok(get('sitemap.xml').includes('<loc>' + origin + '/</loc>'));
 assert.ok(get('sitemap.xml').includes('<loc>' + origin + '/es/</loc>'));
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(pkg.dependencies||{}).length,0);
 assert.equal(Object.keys(pkg.devDependencies||{}).length,0);
 assert.match(pkg.packageManager,/^bun@/);
 assert.equal(pkg.engines.node,undefined);
 assert.ok(Object.values(pkg.scripts).every(command=>command.startsWith('bun')));
 assert.ok(!existsSync(new URL('../package-lock.json',import.meta.url)));
 assert.ok(!existsSync(new URL('../.node-version',import.meta.url)));
 // Bun 1.4.4 removes an empty lockfile when the project has no dependencies.
 // If dependencies are introduced later, commit the resulting bun.lock.
});
