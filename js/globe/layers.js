// Assembles globe.gl: country shapes, arcs, rings, markers and camera moves.
import Globe from 'globe.gl';
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LOOK, surface, atmosphere, clouds, stars, beam, sunDirection } from './scene.js';
import { h, km, glyph, CATS, phone } from '../util.js';
const ARC = { trade: ['#5CC8D7', .32, .5, .12, 5200], disrupted: ['#E0AE58', .32, .07, .055, 9000], diplomatic: ['#AE9BE0', .2, .6, .2, 9000], partner: ['#7FE0EC', .42, .5, .14, 3200], ripple: ['#F2B95C', .5, .55, .25, 1900] };
// Replaces invalid pixels before bloom can smear them across the frame.
const SAFE = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; if(!(c.r>=0.&&c.g>=0.&&c.b>=0.)) c=vec3(0.); gl_FragColor=vec4(min(c,vec3(8.)),1.); }' };
const midpoint = (a, b) => { const r = Math.PI / 180, v = p => [Math.cos(p.lat * r) * Math.cos(p.lon * r), Math.cos(p.lat * r) * Math.sin(p.lon * r), Math.sin(p.lat * r)], m = v(a).map((x, i) => x + v(b)[i]); return { lat: Math.atan2(m[2], Math.hypot(m[0], m[1])) / r, lon: Math.atan2(m[1], m[0]) / r }; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

export function createGlobe(host, { data, features, quality: Q, on, layers }) {
  const S = { color: () => null, sel: null, hover: null, wave: new Map(), arcs: [], focus: null, layers, paused: false, busy: false, reveal: null };
  const g = new Globe(host, { animateIn: false, waitForGlobeReady: false, rendererConfig: { antialias: !Q.bloom, powerPreference: 'high-performance' } });
  const R = g.getGlobeRadius(), rend = g.renderer(), scene = g.scene(), ctl = g.controls();
  rend.setPixelRatio(Math.min(devicePixelRatio, Q.dpr));
  const sun = sunDirection(g), mat = surface(g, Math.min(8, rend.capabilities.getMaxAnisotropy()));
  mat.uniforms.sun.value = sun;
  g.width(innerWidth).height(innerHeight).backgroundColor('rgba(0,0,0,0)').showAtmosphere(false).globeMaterial(mat).lights([new THREE.AmbientLight(0xffffff, Math.PI)]);
  const sky = stars(Q.stars, Math.min(devicePixelRatio, Q.dpr)), air = atmosphere(R, sun), fog = Q.clouds ? clouds(R, sun) : null;
  scene.background = new THREE.Color(LOOK.space); scene.add(sky, air); if (fog) scene.add(fog);
  g.camera().far = 20000; g.camera().updateProjectionMatrix();
  if (Q.bloom) { const [a, b, c] = LOOK.bloom, comp = g.postProcessingComposer(); comp.addPass(new ShaderPass(SAFE)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), a, b, c)); comp.addPass(new OutputPass()); }

  // ---- countries
  const idOf = f => f.properties.id;
  const cap = f => {
    const id = idOf(f); if (!id) return 'rgba(150,170,180,.05)';
    if (S.wave.size) return S.wave.has(id) ? rgba(['#F2B95C', '#E08F4E', '#8FA9B4'][S.wave.get(id)], [.78, .6, .5][S.wave.get(id)]) : 'rgba(10,18,24,.35)';
    if (id === S.sel) return rgba('#DFF6FA', .5);
    const c = S.color(id); return id === S.hover ? rgba(c || '#CDE8EE', .62) : c ? rgba(c, S.lensAlpha) : 'rgba(150,180,190,.045)';
  };
  const alt = f => { const id = idOf(f); return id && id === S.sel ? .022 : S.wave.has(id) ? .026 - S.wave.get(id) * .006 : id && id === S.hover ? .013 : .006; };
  g.polygonsData(features).polygonGeoJsonGeometry('geometry').polygonCapCurvatureResolution(Q.curve).polygonCapColor(cap).polygonSideColor(f => { const id = idOf(f); return id && (id === S.sel || S.wave.has(id)) ? 'rgba(150,220,232,.4)' : 'rgba(0,0,0,0)'; })
    .polygonStrokeColor(f => idOf(f) === S.sel ? '#FFFFFF' : 'rgba(176,214,224,.42)').polygonAltitude(alt).polygonsTransitionDuration(Q.calm ? 0 : 350);
  const paint = () => g.polygonCapColor(cap).polygonAltitude(alt).polygonSideColor(g.polygonSideColor()).polygonStrokeColor(g.polygonStrokeColor());

  // ---- arcs, with a bright pulse travelling along each trade route
  const kind = a => ARC[a.kind] || ARC.trade;
  g.arcStartLat(a => a.from.lat).arcStartLng(a => a.from.lon).arcEndLat(a => a.to.lat).arcEndLng(a => a.to.lon).arcAltitudeAutoScale(a => a.kind === 'diplomatic' ? .3 : .22).arcCurveResolution(Q.name === 'high' ? 64 : 36).arcCircularResolution(Q.name === 'high' ? 6 : 4)
    .arcStroke(a => kind(a)[1] * (a.pulse ? .95 : .72 * (a.weight || 1))).arcColor(a => { const c = kind(a)[0]; return a.pulse ? ['rgba(255,255,255,0)', '#FFFFFF'] : a.kind === 'partner' || a.kind === 'ripple' ? [rgba(c, .25), c] : [rgba(c, .5), rgba(c, .95), rgba(c, .5)]; })
    .arcDashLength(a => a.pulse ? .05 : kind(a)[2]).arcDashGap(a => a.pulse ? 1.2 : kind(a)[3]).arcDashInitialGap(a => a.seed).arcDashAnimateTime(a => Q.calm ? 0 : a.pulse ? 3000 : kind(a)[4]).arcsTransitionDuration(Q.calm ? 0 : 500);
  function drawArcs() {
    let list = S.arcs; const L = S.layers;
    if (!list.length && !S.focus && !S.busy) list = data.arcs.filter(a => a.kind === 'diplomatic' ? L.diplomatic : L.trade).filter((a, i) => Q.name === 'high' || i % 2 === 0 || a.kind === 'disrupted');
    g.arcsData(list.flatMap((a, i) => { const x = { ...a, seed: (i * .37) % 1 }; return a.kind === 'diplomatic' || a.kind === 'disrupted' || Q.calm || (Q.name === 'low' && a.kind === 'trade') ? [x] : [x, { ...x, pulse: true }]; }));
  }
  // ---- rings
  g.ringLat('lat').ringLng('lon').ringAltitude(.014).ringResolution(Q.name === 'high' ? 56 : 32).ringMaxRadius(r => r.r).ringPropagationSpeed(r => r.speed || 1.6).ringRepeatPeriod(r => r.once ? 0 : r.every || 1700).ringColor(r => t => rgba(r.color, Math.max(0, 1 - t) * .85));
  let extra = [];
  const drawRings = () => g.ringsData(Q.calm || S.busy && !extra.length ? extra.slice(0, 1) : [...(S.layers.events && !S.busy ? data.events.filter(e => !S.focus || e.id === S.focus).map(e => ({ lat: e.lat, lon: e.lon, color: CATS[e.category][1], r: e.lead || e.id === S.focus ? 6.5 : 3.2, every: e.lead ? 1100 : 2000 })) : []), ...extra]);
  // ---- light columns
  g.customThreeObject(e => beam(CATS[e.category][1], e.lead ? 26 : 13)).customThreeObjectUpdate((o, e) => { const p = g.getCoords(e.lat, e.lon, .004); Object.assign(o.position, p); o.lookAt(o.position.clone().multiplyScalar(2)); });
  // ---- markers (real buttons, so they work with a keyboard)
  const marker = m => {
    const el = m.type === 'event' ? h('button', { class: `mk${m.x.lead ? ' lead' : ''}`, type: 'button', style: { '--c': CATS[m.x.category][1] } }, glyph(m.x.category), h('span', { class: 'tag' }, m.x.title.length > 44 ? m.x.title.slice(0, 42).replace(/\s\S*$/, '') + '…' : m.x.title))
      : m.type === 'hotspot' ? h('button', { class: `mk hs ${m.x.kind}`, type: 'button', style: { '--c': m.x.kind === 'conflict' ? '#EE7F7F' : '#5CC8D7' } }, h('i'), h('span', { class: 'tag' }, m.x.name))
        : h('button', { class: 'mk dp', type: 'button' }, h('i'), h('span', { class: 'tag' }, m.x.name + ' (disputed)'));
    el.setAttribute('aria-label', m.x.title || m.x.name); el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('click', e => { e.stopPropagation(); on[m.type](m.x); }); m.el = el;
    const w = h('div', { style: { 'pointer-events': 'none' } }, el); return w;
  };
  g.htmlLat(m => m.x.lat).htmlLng(m => m.x.lon).htmlAltitude(m => m.type === 'event' ? (m.x.lead ? .05 : .03) : .008).htmlElement(marker).htmlTransitionDuration(0).htmlElementVisibilityModifier((w, vis) => { const b = w.firstChild; b.classList.toggle('behind', !vis); b.tabIndex = vis ? 0 : -1; });
  const near = (a, b) => Math.hypot(a.lat - b.lat, a.lon - b.lon) < 3;
  function drawMarks() {
    const L = S.layers, ev = L.events ? data.events : [];
    g.customLayerData(S.busy ? [] : S.focus ? ev.filter(e => e.id === S.focus) : ev);
    g.htmlElementsData(S.busy ? [] : [...ev.map(x => ({ type: 'event', x })), ...(L.hotspots ? data.hotspots.filter(x => !ev.some(e => near(e, x))).map(x => ({ type: 'hotspot', x })) : []), ...(L.disputes ? data.disputes.map(x => ({ type: 'dispute', x })) : [])]);
  }
  // ---- small states are hard to see or tap as shapes, so they also get a dot
  g.pointsData(data.countries.filter(c => c.small)).pointLat('lat').pointLng('lon').pointAltitude(.009).pointRadius(phone() ? .42 : .3).pointResolution(10).pointsTransitionDuration(0);
  const dots = () => g.pointColor(c => c.id === S.sel ? '#FFFFFF' : S.wave.has(c.id) ? '#F2B95C' : rgba(S.color(c.id) || '#8FB3BD', .9));

  // ---- picking: find the lat/lon under the pointer and test it against the outlines (far cheaper than raycasting every shape)
  g.enablePointerInteraction(false);
  const boxes = features.flatMap(f => f.geometry.coordinates.map(rings => { const xs = rings[0].map(q => q[0]), ys = rings[0].map(q => q[1]); return { id: idOf(f), name: f.properties.name, rings, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }));
  const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const small = data.countries.filter(c => c.small);
  function at(ev) {
    const p = g.toGlobeCoords(ev.clientX, ev.clientY); if (!p) return null;
    const q = { lat: p.lat, lon: p.lng }, reach = (ev.pointerType === 'touch' ? 1.6 : .7) * Math.min(1.6, g.pointOfView().altitude), dot = small.map(c => [km(c, q) / 111, c]).sort((a, b) => a[0] - b[0])[0];
    if (dot && dot[0] < reach) return { q, id: dot[1].id, name: dot[1].name };
    const hit = boxes.find(o => q.lon >= o.b[0] && q.lon <= o.b[2] && q.lat >= o.b[1] && q.lat <= o.b[3] && inside(o.rings[0], q.lon, q.lat) && !o.rings.slice(1).some(h => inside(h, q.lon, q.lat)));
    return { q, id: hit?.id || null, name: hit?.name };
  }
  const tip = h('div', { class: 'tip float', hidden: true }), canvas = rend.domElement; host.append(tip); let press, moved, wait;
  const hover = (id, name, ev) => { tip.hidden = !name || S.busy; if (!tip.hidden) { const c = data.byId.get(id); tip.replaceChildren(h('b', {}, c?.name || name), c ? h('span', {}, c.government) : ''); tip.style.transform = `translate(${Math.min(ev.clientX + 14, innerWidth - 250)}px,${ev.clientY + 16}px)`; } canvas.style.cursor = id ? 'pointer' : 'grab'; if (id !== S.hover) { S.hover = id; paint(); } };
  const onMove = ev => { if (press) { moved ||= Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 6; tip.hidden = true; return; } if (ev.pointerType !== 'mouse' || wait) return; wait = setTimeout(() => { wait = 0; }, 45); const x = at(ev); hover(x?.id || null, x?.name, ev); };
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener('pointerdown', ev => { press = { x: ev.clientX, y: ev.clientY }; moved = false; });
  const lift = ev => { const was = press; press = null; if (!was || moved || ev.target !== canvas) return; const x = at(ev); if (x) x.id ? on.country(x.id, x.q) : on.ocean(x.q); }; addEventListener('pointerup', lift);

  // ---- camera
  ctl.autoRotateSpeed = .32; ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.minDistance = R * 1.18; ctl.maxDistance = R * 6; ctl.zoomSpeed = .7; ctl.rotateSpeed = .55;
  let idle; const spin = v => { ctl.autoRotate = v && !Q.calm && !S.sel && !S.focus && !S.busy; };
  ctl.addEventListener('start', () => { ctl.autoRotate = false; clearTimeout(idle); }); ctl.addEventListener('end', () => { clearTimeout(idle); idle = setTimeout(() => spin(true), 9000); });
  const home = () => phone() ? 3.7 : Math.max(2.05, Math.min(3.2, 2.05 * innerHeight / Math.max(300, innerWidth - 344) * 1.12));
  const fly = (lat, lng, altitude, ms = 1250) => { spin(false); g.pointOfView({ lat, lng, altitude }, Q.calm ? 0 : ms); };
  function frame() { // keeps the planet centered in the space the panels leave free
    const open = document.body.classList.contains('open'), wk = !document.body.classList.contains('noweek') && !(open && innerWidth <= 1120);
    const x = phone() ? 0 : ((wk ? 344 : 0) - (open ? 444 : 0)) / 2, y = phone() && open ? -Math.round(innerHeight * .2) : 0; g.globeOffset?.([x, y]);
  }
  const spread = c => { const f = features.find(f => idOf(f) === c.id); if (!f) return 1.1; let a = 0; for (const p of f.geometry.coordinates) { const xs = p[0].map(q => q[0]), ys = p[0].map(q => q[1]); a = Math.max(a, (Math.max(...xs) - Math.min(...xs)) * Math.cos(c.lat * Math.PI / 180), Math.max(...ys) - Math.min(...ys)); } return Math.min(2, Math.max(.95, .7 + a / 45)); };

  const t0 = performance.now(); let raf;
  (function tick() { raf = requestAnimationFrame(tick); if (S.paused) return; const t = (performance.now() - t0) / 1000; if (!Q.calm) { sky.material.uniforms.t.value = t; if (fog) { fog.material.uniforms.t.value = t * .006; } } })();
  const sunTimer = setInterval(() => sun.copy(sunDirection(g)), 60000);
  const size = () => { g.width(innerWidth).height(innerHeight); frame(); }; addEventListener('resize', size);
  const vis = () => setPaused(S.want); const setPaused = v => { S.want = v; const p = !!(v || document.hidden); if (p === S.paused) return; S.paused = p; p ? g.pauseAnimation() : g.resumeAnimation(); }; document.addEventListener('visibilitychange', vis);
  let waves = [];
  const clearWaves = () => { waves.forEach(clearTimeout); waves = []; S.wave = new Map(); extra = []; };
  const redraw = () => { paint(); dots(); drawArcs(); drawRings(); drawMarks(); };

  const api = {
    raw: g, setPaused, frame,
    intro() { g.pointOfView({ lat: 18, lng: -150, altitude: Q.calm ? home() : 6 }); if (!Q.calm) setTimeout(() => g.pointOfView({ lat: 24, lng: -60, altitude: home() }, 3400), 250); setTimeout(() => spin(true), 5000); },
    setLens(color, alpha = .5) { S.color = color; S.lensAlpha = alpha; paint(); dots(); },
    setLayers(l) { S.layers = l; mat.uniforms.live.value = l.daylight ? 1 : 0; if (fog) fog.visible = l.daylight; redraw(); },
    home() { clearWaves(); S.sel = S.focus = null; S.arcs = []; redraw(); const p = g.pointOfView(); fly(Math.max(-25, Math.min(35, p.lat)), p.lng, home()); clearTimeout(idle); idle = setTimeout(() => spin(true), 4000); },
    country(c) {
      clearWaves(); S.sel = c.id; S.focus = null; const E = c.economy, seen = new Map();
      for (const p of [...E.exportPartners, ...E.importPartners]) { const t = data.byName.get(p.name); if (t && t.id !== c.id) seen.set(t, Math.max(seen.get(t) || 0, p.pct)); }
      S.arcs = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([t, pct]) => ({ kind: 'partner', from: c, to: t, weight: .5 + pct / 45, label: `${c.name} – ${t.name}`, note: `${pct}% of its exports or imports` }));
      redraw(); fly(c.lat, c.lon, spread(c) * (phone() ? 1.5 : 1));
    },
    event(e) { clearWaves(); S.sel = null; S.focus = e.id; S.arcs = e.countries.map(id => data.byId.get(id)).filter(c => Math.hypot(c.lat - e.lat, c.lon - e.lon) > 6).map(c => ({ kind: 'diplomatic', from: e, to: c, weight: 1.6, label: c.name, note: 'Involved in this event' })); redraw(); fly(e.lat, e.lon, phone() ? 1.9 : 1.35); },
    ripple(e, branch) { // first, second and third waves spread outward from the event
      clearWaves(); S.sel = null; S.focus = e.id; S.arcs = []; redraw(); fly(e.lat, e.lon, phone() ? 2.9 : 2.1, 1500);
      branch.waves.forEach((ids, i) => waves.push(setTimeout(() => { ids.forEach(id => { const c = data.byId.get(id); if (!c || S.wave.has(id)) return; S.wave.set(id, i); if (Math.hypot(c.lat - e.lat, c.lon - e.lon) > 5) S.arcs.push({ kind: 'ripple', from: e, to: c, weight: 1.1 - i * .3, label: c.name, note: ['First to feel it', 'Next in line', 'Further out'][i] }); extra.push({ lat: c.lat, lon: c.lon, color: '#F2B95C', r: 5 - i, every: 1900 }); }); paint(); dots(); drawArcs(); drawRings(); }, Q.calm ? 0 : 500 + i * 1100)));
    },
    spot(x) { clearWaves(); S.sel = null; S.arcs = []; S.focus = null; redraw(); fly(x.lat, x.lon, 1.2); },
    route(a) { clearWaves(); S.sel = null; S.focus = a.id; S.arcs = [{ ...a, weight: 2 }]; redraw(); const m = midpoint(a.from, a.to); fly(m.lat, m.lon, Math.min(2.8, Math.max(1.1, km(a.from, a.to) / 5200))); },
    mission(on) { clearWaves(); S.busy = on; S.sel = S.focus = null; S.arcs = []; redraw(); if (on) fly(15, g.pointOfView().lng, home() * .85); },
    reveal(target, guess) { S.sel = target.id; S.arcs = guess ? [{ kind: 'ripple', from: guess, to: target, label: '', note: '' }] : []; extra = [{ lat: target.lat, lon: target.lon, color: guess ? '#E0AE58' : '#6CC2AC', r: 12, speed: 6, every: 900 }]; paint(); dots(); drawArcs(); drawRings(); fly(target.lat, target.lon, guess ? 2.2 : 1.6); },
    destroy() { cancelAnimationFrame(raf); clearInterval(sunTimer); clearWaves(); clearTimeout(idle); removeEventListener('resize', size); removeEventListener('pointerup', lift); document.removeEventListener('visibilitychange', vis); g._destructor?.(); host.replaceChildren(); }
  };
  g.onZoom?.(p => host.classList.toggle('near', p.altitude < 1)); frame(); mat.uniforms.live.value = layers.daylight ? 1 : 0; if (fog) fog.visible = layers.daylight; S.lensAlpha = .5; redraw();
  return api;
}
