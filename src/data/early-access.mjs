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
  guideNames: {},
};

export function appLink(src, guideName) {
  const u = new URL(APP.url);
  u.searchParams.set('src', src);
  if (guideName) u.searchParams.set('guide', guideName);
  return u.href;
}
