// Progress holds only sets and best scores, so it can be merged in any order if sync is ever added. The storage name does not use the app's name, so renaming the app loses nothing.
import { today } from './util.js';
const KEY = 'bible:v1:progress', PREF = 'bible:v1:prefs';
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
export const progress = read(KEY, { v: 1, chapters: {}, days: {} });
export const prefs = read(PREF, { start: '2027-01-01', version: 111, modern: false });
export const savePrefs = () => write(PREF, prefs);
export const markChapters = (list, on) => { for (const c of list) if (on) progress.chapters[c] ||= today(); else delete progress.chapters[c]; write(KEY, progress); };
export const finishDay = (n, right, total) => { const o = progress.days[n]; progress.days[n] = { at: o?.at || today(), right: Math.max(right, o?.right || 0), total }; write(KEY, progress); };
export const reopenDay = n => { delete progress.days[n]; write(KEY, progress); };
