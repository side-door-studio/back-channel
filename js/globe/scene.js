// Lighting, planet surface, atmosphere, clouds and stars. To restyle the globe, start with LOOK.
import * as THREE from 'three';
import { TEXTURES } from '../config.js';
export const LOOK = { space: '#05080D', rim: '#6FB3BF', ocean: '#0D2A3B', oceanLit: '#1B5A7A', cityLights: '#FFC67A', rimPower: 3.2, rimStrength: .85, relief: 2.6, nightFloor: .34, bloom: [.42, .55, .72] };
const col = c => new THREE.Color(c);

export function sunDirection(globe, date = new Date()) { // where the sun is overhead right now
  const day = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5;
  const lat = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365.25), lon = -15 * (date.getUTCHours() + date.getUTCMinutes() / 60 - 12);
  const p = globe.getCoords(lat, lon, 0); return new THREE.Vector3(p.x, p.y, p.z).normalize();
}
const SURFACE_V = `varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SURFACE_F = `
uniform sampler2D day,night,topo,water; uniform vec3 sun,rim,ocean,oceanLit,city; uniform float rimPower,rimStrength,relief,floorLight,live;
varying vec2 vUv; varying vec3 vN,vP;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP), E=normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-5)), U=cross(N,E);
  vec2 px=vec2(1./2048.,1./1024.);
  float hx=texture2D(topo,vUv+vec2(px.x,0.)).r-texture2D(topo,vUv-vec2(px.x,0.)).r, hy=texture2D(topo,vUv+vec2(0.,px.y)).r-texture2D(topo,vUv-vec2(0.,px.y)).r;
  float sea=smoothstep(.35,.65,texture2D(water,vUv).r);
  vec3 B=normalize(N-(E*hx+U*hy)*relief*(1.-sea));
  vec3 key=normalize(mix(normalize(V+E*-.75+U*.6),sun,live));
  float d=dot(B,key), lit=smoothstep(-.12,.42,d), dark=1.-smoothstep(-.22,.12,dot(N,key));
  vec3 photo=texture2D(day,vUv).rgb; float g=dot(photo,vec3(.3,.59,.11));
  vec3 land=mix(vec3(g)*vec3(.62,.8,.88),photo,.5)*1.05+vec3(.012,.02,.026);
  vec3 wet=mix(ocean,oceanLit,.35*lit+g*.9);
  vec3 base=mix(land,wet,sea);
  vec3 c=base*mix(floorLight,1.12,lit)+base*max(0.,d)*.22;
  c+=pow(max(dot(reflect(-key,N),V),0.),38.)*sea*vec3(.6,.8,.95)*.24*lit;
  vec3 n=texture2D(night,vUv).rgb; c+=city*smoothstep(.022,.17,n.r)*dark*1.7*live;
  float f=pow(clamp(1.-dot(N,V),0.,1.),rimPower); c+=rim*f*rimStrength*mix(.4,1.,lit);
  gl_FragColor=vec4(clamp(c,0.,4.),1.); // clamp: one invalid pixel would blank the whole frame through the bloom pass
  #include <colorspace_fragment>
}`;
export function surface(globe, maxAniso) {
  const load = new THREE.TextureLoader().setCrossOrigin('anonymous');
  const tex = (u, srgb) => { const t = load.load(u); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping; return t; };
  return new THREE.ShaderMaterial({ vertexShader: SURFACE_V, fragmentShader: SURFACE_F, uniforms: {
    day: { value: tex(TEXTURES.day, true) }, night: { value: tex(TEXTURES.night, true) }, topo: { value: tex(TEXTURES.topo) }, water: { value: tex(TEXTURES.water) },
    sun: { value: sunDirection(globe) }, rim: { value: col(LOOK.rim) }, ocean: { value: col(LOOK.ocean) }, oceanLit: { value: col(LOOK.oceanLit) }, city: { value: col(LOOK.cityLights) },
    rimPower: { value: LOOK.rimPower }, rimStrength: { value: LOOK.rimStrength }, relief: { value: LOOK.relief }, floorLight: { value: LOOK.nightFloor }, live: { value: 1 } } });
}
export function atmosphere(R, sun) {
  return new THREE.Mesh(new THREE.SphereGeometry(R * 1.17, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: col(LOOK.rim) }, sun: { value: sun }, R: { value: R } },
    vertexShader: `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 c,sun; uniform float R; varying vec3 vP; void main(){
      vec3 d=normalize(vP-cameraPosition); vec3 p=cameraPosition-d*dot(cameraPosition,d); float h=(length(p)-R)/(R*.17);
      float a=exp(-max(h,0.)*4.6)*(1.-smoothstep(.55,1.,h)); float s=.38+.62*smoothstep(-.5,.7,dot(normalize(p),sun));
      gl_FragColor=vec4(mix(c,vec3(.75,.93,1.),a*.35)*a*s*.95,a*s); }` }));
}
export function clouds(R, sun) {
  return new THREE.Mesh(new THREE.SphereGeometry(R * 1.013, 64, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, sun: { value: sun } },
    vertexShader: `varying vec3 p,n; void main(){ p=normalize(position); n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float t; uniform vec3 sun; varying vec3 p,n;
      float H(vec3 q){ q=fract(q*.3183+.1); q*=17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); }
      float N(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float F(vec3 x){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*N(x); x=x*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 q=p*vec3(3.,5.2,3.)+vec3(t,0.,t*.4); float w=F(q+F(q*1.4)*1.3); float a=smoothstep(.52,.86,w)*.34; float l=.22+.78*smoothstep(-.15,.4,dot(n,sun)); gl_FragColor=vec4(vec3(.86,.94,1.)*l,a*l); }` }));
}
export function stars(count, dpr) {
  const P = new Float32Array(count * 3), S = new Float32Array(count), C = new Float32Array(count * 3), tilt = new THREE.Euler(1.05, 0, .5), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const band = i > count * .45, a = Math.random() * 6.283, z = band ? (Math.random() + Math.random() + Math.random() - 1.5) * .22 : Math.random() * 2 - 1, r = Math.sqrt(1 - z * z);
    v.set(r * Math.cos(a), z, r * Math.sin(a)); if (band) v.applyEuler(tilt); v.multiplyScalar(4200 + Math.random() * 900); P.set([v.x, v.y, v.z], i * 3);
    S[i] = band ? .7 + Math.random() * 1.1 : .9 + Math.random() ** 6 * 3.4; const w = Math.random(); C.set(w > .85 ? [1, .84, .66] : w > .5 ? [.74, .88, 1] : [.94, .97, 1], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 1)); g.setAttribute('k', new THREE.BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, dpr: { value: dpr } },
    vertexShader: `attribute float s; attribute vec3 k; uniform float t,dpr; varying vec3 c; varying float a; void main(){ c=k; a=.55+.45*sin(t*1.3+position.x*.03+position.y*.07); a*=min(1.,s*.6); gl_PointSize=s*1.5*dpr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,smoothstep(.5,.05,d)*a); }` }));
  m.frustumCulled = false; return m;
}
export function beam(color, height) { // light column over an event
  const g = new THREE.CylinderGeometry(.16, .55, height, 14, 1, true); g.translate(0, height / 2, 0); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(color) }, h: { value: height } },
    vertexShader: `varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 c; uniform float h; varying float z; void main(){ gl_FragColor=vec4(c,pow(clamp(1.-z/h,0.,1.),1.6)*.8); }` }));
}
