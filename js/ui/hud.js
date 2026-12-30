import { h, $, icon, fmtDate, today, phone, toast, addDays } from '../util.js';
import { LENSES } from '../lenses.js';
import { prefs, savePrefs, progress, exportFile, importFile } from '../state/store.js';
import { xp, streak, level } from '../state/merge.js';
import { openPanel, refreshPanel } from './panel.js';
import { syncConfigured, getAdapter, syncNow } from '../sync/adapter.js';
import { weekList } from './event.js';
import { primersPanel, sourceGuide } from './primers.js';
import { startPanel } from './start.js';
export function rankChip() { const s = progress(), x = xp(s), l = level(x), n = streak(s); $('#rank').replaceChildren(h('span', {}, l.name), h('span', { class: 'bar' }, h('i', { style: { width: l.part * 100 + '%' } })), h('span', { class: 'streak' }, n ? `${n}-day streak` : `${x} XP`)); $('#rank').setAttribute('aria-label', `${l.name}, ${x} experience points, ${n}-day streak. Open progress.`); }
export function dock(app) {
  const items = [['week', 'This week', () => phone() ? app.week() : app.toggleWeek()], ['explore', 'Explore', () => app.explore()], ['play', 'Play', () => app.play()], ['more', 'More', () => app.more()]];
  $('#dock').replaceChildren(...items.map(([k, n, f]) => h('button', { type: 'button', class: k, 'data-k': k, onclick: f }, icon(k), n)));
}
export const pressed = key => document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === key)));
export function legend() { const L = LENSES[prefs.lens], on = prefs.lens !== 'week'; $('#legend').hidden = !on; if (on) $('#legend').replaceChildren(h('div', { class: 'keys' }, Object.values(L.cats).map(([n, c]) => h('span', {}, h('i', { class: 'sw', style: { '--c': c } }), n)))); }
export function explorePanel(app) {
  return { key: 'explore', title: 'Explore', render: () => {
    const lens = h('div', { class: 'chips' }, Object.entries(LENSES).map(([k, L]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(prefs.lens === k), onclick: () => { app.lens(k); refreshPanel(); } }, L.name)));
    const L = LENSES[prefs.lens], tog = (k, n) => h('label', { class: 'tog' }, n, h('input', { type: 'checkbox', checked: prefs.layers[k], onchange: e => { prefs.layers[k] = e.target.checked; savePrefs(); app.globe.setLayers(prefs.layers); } }));
    return [h('section', { class: 'sec' }, h('h3', {}, 'Color countries by'), lens, h('p', { class: 'small', style: { 'margin-top': '10px' } }, L.note, L.kind === 'I' ? ' This is an interpretation.' : '')),
      h('section', { class: 'sec' }, h('h3', {}, 'View'), h('div', { class: 'tabs' }, [['globe', '3D globe'], ['map', 'Flat map'], ['list', 'List']].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(app.view === k), onclick: async () => { await app.setView(k); refreshPanel(); } }, n)))),
      app.view === 'globe' && h('section', { class: 'sec' }, h('h3', {}, 'Show on the globe'), tog('events', 'Weekly events'), tog('trade', 'Trade routes'), tog('diplomatic', 'Diplomatic links'), tog('hotspots', 'Conflicts and chokepoints'), tog('disputes', 'Disputed areas'), tog('daylight', 'Live day and night'), h('p', { class: 'small' }, 'Route lines are simplified and do not show exact ship paths. Borders follow Natural Earth, which mostly draws who controls the ground.')),
      h('section', { class: 'sec' }, h('h3', {}, 'Routes and links'), app.data.arcs.map(a => h('button', { class: 'opt', type: 'button', onclick: () => app.route(a) }, a.label, h('span', { class: 'soft' }, { trade: 'Trade', disrupted: 'Disrupted', diplomatic: 'Diplomatic' }[a.kind]))))].filter(Boolean);
  } };
}
export function calendarPanel(app) {
  return { key: 'calendar', title: 'Coming up', render: () => {
    const now = today(), el = app.data.countries.filter(c => c.nextElection?.date).map(c => ({ date: c.nextElection.date, title: `${c.name}: ${c.nextElection.what}${c.nextElection.result ? '. ' + c.nextElection.result : ''}`, countries: [c.id] }));
    const pad = s => (s + '-12-31').slice(0, s.length < 5 ? 10 : 7) + (s.length === 7 ? '-31' : s.length > 7 ? s.slice(7, 10) : ''), all = [...app.data.calendar, ...el].map(e => ({ ...e, k: pad(e.end || e.date) })).filter(e => e.k >= addDays(now, -14)).sort((a, b) => a.k < b.k ? -1 : 1).slice(0, 60);
    return [h('ul', { class: 'cal' }, all.map(e => h('li', { class: e.k < now ? 'past' : '' }, h('time', {}, fmtDate(e.date) + (e.end ? ' to ' + fmtDate(e.end) : '')), h('p', {}, e.title), h('div', { class: 'row' }, e.countries.slice(0, 5).map(id => h('button', { class: 'link small', type: 'button', onclick: () => app.country(id) }, app.data.byId.get(id).name))))))];
  } };
}
export const glossaryPanel = app => ({ key: 'glossary', title: 'Glossary', render: () => app.data.glossary.map(g => h('section', { class: 'sec' }, h('h3', {}, g.group), h('ul', { class: 'gl' }, g.items.map(i => h('li', {}, h('b', {}, i.term), h('span', { class: 'soft' }, i.text)))))) });
export const weekPanel = app => ({ key: 'week', title: 'This week', render: () => [weekList(app, { heading: false })] });
export function progressPanel(app) {
  return { key: 'progress', title: 'Your progress', render: () => {
    const s = progress(), x = xp(s), l = level(x), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { try { await importFile(e.target.files[0]); toast('Progress combined with this device'); refreshPanel(); } catch (err) { toast(err.message); } } }), size = o => Object.keys(o).length;
    const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
    return [h('div', {}, h('div', { class: 'score' }, x, h('span', { style: { 'font-size': '20px' } }, ' XP')), h('p', { class: 'soft' }, l.next ? `${l.name}. ${l.need} XP to ${l.next}.` : l.name)),
      h('div', { class: 'days' }, week.map(d => h('div', {}, h('i', { class: (s.days[d] ? 'on' : '') + (d === today() ? ' today' : '') }), 'SMTWTFS'[new Date(d + 'T12:00').getDay()]))),
      h('dl', { class: 'kv' }, [['Streak', `${streak(s)} days`], ['Countries', `${size(s.countries)} of 197 explored`], ['Events', `${size(s.events)} read`], ['Primers', `${size(s.primers)} of ${app.data.primers.length} finished`], ['What-ifs', `${size(s.scenarios)} explored`]].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('section', { class: 'sec' }, h('h3', {}, 'Move to another device'), h('p', { class: 'soft' }, 'Save a file here, then load it on your other device. Both sets of progress are combined, so nothing is lost.'), h('div', { class: 'row', style: { 'margin-top': '10px' } }, h('button', { class: 'btn', type: 'button', onclick: exportFile }, 'Save progress file'), h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, 'Load progress file'), file)),
      syncConfigured() && cloud()].filter(Boolean);
  } };
}
function cloud() {
  const box = h('section', { class: 'sec' }), fail = e => toast(e?.message || 'Sync did not work. Your progress is still saved here.');
  const draw = async (sent) => { try { const a = await getAdapter(), who = await a.user(); box.replaceChildren(h('h3', {}, 'Cloud sync'), ...(who ? [h('p', { class: 'soft' }, `Signed in as ${who}.`), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => syncNow().then(() => { toast('Synced'); refreshPanel(); }, fail) }, 'Sync now'), h('button', { class: 'btn', type: 'button', onclick: async () => { await a.signOut(); draw(); } }, 'Sign out'))]
    : [h('form', { onsubmit: async e => { e.preventDefault(); const v = e.target.elements[0].value.trim(); try { if (sent) { await a.verify(sent, v); await syncNow(); draw(); } else { await a.signIn(v); draw(v); } } catch (err) { fail(err); } } }, h('input', { class: 'field', type: sent ? 'text' : 'email', inputmode: sent ? 'numeric' : 'email', autocomplete: sent ? 'one-time-code' : 'email', required: true, 'aria-label': sent ? 'Code from email' : 'Email', placeholder: sent ? 'Code from your email' : 'Email' }), h('button', { class: 'btn', style: { 'margin-top': '8px' } }, sent ? 'Sign in' : 'Email me a code'))])); } catch (e) { fail(e); } };
  draw(); return box;
}
export function morePanel(app) {
  const go = (n, v) => h('button', { class: 'opt', type: 'button', onclick: () => openPanel(v) }, n, h('span', { class: 'soft' }, '›'));
  return { key: 'more', title: 'More', render: () => [h('div', {}, go('Primers', primersPanel(app)), go('Coming up', calendarPanel(app)), go('Glossary', glossaryPanel(app)), go('Source guide', sourceGuide(app)), go('Your progress', progressPanel(app)), go('New here?', startPanel(app)), go('About and sources', about(app))),
    h('section', { class: 'sec' }, h('label', { class: 'tog' }, 'Sound effects', h('input', { type: 'checkbox', checked: prefs.sound, onchange: e => { prefs.sound = e.target.checked; savePrefs(); } })), h('label', { class: 'tog' }, 'Graphics', h('select', { onchange: e => { prefs.quality = e.target.value; savePrefs(); app.rebuild(); } }, [['auto', 'Automatic'], ['high', 'High'], ['low', 'Light']].map(([v, n]) => h('option', { value: v, selected: prefs.quality === v }, n)))))] };
}
const about = app => ({ key: 'about', title: 'About', render: () => [h('p', {}, 'An independent learning tool. It is not affiliated with any government, news organization or research institute it cites.'), h('p', {}, 'Interpretation marks a judgment that experts could dispute. Contested marks facts that are themselves in dispute.'), h('p', {}, '“Alignment” is measured relative to the United States and is this atlas’s own reading of the reporting.'), h('p', {}, 'Your progress is stored only in this browser unless you turn on sync. There is no tracking.'), h('section', { class: 'sec' }, h('h3', {}, 'Sources'), h('ul', {}, app.data.meta.sources.map(s => h('li', {}, s))), h('p', { class: 'small', style: { 'margin-top': '8px' } }, `Weekly events link to their own reporting. Last briefing: ${fmtDate(app.data.meta.lastBriefing)}. Earth imagery: NASA, via three-globe.`))] });
export function searchInit(app) {
  const q = $('#q'), box = $('#results'), D = app.data; let hits = [], at = 0; const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const idx = [...D.countries.map(c => ({ name: c.name, tag: c.region, n: norm(c.name), text: norm([c.leaders, c.capital, c.blocs.join(' '), c.economy.exports.join(' ')].join(' ')), go: () => app.country(c.id) })), ...D.events.map(e => ({ name: e.title, tag: 'This week', n: norm(e.title), text: '', go: () => app.event(e.id) })), ...D.primers.map(p => ({ name: p.title, tag: 'Primer', n: norm(p.title), text: norm(p.hook), go: () => app.primer(p.id) })), ...[...D.terms].map(([t, x]) => ({ name: t, tag: 'Glossary', n: norm(t), text: '', go: () => openPanel({ key: 'term' + t, title: t, render: () => [h('p', {}, x)] }) })), ...D.hotspots.map(x => ({ name: x.name, tag: 'Hotspot', n: norm(x.name), text: '', go: () => app.spot(x) }))];
  const close = () => { box.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }, choose = i => { const x = hits[i]; if (!x) return; q.value = ''; close(); q.blur(); x.go(); };
  const draw = () => { box.replaceChildren(...(hits.length ? hits.map((x, i) => h('li', { role: 'option', id: 'r' + i, 'aria-selected': String(i === at), onpointerdown: e => { e.preventDefault(); choose(i); } }, x.name, h('small', {}, x.tag))) : [h('li', {}, 'No matches')])); box.hidden = false; q.setAttribute('aria-expanded', 'true'); q.setAttribute('aria-activedescendant', 'r' + at); box.children[at]?.scrollIntoView({ block: 'nearest' }); };
  q.addEventListener('input', () => { const v = norm(q.value.trim()); at = 0; if (!v) return close(); hits = idx.map(x => ({ x, s: x.n.startsWith(v) ? 0 : x.n.includes(' ' + v) ? 1 : x.n.includes(v) ? 2 : x.text.includes(v) ? 3 : 9 })).filter(r => r.s < 9).sort((a, b) => a.s - b.s).slice(0, 12).map(r => r.x); draw(); });
  q.addEventListener('keydown', e => { if (box.hidden) return; if (e.key === 'ArrowDown') at = Math.min(hits.length - 1, at + 1); else if (e.key === 'ArrowUp') at = Math.max(0, at - 1); else if (e.key === 'Enter') return choose(at); else if (e.key === 'Escape') { e.stopPropagation(); return close(); } else return; e.preventDefault(); draw(); }); q.addEventListener('blur', close);
}
let region = ''; export function listView(app) {
  const root = $('#list'), L = LENSES[prefs.lens === 'week' ? 'align' : prefs.lens], regs = [...new Set(app.data.countries.map(c => c.region))].sort(), list = app.data.countries.filter(c => !region || c.region === region);
  root.replaceChildren(h('div', { class: 'tbl' }, h('h2', {}, `${list.length} countries`), h('div', { class: 'tools' }, ['', ...regs].map(r => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(region === r), onclick: () => { region = r; listView(app); } }, r || 'All'))), list.map(c => { const [n, col] = L.cats[L.get(c)]; return h('button', { class: 'rowc', type: 'button', onclick: () => app.country(c.id) }, h('i', { class: 'sw', style: { '--c': col } }), h('b', {}, c.name), h('span', { class: 'reg' }, c.region), h('span', {}, n)); })));
}
