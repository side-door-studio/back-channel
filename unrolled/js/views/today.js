// The day: before, during and after the reading. The reading itself opens on Bible.com.
import { h, toast, today, addDays, between, nice } from '../util.js';
import { D, label, span, short, minutes, range } from '../data.js';
import { progress, prefs, savePrefs, finishDay, reopenDay, markChapters, did } from '../store.js';
import { card } from '../visuals.js';
import { shareButton } from '../xp.js';
import { bibleLink, versionName } from '../bible.js';
import { rich } from '../terms.js';
export const current = () => D.days.find(d => !progress.days[d.day])?.day || 30;
const calendarDay = () => between(prefs.start, today()) + 1;
export const time = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`;
export const scroll = (n, app) => h('div', {}, h('div', { class: 'scroll', role: 'group', 'aria-label': 'All thirty days' }, D.days.map(d => h('button', { type: 'button', style: { flex: String(d.minutes) }, class: d.day === n ? 'now' : progress.days[d.day] ? 'done' : '', 'aria-label': `Day ${d.day}, ${span(d.frm, d.to)}${progress.days[d.day] ? ', done' : ''}`, onclick: () => app.day(d.day) }))), h('div', { class: 'ends' }, h('span', {}, 'Genesis'), h('span', {}, 'Revelation')));
function pace(n, app) {
  const c = calendarDay(), cur = current(); if (n !== cur || Object.keys(progress.days).length === 30) return null;
  if (c < 1) return h('p', { class: 'meta' }, `Starts ${nice(prefs.start, { weekday: 'long', month: 'long', day: 'numeric' })}`);
  if (c <= cur) return null;
  return h('div', {}, h('p', { class: 'meta' }, `Day ${Math.min(c, 30)} on the calendar. Pick up where you stopped, or move the finish line.`), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => { prefs.start = addDays(today(), 1 - cur); savePrefs(); toast(`You will finish on ${nice(addDays(prefs.start, 29))}`); app.day(cur); } }, 'Move my finish date')));
}
function questions(d, app) {
  const got = new Map(), box = h('div', {}), done = h('div', {});
  const end = () => { const right = [...got.values()].filter(Boolean).length, isDone = progress.days[d.day]; done.replaceChildren(...[d.carry && (got.size === (d.quiz?.length || 0) || isDone) && h('p', { class: 'carry' }, rich(d.carry)), h('div', { class: 'row' }, isDone ? h('button', { class: 'btn', type: 'button', onclick: () => { reopenDay(d.day); app.day(d.day); } }, 'Mark day as not done') : h('button', { class: 'btn main', type: 'button', onclick: () => { finishDay(d.day, right, d.quiz?.length || 0); toast(`Day ${d.day} done`); app.day(d.day, true); } }, `Finish day ${d.day}`), isDone && d.day < 30 && h('button', { class: 'btn main', type: 'button', onclick: () => app.day(d.day + 1) }, `Go to day ${d.day + 1}`), isDone && shareButton(d.day))].filter(Boolean)); };
  box.append(...(d.quiz || []).map((q, i) => { const why = h('div', { 'aria-live': 'polite' }), bs = q.choices.map((c, k) => h('button', { class: 'c', type: 'button', onclick: () => { got.set(i, k === q.answer); did('answers', `${d.day}.${i + 1}`); bs.forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); }); why.append(h('p', { class: 'why' }, k === q.answer ? 'Correct. ' : `The answer: ${q.choices[q.answer]}. `, rich(q.why), ' ', bibleLink(q.ref))); end(); } }, c)); return h('div', { class: 'q' }, h('p', {}, q.q), h('div', {}, bs), why); }));
  end(); return h('section', { class: 'part', id: 'after' }, h('h2', {}, 'Daily check-in'), d.quiz ? box : h('p', {}, 'Sum up today’s reading in one sentence. Say it aloud, or send it to a friend.'), done);
}
export const notes = d => d.notes?.length > 0 && h('details', {}, h('summary', {}, 'The evidence'), d.notes.map(x => h('div', { class: 'note' }, h('h3', {}, x.title), h('p', {}, rich(x.text)), x.src && h('p', { class: 'small' }, 'Source: ', h('a', { href: x.src[1], target: '_blank', rel: 'noopener' }, x.src[0])))));
const news = (d, app, seen = new Set()) => (d.news || []).map(x => h('section', { class: 'tn' }, h('h2', {}, 'Then and now'), h('dl', {}, h('div', {}, h('dt', {}, 'Then'), h('dd', {}, rich(x.then, seen), ' ', bibleLink(x.ref))), h('div', {}, h('dt', {}, 'Now'), h('dd', {}, rich(x.now, seen))), h('div', {}, h('dt', {}, 'Consider'), h('dd', {}, x.think))), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => app.map({ place: x.place, day: d.day }) }, 'See it on the map')), h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'Source: ', h('a', { href: x.src[1], target: '_blank', rel: 'noopener' }, x.src[0]))));
// Slides the terrain behind the title to the part of the world this day is set in. The edges match scripts/make_relief.py.
function whereOnRelief(d) {
  const y = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 32, mid = a => a.sort((p, q) => p - q)[a.length >> 1], at = d.places.map(i => D.placeById.get(i).sites[0]), part = v => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
  return { '--px': part((mid(at.map(s => (s[1] + 180) / 5.625)) - 33) / 9), '--py': part((mid(at.map(s => y(s[2]))) - 23) / 6) };
}
export function dayView(n, app) {
  const seen = new Set(), inOutline = new Set(), d = D.days[n - 1], done = c => progress.chapters[c], start = bibleLink(d.frm, '', 'btn main'), first = h('span'), core = d.segments.flatMap(x => x.core || []);
  start.append(h('span', {}, first, ' in ', versionName()));
  const refresh = () => { const next = d.chapters.find(c => !done(c)) || d.frm; first.textContent = `${next === d.frm ? 'Read' : 'Continue at'} ${label(next)}`; start.dataset.ref = next; app.links(); };
  const row = x => {
    const list = range(x.frm, x.to), box = h('input', { type: 'checkbox', 'aria-label': `I have read ${span(x.frm, x.to)}`, onchange: () => { markChapters(list, box.checked); refresh(); if (box.checked && d.chapters.every(done)) toast(`That is all of day ${n}`); } }); box.checked = list.every(done);
    return h('li', {}, bibleLink(x.frm, h('span', { class: 'r' }, short(x.frm, x.to)), ''), h('div', {}, h('b', {}, x.title), x.line && h('small', {}, rich(x.line, inOutline))), h('label', { class: 'tick' }, box));
  };
  refresh();
  return [h('header', { class: 'hero', style: whereOnRelief(d) }, h('div', { class: 'wrap' }, h('p', { class: 'mark' }, 'The ', h('span', {}, 'Red Letter'), ' Codex'), h('p', { class: 'top' }, `Day ${n} of 30`), h('h1', {}, span(d.frm, d.to)), h('p', { class: 'meta' }, `${d.chapters.length} chapters, about ${time(d.minutes)}`), pace(n, app), d.where && h('p', { class: 'where' }, rich(d.where)), h('div', { class: 'row' }, start, h('a', { class: 'btn', href: `${D.plan.link}/day/${n}`, target: '_blank', rel: 'noopener' }, 'Open the plan')), scroll(n, app))),
  h('div', { class: 'wrap' },
    h('section', { class: 'part before' }, h('h2', {}, 'Before you read'), d.idea ? [h('p', { class: 'idea' }, rich(d.idea, seen)), h('ul', { class: 'watch' }, d.watch.map(w => h('li', {}, rich(w, seen))))] : h('p', {}, 'Go straight to the text. The outline and places below mark the route.'), d.hard && h('div', { class: 'hard' }, h('h3', {}, 'Difficult passages'), h('p', {}, rich(d.hard, seen)))),
    d.cards?.length > 0 && h('section', { class: 'part' }, h('h2', {}, 'Artifact & Lineage'), h('div', { class: 'cards' }, d.cards.map(card))),
    h('section', { class: 'part' }, h('h2', {}, 'While you read'), h('p', { class: 'small' }, 'References open on Bible.com. Tick each section as you finish.'), h('ol', { class: 'segs' }, d.segments.map(row)),
      h('h3', { style: { 'margin-top': '22px' } }, 'Places today'), h('div', { class: 'chips' }, d.places.map(i => h('button', { type: 'button', onclick: () => app.map({ place: i, day: n }) }, D.placeById.get(i).name))), h('div', { class: 'row' }, h('button', { class: 'btn on', type: 'button', onclick: () => app.map({ day: n }) }, 'Open today’s map'), d.route && h('button', { class: 'btn', type: 'button', onclick: () => app.map({ day: n, route: d.route }) }, D.routes[d.route].title)),
      core.length > 0 && h('details', {}, h('summary', {}, `Short on time? ${core.length} chapters, about ${time(minutes(core))}`), h('p', {}, 'The chapters that carry the story.'), h('div', { class: 'chips' }, core.map(c => bibleLink(c, null, '')))),
      h('details', {}, h('summary', {}, 'Every chapter'), h('div', { class: 'chips' }, d.chapters.map(c => bibleLink(c, null, '')))),
      notes(d)),
    questions(d, app), news(d, app))];
}
