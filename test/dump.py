# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,json;
from run import S
ROOT=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
s=S(320,200,0)
for n,ID in enumerate(['kropotkina','fabulosa','foucorn','mooswilda','huf9000','ruediger']):
  d=s.ev("""(async()=>{const T=await import('three'),{Unicorn}=await import('./js/unicorn.js'),{POSE,MV,RIGMOVES,clonePose,idlePose,evalKeys,lerpTo,walkPose,dancePose}=await import('./js/anim.js');
const f=__g.FIGHTERS[NN],sc=new T.Scene(),u=new Unicorn(f,sc);u.group.scale.setScalar(1);sc.updateMatrixWorld(true);const parts=[];
for(const [n,b] of Object.entries(u.bones))b.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry:o.geometry.clone(),p=g.attributes.position,v=new T.Vector3(),P=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(+v.x.toFixed(5),+v.y.toFixed(5),+v.z.toFixed(5))}const I=g.index?[...g.index.array]:[...Array(p.count).keys()];const c=o.material.color;parts.push({bone:n,p:P,i:I,c:[c.r,c.g,c.b],e:o.material.emissive?[o.material.emissive.r,o.material.emissive.g,o.material.emissive.b]:[0,0,0],m:o.material.metalness,r:o.material.roughness})});
u.scale=1;u.hairReset=true;u.hairStep(-9,0);u.hairMesh();const h=u.hairG,N=(u.RING+1)*u.RAD;const hair={p:[...h.attributes.position.array].map(x=>+x.toFixed(5)),i:[...h.index.array],c:[...h.attributes.color.array].map(x=>+x.toFixed(3)),bone:u.locks.map(l=>l.bone),N};
const R=RIGMOVES[f.id],acts={},snap=()=>u.rig.names.map(n=>{const b=u.bones[n];return[...b.position.toArray(),...b.quaternion.toArray()].map(x=>+x.toFixed(5))});
const morph=()=>Object.fromEntries(Object.entries(u.rig.dict).map(([k,i])=>[k,+u.mesh.morphTargetInfluences[i].toFixed(3)]));
const rec=(name,n,fn,w)=>{Object.assign(u.want,{ang:0,pain:0,grin:0},w);for(let i=0;i<30;i++){u.apply(fn(0))}const F=[];for(let t=0;t<=n;t++){u.U.uTime.value=t/60;u.apply(fn(t));F.push([snap(),morph()])}acts[name]=F};
const o=clonePose(R.stand);const nm={P1:'Schlag 1',P2:'Schlag 2',P3:'Schlag 3 Aufwaertshaken',K1:'Tritt 1',K2:'Tritt 2 Drehtritt',H:'Hornstoss',dK:'Fussfeger',dH:'Horn aufwaerts'};
rec('Stand',240,t=>idlePose(o,R.stand,R.idle,t/60,0),{ang:.5});
for(const k in nm)rec(nm[k],MV[k].dur,t=>evalKeys(o,R.stand,R[k]||MV[k].keys,t),{ang:1});
rec('Gehen',38,t=>walkPose(o,t*.165,1),{ang:.5});rec('Tanzen',74,t=>dancePose(o,t),{grin:.6});rec('Treffer oben',20,t=>lerpTo(o,R.stand,POSE.hitHi,Math.min(1,t/4)),{pain:1});rec('Sieg',60,t=>{lerpTo(o,R.stand,POSE.win,Math.min(1,t/14));o.hip[1]+=Math.sin(t*.12)*.02;return o},{grin:1});
return {names:u.rig.names,bind:u.rig.bind,parts,hair,acts}})()""".replace('NN',str(n)))
  json.dump(d,open(f'{ROOT}/out/{ID}_daten.json','w'));print(ID,len(d['parts']),len(d['acts']),s.err)
s.close()
