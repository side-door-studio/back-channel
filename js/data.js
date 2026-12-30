import { NEWS_URL } from './config.js';
import { CATS } from './util.js';
const get = async (f, base = '', signal) => { const r = await fetch(`${base}data/${f}.json`, { cache: 'no-cache', signal }); if (!r.ok) throw Error(`${base}data/${f}.json: ${r.status}`); return r.json(); };
const FILES = ['countries', 'weekly-events', 'calendar', 'hotspots', 'arcs', 'glossary', 'challenges', 'disputes', 'meta', 'primers', 'outlets'], SCHEMA = 1;
const local = /^(localhost|127\.)/.test(location.hostname); // previews always show the files on this computer
const whole = e => ['id', 'title', 'summary', 'whyItMatters', 'date'].every(k => typeof e[k] === 'string') && Number.isFinite(e.lat) && Number.isFinite(e.lon) && ['countries', 'sources', 'roots', 'whatIf'].every(k => Array.isArray(e[k]) && e[k].length) && CATS[e.category]; // the last guard against a broken file
// The files refer to each other, so they are used as a complete set from one place, never mixed.
async function fetchSet(base) {
  if (base) {
    try {
      const set = await Promise.all(FILES.map(f => get(f, base, AbortSignal.timeout(7000)))), [countries, weekly] = set, ids = new Set(countries.map(c => c.id));
      if (weekly.schemaVersion !== SCHEMA || !weekly.events.length || !weekly.events.every(whole) || !weekly.events.every(e => e.countries.every(i => ids.has(i)))) throw Error('The online data does not match this version of the site.');
      return { set, from: 'online' };
    } catch (e) { console.warn('Using the data files that came with the site.', e); }
  }
  return { set: await Promise.all(FILES.map(f => get(f))), from: 'bundled' };
}
export const shapes = detail => get(`world-${detail}`);
// A shared link keeps working after its story leaves the weekly list. The archive lives with the online news files.
export async function pastStory(id, base = local ? '' : NEWS_URL) { const at = AbortSignal.timeout(7000), x = (await get('archive/index', base, at)).find(s => s.id === id); return x && get('archive/' + x.file.replace(/\.json$/, ''), base, at); }
export const flatMap = () => get('map2d');
export async function loadData(base = local ? '' : NEWS_URL) {
  let from; const [countries, weekly, calendar, hotspots, arcs, glossary, challenges, disputes, meta, primers, outlets] = (await fetchSet(base).then(r => (from = r.from, r))).set;
  const byId = new Map(countries.map(c => [c.id, c])), byName = new Map(countries.map(c => [c.name, c]));
  const metrics = { gdp: c => c.economy.gdpBn, population: c => c.population, defense: c => c.lenses.defensePctGdp, trade: c => c.economy.tradePctGdp };
  const sorted = Object.fromEntries(Object.entries(metrics).map(([k, f]) => [k, countries.map(f).filter(v => v != null).sort((a, b) => a - b)]));
  // Share of countries (with data) that this value is larger than.
  const rank = (k, c) => { const v = metrics[k](c); return v == null ? null : sorted[k].filter(x => x < v).length / Math.max(1, sorted[k].length - 1); };
  return { countries, byId, byName, weekly, events: weekly.events, calendar, hotspots, arcs, glossary, terms: new Map(glossary.flatMap(g => g.items).map(t => [t.term, t.text])), challenges, disputes, meta, primers, outlets, metrics, rank, from };
}
