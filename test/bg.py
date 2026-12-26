# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
st,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=S(1280,720,2);g=s.g
s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000);s.ev("document.querySelector('#big').style.display='none'");time.sleep(1);s.step(130);s.shot('/tmp/b1.png')
s.ev("(()=>{const G=__g.G;G.phase='fight';G.f[0].x=5;G.f[1].x=6.3;G.f[0].go('dH')})()");s.step(40);s.shot('/tmp/b2.png');print(s.err);s.close()
