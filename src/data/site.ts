export const SITE = {
  name: 'Budd&Fly',
  url: 'https://buddandfly.com',
  tagline: 'Guides de voyage gratuits et vérifiés',
  description:
    'Guides de voyage gratuits en PDF : formalités vérifiées, meilleure saison, itinéraires. Et l’appli Budd&Fly pour rencontrer des voyageurs et partir à deux.',
  /** Toujours passer par /app : la redirection se change à un seul endroit (astro.config.mjs). */
  appPath: '/app',
  locale: 'fr_FR',
} as const;

/**
 * Codes de validation des outils pour webmasters (balise meta sur toutes les pages).
 * Google Search Console : méthode « Balise HTML », copier seulement la valeur de content.
 * Bing Webmaster Tools : méthode « Balise meta » (msvalidate.01).
 * Pinterest : revendication du site (p:domain_verify).
 */
export const VERIFY = { google: '', bing: '', pinterest: '' } as const;

/**
 * Mesure d'audience sans cookie (pas de bandeau de consentement nécessaire, selon la configuration CNIL de l'outil).
 * Plausible : mettre le domaine dans plausible ('buddandfly.com'). Umami : mettre le « Website ID » dans umami.
 * Tant que les deux sont vides, aucun script n'est chargé et rien n'est mesuré.
 * Événements envoyés : « Testeur » (clic vers l'inscription), « PDF » (téléchargement), « Visa » (test terminé, avec le profil).
 */
export const ANALYTICS = { plausible: '', umami: '' } as const;

/**
 * Les brouillons sont visibles seulement quand SHOW_DRAFTS=true (aperçu de relecture).
 * En production, seuls les guides validés par une personne sont publiés et indexés.
 */
export const SHOW_DRAFTS = import.meta.env.DEV || import.meta.env.SHOW_DRAFTS === 'true';

export const MONTHS = [
  { slug: 'janvier', name: 'janvier', short: 'Jan' },
  { slug: 'fevrier', name: 'février', short: 'Fév' },
  { slug: 'mars', name: 'mars', short: 'Mar' },
  { slug: 'avril', name: 'avril', short: 'Avr' },
  { slug: 'mai', name: 'mai', short: 'Mai' },
  { slug: 'juin', name: 'juin', short: 'Juin' },
  { slug: 'juillet', name: 'juillet', short: 'Juil' },
  { slug: 'aout', name: 'août', short: 'Août' },
  { slug: 'septembre', name: 'septembre', short: 'Sep' },
  { slug: 'octobre', name: 'octobre', short: 'Oct' },
  { slug: 'novembre', name: 'novembre', short: 'Nov' },
  { slug: 'decembre', name: 'décembre', short: 'Déc' },
] as const;

/** « en avril », « en août » : préposition correcte devant le mois. */
export const inMonth = (i: number) => `en ${MONTHS[i]!.name}`;

export const RATING_LABEL = ['À éviter si possible', 'Bonne période', 'Période idéale'] as const;

export const NAV = [
  { label: 'Guides gratuits', href: '/destinations/' },
  { label: 'Où partir', href: '/ou-partir/' },
  { label: 'Voyager seul', href: '/blog/categorie/voyager-seul/' },
  { label: 'Partir à deux', href: '/blog/categorie/partir-a-deux/' },
  { label: 'Préparer', href: '/preparer/' },
] as const;

export const CATEGORIES = [
  { name: 'Voyager seul', slug: 'voyager-seul' },
  { name: 'Partir à deux', slug: 'partir-a-deux' },
  { name: 'Petits budgets', slug: 'petits-budgets' },
  { name: 'Préparer', slug: 'preparer' },
  { name: 'Idées de voyage', slug: 'idees-de-voyage' },
] as const;
