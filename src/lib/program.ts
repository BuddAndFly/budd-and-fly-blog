/**
 * Programme jour par jour, calculé à partir des étapes d'un guide (nuits conseillées,
 * ordre de l'itinéraire type, visites). Fonctions pures : utilisées par la page guide
 * (planificateur) et par la version imprimable.
 */
export type ProgCity = { name: string; nights: string; see: string[]; hidden: string[] };
export type ProgData = { cities: ProgCity[]; itineraries: { days: number; places: string[] }[] };
/** Données minimales d'un guide dont le calcul a besoin (transmises telles quelles au script de la page). */
export const progDataOf = (g: { cities: { name: string; nights: string; see: { name: string }[]; hidden: { name: string }[] }[]; itineraries: { days: number; steps: { place: string }[] }[] }): ProgData => ({
  cities: g.cities.map((c) => ({ name: c.name, nights: c.nights, see: c.see.map((x) => x.name), hidden: c.hidden.map((x) => x.name) })),
  itineraries: g.itineraries.map((it) => ({ days: it.days, places: it.steps.map((st) => st.place) })),
});
type ProgRow = { day: number; place: string; text: string };
type Program = { days: number; steps: { name: string; nights: number; dayTrip: boolean }[]; rows: ProgRow[] };

export const clampDays = (v: unknown, def = 10) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.max(3, Math.min(30, n)) : def;
};

const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** « 2 à 3 nuits » -> {min:2,max:3} ; « Journée », « Demi-journée », « Excursion à la journée » -> visite à la journée. */
function nightsOf(t: string) {
  const n = (t.match(/\d+/g) ?? []).map(Number);
  if (!n.length) return { min: 0, max: 0, dayTrip: true };
  return { min: Math.max(1, n[0]!), max: Math.max(1, n[1] ?? n[0]!), dayTrip: false };
}

const STOP = new Set(['le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'et', 'parc', 'national', 'ile', 'iles', 'lac', 'san', 'santa', 'saint', 'sainte']);
const keyOf = (name: string) => {
  const words = norm(name.replace(/\(.*?\)/g, '')).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
  return words.length ? words : [norm(name)];
};

export function buildProgram(data: ProgData, daysWanted: number): Program | null {
  if (!data?.cities?.length) return null;
  const N = clampDays(daysWanted);
  const nightsTotal = N - 1;
  // Ordre : itinéraire type le plus détaillé, puis les autres étapes du guide.
  const ref = [...(data.itineraries ?? [])].sort((a, b) => b.places.length - a.places.length || b.days - a.days)[0];
  const rank = (c: ProgCity) => {
    if (!ref) return 100;
    const keys = keyOf(c.name);
    const i = ref.places.findIndex((p) => { const np = norm(p); return keys.some((k) => np.includes(k)); });
    return i < 0 ? 100 : i;
  };
  const order = data.cities.map((c, i) => ({ c, i, r: rank(c) })).sort((a, b) => a.r - b.r || a.i - b.i);

  // Étapes retenues : on ajoute dans l'ordre tant que les nuits minimales tiennent.
  // Une visite « à la journée » prend un jour depuis l'étape précédente, sans nuit.
  type Step = { c: ProgCity; n: number; max: number; dayTrip: boolean };
  const plan: Step[] = [];
  let used = 0;
  let trips = 0;
  for (const o of order) {
    const { min, max, dayTrip } = nightsOf(o.c.nights);
    if (dayTrip) {
      if (plan.length && used + trips + 1 <= nightsTotal) { plan.push({ c: o.c, n: 0, max: 0, dayTrip: true }); trips++; }
      continue;
    }
    if (used + trips + min <= nightsTotal) { plan.push({ c: o.c, n: min, max, dayTrip: false }); used += min; }
  }
  const stays = plan.filter((p) => !p.dayTrip);
  if (!stays.length) {
    const first = order.find((o) => !nightsOf(o.c.nights).dayTrip)?.c ?? order[0]!.c;
    plan.splice(0, plan.length, { c: first, n: nightsTotal, max: nightsTotal, dayTrip: false });
    used = nightsTotal; trips = 0;
  }
  // Nuits restantes : jusqu'au maximum conseillé, puis au plus +2 par étape ; le reste devient des journées libres.
  const budget = () => nightsTotal - used - trips;
  for (const cap of [0, 2]) {
    let moved = true;
    while (budget() > 0 && moved) {
      moved = false;
      for (const p of plan) { if (budget() <= 0) break; if (!p.dayTrip && p.n < p.max + cap) { p.n++; used++; moved = true; } }
    }
  }
  const free = Math.max(0, budget());
  plan.sort((a, b) => order.findIndex((o) => o.c === a.c) - order.findIndex((o) => o.c === b.c));

  const rows: ProgRow[] = [];
  let d = 1;
  let freeLeft = free;
  plan.forEach((p, pi) => {
    if (p.dayTrip) {
      const base = [...plan.slice(0, pi)].reverse().find((x) => !x.dayTrip)?.c.name ?? '';
      rows.push({ day: d++, place: p.c.name, text: `Excursion à la journée${base ? ` depuis ${base}` : ''} : ${[...p.c.see, ...p.c.hidden].slice(0, 3).join(' · ')}` });
      return;
    }
    const pool = [...p.c.see];
    const extra = [...p.c.hidden];
    const per = Math.max(1, Math.ceil(pool.length / Math.max(1, p.n)));
    for (let k = 0; k < p.n; k++) {
      let acts = pool.splice(0, per);
      if (!acts.length && extra.length) acts = ['Moins connu : ' + extra.splice(0, 2).join(', ')];
      if (!acts.length) acts = ['Journée à ton rythme : retourne sur tes coups de cœur ou flâne dans un quartier que tu n\'as pas vu'];
      const head = k === 0 ? (pi === 0 ? 'Arrivée et installation. ' : 'Trajet et installation. ') : '';
      rows.push({ day: d++, place: p.c.name, text: head + acts.join(' · ') });
    }
    // Les journées libres restantes s'ajoutent à la plus longue étape.
    const longest = plan.filter((x) => !x.dayTrip).sort((a, b) => b.n - a.n)[0];
    if (p === longest) while (freeLeft-- > 0) rows.push({ day: d++, place: p.c.name, text: 'Journée libre : repos, marché local ou excursion dans les environs' });
  });
  const last = [...plan].reverse().find((p) => !p.dayTrip)?.c.name ?? plan[plan.length - 1]!.c.name;
  rows.push({ day: d, place: 'Départ', text: `Retour depuis ${last} ou la ville de ton vol.` });
  return { days: N, steps: plan.map((p) => ({ name: p.c.name, nights: p.n, dayTrip: p.dayTrip })), rows };
}

export const stepsLine = (p: Program) =>
  p.steps.map((s) => (s.dayTrip ? `${s.name} (journée)` : `${s.name} (${s.nights} nuit${s.nights > 1 ? 's' : ''})`)).join(' → ');
