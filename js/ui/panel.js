// One panel for everything: slides over on desktop, becomes a draggable bottom sheet on phones.
import { $, phone } from '../util.js';
import { hidePop } from './glossary.js';
const stack = []; let onClose = () => { }, onFrame = () => { }, opener;
export const panelInit = o => {
  ({ onClose, onFrame } = o);
  $('#panel-close').onclick = () => closePanel(); $('#panel-back').onclick = back;
  const p = $('#panel'); let y0, h0, moved;
  const down = e => { if (!phone() || e.target.closest('button')) return; y0 = e.clientY; h0 = p.offsetHeight; moved = 0; p.classList.add('drag'); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { if (y0 == null) return; moved = e.clientY - y0; p.style.setProperty('--sheet', Math.max(90, h0 - moved) + 'px'); };
  const up = () => { if (y0 == null) return; y0 = null; p.classList.remove('drag'); const r = p.offsetHeight / innerHeight; if (r < .27) closePanel(); else p.style.setProperty('--sheet', r > .62 ? '100dvh' : '52dvh'); };
  for (const el of [$('#grip'), $('#panel-head')]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
};
const show = v => { hidePop(); $('#panel-title').textContent = v.title; $('#panel-body').replaceChildren(...v.render()); $('#panel-body').scrollTop = 0; $('#panel-back').hidden = stack.length < 2; };
export function openPanel(v, { root = false } = {}) { // v: {key, title, render(): Node[], enter?()}
  const p = $('#panel'), was = !p.hidden; if (!was) opener = document.activeElement;
  if (root) stack.length = 0; if (stack.at(-1)?.key === v.key) stack.pop(); stack.push(v); if (stack.length > 12) stack.shift();
  p.hidden = false; document.body.classList.add('open'); show(v); if (!was) p.style.setProperty('--sheet', v.tall ? '100dvh' : '52dvh'); onFrame(); $('#panel-title').focus({ preventScroll: true });
}
function back() { stack.pop(); const v = stack.at(-1); if (!v) return closePanel(); show(v); v.enter?.(); }
export function refreshPanel() { const v = stack.at(-1); if (v) { const y = $('#panel-body').scrollTop; show(v); $('#panel-body').scrollTop = y; } }
export function closePanel(silent) { if ($('#panel').hidden) return; stack.length = 0; hidePop(); $('#panel').hidden = true; document.body.classList.remove('open'); onFrame(); if (!silent) onClose(); if (opener?.isConnected) opener.focus({ preventScroll: true }); }
export const panelKey = () => stack.at(-1)?.key;
