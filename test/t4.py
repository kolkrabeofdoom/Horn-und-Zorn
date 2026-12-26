# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
s=S(320,180,0)
# KI gegen KI: alle Paarungen, ohne Rendern
print(s.ev("""(async()=>{const F=__g.FIGHTERS,res={},err=[],rec=[];__g.setMode('duel');__g.au.S.speech=false;
await __g.startMatch(F[0],F[1],'klippe');__g.G.f[0].u.constructor.prototype.hairStep=()=>{};
const w=F.map(()=>0),n=F.map(()=>0);let T=[],combo=0,phases={};
for(let z=0;z<3;z++)for(let a=0;a<6;a++)for(let b=0;b<6;b++){if(a===b)continue;await __g.startMatch(F[a],F[b],'klippe');const G=__g.G;G.auto=1;G.lvl=1;let k=0,seen=new Set();const od=G.onDone;let fin=0;G.onDone=g=>{if(g.f[0].wins>=2||g.f[1].wins>=2){if(g.f[0].wins!==g.f[1].wins){fin=1;return}}g.round++;g.startRound()};
 try{while(!fin&&k<30000){G.stop=0;__g.update(1/60,false);k++;seen.add(G.phase);if([G.f[0].x,G.f[0].y,G.f[1].x,G.f[0].hp].some(v=>!isFinite(v)))throw Error('NaN');}}catch(e){err.push(F[a].id+'/'+F[b].id+': '+e.stack.slice(0,300));continue}
 if(!fin)err.push('haengt '+F[a].id+'/'+F[b].id+' '+G.phase+' '+G.f.map(f=>f.st));n[a]++;n[b]++;w[G.f[0].wins>G.f[1].wins?a:b]++;T.push(k/60/G.round);combo=Math.max(combo,G.f[0].maxCombo,G.f[1].maxCombo);seen.forEach(p=>phases[p]=(phases[p]||0)+1)}
return {err,rate:F.map((f,i)=>f.id+' '+w[i]+'/'+n[i]),sek:T.reduce((a,b)=>a+b,0)/T.length|0,min:Math.min(...T)|0,max:Math.max(...T)|0,combo,phases,live:__g.G.scene.children.length,mem:__g.renderer.info.memory}})()"""))
s.close()
