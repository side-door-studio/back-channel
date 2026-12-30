// h('div', {class:'x', onclick}, 'text', node) builds DOM without innerHTML, so data can never inject markup.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false));
  return el;
}
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const phone = () => matchMedia('(max-width:759px)').matches;
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return today(new Date(y, m - 1, d + n)); };
export const daysSince = s => Math.round((Date.parse(today()) - Date.parse(s)) / 864e5);
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export function fmtDate(s, year = true) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return !m ? y : `${MON[m - 1]}${d ? ' ' + +d : ''}${year || !d ? (d ? ', ' : ' ') + y : ''}`;
}
export function ago(t) { const hrs = (Date.now() - (t.length > 10 ? Date.parse(t) : new Date(t + 'T12:00'))) / 36e5, d = Math.round(hrs / 24); return { stale: hrs > 48, text: hrs < 1 ? 'less than an hour ago' : hrs < 24 ? `${Math.floor(hrs)} ${hrs < 2 ? 'hour' : 'hours'} ago` : d < 2 ? 'yesterday' : `${d} days ago` }; }
export const fmtUSD = b => b == null ? 'No data' : b >= 1000 ? `$${(b / 1000).toFixed(2)} trillion` : `$${b >= 10 ? Math.round(b) : b} billion`;
export const fmtNum = n => n == null ? 'No data' : n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' million' : n.toLocaleString('en-US');
export const fmtPct = n => n == null ? 'No data' : n + '%';
export function km(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export function rng(seed) { // same seed, same daily challenge on every device
  let a = 2166136261; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let tt; export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); }
const P = { leadership: 'M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5', trade: 'M3 15h18l-3 5H6zM6 15V9h8v6M14 11h3l1 4', defense: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', resource: 'M12 3l7 7-7 11L5 10zM5 10h14', week: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4', explore: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', play: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z', more: 'M5 7h14M5 12h14M5 17h9' };
export function icon(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[name]); s.append(p); return s; }
export const CATS = { leadership: ['Elections and leadership', '#6CC2AC'], trade: ['Trade and chokepoints', '#5CC8D7'], defense: ['Defense and treaties', '#EE7F7F'], resource: ['Resources and tech', '#E0AE58'] };
export const glyph = cat => h('span', { class: 'glyph', style: { '--c': CATS[cat][1] } }, icon(cat));
