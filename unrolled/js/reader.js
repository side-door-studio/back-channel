// Continuous reading. The next chapter loads as you near the end, and a chapter counts as read once its end has been on screen.
import { h, $, toast } from './util.js';
import { D, book, places, label, segmentOf, dayOf } from './data.js';
import { prefs, savePrefs, readChapter, progress } from './store.js';
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function mark(text, ref, app) { // underline the place names this verse is known to mention
  const found = []; for (const p of D.byVerse?.get(ref) || []) for (const n of [p.name, ...p.names]) { const m = new RegExp(`(^|[^\\p{L}])(${esc(n)})(?![\\p{L}])`, 'u').exec(text); if (m) { const a = m.index + m[1].length; if (!found.some(f => a < f.b && a + n.length > f.a)) found.push({ a, b: a + n.length, p }); break; } }
  let at = 0; const out = []; for (const f of found.sort((x, y) => x.a - y.a)) { out.push(text.slice(at, f.a), h('button', { class: 'pl', type: 'button', onclick: () => app.map({ place: f.p.id, verse: ref }) }, text.slice(f.a, f.b))); at = f.b; } out.push(text.slice(at)); return out;
}
async function chapter(id, app) {
  const [b, c] = id.split('.'), rows = (await book(b)).chapters[c - 1], el = h('article', { class: 'ch', 'data-c': id }, h('h2', {}, label(id))); let p = null;
  for (const r of rows) {
    if (r === '¶') { p = null; continue; } if (r[0] === 'h') { el.append(h('h3', {}, r[1])); p = null; continue; } if (r[0] === 's') { el.append(h('p', { class: 'small' }, r[1])); continue; }
    if (!p) el.append(p = h('p')); const ref = `${id}.${r[0]}`; p.append(h('span', { id: 'v-' + ref.replaceAll('.', '-'), class: r[2] ? 'po' : '' }, h('sup', { class: 'v' }, r[0]), mark(r[1], ref, app), r[2] ? '' : ' '));
  }
  el.append(h('i', { class: 'end' })); return el;
}
let ends, live = 0;
export function stopReading() { ends?.disconnect(); live++; removeEventListener('scroll', onScroll); }
let onScroll = () => { };
export async function readView(ref, app, main) {
  stopReading(); const me = live, parts = ref.split('.'), first = parts.slice(0, 2).join('.'), title = h('b'), sub = h('span'), bar = h('i'), body = h('div', { class: 'wrap' }), i0 = D.at.get(first);
  const dayBtn = h('button', { type: 'button' }), prev = i0 > 0 && h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => app.read(D.order[i0 - 1]) }, `Back to ${label(D.order[i0 - 1])}`));
  main.replaceChildren(h('div', { id: 'strip' }, h('div', { class: 'wrap' }, h('div', { class: 't' }, title, sub), h('button', { type: 'button', onclick: () => app.map({ chapter: now }) }, 'Map'), dayBtn), h('div', { class: 'bar' }, bar)), body);
  let now = first, last = i0 - 1, busy = false;
  const strip = c => { now = c; const g = segmentOf(c), d = dayOf(c); title.textContent = label(c); sub.textContent = g ? `${g.place}. ${g.when}` : ''; dayBtn.textContent = `Day ${d.day}`; dayBtn.onclick = () => app.day(d.day); bar.style.width = `${100 * (d.chapters.indexOf(c) + 1) / d.chapters.length}%`; prefs.at = c; savePrefs(); app.hash('read-' + c.replace('.', '-')); };
  ends = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const c = e.target.parentNode.dataset.c, d = dayOf(c); if (readChapter(c) && d.chapters.every(x => progress.chapters[x])) toast(`That is all of day ${d.day}`); ends.unobserve(e.target); }));
  const more = async () => {
    if (busy || last + 1 >= D.order.length || me !== live) return; busy = true;
    try { const c = D.order[last + 1], d = dayOf(c), el = await chapter(c, app); if (me !== live) return; last++; body.append(el); ends.observe(el.querySelector('.end')); if (c === d.to) body.append(h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => app.day(d.day, 'after') }, `End of day ${d.day}: three quick questions`))); }
    catch { body.append(h('p', { class: 'hard' }, 'This chapter could not load. Check your connection. ', h('button', { class: 'ref', type: 'button', onclick: () => app.read(D.order[last + 1]) }, 'Try again'))); me === live && ends.disconnect(); busy = true; return; }
    busy = false; if (document.documentElement.scrollHeight - scrollY < innerHeight * 3) more();
  };
  onScroll = () => { if (me !== live || document.body.classList.contains('locked')) return; const top = [...body.querySelectorAll('.ch')].findLast(x => x.getBoundingClientRect().top < 160); if (top && top.dataset.c !== now) strip(top.dataset.c); if (document.documentElement.scrollHeight - scrollY < innerHeight * 3) more(); };
  strip(first); await places().catch(() => { }); if (me !== live) return; if (prev) body.append(prev); await more(); if (me !== live) return; addEventListener('scroll', onScroll, { passive: true });
  if (parts[2]) { const v = document.getElementById(`v-${parts[0]}-${parts[1]}-${parseInt(parts[2])}`); if (v) { v.classList.add('hit'); v.scrollIntoView({ block: 'center' }); } }
}
