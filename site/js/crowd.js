// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Publikum: leichte Einhornkoerper in zwei gebackenen Posen (ruhig / Jubel), im Shader ueberblendet
import * as THREE from 'three';
import { buildBody, Unicorn, BIND, BONES, opt } from './unicorn.js';
import { POSE } from './anim.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const F = { id: 'publikum', name: '', bulk: .92, height: 1, fur: '#fff', light: '#fff', cA: '#fff', cB: '#fff', cG: '#fff', glow: 0, patA: 0, patB: 0, hoof: '#222', horn: '#fff', eye: '#222', accent: '#fff', accent2: '#fff', mane: 'bald', maneC: ['#fff', '#fff'], tailC: ['#fff'],
  paint(x, y, z, b) { const arm = /^(ua|fa)/.test(b), t = b === 'hips' || b === 'spine' || b === 'chest' || b === 'neck', leg = /^(th|sh|ft)/.test(b); return [(b === 'head' || b === 'jaw') ? x - .34 : -1, t || arm ? Math.min(y - 1.03, 1.64 - y, arm ? y - 1.20 : 1) : -1, t || leg ? Math.min(1.05 - y, y - .30) : -1, -1]; } };
const base = { ...POSE.stand, hr: [0, 0, 0], ch: [0, .02, 0], hd: [0, .05, 0], hip: [0, .96, 0], fR: [-.05, 0, .19], fL: [.05, 0, -.19] };
const POSES = [ // [ruhig, Jubel]
  [{ ...base, hR: [.24, -.10, .22], hL: [.26, -.06, -.20] }, { ...base, ch: [0, -.12, 0], hd: [0, -.3, 0], hR: [.06, .80, .36], hL: [.06, .82, -.36], jaw: 1.2 }],
  [{ ...base, hR: [.10, -.30, .34], hL: [.10, -.30, -.34], hd: [.25, .05, .08] }, { ...base, ch: [.25, -.08, .05], hd: [.1, -.25, 0], hR: [.12, .88, .22], hL: [.16, -.16, -.32], jaw: 1.3 }],
  [{ ...base, hR: [.34, .02, .38], hL: [.34, .02, -.38] }, { ...base, ch: [0, -.10, 0], hd: [0, -.22, 0], hR: [.10, .84, .46], hL: [.10, .84, -.46], jaw: 1 }],
];
const DEF = [{ scarf: 1 }, { hat: 1 }, { banner: 1, hat: 0 }];
let cache = null;

