# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,json;
from run import S
s=S(320,180,0);g=s.g
print(s.ev("""(async()=>{const F=__g.FIGHTERS,out={};let hairMax=0,nan=0,frames=0;__g.setMode('duel');__g.au.S.speech=false;
for(const [a,b] of [[0,1],[2,3],[4,5],[1,4],[3,5],[0,2]]){await __g.startMatch(F[a],F[b],'klippe');const G=__g.G;G.auto=1;G.lvl=1;G.onDone=g=>{g.round++;g.f.forEach(f=>f.wins=0);g.startRound()};
 const last=[{},{}];const V=G.f[0].u.group.position.constructor;const v=new V();
 for(let i=0;i<9000;i++){const pt=G.time;__g.update(1/120,false);frames++;G.f.forEach((f,k)=>{if(!f.u.group.visible)return;const L=last[k],u=f.u;
   for(const n of ['head','hnR','hnL','ftR','ftL','hips']){v.setFromMatrixPosition(u.bones[n].matrixWorld);const q=L[n];if(q){const d=Math.hypot(v.x-q[0],v.y-q[1],v.z-q[2]);if(!(d<9))nan++;if(d>.16){const key=n.slice(0,2)+' '+L.st+'>'+f.st+(f.mvn&&f.st=='atk'?':'+f.mvn:'')+(f.st=='spec'?':'+f.f.id+(f.spec?.k||'sup'):'')+' t'+f.t;const o=out[key]||(out[key]=[0,0]);o[0]++;o[1]=Math.max(o[1],+d.toFixed(2))}}L[n]=[v.x,v.y,v.z]}
   L.st=f.st;u.locks.forEach((l,li)=>{v.copy(l.p).applyMatrix4(u.bones[l.bone].matrixWorld);const e=li*u.HW*4;hairMax=Math.max(hairMax,Math.hypot(v.x-u.hx[e],v.y-u.hx[e+1],v.z-u.hx[e+2]))});})}
}
return {hairMax,nan,frames,n:Object.keys(out).length,top:Object.entries(out).sort((a,b)=>b[1][1]-a[1][1]).slice(0,45).map(x=>x[0]+' '+x[1])}})()"""))
s.close()
