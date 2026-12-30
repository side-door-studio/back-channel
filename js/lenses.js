import { CATS } from './util.js';
export const ALIGN = { reference: ['Reference', '#93A1AA'], ally: ['US ally', '#7FA6E8'], partner: ['US partner', '#6CC2AC'], hedger: ['Hedger', '#E0AE58'], adversary: ['US adversary', '#EE7F7F'], 'at-war': ['At war with the US', '#FF5C5C'], contested: ['Contested', '#AE9BE0'] };
const ND = ['No data', '#3A464D'];
const BINS = [[1, 'Under 1%', '#255963'], [2, '1–2%', '#3A8696'], [3.5, '2–3.5%', '#63B2C1'], [5, '3.5–5%', '#A9DCE6'], [Infinity, '5% or more', '#F4FCFF']];
export const LENSES = {
  week: { name: 'This week', note: 'Countries in this week’s events, colored by the kind of event.', cats: Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v])) },
  align: { name: 'Alignment with the US', kind: 'I', note: 'This atlas’s reading of the reporting, not an official category.', cats: ALIGN, get: c => c.alignment },
  trade: { name: 'Top trade partner', note: 'CIA World Factbook, 2023 shares. EU members count as one bloc.', cats: { us: ['United States', '#7FA6E8'], cn: ['China', '#EE8E6C'], eu: ['EU', '#B49CE8'], other: ['Another country', '#CBB67C'], nd: ND }, get: c => c.lenses.topPartner || 'nd' },
  regime: { name: 'Type of government', kind: 'I', note: 'V-Dem, 2025 data. An expert assessment by a named source.', cats: { closed: ['Closed autocracy', '#F09A7A'], eaut: ['Electoral autocracy', '#C98A45'], edem: ['Electoral democracy', '#3A8696'], ldem: ['Liberal democracy', '#A9DCE6'], nd: ['Not rated', '#3A464D'] }, get: c => c.lenses.regime || 'nd' },
  nuclear: { name: 'Nuclear status', note: 'Arms Control Association, SIPRI and FAS.', cats: { npt: ['Armed, NPT-recognized', '#F09A7A'], nonpt: ['Armed, outside the NPT', '#D9603B'], undecl: ['Undeclared arsenal', '#C98A45'], thresh: ['Threshold state', '#E8D08A'], host: ['Hosts weapons', '#B49CE8'], umb: ['Under US umbrella', '#3A8696'], none: ['None', '#3A464D'] }, get: c => c.lenses.nuclear || 'none' },
  defense: { name: 'Defense spending', note: 'Share of GDP. SIPRI for 45 countries, CIA estimates for the rest.', cats: { ...Object.fromEntries(BINS.map(([, n, c], i) => ['b' + i, [n, c]])), nd: ['No data or no army', '#3A464D'] }, get: c => { const v = c.lenses.defensePctGdp; return v == null ? 'nd' : 'b' + BINS.findIndex(b => v < b[0]); } },
  sanctions: { name: 'US sanctions', note: 'US Treasury country programs, October 2026.', cats: { comp: ['Comprehensive embargo', '#F09A7A'], ext: ['Extensive', '#C4733E'], tgt: ['Targeted', '#E8D08A'], none: ['No country program', '#3A464D'] }, get: c => c.lenses.usSanctions || 'none' },
  taiwan: { name: 'Recognizes Taiwan', note: 'Taiwan Ministry of Foreign Affairs, April 2026.', cats: { yes: ['Recognizes Taiwan', '#63B2C1'], self: ['Taiwan', '#E8EEF0'], no: ['Recognizes Beijing', '#3A464D'] }, get: c => c.id === 'taiwan' ? 'self' : c.lenses.recognizesTaiwan ? 'yes' : 'no' }
};
export function lensColor(key, data) { // returns id => hex or null
  const L = LENSES[key];
  if (key === 'week') { const m = new Map(); for (const e of [...data.events].reverse()) e.countries.slice(0, 2).forEach(id => m.set(id, CATS[e.category][1])); return id => m.get(id) || null; }
  return id => { const c = data.byId.get(id); return c ? L.cats[L.get(c)][1] : null; };
}
