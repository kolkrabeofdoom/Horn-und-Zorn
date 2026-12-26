# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
s=S(844,390,1,True);g=s.g;s.step(30);s.shot('/tmp/m0.png')
s.ev("__g.setMode('duel');void __g.startMatch(__g.FIGHTERS[2],__g.FIGHTERS[3],'wald')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.5);s.step(170);s.shot('/tmp/m1.png')
s.ev("void __g.startMatch(__g.FIGHTERS[5],__g.FIGHTERS[1],'strasse')");time.sleep(.3);s.shot('/tmp/m2.png');g.wait_for_function("__g.screen=='fight'",timeout=90000);s.ev("(()=>{const G=__g.G;G.phase='fight';G.f[0].x=-1.6;G.f[1].x=1.6;G.f[0].meter=100;G.f[0].super()})()");s.step(115);s.shot('/tmp/m3.png')
print(s.err[1:],s.ev("__g.renderer.info.memory"));s.close()
