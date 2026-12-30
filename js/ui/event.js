import { h, fmtDate, CATS, glyph } from '../util.js';
import { rich, termButton } from './glossary.js';
import { lab } from './dossier.js';
import { mark, progress } from '../state/store.js';
const sec = (t, ...k) => h('section', { class: 'sec' }, h('h3', {}, t), ...k);
function roots(e) { // Historical Roots: three steps, opened one at a time
  const list = h('ol', { class: 'roots' }); const draw = open => list.replaceChildren(...e.roots.map((r, i) => h('li', {}, h('button', { type: 'button', 'aria-expanded': String(i === open), onclick: () => draw(i === open ? -1 : i) }, h('time', {}, r.when), h('b', {}, r.title)), i === open && h('p', {}, rich(r.text)))));
  draw(0); return list;
}
function sandbox(e, app) {
  const box = h('div'), draw = b => {
    const nm = ids => ids.map(i => app.data.byId.get(i)?.name).filter(Boolean).join(', ');
    box.replaceChildren(h('div', { class: 'tabs' }, e.whatIf.map(x => h('button', { type: 'button', 'aria-pressed': String(x === b), onclick: () => { draw(x); app.globe.ripple(e, x); if (mark('scenarios', `${e.id}:${x.id}`)) app.xp(10); } }, x.label))),
      ...(b ? [h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'Assumes: ' + b.assumption), h('div', { class: 'views' }, [['Domestic economic', b.domestic], ['Regional neighbors', b.regional], ['Global strategic', b.global]].map(([t, v]) => h('div', {}, h('h4', {}, t, h('span', {}, v.who === 'Global' ? '' : ' · ' + v.who)), h('p', {}, rich(v.text))))),
        h('div', { class: 'waves' }, b.waves.map((w, i) => h('span', {}, h('i', { class: 'sw', style: { '--c': ['#F2B95C', '#E08F4E', '#8FA9B4'][i] } }), `${['First', 'Next', 'Further out'][i]}: ${nm(w)}`)))] : [h('p', { class: 'soft', style: { 'margin-top': '10px' } }, 'Choose a path to see who feels it first and watch it spread across the globe.')]));
  }; draw(null); return box;
}
export function eventView(e, app) {
  return [
    h('div', { class: 'row' }, glyph(e.category), h('span', { class: 'soft' }, CATS[e.category][0]), h('span', { class: 'small' }, `${fmtDate(e.date)} · ${e.region}`)),
    h('p', {}, rich(e.summary)), sec('Why it matters', h('p', {}, rich(e.whyItMatters))),
    e.disputed && h('p', { class: 'news' }, lab('C'), ' ', e.disputed),
    h('div', { class: 'chips' }, e.countries.map(id => app.data.byId.get(id)).filter(Boolean).map(c => h('button', { class: 'chip', type: 'button', onclick: () => app.country(c.id) }, c.name))),
    h('section', { class: 'sec' }, h('div', { class: 'row', style: { 'margin-bottom': '8px' } }, h('h3', { style: { margin: 0 } }, 'What if…'), lab('I')), sandbox(e, app), h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'These are possible outcomes, not predictions, and no path is presented as better.')),
    sec('Historical roots', roots(e)),
    e.terms?.length > 0 && sec('Useful terms', h('p', {}, e.terms.flatMap((t, i) => [i ? ', ' : '', termButton(t)]))),
    sec('Sources', h('ul', {}, e.sources.map(s => h('li', {}, h('a', { href: /^https:\/\//.test(s.url) ? s.url : '#', target: '_blank', rel: 'noopener noreferrer' }, s.name)))))
  ].filter(Boolean);
}
export function weekList(app, { heading = true } = {}) {
  let cat = ''; const root = h('div', { style: { display: 'contents' } });
  const draw = () => { const W = app.data.weekly, list = app.data.events.filter(e => !cat || e.category === cat), chips = h('div', { class: 'chips' }, Object.entries(CATS).map(([k, [n]]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(cat === k), onclick: () => { cat = cat === k ? '' : k; draw(); } }, n.split(' ')[0])));
    root.replaceChildren(heading ? h('header', {}, h('div', { class: 'weekhead' }, h('h2', {}, 'This week'), h('span', {}, `Updated ${fmtDate(W.generated)}`)), chips) : chips, h('div', { class: 'weeklist' }, list.map(e => h('button', { class: 'evt' + (e.lead ? ' lead' : ''), type: 'button', 'data-ev': e.id, onclick: () => app.event(e.id) }, glyph(e.category), h('span', {}, h('b', {}, e.title), h('small', {}, `${fmtDate(e.date, false)} · ${e.region}`, progress().events[e.id] ? h('span', { class: 'seen' }, ' · read') : '')))))); };
  draw(); root.redraw = draw; return root;
}
