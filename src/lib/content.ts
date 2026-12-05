import { getCollection, type CollectionEntry } from 'astro:content';
import { SHOW_DRAFTS } from '@/data/site';
import { PROFILES } from '@/data/visa';

export type Destination = CollectionEntry<'destinations'>;
export type Article = CollectionEntry<'articles'>;

/** Guides visibles : validés en production, tous en aperçu de relecture. */
export async function getDestinations() {
  const all = await getCollection('destinations');
  return all
    .filter((d) => SHOW_DRAFTS || d.data.status === 'valide')
    .sort((a, b) => a.data.priority - b.data.priority);
}

export async function getArticles() {
  const all = await getCollection('articles');
  return all
    .filter((a) => SHOW_DRAFTS || a.data.status === 'valide')
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || b.data.publishedAt.localeCompare(a.data.publishedAt));
}

export const isDraft = (e: { data: { status: string } }) => e.data.status !== 'valide';

export const profileLabel = (id: string) =>
  id === 'tous' ? 'Tous les profils' : (PROFILES as Record<string, { name: string }>)[id]?.name ?? id;

/** Une date ISO (2026-11-22) en français lisible. */
export function frDate(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Un guide n'est publiable que si toutes ses infos sensibles sont datées et qu'une personne l'a relu. */
export function missingChecks(d: Destination) {
  const missing: string[] = [];
  if (!d.data.entry.checkedAt) missing.push('Entrée et formalités');
  if (!d.data.health.checkedAt) missing.push('Santé');
  if (!d.data.safety?.checkedAt) missing.push('Sécurité');
  if (!d.data.author) missing.push('Auteur');
  if (!d.data.reviewer) missing.push('Relecture');
  return missing;
}

/** Nom court d'une étape pour la repérer dans un texte : « Naples et la côte amalfitaine » -> « Naples », « Ubud (Bali) » -> « Ubud ». */
export const cityKey = (name: string) => name.replace(/\s*\(.*?\)/g, '').split(/ et | – |, /)[0]!.trim();
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Le texte cite-t-il cette étape (mot entier, sans tenir compte des accents) ? */
export function mentions(text: string, cityName: string) {
  const k = fold(cityKey(cityName)).replace(/^(le|la|les|l') ?/, '');
  // Noms trop génériques (« L'est », « La côte sud », « Le nord ») : jamais repérés automatiquement.
  if (k.length < 3 || /^(est|ouest|nord|sud|centre|cote|ile|iles|plages?)\b/.test(k)) return false;
  return new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(fold(text));
}
