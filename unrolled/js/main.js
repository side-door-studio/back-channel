// Startup and moving between the three views. Links: #today, #day-3, #atlas, #codex.
import { h, $ } from './util.js';
import { load, D, atlas } from './data.js';
import { prefs } from './store.js';
import { initVersions, updateLinks } from './bible.js';
import { dayView, current } from './views/today.js';
import { codexView } from './views/codex.js';
import { openAtlas, initAtlas } from './views/atlas.js';
const view = n => $('#view-' + n), spot = {}; let here = 'today', shown = 0, lastDay = 'today', themed = false;
function show(name, hash) { // the only place that switches views, so they all behave the same
  if (name !== here) spot[here] = scrollY; here = name;
  for (const v of ['today', 'atlas', 'codex']) view(v).hidden = v !== name;
  for (const a of document.querySelectorAll('#shell [data-view]')) if (a.dataset.view === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  if (location.hash.slice(1) !== hash) try { history.pushState(null, '', '#' + hash); } catch { }
  if (name === 'today') lastDay = hash; $('#shell [data-view=today]').href = '#' + (name === 'today' ? 'today' : lastDay); // back to the day you were on, then to the current one
  scrollTo(0, spot[name] || 0);
}
const app = window.openScroll = {
  today: current, links: updateLinks,
  look() { if (prefs.theme) document.documentElement.dataset.theme = prefs.theme; else if (themed) delete document.documentElement.dataset.theme; themed = !!prefs.theme; },
  day(n, to) { shown = n; spot.today = 0; view('today').replaceChildren(...dayView(n, app).flat(9).filter(Boolean)); show('today', n === current() ? 'today' : 'day-' + n); if (to) $('#after').scrollIntoView(); },
  codex() { view('codex').replaceChildren(...codexView(app).flat(9).filter(Boolean)); show('codex', 'codex'); },
  map(o = {}) { show('atlas', 'atlas'); return openAtlas(app, { day: shown || current(), ...o }); }
};
function follow() {
  const [k, n] = location.hash.slice(1).split('-');
  if (k === 'main') return; if (k === 'atlas' || k === 'map') app.map(); else if (k === 'codex' || k === 'more') app.codex();
  else { const day = k === 'day' && D.days[n - 1] ? +n : current(); if (day === shown && here !== 'today') show('today', location.hash.slice(1) || 'today'); else app.day(day); }
}
async function boot() {
  app.look(); await load(); initVersions(); initAtlas(); follow(); addEventListener('hashchange', follow);
  $('#shell').addEventListener('click', e => { const l = e.target.closest('a'); if (l && !e.metaKey && !e.ctrlKey) { e.preventDefault(); history.pushState(null, '', l.hash); follow(); } }); // the browser would jump to the top before we could remember the spot
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
  setTimeout(() => atlas().catch(() => { }), 1500);
}
boot().catch(e => { console.error(e); view('today').replaceChildren(h('p', { class: 'wait' }, location.protocol === 'file:' ? 'Open this through a local server. See README.md.' : 'The plan could not load. Check your connection and reload.')); });
