import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Une information « sensible » (entrée, santé, sécurité, prix) porte toujours
 * sa source et la date à laquelle elle a été vérifiée. Sans date, elle est
 * affichée comme « à vérifier » et le guide ne peut pas passer en « validé ».
 */
const sourced = z.object({
  text: z.string(),
  points: z.array(z.string()).default([]),
  source: z.object({ label: z.string(), url: z.url() }),
  checkedAt: z.string().nullable().default(null),
});

const photo = z.object({
  src: z.string(),
  alt: z.string(),
  credit: z.object({ author: z.string(), license: z.string(), url: z.url().optional() }).nullable().default(null),
});

const profile = z.enum(['avantgardiste', 'experimentateur', 'souvenirs', 'technofluenceur', 'tous']);

const city = z.object({
  slug: z.string(),
  name: z.string(),
  nights: z.string(),
  for: z.array(profile).min(1),
  summary: z.string(),
  photo: photo.optional(),
  sleep: z.string(),
  see: z.array(z.object({ name: z.string(), note: z.string() })).min(3),
  hidden: z.array(z.object({ name: z.string(), note: z.string() })).default([]),
  eat: z.string(),
  getAround: z.string(),
  tip: z.string().optional(),
  /** Récit de l'étape (format livret) : 2 ou 3 paragraphes qui reprennent les lieux de see et hidden. */
  story: z.array(z.string()).default([]),
  /** Contenu propre à la page ville (absent du guide) : quand y aller, durée, accès, questions fréquentes. */
  when: z.string().optional(),
  howLong: z.string().optional(),
  access: z.string().optional(),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
  /** Sources consultées pour ces blocs (non affichées telles quelles : traçabilité). */
  sources: z.array(z.url()).default([]),
  // Page ville indexée par les moteurs : seulement une fois enrichie (sinon contenu jugé trop mince).
  index: z.boolean().default(false),
});

const destinations = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/destinations' }),
  schema: z.object({
    name: z.string(),
    /** « au Japon », « en Italie », « aux États-Unis » : pour des phrases correctes. */
    prep: z.string(),
    kind: z.enum(['pays', 'territoire', 'region']).default('pays'),
    continent: z.enum(['Europe', 'Asie', 'Moyen-Orient', 'Afrique', 'Amérique du Nord', 'Amérique centrale et Caraïbes', 'Amérique du Sud', 'Océanie', 'Antarctique']),
    priority: z.number().int(),
    status: z.enum(['brouillon', 'valide']),
    updatedAt: z.string(),
    author: z.object({ name: z.string(), role: z.string() }).nullable().default(null),
    reviewer: z.object({ name: z.string(), date: z.string() }).nullable().default(null),
    seo: z.object({ title: z.string().max(65), description: z.string().max(160) }),
    hero: photo.nullable().default(null),
    /** La réponse directe, en haut de page : 2 ou 3 phrases. */
    summary: z.string(),
    /** Format guide validé : ouverture en 2 ou 3 paragraphes, puis les saisons racontées. */
    intro: z.array(z.string()).default([]),
    whenIntro: z.string().optional(),
    seasons: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    stepsIntro: z.string().optional(),
    essentials: z.object({
      bestPeriod: z.string(),
      languages: z.string(),
      currency: z.string(),
      timeDiff: z.string().nullable().default(null),
      plugs: z.string().nullable().default(null),
      emergency: z.string().nullable().default(null),
      flight: z.string().optional(),
    }),
    /** 12 mois, de janvier à décembre. 2 = idéal, 1 = bien, 0 = à éviter si possible. */
    months: z.array(z.object({ rating: z.union([z.literal(0), z.literal(1), z.literal(2)]), note: z.string() })).length(12),
    budget: z.object({
      currencyNote: z.string(),
      rows: z.array(z.object({ label: z.string(), solo: z.string(), duo: z.string() })).min(3),
      totalSolo: z.string(),
      totalDuo: z.string(),
      note: z.string(),
      sources: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
      checkedAt: z.string().nullable().default(null),
    }).nullable().default(null),
    entry: sourced,
    health: sourced,
    safety: sourced.nullable().default(null),
    /** Avis de France Diplomatie quand le pays est déconseillé : bandeau d'alerte, et le guide sort des suggestions « Où partir ». */
    advisory: z.object({ level: z.enum(['deconseille', 'formellement-deconseille']), text: z.string() }).nullable().default(null),
    /** Une activité gratuite et peu connue, propre à la destination. Absente si on n'en connaît pas de fiable. */
    freeTip: z.object({ title: z.string(), text: z.string() }).nullable().default(null),
    // Infos pratiques tirées des conseils aux voyageurs (France Diplomatie) : papiers, argent, savoir-vivre, urgences.
    practical: z.object({
      updated: z.string().nullable().default(null),
      source: z.object({ label: z.string(), url: z.url() }),
      documents: z.array(z.object({ item: z.string(), status: z.enum(['obligatoire', 'recommandé', 'non exigé', 'selon les cas']), note: z.string() })).default([]),
      money: z.array(z.string()).default([]),
      customs: z.array(z.string()).default([]),
      laws: z.array(z.string()).default([]),
      driving: z.string().nullable().default(null),
      emergency: z.array(z.object({ label: z.string(), number: z.string() })).default([]),
      contacts: z.array(z.object({ label: z.string(), detail: z.string() })).default([]),
    }).nullable().default(null),
    cities: z.array(city).min(1),
    itineraries: z.array(z.object({
      days: z.number().int(),
      title: z.string(),
      for: z.array(profile).min(1),
      steps: z.array(z.object({ days: z.string(), place: z.string(), note: z.string() })).min(2),
    })).default([]),
    transport: z.array(z.object({ title: z.string(), text: z.string() })).min(1),
    culture: z.array(z.string()).default([]),
    phrases: z.array(z.object({ fr: z.string(), local: z.string(), say: z.string().optional() })).default([]),
    checklist: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).min(2),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().max(65).optional(),
    description: z.string().max(160),
    category: z.enum(['Voyager seul', 'Partir à deux', 'Petits budgets', 'Préparer', 'Idées de voyage']),
    status: z.enum(['brouillon', 'valide']),
    publishedAt: z.string(),
    updatedAt: z.string(),
    author: z.object({ name: z.string(), role: z.string() }).nullable().default(null),
    hero: photo.nullable().default(null),
    destinations: z.array(z.string()).default([]),
    /** Structure commune : « En bref » (3 ou 4 points), un conseil, une FAQ et 2 ou 3 photos dans le texte. */
    enBref: z.array(z.string()).default([]),
    conseil: z.string().nullable().default(null),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    images: z.array(photo).max(6).default([]),
    /** Galerie en mosaïque affichée après « En bref » (titre dans galleryTitle). */
    gallery: z.array(photo).max(9).default([]),
    galleryTitle: z.string().nullable().default(null),
    /** Mentions et liens légaux affichés en tout petit en bas de la page. */
    legal: z.array(z.object({ label: z.string(), href: z.string().nullable().default(null) })).default([]),
    /** Article mis en avant en tête du blog et sur l'accueil. */
    featured: z.boolean().default(false),
  }),
});

export const collections = { destinations, articles };
