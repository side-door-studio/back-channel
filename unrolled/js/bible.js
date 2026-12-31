// Links to Scripture. The app holds no Bible text: every reference opens on Bible.com in the version the reader picked.
import { h, $ } from './util.js';
import { D, label } from './data.js';
import { prefs, savePrefs } from './store.js';
const chosen = () => D.versions.find(v => v.id === prefs.version) || D.versions[0];
export const bibleUrl = ref => `https://www.bible.com/bible/${chosen().id}/${ref}`; // ref is GEN.12, GEN.12.6 or GEN.12.6-8
export const bibleLink = (ref, text, cls = 'ref') => ref ? h('a', { class: cls || null, 'data-ref': ref, href: bibleUrl(ref), target: '_blank', rel: 'noopener' }, text ?? label(ref)) : '';
export const versionName = () => h('span', { 'data-version': true }, chosen().short);
export function updateLinks() { for (const a of document.querySelectorAll('a[data-ref]')) a.href = bibleUrl(a.dataset.ref); for (const s of document.querySelectorAll('[data-version]')) s.textContent = chosen().short; }
export function initVersions() {
  const el = $('#version'); el.replaceChildren(...D.versions.map(v => h('option', { value: v.id, title: v.name, selected: v === chosen() }, v.short)));
  el.onchange = () => { prefs.version = +el.value; savePrefs(); updateLinks(); };
}
