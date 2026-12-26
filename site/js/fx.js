// Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
// Partikel, Schweife, Ringe, Strahlen und Nachbearbeitung
import * as THREE from 'three';

const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
export const RAINBOW = ['#ff3b5c', '#ff8a2b', '#ffd93b', '#3ddc84', '#2bb8ff', '#8a5bff', '#ff5bd0'];
const colCache = {}; const col = c => colCache[c] || (colCache[c] = new THREE.Color(c));

class Particles {
  constructor(scene, N = 5000) {
    this.N = N; this.calm = false; this.live = []; this.free = Array.from({ length: N }, () => ({ l: 0 }));
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N * 3);
    for (const [n, a, k] of [['position', this.p, 3], ['aC', this.c, 4], ['aS', this.s, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(35048));
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uH: { value: 800 } },
      vertexShader: `attribute vec4 aC;attribute vec3 aS;varying vec4 vC;varying vec2 vS;uniform float uH;void main(){vC=aC;vS=aS.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aS.x<=0.?0.:clamp(aS.x*uH*projectionMatrix[1][1]*.5/-m.z,1.,420.);if(aS.x<=0.)gl_Position=vec4(9.);}`,
      fragmentShader: `varying vec4 vC;varying vec2 vS;void main(){vec2 u=gl_PointCoord*2.-1.;float k=floor(vS.x+.5),a=0.,add=1.;float c=cos(vS.y),s=sin(vS.y);u=mat2(c,-s,s,c)*u;float r=length(u);
        if(k<.5){a=exp(-r*r*4.5)*smoothstep(1.,.7,r);}
        else if(k<1.5){float g=.06/(abs(u.x)*abs(u.y)*9.+.05)*max(0.,1.-r);a=clamp(g,0.,1.6);}
        else if(k<2.5){vec2 q=vec2(u.x,u.y*(1.4+1.2*sin(vS.y*3.)));a=step(max(abs(q.x),abs(q.y)),.55);add=.15;}
        else if(k<3.5){vec2 q=vec2(u.x,-u.y+.25);q.y-=sqrt(abs(q.x))*.6;a=smoothstep(.62,.55,length(q*vec2(1.,1.05)));add=.45;}
        else if(k<4.5){a=exp(-abs(u.y)*14.)*smoothstep(1.,.0,abs(u.x))*1.5;}
        else {a=exp(-r*r*3.)*smoothstep(1.,.5,r)*.5;add=0.;}
        a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a*(add>.5?2.4:1.),a*(1.-add));}` });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 20; g.setDrawRange(0, 0); scene.add(this.o);
  }
  // o: x,y,z,n,c,sp,dir[x,y,z],spread,g,life,size,shape,drag,grow,floor
  emit(o) {
    const n = this.calm && o.n > 4 ? Math.ceil(o.n * .4) : o.n || 1;
    for (let k = 0; k < n; k++) {
      const q = this.free.pop(); if (!q) return; this.live.push(q); const c = col(Array.isArray(o.c) ? pick(o.c) : o.c || '#fff');
      const th = R(6.283), cz = R(-1, 1), sr = Math.sqrt(1 - cz * cz), sp = (o.sp || 0) * R(.3, 1), j = o.jit || 0, S = o.spread ?? 1, D = o.dir || [0, 0, 0];
      q.x = o.x + R(-j, j); q.y = o.y + R(-j, j); q.z = (o.z || 0) + R(-j, j) * .6;
      q.vx = Math.cos(th) * sr * sp * S + D[0] * R(.5, 1); q.vy = Math.sin(th) * sr * sp * S + D[1] * R(.5, 1); q.vz = cz * sp * S * .7 + D[2] * R(.5, 1);
      q.g = o.g || 0; q.L = q.l = (o.life || .6) * R(.6, 1.15); q.sz = (o.size || .1) * R(.6, 1.3); q.sh = o.shape || 0; q.dr = o.drag ?? .97; q.gr = o.grow || 0; q.a = o.a ?? 1; q.r = q.sh === 0 || q.sh === 3 ? 0 : R(6.28); q.vr = q.sh === 2 ? R(-9, 9) : q.sh === 1 ? R(-3, 3) : 0; if (this.calm) { q.a *= .55; q.vr *= .25; } q.cr = c.r; q.cg = c.g; q.cb = c.b; q.fl = o.floor ?? 0;
    }
  }
  update(dt) {
    const { p, c, s, live: d } = this, k = dt * 60; let n = 0;
    for (let i = 0; i < d.length;) {
      const q = d[i]; q.l -= dt; if (q.l <= 0) { this.free.push(q); const e = d.pop(); if (e !== q) d[i] = e; continue; }
      const f = q.dr === .97 ? Math.pow(.97, k) : Math.pow(q.dr, k); q.vx *= f; q.vy = q.vy * f - q.g * dt; q.vz *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt;
      if (q.y < q.fl + .02 && q.g > 0) { q.y = q.fl + .02; q.vy *= -.35; q.vx *= .7; q.vz *= .7; if (q.sh === 2) q.vr *= .5; }
      if (q.sh === 4) q.r = Math.atan2(q.vy, q.vx);
      const t = q.l / q.L, a = n * 3, b = n * 4; p[a] = q.x; p[a + 1] = q.y; p[a + 2] = q.z;
      c[b] = q.cr; c[b + 1] = q.cg; c[b + 2] = q.cb; c[b + 3] = Math.min(1, t * 2.2) * q.a; s[a] = q.sz * (1 + q.gr * (1 - t)); s[a + 1] = q.sh; s[a + 2] = q.r; n++; i++;
    }
    this.g.setDrawRange(0, n); this.o.visible = n > 0; if (n) for (const [m, z] of [['position', 3], ['aC', 4], ['aS', 3]]) { const A = this.g.attributes[m]; A.clearUpdateRanges(); A.addUpdateRange(0, n * z); A.needsUpdate = true; }
  }
  clear() { while (this.live.length) this.free.push(this.live.pop()); this.g.setDrawRange(0, 0); }
}

