// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Prozedurale Einhörner: SDF-Körper -> Surface Nets -> Skinning, IK-Rig, Haarphysik
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
// Ringspeicher fuer Zwischenwerte: apply() legt dadurch keine neuen Objekte an (keine Pausen durch die Speicherbereinigung)
const VP = Array.from({ length: 512 }, () => new THREE.Vector3()), QP = Array.from({ length: 256 }, () => new THREE.Quaternion()); let vi = 0, qi = 0;
const v3 = (x = 0, y = 0, z = 0) => VP[vi = (vi + 1) & 511].set(x, y, z), vc = v => VP[vi = (vi + 1) & 511].copy(v), q4 = () => QP[qi = (qi + 1) & 255].identity();
export const opt = { lite: false }; // lite: einfache Materialien fuer Rechner ohne Grafikbeschleunigung
const PHYS_ONLY = ['sheen', 'sheenRoughness', 'sheenColor', 'clearcoat', 'clearcoatRoughness', 'iridescence', 'iridescenceIOR'];
const physical = o => { if (!opt.lite) return new THREE.MeshPhysicalMaterial(o); const k = { ...o }; for (const n of PHYS_ONLY) delete k[n]; return new THREE.MeshStandardMaterial(k); };
// three.js vergisst einen eigenen Shader, sobald das letzte Material damit entsorgt ist, und uebersetzt ihn beim naechsten Mal neu: ein Ruckler mitten im Regenbogen. Deshalb bleibt von jedem Muster eins liegen
const MUSTER = new Map();
export function entsorge(m) { if (!m) return; if (m.isShaderMaterial) { const k = m.vertexShader + m.fragmentShader, x = MUSTER.get(k); if (!x) MUSTER.set(k, m); if (!x || x === m) return; } m.dispose(); }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- Skelett: Bind-Positionen (x vorn, y oben, z rechts) ----------
export const BIND = {
  hips: [0, 1.0, 0], spine: [0, 1.12, 0], chest: [0, 1.3, 0], neck: [.02, 1.6, 0], head: [.13, 1.87, 0], jaw: [.19, 1.865, 0],
  uaR: [0, 1.53, .245], faR: [-.03, 1.27, .42], hnR: [.03, 1.03, .59],
  thR: [0, .96, .125], shR: [.13, .60, .15], ftR: [-.10, .33, .16],
};
for (const k of Object.keys(BIND)) if (k.endsWith('R')) BIND[k.slice(0, -1) + 'L'] = [BIND[k][0], BIND[k][1], -BIND[k][2]];
export const BONES = Object.keys(BIND);

function bodyPrims(f) {
  const m = f.bulk, P = [];
  const cap = (bone, a, b, ra, rb, k = .05) => P.push({ t: 0, bone, a, b, ra, rb, k });
  const ell = (bone, c, r, k = .05) => P.push({ t: 1, bone, c, r, k });
  ell('hips', [0, 1.0, 0], [.135 * m, .13, .165], .06);
  ell('spine', [.005, 1.17, 0], [.115 * m, .17, .14 * m], .07);
  ell('chest', [-.005, 1.41, 0], [.155 * m, .20, .205 * m], .08);
  for (const s of [1, -1]) {
    const S = s > 0 ? 'R' : 'L';
    ell('chest', [.105 * m, 1.455, .088 * s], [.062 * m, .078, .10 * m], .03);
    ell('chest', [-.09 * m, 1.42, .10 * s], [.07, .13, .09 * m], .05);
    for (let i = 0; i < 3; i++) ell('spine', [.098 * m - i * .004, 1.27 - i * .075, .042 * s], [.026, .036, .038], .016);
    cap('chest', [-.03, 1.63, .06 * s], [-.01, 1.565, .19 * s], .075, .062 * m, .06);
    ell('ua' + S, [0, 1.525, .262 * s], [.088 * m, .098 * m, .085 * m], .045);
    cap('ua' + S, [0, 1.50, .27 * s], [-.03, 1.28, .42 * s], .066 * m, .052 * m, .03);
    ell('ua' + S, [.03, 1.40, .335 * s], [.048 * m, .075, .048 * m], .03);
    cap('fa' + S, [-.03, 1.27, .42 * s], [.02, 1.07, .56 * s], .056 * m, .040, .03);
    ell('fa' + S, [-.02, 1.215, .458 * s], [.062 * m, .072, .056 * m], .03);
    cap('hn' + S, [.022, 1.07, .562 * s], [.030, 1.035, .585 * s], .042, .054, .03);
    ell('hips', [-.085, .985, .085 * s], [.105 * m, .115, .095 * m], .05);
    cap('th' + S, [0, .93, .115 * s], [.12, .62, .148 * s], .122 * m, .078 * m, .05);
    ell('th' + S, [.085, .79, .135 * s], [.082 * m, .14, .085 * m], .04);
    cap('sh' + S, [.12, .60, .15 * s], [-.09, .345, .16 * s], .074 * m, .045, .035);
    ell('sh' + S, [.0, .51, .155 * s], [.075 * m, .085, .062 * m], .04);
    cap('ft' + S, [-.10, .335, .16 * s], [-.015, .135, .165 * s], .050, .042, .03);
    cap('ft' + S, [-.02, .15, .165 * s], [.0, .085, .165 * s], .045, .082, .03);
  }
  cap('neck', [-.02, 1.58, 0], [.11, 1.86, 0], .122 * m, .088, .08);
  cap('neck', [.05, 1.56, 0], [.13, 1.78, 0], .085, .07, .06);
  ell('head', [.155, 1.935, 0], [.105, .098, .088], .05);
  cap('head', [.19, 1.92, 0], [.40, 1.815, 0], .080, .054, .05);
  ell('head', [.435, 1.80, 0], [.056, .046, .058], .03);
  cap('jaw', [.18, 1.862, 0], [.385, 1.757, 0], .062, .036, .028);
  ell('jaw', [.405, 1.752, 0], [.038, .026, .04], .02);
  for (const s of [1, -1]) {
    ell('head', [.175, 1.875, .05 * s], [.075, .068, .04], .03);
    cap('head', [.20, 1.985, .058 * s], [.27, 1.95, .064 * s], .022, .018, .025);
    cap('head', [.10, 1.99, .062 * s], [.075, 2.075, .088 * s], .032, .034, .02);
    cap('head', [.075, 2.075, .088 * s], [.085, 2.165, .098 * s], .034, .006, .02);
    P.push({ t: 0, neg: 1, bone: 'head', a: [.452, 1.768, .040 * s], b: [.30, 1.805, .072 * s], ra: .009, rb: .006, k: .01 });
    P.push({ t: 1, neg: 1, bone: 'head', c: [.476, 1.812, .034 * s], r: [.02, .014, .012], k: .012 });
    P.push({ t: 0, neg: 1, bone: 'head', a: [.118, 2.03, .082 * s], b: [.112, 2.13, .097 * s], ra: .017, rb: .006, k: .014 });
  }
  return P;
}
function dist(p, x, y, z) {
  if (p.t === 0) {
    const [ax, ay, az] = p.a, bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az;
    const h = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz));
    return Math.hypot(x - ax - bx * h, y - ay - by * h, z - az - bz * h) - (p.ra + (p.rb - p.ra) * h);
  }
  const X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2], [a, b, c] = p.r;
  const k0 = Math.hypot(X / a, Y / b, Z / c), k1 = Math.hypot(X / (a * a), Y / (b * b), Z / (c * c));
  return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
}

