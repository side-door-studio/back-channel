// Builds rounds from the JSON data only. The same seed always gives the same rounds.
import { rng, shuffle, fmtUSD, fmtNum, fmtPct } from '../util.js';
const FMT = { gdp: fmtUSD, population: fmtNum, defense: fmtPct, trade: fmtPct };
export function build(data, seed, plan) {
  const r = rng(seed), C = data.challenges, used = new Set(), pick = a => a[Math.floor(r() * a.length)];
  const fresh = list => { const c = pick(list.filter(x => !used.has(x.id))); used.add(c.id); return c; };
  const news = shuffle(data.events.filter(e => e.quiz), r), make = {
    locate: () => ({ type: 'locate', target: fresh(data.countries.filter(c => !c.small && (c.tier === 1 || r() < .3))) }),
    compare() { const m = pick(C.metrics), f = data.metrics[m.key], a = fresh(data.countries.filter(c => c.tier === 1 && f(c) != null)), pool = data.countries.filter(c => c.tier === 1 && !used.has(c.id) && f(c) != null && Math.max(f(c), f(a)) / Math.min(f(c), f(a)) > 1.25), b = fresh(pool); return { type: 'compare', q: m.question, options: [a, b].map(c => ({ label: c.name, detail: FMT[m.key](f(c)) })), answer: f(a) > f(b) ? 0 : 1 }; },
    match() { const t = shuffle(C.matchPool.filter(x => data.terms.has(x)), r).slice(0, 3), hide = x => data.terms.get(x).replaceAll(x, '…'); return { type: 'match', terms: t, defs: shuffle(t.map(x => ({ t: x, d: hide(x) })), r) }; },
    news() { const e = news.pop(); if (!e) return make.compare(); const o = shuffle(e.quiz.choices.map((label, i) => ({ label, ok: i === e.quiz.answer })), r); return { type: 'news', q: e.quiz.question, options: o, answer: o.findIndex(x => x.ok), explain: e.quiz.explain }; }
  };
  return plan.map(k => make[k]());
}