class Trail {
  constructor(scene) {
    this.n = 30; this.pts = []; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(this.n * 6); this.a = new Float32Array(this.n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 2)); const ix = []; for (let i = 0; i < this.n - 1; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } g.setIndex(ix);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, rb: { value: 0 } }, vertexShader: 'attribute vec2 aA;varying vec2 v;void main(){v=aA;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float rb;void main(){vec3 k=mix(c,.5+.5*cos(6.283*(v.y+vec3(0.,.67,.33))),rb);float e=pow(clamp(v.y,0.,1.),1.6);gl_FragColor=vec4((k*1.7+vec3(e*e*.9))*v.x*v.x*e,1.);}' });
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 15; scene.add(this.o);
  }
  push(a, b) { const q = this.pts.length >= this.n ? this.pts.pop() : [a.clone(), b.clone(), 1]; q[0].copy(a); q[1].copy(b); q[2] = 1; this.pts.unshift(q); }
  update(dt) {
    for (const q of this.pts) q[2] -= dt * 5.5; while (this.pts.length && this.pts[this.pts.length - 1][2] <= 0) this.pts.pop();
    this.o.visible = this.pts.length > 1; if (!this.o.visible) return;
    for (let i = 0; i < this.n; i++) { const q = this.pts[Math.min(i, this.pts.length - 1)], k = i * 6, al = i < this.pts.length ? Math.max(0, q[2]) : 0; q[0].toArray(this.p, k); q[1].toArray(this.p, k + 3); this.a.set([al, 0, al, 1], i * 4); }
    this.g.attributes.position.needsUpdate = this.g.attributes.aA.needsUpdate = true;
  }
}

