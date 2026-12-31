// The Codex: everything to look up. All thirty days, the charts, the notes, settings and credits.
import { h, toast, addDays, nice } from '../util.js';
import { D, span } from '../data.js';
import { progress, prefs, savePrefs } from '../store.js';
import { visual } from '../visuals.js';
import { notes, scroll, time } from './today.js';
export function codexView(app) {
  const set = (k, v) => { prefs[k] = v; savePrefs(); app.look(); };
  return [h('header', { class: 'hero' }, h('div', { class: 'wrap' }, h('h1', {}, 'Codex'), h('p', { class: 'meta' }, `${Object.keys(progress.days).length} of 30 days done, ${Object.keys(progress.chapters).length} chapters ticked`), scroll(0, app))),
  h('div', { class: 'wrap' },
    h('section', { class: 'part' }, h('h2', {}, 'All thirty days'), h('ol', { class: 'days' }, D.days.map(d => h('li', {}, h('button', { type: 'button', onclick: () => app.day(d.day) }, h('b', {}, `Day ${d.day}`), h('span', {}, span(d.frm, d.to)), h('span', {}, progress.days[d.day] ? 'Done' : time(d.minutes))))))),
    h('section', { class: 'part' }, h('h2', {}, 'Quick reference'), Object.entries(D.visuals).map(([id, v]) => h('details', {}, h('summary', {}, v.title), visual(id)))),
    h('section', { class: 'part' }, h('h2', {}, 'How do we know?'), D.days.filter(d => d.notes?.length).map(d => h('div', { class: 'note' }, h('h3', {}, `Day ${d.day}, ${span(d.frm, d.to)}`), notes(d)))),
    h('section', { class: 'part' }, h('h2', {}, 'How sure is the map?'), h('p', {}, 'Many Bible places have more than one proposed location. A filled pin means scholars widely agree. A hollow pin means they do not, and tapping it shows the alternatives with a score out of 100.'), h('p', { style: { 'margin-top': '10px' } }, 'Scores come from OpenBible.info, which counted how commentaries, atlases and dictionaries place each site. They measure agreement, not proof.')),
    h('section', { class: 'part' }, h('h2', {}, 'Settings'),
    h('label', { class: 'set', for: 'start' }, 'I start on', h('input', { id: 'start', type: 'date', value: prefs.start, onchange: e => { if (e.target.value) { set('start', e.target.value); toast(`You will finish on ${nice(addDays(prefs.start, 29))}`); } } })),
    h('label', { class: 'set', for: 'theme' }, 'Colors', h('select', { id: 'theme', onchange: e => set('theme', e.target.value) }, [['', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => h('option', { value: v, selected: v === prefs.theme }, t)))),
    h('p', { class: 'small' }, 'Your progress stays in this browser. Nobody else can see it.')),
    h('section', { class: 'part' }, h('h2', {}, 'Credits'), h('p', {}, D.plan.credit, ' ', h('a', { href: D.plan.link, target: '_blank', rel: 'noopener' }, 'See his plan'), '.'), h('p', { class: 'small', style: { 'margin-top': '10px' } }, 'Scripture opens on Bible.com. Short quotations here follow the ', h('a', { href: 'https://berean.bible', target: '_blank', rel: 'noopener' }, 'Berean Standard Bible'), ' (public domain), so your version may word them differently. Places: ', h('a', { href: 'https://www.openbible.info/geo/', target: '_blank', rel: 'noopener' }, 'OpenBible.info'), ', CC BY 4.0, trimmed. Coastlines: Natural Earth. Terrain: ', h('a', { href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md', target: '_blank', rel: 'noopener' }, 'Terrain Tiles'), ', modified. Coasts and rivers are modern, so some have moved since.')))];
}
