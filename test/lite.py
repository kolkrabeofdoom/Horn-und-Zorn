# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
t=time.time();s=S(1280,720,'auto');g=s.g;print('Laden',round(time.time()-t,1));print(s.ev("({gpu:__g.GPU,lite:__g.opt.lite,lv:__g.lv,px:[__g.renderer.domElement.width,__g.renderer.domElement.height]})"));s.shot('/tmp/l0.png')
for st,a,b in [('strasse',0,3),('klippe',1,2),('server',4,5)]:
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.6);s.step(190);s.shot(f'/tmp/l_{st}.png')
    print(st,s.ev("(()=>{const gl=__g.renderer.getContext(),p=new Uint8Array(4);const t=performance.now();for(let i=0;i<20;i++)__g.update(1/60,true);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return ((performance.now()-t)/20).toFixed(1)+' ms'})()"))
print(s.err[1:5]);s.close()
