# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
from PIL import Image
out=sys.argv[1];s=S(1000,760,2);g=s.g;ims=[]
for a,b in [(0,1),(2,3),(4,5)]:
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'vorstand')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.5);s.ev("document.querySelector('#hud').style.display='none'");s.step(130,False)
    s.ev("(()=>{const G=__g.G;G.phase='fight';G.f[0].x=-.75;G.f[1].x=.75;G.cam={x:0,y:1.35,d:3.9}})()");s.step(150);s.shot('/tmp/q.png');ims.append(Image.open('/tmp/q.png').convert('RGB'))
W=Image.new('RGB',(1000,760*3))
for i,m in enumerate(ims): W.paste(m,(0,760*i))
W.save(out,quality=88);print(s.err[1:4]);s.close()
