# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
s=S(1280,720,1);g=s.g;s.ev("__g.setMode('duel');__g.openSel()");s.step(40);s.shot('/tmp/x1.png')
s.ev("void __g.startMatch(__g.FIGHTERS[5],__g.FIGHTERS[0],'klippe')");time.sleep(.05);g.add_style_tag(content='*{animation-duration:.01s!important}');s.shot('/tmp/x2.png');g.wait_for_function("__g.screen=='fight'",timeout=60000)
s.ev("(()=>{const G=__g.G;G.f[1].wins=2;G.f[0].wins=0;G.phase='end';G.pt=0;G.endT=5})()");s.step(20);s.shot('/tmp/x3.png');print(s.err);s.close()
s=S(400,760,1,True);s.ev("__g.setMode('duel');void __g.startMatch(__g.FIGHTERS[2],__g.FIGHTERS[5],'klippe')");s.g.wait_for_function("__g.screen=='fight'",timeout=60000)
s.ev("(()=>{const G=__g.G;G.f[0].wins=2;G.phase='end';G.pt=0;G.endT=5})()");s.step(20);s.shot('/tmp/x4.png');s.close()
