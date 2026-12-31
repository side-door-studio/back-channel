// Loads the content and answers questions about it. A chapter is written GEN.12, a verse GEN.12.6.
const get = async p => { const r = await fetch(p); if (!r.ok) throw Error(p); return r.json(); };
export const D = {}; // plan, versions, days, visuals, routes, books and places, straight from data/studyData.json
const add = list => { for (const p of list) { p.at = p.verses.map(v => v.replace(/[ :]/g, '.')); D.placeById.set(p.id, p); } D.places = [...D.placeById.values()]; };
export async function load() {
  Object.assign(D, await get('data/studyData.json')); D.placeById = new Map(); add(D.places); for (const k in D.routes) D.routes[k].id = k;
  D.order = D.books.flatMap(b => b.words.map((_, i) => `${b.id}.${i + 1}`)); D.at = new Map(D.order.map((c, i) => [c, i])); D.name = new Map(D.books.map(b => [b.id, b.name])); D.words = new Map(D.books.flatMap(b => b.words.map((w, i) => [`${b.id}.${i + 1}`, w])));
  for (const d of D.days) { d.chapters = range(d.frm, d.to); d.minutes = minutes(d.chapters); }
}
let more; export const atlas = () => more ||= get('data/places.json').then(add).catch(e => { more = null; throw e; }); // the places the plan does not use, for the map only
let now; export const modern = () => now ||= get('data/modern.json').catch(e => { now = null; throw e; }); // today's borders, only when asked for
export const range = (a, b) => D.order.slice(D.at.get(a), D.at.get(b) + 1);
export const minutes = list => Math.round(list.reduce((n, c) => n + D.words.get(c), 0) / 238); // average silent reading speed
export const label = ref => { const [b, c, v] = ref.split('.'), n = b === 'PSA' ? 'Psalm' : D.name.get(b); return c ? `${n} ${c}${v ? ':' + v : ''}` : n; };
const SHORT = { GEN: 'Gen', LEV: 'Lev', NUM: 'Num', RUT: 'Ruth', '1SA': '1 Sam', '2SA': '2 Sam' }; export const short = (a, b) => { const [x, y] = [a.split('.'), b.split('.')]; return `${SHORT[x[0]] || D.name.get(x[0]).replace(/([A-Za-z]{4})[a-z]+$/, '$1')} ${x[1]}${a === b ? '' : '–' + y[1]}`; };
export const span = (a, b) => { const [x, y] = [a.split('.'), b.split('.')]; return a === b ? label(a) : x[0] === y[0] ? `${label(a)}–${y[1]}` : `${label(a)} to ${label(b)}`; };
