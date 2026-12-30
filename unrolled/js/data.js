// Loads the content and answers questions about it. A chapter id looks like GEN.12, a verse like GEN.12.6.
const get = async p => { const r = await fetch(p); if (!r.ok) throw Error(p); return r.json(); };
export const D = {}; const books = new Map();
export async function load() {
  const [plan, index, visuals, thenNow, abraham, ark] = await Promise.all(['plans/shred', 'bible/index', 'visuals', 'then-now', 'routes/abraham', 'routes/ark'].map(p => get(`data/${p}.json`)));
  Object.assign(D, { plan, index, visuals, thenNow, routes: { abraham, ark }, order: index.flatMap(b => b.words.map((_, i) => `${b.id}.${i + 1}`)) });
  D.at = new Map(D.order.map((c, i) => [c, i])); D.name = new Map(index.map(b => [b.id, b.name])); D.words = new Map(index.flatMap(b => b.words.map((w, i) => [`${b.id}.${i + 1}`, w])));
  for (const d of plan.days) { d.chapters = range(d.frm, d.to); d.minutes = minutes(d.chapters); }
}
let pl; export const places = () => pl ||= get('data/places.json').then(list => { D.places = list; D.placeById = new Map(list.map(p => [p.id, p])); D.byVerse = new Map(); for (const p of list) { p.at = p.verses.map(v => v.replace(/[ :]/g, '.')); for (const v of p.at) (D.byVerse.get(v) || D.byVerse.set(v, []).get(v)).push(p); } return list; }).catch(e => { pl = null; throw e; });
export const book = id => { if (!books.has(id)) books.set(id, get(`data/bible/${id}.json`).catch(e => { books.delete(id); throw e; })); return books.get(id); };
export const range = (a, b) => D.order.slice(D.at.get(a), D.at.get(b) + 1);
export const minutes = list => Math.round(list.reduce((n, c) => n + D.words.get(c), 0) / 238); // average silent reading speed
export const label = ref => { const [b, c, v] = ref.split('.'), n = b === 'PSA' ? 'Psalm' : D.name.get(b); return c ? `${n} ${c}${v ? ':' + v : ''}` : n; };
const SHORT = { GEN: 'Gen', LEV: 'Lev', NUM: 'Num', RUT: 'Ruth' }; export const short = (a, b) => { const [x, y] = [a.split('.'), b.split('.')]; return `${SHORT[x[0]] || D.name.get(x[0]).replace(/([A-Za-z]{4})[a-z]+$/, '$1')} ${x[1]}${a === b ? '' : '–' + y[1]}`; };
export const span = (a, b) => { const [x, y] = [a.split('.'), b.split('.')]; return a === b ? label(a) : x[0] === y[0] ? `${label(a)}–${y[1]}` : `${label(a)} to ${label(b)}`; };
export const dayOf = ch => D.plan.days.find(d => D.at.get(ch) <= D.at.get(d.to));
export const segmentOf = ch => dayOf(ch)?.segments?.find(x => D.at.get(ch) >= D.at.get(x.frm) && D.at.get(ch) <= D.at.get(x.to));
export async function dayPlaces(d) { // days without a written pack use the places the text names most
  await places(); if (d.places) return d.places.map(i => D.placeById.get(i));
  const inDay = new Set(d.chapters), n = new Map(); for (const p of D.places) { const k = p.at.filter(v => inDay.has(v.split('.', 2).join('.'))).length; if (k) n.set(p, k); }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 7).map(x => x[0]);
}
