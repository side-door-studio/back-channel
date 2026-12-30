// Geopolitical Pulse: a five-round daily challenge, endless practice, and decision scenarios with no right answer.
import { h, $, today, km, toast, phone } from '../util.js';
import { build } from './challenges.js';
import { sound, celebrate } from './feedback.js';
import { openPanel, closePanel } from '../ui/panel.js';
import { progress, saveDay, addPractice, mark } from '../state/store.js';
import { streak } from '../state/merge.js';
let run = null;
export const missionClick = (app, id, at) => run?.pick ? (run.pick(id, at), true) : Boolean(run?.locked);
export function quit(app) { if (!run) return; run = null; $('#mission').hidden = true; app.globe.mission(false); }
export const playing = () => !!run;
export function pulsePanel(app) {
  return { key: 'pulse', title: 'Geopolitical Pulse', render() {
    const s = progress(), d = s.days[today()], n = streak(s), D = app.data.challenges.decisions, next = D.find(x => !s.decisions[x.id]) || D[Math.floor(Math.random() * D.length)];
    return [h('p', { class: 'soft' }, 'Find countries on the globe, compare powers and test yourself on this week’s news. Five rounds, about two minutes.'),
      d ? h('div', { class: 'news' }, h('b', {}, `Today: ${d.right} of ${d.total}, ${d.score} XP`), h('p', { class: 'soft' }, `Your streak is ${n} ${n === 1 ? 'day' : 'days'}. A new challenge arrives tomorrow.`)) : null,
      h('div', {}, h('button', { class: 'opt', type: 'button', onclick: () => start(app, true) }, h('b', {}, d ? 'Replay today’s challenge' : 'Play today’s challenge'), h('span', { class: 'soft' }, d ? 'Best score counts' : 'Keeps your streak')), h('button', { class: 'opt', type: 'button', onclick: () => start(app, false) }, h('b', {}, 'Practice'), h('span', { class: 'soft' }, 'New questions every time')), h('button', { class: 'opt', type: 'button', onclick: () => decision(app, next) }, h('b', {}, 'You decide'), h('span', { class: 'soft' }, 'A diplomatic dilemma')))].filter(Boolean);
  } };
}
function start(app, daily) { const plan = app.data.challenges.daily; run = { daily, i: 0, score: 0, marks: [], rounds: build(app.data, daily ? today() : String(Math.random()), plan) }; sound('tap'); round(app); }
const dots = () => h('div', { class: 'steps', 'aria-label': `Round ${Math.min(run.i + 1, run.rounds.length)} of ${run.rounds.length}` }, run.rounds.map((_, i) => h('i', { class: run.marks[i] === true ? 'ok' : run.marks[i] === false ? 'no' : i === run.i ? 'now' : '' })));
const panel = (...body) => { $('#mission').hidden = true; openPanel({ key: 'round', title: run.daily ? 'Today’s challenge' : 'Practice', render: () => [dots(), ...body] }, { root: true }); };
const settle = (app, ok, pts) => { run.marks[run.i] = ok; run.score += pts; sound(ok ? 'right' : 'wrong'); };
const nextBtn = app => h('button', { class: 'btn main', type: 'button', onclick: () => { run.i++; run.locked = false; round(app); } }, run.i + 1 < run.rounds.length ? 'Next round' : 'See results');
function round(app) {
  if (!run) return; const x = run.rounds[run.i], pts = x && app.data.challenges.xp[x.type]; if (!x) return finish(app);
  if (x.type === 'locate') return locate(app, x, pts); app.globe.mission(false);
  if (x.type === 'match') return match(app, x, pts);
  const list = h('div'), after = h('div'); x.options.forEach((o, i) => list.append(h('button', { class: 'opt', type: 'button', onclick: () => { const ok = i === x.answer; [...list.children].forEach((b, j) => { b.disabled = true; if (j === x.answer) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); if (x.options[j].detail) b.append(h('span', { class: 'soft' }, x.options[j].detail)); }); settle(app, ok, ok ? pts : 0); after.replaceChildren(h('p', {}, ok ? `Correct. +${pts} XP. ` : 'Not this time. ', x.explain || ''), h('div', { style: { height: '12px' } }), nextBtn(app)); after.lastChild.focus(); } }, h('span', {}, o.label))));
  panel(h('p', { class: 'q' }, x.q), list, after);
}
async function locate(app, x, pts) {
  closePanel(true); if (app.view === 'list') await app.setView('globe'); if (!run) return; app.globe.mission(true); const m = $('#mission'), t = x.target;
  const stop = h('button', { class: 'btn', type: 'button', onclick: () => quit(app) }, 'Stop'); m.replaceChildren(dots(), h('p', { style: { 'margin-top': '8px' } }, phone() ? 'Tap this country' : 'Click this country on the globe'), h('h3', {}, t.name), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: e => { e.target.replaceWith(h('span', { class: 'soft' }, `${t.region}. Capital: ${t.capital}`)); run.hint = true; } }, 'Hint'), stop)); m.hidden = false; run.hint = false;
  run.pick = (id, at) => { run.pick = null; run.locked = true; const ok = id === t.id, d = at ? km(at, t) : 9999, close = !ok && d < 1200, got = Math.round((ok ? pts : close ? pts / 2 : 0) * (run.hint ? .7 : 1)); settle(app, ok, got); app.globe.reveal(t, ok ? null : at);
    m.replaceChildren(dots(), h('h3', { style: { 'margin-top': '8px' } }, ok ? 'Found it' : close ? 'Close' : `That was ${app.data.byId.get(id)?.name || 'open water'}`), h('p', {}, ok ? `+${got} XP` : `${t.name} is about ${(Math.round(d / 50) * 50).toLocaleString("en-US")} km away.${got ? ` +${got} XP` : ''}`), h('div', { class: 'row' }, nextBtn(app))); m.querySelector('.btn').focus({ preventScroll: true }); };
}
function match(app, x, pts) {
  let sel = null, miss = 0, left = x.terms.length; const after = h('div'), tb = x.terms.map(t => h('button', { class: 'opt', type: 'button', onclick: () => { sel = t; tb.forEach((b, i) => b.classList.toggle('sel', x.terms[i] === t && !b.disabled)); sound('tap'); } }, h('b', {}, t)));
  const db = x.defs.map(d => h('button', { class: 'opt', type: 'button', onclick: e => { if (!sel) return toast('Choose a term first'); const b = e.currentTarget; if (d.t === sel) { const a = tb[x.terms.indexOf(sel)]; [a, b].forEach(z => { z.disabled = true; z.classList.remove('sel', 'wrong'); z.classList.add('right'); }); b.prepend(h('b', {}, sel)); sel = null; left--; if (!left) { const got = Math.max(0, pts - miss * 10); settle(app, miss === 0, got); after.replaceChildren(h('p', {}, miss ? `Matched with ${miss} ${miss === 1 ? 'miss' : 'misses'}. +${got} XP.` : `Perfect match. +${got} XP.`), h('div', { style: { height: '12px' } }), nextBtn(app)); after.lastChild.focus(); } else sound('tap'); } else { miss++; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600); sound('wrong'); } } }, h('span', {}, d.d)));
  panel(h('p', { class: 'q' }, 'Match each term to its meaning'), h('div', { class: 'match' }, tb), h('div', { class: 'match' }, db), after);
}
function finish(app) {
  const { score, marks, daily } = run, right = marks.filter(Boolean).length; app.globe.mission(false); app.globe.home(); let first = false;
  if (daily) first = saveDay(today(), { score, right, total: marks.length }); else if (score) addPractice(Math.round(score / 2));
  const n = streak(progress()), view = [h('div', { class: 'score' }, `+${daily ? score : Math.round(score / 2)}`), h('p', { class: 'q' }, `${right} of ${marks.length} correct`), daily && h('p', {}, first && n > 1 ? `${n} days in a row.` : first ? 'Your streak starts today. Come back tomorrow to build it.' : 'Your best score for today is kept.'), h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => start(app, false) }, 'Practice more'), h('button', { class: 'btn', type: 'button', onclick: () => app.play() }, 'Done'))].filter(Boolean);
  panel(...view); run = null; sound('done'); if (first || right === marks.length) celebrate();
}
function decision(app, d) {
  const box = h('div'), draw = o => box.replaceChildren(...d.options.map(x => h('button', { class: 'opt' + (x === o ? ' sel' : ''), type: 'button', onclick: () => { draw(x); sound('tap'); if (mark('decisions', d.id)) app.xp(25); } }, x.label)), ...(o ? [h('div', { class: 'views' }, [['Domestic economic', o.domestic], ['Regional neighbors', o.regional], ['Global strategic', o.global]].map(([t, v]) => h('div', {}, h('h4', {}, t), h('p', {}, v)))), h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'There is no right answer. Try the other choices to compare the trade-offs.')] : []));
  draw(); openPanel({ key: 'decision', title: d.title, render: () => [h('p', {}, d.setup), box] });
}
