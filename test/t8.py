# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,subprocess;
from run import S
s=S(560,400,1);s.ev("document.querySelector('#hud').style.display='none'")
s.ev("__g.setMode('two');__g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[1],'klippe')");s.g.wait_for_function("__g.screen=='fight'",timeout=60000)
out=[]
def shot(n):fn=f'/tmp/q_{len(out)}.png';s.shot(fn);out.append(fn)
def reset(x=2.2): s.ev("(()=>{const G=__g.G;G.startRound();G.phase='fight';G.timer=9e9;G.f[0].x=-.4;G.f[1].x=%f})()"%x);s.step(25,False)
for mv,ts in [('P1',(2,5,12)),('P2',(3,6,10)),('P3',(6,10,14)),('K1',(6,10,15)),('H',(10,16,24))]:
    reset();s.ev(f"__g.G.f[0].go('{mv}')");t=0
    for n in ts:s.step(n-t);t=n;shot(mv)
reset(.8);s.ev("(()=>{const G=__g.G;G.hit(G.f[1],G.f[0],{dmg:60,hs:30,kb:.03},-.4,1.5)})()");s.step(14);shot('hit')
s.ev("__g.G.f[0].set('dizzy')");s.step(40);shot('dizzy');s.ev("__g.G.f[0].set('win')");s.step(50);shot('win')
s.close();subprocess.run(['montage',*out,'-tile','6x','-geometry','330x236+2+2','/tmp/mq.png'])
