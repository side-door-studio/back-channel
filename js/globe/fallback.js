// Flat Equal Earth map with the same methods as the 3D globe. Used without WebGL, or when chosen.
import { flatMap } from '../data.js';
const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
export async function createFlat(host, { data, on }) {
  const M = await flatMap(), svg = mk('svg', { viewBox: `0 0 ${M.width} ${M.height}`, role: 'img', 'aria-label': 'Flat world map. Use search or the list view to choose a country by keyboard.' }), nodes = new Map();
  const add = (id, el, name) => { el.append(Object.assign(mk('title', {}), { textContent: name })); el.addEventListener('click', () => { const c = data.byId.get(id); on.country(id, c); }); svg.append(el); if (id) nodes.set(id, [...(nodes.get(id) || []), el]); };
  M.shapes.forEach(s => add(s.id, mk('path', { d: s.d }), s.name)); M.dots.forEach(d => add(d.id, mk('circle', { cx: d.x, cy: d.y, r: 3.2 }), data.byId.get(d.id).name));
  host.replaceChildren(svg);
  let color = () => null, sel = null, wave = new Map();
  const paint = () => { svg.querySelectorAll('path').forEach(p => p.setAttribute('fill', '#26363f')); nodes.forEach((els, id) => els.forEach(e => { e.setAttribute('fill', id === sel ? '#E8EEF0' : wave.has(id) ? ['#F2B95C', '#C98A45', '#7C929B'][wave.get(id)] : wave.size ? '#18242b' : color(id) || '#2f434d'); e.classList.toggle('sel', id === sel); })); };
  const lit = ids => { sel = null; wave = new Map(ids); paint(); }, none = () => { };
  return { setPaused: none, frame: none, intro: none, setLayers: none, setLens(c) { color = c; paint(); }, home() { sel = null; wave = new Map(); paint(); }, country(c) { wave = new Map(); sel = c.id; paint(); }, event(e) { lit(e.countries.map(i => [i, 0])); }, ripple(e, b) { const m = []; b.waves.forEach((w, i) => w.forEach(id => m.some(x => x[0] === id) || m.push([id, i]))); lit(m); }, spot(x) { lit((x.countries || []).map(i => [i, 0])); }, route(a) { lit(a.countries.map(i => [i, 0])); }, mission() { sel = null; wave = new Map(); paint(); }, reveal(t) { sel = t.id; paint(); }, destroy() { host.replaceChildren(); } };
}
