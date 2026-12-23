// Redirections des adresses de l'ancien site (Lovable) vers le nouveau.
// Objectif : ne perdre aucune page déjà indexée par Google.

/** Les 61 guides pays de l'ancien site (même identifiant dans le nouveau). */
const LEGACY_COUNTRY_SLUGS = [
  'france', 'italie', 'espagne', 'portugal', 'grece', 'croatie', 'islande', 'norvege',
  'royaume-uni', 'allemagne', 'pays-bas', 'irlande', 'suisse', 'autriche', 'republique-tcheque',
  'japon', 'thailande', 'vietnam', 'indonesie', 'inde', 'chine', 'coree-du-sud', 'singapour',
  'malaisie', 'philippines', 'cambodge', 'laos', 'sri-lanka', 'nepal', 'taiwan', 'etats-unis',
  'canada', 'mexique', 'cuba', 'costa-rica', 'republique-dominicaine', 'guatemala', 'panama',
  'perou', 'bresil', 'argentine', 'chili', 'colombie', 'bolivie', 'equateur', 'maroc', 'tunisie',
  'egypte', 'afrique-du-sud', 'kenya', 'tanzanie', 'senegal', 'ile-maurice', 'madagascar',
  'namibie', 'australie', 'nouvelle-zelande', 'emirats-arabes-unis', 'jordanie', 'turquie',
  'antarctique',
];

const OLD_LANGS = ['en', 'es', 'it', 'zh'];
const OLD_TOPICS = { 'quand-partir': 'quand-partir', budget: 'budget', visa: 'formalites' };

/** @type {Record<string, string>} */
export const legacyRedirects = {
  '/pays': '/destinations/',
  '/quiz': '/profil-voyageur/',
  // Index des pages continent : la liste complète des guides gratuits.
  '/guides-gratuits': '/destinations/',
  // Le profil « Voyageur lent » s'appelle désormais « Flâneur ».
  '/visa-voyageur': '/profil-voyageur/',
  '/visa-voyageur/lent': '/profil-voyageur/souvenirs/',
  '/visa-voyageur/flaneur': '/profil-voyageur/souvenirs/',
  '/visa-voyageur/explorateur': '/profil-voyageur/avantgardiste/',
  '/visa-voyageur/energique': '/profil-voyageur/experimentateur/',
  '/visa-voyageur/stratege': '/profil-voyageur/technofluenceur/',
  '/rejoindre': '/app',
  '/checklist': '/preparer/',
  '/checklist-sur-mesure': '/preparer/',
  '/faq': '/a-propos/',
  '/mon-inscription': '/app',
  '/conseils': '/blog/',
  '/conseils/ou-partir': '/ou-partir/',
  '/conseils/budget-voyage': '/preparer/',
  '/conseils/visa-et-formalites': '/preparer/',
  '/conseils/avec-qui-partir': '/blog/',
  '/conseils/rythme-et-bien-etre': '/blog/',
  '/conseils/outils-voyage': '/preparer/',
  '/guide/guide-lisbonne': '/destinations/portugal/lisbonne/',
  '/guide/guide-tokyo': '/destinations/japon/tokyo/',
  '/guide/guide-marrakech': '/destinations/maroc/marrakech/',
  '/profil-voyageur/explorateur': '/profil-voyageur/',
  '/profil-voyageur/curieux': '/profil-voyageur/',
  '/profil-voyageur/connecteur': '/profil-voyageur/',
  '/profil-voyageur/contemplatif': '/profil-voyageur/',
  '/showcase/quiz': '/profil-voyageur/',
  '/showcase/profils': '/profil-voyageur/',
  '/showcase/matching': '/app',
  // Guides retirés (décembre 2026) : leurs adresses renvoient vers la liste des destinations.
  '/destinations/congo': '/destinations/',
  '/destinations/congo/brazzaville': '/destinations/',
  '/destinations/congo/pointe-noire': '/destinations/',
  '/destinations/congo/odzala': '/destinations/',
  '/destinations/cote-d-ivoire': '/destinations/',
  '/destinations/cote-d-ivoire/abidjan': '/destinations/',
  '/destinations/cote-d-ivoire/grand-bassam-assinie': '/destinations/',
  '/destinations/cote-d-ivoire/yamoussoukro': '/destinations/',
  '/destinations/equateur': '/destinations/',
  '/destinations/equateur/quito': '/destinations/',
  '/destinations/equateur/cotopaxi-quilotoa': '/destinations/',
  '/destinations/equateur/banos-cuenca': '/destinations/',
  '/destinations/equateur/galapagos': '/destinations/',
  '/destinations/equateur/amazonie': '/destinations/',
  '/destinations/gabon': '/destinations/',
  '/destinations/gabon/libreville': '/destinations/',
  '/destinations/gabon/loango': '/destinations/',
  '/destinations/gabon/lope': '/destinations/',
  '/destinations/gambie': '/destinations/',
  '/destinations/gambie/cote': '/destinations/',
  '/destinations/gambie/fleuve': '/destinations/',
  '/destinations/guinee-bissau': '/destinations/',
  '/destinations/guinee-bissau/bissau': '/destinations/',
  '/destinations/guinee-bissau/bijagos': '/destinations/',
  '/destinations/guinee-equatoriale': '/destinations/',
  '/destinations/guinee-equatoriale/malabo': '/destinations/',
  '/destinations/guinee-equatoriale/sud-bioko': '/destinations/',
  '/destinations/papouasie-nouvelle-guinee': '/destinations/',
  '/destinations/papouasie-nouvelle-guinee/rabaul': '/destinations/',
  '/destinations/papouasie-nouvelle-guinee/milne-bay': '/destinations/',
  '/destinations/sierra-leone': '/destinations/',
  '/destinations/sierra-leone/peninsule': '/destinations/',
  '/destinations/sierra-leone/tiwai': '/destinations/',
};

// Anciennes pages pays dont le guide n'est pas encore rédigé (sources officielles
// à compléter) : on renvoie vers la liste des destinations plutôt que vers une 404.
const PENDING_GUIDES = new Set(['equateur']);

for (const slug of LEGACY_COUNTRY_SLUGS) {
  const target = PENDING_GUIDES.has(slug) ? '/destinations/' : `/destinations/${slug}/`;
  legacyRedirects[`/guide-pays/${slug}`] = target;
  for (const lang of OLD_LANGS) {
    legacyRedirects[`/guide-pays/${slug}/${lang}`] = target;
  }
  for (const [oldTopic, anchor] of Object.entries(OLD_TOPICS)) {
    legacyRedirects[`/pays/${slug}/${oldTopic}`] = PENDING_GUIDES.has(slug) ? target : `${target}#${anchor}`;
  }
}