function build() {
  buildBody(F, opt.lite || opt.light ? .055 : .036); const tmp = new THREE.Scene(), u = new Unicorn(F, tmp, false, true), src = u.mesh.geometry;
  return DEF.map((d, vi) => {
    const P = [], N = [], B = [], W = [], G = [], X = [], I = []; // Bind-Punkte, Normalen, Knochen, Gewichte, Region, [Rolle, Streifen]
    const a = src.attributes; for (let i = 0; i < a.position.count; i++) { P.push(V(0, 0, 0).fromBufferAttribute(a.position, i)); N.push(V(0, 0, 0).fromBufferAttribute(a.normal, i)); B.push([0, 1, 2, 3].map(k => a.skinIndex.array[i * 4 + k])); W.push([0, 1, 2, 3].map(k => a.skinWeight.array[i * 4 + k])); G.push([0, 1, 2, 3].map(k => a.aReg.array[i * 4 + k])); X.push([0, 0]); }
    I.push(...src.index.array);
    const add = (geo, bone, role, pos, dir, stripe) => { const q = new THREE.Quaternion(); if (dir) q.setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); const n = P.length, ga = geo.attributes, bi = BONES.indexOf(bone); for (let i = 0; i < ga.position.count; i++) { const p = V(0, 0, 0).fromBufferAttribute(ga.position, i), l = p.clone(); P.push(p.applyQuaternion(q).add(V(...pos))); N.push(V(0, 0, 0).fromBufferAttribute(ga.normal, i).applyQuaternion(q)); B.push([bi, 0, 0, 0]); W.push([1, 0, 0, 0]); G.push([-1, -1, -1, -1]); X.push([role, stripe ? stripe(l) : 0]); } for (const k of geo.index ? geo.index.array : [...Array(ga.position.count).keys()]) I.push(n + k); };
    const T = THREE; add(new T.ConeGeometry(.036, .44, 7).translate(0, .22, 0), 'head', 1, [.205, 2.0, 0], [.6, .8, 0]);
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L'; add(new T.CylinderGeometry(.052, .078, .115, 10).translate(0, .055, 0), 'ft' + S, 5, [0, 0, .165 * s]); add(new T.CylinderGeometry(.05, .074, .115, 10).translate(0, .055, 0), 'hn' + S, 5, [.038, .945, .645 * s], [-.04, .62, -.42 * s]);
      add(new T.SphereGeometry(.043, 9, 7), 'head', 6, [.245, 1.945, .066 * s]); add(new T.SphereGeometry(.024, 7, 6), 'head', 5, [.268, 1.948, .090 * s]);
    }
    for (let i = 0; i < 9; i++) { const t = i / 8, x = .17 - .285 * t, y = 2.02 - .41 * t ** 1.25; for (const s of [1, -1]) add(new T.ConeGeometry(.052, .27, 6).scale(1, 1, .8).translate(0, .10, 0), t < .45 ? 'head' : 'neck', 2, [x, y, s * .03], [-.55 - t * .4, .75 - t * .8, s * .55]); }
    if (d.scarf) { const c = new T.TorusGeometry(.142, .047, 8, 18).rotateX(Math.PI / 2); add(c, 'chest', 3, [.045, 1.655, 0], [.25, 1, 0], l => Math.atan2(l.z, l.x) * .9); for (const [z, h, x] of [[.07, .36, .175], [-.01, .28, .185]]) add(new T.BoxGeometry(.028, h, .10, 1, 6, 1).translate(0, -h / 2, 0), 'chest', 3, [x, 1.63, z], null, l => l.y * 9); }
    if (d.hat) { add(new T.SphereGeometry(.125, 14, 8, 0, 6.284, 0, 1.6).scale(1.02, 1.0, .92), 'head', 4, [.085, 1.985, 0], [-.18, 1, 0], l => l.y * 14); add(new T.TorusGeometry(.120, .024, 7, 16).rotateX(Math.PI / 2).scale(1.02, 1, .94), 'head', 3, [.085, 1.995, 0], [-.18, 1, 0]); add(new T.IcosahedronGeometry(.055, 1), 'head', 3, [.06, 2.135, 0]); }
    const nB = P.length; let ban = null; if (d.banner) { ban = 14; for (let i = 0; i <= ban; i++) for (let e = 0; e < 2; e++) { P.push(V(0, 0, 0)); N.push(V(1, 0, 0)); B.push([0, 0, 0, 0]); W.push([1, 0, 0, 0]); G.push([-1, -1, -1, -1]); X.push([3, i * .9]); } for (let i = 0; i < ban; i++) { const q = nB + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const bake = pose => {
      u.apply(pose); const M = BONES.map(n => { const b = u.bones[n]; return { m: new T.Matrix4().compose(b.position, b.quaternion, V(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-BIND[n][0], -BIND[n][1], -BIND[n][2])), q: b.quaternion }; }), p = new Float32Array(P.length * 3), nn = new Float32Array(P.length * 3), t = V(0, 0, 0), r = V(0, 0, 0), tn = V(0, 0, 0);
      for (let i = 0; i < nB; i++) { r.set(0, 0, 0); tn.set(0, 0, 0); for (let k = 0; k < 4; k++) if (W[i][k] > 0) { r.addScaledVector(t.copy(P[i]).applyMatrix4(M[B[i][k]].m), W[i][k]); tn.addScaledVector(t.copy(N[i]).applyQuaternion(M[B[i][k]].q), W[i][k]); } r.toArray(p, i * 3); tn.normalize().toArray(nn, i * 3); }
      if (ban) { const h = s => V(.038, .96, .64 * s).applyMatrix4(M[BONES.indexOf('hn' + (s > 0 ? 'R' : 'L'))].m), A = h(1), C = h(-1); for (let i = 0; i <= ban; i++) for (const e of [0, 1]) { const f = i / ban, j = nB + i * 2 + e; r.lerpVectors(A, C, f * 1.24 - .12); r.y -= Math.sin(Math.min(1, Math.max(0, f)) * Math.PI) * .07 + (e ? .17 : -.01); r.x += .07; r.toArray(p, j * 3); nn[j * 3] = 1; } }
      return [p, nn];
    };
    const [p0, n0] = bake(POSES[vi][0]), [p1, n1] = bake(POSES[vi][1]), g = new T.BufferGeometry(); for (const [n, ar, k] of [['position', p0, 3], ['normal', n0, 3], ['aP1', p1, 3], ['aN1', n1, 3], ['aG', new Float32Array(G.flat()), 4], ['aX', new Float32Array(X.flat()), 2]]) g.setAttribute(n, new T.BufferAttribute(ar, k)); g.setIndex(I); return g;
  });
}
export function crowd(stage, n = 15, rows = 3, z0 = -6.15) {
  if (!cache) cache = build(); const T = THREE, C = c => new T.Color(c), fur = ['#e8e0ea', '#b98a66', '#8d7f9c', '#6b4b3a', '#d9c2a2', '#a9b7c9', '#c98fae', '#4d4658'], cloth = ['#c0182f', '#17141d', '#2c5f7a', '#d98a1f', '#3a7a4a', '#7a3f8f', '#d8d2c4', '#8a2a4a'], mane = ['#ff3b5c', '#ffb12b', '#38c878', '#2ba8ff', '#8a5bff', '#ff5bd0', '#e9e2d0', '#30262e'];
  const list = [0, 1, 2].map(() => []); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) list[(i * 2 + r + (Math.random() * 2 | 0)) % 3].push([((i + (r % 2) * .5) / (n - 1) * 2 - 1) * 12.2 + R(-.18, .18), r * .17, z0 - r * .82 + R(-.12, .12)]);
  const G = new T.Group(); cache.forEach((geo, v) => {
    const L = list[v], g = geo.clone(), k = L.length; for (const [nm, pal] of [['iF', fur], ['iS', cloth], ['iM', mane], ['iD', cloth]]) { const a = new Float32Array(k * 3); for (let i = 0; i < k; i++) C(pick(pal)).toArray(a, i * 3); g.setAttribute(nm, new T.InstancedBufferAttribute(a, 3)); }
    const m = new T.MeshStandardMaterial({ color: '#fff', roughness: .75, side: T.DoubleSide }); m.onBeforeCompile = s => {
      s.uniforms.uT = stage.t; s.uniforms.uY = stage.hype;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP1,aN1,iF,iS,iM,iD;attribute vec4 aG;attribute vec2 aX;varying vec3 vF,vS,vM,vD;varying vec4 vG;varying vec2 vX;uniform float uT,uY;float mixK(){float ph=float(gl_InstanceID)*2.399;return smoothstep(.0,1.,clamp((uY-.34)*2.6+.35*sin(uT*(1.1+fract(ph)*.7)+ph)-.12,0.,1.));}')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,aN1,mixK())+vec3(1e-5));')
        .replace('#include <begin_vertex>', 'float ph=float(gl_InstanceID)*2.399,mk=mixK();vec3 transformed=mix(position,aP1,mk);float b=abs(sin(uT*(3.1+fract(ph)*1.2)+ph));transformed.y+=b*(.02+.20*mk)*smoothstep(0.,.02,uY);transformed.z+=sin(uT*(1.6+fract(ph*1.7))+ph)*.045*position.y*(.4+mk);vF=iF;vS=iS;vM=iM;vD=iD;vG=aG;vX=aX;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF,vS,vM,vD;varying vec4 vG;varying vec2 vX;float gl0;')
        .replace('#include <color_fragment>', 'float ro=floor(vX.x+.5);vec4 aa=max(fwidth(vG),vec4(1e-4)),w=clamp(vG/aa+.5,0.,1.);vec3 c=vF;c=mix(c,min(vF*1.35+.1,vec3(1.)),w.x);c=mix(c,vS,w.y);c=mix(c,vec3(.035,.04,.065),w.z);gl0=0.;if(ro==1.){c=mix(vec3(1.,.85,.6),vM,.45);gl0=.55;}else if(ro==2.)c=vM;else if(ro==3.)c=mix(vD,vec3(.92,.88,.80),step(.5,fract(vX.y*.5)));else if(ro==4.)c=vD*.8;else if(ro==5.)c=vec3(.03);else if(ro==6.)c=vec3(.95);diffuseColor.rgb=c;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.07+gl0);');
    }; m.customProgramCacheKey = () => 'publikum';
    const I = new T.InstancedMesh(g, m, k), o = new T.Object3D(); L.forEach((p, i) => { o.position.set(...p); o.rotation.y = -Math.PI / 2 + p[0] * .035 + R(-.28, .28); o.scale.setScalar(R(.84, 1.02)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.frustumCulled = false; I.layers.set(1); G.add(I); // Ebene 1: nicht in der Bodenspiegelung
  }); return G;
}
