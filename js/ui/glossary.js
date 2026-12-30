import { h, $ } from '../util.js';
let terms = new Map(), re, timer;
const SKIP = new Set(['Arctic', 'Mediation', 'Occupation', 'Recognition', 'Sovereignty', 'Proxy', 'Kashmir']); // ordinary words: linked only when an event lists them
export function glossaryInit(data) {
  terms = data.terms; const list = data.glossary.filter(g => !/^Alignment/.test(g.group)).flatMap(g => g.items.map(i => i.term)).filter(t => !SKIP.has(t)).sort((a, b) => b.length - a.length);
  re = new RegExp(`(?<![\\w-])(${list.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w-])`, 'g');
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#pop,.term')) hidePop(); }); $('#panel-body').addEventListener('scroll', hidePop, { passive: true });
}
export const hidePop = () => { $('#pop').hidden = true; };
function pop(el, t) {
  const p = $('#pop'); p.replaceChildren(h('b', {}, t), terms.get(t)); p.hidden = false; const r = el.getBoundingClientRect(), w = p.offsetWidth, hh = p.offsetHeight;
  p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px'; p.style.top = (r.top > hh + 16 ? r.top - hh - 8 : r.bottom + 8) + 'px';
}
export const termButton = (t, label = t) => h('button', { class: 'term', type: 'button', 'aria-describedby': 'pop', onclick: e => pop(e.currentTarget, t), onpointerenter: e => { if (e.pointerType === 'mouse') { clearTimeout(timer); const el = e.currentTarget; timer = setTimeout(() => el.isConnected && pop(el, t), 180); } }, onpointerleave: e => { if (e.pointerType === 'mouse') { clearTimeout(timer); hidePop(); } } }, label);
// Turns plain text into text plus glossary buttons; each term is linked once per passage.
export function rich(text) { if (!text) return []; const out = [], seen = new Set(); let i = 0; for (const m of text.matchAll(re)) { if (seen.has(m[1])) continue; seen.add(m[1]); out.push(text.slice(i, m.index), termButton(m[1])); i = m.index + m[1].length; } out.push(text.slice(i)); return out; }
