# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Schreibt Anbauteile, Maehne und Bewegungen aus dem laufenden Spiel nach out/FIGUR_daten.json, daraus macht tools/komplett.py die .blend-Datei.
Aufruf: python3 test/dump.py [FIGUR ...]"""
import json,sys
from run import S,ROOT
JS="""(async()=>{const T=await import('three'),{Unicorn}=await import('./js/unicorn.js'),{POSE,MV,RIGMOVES,clonePose,idlePose,evalKeys,lerpTo,walkPose,dancePose}=await import('./js/anim.js');
const f=__g.FIGHTERS.find(f=>f.id==='FIGUR'),sc=new T.Scene(),u=new Unicorn(f,sc,false,true);u.group.scale.setScalar(1);sc.updateMatrixWorld(true);const parts=[],r5=x=>+x.toFixed(5); // raw: Anbauteile noch einzeln an ihren Knochen. Die Lider haengen im Blender-Skelett am Kopf
for(const [n,b] of Object.entries(u.bones))b.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,v=new T.Vector3(),P=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(r5(v.x),r5(v.y),r5(v.z))}const I=g.index?[...g.index.array]:[...Array(p.count).keys()];const c=o.material.color;parts.push({bone:n.startsWith('lid')?'head':n,p:P,i:I,c:[c.r,c.g,c.b],e:o.material.emissive?[o.material.emissive.r,o.material.emissive.g,o.material.emissive.b]:[0,0,0],m:o.material.metalness,r:o.material.roughness})});
// Maehne in Ruhelage. Im Spiel formt der Vertex-Shader (hairV in unicorn.js) die Schlaeuche aus den Knoten, hier dieselbe Rechnung zu Fuss
u.scale=1;u.hairReset=true;u.hairStep(-9,0);const G=u.hairG,A=G.attributes,N=(u.RING+1)*u.RAD,X=u.hx,W=u.HW,V=(...a)=>new T.Vector3(...a),kn=(i,l)=>V().fromArray(X,(l*W+i)*4),HP=[],mix=(p,w)=>V().addScaledVector(p[0],w[0]).addScaledVector(p[1],w[1]).addScaledVector(p[2],w[2]).addScaledVector(p[3],w[3]);
for(let v=0;v<A.position.count;v++){const t=A.position.getX(v),co=A.position.getY(v),si=A.position.getZ(v),n=A.aHL.getX(v),w=A.aHL.getY(v),flach=A.aHL.getZ(v),duenn=A.aHL.getW(v),l=A.aHB.getW(v),q=A.aHB.getZ(v),k=Math.min(n-1,Math.floor(t*n)),f=t*n-k,f2=f*f,f3=f2*f,p=[kn(Math.max(0,k-1),l),kn(k,l),kn(k+1,l),kn(Math.min(n,k+2),l)];
 const c=mix(p,[-.5*f3+f2-.5*f,1.5*f3-2.5*f2+1,-1.5*f3+2*f2+.5*f,.5*f3-.5*f2]),D=mix(p,[-1.5*f2+2*f-.5,4.5*f2-5*f,-4.5*f2+4*f+.5,1.5*f2-f]).add(V(1e-6,2e-6,0)).normalize(),a=D.clone().cross(V(0,0,1)).add(V(1e-6,1e-6,1e-6)).normalize(),s=a.clone().cross(D);
 let r=Math.abs(w);if(w>0)r*=Math.max(0,Math.sin(Math.min(1,t*.86+.14)*3.14159))**.7+(duenn>0&&t<.97?.4:0);if(q>0){const b=t*A.aHB.getY(v)*6.2832+A.aHB.getX(v),h=q*Math.min(1,(1-t)*6,.35+t*5);c.addScaledVector(a,Math.sin(b)*h).addScaledVector(s,Math.sin(b*2)*h*.62)}
 c.addScaledVector(a,co*r*flach).addScaledVector(s,si*r*(duenn>0?duenn:1));HP.push(r5(c.x),r5(c.y),r5(c.z))}
const hair={p:HP,i:[...G.index.array],c:[...A.color.array].map(x=>+x.toFixed(3)),bone:u.locks.map(l=>l.bone),N};
const R=RIGMOVES[f.id],acts={},snap=()=>u.rig.names.map(n=>{const b=u.bones[n];return[...b.position.toArray(),...b.quaternion.toArray()].map(r5)});
const morph=()=>Object.fromEntries(Object.entries(u.rig.dict).map(([k,i])=>[k,+u.mesh.morphTargetInfluences[i].toFixed(3)]));
const rec=(name,n,fn,w)=>{Object.assign(u.want,{ang:0,pain:0,grin:0},w);for(let i=0;i<30;i++){u.apply(fn(0))}const F=[];for(let t=0;t<=n;t++){u.U.uTime.value=t/60;u.apply(fn(t));F.push([snap(),morph()])}acts[name]=F};
const o=clonePose(R.stand);const nm={P1:'Schlag 1',P2:'Schlag 2',P3:'Schlag 3 Aufwaertshaken',K1:'Tritt 1',K2:'Tritt 2 Drehtritt',H:'Hornstoss',dK:'Fussfeger',dH:'Horn aufwaerts'};
rec('Stand',240,t=>idlePose(o,R.stand,R.idle,t/60,0),{ang:.5});
for(const k in nm)rec(nm[k],MV[k].dur,t=>evalKeys(o,R.stand,R[k]||MV[k].keys,t),{ang:1});
rec('Gehen',38,t=>walkPose(o,t*.165,1),{ang:.5});rec('Tanzen',74,t=>dancePose(o,t),{grin:.6});rec('Treffer oben',20,t=>lerpTo(o,R.stand,POSE.hitHi,Math.min(1,t/4)),{pain:1});rec('Sieg',60,t=>{lerpTo(o,R.stand,POSE.win,Math.min(1,t/14));o.hip[1]+=Math.sin(t*.12)*.02;return o},{grin:1});
return {names:u.rig.names,bind:u.rig.bind,parts,hair,acts}})()"""
s=S(320,200,0)
for f in sys.argv[1:] or ['kropotkina','fabulosa','foucorn','mooswilda','huf9000','ruediger']:
    d=s.ev(JS.replace('FIGUR',f))
    with open(f'{ROOT}/out/{f}_daten.json','w') as z: json.dump(d,z)
    print(f,len(d['parts']),'Teile,',len(d['hair']['bone']),'Straehnen,',len(d['acts']),'Bewegungen',s.err or '')
s.close()
