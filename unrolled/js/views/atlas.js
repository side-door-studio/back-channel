// The Atlas: bundled terrain, Bible places, how sure we are, and routes. The map is drawn once and then kept.
import { h, $, calm, toast } from '../util.js';
import { D, atlas, label } from '../data.js';
import { bibleLink } from '../bible.js';
import { rich } from '../terms.js';
const SURE = ['Disputed', 'Probable', 'Widely agreed'], sure = p => p.sites[0][3] >= 80 ? 2 : p.sites[0][3] >= 50 ? 1 : 0;
const WHY = { named: 'Named in the text', proposed: 'Proposed location', tradition: 'Tradition' };
const BUSY = ['>=', ['get', 'n'], ['step', ['zoom'], 25, 5.5, 10, 7, 4, 8, 2, 9, 0]]; // zoomed out, only places named often enough
const base = new URL('.', document.baseURI).href, fc = f => ({ type: 'FeatureCollection', features: f }), pt = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: c } }), line = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'LineString', coordinates: c } });
let map, making, L, app, day, chosen, alleged = false, route = null;
const at = p => p.sites[0].slice(1, 3);
const dem = (name, minzoom, maxzoom, bounds) => ({ type: 'raster-dem', encoding: 'terrarium', tileSize: 512, minzoom, maxzoom, bounds, tiles: [`${base}data/terrain/${name}/{z}-{x}-{y}.png`] });
const shade = (id, source, o) => ({ id, type: 'hillshade', source, ...o, paint: { 'hillshade-exaggeration': .55, 'hillshade-shadow-color': '#07080A', 'hillshade-highlight-color': '#C9A75A', 'hillshade-accent-color': '#0F1115' } });
const style = () => ({
  version: 8, sources: { wide: dem('wide', 3, 6, [9, 21, 54, 44]), wide2: dem('wide', 3, 6, [9, 21, 54, 44]), near: dem('near', 7, 8, [32, 27.7, 36.9, 33.9]), ...Object.fromEntries(['land', 'lakes', 'rivers'].map(n => [n, { type: 'geojson', data: `${base}data/${n}.json`, ...(n === 'land' ? { attribution: 'Terrain Tiles, Natural Earth, OpenBible.info' } : {}) }])), places: { type: 'geojson', data: fc([]) }, focus: { type: 'geojson', data: fc([]) }, alt: { type: 'geojson', data: fc([]) }, path: { type: 'geojson', data: fc([]) } },
  terrain: { source: 'wide', exaggeration: 1.4 },
  layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#0B141C' } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#2E2B24' } },
  { id: 'tint', type: 'color-relief', source: 'wide2', paint: { 'color-relief-opacity': .75, 'color-relief-color': ['interpolate', ['linear'], ['elevation'], -430, '#1D1A16', -60, '#2A2620', 0, 'rgba(45,42,34,0)', 60, '#2F2D26', 500, '#3D382C', 1200, '#544A35', 2200, '#6E5E3F', 3500, '#A8966C'] } },
  shade('hill', 'wide2', { maxzoom: 7 }), shade('hillnear', 'near', { minzoom: 7 }),
  { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': '#0F1D28' } }, { id: 'rivers', type: 'line', source: 'rivers', paint: { 'line-color': '#3E6076', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, .8, 9, 3] } },
  { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#D4AF37', 'line-opacity': .45, 'line-width': 1 } },
  { id: 'path', type: 'line', source: 'path', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#F0D98C', 'line-width': 3, 'line-dasharray': [1.2, 1.8] } },
  { id: 'altline', type: 'line', source: 'alt', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#C98B5B', 'line-width': 1.5, 'line-dasharray': [2, 2] } },
  { id: 'places', type: 'circle', source: 'places', filter: BUSY, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2, 8, 5, 11, 8], 'circle-color': ['case', ['==', ['get', 's'], 2], '#CFC7B4', 'rgba(15,17,21,.6)'], 'circle-stroke-color': ['case', ['==', ['get', 's'], 2], '#0F1115', '#CFC7B4'], 'circle-stroke-width': 1.4, 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 4.5, .35, 7.5, 1], 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 4.5, .35, 7.5, 1] } },
  { id: 'alt', type: 'circle', source: 'alt', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': 'rgba(201,139,91,.2)', 'circle-stroke-color': '#C98B5B', 'circle-stroke-width': 2.5 } },
  { id: 'names', type: 'symbol', source: 'places', filter: ['all', BUSY, ['any', ['>', ['get', 's'], 0], ['>=', ['zoom'], 8]]], layout: { 'text-field': ['get', 'name'], 'text-size': 13, 'text-offset': [0, 1], 'text-anchor': 'top', 'symbol-sort-key': ['-', 0, ['get', 'n']], 'text-font': ['sans-serif'] }, paint: { 'text-color': '#D8D2C2', 'text-halo-color': 'rgba(12,13,16,.9)', 'text-halo-width': 1.4 } },
  { id: 'altnames', type: 'symbol', source: 'alt', filter: ['has', 'name'], layout: { 'text-field': ['get', 'name'], 'text-size': 13, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-font': ['sans-serif'] }, paint: { 'text-color': '#E7B58D', 'text-halo-color': '#0F1115', 'text-halo-width': 1.6 } },
  { id: 'focus', type: 'circle', source: 'focus', paint: { 'circle-radius': 8, 'circle-color': ['case', ['==', ['get', 's'], 2], '#D4AF37', '#0F1115'], 'circle-stroke-color': ['case', ['==', ['get', 's'], 2], '#0F1115', '#D4AF37'], 'circle-stroke-width': 3 } },
  { id: 'focusnames', type: 'symbol', source: 'focus', layout: { 'text-field': ['get', 'name'], 'text-size': 16, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': .9, 'text-font': ['sans-serif'] }, paint: { 'text-color': '#F3EFE6', 'text-halo-color': '#0F1115', 'text-halo-width': 2 } }]
});
const ftr = p => pt(at(p), { id: p.id, name: p.name, s: sure(p), n: p.verses.length });
async function make() {
  L = await import('../vendor/maplibre-gl.mjs');
  map = new L.Map({ container: 'canvas', style: style(), center: [35.3, 31.8], zoom: 5, pitch: 35, minZoom: 3.4, maxZoom: 11, maxPitch: 65, maxBounds: [[2, 15], [62, 49]], attributionControl: false, pixelRatio: Math.min(devicePixelRatio, 2), locale: { 'Map.Title': 'Map of Bible places. Use the search box to find places by keyboard.' } });
  map.addControl(new L.AttributionControl({ compact: true }), 'bottom-right'); map.addControl(new L.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.on('error', e => console.warn(e.error?.message));
  await new Promise((ok, no) => { map.once('style.load', ok); setTimeout(() => no(Error('The map took too long')), 20000); });
  const ls = ['focus', 'focusnames', 'places', 'names', 'alt'];
  map.on('click', e => { const f = map.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers: ls }).find(x => x.properties.id); if (f) show(f.properties.id); });
  map.on('mousemove', e => { map.getCanvas().style.cursor = map.queryRenderedFeatures(e.point, { layers: ls }).length ? 'pointer' : ''; });
}
const pad = () => { const wide = innerWidth >= 900, s = $('#sheet').hidden ? 0 : $('#sheet').offsetHeight; return { top: 120, right: 50, bottom: wide ? 40 : s + 30, left: wide && s ? 440 : 40 }; };
function fit(cs, max = 8.5) { if (!map || !cs.length) return; const b = cs.reduce((b, c) => b.extend(c), new L.LngLatBounds(cs[0], cs[0])); map.fitBounds(b, { padding: pad(), maxZoom: max, pitch: map.getPitch(), duration: calm() ? 0 : 1100 }); }
function alternatives(p) { const f = []; if (p) p.sites.slice(1).forEach(x => f.push(pt(x.slice(1, 3), { id: p.id, name: x[0] }), line([at(p), x.slice(1, 3)]))); else if (alleged) D.places.filter(q => q.sites.length > 1).forEach(q => q.sites.slice(1).forEach(x => f.push(pt(x.slice(1, 3), { id: q.id })))); map?.getSource('alt').setData(fc(f)); }
function sheet(...kids) { const el = $('#sheet'); el.hidden = false; el.scrollTop = 0; el.replaceChildren(...kids.flat(5).filter(Boolean)); }
const closeSheet = () => { $('#sheet').hidden = true; chosen = null; route = null; map?.getSource('path').setData(fc([])); alternatives(); tools(); };
function show(id) {
  const p = D.placeById.get(id); if (!p) return; chosen = p; route = null; map?.getSource('path').setData(fc([]));
  const inDay = p.at.filter(v => D.days[day - 1].chapters.includes(v.split('.', 2).join('.'))), list = inDay.length ? inDay : p.at, k = sure(p);
  const verse = v => bibleLink(v, null, '');
  const more = h('div', { class: 'chips' }, list.slice(0, 6).map(verse), list.length > 6 && h('button', { type: 'button', onclick: e => { e.target.remove(); more.append(...list.slice(6, 60).map(verse)); } }, `${Math.min(list.length, 60) - 6} more`));
  sheet(h('div', { class: 'head' }, h('h2', {}, p.name), h('button', { class: 'x', type: 'button', 'aria-label': 'Close place', onclick: closeSheet }, '×')), h('p', {}, h('span', { class: 'sure s' + k }, SURE[k]), ` ${p.type}, ${p.verses.length} ${p.verses.length === 1 ? 'verse' : 'verses'}`),
    p.sites.length > 1 && h('p', {}, k === 2 ? 'Other sites have been suggested.' : 'No one is certain where this was. These are the leading ideas.'), h('ol', { class: 'sites' }, p.sites.map(x => h('li', {}, h('span', {}, x[0]), h('i', { style: { '--n': x[3] } }), h('span', { title: 'Scholarly agreement out of 100' }, x[3])))),
    h('p', {}, h('b', {}, inDay.length ? `In day ${day}` : 'Mentioned in')), more);
  alternatives(p); if (!map) return; map.getSource('focus').setData(fc([ftr(p)])); fit(p.sites.map(x => x.slice(1, 3)), 8.5); tools();
}
function showDay() { const ps = D.days[day - 1].places.map(i => D.placeById.get(i)); if (!map) return; closeSheet(); map.getSource('focus').setData(fc(ps.map(ftr))); fit(ps.map(at)); }
function play(id, i = -1) {
  const r = D.routes[id]; route = { id, i }; const ps = r.stops.map(x => D.placeById.get(x.place)), n = i < 0 ? ps.length : i + 1, st = r.stops[i];
  const btn = (t, k, main) => h('button', { class: 'btn' + (main ? ' main' : ''), type: 'button', onclick: () => play(id, k) }, t);
  sheet(h('div', { class: 'head' }, h('h2', {}, st ? ps[i].name : r.title), h('button', { class: 'x', type: 'button', 'aria-label': 'Close route', onclick: showDay }, '×')),
    st ? [h('p', {}, h('span', { class: 'sure' + (st.label === 'named' ? ' s2' : '') }, WHY[st.label]), ` Stop ${i + 1} of ${ps.length}`), h('p', {}, rich(st.text)), st.alt && h('p', { class: 'small' }, rich(st.alt)), h('p', {}, bibleLink(st.ref)), h('div', { class: 'row' }, i > 0 && btn('Back', i - 1), i < ps.length - 1 ? btn('Next stop', i + 1, true) : btn('See it all', -1, true))]
      : [h('p', {}, rich(r.intro)), h('p', { class: 'small' }, 'Dashed lines join the stops. They are not the exact roads.'), h('div', { class: 'row' }, btn('Follow the route', 0, true))]);
  tools(); if (!map) return; alternatives(st && ps[i].sites.length > 1 && st.label !== 'named' ? ps[i] : null);
  map.getSource('path').setData(fc(n > 1 ? [line(ps.slice(0, n).map(at))] : [])); map.getSource('focus').setData(fc([...new Set(ps.slice(0, n))].map(ftr))); fit(st ? [at(ps[i]), ...(i ? [at(ps[i - 1])] : [])] : ps.map(at), 8);
}
function tools() { $('#maptools').replaceChildren(h('button', { type: 'button', class: !route && !chosen ? 'on' : '', onclick: showDay }, `Day ${day}`), h('button', { type: 'button', class: alleged ? 'on' : '', 'aria-pressed': String(alleged), onclick: () => { alleged = !alleged; alternatives(chosen); tools(); toast(alleged ? 'Showing every proposed site' : 'Showing the leading site only'); } }, 'Alleged locations'), ...Object.values(D.routes).map(r => h('button', { type: 'button', class: route?.id === r.id ? 'on' : '', onclick: () => play(r.id) }, r.title))); }
function search() {
  const q = $('#q').value.trim().toLowerCase(), box = $('#hits'); if (!q || !D.places) { box.hidden = true; return; }
  const hits = D.places.map(p => [p, [p.name, ...p.names].map(n => n.toLowerCase()), p.sites.map(x => x[0].toLowerCase())]).map(([p, n, m]) => [p, n.some(x => x.startsWith(q)) ? 0 : n.some(x => x.includes(q)) ? 1 : m.some(x => x.includes(q)) ? 2 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || b[0].verses.length - a[0].verses.length).slice(0, 12);
  box.replaceChildren(...(hits.length ? hits.map(([p]) => h('li', {}, h('button', { type: 'button', onclick: () => { box.hidden = true; $('#q').value = ''; show(p.id); } }, p.name, h('small', {}, label(p.at[0]))))) : [h('li', { style: { padding: '12px 14px' } }, 'No place by that name')])); box.hidden = false;
}
export async function openAtlas(a, o = {}) {
  app = a; const fresh = !day, moved = o.day && o.day !== day; day = o.day || day || app.today(); tools();
  try { await atlas(); } catch { toast('Some places could not load. Check your connection.'); }
  if (!map) { try { await (making ||= make()); map.getSource('places').setData(fc(D.places.filter(p => p.type !== 'region' || p.sites[0][3] > 60).map(ftr))); } catch (e) { console.error(e); map?.remove(); map = making = null; $('#canvas').replaceChildren(h('div', { class: 'maplist' }, h('h2', {}, 'The map cannot be drawn here'), h('p', {}, 'Search still works, and every place shows its details.'))); } }
  map?.resize(); if (o.route) play(o.route); else if (o.place) show(o.place); else if (fresh || moved || o.reset) showDay(); // otherwise it stays as you left it
}
export function initAtlas() { $('#q').oninput = search; addEventListener('keydown', e => { if (e.key === 'Escape') $('#hits').hidden = true; }); }
