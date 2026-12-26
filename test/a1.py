# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Bildfolgen fuer Bewegungen: python3 a1.py szenario...
import sys,time,io;
from run import S
from PIL import Image
s=S(720,480,1);g=s.g
SC={
 'hit':(0,2,"G.f[0].x=-.55;G.f[1].x=.55;G.f[0].go('K1')",5,26,2),
 'combo':(1,3,"G.f[0].x=-.5;G.f[1].x=.5;G.f[0].go('P1');G.f[0].buf.P=30",3,40,3),
 'walk':(3,0,"G.f[0].x=-3;G.f[1].x=2.5;G.__w=1",2,46,3),
 'back':(5,1,"G.f[0].x=-1;G.f[1].x=1;G.__w=2",2,46,3),
 'turn':(0,4,"G.f[0].x=-.4;G.f[1].x=.4;G.f[0].x=.9",0,16,1),
 'jump':(1,2,"G.f[0].x=-1.6;G.f[1].x=1.6;G.__w=3",0,60,4),
 'launch':(4,5,"G.f[0].x=-.5;G.f[1].x=.5;G.f[0].go('dH')",6,90,5),
 'block':(2,0,"G.f[0].x=-.55;G.f[1].x=.55;G.__w=4;G.f[0].go('K1')",4,40,3),
}
for n in sys.argv[1:]:
    a,b,js,t0,t1,dt=SC[n]
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'klippe')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.4)
    s.ev("document.querySelector('#hud').style.display='none'");s.step(150,False)
    s.ev("(()=>{const G=__g.G;G.phase='fight';G.f.forEach(f=>f.snap());"+js+";const st=G.step;G.step=I=>{if(G.__w===1)I[0].r=1;if(G.__w===2)I[0].l=1;if(G.__w===3){I[0].u=I[0].u_=G.time0?0:1;I[0].r=1;G.time0=1}if(G.__w===4)I[1].B=1;return st(I)}})()")
    fr=[];t=0
    s.step(max(1,t0),True)
    for k in range(t0,t1,dt):
        fr.append(Image.open(io.BytesIO(g.screenshot(type='jpeg',quality=85))).convert('RGB').crop((60,60,660,470)).resize((450,307)));s.step(dt-1 if dt>1 else 0,True) if dt>1 else s.ev("__g.update(1/60,true)")
    c=4;W=Image.new('RGB',(450*c,307*((len(fr)+c-1)//c)))
    for i,f in enumerate(fr): W.paste(f,((i%c)*450,(i//c)*307))
    W.save(f'/tmp/a_{n}.jpg',quality=85);print(n,len(fr))
print(s.err[1:4]);s.close()
