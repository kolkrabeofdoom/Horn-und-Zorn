# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Misst, wie stark das Bild blitzt, normal und im ruhigen Modus. Angelehnt an WCAG 2.3.1: Helligkeitssprung ab 10 %, dunklere Seite unter 0,8,
zwei Gegenspruenge sind ein Blitz, mehr als drei pro Sekunde auf groesserer Flaeche gelten als heikel. Kein Ersatz fuer eine echte Pruefung (Harding-Test).
Aufruf: python3 test/blitze.py [Arena] [Figuren mit Komma] [nur ruhig: 1]"""
import sys,time,subprocess,os
from multiprocessing import Pool
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS="""async([ids,calm,arena])=>{const {blank}={blank:()=>({l:0,r:0,u:0,d:0,B:0,P_:0,K_:0,H_:0,S_:0,X_:0,u_:0})},F=__g.FIGHTERS,res={},gl=document.querySelector('#c').getContext('webgl2'),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,px=new Uint8Array(W*H*4),N=32,M=18,L=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
__g.au.S.speech=false;__g.setMode('two');
for(const id of ids){await __g.startMatch(F.find(f=>f.id===id),F[(F.findIndex(f=>f.id===id)+1)%6],arena);const G=__g.G,fx=G.fx;G.ui=null;G.noFin=1;G.pt=119;G.frame(1/60,[blank(),blank()]);
 const B=Array.from({length:N*M},()=>({lo:9,hi:-9,d:0,t:[]}));let worst=0,mean=0,fr=0,peak=0,vor=null;
 const mess=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);let bad=0,avg=0;for(let j=0;j<M;j++)for(let i=0;i<N;i++){let s=0,n=0;for(let y=j*H/M|0;y<((j+1)*H/M|0);y+=2)for(let x=i*W/N|0;x<((i+1)*W/N|0);x+=2){const o=(y*W+x)*4;s+=.2126*L[px[o]]+.7152*L[px[o+1]]+.0722*L[px[o+2]];n++}s/=n;avg+=s;const b=B[j*N+i];
   if(b.d<=0){if(s<b.lo)b.lo=s;else if(s-b.lo>.1&&b.lo<.8){b.t.push(fr);b.d=1;b.hi=s}}if(b.d>=0){if(s>b.hi)b.hi=s;else if(b.hi-s>.1&&s<.8){b.t.push(fr);b.d=-1;b.lo=s}}
   while(b.t.length&&fr-b.t[0]>60)b.t.shift();if(b.t.length>=8)bad++;}
  avg/=N*M;if(vor!==null)peak=Math.max(peak,Math.abs(avg-vor));vor=avg;worst=Math.max(worst,bad/(N*M))};
 const run=async(n,I)=>{for(let k=0;k<n;k++){fx.calm=calm;G.f[1].hp=Math.max(G.f[1].hp,500);const a=I(k);G.frame(1/60,[a,blank()]);G.__d;const g=1/60*(G.freeze>0||G.stop>0?.35:G.slow*G.tempo);__g.stage.update(g,fx,__g.cam);fx.update(g,1/60);__g.camera?.(1/60);fx.render();fr++;mess();if(k%30===0)await new Promise(r=>setTimeout(r))}};
 const near=()=>{G.f[0].x=-.7;G.f[1].x=.7};near();G.f[0].meter=100;await run(230,k=>({...blank(),X_:k===2?1:0}));
 for(const dir of ['','r','d']){near();G.f[0].cd=0;await run(100,k=>({...blank(),S_:k===2?1:0,[dir||'q']:k===2?1:0}))}
 near();await run(120,k=>({...blank(),P_:k%16===2?1:0,H_:k%48===40?1:0}));
 res[id]=[100*worst,100*peak]}return res}"""
def job(a):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_page(bypass_csp=True,viewport={'width':384,'height':216});g.set_default_timeout(0);g.add_init_script('window.__man=1');g.on('pageerror',lambda e:print('ERR',e))
        g.goto('http://localhost:8133/index.html?test&q=0');g.wait_for_function('window.__ok');r=g.evaluate(JS,a);b.close();return r
if __name__=='__main__':
    ar=sys.argv[1] if len(sys.argv)>1 else 'klippe';K=(sys.argv[2] if len(sys.argv)>2 else 'kropotkina,fabulosa,foucorn,mooswilda,huf9000,ruediger').split(',');nr=len(sys.argv)>3;h=(len(K)+1)//2
    srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8133','-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
    try:
        with Pool(2) as P: R=P.map(job,[[k,c,ar] for c in ((True,) if nr else (False,True)) for k in (K[:h],K[h:])],chunksize=1)
    finally: srv.kill()
    C={**R[-2],**R[-1]};A={k:[0,0] for k in K} if nr else {**R[0],**R[1]};print('Flaeche mit mehr als drei Blitzen pro Sekunde in %, groesster Helligkeitssprung des ganzen Bildes von Bild zu Bild in %');print(f'{"":12} {"normal":>16} {"ruhig":>16}')
    for k in K: print(f'{k:12} {A[k][0]:7.1f} {A[k][1]:8.1f} {C[k][0]:7.1f} {C[k][1]:8.1f}')
