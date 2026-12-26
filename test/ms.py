# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
s=S(1280,720,2);g=s.g
for st,a,b in [('strasse',0,3),('klippe',1,4)]:
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.6);s.step(150)
    print(st,s.ev("(()=>{const gl=__g.renderer.getContext(),p=new Uint8Array(4);const t=performance.now();for(let i=0;i<8;i++)__g.update(1/60,true);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return ((performance.now()-t)/8).toFixed(0)+' ms, '+__g.renderer.domElement.width+'x'+__g.renderer.domElement.height})()"))
s.close()
