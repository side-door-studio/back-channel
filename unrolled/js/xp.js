// Scholar XP. Points are always counted from what has been done, never stored, so they cannot drift or be earned twice.
import { h, $, toast } from './util.js'; import { D } from './data.js'; import { progress } from './store.js';
const POINTS = [['days', 50, 'Days finished'], ['answers', 20, 'Questions answered'], ['pins', 10, 'Places explored'], ['cards', 10, 'Cards opened']];
const RANKS = [[0, 'Reader'], [150, 'Scribe'], [500, 'Interpreter'], [1200, 'Scholar'], [2200, 'Archivist'], [3500, 'Keeper of the Codex']];
const count = k => Object.keys(progress[k]).length;
export const xp = () => POINTS.reduce((n, [k, p]) => n + count(k) * p, 0);
const rank = n => { const i = RANKS.findLastIndex(r => n >= r[0]), next = RANKS[i + 1]; return { name: RANKS[i][1], next, part: next ? (n - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 }; };
const fmt = n => n.toLocaleString('en-US');
export function shareText(day) { // the day asked for, or the last one finished, or the one under way
  const n = day || Math.max(0, ...Object.keys(progress.days).map(Number)) || (D.days.find(d => !progress.days[d.day])?.day ?? 30), d = D.days[n - 1];
  const seen = [...new Set(d.places.filter(i => progress.pins[i]).map(i => D.placeById.get(i).name))], more = seen.length - 3;
  const where = seen.length && `Explored ${seen.length === 1 ? seen[0] : more > 0 ? `${seen.slice(0, 3).join(', ')} + ${more} more` : `${seen.slice(0, -1).join(', ')} & ${seen.at(-1)}`}`;
  return ['The Red Letter Codex', [`Day ${n}/30 ${progress.days[n] ? 'Complete' : 'In Progress'}`, where, `${fmt(xp())} XP`].filter(Boolean).join(' • '), D.plan.site].filter(Boolean).join('\n');
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { }
  const a = h('textarea', { readonly: true, style: { position: 'fixed', top: '0', opacity: '0' } }); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok; // some browsers block the first way
}
export const shareButton = (day, main) => { const out = h('div', { class: 'shared', 'aria-live': 'polite' }), b = h('button', { class: 'btn' + (main ? ' main' : ''), type: 'button', onclick: async () => { const t = shareText(day); if (await copy(t)) { b.textContent = 'Copied'; toast('Copied. Paste it into your group chat.'); setTimeout(() => { b.textContent = 'Share Progress'; }, 2000); out.replaceChildren(h('pre', {}, t)); } else { out.replaceChildren(h('p', { class: 'small' }, 'Press and hold to copy:'), h('pre', { class: 'pick' }, t)); } } }, 'Share Progress'); return [b, out]; };
let last = null;
function draw() {
  const n = xp(), r = rank(n), b = $('#xp'), gain = last === null ? 0 : n - last; last = n;
  b.replaceChildren(h('b', {}, fmt(n)), h('span', {}, ' XP')); b.setAttribute('aria-label', `${fmt(n)} Scholar XP. Rank: ${r.name}. Open your progress`); $('#xpbar').style.setProperty('--n', r.part);
  if (gain > 0) { const g = h('i', { class: 'gain', 'aria-hidden': 'true' }, `+${gain}`); b.append(g); setTimeout(() => g.remove(), 1400); }
  if (!$('#xppanel').hidden) panel();
}
function panel() {
  const n = xp(), r = rank(n), days = count('days');
  $('#xppanel').replaceChildren(h('p', { class: 'kind' }, 'Scholar XP'), h('h2', {}, r.name), h('div', { class: 'meter' }, h('i', { style: { width: `${Math.round(r.part * 100)}%` } })), h('p', { class: 'small' }, r.next ? `${fmt(n)} XP. ${fmt(r.next[0] - n)} more to reach ${r.next[1]}.` : `${fmt(n)} XP. The highest rank.`),
    h('dl', {}, POINTS.map(([k, p, t]) => h('div', {}, h('dt', {}, t, h('small', {}, `${p} XP each`)), h('dd', {}, k === 'days' ? `${days}/30` : count(k))))), h('div', { class: 'row' }, shareButton(null, true)));
}
export function initXp() {
  const b = $('#xp'), p = $('#xppanel'), open = on => { p.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) panel(); };
  b.onclick = () => open(p.hidden); addEventListener('keydown', e => { if (e.key === 'Escape' && !p.hidden) { open(false); b.focus(); } }); addEventListener('pointerdown', e => { if (!p.hidden && !e.target.closest('#xppanel, #xp')) open(false); });
  addEventListener('hashchange', () => open(false)); $('#shell nav').addEventListener('click', () => open(false)); addEventListener('progress', draw); draw();
}
