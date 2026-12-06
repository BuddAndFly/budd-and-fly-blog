import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { getDestinations, type Destination } from '@/lib/content';

// Guide complet en JSON (mêmes données que la page) : /guides/<slug>.json
export async function getStaticPaths() {
  return (await getDestinations()).map((d) => ({ params: { slug: d.id }, props: { d } }));
}

export const GET: APIRoute = ({ props }) => {
  const d = (props as { d: Destination }).d;
  const { status, ...data } = d.data as Destination['data'] & { status?: string };
  const body = { slug: d.id, url: `${SITE.url}/destinations/${d.id}/`, pdf: `${SITE.url}/pdf/${d.id}.pdf`, ...data };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
