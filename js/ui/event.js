import { h, fmtDate, CATS, glyph, phone, toast, ago, today } from '../util.js';
import { rich, termButton } from './glossary.js';
import { lab } from './dossier.js';
import { quizBox, sources } from './primers.js';
import { isNew, nextButton, startCard } from './start.js';
import { mark, progress, since, freshness } from '../state/store.js';
const sec = (t, ...k) => h('section', { class: 'sec' }, h('h3', {}, t), ...k);
function roots(e) { // How we got here: three steps, opened one at a time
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
async function share(e) {
  const url = `${location.origin}${location.pathname}#event=${e.id}`;
  if (phone() && navigator.share) try { return await navigator.share({ title: e.title, url }); } catch (err) { if (err.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); }
}
const catchUp = (e, app) => h('section', { class: 'catchup' }, h('h3', {}, 'Catch me up'), h('dl', {}, [['What this is', e.catchUp.what], ['Who wants what', e.catchUp.who], ['Why people care', e.catchUp.why]].map(([k, v]) => [h('dt', {}, k), h('dd', {}, rich(v))])),
  h('div', { class: 'chips' }, (e.primers || []).map(id => app.data.primers.find(p => p.id === id)).filter(Boolean).map(p => h('button', { class: 'chip', type: 'button', onclick: () => app.primer(p.id) }, `${p.title}: 2-minute primer`))));
export function eventView(e, app) {
  const old = !app.data.events.some(x => x.id === e.id);
  return [
    h('div', { class: 'row' }, glyph(e.category), h('span', { class: 'soft' }, CATS[e.category][0]), h('span', { class: 'small' }, `${fmtDate(e.date)} · ${e.region}`), h('button', { class: 'chip share', type: 'button', 'aria-label': 'Share this story', onclick: () => share(e) }, 'Share')),
    old && h('p', { class: 'news' }, `This story is from ${fmtDate(e.date)} and has left the weekly list. Things may have changed since.`),
    e.update && h('p', { class: 'news' }, h('b', {}, `Updated ${fmtDate(e.update.date, false)}: `), rich(e.update.text)),
    e.catchUp && catchUp(e, app),
    sec('What happened', h('p', {}, rich(e.summary)), h('p', {}, rich(e.whyItMatters))),
    e.disputed && h('p', { class: 'news' }, lab('C'), ' ', e.disputed),
    h('div', { class: 'chips' }, e.countries.map(id => app.data.byId.get(id)).filter(Boolean).map(c => h('button', { class: 'chip', type: 'button', onclick: () => app.country(c.id) }, c.name))),
    e.terms?.length > 0 && h('p', { class: 'soft' }, 'Words to know: ', e.terms.flatMap((t, i) => [i ? ', ' : '', termButton(t)])),
    sec('How we got here', roots(e)),
    h('section', { class: 'sec' }, h('div', { class: 'row', style: { 'margin-bottom': '8px' } }, h('h3', { style: { margin: 0 } }, 'What if…'), lab('I')), sandbox(e, app), h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'These are possible outcomes, not predictions, and no path is presented as better.')),
    e.quiz && quizBox(e.quiz), isNew() && e.lead && !old && nextButton('Next: play a round', () => app.play()),
    sources(e.sources, app)
  ].filter(Boolean);
}
export function weekList(app, { heading = true } = {}) {
  let cat = '', only = false; const root = h('div', { style: { display: 'contents' } });
  const draw = () => { const checked = ago(app.data.meta.lastChecked || app.data.meta.lastBriefing), fresh = app.data.events.filter(freshness), n = k => fresh.filter(e => freshness(e) === k).length, list = (only ? fresh : app.data.events).filter(e => !cat || e.category === cat), chips = h('div', { class: 'chips' }, Object.entries(CATS).map(([k, [n]]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(cat === k), onclick: () => { cat = cat === k ? '' : k; draw(); } }, n.split(' ')[0])));
    root.replaceChildren(heading ? h('header', {}, h('div', { class: 'weekhead' }, h('h2', {}, 'This week'), h('span', {}, `Checked ${checked.text}`)), chips) : chips, h('div', { class: 'weeklist' }, startCard(app, draw), !heading && h('p', { class: 'small pad' }, `Checked ${checked.text}`), checked.stale && h('p', { class: 'small pad warn' }, 'The news has not been checked for more than two days, so some stories may be out of date.'),
      fresh.length > 0 && h('div', { class: 'since' }, h('span', {}, h('b', {}, `Since your last visit, ${fmtDate(today(new Date(since())), false)}`), h('small', {}, [n('New') && `${n('New')} new`, n('Updated') && `${n('Updated')} updated`].filter(Boolean).join(', '))), h('button', { class: 'chip', type: 'button', 'aria-pressed': String(only), onclick: () => { only = !only; draw(); } }, only ? 'Show all' : 'Show only these')), list.map(e => h('button', { class: 'evt' + (e.lead ? ' lead' : ''), type: 'button', 'data-ev': e.id, onclick: () => app.event(e.id) }, glyph(e.category), h('span', {}, h('b', {}, e.title), h('small', {}, freshness(e) && h('span', { class: 'fresh' }, freshness(e)), `${fmtDate(e.date, false)} · ${e.region}`, progress().events[e.id] ? h('span', { class: 'seen' }, ' · read') : '')))))); };
  draw(); root.redraw = draw; return root;
}
