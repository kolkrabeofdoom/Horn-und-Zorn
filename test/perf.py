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
# Alle Angriffe aller Figuren je zweimal: Im Kampf darf kein einziger Shader neu uebersetzt werden, sonst stockt das Bild
s=S(200,112,0)
neu=s.ev("""(async()=>{const R=__g.renderer,o={};__g.setMode('two');for(let i=0;i<6;i++){await __g.startMatch(__g.FIGHTERS[i],__g.FIGHTERS[(i+1)%6],'klippe');const G=__g.G,[a,b]=G.f;G.phase='fight';for(let j=0;j<20;j++)__g.update(1/60,true);for(let w=0;w<2;w++)for(const k of ['n','f','d','x']){a.reset();b.reset();a.x=-1;b.x=1;const n=R.info.programs.length;k==='x'?(a.meter=100,a.super()):a.special(k);for(let j=0;j<200;j++)__g.update(1/60,j%14===0);const d=R.info.programs.length-n;if(d)o[a.f.id+' '+k]=(o[a.f.id+' '+k]||0)+d}}return o})()""")
print('Neue Shader in allen Angriffen:',neu or 'keine');s.close();sys.exit(bool(neu))
