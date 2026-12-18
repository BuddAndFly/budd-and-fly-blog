import type { APIRoute } from 'astro';
import { getArticles, getDestinations } from '@/lib/content';

// Index de la page /recherche/, chargé à part pour que la page s'affiche tout de suite.
// t = type, n = titre, d = description, u = adresse, i = vignette, s = mots en plus (titre et description sont aussi cherchés).
export const GET: APIRoute = async () => {
  const [articles, destinations] = await Promise.all([getArticles(), getDestinations()]);
  const thumb = (src?: string | null) => (src ? src.replace(/\.jpe?g$/i, '-400.webp') : '');
  const names = new Map(destinations.map((d) => [d.id, d.data.name]));
  const words = (list: string[]) => [...new Set(list.filter(Boolean))].join(' ');

  const index = [
    ...destinations.map((d) => ({
      t: 'Guide', n: d.data.name, d: d.data.summary, u: `/destinations/${d.id}/`, i: thumb(d.data.hero?.src),
      s: words(d.data.cities.map((c) => c.name)),
    })),
    ...destinations.flatMap((d) => d.data.cities.map((c) => ({
      t: `Étape · ${d.data.name}`, n: c.name, d: c.summary, u: `/destinations/${d.id}/${c.slug}/`, i: thumb(c.photo?.src),
      s: words(c.see.map((x) => x.name)),
    }))),
    ...articles.map((a) => ({
      t: `Article · ${a.data.category}`, n: a.data.title, d: a.data.description, u: `/blog/${a.id}/`, i: thumb(a.data.hero?.src),
      s: words([...a.data.enBref, ...a.data.destinations.map((x) => names.get(x) ?? x),
        ...(a.body ?? '').split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3))]),
    })),
  ];
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
