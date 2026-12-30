import { blank, clean, merge } from './merge.js';
import { today } from '../util.js';
const KEY = 'fpa:v1:progress', PREF = 'fpa:v1:prefs'; // prefs stay on this device; they are never exported or synced
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
let state; try { state = clean(read(KEY, blank())); } catch { write(KEY + ':unreadable', read(KEY, null)); state = blank(); } // keep a copy rather than lose it
export const prefs = { sound: false, quality: 'auto', lens: 'week', layers: { events: true, trade: true, diplomatic: true, hotspots: true, disputes: true, daylight: true }, ...read(PREF, {}) };
prefs.device ||= Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''); // random, not derived from the device
export const savePrefs = () => write(PREF, prefs); savePrefs();
// Which stories are new or changed since the last visit. Reloads within four hours count as the same visit.
const version = e => e.update?.date || '';
export function startVisit(events) { const v = prefs.visit, now = Date.now(); if (v && now - v.at > 144e5) prefs.since = v; prefs.visit = { at: now, ids: Object.fromEntries(events.map(e => [e.id, version(e)])) }; savePrefs(); }
export const since = () => prefs.since?.at;
export const freshness = e => { const s = prefs.since?.ids; return !s ? '' : !(e.id in s) ? 'New' : s[e.id] !== version(e) ? 'Updated' : ''; };
const subs = new Set(); export const onProgress = f => subs.add(f);
const commit = () => { write(KEY, state); subs.forEach(f => f(state)); };
export const progress = () => state;
export function mark(kind, id) { if (state[kind][id]) return false; state[kind][id] = today(); commit(); return true; }
export function saveDay(day, result) { const old = state.days[day]; if (!old || result.score > old.score) { state.days[day] = result; commit(); } return !old; }
export function addPractice(n) { state.practice[prefs.device] = (state.practice[prefs.device] || 0) + n; commit(); }
export function absorb(other) { state = merge(state, clean(other)); commit(); }
export function exportFile() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
  a.download = `atlas-progress-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importFile(file) { if (file.size > 2e6) throw Error('That file is too large to be atlas progress.'); let x; try { x = JSON.parse(await file.text()); } catch { throw Error('That file could not be read as JSON.'); } absorb(x); }
// Another tab changed progress: combine instead of overwriting.
addEventListener('storage', e => { if (e.key === KEY && e.newValue) try { state = merge(state, clean(JSON.parse(e.newValue))); subs.forEach(f => f(state)); } catch { } });
