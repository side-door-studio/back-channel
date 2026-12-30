import { h, $ } from './util.js';
import { load, D, book, places } from './data.js';
import { prefs } from './store.js';
import { dayView, moreView, current } from './today.js';
import { readView, stopReading } from './reader.js';
import { openMap, closeMap, initMap } from './map.js';
const main = $('#main'); let tab = 'today', seen = '';
const app = window.unrolled = {
  here: '', today: current,
  hash(x) { if (x !== 'map') app.here = x; seen = x; try { history.replaceState(null, '', x ? '#' + x : location.pathname + location.search); } catch { } },
  look() { document.documentElement.style.setProperty('--size', prefs.size + 'px'); if (prefs.theme) document.documentElement.dataset.theme = prefs.theme; else if (themed) delete document.documentElement.dataset.theme; themed = !!prefs.theme; },
  day(n, to) { stopReading(); tab = 'today'; main.replaceChildren(...dayView(n, app).flat().filter(Boolean)); nav(); app.hash(n === current() || to === true ? '' : 'day-' + n); if (to) $('#after').scrollIntoView(); else scrollTo(0, 0); },
  read(ref) { closeMap(); tab = 'read'; nav(); scrollTo(0, 0); return readView(ref, app, main); },
  map: o => openMap(app, o),
  more() { stopReading(); tab = 'more'; main.replaceChildren(...moreView(app)); nav(); app.hash('more'); scrollTo(0, 0); }
};
let themed = false;
const nav = () => $('#nav').replaceChildren(...[['today', 'Today', () => app.day(current())], ['read', 'Read', () => app.read(prefs.at || D.plan.days[current() - 1].frm)], ['map', 'Map', () => app.map({ chapter: tab === 'read' ? prefs.at : null, day: tab === 'today' ? +app.here.split('-')[1] || current() : null })], ['more', 'More', app.more]].map(([k, t, f]) => h('button', { type: 'button', 'aria-current': k === tab ? 'page' : null, onclick: f }, t)));
function follow() { const [k, a, b] = location.hash.slice(1).split('-'); if (k === 'day' && D.plan.days[a - 1]) app.day(+a); else if (k === 'read' && D.at.has(`${a}.${b}`)) app.read(`${a}.${b}`); else if (k === 'more') app.more(); else { app.day(current()); if (k === 'map') app.map({}); } }
async function boot() {
  app.look(); await load(); initMap(); follow(); addEventListener('hashchange', () => { if (location.hash.slice(1) !== seen) { closeMap(); follow(); } });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
  setTimeout(() => { places().catch(() => { }); const d = D.plan.days[current() - 1]; [...new Set([...d.chapters, d.to].map(c => c.split('.')[0]))].forEach(b => book(b).catch(() => { })); }, 1500); // so today's reading works offline
}
boot().catch(e => { console.error(e); main.replaceChildren(h('p', { class: 'wait' }, location.protocol === 'file:' ? 'Open this through a local server. See README.md.' : 'The plan could not load. Check your connection and reload.')); });
