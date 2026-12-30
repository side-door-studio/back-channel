import { $, phone, toast, h } from './util.js';
import { loadData, shapes, pastStory } from './data.js';
import { lensColor, LENSES } from './lenses.js';
import { prefs, savePrefs, mark, onProgress, startVisit } from './state/store.js';
import { startSync } from './sync/adapter.js';
import { webgl, pickQuality, watchFrames } from './globe/quality.js';
import { createFlat } from './globe/fallback.js';
import { glossaryInit, rich } from './ui/glossary.js';
import { panelInit, openPanel, closePanel, panelKey } from './ui/panel.js';
import { dossier } from './ui/dossier.js';
import { eventView, weekList } from './ui/event.js';
import { primerView } from './ui/primers.js';
import { isNew, startPanel } from './ui/start.js';
import * as hud from './ui/hud.js';
import { pulsePanel, missionClick, quit, playing } from './game/pulse.js';

const idle = { setPaused() { }, frame() { }, intro() { }, setLens() { }, setLayers() { }, home() { }, country() { }, event() { }, ripple() { }, spot() { }, route() { }, mission() { }, reveal() { }, destroy() { } };
const hash = s => history.replaceState(null, '', s ? '#' + s : location.pathname + location.search);
const past = new Map(); // older stories opened from a shared link
const app = {
  data: null, globe: idle, view: 'globe', three: null, flat: null,
  country(id) { const c = app.data.byId.get(id); if (!c) return; if (playing()) quit(app); app.globe.country(c); openPanel({ key: 'c:' + id, title: c.name, render: () => dossier(c, app), enter: () => app.globe.country(c) }); hash('country=' + id); hud.pressed(); if (mark('countries', id)) app.xp(5); },
  async event(id) { let e = app.data.events.find(x => x.id === id) || past.get(id); if (!e) { e = await pastStory(id).catch(() => null); if (!e) return toast('That story could not be found'); past.set(id, e); } if (playing()) quit(app); app.globe.event(e); openPanel({ key: 'e:' + id, title: e.title, render: () => eventView(e, app), enter: () => app.globe.event(e) }); hash('event=' + id); hud.pressed(phone() ? 'week' : ''); if (mark('events', id)) app.xp(5); document.querySelectorAll('.evt').forEach(b => b.setAttribute('aria-current', String(b.dataset.ev === id))); },
  primer(id) { const p = app.data.primers.find(x => x.id === id); if (!p) return; if (playing()) quit(app); openPanel({ key: 'p:' + id, title: p.title, render: () => primerView(p, app) }); hash('primer=' + id); hud.pressed(); },
  spot(x) { app.globe.spot(x); openPanel({ key: 's:' + x.id, title: x.name, render: () => [h('p', {}, rich(x.note)), h('div', { class: 'chips' }, x.countries.map(i => h('button', { class: 'chip', type: 'button', onclick: () => app.country(i) }, app.data.byId.get(i).name)))], enter: () => app.globe.spot(x) }); },
  route(a) { const enter = () => app.globe.route(a); enter(); openPanel({ key: 'a:' + a.id, title: a.label, enter, render: () => [h('p', {}, a.note), h('div', { class: 'chips' }, a.countries.map(i => h('button', { class: 'chip', type: 'button', onclick: () => app.country(i) }, app.data.byId.get(i).name)))] }); },
  xp(n) { toast(`+${n} XP`); },
  week() { open(hud.weekPanel(app), 'week'); }, explore() { open(hud.explorePanel(app), 'explore'); }, more() { open(hud.morePanel(app), 'more'); }, play() { open(pulsePanel(app), 'play'); }, progress() { open(hud.progressPanel(app), ''); },
  toggleWeek() { document.body.classList.toggle('noweek'); app.globe.frame(); },
  lens(k) { prefs.lens = k; savePrefs(); app.globe.setLens(lensColor(k, app.data), k === 'week' ? .34 : .5); hud.legend(); if (app.view === 'list') hud.listView(app); },
  async setView(v) {
    if (v === 'globe' && !app.three) { if (!webgl()) { toast('This browser cannot draw the 3D globe'); v = 'map'; } else v = await build3D(); }
    if (v === 'map' && !app.flat) app.flat = await createFlat($('#map2d'), { data: app.data, on });
    app.view = v; document.body.dataset.view = v; $('#globe').hidden = v !== 'globe'; $('#map2d').hidden = v !== 'map'; $('#list').hidden = v !== 'list'; app.three?.setPaused(v !== 'globe');
    app.globe = v === 'globe' ? app.three : v === 'map' ? app.flat : idle; app.lens(prefs.lens); if (v === 'list') hud.listView(app); return v;
  },
  async rebuild() { app.three?.destroy(); app.three = null; stopWatch?.(); if (app.view === 'globe') { await app.setView('globe'); app.three?.home(); } }
};
let stopWatch; window.atlas = app; // handy in the browser console: atlas.country("japan")
function open(v, key) { if (playing()) quit(app); if (panelKey() === v.key) return closePanel(); openPanel(v, { root: true }); hud.pressed(key); hash(''); }
const on = {
  country(id, at) { if (missionClick(app, id, at)) return; id ? app.country(id) : null; }, ocean(at) { if (missionClick(app, null, at)) return; if (!phone() && panelKey()) closePanel(); },
  event: e => app.event(e.id), hotspot: x => app.spot(x), dispute: x => app.spot(x)
};
async function build3D(force) {
  const Q = pickQuality(force || prefs.quality); document.body.classList.toggle('low', Q.name === 'low');
  try {
    const [{ createGlobe }, geo] = await Promise.all([import('./globe/layers.js'), shapes(Q.shapes)]);
    app.three = createGlobe($('#globe'), { data: app.data, features: geo.features, quality: Q, on, layers: prefs.layers });
    $('#globe').querySelector('canvas')?.addEventListener('webglcontextlost', () => { toast('The 3D view stopped, so this is the flat map'); app.three = null; app.setView('map'); });
    if (Q.name === 'high' && prefs.quality === 'auto') stopWatch = watchFrames(async () => { if (app.view !== 'globe' || playing()) return; app.three.destroy(); app.three = null; await build3D('low'); app.globe = app.three; app.lens(prefs.lens); app.three.home(); toast('Switched to lighter graphics to keep things smooth'); });
    return 'globe';
  } catch (e) { console.error(e); app.three = null; toast('The 3D globe could not load, so this is the flat map'); return 'map'; }
}
const follow = () => { const link = new URLSearchParams(location.hash.slice(1)), k = ['country', 'event', 'primer'].find(x => link.get(x)); if (k) app[k](link.get(k)); return !!k; };
async function boot() {
  app.data = await loadData(); glossaryInit(app.data); startVisit(app.data.events); if (!LENSES[prefs.lens]) prefs.lens = 'week';
  panelInit({ onClose: () => { hash(''); hud.pressed(); if (!playing()) app.globe.home(); document.querySelectorAll('.evt[aria-current=true]').forEach(b => b.removeAttribute('aria-current')); }, onFrame: () => app.globe.frame() });
  const wk = weekList(app); $('#week').append(wk); onProgress(() => { hud.rankChip(); wk.redraw(); }); hud.rankChip(); hud.dock(app); hud.searchInit(app); hud.legend();
  $('#brand').onclick = () => { quit(app); closePanel(); app.globe.home(); }; $('#rank').onclick = app.progress; $('#skip').onclick = async e => { e.preventDefault(); await app.setView('list'); $('#list').focus(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') playing() ? quit(app) : closePanel(); if (e.key === '/' && !/INPUT|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); } });
  await app.setView('globe'); $('#loader').classList.add('done'); setTimeout(() => $('#loader').remove(), 1000);
  addEventListener('hashchange', follow);
  if (!follow()) { app.globe.intro(); if (phone() && isNew() && !prefs.startSeen) { prefs.startSeen = true; savePrefs(); openPanel(startPanel(app), { root: true }); } } // phones have no week list on screen, so say hello once
  startSync(); if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.)/.test(location.hostname))) navigator.serviceWorker.register('sw.js').catch(() => { });
}
boot().catch(e => { console.error(e); $('#loader').replaceChildren(h('p', {}, location.protocol === 'file:' ? 'Open the atlas through a local server. See README.md for the one-line command.' : 'The atlas data could not load. Reload the page to try again.')); });
