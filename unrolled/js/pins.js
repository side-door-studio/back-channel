// Pins and their names, laid out on the screen so that none overlap. Pins that nearly touch become one, with their names stacked beside it.
// They are real buttons, so they also work by keyboard.
import { h, $ } from './util.js';
const TOUCH = 24, ROW = 30, GAP = 15, STACK = 4, SIDES = ['right', 'left', 'below', 'above', 'rightdown', 'rightup', 'leftdown', 'leftup'];
let map, pick, items = [], els = new Map(), chosen = null, note;
export function startPins(m, onPick, onCount) { map = m; pick = onPick; note = onCount; map.on('move', layout); map.on('idle', layout); map.on('resize', layout); map.on('moveend', count); }
export function setPins(list, on = null) {
  chosen = on; items = [...new Map(list.map(p => [p.id, p])).values()];
  for (const [id, e] of els) if (!items.some(i => i.id === id)) { e.dot.remove(); e.name.remove(); els.delete(id); }
  for (const p of items) if (!els.has(p.id)) { const e = { dot: h('button', { class: 'pin', type: 'button', tabindex: '-1', 'aria-hidden': 'true', onclick: () => e.tap() }), name: h('button', { class: 'pinname', type: 'button', onclick: () => e.many ? e.tap() : pick(p.id) }), side: null }; els.set(p.id, e); $('#pins').append(e.dot, e.name); }
  if (map) { layout(); count(); }
}
const at = p => p.sites[0].slice(1, 3), hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const panels = () => { const o = map.getContainer().getBoundingClientRect(); return ['#mapsearch', '#legend', '#sheet'].map($).filter(e => !e.hidden).map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left - 6, r.top - o.top - 6, r.right - o.left + 6, r.bottom - o.top + 6]; }); }; // what covers the map right now
const out = (q, cover) => { const b = map.getContainer(); return q.x < 4 || q.y < 4 || q.x > b.clientWidth - 4 || q.y > b.clientHeight - 4 || cover.some(c => hit(c, [q.x - 8, q.y - 8, q.x + 8, q.y + 8])); };
const text = (e, t) => { if (e.text !== t) { e.text = t; e.name.textContent = t; e.w = 0; } return e.w ||= e.name.offsetWidth; };
function layout() {
  const W = map.getContainer().clientWidth, H = map.getContainer().clientHeight, groups = [], cover = panels();
  const seen = items.map(p => ({ p, e: els.get(p.id), ...(({ x, y }) => ({ x, y }))(map.project(at(p))) })).sort((a, b) => (b.p.id === chosen) - (a.p.id === chosen));
  for (const i of seen) {
    i.e.dot.hidden = i.e.name.hidden = true; if (out(i, cover)) continue;
    const g = groups.find(g => Math.hypot(g.x - i.x, g.y - i.y) < TOUCH); if (g) g.in.push(i); else groups.push({ x: i.x, y: i.y, in: [i] });
  }
  const dots = groups.map(g => [g.x - 11, g.y - 11, g.x + 11, g.y + 11]), used = [...cover];
  groups.forEach((g, k) => {
    const lead = g.in[0].e, n = g.in.length, on = g.in[0].p.id === chosen, many = n > STACK; g.in.sort((a, b) => a.y - b.y);
    lead.dot.hidden = false; lead.dot.className = `pin${g.in.every(i => i.p.sites[0][3] < 80) ? ' unsure' : ''}${on ? ' on' : ''}${n > 1 ? ' many' : ''}`; lead.dot.textContent = n > 1 ? n : ''; lead.dot.style.translate = `${g.x}px ${g.y}px`;
    lead.tap = () => n > 1 && spread(g.in) ? 0 : pick(g.in[0].p.id);
    const rows = many ? [{ e: lead, t: `${n} places` }] : g.in.map(i => ({ e: i.e, t: i.p.name, id: i.p.id })); rows.forEach(r => { r.e.name.hidden = false; r.w = text(r.e, r.t); r.e.many = many; });
    const w = Math.max(...rows.map(r => r.w)), tall = rows.length * ROW, box = { right: [g.x + GAP, g.y - tall / 2], left: [g.x - GAP - w, g.y - tall / 2], below: [g.x - w / 2, g.y + GAP - 2], above: [g.x - w / 2, g.y - GAP + 2 - tall], rightdown: [g.x + 6, g.y + 17], rightup: [g.x + 6, g.y - 17 - tall], leftdown: [g.x - 6 - w, g.y + 17], leftup: [g.x - 6 - w, g.y - 17 - tall] };
    const side = [lead.side, ...SIDES].find(s => { if (!s) return false; const [x, y] = box[s], b = [x, y, x + w, y + tall]; return x > 4 && b[2] < W - 4 && y > 4 && b[3] < H - 4 && !used.some(u => hit(u, b)) && !dots.some((d, j) => j !== k && hit(d, b)); });
    if (!side) { rows.forEach(r => { r.e.name.hidden = true; }); return; } // no room: the pin stays, and its name appears after zooming in
    lead.side = side; const [x, y] = box[side]; used.push([x, y, x + w, y + tall]);
    rows.forEach((r, i) => { r.e.name.className = `pinname${r.id && r.id === chosen ? ' on' : ''}`; r.e.name.style.translate = `${Math.round(side.startsWith('left') ? x + w - r.w : side.startsWith('right') ? x : g.x - r.w / 2)}px ${Math.round(y + i * ROW)}px`; });
  });
}
export const refreshPins = () => { if (map) { layout(); count(); } }; // after the drawer or card changes size
function spread(list) { // zooms in until the pins come apart; false when they share one spot
  const xs = list.map(i => at(i.p)), b = [Math.min(...xs.map(c => c[0])), Math.min(...xs.map(c => c[1])), Math.max(...xs.map(c => c[0])), Math.max(...xs.map(c => c[1]))];
  if (Math.max(b[2] - b[0], b[3] - b[1]) < .02 || map.getZoom() > 10.5) return false; const c = map.cameraForBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 110, maxZoom: 11 });
  map.easeTo({ center: c.center, zoom: Math.max(c.zoom, map.getZoom() + 1), duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700 }); return true;
}
function count() { const cover = panels(); note(items.filter(p => out(map.project(at(p)), cover)).length, items.length); }
