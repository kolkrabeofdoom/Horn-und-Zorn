# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time,json;
from run import S
s=S(1280,720,2);g=s.g
r={}
for st,a,b in [('strasse',0,3),('klippe',1,2),('server',4,5)]:
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.6);s.step(130)
    r[st]=s.ev("""(()=>{const R=__g.renderer,G=__g.G;R.info.autoReset=false;R.info.reset();__g.update(1/60,true);const i=R.info.render,o={calls:i.calls,tris:i.triangles,programs:R.info.programs.length};R.info.autoReset=true;
    G.phase='fight';const t=performance.now();for(let k=0;k<200;k++)__g.update(1/60,false);o.cpu=((performance.now()-t)/200).toFixed(2);return o})()""")
print(json.dumps(r,indent=1))
# Shader-Neuuebersetzung waehrend eines Kampfes zaehlen
print(s.ev("""(()=>{const gl=__g.renderer.getContext();let n=0,log=[];const o=gl.linkProgram.bind(gl);gl.linkProgram=p=>{n++;return o(p)};const G=__g.G;G.f[0].x=-.6;G.f[1].x=.6;G.f[1].hp=9e5;
const run=(name,f,k)=>{const n0=n;f();for(let i=0;i<k;i++)__g.update(1/60,i%3==0);log.push(name+': '+(n-n0))};
for(const m of ['P1','P1','P1','K1'])run(m,()=>{G.f[1].set('free');G.f[1].x=G.f[0].x+1;G.f[0].go(m)},40);
for(const k of ['n','f','d','n'])run('spec '+k,()=>{G.f[0].set('free');G.f[0].cd=0;G.f[0].special(k)},120);return log})()"""))
s.close()
