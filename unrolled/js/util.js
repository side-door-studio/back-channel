// h('div', {class:'x', onclick}, 'text', node) builds DOM without innerHTML, so data can never inject markup.
const NS = 'http://www.w3.org/2000/svg';
const build = (el, props, kids) => { for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x); else el.setAttribute(k, v === true ? '' : v); } el.append(...kids.flat(9).filter(x => x != null && x !== false)); return el; };
export const h = (tag, props, ...kids) => build(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => build(document.createElementNS(NS, tag), props, kids);
export const $ = q => document.querySelector(q);
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (t, n) => { const [y, m, d] = t.split('-').map(Number); return today(new Date(y, m - 1, d + n)); };
export const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const nice = (t, o = { month: 'long', day: 'numeric' }) => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', o); };
let tt; export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); }
