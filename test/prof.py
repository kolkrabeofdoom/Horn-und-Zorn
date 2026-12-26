# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,time;
from run import S
q=int(sys.argv[1]);s=S(960,540,q);g=s.g
s.ev("""void(window.T=()=>{const gl=__g.renderer.getContext(),p=new Uint8Array(4),r=n=>{for(let i=0;i<n;i++)__g.fx.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p)};r(1);const t=performance.now();r(3);return (performance.now()-t)/3})""")
for st,a,b in [('strasse',0,3),('klippe',1,4)]:
    s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.6);s.step(150)
    print(st,s.ev("""(()=>{const o=[],sc=__g.fx.scene,L=[];sc.traverseVisible(x=>{if(x.isMesh||x.isPoints)L.push(x)});const b=T();o.push('ALLES '+b.toFixed(0));for(const x of L){x.visible=false;const v=b-T();x.visible=true;if(v>b*.02)o.push(v.toFixed(0)+' '+x.type+' '+(x.isReflector?'Spiegel':x.material.customProgramCacheKey().slice(0,14))+(x.renderOrder?' ro'+x.renderOrder:''))}
    const sh=__g.renderer.shadowMap;sh.autoUpdate=false;o.push('Schattenkarte '+(b-T()).toFixed(0));sh.autoUpdate=true;sc.overrideMaterial=null;const f=__g.fx.pass;__g.fx.pass=()=>{};o.push('Nachbearbeitung '+(b-T()).toFixed(0));__g.fx.pass=f;return o})()"""))
s.close()
