/**
 * Le test du profil voyageur : le même questionnaire et le même calcul que l'application Budd&Fly (aucune IA, simple arithmétique).
 * Le blog reprend les questions qui comptent pour le profil (plus le budget, utile aux suggestions), au tutoiement.
 * Les questions de l'appli qui ne servent qu'à la compatibilité entre deux voyageurs (tabac, argent, ordre, photos) n'y sont pas.
 * Chaque axe va de 0 (gauche) à 100 (droite) ; un axe sans réponse reste à 50.
 */
export const AXES = [
  { id: 'aventure', name: 'Aventureux', left: 'Valeurs sûres', right: 'Hors des sentiers battus' },
  { id: 'organisation', name: 'Organisé', left: 'Spontané', right: 'Tout est planifié' },
  { id: 'sociabilite', name: 'Social', left: 'Besoin de solitude', right: 'Toujours entouré' },
  { id: 'rythme', name: 'Rythme', left: 'Zen, slow travel', right: 'Programme intense' },
  { id: 'confort', name: 'Confort', left: 'Roots et débrouille', right: 'Confort premium' },
  { id: 'culture', name: 'Culturel', left: 'Peu de visites', right: 'Musées et histoire' },
  { id: 'autonomie', name: 'Autonome', left: 'Aime être guidé', right: 'Se débrouille seul' },
  { id: 'eco', name: 'Éco-responsable', left: 'Peu regardant', right: 'Très engagé' },
  { id: 'festif', name: 'Festif', left: 'Couche-tôt', right: 'Vie nocturne' },
] as const;

export type AxisId = (typeof AXES)[number]['id'];
export type Scores = Partial<Record<AxisId, number>>;

export const PROFILES = {
  avantgardiste: {
    name: 'Aventurier Avant-Gardiste',
    line: 'Curieux, organisé, prêt à être surpris.',
    text: "Tu ne tiens pas en place ! Entre découverte culturelle et expérience enrichissante, tu aimes planifier pour ne rien laisser au hasard, tout en gardant la liberté de te laisser surprendre. Santé, bien-être et sens de l'organisation font partie de ton kit de voyage idéal.",
    traits: ['Aventureux', 'Culturel', 'Organisé', 'Flexible', 'Autonome'],
    proto: { aventure: 82, organisation: 72, sociabilite: 50, rythme: 62, confort: 45, culture: 88, autonomie: 80, eco: 55, festif: 35 },
  },
  experimentateur: {
    name: 'Expérimentateur Enthousiaste',
    line: 'Tout est intensité.',
    text: "Tu vis au rythme de tes émotions, tu sautes dans l'inconnu avec enthousiasme et tu adores briser la routine. Les rencontres, les expériences collectives et l'imprévu font battre ton cœur plus vite.",
    traits: ['Aventureux', 'Spontané', 'Énergique', 'Social', 'Autonome'],
    proto: { aventure: 90, organisation: 22, sociabilite: 90, rythme: 85, confort: 30, culture: 50, autonomie: 75, eco: 50, festif: 78 },
  },
  souvenirs: {
    name: 'Créateur de Souvenirs',
    line: 'Savourer chaque instant.',
    text: "Tu privilégies le confort, la sérénité et la qualité des expériences. Un voyage réussi se mesure aux souvenirs durables et aux moments partagés. Tout est organisé, mais avec le sourire !",
    traits: ['Zen', 'Organisé', 'Prudent', 'Autonome', 'Confort'],
    proto: { aventure: 25, organisation: 85, sociabilite: 55, rythme: 22, confort: 85, culture: 55, autonomie: 60, eco: 45, festif: 35 },
  },
  technofluenceur: {
    name: 'Tech-fluenceur du Voyage',
    line: "Innover, optimiser, vivre l'unique.",
    text: "Connecté·e et souvent mobile pour le travail ou les expériences uniques, tu optimises tes déplacements, tu testes les nouveautés et tu vis des voyages différenciants à 100 % !",
    traits: ['Innovant', 'Organisé', 'Flexible', 'Autonome', 'Énergique'],
    proto: { aventure: 65, organisation: 75, sociabilite: 62, rythme: 82, confort: 65, culture: 50, autonomie: 88, eco: 35, festif: 52 },
  },
} as const;

export type ProfileId = keyof typeof PROFILES;

export type Option = { label: string; hint: string; set: Scores; meta?: Record<string, string> };
export type Question = { tag: string; title: string; options: Option[] };

const o = (label: string, set: Scores = {}, meta?: Record<string, string>): Option => ({ label, hint: '', set, meta });

