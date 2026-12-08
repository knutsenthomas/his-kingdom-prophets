import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { canonicalUrlFor, SITE_ORIGIN } from '../src/lib/seo-urls.js';
import { renderSeoPage, seoPages, staticSeoPages } from '../scripts/static-seo.js';

const source = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const inspect = (html, url) => {
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url]);
  assert.ok(html.includes(`<meta property="og:url" content="${url}"`));
  assert.ok(html.includes(`<meta name="twitter:url" content="${url}"`));
  assert.doesNotMatch(html, /https:\/\/hkpc\.no/);
};

test('canonical URLs use the serving host without query, hash, or alternate slash', () => {
  assert.equal(canonicalUrlFor('/'), 'https://www.hkpc.no/');
  assert.equal(canonicalUrlFor('/admission/?lang=en#apply'), 'https://www.hkpc.no/admission');
  assert.equal(canonicalUrlFor('personvern'), 'https://www.hkpc.no/personvern');
});

test('sitemap and robots point to the canonical host without fake language alternatives', async () => {
  const [sitemap, robots, index] = await Promise.all(['public/sitemap.xml', 'public/robots.txt', 'index.html'].map(source));
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.deepEqual(locations, [canonicalUrlFor('/'), ...Object.keys(seoPages).map(canonicalUrlFor)]);
  assert.equal(new Set(locations).size, locations.length);
  assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
  assert.doesNotMatch(sitemap + index, /hreflang=/);
  inspect(index, canonicalUrlFor('/'));
});

test('Vercel serves the seven generated heads before the unchanged SPA fallback', async () => {
  const config = JSON.parse(await source('vercel.json'));
  assert.deepEqual(config.rewrites, [
    { source: `/:page(${Object.keys(seoPages).join('|')})`, destination: '/_seo/:page.html' },
    { source: '/(.*)', destination: '/index.html' },
  ]);
  assert.ok(config.redirects.some(rule => rule.source === '/opptak' && rule.destination === '/admission' && rule.permanent));
  assert.ok(config.headers.some(rule => rule.source === '/apper' &&
    rule.headers.some(header => header.key === 'X-Robots-Tag' && header.value.includes('noindex'))));
});

test('build emits a distinct canonical head, schema and unchanged app shell for every sitemap subpage', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'hkpc-seo-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const index = await source('index.html');
  const built = index.replace('/src/main.jsx', '/assets/test-build.js');
  await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'index.html'), built);
  await staticSeoPages().writeBundle({ dir });
  assert.deepEqual(await readdir(join(dir, '_seo')), Object.keys(seoPages).map(slug => slug + '.html').sort());
  assert.equal(await readFile(join(dir, 'index.html'), 'utf8'), built);
  for (const [slug, [title]] of Object.entries(seoPages)) {
    const html = await readFile(join(dir, '_seo', slug + '.html'), 'utf8');
    const url = canonicalUrlFor(slug);
    inspect(html, url);
    assert.ok(html.includes(`<title>${title}</title>`));
    assert.ok(html.includes('src="/assets/test-build.js"'));
    assert.ok(html.includes('<div id="root"></div>'));
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
    assert.deepEqual(graph.filter(x => x['@type'] === 'WebPage').map(x => x.url), [url]);
    assert.ok(!graph.some(x => x['@type'] === 'FAQPage'));
  }
});

test('ambiguous template canonical tags fail rather than publishing two canonical URLs', async () => {
  const index = await source('index.html');
  assert.throws(() => renderSeoPage(index + '<link rel="canonical" href="x" />', 'about', seoPages.about), /Expected one SEO template field/);
});