export class FX {
  constructor(scene, camera, renderer, nl = 3) {
    this.scene = scene; this.cam = camera; this.r = renderer; this.P = new Particles(scene); this.P.o.layers.set(1); this.trails = [0, 1, 2, 3].map(() => new Trail(scene)); this.live = [];
    this.lights = Array.from({ length: nl }, () => { const l = new THREE.PointLight('#fff', 0, 9, 1.6); scene.add(l); return { l, t: 0, T: 1, I: 0 }; });
    this.shake = 0; this.shocks = [0, 1, 2].map(() => ({ t: 9, p: new THREE.Vector3(), s: 0 }));
    this.rings = []; this.ringG = new THREE.PlaneGeometry(2, 2);
    this.ringM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float t;void main(){float r=length(u),e=1.-pow(1.-t,3.);float w=.10*(1.-t)+.008;float a=smoothstep(w,0.,abs(r-e*.9))*(1.-t);a+=exp(-r*7.)*pow(1.-t,4.)*2.;gl_FragColor=vec4(c*a*1.5,1.);}' });
    this.flashC = new THREE.Color('#fff'); this.flashA = 0; this.gray = 0; this.grayT = 0; this.dark = 0; this.darkT = 0; this.ca = 0; this.zoom = 0; this.time = 0; this.pv = new THREE.Vector3();
  }
  // Ruhiger Modus: keine Blitze, kein Wackeln, keine Farbsaeume; Lichter, Ringe und Funken gedaempft
  get calm() { return this.P.calm; } set calm(v) { this.P.calm = v; }
  burst(x, y, c, o = {}) { this.P.emit({ x, y, z: o.z || .15, n: o.n || 22, c, sp: o.sp || 5, life: o.life || .55, size: o.size || .13, shape: o.shape ?? 1, g: o.g ?? 6, dir: o.dir, spread: o.spread, drag: o.drag ?? .94, jit: o.jit }); }
  // Ringe kommen aus einem Vorrat: neue Materialien mitten im Kampf wuerden Shader neu uebersetzen und ruckeln
  ring(x, y, c, s = 1.4, T = .4, flat = false, z = .2) { const o = this.rings.pop() || (() => { const m = new THREE.Mesh(this.ringG, this.ringM.clone()); m.renderOrder = 16; return m; })(), u = o.material.uniforms; u.c.value.set(c).multiplyScalar(this.calm ? .3 : 1); u.t.value = 0; o.position.set(x, y, z); o.rotation.x = flat ? -Math.PI / 2 : 0; o.scale.setScalar(s); this.scene.add(o); this.live.push({ t: 0, T, u: k => u.t.value = k, end: () => { this.scene.remove(o); this.rings.push(o); } }); }
  shock(x, y, s = 1) { const q = this.shocks.reduce((a, b) => a.t > b.t ? a : b); q.t = 0; q.s = s; q.p.set(x, y, 0); }
  light(x, y, c, I = 40, T = .35, z = 1.2) { const q = this.lights.reduce((a, b) => a.t < b.t ? a : b); q.l.color.set(c); q.l.position.set(x, y, z); q.t = q.T = T; q.I = this.calm ? I * .22 : I; return q; }
  flash(c, a = .5) { this.flashC.set(c); this.flashA = a; }
  tween(T, u, end) { const e = { t: 0, T, u, end }; this.live.push(e); return e; }
  update(dt, real) {
    this.time += real; this.P.update(dt); for (const t of this.trails) t.update(dt);
    for (const e of [...this.live]) { e.t += dt; e.u?.(Math.min(1, e.t / e.T), dt); if (e.t >= e.T) { this.live.splice(this.live.indexOf(e), 1); e.end?.(); } }
    for (const q of this.lights) { q.t = Math.max(0, q.t - dt); q.l.intensity = q.I * (q.t / q.T) ** 1.5; }
    this.shake *= Math.pow(.86, real * 60); this.flashA *= Math.pow(.84, real * 60); this.ca *= Math.pow(.88, real * 60); this.zoom *= Math.pow(.9, real * 60);
    this.gray += (this.grayT - this.gray) * Math.min(1, real * 8); this.dark += (this.darkT - this.dark) * Math.min(1, real * 9);
    for (const s of this.shocks) s.t += dt;
  }
  reset() { for (const e of this.live) e.end?.(); this.live = []; this.P.clear(); this.grayT = this.darkT = 0; for (const t of this.trails) t.pts = []; }
  // ---- Nachbearbeitung: ein Szenenbild mit Kantenglaettung, Leuchten ueber eine Kette halbierter Bilder, alles Weitere in einem Durchgang ----
  // glatt: Kanten im letzten Bildschritt glaetten statt mit MSAA (Handys)
  initPost(w, h, pr, q, glatt = false) {
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)), half = THREE.HalfFloatType, sm = glatt ? 0 : q >= 2 ? 4 : q === 1 ? 2 : 0;
    if (!this.fin) this.shaders();
    if (this.rt && this.rt.samples !== sm) { this.rt.dispose(); this.rt = null; }
    if (this.rt) this.rt.setSize(W, H); else this.rt = new THREE.WebGLRenderTarget(W, H, { type: half, samples: sm });
    const n = q >= 1 ? 5 : 3; while (this.mips.length > n) for (const t of this.mips.pop()) t.dispose();
    for (let i = 0; i < n; i++) { const f = 2 ** (i + (q >= 1 ? 1 : 2)), a = Math.max(2, Math.round(W / f)), b = Math.max(2, Math.round(H / f)); if (this.mips[i]) for (const t of this.mips[i]) t.setSize(a, b); else this.mips[i] = [0, 1].map(() => new THREE.WebGLRenderTarget(a, b, { type: half, depthBuffer: false })); }
    this.q = q; this.fin.uniforms.uAsp.value = w / h; this.fin.uniforms.uPx.value.set(glatt ? 1 / W : 0, 1 / H); this.P.m.uniforms.uH.value = H;
  }
  shaders() {
    const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v;' + f }), t = () => ({ value: null }); this.mips = [];
    this.scn = new THREE.Scene(); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.scn.add(this.tri);
    this.down = M({ a: t(), px: { value: new THREE.Vector2() }, th: { value: 0 } }, `uniform sampler2D a;uniform vec2 px;uniform float th;
      vec3 s(float x,float y){vec3 c=texture2D(a,v+px*vec2(x,y)).rgb;if(th>.5){c=(c.r+c.g+c.b<1e4)?min(c,vec3(16.)):vec3(0.);c*=smoothstep(.98,1.06,dot(c,vec3(.299,.587,.114)));}return c;}
      void main(){vec3 k=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+s(0.,0.)*.125+(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125;gl_FragColor=vec4(k,1.);}`);
    this.upM = M({ a: t(), b: t(), px: { value: new THREE.Vector2() } }, `uniform sampler2D a,b;uniform vec2 px;vec3 s(float x,float y){return texture2D(b,v+px*vec2(x,y)).rgb;}
      void main(){vec3 k=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))+4.*s(0.,0.))/16.;gl_FragColor=vec4(texture2D(a,v).rgb+k,1.);}`);
    this.fin = M({ tDiffuse: t(), tB: t(), uB: { value: .24 }, uT: { value: 0 }, uAsp: { value: 1 }, uShock: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uCA: { value: 0 }, uGray: { value: 0 }, uDark: { value: 0 }, uFl: { value: new THREE.Vector4() }, uZ: { value: 0 }, uPx: { value: new THREE.Vector2() } }, `uniform sampler2D tDiffuse,tB;uniform float uB,uT,uAsp,uCA,uGray,uDark,uZ;uniform vec4 uShock[3];uniform vec4 uFl;uniform vec2 uPx;
      float mx(vec3 c){return max(c.r,max(c.g,c.b));}vec3 T(vec2 p){vec3 c=min(textureLod(tDiffuse,p,0.).rgb,vec3(64.));return c/(1.+mx(c));}float L(vec3 c){return sqrt(dot(c,vec3(.3,.6,.1)));}
      vec3 aces(vec3 x){x*=.62;mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 u=v;for(int i=0;i<3;i++){vec4 s=uShock[i];if(s.w>0.){vec2 d=(v-s.xy)*vec2(uAsp,1.);float l=length(d),w=.07;float k=smoothstep(w,0.,abs(l-s.z))*s.w;u-=normalize(d+1e-5)/vec2(uAsp,1.)*k*.045;}}
        vec2 c=u-.5;float ca=(.0010+uCA*.010)*dot(c,c)*4.;vec3 k;
        if(uZ>.01){k=vec3(0.);float j=h(gl_FragCoord.xy+uT);for(int i=0;i<8;i++){float f=1.-uZ*.12*(float(i)+j)/8.;k+=vec3(texture2D(tDiffuse,.5+c*(f+ca)).r,texture2D(tDiffuse,.5+c*f).g,texture2D(tDiffuse,.5+c*(f-ca)).b);}k/=8.;}
        else if(uPx.x>0.&&uCA<.03){ // Kantenglaettung nach dem Prinzip von FXAA, gerechnet mit gestauchten Helligkeiten; Flaechen werden leicht nachgeschaerft
          vec3 m=T(u),n1=T(u-uPx),n2=T(u+vec2(uPx.x,-uPx.y)),n3=T(u+vec2(-uPx.x,uPx.y)),n4=T(u+uPx);float l=L(m),a=L(n1),b=L(n2),d=L(n3),e=L(n4),lo=min(l,min(min(a,b),min(d,e))),hi=max(l,max(max(a,b),max(d,e)));
          vec2 q=vec2(d+e-a-b,a+d-b-e);float g=smoothstep(.12,.4,(abs(q.x)+abs(q.y))/(hi-lo+1e-4)); // duenne Linien haben keine klare Richtung und bleiben, wie sie sind
          if(hi-lo>max(.035,hi*.09)&&g>0.){q=clamp(q/(min(abs(q.x),abs(q.y))+max((a+b+d+e)*.03125,.0078)),-8.,8.)*uPx;vec3 A=.5*(T(u-q/6.)+T(u+q/6.)),B=A*.5+.25*(T(u-q*.5)+T(u+q*.5));float s=L(B);m=mix(m,s<lo||s>hi?A:B,g);}
          else m=clamp(m+(m-.25*(n1+n2+n3+n4))*.3,min(m,min(min(n1,n2),min(n3,n4))),max(m,max(max(n1,n2),max(n3,n4))));
          k=m/max(1.-mx(m),.02);}
        else k=vec3(texture2D(tDiffuse,u+c*ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*ca).b);
        k+=texture2D(tB,u).rgb*uB;k*=1.-uDark*.5;k=mix(k,vec3(dot(k,vec3(.25,.65,.1)))*vec3(.92,.95,1.08),uGray);k+=uFl.rgb*uFl.a;
        k*=1.-.52*smoothstep(.35,1.05,length(c*vec2(1.1,1.15))*1.35);k=aces(k);
        k=mix(k,k*k*(3.-2.*k),.28);float l=dot(k,vec3(.3,.6,.1));k=mix(vec3(l),k,1.12);
        k=mix(12.92*k,1.055*pow(max(k,0.),vec3(1./2.4))-.055,step(.0031308,k));k+=(h(gl_FragCoord.xy*.7+fract(uT)*91.)-.5)*.028;gl_FragColor=vec4(k,1.);}`);
  }
  pass(m, target) { this.tri.material = m; this.r.setRenderTarget(target); this.r.render(this.scn, this.oc); }
  render() {
    const r = this.r, U = this.fin.uniforms, D = this.down.uniforms, B = this.upM.uniforms, m = this.mips, n = m.length;
    U.uT.value = this.time % 50; const ru = this.calm ? 0 : 1; U.uCA.value = this.ca * ru; U.uGray.value = this.gray; U.uDark.value = this.dark; U.uZ.value = this.zoom * ru; U.uFl.value.set(this.flashC.r, this.flashC.g, this.flashC.b, this.flashA * ru);
    this.shocks.forEach((s, i) => { const v = this.pv.copy(s.p).project(this.cam), T = .55; U.uShock.value[i].set(v.x * .5 + .5, v.y * .5 + .5, s.t * 1.5, s.t < T ? s.s * (1 - s.t / T) * ru : 0); });
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.autoClear = false;
    let src = this.rt; for (let i = 0; i < n; i++) { D.a.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); if (!i && this.q < 1) D.px.value.multiplyScalar(2); D.th.value = i ? 0 : 1; this.pass(this.down, m[i][0]); src = m[i][0]; }
    for (let i = n - 2; i >= 0; i--) { const lo = i === n - 2 ? m[n - 1][0] : m[i + 1][1]; B.a.value = m[i][0].texture; B.b.value = lo.texture; B.px.value.set(1 / lo.width, 1 / lo.height); this.pass(this.upM, m[i][1]); }
    U.tDiffuse.value = this.rt.texture; U.tB.value = m[0][1].texture; U.uB.value = n === 5 ? .24 : .36; this.pass(this.fin, null); r.autoClear = true; r.shadowMap.autoUpdate = sh;
  }
}
