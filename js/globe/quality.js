import { calm } from '../util.js';
export function webgl() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } }
export function pickQuality(pref) {
  const weak = matchMedia('(pointer:coarse)').matches || innerWidth < 760 || (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4;
  const q = pref === 'auto' ? (weak ? 'low' : 'high') : pref;
  return q === 'high' ? { name: 'high', dpr: 2, shapes: '50m', curve: 5, bloom: true, clouds: true, stars: 5200, seg: 5, calm: calm() }
    : { name: 'low', dpr: 1.5, shapes: '110m', curve: 6, bloom: false, clouds: false, stars: 1800, seg: 8, calm: calm() };
}
// Calls back once if frames stay slow, so a struggling device can step down.
export function watchFrames(onSlow) {
  let last = 0, slow = 0, n = 0, on = true;
  const f = t => { if (!on) return; if (last && !document.hidden) { const d = t - last; if (d < 1000) { n++; if (d > 42) slow++; } if (n >= 150) { if (slow > 90) { on = false; onSlow(); return; } n = slow = 0; } } last = t; requestAnimationFrame(f); };
  setTimeout(() => requestAnimationFrame(f), 5000); return () => { on = false; };
}
