# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,subprocess;
from run import S
s=S(520,380,1);s.ev("document.querySelector('#hud').style.display='none'");out=[]
for i,st in enumerate(['strasse','klippe','server','wald','server','vorstand']):
    s.ev(f"__g.setMode('two');__g.startMatch(__g.FIGHTERS[{i}],__g.FIGHTERS[{(i+1)%6}],'{st}')");s.g.wait_for_function("__g.screen=='fight'",timeout=60000)
    def reset(x=1.35): s.ev("(()=>{const G=__g.G;G.startRound();G.phase='fight';G.timer=9e9;G.f[0].x=-.5;G.f[1].x=%f;G.f[1].inv=999})()"%x);s.step(40,False)
    reset();s.step(1);
    def shot():fn=f'/tmp/w_{len(out)}.png';s.shot(fn);out.append(fn)
    shot()
    for mv,t in [('P1',6),('P2',8),('P3',11),('K1',10),('H',17)]:reset();s.ev(f"__g.G.f[0].go('{mv}')");s.step(t);shot()
print(s.err);s.close();subprocess.run(['montage',*out,'-tile','6x','-geometry','330x241+2+2','/tmp/mw.png'])
