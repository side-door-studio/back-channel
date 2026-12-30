// Progress is built only from things that can be combined safely: sets, best scores and per-device counters.
// XP and streaks are always recalculated, so merging twice, or in any order, gives the same result.
import { today, addDays } from '../util.js';
export const VERSION = 2; // 2 added primers, cases, endings and reviews. Version 1 files still load.
const SETS = ['countries', 'events', 'scenarios', 'decisions', 'primers', 'cases', 'endings'];
export const blank = () => ({ v: VERSION, days: {}, practice: {}, countries: {}, events: {}, scenarios: {}, decisions: {}, primers: {}, cases: {}, endings: {}, reviews: {} });
const DATE = /^\d{4}-\d\d-\d\d$/, KEY = /^[\w:-]{1,80}$/;
const num = (n, max) => Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : 0;
const dates = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => KEY.test(k) && DATE.test(v)).slice(0, 5000));
export function clean(x) { // treats imported files and cloud rows as untrusted
  if (!x || typeof x !== 'object' || !Number.isInteger(x.v) || x.v < 1) throw Error('This is not an atlas progress file.');
  if (x.v > VERSION) throw Error('This file comes from a newer version of the atlas. Reload the page and try again.');
  const s = blank();
  for (const [d, r] of Object.entries(x.days || {}).slice(0, 5000)) if (DATE.test(d) && r) s.days[d] = { score: num(r.score, 200), right: num(r.right, 9), total: num(r.total, 9) };
  for (const [k, n] of Object.entries(x.practice || {}).slice(0, 50)) if (KEY.test(k)) s.practice[k] = num(n, 1e6);
  for (const k of SETS) s[k] = dates(x[k]);
  for (const [k, r] of Object.entries(x.reviews || {}).slice(0, 5000)) if (KEY.test(k) && r && DATE.test(r.at)) s.reviews[k] = { at: r.at, n: num(r.n, 99) };
  return s;
}
export function merge(a, b) {
  const s = blank();
  for (const x of [a, b]) {
    for (const [d, r] of Object.entries(x.days)) if (!s.days[d] || r.score > s.days[d].score) s.days[d] = r;
    for (const [k, n] of Object.entries(x.practice)) s.practice[k] = Math.max(s.practice[k] || 0, n);
    for (const [k, r] of Object.entries(x.reviews)) { const o = s.reviews[k]; if (!o || r.at > o.at || (r.at === o.at && r.n > o.n)) s.reviews[k] = r; } // the latest review wins
    for (const k of SETS) for (const [id, d] of Object.entries(x[k])) if (!s[k][id] || d < s[k][id]) s[k][id] = d;
  }
  return s;
}
const size = o => Object.keys(o).length, sum = a => a.reduce((x, y) => x + y, 0);
export const xp = s => sum(Object.values(s.days).map(d => d.score)) + sum(Object.values(s.practice)) + 5 * size(s.countries) + 5 * size(s.events) + 10 * size(s.scenarios) + 25 * size(s.decisions) + 10 * size(s.primers) + 50 * size(s.cases) + 10 * size(s.endings) + 2 * sum(Object.values(s.reviews).map(r => r.n));
export function streak(s, now = today()) { let d = s.days[now] ? now : addDays(now, -1), n = 0; while (s.days[d]) { n++; d = addDays(d, -1); } return n; }
export const RANKS = [[0, 'Observer'], [150, 'Attaché'], [400, 'Consul'], [800, 'Envoy'], [1500, 'Minister'], [2600, 'Ambassador'], [4500, 'Secretary-General']];
export function level(x) { let i = RANKS.findLastIndex(r => x >= r[0]); const next = RANKS[i + 1]; return { name: RANKS[i][1], next: next?.[1], need: next ? next[0] - x : 0, part: next ? (x - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 }; }
