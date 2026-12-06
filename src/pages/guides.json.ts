import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { getDestinations } from '@/lib/content';

// Index des guides pour l'application Budd&Fly (et tout réutilisateur) : /guides.json, puis /guides/<slug>.json pour le détail.
export const GET: APIRoute = async () => {
  const guides = (await getDestinations()).map((d) => ({
    slug: d.id,
    name: d.data.name,
    continent: d.data.continent,
    summary: d.data.summary,
    updatedAt: d.data.updatedAt,
    advisory: d.data.advisory?.level ?? null,
    image: d.data.hero?.src ? new URL(d.data.hero.src, SITE.url).href : null,
    url: `${SITE.url}/destinations/${d.id}/`,
    pdf: `${SITE.url}/pdf/${d.id}.pdf`,
    markdown: `${SITE.url}/destinations/${d.id}.md`,
    json: `${SITE.url}/guides/${d.id}.json`,
  }));
  const body = { source: SITE.url, generatedAt: new Date().toISOString(), count: guides.length,
    note: "Guides Budd&Fly. Informations d'entrée, santé et sécurité vérifiées sur France Diplomatie aux dates indiquées (checkedAt), mises à jour chaque semaine.", guides };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
