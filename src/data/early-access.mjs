/** Formulaire d'inscription à l'avant-première de l'application. À changer ici uniquement. */
export const EARLY_ACCESS = {
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSe5qx-D1X0tWbThLhI6g9IqqvhO19gcMHBIATzoRyxUgaSLzg/viewform?usp=header',
  label: "Tester l'appli en avant-première",
  note: 'Accès anticipé gratuit · Places limitées',
};

/**
 * Application Budd&Fly. `live` reste à false tant que la refonte n'est pas publiée : aucun lien vers l'appli ne s'affiche.
 * Le jour de la publication : passer `live` à true (et changer `url` si le domaine buddandfly.app est branché).
 * `?src=` = mot de campagne compté par l'appli ; `?guide=<Pays>` = nom français du pays tel que l'appli le connaît.
 */
export const APP = {
  url: 'https://buddandfly.expo.app',
  live: false,
  /** Noms de pays qui diffèrent entre le blog et l'appli : { slug du blog: 'Nom dans l'appli' }. */
  guideNames: { 'republique-tcheque': 'Tchéquie', 'ile-maurice': 'Maurice' },
  /** Les 82 pays que l'appli reconnaît dans ?guide= (liste fournie par la session de l'appli, 6 décembre 2026). */
  guideCountries: ["France", "Espagne", "Portugal", "Italie", "Grèce", "Royaume-Uni", "Allemagne", "Belgique", "Suisse", "Pays-Bas", "Islande", "Norvège", "Croatie", "Turquie", "Maroc", "Tunisie", "Sénégal", "Égypte", "Tanzanie", "Afrique du Sud", "Jordanie", "Inde", "Thaïlande", "Vietnam", "Indonésie", "Japon", "Singapour", "Australie", "Nouvelle-Zélande", "Canada", "États-Unis", "Mexique", "Costa Rica", "Pérou", "Brésil", "Argentine", "Autriche", "Irlande", "Tchéquie", "Hongrie", "Pologne", "Danemark", "Suède", "Finlande", "Malte", "Slovénie", "Monténégro", "Albanie", "Chypre", "Roumanie", "Bulgarie", "Estonie", "Géorgie", "Cap-Vert", "Kenya", "Namibie", "Madagascar", "Maurice", "Émirats arabes unis", "Oman", "Népal", "Sri Lanka", "Maldives", "Cambodge", "Laos", "Philippines", "Malaisie", "Corée du Sud", "Chine", "Taïwan", "Mongolie", "Ouzbékistan", "Guatemala", "Panama", "Cuba", "République dominicaine", "Colombie", "Équateur", "Bolivie", "Chili", "Polynésie française", "Nouvelle-Calédonie"],
};

/** Nom du pays dans l'appli pour un guide du blog, ou null si l'appli n'a pas ce pays. */
export function appGuideName(slug, blogName) {
  const n = APP.guideNames[slug] ?? blogName;
  return APP.guideCountries.includes(n) ? n : null;
}

export function appLink(src, guideName) {
  const u = new URL(APP.url);
  u.searchParams.set('src', src);
  if (guideName) u.searchParams.set('guide', guideName);
  return u.href;
}
