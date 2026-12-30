import { h, fmtDate, fmtUSD, fmtNum, fmtPct, daysSince, glyph } from '../util.js';
import { rich, termButton } from './glossary.js';
import { ALIGN, LENSES } from '../lenses.js';
const sec = (t, ...k) => h('section', { class: 'sec' }, h('h3', {}, t), ...k);
export const lab = k => h('span', { class: 'lab ' + k, title: k === 'I' ? 'Reasonable experts could disagree' : 'The facts themselves are disputed' }, k === 'I' ? 'Interpretation' : 'Contested');
const STATS = [['gdp', 'Economy (GDP)', c => fmtUSD(c.economy.gdpBn), c => c.economy.gdpYear], ['defense', 'Defense, share of GDP', c => fmtPct(c.lenses.defensePctGdp), c => c.lenses.defenseYear], ['trade', 'Trade, share of GDP', c => fmtPct(c.economy.tradePctGdp), c => c.economy.tradeYear], ['population', 'Population', c => fmtNum(c.population)]];
let compareId = '';
function stats(c, app) {
  const { data } = app, box = h('div'), draw = () => {
    const o = data.byId.get(compareId), bar = (r, col, two) => { const i = h('i', { style: { '--c': col } }); requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = (r == null ? 0 : Math.max(2, r * 100)) + '%'; })); return h('div', { class: 'track' + (two ? ' two' : '') }, i); };
    box.replaceChildren(...STATS.map(([k, name, val, yr]) => { const r = data.rank(k, c); return h('div', { class: 'stat' }, h('div', { class: 'top' }, h('span', {}, name, yr?.(c) ? h('span', { class: 'small' }, ' ' + yr(c)) : ''), h('b', {}, val(c))), bar(r, '#5CC8D7'), o && o.id !== c.id ? [h('div', { class: 'top small' }, h('span', {}, o.name), h('span', {}, val(o))), bar(data.rank(k, o), '#E0AE58', true)] : h('span', { class: 'small' }, r == null ? 'No reliable figure' : `Higher than ${Math.round(r * 100)}% of countries`)); }));
  };
  const pick = h('select', { 'aria-label': 'Compare with another country', onchange: e => { compareId = e.target.value; draw(); } }, h('option', { value: '' }, 'Compare with…'), data.countries.filter(x => x.id !== c.id).map(x => h('option', { value: x.id, selected: x.id === compareId }, x.name)));
  draw(); return [pick, h('div', { style: { height: '12px' } }), box];
}
const partners = (list, app) => list.slice(0, 5).map(p => { const t = app.data.byName.get(p.name); return h('div', { class: 'part' }, t ? h('button', { class: 'link', type: 'button', onclick: () => app.country(t.id) }, p.name) : h('span', { class: 'soft' }, p.name), h('div', { class: 'track' }, h('i', { style: { width: p.pct + '%' } })), h('b', {}, p.pct + '%')); });
export function dossier(c, app) {
  const { data } = app, [al, col] = ALIGN[c.alignment], age = daysSince(c.verified), stale = age > (c.tier === 1 ? 30 : 90), ev = data.events.filter(e => e.countries.includes(c.id)), hs = data.hotspots.filter(x => x.countries.includes(c.id)), L = c.lenses, E = c.economy, N = c.nextElection;
  const kv = [['Government', rich(c.government)], c.powerInPractice && ['In practice', [...rich(c.powerInPractice), ' ', lab('I')]], c.leaders && ['Leaders', c.leaders], ['Capital', [c.capital, c.capitalContested ? [' ', lab('C')] : '']], c.blocs.length && ['Blocs', c.blocs.flatMap((b, i) => [i ? ', ' : '', ...rich(b)])], N?.what && ['Next election', N.date ? `${N.what}, ${fmtDate(N.date)}${N.result ? '. ' + N.result : ''}` : N.what], c.lastChange && ['Last change', c.lastChange]].filter(Boolean);
  const facts = ['regime', 'nuclear', 'sanctions', 'taiwan'].map(k => [LENSES[k].name, LENSES[k].cats[LENSES[k].get(c)][0]]);
  return [
    h('div', { class: 'row' }, h('span', { class: 'pill', style: { '--c': col } }, al), h('span', { class: 'small' }, c.region), h('span', { class: 'small', style: stale ? { color: 'var(--amber)' } : {} }, `Checked ${fmtDate(c.verified)}${stale ? ', may be out of date' : ''}`)),
    c.headline && h('p', { class: 'news' }, rich(c.headline)), c.caution && h('p', { class: 'small' }, c.caution),
    ev.length > 0 && sec('In this week’s events', h('div', {}, ev.map(e => h('button', { class: 'evt', type: 'button', onclick: () => app.event(e.id) }, glyph(e.category), h('b', {}, e.title))))),
    sec('How it compares', ...stats(c, app)),
    sec('Who holds power', c.whoHoldsPower && h('p', {}, rich(c.whoHoldsPower)), h('dl', { class: 'kv', style: { 'margin-top': '10px' } }, kv.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
    c.leverage && sec('Leverage', h('dl', { class: 'kv' }, h('dt', {}, 'What it has'), h('dd', {}, rich(c.leverage.has)), h('dt', {}, 'What it needs'), h('dd', {}, rich(c.leverage.needs)))),
    c.priorities && sec('Priorities', h('p', {}, rich(c.priorities))), c.usRelations && sec('Relations with the US', h('p', {}, rich(c.usRelations))),
    sec('Trade', E.exports.length > 0 && h('p', {}, h('span', { class: 'soft' }, 'Sells '), E.exports.join(', '), '.'), E.imports.length > 0 && h('p', {}, h('span', { class: 'soft' }, 'Buys '), E.imports.join(', '), '.'), h('h4', { style: { 'margin-top': '14px' } }, 'Where exports go'), partners(E.exportPartners, app), h('h4', { style: { 'margin-top': '14px' } }, 'Where imports come from'), partners(E.importPartners, app), E.note && h('p', { class: 'small' }, E.note), h('p', { class: 'small' }, `Partner shares ${E.partnersYear || ''}. ${E.source || ''}`)),
    sec('At a glance', h('dl', { class: 'kv' }, facts.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])), L.sanctionsNote && h('p', { class: 'small' }, L.sanctionsNote), L.unNote && h('p', { class: 'small' }, L.unNote), L.defenseNote && h('p', { class: 'small' }, L.defenseNote), L.regimeNote && h('p', { class: 'small' }, L.regimeNote)),
    hs.length > 0 && sec('Hotspots', hs.map(x => h('p', {}, h('button', { class: 'link', type: 'button', onclick: () => app.spot(x) }, x.name)))),
    c.terms.length > 0 && sec('Useful terms', h('p', {}, c.terms.flatMap((t, i) => [i ? ', ' : '', termButton(t)])))
  ].filter(Boolean);
}
