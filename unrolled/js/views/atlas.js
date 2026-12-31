// The Atlas: bundled terrain, one track of places at a time, how sure we are, and today's borders. The map is drawn once and then kept.
import { h, $, calm, toast } from '../util.js';
import { D, atlas, label, modern as loadModern } from '../data.js';
import { bibleLink } from '../bible.js';
import { prefs, savePrefs, did } from '../store.js';
import { startPins, setPins, refreshPins } from '../pins.js';
import { rich } from '../terms.js';
const SURE = ['Disputed', 'Probable', 'Widely agreed'], sure = p => p.sites[0][3] >= 80 ? 2 : p.sites[0][3] >= 50 ? 1 : 0;
const WHY = { named: 'Named in the text', proposed: 'Proposed location', tradition: 'Tradition' };
const SEAS = [['Mediterranean Sea', 28.5, 33.9, 3], ['Black Sea', 34, 43.2, 3], ['Red Sea', 37.2, 23.6, 3], ['Dead Sea', 35.48, 31.5, 8], ['Sea of Galilee', 35.59, 32.82, 8]], LANDS = [['Mesopotamia', 43.2, 34.4, 3], ['Asia Minor', 32.6, 39.2, 3], ['Arabia', 42, 28.4, 3]];
const base = new URL('.', document.baseURI).href, fc = f => ({ type: 'FeatureCollection', features: f }), pt = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: c } }), line = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'LineString', coordinates: c } });
const wide = () => innerWidth >= 900, at = p => p.sites[0].slice(1, 3), place = id => D.placeById.get(id);
let map, making, L, app, day, asked, now, track = 'day', route = null, chosen = null, alleged = false, every = false, open = wide();
const dem = (name, minzoom, maxzoom, bounds) => ({ type: 'raster-dem', encoding: 'terrarium', tileSize: 512, minzoom, maxzoom, bounds, tiles: [`${base}data/terrain/${name}/{z}-{x}-{y}.png`] });
const shade = (id, source, o) => ({ id, type: 'hillshade', source, ...o, paint: { 'hillshade-exaggeration': .55, 'hillshade-shadow-color': '#07080A', 'hillshade-highlight-color': '#C9A75A', 'hillshade-accent-color': '#0F1115' } });
const style = () => ({
  version: 8, sources: { wide: dem('wide', 3, 6, [9, 21, 54, 44]), wide2: dem('wide', 3, 6, [9, 21, 54, 44]), near: dem('near', 7, 8, [32, 27.7, 36.9, 33.9]), ...Object.fromEntries(['land', 'lakes', 'rivers'].map(n => [n, { type: 'geojson', data: `${base}data/${n}.json`, ...(n === 'land' ? { attribution: 'Terrain Tiles, Natural Earth, OpenBible.info' } : {}) }])), places: { type: 'geojson', data: fc([]), cluster: true, clusterRadius: 46, clusterMaxZoom: 9 }, borders: { type: 'geojson', data: fc([]) }, words: { type: 'geojson', data: fc([]) }, alt: { type: 'geojson', data: fc([]) }, path: { type: 'geojson', data: fc([]) } },
  terrain: { source: 'wide', exaggeration: 1.4 },
  layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#0B141C' } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#2E2B24' } },
  { id: 'tint', type: 'color-relief', source: 'wide2', paint: { 'color-relief-opacity': .75, 'color-relief-color': ['interpolate', ['linear'], ['elevation'], -430, '#1D1A16', -60, '#2A2620', 0, 'rgba(45,42,34,0)', 60, '#2F2D26', 500, '#3D382C', 1200, '#544A35', 2200, '#6E5E3F', 3500, '#A8966C'] } },
  shade('hill', 'wide2', { maxzoom: 7 }), shade('hillnear', 'near', { minzoom: 7 }),
  { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': '#0F1D28' } }, { id: 'rivers', type: 'line', source: 'rivers', paint: { 'line-color': '#3E6076', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, .8, 9, 3] } },
  { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#D4AF37', 'line-opacity': .45, 'line-width': 1 } },
  { id: 'borders', type: 'line', source: 'borders', filter: ['==', ['get', 'd'], 0], paint: { 'line-color': '#AEB9C6', 'line-opacity': .55, 'line-width': 1.2 } },
  { id: 'disputed', type: 'line', source: 'borders', filter: ['==', ['get', 'd'], 1], paint: { 'line-color': '#AEB9C6', 'line-opacity': .7, 'line-width': 1.2, 'line-dasharray': [1.5, 2.5] } },
  { id: 'words', type: 'symbol', source: 'words', filter: ['>=', ['zoom'], ['get', 'z']], layout: { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 12, 8, 17], 'text-letter-spacing': .14, 'text-max-width': 7, 'text-font': ['sans-serif'] }, paint: { 'text-color': ['match', ['get', 'k'], 'sea', '#6F93A8', 'now', '#C6D0DB', '#A08F68'], 'text-opacity': .8, 'text-halo-color': 'rgba(12,13,16,.7)', 'text-halo-width': 1 } },
  { id: 'path', type: 'line', source: 'path', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-opacity': ['get', 'o'], 'line-width': 3, 'line-dasharray': [1.2, 1.8] } },
  { id: 'altline', type: 'line', source: 'alt', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#C98B5B', 'line-width': 1.5, 'line-dasharray': [2, 2] } },
  { id: 'every', type: 'circle', source: 'places', paint: { 'circle-radius': ['case', ['has', 'point_count'], 13, 5], 'circle-color': ['case', ['has', 'point_count'], 'rgba(24,27,32,.9)', '#CFC7B4'], 'circle-stroke-color': ['case', ['has', 'point_count'], '#8D8671', '#0F1115'], 'circle-stroke-width': 1.3 } },
  { id: 'everynames', type: 'symbol', source: 'places', layout: { 'text-field': ['case', ['has', 'point_count'], ['to-string', ['get', 'point_count']], ['get', 'name']], 'text-size': 12.5, 'text-offset': ['case', ['has', 'point_count'], ['literal', [0, 0]], ['literal', [0, 1.3]]], 'text-font': ['sans-serif'] }, paint: { 'text-color': '#D8D2C2', 'text-halo-color': 'rgba(12,13,16,.9)', 'text-halo-width': 1.4 } },
  { id: 'alt', type: 'circle', source: 'alt', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': 'rgba(201,139,91,.2)', 'circle-stroke-color': '#C98B5B', 'circle-stroke-width': 2.5 } },
  { id: 'altnames', type: 'symbol', source: 'alt', filter: ['has', 'name'], layout: { 'text-field': ['get', 'name'], 'text-size': 13, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-font': ['sans-serif'] }, paint: { 'text-color': '#E7B58D', 'text-halo-color': '#0F1115', 'text-halo-width': 1.6 } }]
});
async function make() {
  L = await import('../vendor/maplibre-gl.mjs'); const [w, s, e, n] = D.days[day - 1].region.box;
  map = new L.Map({ container: 'canvas', style: style(), center: [(w + e) / 2, (s + n) / 2], zoom: 5, pitch: 20, minZoom: 3.2, maxZoom: 11, maxPitch: 60, maxBounds: [[2, 15], [62, 49]], attributionControl: false, pixelRatio: Math.min(devicePixelRatio, 2), locale: { 'Map.Title': 'Map of Bible places. The places are buttons you can reach by keyboard.' } });
  map.addControl(new L.AttributionControl({ compact: true }), 'bottom-left'); map.addControl(new L.NavigationControl({ showCompass: false }), 'bottom-left');
  map.on('error', e => console.warn(e.error?.message));
  await new Promise((ok, no) => { map.once('style.load', ok); setTimeout(() => no(Error('The map took too long')), 20000); });
  const near = (e, layers) => map.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers })[0];
  map.on('click', async e => { const f = near(e, ['alt', 'every']); if (!f) return; const p = f.properties; if (p.id) show(p.id); else map.easeTo({ center: f.geometry.coordinates, zoom: Math.min(11, await map.getSource('places').getClusterExpansionZoom(p.cluster_id) + .3), duration: calm() ? 0 : 700 }); });
  map.on('mousemove', e => { map.getCanvas().style.cursor = near(e, ['alt', 'every']) ? 'pointer' : ''; });
  startPins(map, pick, (out, n) => { const b = $('#showall'); b.hidden = !out || (!wide() && (open || !$('#sheet').hidden)) || n < 2; b.textContent = `Show all ${n} places`; });
  $('#showall').onclick = () => fit(pins().map(at), 9);
  setTimeout(() => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), 4000);
}
// Where to look. Keeps clear of the drawer and the card, and never zooms out past `min` for a day's region.
function fit(cs, max = 8.5, min = 3.2, jump) {
  if (!map || !cs.length) return; const card = !$('#sheet').hidden, side = wide(), b = cs.reduce((b, c) => b.extend(c), new L.LngLatBounds(cs[0], cs[0]));
  const c = map.cameraForBounds(b, { padding: side ? { top: 50, bottom: 50, left: $('#legend').getBoundingClientRect().right + 50, right: card ? innerWidth - $('#sheet').getBoundingClientRect().left + 50 : 70 } : { top: 135, right: 45, bottom: (card ? $('#sheet').offsetHeight : 40) + 25, left: 45 }, maxZoom: max, bearing: 0 }); if (!c) return;
  map.easeTo({ center: c.center, zoom: Math.max(c.zoom, min), bearing: 0, duration: calm() || jump ? 0 : 1100 });
}
const stops = () => D.routes[route.id].stops.map(x => place(x.place)), theDay = () => D.days[day - 1];
const pins = () => { const l = route ? stops() : theDay().places.map(place), c = chosen && place(chosen); return c && !l.includes(c) ? [...l, c] : l; };
function draw() { // everything on the map follows from track, route, chosen and the switches
  legend(); if (!map) return; const st = route?.i >= 0 && D.routes[route.id].stops[route.i], on = chosen || st?.place, t = D.tracks.find(t => t.id === track);
  setPins(pins(), on); const cs = route ? stops().map(at) : [], k = st ? route.i + 1 : cs.length;
  map.getSource('path').setData(fc([k > 1 && line(cs.slice(0, k), { c: t.color, o: 1 }), k < cs.length && line(cs.slice(Math.max(0, k - 1)), { c: t.color, o: .3 })].filter(Boolean)));
  const f = [], one = chosen ? place(chosen) : st && st.label !== 'named' ? place(st.place) : null;
  if (one) one.sites.slice(1).forEach(x => f.push(pt(x.slice(1, 3), { id: one.id, name: x[0] }), line([at(one), x.slice(1, 3)]))); else if (alleged) pins().forEach(q => q.sites.slice(1).forEach(x => f.push(pt(x.slice(1, 3), { id: q.id, name: `${q.name}?` }))));
  map.getSource('alt').setData(fc(f)); const mine = new Set(pins()); map.getSource('places').setData(fc(every ? D.places.filter(p => !mine.has(p)).map(p => pt(at(p), { id: p.id, name: p.name })) : []));
  const m = prefs.modern && now; map.getSource('borders').setData(m ? now.borders : fc([])); map.getSource('words').setData(fc([...SEAS.map(x => [...x, 'sea']), ...(m ? now.labels.map(([n, x, y, a]) => [n, x, y, a > 15 ? 3 : a > 3 ? 4.6 : a > .5 ? 6 : 7.5, 'now']) : LANDS.map(x => [...x, 'old']))].map(([name, x, y, z, k]) => pt([x, y], { name, z, k }))));
}
function sheet(...kids) { const el = $('#sheet'); el.hidden = false; el.scrollTop = 0; el.replaceChildren(...kids.flat(5).filter(Boolean)); if (!wide()) open = false; }
const head = (title, close) => h('div', { class: 'head' }, h('h2', {}, title), h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: close }, '×'));
const close = () => { chosen = null; if (route) play(route.id, route.i, true); else { $('#sheet').hidden = true; draw(); } };
const hide = () => { $('#sheet').hidden = true; if (route) route.i = -1; draw(); };
function today(p) { // the modern note, only while that switch is on
  const c = prefs.modern && now?.at[p.id], m = D.modern[c]; if (!m) return; const area = p.type === 'region';
  return h('section', { class: 'nowcard' }, h('span', { class: 'kind' }, area ? 'The pin is in today’s' : sure(p) ? 'Where this is today' : 'The leading site is in today’s'), h('b', {}, c), m.capital && h('span', { class: 'small' }, `Capital: ${m.capital}`), h('p', {}, m.text), area && h('p', { class: 'small' }, 'Ancient regions do not match today’s borders.'));
}
function show(id, still) {
  const p = place(id); if (!p) return; chosen = id; did('pins', id);
  const inDay = p.at.filter(v => theDay().chapters.includes(v.split('.', 2).join('.'))), list = inDay.length ? inDay : p.at, k = sure(p), verse = v => bibleLink(v, null, ''), n = Math.min(list.length, 60);
  const more = h('div', { class: 'chips' }, list.slice(0, 4).map(verse), n > 4 && h('button', { type: 'button', onclick: e => { e.target.remove(); more.append(...list.slice(4, 60).map(verse)); } }, `${n - 4} more`));
  sheet(head(p.name, close), h('p', {}, h('span', { class: 'sure s' + k }, SURE[k]), ` ${p.type}, ${p.verses.length} ${p.verses.length === 1 ? 'verse' : 'verses'}`), today(p),
    p.sites.length > 1 && h('details', { open: k < 2 }, h('summary', {}, k === 2 ? 'Other suggested sites' : 'Where was it?'), h('ol', { class: 'sites' }, p.sites.map(x => h('li', {}, h('span', {}, x[0]), h('i', { style: { '--n': x[3] } }), h('span', { title: 'Scholarly agreement out of 100' }, x[3]))))),
    h('p', {}, h('b', {}, inDay.length ? `In day ${day}` : 'Mentioned in')), more);
  draw(); if (!still) { const cs = p.sites.map(x => x.slice(1, 3)); fit(k === 2 ? cs.slice(0, 1) : cs, 7.4); }
}
const pick = id => { const i = route ? D.routes[route.id].stops.findIndex(x => x.place === id) : -1; if (i >= 0) play(route.id, i); else show(id); };
function showDay(jump) { track = 'day'; route = chosen = null; $('#sheet').hidden = true; if (!wide()) open = false; draw(); const [w, s, e, n] = theDay().region.box; fit([[w, s], [e, n]], 9.5, wide() ? 4.8 : 4.2, jump); }
function play(id, i = -1, still) {
  const r = D.routes[id], t = D.tracks.find(t => t.routes.includes(id)); track = t.id; route = { id, i }; chosen = null; const ps = stops(), st = r.stops[i]; if (st) did('pins', st.place);
  const btn = (text, k, main) => h('button', { class: 'btn' + (main ? ' main' : ''), type: 'button', onclick: () => play(id, k) }, text);
  sheet(head(st ? ps[i].name : r.title, hide),
    st ? [h('p', {}, h('span', { class: 'sure' + (st.label === 'named' ? ' s2' : '') }, WHY[st.label]), ` Stop ${i + 1} of ${ps.length}`), h('p', {}, rich(st.text), ' ', bibleLink(st.ref)), st.alt && h('p', { class: 'small' }, rich(st.alt)), today(ps[i]), h('div', { class: 'row' }, i > 0 && btn('Back', i - 1), i < ps.length - 1 ? btn('Next stop', i + 1, true) : btn('See it all', -1, true), h('button', { class: 'btn', type: 'button', onclick: () => show(ps[i].id) }, 'About this place'))]
      : [t.routes.length > 1 && h('div', { class: 'chips' }, t.routes.map(x => h('button', { type: 'button', class: x === id ? 'on' : '', 'aria-pressed': String(x === id), onclick: () => play(x) }, D.routes[x].part))), h('p', {}, rich(r.intro)), h('p', { class: 'small' }, 'Dashed lines join the stops in order. The exact roads and sea lanes are unknown.'), h('div', { class: 'row' }, btn('Follow the route', 0, true))]);
  draw(); if (!still) fit(st ? [at(ps[i]), ...(i ? [at(ps[i - 1])] : [])] : ps.map(at), i === 0 ? 7 : 8);
}
function legend() {
  const t = D.tracks.find(t => t.id === track), sub = t ? D.routes[route.id].title : `Day ${day}, ${theDay().region.name}`, keep = document.activeElement?.closest('#legend [data-k]')?.dataset.k;
  const row = (id, title, color, go) => h('button', { type: 'button', class: 'track', 'data-k': id, 'aria-pressed': String(track === id), onclick: go }, h('i', { class: id === 'day' ? 'dot' : '', style: { '--c': color } }), title);
  const turn = (n, on, title, note, go) => h('button', { type: 'button', class: 'switch', role: 'switch', 'data-k': n, 'aria-checked': String(on), onclick: go }, h('span', {}, title, h('small', {}, note)), h('i', {}));
  const step = d => h('button', { type: 'button', 'data-k': 'd' + d, 'aria-label': d < 0 ? 'Day before' : 'Next day', disabled: day + d < 1 || day + d > 30, onclick: () => { const was = open; day += d; showDay(); open = was; legend(); } }, d < 0 ? '‹' : '›');
  $('#legend').replaceChildren(h('button', { type: 'button', class: 'top', 'data-k': 'top', 'aria-expanded': String(open), onclick: () => { open = !open; legend(); } }, h('i', { class: t ? '' : 'dot', style: { '--c': t?.color || '#D4AF37' } }), h('span', {}, t?.title || 'Today’s Readings', h('small', {}, sub))),
    ...(open ? [h('div', { class: 'in' }, h('div', { class: 'dayrow' }, row('day', 'Today’s Readings', '#D4AF37', () => showDay()), track === 'day' && h('div', { class: 'step' }, step(-1), h('span', {}, `Day ${day}`), step(1))), D.tracks.map(x => row(x.id, x.title, x.color, () => play(x.routes[0]))),
      h('div', { class: 'more' }, turn('modern', prefs.modern, 'Modern Borders & Context', 'Today’s countries, and a note on each place', setModern), turn('alleged', alleged, 'Other proposed sites', 'Where else these places may have been', () => { alleged = !alleged; draw(); }), turn('every', every, 'All Bible places', 'Every known place, grouped until you zoom in', () => { every = !every; draw(); })))] : []));
  if (keep) $(`#legend [data-k="${keep}"]`)?.focus({ preventScroll: true }); refreshPins();
}
async function setModern() { prefs.modern = !prefs.modern; savePrefs(); await getModern(); draw(); const was = open; if (!$('#sheet').hidden) { if (chosen) show(chosen, true); else if (route) play(route.id, route.i, true); } open = was; legend(); }
async function getModern() { if (prefs.modern && !now) try { now = await loadModern(); } catch { prefs.modern = false; toast('Today’s borders could not load. Check your connection.'); } }
function search() {
  const q = $('#q').value.trim().toLowerCase(), box = $('#hits'); if (!q || !D.places) { box.hidden = true; return; }
  const hits = D.places.map(p => [p, [p.name, ...p.names].map(n => n.toLowerCase()), p.sites.map(x => x[0].toLowerCase())]).map(([p, n, m]) => [p, n.some(x => x.startsWith(q)) ? 0 : n.some(x => x.includes(q)) ? 1 : m.some(x => x.includes(q)) ? 2 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || b[0].verses.length - a[0].verses.length).slice(0, 12);
  box.replaceChildren(...(hits.length ? hits.map(([p]) => h('li', {}, h('button', { type: 'button', onclick: () => { box.hidden = true; $('#q').value = ''; show(p.id); } }, p.name, h('small', {}, label(p.at[0]))))) : [h('li', { style: { padding: '12px 14px' } }, 'No place by that name')])); box.hidden = false;
}
export async function openAtlas(a, o = {}) {
  app = a; const fresh = !day, moved = o.day && o.day !== asked; asked = o.day || asked || app.today(); if (fresh || moved || o.place || o.route) day = asked; legend(); // a day chosen on the map stays until Today moves
  try { await atlas(); } catch { toast('Some places could not load. Check your connection.'); } await getModern();
  if (!map) { try { await (making ||= make()); } catch (e) { console.error(e); map?.remove(); map = making = null; $('#canvas').replaceChildren(h('div', { class: 'maplist' }, h('h2', {}, 'The map cannot be drawn here'), h('p', {}, 'You can still open every place and follow every route.'), h('div', { class: 'chips' }, theDay().places.map(i => h('button', { type: 'button', onclick: () => show(i) }, place(i).name))))); } }
  map?.resize(); if (o.route) play(o.route); else if (o.place) { track = 'day'; route = null; show(o.place); } else if (fresh || moved || o.reset) showDay(fresh); // otherwise it stays as you left it
}
export function initAtlas() { $('#q').oninput = search; addEventListener('keydown', e => { if (e.key === 'Escape') $('#hits').hidden = true; }); }
