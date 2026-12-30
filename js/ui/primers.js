// Primers: short explainers that stories link to. Also the one-question check used by primers and stories.
import { h, shuffle } from '../util.js';
import { rich } from './glossary.js';
import { mark, progress } from '../state/store.js';
import { isNew, path, nextButton } from './start.js';
export function quizBox(quiz, onAnswer) {
  const list = h('div'), after = h('p', { role: 'status' }), order = shuffle(quiz.choices.map((text, i) => ({ text, ok: i === quiz.answer })), Math.random);
  list.append(...order.map(o => h('button', { class: 'opt', type: 'button', onclick: e => { const mine = e.currentTarget; [...list.children].forEach((b, i) => { b.disabled = true; if (order[i].ok) b.classList.add('right'); else if (b === mine) b.classList.add('wrong'); }); after.textContent = `${o.ok ? 'Correct.' : 'Not this time.'} ${quiz.explain}`; onAnswer?.(o.ok); } }, h('span', {}, o.text))));
  return h('section', { class: 'sec' }, h('h3', {}, 'Check yourself'), h('p', { style: { 'margin-bottom': '10px' } }, quiz.question), list, after);
}
export const sources = list => h('section', { class: 'sec' }, h('h3', {}, 'Sources'), h('ul', {}, list.map(s => h('li', {}, h('a', { href: /^https:\/\//.test(s.url) ? s.url : '#', target: '_blank', rel: 'noopener noreferrer' }, s.name)))));
const place = (p, app) => { const D = app.data, go = { country: () => app.country(p.id), hotspot: () => app.spot(D.hotspots.find(x => x.id === p.id)), route: () => app.route(D.arcs.find(x => x.id === p.id)) }[p.kind], ok = p.kind === 'country' ? D.byId.has(p.id) : (p.kind === 'hotspot' ? D.hotspots : D.arcs).some(x => x.id === p.id); return ok && h('button', { class: 'chip', type: 'button', onclick: go }, p.label); };
export function primerView(p, app) {
  const news = app.data.events.filter(e => e.primers?.includes(p.id)), next = isNew() && path(app).primer === p && nextButton('Next: read the lead story', () => app.event(path(app).lead.id));
  return [h('p', { class: 'soft' }, p.hook), ...p.parts.map(x => h('section', { class: 'sec' }, h('h3', {}, x.title), h('p', {}, rich(x.text)))),
    h('section', { class: 'sec' }, h('h3', {}, 'See it on the globe'), h('div', { class: 'chips' }, p.places.map(x => place(x, app)))),
    quizBox(p.quiz, () => { if (mark('primers', p.id)) app.xp(10); }), next,
    news.length > 0 && h('section', { class: 'sec' }, h('h3', {}, 'In the news now'), h('div', {}, news.map(e => h('button', { class: 'opt', type: 'button', onclick: () => app.event(e.id) }, e.title, h('span', { class: 'soft' }, '›'))))),
    sources(p.sources)].filter(Boolean);
}
export const primersPanel = app => ({ key: 'primers', title: 'Primers', render: () => [h('p', { class: 'soft' }, 'The background behind the news. About two minutes each, in any order.'), h('div', {}, app.data.primers.map(p => h('button', { class: 'opt', type: 'button', onclick: () => app.primer(p.id) }, h('span', {}, h('b', {}, p.title), h('small', { class: 'hint' }, p.hook)), progress().primers[p.id] && h('span', { class: 'done' }, 'Done'))))] });
