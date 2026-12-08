import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalUrlFor } from '../src/lib/seo-urls.js';

// These are the public landing pages in the sitemap, excluding the home page.
export const seoPages = {
  admission: ['Opptak og søknad | HKPC', 'Les om opptak, studietilbud og hvordan du søker His Kingdom Prophetic Community.'],
  about: ['Om oss | His Kingdom Prophetic Community', 'Bli kjent med HKPC, vårt bibelske fundament, visjonen vår og staben.'],
  hkm: ['His Kingdom Ministry | HKPC', 'Bli kjent med modertjenesten bak HKPC og arbeidet innen undervisning, misjon og podcast.'],
  support: ['Kontakt og support | HKPC', 'Kontakt HKPC og finn hjelp med spørsmål om bibelskolen og studiehverdagen.'],
  personvern: ['Personvernerklæring | HKPC', 'Les hvordan His Kingdom Prophetic Community behandler personopplysninger.'],
  terms: ['Bruksvilkår | HKPC', 'Les vilkårene for His Kingdom Prophetic Community.'],
  accessibility: ['Tilgjengelighet | HKPC', 'Les HKPCs tilgjengelighetserklæring og hvordan du sier fra om en hindring.'],
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function replaceOne(html, pattern, render) {
  if ([...html.matchAll(pattern)].length !== 1) {
    throw new Error(`Expected one SEO template field: ${pattern}`);
  }
  return html.replace(pattern, render);
}

export function renderSeoPage(template, slug, [title, description]) {
  const url = canonicalUrlFor(slug);
  let html = replaceOne(template, /<title>[^<]*<\/title>/g, () => `<title>${escapeHtml(title)}</title>`);
  html = replaceOne(html, /(<link rel="canonical" href=")[^"]*(")/g, (_, open, end) => open + url + end);
  for (const [attr, key, value] of [
    ['name', 'title', title], ['name', 'description', description],
    ['property', 'og:title', title], ['property', 'og:description', description], ['property', 'og:url', url],
    ['name', 'twitter:title', title], ['name', 'twitter:description', description], ['name', 'twitter:url', url],
  ]) {
    const pattern = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`, 'g');
    html = replaceOne(html, pattern, (_, open, end) => open + escapeHtml(value) + end);
  }
  // Keep the organization/site context, but do not copy the home page's FAQ or WebPage to other routes.
  return replaceOne(html, /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, open, json, close) => {
    const data = JSON.parse(json);
    const graph = data['@graph'].filter(item => ['WebSite', 'EducationalOrganization'].includes(item['@type']));
    const site = graph.find(item => item['@type'] === 'WebSite');
    if (!site) throw new Error('Missing WebSite in SEO template');
    graph.push({ '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, isPartOf: { '@id': site['@id'] } });
    const safeJson = JSON.stringify({ '@context': data['@context'], '@graph': graph }).replace(/</g, '\\u003c');
    return open + safeJson + close;
  });
}

export function staticSeoPages() {
  return {
    name: 'hkpc-static-seo-pages',
    apply: 'build',
    async writeBundle({ dir }) {
      const template = await readFile(join(dir, 'index.html'), 'utf8');
      const target = join(dir, '_seo');
      await mkdir(target, { recursive: true });
      await Promise.all(Object.entries(seoPages).map(([slug, page]) =>
        writeFile(join(target, `${slug}.html`), renderSeoPage(template, slug, page))
      ));
    },
  };
}
