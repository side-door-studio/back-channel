// "New here?": one primer, one story, one round. It always follows the current lead story, and goes away after the first round.
import { h } from '../util.js';
import { prefs, savePrefs, progress } from '../state/store.js';
export const isNew = () => !prefs.startHidden && !Object.keys(progress().days).length;
export const path = app => { const lead = app.data.events.find(e => e.lead) || app.data.events[0]; return { lead, primer: app.data.primers.find(p => p.id === lead.primers?.[0]) || app.data.primers[0] }; };
export const nextButton = (label, go) => h('button', { class: 'btn main', type: 'button', onclick: go }, label);
function steps(app) {
  const { lead, primer } = path(app), s = progress(), row = (n, done, title, note, go) => h('li', {}, h('button', { type: 'button', onclick: go }, h('i', { class: done ? 'on' : '' }, done ? '✓' : n), h('span', {}, h('b', {}, title), h('small', {}, note, done ? ' · done' : ''))));
  return h('ol', { class: 'start' }, primer && row(1, s.primers[primer.id], `Learn the basics: ${primer.title.toLowerCase()}`, 'Two minutes', () => app.primer(primer.id)), row(2, s.events[lead.id], 'Read the lead story', 'About five minutes', () => app.event(lead.id)), row(3, Object.keys(s.days).length, 'Play a round', 'About two minutes', () => app.play()));
}
export const startCard = (app, redraw) => isNew() && h('section', { class: 'startcard' }, h('div', { class: 'weekhead' }, h('h3', {}, 'New here?'), h('button', { class: 'link small', type: 'button', onclick: () => { prefs.startHidden = true; savePrefs(); redraw(); } }, 'Hide')), h('p', { class: 'small' }, 'Ten minutes, no background needed.'), steps(app));
export const startPanel = app => ({ key: 'start', title: 'New here?', render: () => [h('p', {}, 'Back Channel explains what is happening in the world and why. Here is a ten-minute start, with no background needed.'), steps(app), h('p', { class: 'small' }, 'Prefer to wander? Close this and tap any country or marker.')] });
