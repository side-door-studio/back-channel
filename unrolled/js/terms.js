// Words with a definition. rich(text) underlines them, and one floating card explains whichever word is hovered, focused or tapped.
import { h, $ } from './util.js'; import { D } from './data.js';
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), either = t => /^[a-z]/.test(t) ? `[${t[0].toUpperCase()}${t[0]}]${esc(t.slice(1))}` : esc(t);
let find, by; const KIND = { Place: 'Place', Person: 'Person', People: 'People', Idea: 'Word to know' };
const setup = () => { by = new Map(D.terms.flatMap(t => t.match.map(m => [m.toLowerCase(), t]))); find = new RegExp(`(?<![\\p{L}\\d]|[12] )(${[...by.keys()].map(k => D.terms.flatMap(t => t.match).find(m => m.toLowerCase() === k)).sort((a, b) => b.length - a.length).map(either).join('|')})(?!\\p{L})`, 'gu'); };
export function rich(text, seen = new Set()) { // only the first use in each card is marked, so the page stays calm
  if (!text) return ''; if (!find) setup(); const out = []; let at = 0;
  for (const m of text.matchAll(find)) { const t = by.get(m[0].toLowerCase()); if (seen.has(t)) continue; seen.add(t); out.push(text.slice(at, m.index), word(t, m[0])); at = m.index + m[0].length; if (/[.,:;?!’”)]/.test(text[at])) out.push('\u2060'); } // keeps a full stop on the same line as its word
  out.push(text.slice(at)); return out;
}
let open = null, timer;
const word = (t, shown) => { const b = h('button', { class: 'term', type: 'button', 'aria-expanded': 'false', onclick: () => open === b && b.dataset.pinned ? hide() : show(b, t, true), onpointerenter: e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(() => show(b, t), 80); } }, onpointerleave: e => { if (e.pointerType === 'mouse' && !b.dataset.pinned) { clearTimeout(timer); timer = setTimeout(hide, 120); } }, onfocus: () => { if (b.matches(':focus-visible')) show(b, t); }, onblur: hide }, shown); return b; };
function show(b, t, pin) {
  clearTimeout(timer); if (open !== b) hide(); open = b; if (pin) b.dataset.pinned = 1; b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-describedby', 'tip');
  const tip = $('#tip'); tip.replaceChildren(h('span', { class: 'kind' }, KIND[t.kind]), h('b', {}, t.term), h('p', {}, t.text)); tip.hidden = false;
  place(); requestAnimationFrame(() => tip.classList.add('on'));
}
function place() {
  const b = open, tip = $('#tip');
  const r = b.getClientRects()[0], w = tip.offsetWidth, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), above = r.bottom + tip.offsetHeight + 24 > innerHeight && r.top - tip.offsetHeight > 70;
  tip.classList.toggle('above', above); tip.style.left = x + 'px'; tip.style.top = (above ? r.top - tip.offsetHeight - 10 : r.bottom + 10) + 'px'; tip.style.setProperty('--x', Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + 'px');
}
export function hide() { clearTimeout(timer); if (!open) return; open.setAttribute('aria-expanded', 'false'); open.removeAttribute('aria-describedby'); delete open.dataset.pinned; open = null; const tip = $('#tip'); tip.classList.remove('on'); tip.hidden = true; }
export function initTerms() { addEventListener('keydown', e => { if (e.key === 'Escape') hide(); }); addEventListener('scroll', () => { if (!open) return; const r = open.getBoundingClientRect(); if (r.top < 50 || r.bottom > innerHeight) hide(); else place(); }, { passive: true, capture: true }); addEventListener('pointerdown', e => { if (open && !e.target.closest('.term')) hide(); }); }