const geoCache = new Map(), rigs = new Map();
// In Blender gebaute Figur laden (tools/<id>.py -> models/<id>.glb)
const entpackt = async b => { const h = new Uint8Array(b, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; };
export async function loadRig(id) {
  const roh = await fetch(`models/${id}.glb`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await entpackt(roh), ''); let m; const lod = {}; g.scene.traverse(o => { if (o.isSkinnedMesh) m = o; else if (o.isMesh) lod[o.name] = o.geometry.index.array; }); const G = m.geometry;
  // Drei Feinheitsstufen im selben Indexpuffer: volle Figur, leichte Fassung (Handy, Sparmodus), grobe Fassung (Schatten, Spiegelung)
  const a = G.index.array, b = lod.lod1 || a, c = lod.lod2 || a, all = new (G.attributes.position.count < 65536 ? Uint16Array : Uint32Array)(a.length + b.length + c.length); all.set(a); all.set(b, a.length); all.set(c, a.length + b.length); G.setIndex(new THREE.BufferAttribute(all, 1));
  if (opt.lite) delete G.morphAttributes.normal;
  const R = G.userData.rng = { full: [0, a.length], mid: [a.length, b.length], low: [a.length + b.length, c.length] }; R.main = opt.lite ? R.low : opt.light ? R.mid : R.full; G.setDrawRange(...R.main);
  G.setAttribute('aReg', G.attributes._reg); G.setAttribute('aTint', G.attributes._tint); G.deleteAttribute('_reg'); G.deleteAttribute('_tint');
  const bind = {}, names = m.skeleton.bones.map((b, i) => { const p = new THREE.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()); bind[b.name] = p.toArray(); return b.name; });
  rigs.set(id, { names, bind, dict: m.morphTargetDictionary }); geoCache.set(id, G);
}
export function buildBody(f, h = .0165) {
  if (geoCache.has(f.id)) return geoCache.get(f.id);
  const prims = bodyPrims(f), lo = [-.36, .02, -.74], hi = [.58, 2.25, .74];
  const nx = Math.ceil((hi[0] - lo[0]) / h), ny = Math.ceil((hi[1] - lo[1]) / h), nz = Math.ceil((hi[2] - lo[2]) / h);
  const D = new Float32Array(nx * ny * nz).fill(.2), I = (i, j, k) => i + nx * (j + ny * k);
  for (const p of prims) {
    const pts = p.t === 0 ? [p.a, p.b] : [p.c], r = p.t === 0 ? [Math.max(p.ra, p.rb), Math.max(p.ra, p.rb), Math.max(p.ra, p.rb)] : p.r, m = p.k + h * 3.5;
    const s = [0, 1, 2].map(a => Math.max(0, Math.floor((Math.min(...pts.map(q => q[a])) - r[a] - m - lo[a]) / h)));
    const e = [0, 1, 2].map(a => Math.min([nx, ny, nz][a] - 1, Math.ceil((Math.max(...pts.map(q => q[a])) + r[a] + m - lo[a]) / h)));
    for (let k = s[2]; k <= e[2]; k++) for (let j = s[1]; j <= e[1]; j++) for (let i = s[0]; i <= e[0]; i++) {
      const q = I(i, j, k), d = dist(p, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h), a = D[q];
      if (p.neg) { const n = -d, hh = clamp(.5 - .5 * (n - a) / p.k); D[q] = lerp(n, a, hh) + p.k * hh * (1 - hh); }
      else { const hh = clamp(.5 + .5 * (a - d) / p.k); D[q] = lerp(a, d, hh) - p.k * hh * (1 - hh); }
    }
  }
  const samp = (x, y, z) => {
    x = clamp((x - lo[0]) / h, 0, nx - 1.001); y = clamp((y - lo[1]) / h, 0, ny - 1.001); z = clamp((z - lo[2]) / h, 0, nz - 1.001);
    const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, q = I(i, j, k), X = nx, Z = nx * ny;
    return lerp(lerp(lerp(D[q], D[q + 1], u), lerp(D[q + X], D[q + X + 1], u), v), lerp(lerp(D[q + Z], D[q + Z + 1], u), lerp(D[q + Z + X], D[q + Z + X + 1], u), v), w);
  };
  const map = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { g[c] = D[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; if (g[c] < 0) mask |= 1 << c; }
    if (!mask || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((mask >> a & 1) !== (mask >> b & 1)) {
      const t = g[a] / (g[a] - g[b]);
      sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2 & 1, b >> 2 & 1, t); n++;
    }
    map[I(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = D[I(i, j, k)] < 0;
    if (a !== D[I(i + 1, j, k)] < 0) quad(map[I(i, j - 1, k - 1)], map[I(i, j, k - 1)], map[I(i, j, k)], map[I(i, j - 1, k)], a);
    if (a !== D[I(i, j + 1, k)] < 0) quad(map[I(i - 1, j, k - 1)], map[I(i - 1, j, k)], map[I(i, j, k)], map[I(i, j, k - 1)], a);
    if (a !== D[I(i, j, k + 1)] < 0) quad(map[I(i - 1, j - 1, k)], map[I(i, j - 1, k)], map[I(i, j, k)], map[I(i - 1, j, k)], a);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), bindP = new Float32Array(N * 3), reg = new Float32Array(N * 4), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4);
  const bi = Object.fromEntries(BONES.map((b, i) => [b, i])), solid = prims.filter(p => !p.neg), db = new Float32Array(BONES.length), e = h * .9;
  for (let v = 0; v < N; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx, gy, gz;
    for (let it = 0; it < 3; it++) {
      gx = samp(x + e, y, z) - samp(x - e, y, z); gy = samp(x, y + e, z) - samp(x, y - e, z); gz = samp(x, y, z + e) - samp(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (it < 2) { const d = clamp(samp(x, y, z), -h, h) * .8; x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    db.fill(9);
    for (const p of solid) { const d = dist(p, x, y, z), i = bi[p.bone]; if (d < db[i]) db[i] = d; }
    let best = 0; for (let i = 1; i < db.length; i++) if (db[i] < db[best]) best = i;
    const side = BONES[best].slice(-1), sided = BONES[best].length === 3;
    const w = []; let tot = 0;
    for (let i = 0; i < db.length; i++) {
      if (sided && BONES[i].length === 3 && BONES[i].slice(-1) !== side) continue;
      const q = Math.exp(-(db[i] - db[best]) / .022); if (q > .02) w.push([q, i]);
    }
    w.sort((a, b) => b[0] - a[0]); w.length = Math.min(4, w.length); for (const q of w) tot += q[0];
    w.forEach((q, i) => { si[v * 4 + i] = q[1]; sw[v * 4 + i] = q[0] / tot; });
    const r = f.paint(x, y, z, BONES[best]); reg.set(r, v * 4);
    const inf = (f.metal && f.id === 'huf9000') ? -.006 * clamp(r[1] / .012 + .5) : .011 * Math.max(clamp(r[1] / .012 + .5), clamp(r[2] / .012 + .5) * .9);
    bindP.set([x, y, z], v * 3); nor.set([gx, gy, gz], v * 3);
    pos[v * 3] = x + gx * inf; pos[v * 3 + 1] = y + gy * inf; pos[v * 3 + 2] = z + gz * inf;
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  G.setAttribute('aReg', new THREE.BufferAttribute(reg, 4));
  G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  G.setIndex(idx); geoCache.set(f.id, G); return G;
}

// ---------- Material mit Fell, Stoffmustern, Rim-Light, Treffer-/Frost-/Auflösungseffekten ----------
export const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// Straehne als Schlauch entlang einer Catmull-Rom-Kurve durch die simulierten Knoten
const HAIRV = `uniform highp sampler2D uHT;uniform float uHS;attribute vec4 aHL,aHB;
vec3 hn(int i,int l){return texelFetch(uHT,ivec2(i,l),0).xyz;}
void hairV(out vec3 P,out vec3 N){float t=position.x,co=position.y,si=position.z;int l=int(aHB.w+.5),m=int(aHL.x+.5);float u=t*aHL.x;int k=min(m-1,int(u));float f=u-float(k),f2=f*f,f3=f2*f;
vec3 p0=hn(max(0,k-1),l),p1=hn(k,l),p2=hn(k+1,l),p3=hn(min(m,k+2),l);
vec3 c=p0*(-.5*f3+f2-.5*f)+p1*(1.5*f3-2.5*f2+1.)+p2*(-1.5*f3+2.*f2+.5*f)+p3*(.5*f3-.5*f2);
vec3 T=normalize(p0*(-1.5*f2+2.*f-.5)+p1*(4.5*f2-5.*f)+p2*(-4.5*f2+4.*f+.5)+p3*(1.5*f2-f)+vec3(1e-6,2e-6,0.));
vec3 A=normalize(cross(T,vec3(0.,0.,1.))+vec3(1e-6)),S=cross(A,T);
float r=abs(aHL.y)*uHS;if(aHL.y>0.)r*=pow(max(0.,sin(min(1.,t*.86+.14)*3.14159)),.7)+(aHL.w>0.&&t<.97?.4:0.);
if(aHB.z>0.){float a=t*aHB.y*6.2832+aHB.x,q=aHB.z*uHS*min(1.,min((1.-t)*6.,.35+t*5.));c+=A*sin(a)*q+S*sin(a*2.)*q*.62;}
float rs=r*(aHL.w>0.?aHL.w:1.),rn=r*aHL.z;P=c+A*co*rn+S*si*rs;N=normalize(A*co/aHL.z+S*si+vec3(1e-6));}`;
export function patchFx(mat, U, body, rig) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, body ? body : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vBP;${body ? 'attribute vec4 aReg;varying vec4 vReg;' : ''}${rig ? 'attribute vec4 aTint;varying vec4 vTi;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBP=position;${body ? 'vReg=aReg;' : ''}${rig ? 'vTi=aTint;' : ''}`);
    let fs = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBP;uniform float uFlash,uFrost,uDis,uTime,uRim,uGray;uniform vec3 uRimC,uDisC,uFrostC;${NOISE}
      ${rig ? 'varying vec4 vTi;' : ''}${body ? 'varying vec4 vReg;uniform vec3 cL,cA,cB,cG;uniform float uGlow,uMetal,uRough;uniform int pA,pB;float gR,gM,gH;vec3 gE;' : ''}
      ${body ? `float ft; // Kantenlaenge eines Bildpunkts auf der Figur
      float gr(float x){return length(vec2(dFdx(x),dFdy(x)));}
      float li(float x,float b){float d=max(gr(x),1e-5),h=max(b,d*.6);return smoothstep(h+d*.5,h-d*.5,.5-abs(fract(x)-.5))*min(1.,b/h);}
      float we(float x){return sin(x)*(1.-smoothstep(1.2,2.6,gr(x)));}
      float fe(float f){return 1.-smoothstep(.45,1.3,f*ft);}
      float around(vec3 p,float o){float az=abs(p.z),lx=p.y>.6?mix(.12,.0,(p.y-.6)/.36):mix(-.09,.12,(p.y-.33)/.27);float leg=atan(az-.145,p.x-lx)*.105;float zc=.245+(1.53-p.y)*.69;float ar=atan((az-zc)*.8,p.x+.012)*.07;float isA=step(.235+(1.53-p.y)*.35,az)*step(1.0,p.y)*step(p.y,1.5);return mix(mix(leg,o,smoothstep(.90,.99,p.y)),ar,isA);}
      void pat(int k,vec3 p,inout vec3 c,inout float r,inout float m,inout float hh){
        if(k==1){float n=vn(p*70.);hh=n*.0022*fe(70.);r=.38+n*.2;c*=.75+.5*vn(p*9.);}
        else if(k==2){float a=smoothstep(.35,.4,abs(fract(p.y*9.)-.5)),b=smoothstep(.35,.4,abs(fract(around(p,p.x+p.z)*9.)-.5));c=mix(c,vec3(.012,.01,.015),a*.62);c=mix(c,vec3(.012,.01,.015),b*.62);float w=li(p.y*9.+.25,.021)+li(around(p,p.x+p.z)*9.+.25,.021);c=mix(c,vec3(.95,.8,.5),clamp(w,0.,1.)*.55);r=.85;hh=we(p.y*900.)*.0002;}
        else if(k==3){vec3 q=p*62.;q.x+=.5*mod(floor(q.y),2.);vec3 id=floor(q);vec2 f=fract(q.xy+vec2(q.z,0.))-.5;float d=length(f);float rn=h31(id);r=.12+.25*rn;m=.75;c=mix(c,.5+.5*cos(6.283*(rn+vec3(0,.33,.67))+uTime*2.),.42);c*=smoothstep(.56,.4,d)*.8+.25;hh=(rn-.5)*.004;}
        else if(k==4){float s=we(p.y*260.),x=p.y*11.;hh=s*.0014;c*=.75+.25*s;r=.95;c=mix(c,vec3(1.,.25,.6),clamp((.25-abs(fract(x)-.75))/max(gr(x),1e-4)+.5,0.,1.)*.85);}
        else if(k==5){float s=we(p.y*330.)*.5+we((atan(p.z,p.x+.001))*46.)*.5;hh=s*.0011;c*=.85+.3*s;r=.95;}
        else if(k==6){float s=we(around(p,p.z+p.x*.6)*300.);hh=s*.0011;c*=.84+.22*s;r=.9;}
        else if(k==7){float n=vn(p*48.),n2=mix(.5,vn(p*130.),fe(130.));hh=(n*.009+n2*.004)*fe(48.);c=mix(c*.35,c*1.7,n*n2*1.6);r=1.;}
        else if(k==8){hh=li(p.y*22.-.035,.035)*-.002*(1.-smoothstep(.12,.4,gr(p.y*22.)));r=.45;m=.8;}
        else if(k==9){float s=li(around(p,p.z*.9+p.x*.35)*24.,.03);c=mix(c,vec3(.55,.6,.75),s*.55);r=.72;hh=we(p.y*800.+p.z*800.)*.0002;}
      }`: ''}
      vec3 bump(vec3 n,float hh){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,n),r2=cross(n,dx);float dt=dot(dx,r1);vec3 q=abs(dt)*n-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);float l=dot(q,q);return l>1e-24&&l<1e12?q*inversesqrt(l):n;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float dn=vn(vBP*14.)*.7+vn(vBP*41.)*.3; if(uDis>0.&&dn<uDis*1.05)discard;
      ${body ? `{ gR=uRough;gM=uMetal;gH=0.;gE=vec3(0.);ft=length(fwidth(vBP))*.7;
        float fur=mix(.5,vn(vBP*vec3(90.,38.,90.)),fe(90.)),big=vn(vBP*7.);
        vec4 aa=max(fwidth(vReg),vec4(1e-4)),w=clamp(vReg/aa+.5,0.,1.);
        vec3 c=diffuseColor.rgb*(.80+.28*big+(uMetal>.5?0.:.20*fur));gH=uMetal>.5?0.:fur*.0016;
        if(uMetal>.5&&pA==8){float ln=1.-max(li(vBP.y*6.5+.62,.021),li((abs(vBP.z)+vBP.x*.3)*7.+.5,.021));c*=mix(.25,1.,ln);gH=ln*.0015;}
        c=mix(c,cL*(.88+.2*fur),smoothstep(-.03,.03,vReg.x));
        float r=.8,m=0.,hh=0.;vec3 k=cA;
        pat(pA,vBP,k,r,m,hh);c=mix(c,k,w.y);gR=mix(gR,r,w.y);gM=mix(gM,m,w.y);gH=mix(gH,hh,w.y);
        r=.8;m=0.;hh=0.;k=cB;pat(pB,vBP,k,r,m,hh);c=mix(c,k,w.z);gR=mix(gR,r,w.z);gM=mix(gM,m,w.z);gH=mix(gH,hh,w.z);
        vec2 sw=max(aa.yz,vec2(.006)),se=(1.-smoothstep(vec2(0.),sw,abs(vReg.yz)))*.006/sw;float seam=max(se.x,se.y);c*=1.-.45*seam;
        c=mix(c,cG,w.w);gE=cG*w.w*uGlow;
        ${rig ? `c=mix(c,vec3(.62,.24,.27),clamp(vTi.a,0.,1.)*.75*step(uMetal,.5));float mo=clamp(vTi.g,0.,1.),to=step(.5,vTi.b);c=mix(c,vec3(.30,.035,.05)*(.6+.6*big),mo);c=mix(c,vec3(.88,.82,.66)*(.85+.2*big),to);gR=mix(gR,.28,max(mo,to));gM*=1.-max(mo,to*(1.-w.w));c=mix(c,cG*vec3(1.,.72,.2),0.);gH*=1.-max(mo,to);c*=mix(mix(.42,1.,smoothstep(.05,.8,vTi.r)),1.,to*.75);` : ''}
        diffuseColor.rgb=c; }` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${body ? 'normal=bump(normal,gH);' : ''}`)
      .replace('#include <opaque_fragment>', `
        float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=uRimC*fr*uRim*(.35+.65*smoothstep(-.3,.9,wn.y+abs(wn.x)*.6));
        ${body ? 'outgoingLight+=gE;' : ''}
        if(uFrost>0.){float ic=vn(vBP*22.);vec3 iceC=uFrostC*(.35+.8*ic)+fr*uFrostC*2.;outgoingLight=mix(outgoingLight,iceC,uFrost*.86);}
        outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.6,.1))),uGray);
        outgoingLight=mix(outgoingLight,vec3(1.15,1.05,1.),uFlash*.7);
        if(uDis>0.){float ed=1.-smoothstep(uDis*1.05,uDis*1.05+.07,dn);outgoingLight+=uDisC*ed*5.;}
        if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<1e4))outgoingLight=diffuseColor.rgb*.4;outgoingLight=clamp(outgoingLight,0.,24.);
        #include <opaque_fragment>`);
    if (body) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gR;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gM;');
    if (rig) fs = fs.replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vTi.r;reflectedLight.indirectSpecular*=vTi.r;sheenSpecularIndirect*=vTi.r;');
    s.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'uni' + (body ? 'B' : 'A') + (rig ? 'R' : '');
  return mat;
}
function patchParts(mat, U) {
  patchFx(mat, U); const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = s => { prev(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC,aE;attribute vec4 aM;varying vec3 vAC,vAE;varying vec4 vAM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAC=aC;vAE=aE;vAM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAC,vAE;varying vec4 vAM;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vAC;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vAM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vAM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vAE;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=vAM.z;\n#endif\n#ifdef USE_IRIDESCENCE\nmaterial.iridescence*=vAM.w;\n#endif\n'); };
  mat.customProgramCacheKey = () => 'teile'; return mat;
}
const C = h => new THREE.Color(h);

function eyeTex(col) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fbf7f2'; g.fillRect(0, 0, 256, 256);
  const R = 46, x = 128, y = 128, gr = g.createRadialGradient(x, y, 6, x, y, R);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.35, col); gr.addColorStop(.85, col); gr.addColorStop(1, '#0a0610');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  g.fillStyle = '#08040c'; g.beginPath(); g.ellipse(x, y, 17, 26, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 15, y - 17, 10, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14, y + 14, 5, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowEye(col) { // Roboterauge: dunkle Linse, Leuchtring, heller Kern
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#02060e'; g.fillRect(0, 0, 256, 256);
  const q = g.createRadialGradient(128, 128, 4, 128, 128, 62); q.addColorStop(0, '#ffffff'); q.addColorStop(.30, '#e8fdff'); q.addColorStop(.42, col); q.addColorStop(.72, '#0a5a86'); q.addColorStop(1, '#02060e'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 62, 0, 7); g.fill();
  g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 50, 0, 7); g.stroke(); g.strokeStyle = '#02060e'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34); g.lineTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function hornGeo(len = .52, r = .042, tw = 5) {
  const S = 80, R = 20, p = [], ix = [];
  for (let i = 0; i <= S; i++) for (let j = 0; j <= R; j++) {
    const t = i / S, a = j / R * Math.PI * 2, rr = r * (1 - t) ** .85 * (1 + .2 * Math.abs(Math.sin(a * 1 + t * tw * 6.283))) + .0008;
    p.push(Math.cos(a) * rr, t * len, Math.sin(a) * rr);
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const HOOFG = new THREE.LatheGeometry([[0, 0], [.074, 0], [.082, .012], [.078, .05], [.066, .098], [.05, .115], [0, .118]].map(p => new THREE.Vector2(...p)), 28);

const _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4(), _q = Q();
function basisQ(dir, pole, out) { // Basis aus Richtung + Polvektor
  _a.copy(dir).normalize(); _b.crossVectors(_a, pole).normalize(); _c.crossVectors(_b, _a); _m.makeBasis(_a, _c, _b); return out.setFromRotationMatrix(_m);
}
const eul = new THREE.Euler();
const rot = (yaw, lean, roll, out) => out.setFromEuler(eul.set(roll, yaw, -lean, 'YZX'));

export class Unicorn {
  constructor(f, scene, alt = false, raw = false) {
    this.f = f; this.scene = scene; this.face = 1; this.group = new THREE.Group(); scene.add(this.group);
    this.pivot = new THREE.Group(); this.group.add(this.pivot);
    const hue = c => { const k = C(c); if (alt) { const o = {}; k.getHSL(o); k.setHSL((o.h + .42) % 1, o.s, o.l * .92); } return k; }; this.hue = hue;
    this.U = { uFlash: { value: 0 }, uFrost: { value: 0 }, uDis: { value: 0 }, uTime: { value: 0 }, uRim: { value: f.metal ? .55 : 1.0 }, uGray: { value: 0 }, uRimC: { value: C(f.accent).lerp(C('#fff'), .25) }, uDisC: { value: C(f.accent) }, uFrostC: { value: C('#7fd8ff') } };
    const phys = physical;
    const fur = phys({ color: hue(f.fur), roughness: .7, sheen: f.metal ? 0 : .8, sheenRoughness: .45, sheenColor: C(f.light), clearcoat: f.id === 'huf9000' ? .6 : 0, clearcoatRoughness: .2 });
    patchFx(fur, this.U, { cL: { value: hue(f.light) }, cA: { value: hue(f.cA) }, cB: { value: hue(f.cB) }, cG: { value: hue(f.cG) }, uGlow: { value: f.glow }, uMetal: { value: f.metal || 0 }, uRough: { value: f.rough || .74 }, pA: { value: f.patA }, pB: { value: f.patB } }, !!rigs.get(f.id));
    const rig = this.rig = rigs.get(f.id), bind = this.bind = rig ? rig.bind : BIND;
    const mesh = this.mesh = new THREE.SkinnedMesh(buildBody(f), fur); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const rg = mesh.geometry.userData.rng; if (rg) { const G = mesh.geometry, low = () => G.setDrawRange(...rg.low), main = () => G.setDrawRange(...rg.main); mesh.onBeforeShadow = low; mesh.onAfterShadow = main; mesh.onBeforeRender = (r, s, c) => { if (!c.layers.isEnabled(1)) low(); }; mesh.onAfterRender = main; }
    this.bones = {}; this.bv = {}; for (const b in bind) this.bv[b] = V(...bind[b]); for (const S of 'RL') bind['lid' + S] = [.247, 1.948, S === 'R' ? .061 : -.061], this.bv['lid' + S] = V(...bind['lid' + S]);
    const list = [...(rig ? rig.names : BONES), 'lidR', 'lidL'].map(b => { const o = new THREE.Bone(); o.position.set(...bind[b]); this.bones[b] = o; this.pivot.add(o); return o; });
    this.pivot.add(mesh); this.group.updateMatrixWorld(true); this.skel = new THREE.Skeleton(list); this.list = list; mesh.bind(this.skel, new THREE.Matrix4());
    const std = (o) => patchFx(phys(o), this.U);
    const add = (bone, g, mat, p, dir) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(p[0] - bind[bone][0], p[1] - bind[bone][1], p[2] - bind[bone][2]); if (dir) m.quaternion.setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); this.bones[bone].add(m); return m; };
    // Horn
    this.hornMat = std({ color: hue(f.horn), emissive: hue(f.horn), emissiveIntensity: .55, roughness: .16, metalness: .25, iridescence: 1, iridescenceIOR: 1.7, clearcoat: 1 });
    this.horn = add('head', hornGeo(), this.hornMat, [.215, 2.005, 0], [.60, .80, 0]);
    this.hornTip = new THREE.Object3D(); this.hornTip.position.y = .5; this.horn.add(this.hornTip);
    this.mouth = new THREE.Object3D(); this.mouth.position.set(.46 - BIND.head[0], 1.785 - BIND.head[1], 0); this.bones.head.add(this.mouth);
    // Hufe
    const hm = std({ color: hue(f.hoof), roughness: .22, metalness: .35, clearcoat: 1, clearcoatRoughness: .1 }), shoe = std({ color: '#cfd6e0', roughness: .2, metalness: 1, emissive: C(f.accent), emissiveIntensity: .25 });
    const shoeG = new THREE.TorusGeometry(.062, .011, 8, 24, 5); shoeG.rotateX(Math.PI / 2);
    this.tips = {};
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      const hf = add('ft' + S, HOOFG, hm, [0, .0, .165 * s]); hf.add(new THREE.Mesh(shoeG, shoe));
      const w = [.032, 1.045, .578 * s], d = [-.04, .62, -.42 * s], hh = add('hn' + S, HOOFG, hm, [w[0] - d[0] * .13 + .003, w[1] - d[1] * .14, w[2] - d[2] * .14], d); hh.scale.set(.92, 1, .92); hh.add(new THREE.Mesh(shoeG, shoe));
      const t = new THREE.Object3D(); hh.add(t); this.tips['h' + S] = t; const t2 = new THREE.Object3D(); hf.add(t2); this.tips['f' + S] = t2;
    }
    this.tips.horn = this.hornTip;
    // Augen
    this.lids = [];
    if (f.visor && !rig) {
      const vg = new THREE.TorusGeometry(.099, .024, 10, 40, 3.5); const vm = std({ color: '#041018', emissive: hue(f.eye), emissiveIntensity: 3.2, roughness: .1 });
      const v = add('head', vg, vm, [.165, 1.95, 0]); v.rotation.set(Math.PI / 2, 0, -1.75); v.scale.set(1.0, 1.02, 1.15);
    } else {
      const gt = f.visor && glowEye('#' + hue(f.eye).getHexString()), em = gt ? std({ map: gt, emissiveMap: gt, emissive: '#fff', emissiveIntensity: 2.6, roughness: .05, clearcoat: 1 }) : std({ map: eyeTex('#' + hue(f.eye).getHexString()), roughness: .06, clearcoat: 1, emissive: hue(f.eye), emissiveIntensity: .12 }), lm = gt ? std({ color: '#cfd8e2', metalness: .85, roughness: .28 }) : std({ color: hue(f.fur).multiplyScalar(.5).lerp(hue(f.accent), .45), roughness: .6 });
      const lidG = new THREE.SphereGeometry(.0535, 24, 12, 0, 6.3, 0, 1.3);
      for (const s of [1, -1]) {
        const e = add('head', new THREE.SphereGeometry(.049, 28, 20), em, [.247, 1.948, .061 * s]); 
        // Textur-Mitte (u=.5) zeigt nach +x der Kugel -> auf Blickrichtung drehen
        e.rotation.y = s > 0 ? -.98 : .98; e.userData.eye = 1;
        add('lid' + (s > 0 ? 'R' : 'L'), lidG, lm, [.247, 1.948, .061 * s]); this.lids.push(s);
      }
    }
    this.extras(std, add, hue); this.group.updateMatrixWorld(true); if (!raw) this.bakeParts();
    this.makeHair(hue);
    this.mood = { ang: .5, pain: 0, grin: 0 }; this.want = { ang: .5, pain: 0, grin: 0 }; this.flex = { bR: 0, bL: 0, sR: 0, sL: 0 }; this.earS = { a: 0, v: 0, x: 0 };
    this.pose = null; this.hipQ = Q(); this.chQ = Q(); this.jawO = 0; this.blink = 0; this.anger = 1;
    const H = this.group.scale; H.setScalar(f.height); this.scale = f.height;
  }
  // Alle starren Teile (Horn, Hufe, Nieten, Schmuck, Lider) zu einem einzigen gehaeuteten Netz verschmelzen: ein Zeichenaufruf statt ueber sechzig
  bakeParts() {
    const sets = { teile: null, augen: null }, mk = () => ({ p: [], n: [], c: [], e: [], m: [], s: [], uv: [], i: [], mat: null }), v = V(), nm = new THREE.Matrix3(), loc = [], gone = [];
    this.list.forEach((b, bi) => b.traverse(o => {
      if (!o.isMesh) return; const M = o.material; if (M.transparent) { loc.push(['keep', b, o]); return; }
      const k = o.userData.eye ? 'augen' : 'teile', S = sets[k] || (sets[k] = mk()), g = o.geometry, base = S.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, flip = o.matrixWorld.determinant() < 0; S.mat = M; nm.getNormalMatrix(o.matrixWorld);
      const ei = M.emissiveIntensity ?? 1; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); S.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); S.n.push(v.x, v.y, v.z); S.c.push(M.color.r, M.color.g, M.color.b); S.e.push(M.emissive.r * ei, M.emissive.g * ei, M.emissive.b * ei); S.m.push(M.roughness, M.metalness, M.clearcoat || 0, M.iridescence || 0); S.s.push(bi, 0, 0, 0); if (k === 'augen') S.uv.push(U.getX(i), U.getY(i)); }
      const I = g.index ? g.index.array : null, n = I ? I.length : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I[i] : i, c = I ? I[i + 1] : i + 1, d = I ? I[i + 2] : i + 2; flip ? S.i.push(base + a, base + d, base + c) : S.i.push(base + a, base + c, base + d); if (M.side === 2) { S.i.push(base + a, base + d, base + c); } }
      for (const c of o.children) if (!c.isMesh) loc.push(['tip', b, o, c]); gone.push([b, o]);
    }));
    const moved = new Map(); for (const [kind, b, o, c] of loc) { if (kind === 'keep') { b.attach(o); continue; } let h = moved.get(o); if (!h) { h = new THREE.Object3D(); b.add(h); o.matrixWorld.decompose(h.position, h.quaternion, h.scale); b.worldToLocal(h.position); moved.set(o, h); } h.add(c); }
    if (moved.has(this.horn)) this.horn = moved.get(this.horn); for (const [, o] of gone) { o.removeFromParent(); }
    for (const k in sets) { const S = sets[k]; if (!S) continue; const G = new THREE.BufferGeometry(), F = (n, a, z) => G.setAttribute(n, new THREE.Float32BufferAttribute(a, z)); F('position', S.p, 3); F('normal', S.n, 3); const w = new Float32Array(S.s.length); for (let i = 0; i < w.length; i += 4) w[i] = 1; G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S.s, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); G.setIndex(S.i);
      let mat = S.mat; if (k === 'augen') F('uv', S.uv, 2); else { F('aC', S.c, 3); F('aE', S.e, 3); F('aM', S.m, 4); mat = patchParts(physical({ color: '#fff', clearcoat: 1, clearcoatRoughness: .12, iridescence: 1, iridescenceIOR: 1.7 }), this.U); }
      const m = new THREE.SkinnedMesh(G, mat); m.castShadow = k !== 'augen'; m.receiveShadow = true; m.frustumCulled = false; this.pivot.add(m); m.bind(this.skel, new THREE.Matrix4()); this[k] = m; }
  }
  extras(std, add, hue) {
    const f = this.f, T = THREE;
    if (f.id === 'foucorn') {
      const g = std({ color: '#191420', roughness: .2, metalness: .7 }), gl = new T.MeshPhysicalMaterial({ color: '#dfe8ff', transparent: true, opacity: .22, roughness: .02, metalness: .2, envMapIntensity: 2.5 });
      for (const s of [1, -1]) { const r = add('head', new T.TorusGeometry(.062, .0075, 10, 36), g, [.283, 1.95, .098 * s]); r.rotation.y = s > 0 ? .55 : Math.PI - .55; const q = new T.Mesh(new T.CircleGeometry(.06, 28), gl); r.add(q);
        add('head', new T.CylinderGeometry(.005, .005, .15), g, [.165, 1.968, .115 * s], [-1, .1, -.18 * s]); }
      add('head', new T.CylinderGeometry(.006, .006, .1), g, [.318, 1.962, 0], [0, 0, 1]);
    }
    if (f.id === 'ruediger') {
      const g = std({ color: '#07070a', roughness: .06, metalness: .6, clearcoat: 1 });
      for (const s of [1, -1]) { const sh = new T.Shape(); sh.moveTo(-.062, .03); sh.lineTo(.062, .034); sh.quadraticCurveTo(.066, -.04, .0, -.044); sh.quadraticCurveTo(-.055, -.04, -.062, .03); const r = add('head', new T.ExtrudeGeometry(sh, { depth: .008, bevelSize: .004, bevelThickness: .004 }), g, [.286, 1.955, .096 * s]); r.rotation.y = s > 0 ? .62 : Math.PI - .62; add('head', new T.BoxGeometry(.16, .014, .008), g, [.16, 1.975, .112 * s]); }
      add('head', new T.CylinderGeometry(.008, .008, .11), g, [.318, 1.975, 0], [0, 0, 1]);
      const t = std({ color: '#d11a2a', roughness: .35, sheen: 1 }), sh = new T.Shape(); sh.moveTo(-.022, 0); sh.lineTo(.022, 0); sh.lineTo(.045, -.30); sh.lineTo(0, -.355); sh.lineTo(-.045, -.30);
      const tie = add('chest', new T.ExtrudeGeometry(sh, { depth: .01, bevelSize: .005, bevelThickness: .005 }), t, [.150, 1.60, 0]); tie.rotation.set(0, Math.PI / 2, 0); tie.rotation.order = 'YXZ'; tie.rotation.x = -.13; add('chest', new T.SphereGeometry(.03, 14, 10), t, [.145, 1.6, 0]);
      const w = add('faL', new T.TorusGeometry(.052, .012, 8, 24), std({ color: '#ffd45a', metalness: 1, roughness: .15 }), [.012, 1.10, -.54], [0, .8, .6]); w.rotateX(Math.PI / 2);
    }
    if (f.id === 'mooswilda') {
      const wood = std({ color: '#4a3524', roughness: .9 }), cap = std({ color: '#ff5a3c', roughness: .4, emissive: '#ff3a1a', emissiveIntensity: .35 }), gl = std({ color: '#baff9a', emissive: '#8dff6a', emissiveIntensity: 2.4 }), leaf = std({ color: '#5fae3f', roughness: .6, side: 2 });
      for (const s of [1, -1]) {
        const c = new T.CatmullRomCurve3([V(0, 0, 0), V(-.05, .13, .07 * s), V(-.03, .27, .11 * s), V(-.12, .40, .20 * s)]), a = add('head', new T.TubeGeometry(c, 16, .015, 7), wood, [.11, 2.01, .045 * s]);
        for (const [t, l, dx] of [[.35, .13, .5], [.62, .15, -.6], [.82, .1, .6]]) { const p = c.getPoint(t), b = new T.Mesh(new T.ConeGeometry(.011, l, 6), wood); b.position.copy(p).add(V(dx * l * .4, l * .35, .03 * s)); b.rotation.z = -dx * 1.1; a.add(b); const o = new T.Mesh(new T.SphereGeometry(.016, 10, 8), gl); o.position.copy(p).add(V(dx * l * .85, l * .75, .05 * s)); a.add(o); const lf = new T.Mesh(new T.SphereGeometry(.035, 10, 6), leaf); lf.scale.set(1, .18, .55); lf.position.copy(p); lf.rotation.set(t * 5, t * 9, t * 3); a.add(lf); }
      }
      for (const [b, p, r] of [['uaR', [-.03, 1.61, .29], .055], ['uaR', [.05, 1.60, .32], .034], ['uaL', [.0, 1.61, -.29], .05], ['uaL', [-.06, 1.6, -.25], .032], ['chest', [-.15, 1.55, .06], .06], ['chest', [-.17, 1.46, -.05], .042]]) { const st = add(b, new T.CylinderGeometry(r * .28, r * .36, r * 1.5, 8), std({ color: '#f3e6cf', roughness: .7 }), p); const m = new T.Mesh(new T.SphereGeometry(r, 18, 10, 0, 6.3, 0, 1.6), cap); m.position.y = r * .5; m.scale.y = .8; st.add(m); for (let i = 0; i < 5; i++) { const d = new T.Mesh(new T.SphereGeometry(r * .15, 6, 5), gl); d.position.setFromSphericalCoords(r, .3 + (i % 3) * .4, i * 1.4); m.add(d); } }
    }
    if (f.id === 'kropotkina') {
      const g = std({ color: '#e8ebf2', metalness: 1, roughness: .18 }), sp = new T.ConeGeometry(.013, .045, 8);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const p = [-.03 - i * .002, 1.615 - i * .016, (.105 + i * .042) * s]; add(this.rig ? 'clav' + (s > 0 ? 'R' : 'L') : 'chest', sp, g, [p[0], p[1] + (this.rig ? .060 : .045), p[2]], [0, 1, .35 * s]); }
      if (this.rig) { const st = new T.OctahedronGeometry(.0125, 0); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; if (Math.cos(a) > .985) continue; const q = add('hips', st, g, [Math.cos(a) * .141 - .004, 1.062, Math.sin(a) * .160]); q.rotation.y = -a; q.scale.set(.6, 1, 1); } const bk = add('hips', new T.TorusGeometry(.026, .0065, 8, 4), g, [.142, 1.062, 0]); bk.rotation.set(0, Math.PI / 2, 0); bk.rotation.z = Math.PI / 4; }
      for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, ax = V(.05, -.2, .14 * s).normalize(), u = V(1, 0, 0).cross(ax).normalize(), w = ax.clone().cross(u), d = u.multiplyScalar(Math.cos(a)).add(w.multiplyScalar(Math.sin(a))); add('fa' + (s > 0 ? 'R' : 'L'), sp, g, [.006 + d.x * .058, 1.125 + d.y * .058, .52 * s + d.z * .058], d.toArray()); }
      for (const [x, y, s] of [[.095, 2.10, 1], [.092, 2.13, 1]]) add(this.rig ? 'earR' : 'head', new T.TorusGeometry(.014, .003, 6, 16), g, this.rig ? [x + .006, y - .01, .122] : [x, y, .112 * s]);
      const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .02 : .048; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const st = add('chest', new T.ExtrudeGeometry(star, { depth: .006, bevelEnabled: false }), std({ color: '#ff2e44', emissive: '#ff2e44', emissiveIntensity: .8 }), [-.175, 1.42, 0]); st.rotation.y = -Math.PI / 2;
    }
    if (f.id === 'fabulosa') {
      const g = std({ color: '#ffe27a', metalness: 1, roughness: .12, emissive: '#ffb52e', emissiveIntensity: .35 });
      const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .02 : .048; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const eg = new T.ExtrudeGeometry(star, { depth: .008, bevelSize: .003, bevelThickness: .003 });
      for (const s of [1, -1]) { const e = add('head', eg, g, [.10, 1.985, .125 * s]); e.scale.setScalar(.8); const p = add('ua' + (s > 0 ? 'R' : 'L'), eg, g, [.0, 1.60, .32 * s]); p.scale.setScalar(1.9); p.rotation.set(s > 0 ? -.7 : .7 + Math.PI, 0, 0); }
      const bk = add('hips', new T.TorusGeometry(.155, .016, 10, 48), g, [0, 1.06, 0]); bk.rotation.x = Math.PI / 2; bk.scale.set(...(this.rig ? [.90, 1.03, 1] : [.92, 1.1, 1]));
    }
    if (f.id === 'huf9000') {
      const g = std({ color: '#2a313b', metalness: .9, roughness: .25 }), n = std({ color: '#021', emissive: hue(f.cG), emissiveIntensity: 3 });
      for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L'; const p = add('ua' + S, new T.SphereGeometry(.118, 28, 14, 0, 6.3, 0, 1.45), std({ color: hue('#e9eef5'), metalness: .8, roughness: .22, clearcoat: 1 }), [0, 1.535, .272 * s], [0, 1, .75 * s]); const r = new T.Mesh(new T.TorusGeometry(.117, .006, 8, 40), n); r.rotation.x = Math.PI / 2; r.position.y = .015; p.add(r);
        const e = add('chest', new T.CylinderGeometry(.04, .055, .2, 16), g, [-.19, 1.5, .1 * s], [-.45, 1, .1 * s]); const q = new T.Mesh(new T.CylinderGeometry(.03, .03, .01, 16), n); q.position.y = .101; e.add(q); }
    }
  }
  makeHair(hue) {
    const f = this.f, L = [], rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const lock = (bone, p, d, len, w, col, tip, o = {}) => L.push({ bone, p: V(...p).sub(V(...BIND[bone])), d: V(...d).normalize(), len, w, c0: hue(col), c1: hue(tip), stiff: .22, grav: .0022, flat: 1.7, n: 6, ...o });
    const MC = f.maneC, crest = t => [lerp(.17, -.115, t), lerp(2.035, 1.62, t ** 1.25)];
    if (f.mane === 'flow') for (let i = 0; i < 58; i++) { const t = i / 57, [x, y] = crest(t), s = (i % 3 - 1), c = MC[Math.floor(t * .999 * MC.length)]; lock(t < .45 ? 'head' : 'neck', [x, y - .012, s * .028], [-.75 + (t < .12 ? .5 : 0), .75 - t * .7, s * .55 + (rnd() - .5) * .5], .32 + rnd() * .24, .021 + rnd() * .011, c, MC[(Math.floor(t * .999 * MC.length) + 1) % MC.length], { stiff: .13, grav: .0032 }); }
    if (f.mane === 'mohawk') for (let i = 0; i < 26; i++) { const t = i / 25, [x, y] = crest(t); lock(t < .45 ? 'head' : 'neck', [x, y - .02, (i % 2 - .5) * .022], [-.25 - t * .75, 1 - t * .55, (i % 2 - .5) * .22], .27 + Math.sin(t * 3) * .1 + rnd() * .04, .03, MC[0], '#ffd23b', { stiff: .62, grav: .0004, flat: 1.3 }); }
    if (f.mane === 'slick') for (let i = 0; i < 26; i++) { const t = i / 25, [x, y] = crest(t * .9), s = i % 4 - 1.5; lock(t < .5 ? 'head' : 'neck', [x, y - .015, s * .025], [-1, .42 - t * .5, s * .16], .30, .034, MC[0], MC[1], { stiff: .45, grav: .001, flat: 1.8 }); }
    if (f.mane === 'cable') for (let i = 0; i < 18; i++) { const t = i / 17, [x, y] = crest(t), s = i % 3 - 1; lock(t < .45 ? 'head' : 'neck', [x, y - .01, s * .035], [-.8, .6 - t * .7, s * .5], .42 + rnd() * .16, .0125, MC[i % 3], MC[(i + 1) % 3], { stiff: .16, grav: .003, flat: 1, cable: 1 }); }
    // Zoepfe: je drei Straenge teilen sich Physik und verflechten sich erst beim Zeichnen
    const zopf = (bone, p, d, len, w, turns, o = {}) => { for (let k = 0; k < 3; k++) lock(bone, p, d, len, w, MC[k % 2], k === 1 ? '#ff5cc8' : MC[1], { flat: 1.15, braid: [k * 2.0944, turns, w * 1.02], ...o }); };
    if (f.mane === 'zopf') {
      for (let i = 0; i < 10; i++) { const t = i / 9, [x, y] = crest(t * .98), s = i % 2 ? 1 : -1; zopf(t < .45 ? 'head' : 'neck', [x, y - .006, s * .022], [-.80, .50 - t * .55, s * .55], .40 + (i % 3) * .05, .0165, 3.4, { stiff: .15, grav: .0034 }); }
      for (let i = 0; i < 16; i++) { const t = i / 15, [x, y] = crest(t * .97); lock(t < .45 ? 'head' : 'neck', [x + .012, y - .014, (i % 2 - .5) * .03], [-.55, .8 - t * .5, (i % 2 - .5) * .9], .085 + rnd() * .03, .024, MC[i % 2], '#ff5cc8', { stiff: .6, grav: .0004, flat: 1.2 }); }
      for (let i = 0; i < 9; i++) { const t = .15 + i / 9 * .85, [x, y] = crest(t); lock(t < .45 ? 'head' : 'neck', [x, y - .01, (rnd() - .5) * .06], [-.9, .3, (rnd() - .5) * 1.4], .34 + rnd() * .22, .0055, '#ff4fc0', '#ff3d86', { stiff: .10, grav: .003, flat: 1 }); }
      for (let i = 0; i < 3; i++) zopf('hips', [-.165, 1.045 + (i === 1 ? .018 : -.008), (i - 1) * .026], [-1, .35, (i - 1) * .30], .80 + (i === 1 ? .10 : 0), .024, 5, { stiff: .07, grav: .0036, n: 8 });
    }
    if (f.mane === 'bald') for (let i = 0; i < 8; i++) { const t = .72 + i / 7 * .28, [x, y] = crest(t); lock('neck', [x, y, (i % 2 - .5) * .03], [-1, -.1, (i % 2 - .5) * .4], .13, .02, MC[0], MC[1], { stiff: .4 }); }
    const n = f.mane === 'cable' ? 9 : f.mane === 'zopf' ? 7 : 24; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = .025; lock('hips', [-.165, 1.045 + Math.sin(a) * r, Math.cos(a) * r], [-1, .35 + Math.sin(a) * .22, Math.cos(a) * .3], .72 + rnd() * .22, f.mane === 'cable' ? .014 : f.mane === 'zopf' ? .008 : .026, f.tailC[i % f.tailC.length], f.tailC[(i + 1) % f.tailC.length], { stiff: .07, grav: .0036, n: 8, flat: f.mane === 'cable' ? 1 : 1.5 }); }
    if (f.id === 'kropotkina') for (let i = 0; i < 2; i++) lock('chest', [-.13, 1.60, .05 * (i ? 1 : -1)], [-1, -.1, i ? .4 : -.2], .62 + i * .12, .05, '#e01330', '#15101a', { stiff: .06, grav: .0044, flat: 1.6, n: 8, thin: .16 });
    this.locks = L; const zz = f.mane === 'zopf', RING = zz ? 26 : 15, RAD = zz ? 6 : 8, H = L.length, W = 1 + Math.max(...L.map(l => l.n)); this.RING = RING; this.RAD = RAD; this.HW = W;
    // Knotenpunkte liegen in einer kleinen Datentextur; die Schlaeuche daraus formt der Vertex-Shader
    this.hx = new Float32Array(W * H * 4); this.ho = new Float32Array(W * H * 3); this.hr = new Float32Array(H * 6); this.ht = new THREE.DataTexture(this.hx, W, H, THREE.RGBAFormat, THREE.FloatType);
    const N = H * (RING + 1) * RAD, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2), hl = new Float32Array(N * 4), hb = new Float32Array(N * 4), idx = [], c = new THREE.Color();
    L.forEach((l, li) => { for (let i = 0; i <= RING; i++) for (let j = 0; j < RAD; j++) {
      const v = (li * (RING + 1) + i) * RAD + j, an = j / RAD * 6.2832, br = l.braid || [0, 0, 0]; pos.set([i / RING, Math.cos(an), Math.sin(an)], v * 3); c.copy(l.c0).lerp(l.c1, (i / RING) ** 1.5); col.set([c.r, c.g, c.b], v * 3); uv.set([an, i / RING + li], v * 2); hl.set([l.n, l.cable ? -l.w : l.w, l.flat, l.thin || 0], v * 4); hb.set([br[0], br[1], br[2], li], v * 4);
      if (i < RING) { const b = (li * (RING + 1) + i) * RAD + (j + 1) % RAD; idx.push(v, v + RAD, b, b, v + RAD, b + RAD); }
    } });
    const g = this.hairG = new THREE.BufferGeometry(); for (const [n, ar, k] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2], ['aHL', hl, 4], ['aHB', hb, 4]]) g.setAttribute(n, new THREE.BufferAttribute(ar, k)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setIndex(idx);
    const cable = f.mane === 'cable', m = physical({ vertexColors: true, roughness: cable ? .3 : .42, metalness: f.id === 'ruediger' ? .25 : 0, sheen: .6, sheenColor: C('#fff'), sheenRoughness: .3, emissive: cable ? '#ffffff' : '#000' });
    const HU = { uHT: { value: this.ht }, uHS: { value: f.height } }, geo = s => { Object.assign(s.uniforms, HU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HAIRV); };
    patchFx(m, this.U); const prev = m.onBeforeCompile; m.defines = { ...m.defines, USE_UV: '' };
    m.onBeforeCompile = s => { prev(s); geo(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 hP,hNv;hairV(hP,hNv);vec3 objectNormal=hNv;').replace('#include <begin_vertex>', 'vec3 transformed=hP;').replace('vBP=position;', 'vBP=vec3(aHB.w*.131+position.y*.02,position.x*.42,aHB.w*.073);');
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', cable ? 'totalEmissiveRadiance=vColor*(1.0+1.6*step(.8,fract(vUv.y*3.-uTime*1.5)));' : 'totalEmissiveRadiance=vColor*.10;')
      .replace('#include <normal_fragment_maps>', cable ? '' : 'float st=sin(vUv.x*3.+vn(vec3(vUv.x*2.,vUv.y*5.,1.))*5.)*.5+sin(vUv.x*8.+vUv.y*7.)*.3;diffuseColor.rgb*=.78+.36*st;normal=bump(normal,st*.0026);'); };
    m.customProgramCacheKey = () => 'hair' + cable;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { geo(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 hP,hNv;hairV(hP,hNv);vec3 transformed=hP;'); }; dm.customProgramCacheKey = () => 'hairdepth';
    this.hair = new THREE.Mesh(g, m); this.hair.customDepthMaterial = dm; this.hair.frustumCulled = false; this.hair.castShadow = true; this.scene.add(this.hair); this.hairReset = true; this.kk = 1;
  }
  // Pose in Koerperkoordinaten uebertragen; m=-1 spiegelt sie (Brust zeigt immer zur Kamera)
  toLocal(p, m, o) {
    const s3 = (d, a, k) => { d[0] = a[0]; d[1] = a[1]; d[2] = a[2] * k; }, e3 = (d, a) => { d[0] = a[0] * m; d[1] = a[1]; d[2] = a[2] * m; };
    s3(o.hip, p.hip, m); e3(o.hr, p.hr); e3(o.ch, p.ch); e3(o.hd, p.hd); const A = m > 0 ? 'R' : 'L', B = m > 0 ? 'L' : 'R'; s3(o.hR, p['h' + A], m); s3(o.hL, p['h' + B], m); s3(o.fR, p['f' + A], m); s3(o.fL, p['f' + B], m);
    o.pR = p['p' + A] || 0; o.pL = p['p' + B] || 0; o.tR = p['t' + A] || 0; o.tL = p['t' + B] || 0; o.jaw = p.jaw || 0; o.spin = p.spin || 0; return o;
  }
  // tv: 0 = blickt nach rechts, 1 = nach links; dazwischen dreht sich die Figur fluessig ueber die Kameraseite
  apply(pose) {
    const mkL = () => ({ hip: [0, 0, 0], hr: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], hR: [0, 0, 0], hL: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0], pR: 0, pL: 0, tR: 0, tL: 0, jaw: 0, spin: 0 }), T0 = this.tmp || (this.tmp = [mkL(), mkL()]);
    const tv = this.tv ?? (this.face > 0 ? 0 : 1); let p;
    if (tv <= 0) p = this.toLocal(pose, 1, T0[0]); else if (tv >= 1) p = this.toLocal(pose, -1, T0[0]); else { p = this.toLocal(pose, 1, T0[0]); const w = this.toLocal(pose, -1, T0[1]); for (const k in p) if (typeof p[k] === 'number') p[k] += (w[k] - p[k]) * tv; else for (let i = 0; i < 3; i++) p[k][i] += (w[k][i] - p[k][i]) * tv; }
    this.group.rotation.y = -Math.PI * clamp(tv);
    const B = this.bones, bv = this.bv, rg = this.rig, off = (a, b, q) => vc(bv[b]).sub(bv[a]).applyQuaternion(q);
    const hip = v3(...p.hip), hq = rot(p.hr[0], p.hr[1], p.hr[2], this.hipQ), cq = rot(p.ch[0], p.ch[1], p.ch[2], this.chQ).premultiply(hq);
    B.hips.position.copy(hip); B.hips.quaternion.copy(hq);
    const sq = q4().slerpQuaternions(hq, cq, rg ? .36 : .5); B.spine.position.copy(hip).add(off('hips', 'spine', hq)); B.spine.quaternion.copy(sq);
    if (rg) { const s2 = q4().slerpQuaternions(hq, cq, .74); B.spine2.position.copy(B.spine.position).add(off('spine', 'spine2', sq)); B.spine2.quaternion.copy(s2); B.chest.position.copy(B.spine2.position).add(off('spine2', 'chest', s2)); }
    else B.chest.position.copy(B.spine.position).add(off('spine', 'chest', sq)); B.chest.quaternion.copy(cq);
    const hdq = rot(p.hd[0], p.hd[1], p.hd[2], this.hdQ || (this.hdQ = Q())).premultiply(q4().slerpQuaternions(cq, q4(), .78)), nq = q4().slerpQuaternions(cq, hdq, rg ? .32 : .5);
    B.neck.position.copy(B.chest.position).add(off('chest', 'neck', cq)); B.neck.quaternion.copy(nq);
    if (rg) { const n2 = q4().slerpQuaternions(cq, hdq, .70); B.neck2.position.copy(B.neck.position).add(off('neck', 'neck2', nq)); B.neck2.quaternion.copy(n2); B.head.position.copy(B.neck2.position).add(off('neck2', 'head', n2)); }
    else B.head.position.copy(B.neck.position).add(off('neck', 'head', nq)); B.head.quaternion.copy(hdq);
    B.jaw.position.copy(B.head.position).add(off('head', 'jaw', hdq)); B.jaw.quaternion.copy(hdq).multiply(_q.setFromAxisAngle(v3(0, 0, 1), -p.jaw * (rg ? .40 : .55) - (rg ? this.mood.ang * .05 : 0)));
    const limb = (a, b, c, root, target, pole) => {
      const l1 = vc(bv[b]).sub(bv[a]), l2 = vc(bv[c]).sub(bv[b]), A = l1.length(), Bb = l2.length(), dir = vc(target).sub(root), D = clamp(dir.length(), .12, (A + Bb) * .998); dir.normalize();
      const pol = vc(pole).addScaledVector(dir, -pole.dot(dir)).normalize(), ca = clamp((A * A + D * D - Bb * Bb) / (2 * A * D), -1, 1), sa = Math.sqrt(1 - ca * ca), mid = vc(root).addScaledVector(dir, A * ca).addScaledVector(pol, A * sa), end = vc(root).addScaledVector(dir, D);
      const bdir = vc(bv[c]).sub(bv[a]).normalize(), bp = vc(l1).addScaledVector(bdir, -l1.dot(bdir)).normalize(), d1 = vc(mid).sub(root), d2 = vc(end).sub(mid);
      B[a].position.copy(root); B[a].quaternion.copy(basisQ(d1, pol, q4())).multiply(basisQ(l1, bp, q4()).invert());
      B[b].position.copy(mid); B[b].quaternion.copy(basisQ(d2, pol, q4())).multiply(basisQ(l2, bp, q4()).invert()); return end;
    };
    for (let si = 0; si < 2; si++) {
      const T = si ? 'L' : 'R', sg = si ? -1 : 1, h = si ? p.hL : p.hR, ft = si ? p.fL : p.fR, tg = v3(B.chest.position.x + h[0], B.chest.position.y + h[1], B.chest.position.z + h[2]); let sh;
      if (rg) { // Schluesselbein: Schulter schiebt sich dem Schlag hinterher
        const c0 = vc(B.chest.position).add(off('chest', 'clav' + T, cq)), d0 = off('clav' + T, 'ua' + T, cq), L = d0.length(), to = vc(tg).sub(c0), ex = clamp((to.length() - .28) / .5); to.normalize(); d0.normalize();
        const d1 = vc(d0).lerp(to, .10 + .24 * ex).normalize(); B['clav' + T].position.copy(c0); B['clav' + T].quaternion.setFromUnitVectors(d0, d1).multiply(cq); sh = vc(c0).addScaledVector(d1, L);
      } else sh = vc(B.chest.position).add(off('chest', 'ua' + T, cq));
      const e = limb('ua' + T, 'fa' + T, 'hn' + T, sh, tg, v3(-.55, -.62, .6 * sg).applyQuaternion(q4().slerp(cq, .6))), fa = B['fa' + T], hn = B['hn' + T];
      hn.position.copy(e); hn.quaternion.copy(fa.quaternion);
      if (rg) {
        const uq = B['ua' + T].quaternion, bd = vc(bv['fa' + T]).sub(bv['ua' + T]).normalize(), rf = B['clav' + T].quaternion, tU = B['uaT' + T], tF = B['faT' + T];
        tU.position.copy(sh); tU.quaternion.setFromUnitVectors(vc(bd).applyQuaternion(rf), vc(bd).applyQuaternion(uq)).multiply(rf).slerp(uq, .4);
        const ax = vc(bv['hn' + T]).sub(bv['fa' + T]).applyQuaternion(fa.quaternion).normalize(), tw = (si ? -p.tL : p.tR);
        tF.position.copy(fa.position).add(off('fa' + T, 'faT' + T, fa.quaternion)); tF.quaternion.setFromAxisAngle(ax, tw * .55).multiply(fa.quaternion); hn.quaternion.setFromAxisAngle(ax, tw).multiply(fa.quaternion); this.flex['b' + T] = clamp(1.55 - e.distanceTo(sh) / .36);
      }
      const hp = vc(hip).add(off('hips', 'th' + T, hq)), fq = rot(-sg * .18, si ? p.pL : p.pR, 0, q4()), b0 = bv['ft' + T], hock = v3(ft[0], ft[1], ft[2]).add(v3(b0.x, b0.y, b0.z - .165 * sg).applyQuaternion(fq));
      const e2 = limb('th' + T, 'sh' + T, 'ft' + T, hp, hock, v3(1, .12, .28 * sg).applyQuaternion(q4().slerp(hq, .5))); B['ft' + T].position.copy(e2); B['ft' + T].quaternion.copy(fq);
      if (rg) { const tq = B['th' + T].quaternion, bd = vc(bv['sh' + T]).sub(bv['th' + T]).normalize(), t2 = B['thT' + T]; t2.position.copy(hp); t2.quaternion.setFromUnitVectors(vc(bd).applyQuaternion(hq), vc(bd).applyQuaternion(tq)).multiply(hq).slerp(tq, .45); this.flex['s' + T] = clamp(1.5 - e2.distanceTo(hp) / .62); }
    }
    const sp = p.spin; this.pivot.rotation.z = -sp; this.pivot.position.set(hip.x, hip.y, 0).sub(v3(hip.x, hip.y, 0).applyAxisAngle(v3(0, 0, 1), -sp));
    if (rg) this.face3(B, hdq);
    const M = this.mood, vs = this.f.visor, bl = Math.min(1, this.blink + (rg ? M.pain * .55 + M.grin * .28 + M.ang * .16 : 0));
    for (const s of this.lids) { const b = B[s > 0 ? 'lidR' : 'lidL']; b.position.copy(B.head.position).add(off('head', s > 0 ? 'lidR' : 'lidL', hdq)); b.quaternion.copy(hdq).multiply(_q.setFromEuler(eul.set(s * ((vs ? -.42 : -.12) + bl * (vs ? 1.5 : 1.25)), 0, rg ? -.30 - .34 * M.ang + .5 * M.pain : -.40 * this.anger, 'YXZ'))); }
    this.group.updateMatrixWorld(true);
  }
  // Mimik, Muskeln, Ohren; k = vergangene Zeit in 60stel Sekunden
  face3(B, hdq) {
    const M = this.mood, W = this.want, t = this.U.uTime.value, D = this.rig.dict, I = this.mesh.morphTargetInfluences, F = this.flex, k = Math.min(3, this.fk ?? 1), a = 1 - Math.pow(.8, k); for (const n in W) M[n] += (W[n] - M[n]) * a;
    I[D.wut] = M.ang * 1.15; I[D.schmerz] = M.pain * 1.15; I[D.grinsen] = M.grin * 1.2; I[D.atmen] = .35 + .5 * Math.sin(t * (2.6 + M.ang * 2.4)) + M.ang * .2;
    I[D.bizepsR] = F.bR * 1.1; I[D.bizepsL] = F.bL * 1.1; I[D.schenkelR] = F.sR * 1.05; I[D.schenkelL] = F.sL * 1.05;
    const hx = B.head.position, e = this.earS; e.v += ((hx.x - e.x) * -14 - e.a * 26 * k - e.v * 7 * k) / 60; e.a = clamp(e.a + e.v / 20 * k, -.6, .6); e.x = hx.x; const tw = Math.max(0, Math.sin(t * .9 + 1) - .965) * 9;
    for (let i = 0; i < 2; i++) { const n = i ? 'earL' : 'earR', sg = i ? -1 : 1, b = B[n]; b.position.copy(hx).add(vc(this.bv[n]).sub(this.bv.head).applyQuaternion(hdq)); b.quaternion.copy(hdq).multiply(_q.setFromEuler(eul.set(sg * (.10 + .20 * M.pain), -sg * .25 * M.ang, .12 + .6 * M.ang + .95 * M.pain - .15 * M.grin + e.a + (i ? 0 : tw), 'YZX'))); }
  }
  // Haarphysik: laeuft NACH apply() mit der fertigen Koerperhaltung dieses Bildes, k = vergangene Zeit in 60stel Sekunden (auch Bruchteile)
  hairStep(k = 1, wind = 0) {
    const X = this.hx, O = this.ho, mid = (a, b, w, r) => { const p = v3().setFromMatrixPosition(B[a].matrixWorld).lerp(v3().setFromMatrixPosition(B[b].matrixWorld), w); ct.push(p.x, p.y, p.z, r * sc); }, RT = this.hr, W = this.HW, sc = this.scale, tm = this.U.uTime.value, B = this.bones, ch = v3().setFromMatrixPosition(B.chest.matrixWorld), nk = v3().setFromMatrixPosition(B.neck.matrixWorld), hd = v3().setFromMatrixPosition(B.head.matrixWorld); hd.y += .05;
    const cs = [ch.x, ch.y, ch.z, .19 * sc, nk.x, nk.y, nk.z, .125 * sc, hd.x, hd.y, hd.z, .1 * sc], ct = [], ns = Math.max(1, Math.min(5, Math.ceil(k - .05))), kk = Math.max(.02, Math.min(k, 5) / ns), w1 = Math.sin(tm * 2.3), reset = this.hairReset;
    mid('hips', 'spine', .1, .145); mid('thR', 'shR', .3, .125); mid('thL', 'shL', .3, .125); mid('thR', 'shR', .8, .10); mid('thL', 'shL', .8, .10); // Schweif bleibt hinter dem Koerper
    for (let li = 0; li < this.locks.length; li++) {
      const l = this.locks[li], CO = l.bone === 'hips' ? ct : cs, i0 = CO === ct ? 2 : 1, e = B[l.bone].matrixWorld.elements, p = l.p, d = l.d, r = li * 6, n = l.n, seg = l.len * sc / n, iv = 1 / sc;
      const nx = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], ny = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], nz = e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14], ex = (e[0] * d.x + e[4] * d.y + e[8] * d.z) * iv, ey = (e[1] * d.x + e[5] * d.y + e[9] * d.z) * iv, ez = (e[2] * d.x + e[6] * d.y + e[10] * d.z) * iv;
      let ox = RT[r], oy = RT[r + 1], oz = RT[r + 2], fx = RT[r + 3], fy = RT[r + 4], fz = RT[r + 5];
      if (reset || Math.abs(nx - ox) + Math.abs(ny - oy) > 1.3) { for (let i = 0; i <= n; i++) { const a = (li * W + i) * 4, b = (li * W + i) * 3; X[a] = O[b] = nx + ex * seg * i; X[a + 1] = O[b + 1] = ny + ey * seg * i; X[a + 2] = O[b + 2] = nz + ez * seg * i; } ox = nx; oy = ny; oz = nz; fx = ex; fy = ey; fz = ez; }
      for (let s = 1; s <= ns; s++) {
        const u = s / ns, lk = s === 1 ? this.kk : kk, vm = Math.pow(.93, kk) * kk / lk, g = l.grav * kk * kk; let dx = fx + (ex - fx) * u, dy = fy + (ey - fy) * u, dz = fz + (ez - fz) * u, px = ox + (nx - ox) * u, py = oy + (ny - oy) * u, pz = oz + (nz - oz) * u; const a0 = li * W * 4, rx = px, rz = pz, hl = CO === ct ? Math.hypot(dx, dz) : 0, hx = dx / (hl || 1), hz = dz / (hl || 1); X[a0] = px; X[a0 + 1] = py; X[a0 + 2] = pz;
        for (let i = 1; i <= n; i++) {
          const a = (li * W + i) * 4, b = (li * W + i) * 3; let x = X[a], y = X[a + 1], z = X[a + 2]; const vx = (x - O[b]) * vm, vy = (y - O[b + 1]) * vm, vz = (z - O[b + 2]) * vm; O[b] = x; O[b + 1] = y; O[b + 2] = z;
          x += vx + wind * kk * kk * (.5 + .5 * Math.sin(tm * 3 + i * .7 + p.y * 9)); y += vy - g; z += vz + wind * kk * kk * .3 * w1;
          const st = 1 - Math.pow(1 - Math.min(.98, l.stiff * Math.pow(1 - (i - 1) / n, 1.4) + .004), kk); x += (px + dx * seg - x) * st; y += (py + dy * seg - y) * st; z += (pz + dz * seg - z) * st;
          if (i >= i0) for (let c = 0; c < CO.length; c += 4) { const qx = x - CO[c], qy = y - CO[c + 1], qz = z - CO[c + 2], dd = qx * qx + qy * qy + qz * qz, R = CO[c + 3]; if (dd < R * R && dd > 1e-9) { const m = R / Math.sqrt(dd); x = CO[c] + qx * m; y = CO[c + 1] + qy * m; z = CO[c + 2] + qz * m; } }
          if (hl > .4) { const q = (x - rx) * hx + (z - rz) * hz + .03; if (q < 0) { x -= hx * q * .6; z -= hz * q * .6; } } if (y < .02) y = .02; dx = x - px; dy = y - py; dz = z - pz; const L = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= L; dy *= L; dz *= L; px += dx * seg; py += dy * seg; pz += dz * seg; X[a] = px; X[a + 1] = py; X[a + 2] = pz;
        }
      }
      RT[r] = nx; RT[r + 1] = ny; RT[r + 2] = nz; RT[r + 3] = ex; RT[r + 4] = ey; RT[r + 5] = ez;
    }
    this.kk = kk; this.hairReset = false; this.ht.needsUpdate = true;
  }
  show(v) { this.group.visible = this.hair.visible = v; }
  dispose() { this.scene.remove(this.group, this.hair); this.hairG.dispose(); this.ht.dispose(); this.hair.material.dispose(); this.hair.customDepthMaterial.dispose(); for (const k of ['teile', 'augen']) if (this[k]) { this[k].geometry.dispose(); this[k].material.map?.dispose(); this[k].material.dispose(); } this.mesh.material.dispose(); this.skel.dispose(); }
}
// Fertige Figuren werden aufgehoben und wiederverwendet statt bei jedem Kampf neu gebaut
export function statueGeo(f) { const g = buildBody(f), rg = g.userData.rng; if (!rg) return g; const G = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) G.setAttribute(n, g.attributes[n]); G.setIndex(new THREE.BufferAttribute(g.index.array.slice(rg.mid[0], rg.mid[0] + rg.mid[1]), 1)); G.setAttribute('aReg', g.attributes.aReg); return G; }
const pool = new Map();
export function getUnicorn(f, scene, alt) { const k = f.id + (alt ? '2' : ''), L = pool.get(k) || []; pool.set(k, L); const u = L.pop() || new Unicorn(f, scene, alt); u.key = k; u.scene = scene; scene.add(u.group, u.hair); u.show(true); u.hairReset = true; return u; }
export function freeUnicorn(u) { const L = pool.get(u.key); u.scene.remove(u.group, u.hair); if (!L.includes(u)) L.push(u); }
