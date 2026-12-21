// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { legacyRedirects } from './src/data/redirects.mjs';
import { readFileSync, readdirSync } from 'node:fs';

// Date de dernière mise à jour de chaque guide et article, pour le plan du site (lastmod).
const lastmod = new Map();
// Pages villes non indexées (noindex) : exclues du plan du site, sauf celles marquées « index: true ».
const indexedCities = new Set();
for (const f of readdirSync('./src/content/destinations')) {
  const d = JSON.parse(readFileSync(`./src/content/destinations/${f}`, 'utf8'));
  const slug = f.replace(/\.json$/, '');
  lastmod.set(`/destinations/${slug}/`, d.updatedAt);
  for (const c of d.cities ?? []) if (c.index) indexedCities.add(`/destinations/${slug}/${c.slug}/`);
}
/** @param {string} path */
const isCityPage = (path) => /^\/destinations\/[^/]+\/[^/]+\/$/.test(path) && !path.endsWith('/imprimer/');
for (const f of readdirSync('./src/content/articles')) {
  const m = readFileSync(`./src/content/articles/${f}`, 'utf8').match(/^updatedAt: "?([0-9-]+)"?/m);
  if (m) lastmod.set(`/blog/${f.replace(/\.md$/, '')}/`, m[1]);
}

// L'appli n'est pas encore publique : les anciens liens /app mènent à l'inscription des testeurs.
const APP_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe5qx-D1X0tWbThLhI6g9IqqvhO19gcMHBIATzoRyxUgaSLzg/viewform?usp=header';

export default defineConfig({
  site: 'https://buddandfly.com',
  trailingSlash: 'always',
  // Styles intégrés à chaque page : pas d'aller-retour bloquant avant le premier affichage (GitHub Pages ne garde les fichiers en cache que 10 minutes).
  build: { format: 'directory', inlineStylesheets: 'always' },
  // Navigation fluide : la page suivante est préchargée au survol ou au toucher d'un lien.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  redirects: {
    // Une seule adresse de sortie : aujourd'hui l'inscription testeur, plus tard les stores.
    '/app': APP_URL,
    ...legacyRedirects,
  },
  integrations: [
    sitemap({
      // Les versions imprimables et les pages techniques ne vont pas dans le plan du site.
      filter: (page) => { const path = new URL(page).pathname; return !page.includes('/imprimer/') && !path.startsWith('/recherche') && !path.startsWith('/apercu') && !page.includes('/404') && (!isCityPage(path) || indexedCities.has(path)); },
      serialize(item) {
        const path = new URL(item.url).pathname;
        const date = lastmod.get(path) ?? lastmod.get(path.split('/').slice(0, 3).join('/') + '/');
        if (date) item.lastmod = new Date(`${date}T12:00:00Z`).toISOString();
        return item;
      },
    }),
  ],
});