export const QUESTIONS: Question[] = [
  { tag: 'Rythme', title: "Une journée de voyage idéale, c'est…", options: [
    o('Levé tôt, un maximum de choses vues', { rythme: 95 }),
    o('Une grosse visite, puis du temps libre', { rythme: 55 }),
    o('Un café en terrasse et on verra bien', { rythme: 10 }),
  ] },
  { tag: 'Organisation', title: 'Avant de partir, tu…', options: [
    o('Réserves tout et planifies chaque journée', { organisation: 95 }),
    o('As deux ou trois idées, le reste sur place', { organisation: 50 }),
    o("Ne prévois rien : l'imprévu, c'est le voyage", { organisation: 8, aventure: 80 }),
  ] },
  { tag: 'Budget', title: 'Ton budget par jour sur place, hors vol ?', options: [
    o('Moins de 50 €', {}, { budget: 'moins de 50 €' }),
    o('De 50 à 100 €', {}, { budget: '50 à 100 €' }),
    o('De 100 à 200 €', {}, { budget: '100 à 200 €' }),
    o('Plus de 200 €', {}, { budget: 'plus de 200 €' }),
  ] },
  { tag: 'Confort', title: 'Pour dormir, tu choisis plutôt…', options: [
    o('Tente, hamac ou dortoir : peu importe', { confort: 8, eco: 75 }),
    o("Une chambre simple ou chez l'habitant", { confort: 50, eco: 65 }),
    o('Un bel hôtel : le repos fait partie du voyage', { confort: 95, eco: 30 }),
  ] },
  { tag: 'Soirées', title: 'Le soir, on te trouve…', options: [
    o("En soirée jusqu'au bout de la nuit", { festif: 95, sociabilite: 85 }),
    o("Autour d'un bon dîner qui s'éternise", { festif: 50, sociabilite: 65 }),
    o('Au calme, pour être en forme demain', { festif: 5, sociabilite: 35 }),
  ] },
  { tag: 'Solitude', title: 'En voyage à plusieurs, le temps seul…', options: [
    o('Très peu : on fait tout ensemble', { sociabilite: 90, autonomie: 30 }),
    o('Quelques moments seul, ça fait du bien', { sociabilite: 55, autonomie: 60 }),
    o("J'ai besoin de beaucoup d'indépendance", { sociabilite: 20, autonomie: 92 }),
  ] },
  { tag: 'Horaires', title: 'Ton horloge en voyage ?', options: [
    o('Lève-tôt : debout avant 7 h', { festif: 25 }),
    o('Entre les deux'),
    o('Couche-tard, grasse matinée', { festif: 75 }),
  ] },
  { tag: 'Alcool', title: "L'alcool en voyage ?", options: [
    o('Pas du tout', { festif: 20 }),
    o('Un verre de temps en temps'),
    o('Volontiers, ça fait partie de la fête', { festif: 80 }),
  ] },
  { tag: 'Chambre', title: 'Partager une chambre avec un compagnon de voyage ?', options: [
    o('Oui, sans problème'),
    o('Selon la personne'),
    o('Non, chacun sa chambre', { confort: 80 }),
  ] },
  { tag: 'Imprévus', title: 'Le bus est annulé, prochain départ dans 6 heures.', options: [
    o('Ça me gâche la journée', { organisation: 85, autonomie: 25 }),
    o('Je trouve une autre solution tout de suite', { autonomie: 90 }),
    o("Parfait, une occasion d'explorer le coin", { organisation: 15, aventure: 75 }),
  ] },
  { tag: 'Transport', title: 'Prochaine étape à 600 km. Tu y vas comment ?', options: [
    o("En train ou en bus, même si c'est plus long", { eco: 95 }),
    o('Le plus pratique au meilleur prix', { eco: 50 }),
    o('En avion, pour gagner du temps', { eco: 10, confort: 70 }),
  ] },
  { tag: 'Cuisine', title: 'Un local te propose un plat que tu ne connais pas.', options: [
    o('Je goûte sans poser de questions', { aventure: 95 }),
    o("Je demande ce que c'est, puis je goûte", { aventure: 55 }),
    o('Je décline poliment', { aventure: 15 }),
  ] },
  { tag: 'Activité', title: 'Ton activité préférée en voyage ?', options: [
    o('Sport et aventure : randonnée, plongée…', { aventure: 90, rythme: 75 }),
    o('Culture : musées, histoire, visites', { culture: 95 }),
    o('Détente : plage, spa, farniente', { rythme: 15, culture: 30 }),
    o('Gastronomie et marchés', { culture: 65 }),
  ] },
];

/** Même calcul que l'appli : moyenne arrondie par axe (50 sans réponse), puis profil type le plus proche (distance au carré). */
export function computeVisa(answers: Option[]) {
  const sums: Record<string, number[]> = {};
  const meta: Record<string, string> = {};
  for (const a of answers) {
    for (const [k, v] of Object.entries(a.set)) (sums[k] ??= []).push(v as number);
    Object.assign(meta, a.meta ?? {});
  }
  const scores = Object.fromEntries(
    AXES.map((ax) => {
      const vals = sums[ax.id];
      return [ax.id, vals ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : 50];
    }),
  ) as Record<AxisId, number>;
  let best: ProfileId = 'avantgardiste';
  let bestDist = Infinity;
  const proximity = {} as Record<ProfileId, number>;
  for (const [id, p] of Object.entries(PROFILES) as [ProfileId, (typeof PROFILES)[ProfileId]][]) {
    const d = AXES.reduce((s, ax) => s + (scores[ax.id] - p.proto[ax.id]) ** 2, 0);
    proximity[id] = Math.round(100 - Math.sqrt(d / AXES.length));
    if (d < bestDist) { bestDist = d; best = id; }
  }
  return { profile: best, scores, meta, proximity };
}
