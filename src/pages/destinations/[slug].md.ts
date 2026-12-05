import type { APIRoute } from 'astro';
import { getDestinations, type Destination } from '@/lib/content';
import { guideMarkdown } from '@/lib/markdown';

// Version texte de chaque guide pour les assistants IA : /destinations/<pays>.md
export async function getStaticPaths() {
  return (await getDestinations()).map((d) => ({ params: { slug: d.id }, props: { d } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(guideMarkdown((props as { d: Destination }).d), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
