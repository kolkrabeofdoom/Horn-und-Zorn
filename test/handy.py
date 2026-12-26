# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Handy-Automatik mit simulierten Geraeten: waehlt sie die richtige Schaerfe, haelt sie den Bildtakt, schaltet sie bei Hitze herunter?
Gezeichnet wird dabei nicht. Die Dauer eines Bildes ergibt sich aus Grundlast + Kosten je Megapixel, die Uhr laeuft virtuell. Aufruf: python3 test/handy.py"""
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8161
INIT="""(()=>{const S=window.__sim=%s;let uhr=1000,offen=0;S.kalt=S.kalt||0;S.n=0;S.zeit=[];
performance.now=()=>uhr;const gp=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(p){return p===37446?'ANGLE (ARM, Mali-G715, OpenGL ES 3.2)':gp.call(this,p)};
WebGL2RenderingContext.prototype.readPixels=function(){uhr+=offen;S.kalt=Math.max(0,S.kalt-offen);offen=0};
S.kosten=()=>{const c=document.querySelector('#c');return (S.basis+S.mp*c.width*c.height/1e6)*(S.kalt>0?1.9:1)};let G;
Object.defineProperty(window,'__g',{get:()=>G,set(v){G=v;v.fx.render=()=>{S.n++;offen+=S.kosten();S.fertig=1}}});
// Bildtakt: Rueckrufe kommen im Raster des Displays, aber erst, wenn die Grafikkarte das vorige Bild fertig hat
const Q=[];window.requestAnimationFrame=f=>Q.push(f);S.lauf=(hz,sek)=>{const T=1000/hz,L=[];let t=S.t||1e5,frei=0;const ende=t+sek*1000;while(t<ende){t+=T;if(frei>t+T)continue;const q=Q.splice(0);S.fertig=0;for(const f of q)f(t+(Math.random()-.5)*.4);if(S.fertig){L.push(t);offen=0;frei=Math.max(frei,t)+Math.max(S.kosten(),S.cpu||0)}}S.t=t;const d=L.slice(1).map((x,i)=>x-L[i]);const m=d.reduce((a,b)=>a+b,0)/d.length;return {fps:+(1000/m).toFixed(1),ungleich:+(100*d.filter(x=>Math.abs(x-m)>T*.4).length/d.length).toFixed(1),stufe:G.lv,px:document.querySelector('#c').width+'x'+document.querySelector('#c').height}}})();"""
FEHLER=[]
def pruef(n,ok,t=''): print(' ok   ' if ok else 'FEHLER',n,t);ok or FEHLER.append(n)
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1',str(PORT),'-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        def geraet(basis,mp,kalt=0,w=997,h=448,d=2.25):
            c=b.new_context(bypass_csp=True,viewport={'width':w,'height':h},device_scale_factor=d,has_touch=True,is_mobile=True);g=c.new_page();g.err=[];g.on('pageerror',lambda e:g.err.append(str(e)[:300]));g.add_init_script(INIT%('{basis:%s,mp:%s,kalt:%s}'%(basis,mp,kalt)))
            g.goto(f'http://localhost:{PORT}/index.html?test');g.wait_for_function('window.__ok',timeout=240000,polling=200);return g
        st=lambda g:g.evaluate("[__g.lv,document.querySelector('#c').width,__sim.kosten()]")
        print('Schaerfe beim Laden (Pixel 8 Pro, 997 x 448 bei 2,25)')
        g=geraet(2,3.5);a=st(g);pruef('stark: volle Schaerfe',a[0]==0 and a[1]==1744,a);g.close()
        g=geraet(2,3.5,kalt=60);a=st(g);pruef('stark, aber noch kalt getaktet: trotzdem volle Schaerfe',a[0]==0,a);g.close()
        g=geraet(3,7);a=st(g);pruef('mittel: Zwischenstufe, unter 9 ms',0<a[0]<4 and a[2]<9,a);g.close()
        g=geraet(4,30);a=st(g);pruef('schwach: kleine Stufe',a[0]>=4,a);g.close()
        g=geraet(2,3,0,1180,820,2);a=st(g);pruef('Tablet: hoechstens 2,2 Megapixel',a[0]==0 and a[1]<=1810,a);g.close()
        print('Bildtakt');g=geraet(2,3.5);g.evaluate("__g.fx.time=0")
        for hz,soll in [(60,60),(90,90),(120,60),(144,72),(120,60),(60,60)]:
            g.evaluate(f"__sim.lauf({hz},1)");r=g.evaluate(f"__sim.lauf({hz},4)");pruef(f'{hz}-Hz-Display: {soll} Bilder, gleichmaessig',abs(r['fps']-soll)<2 and r['ungleich']<3,r)
        pruef('dabei nichts heruntergeschaltet',st(g)[0]==0)
        print('Hitze im Kampf');g.evaluate("__g.setMode('duel');void __g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[2],'klippe')");g.wait_for_function("__g.screen=='fight'",timeout=240000,polling=200)
        g.evaluate("__sim.basis=6;__sim.mp=14");r=g.evaluate("__sim.lauf(120,16)");r=g.evaluate("__sim.lauf(120,4)");pruef('schaltet herunter, bis es wieder gleichmaessig laeuft',r['stufe']>0 and r['fps']>58 and r['ungleich']<5,r);tief=st(g)[0]
        g.evaluate("__sim.basis=2;__sim.mp=3.5");g.evaluate("void __g.startMatch(__g.FIGHTERS[1],__g.FIGHTERS[3],'wald')");g.wait_for_function("__g.screen=='fight'",timeout=240000,polling=200);pruef('naechster Kampf geht nicht ueber die Stufe, die geruckelt hat',st(g)[0]==tief,st(g));
        for _ in range(3): g.evaluate("void __g.startMatch(__g.FIGHTERS[1],__g.FIGHTERS[3],'klippe')");g.wait_for_function("__g.screen=='fight'",timeout=240000,polling=200)
        pruef('nach zwei sauberen Kaempfen darf es wieder schaerfer werden',st(g)[0]<tief,st(g));pruef('keine Skriptfehler',not g.err,g.err[:2]);g.close()
        g=geraet(2,3.5);g.evaluate("__sim.cpu=24");r=g.evaluate("__sim.lauf(120,16)");pruef('Prozessor zu langsam: Schaerfe bleibt',r['stufe']==0,r);g.close()
        print('Vor dem Kampf');g=geraet(3,7);a=st(g)[0];g.evaluate("__g.setMode('duel');__sim.mp=3.2;__sim.basis=2;void __g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[2],'klippe')");g.wait_for_function("__g.screen=='fight'",timeout=240000,polling=200);c=st(g)[0];pruef('leichtere Arena: eine Stufe schaerfer',c==a-1,[a,c])
        g.evaluate("__sim.mp=16;__sim.basis=4;void __g.startMatch(__g.FIGHTERS[1],__g.FIGHTERS[5],'strasse')");g.wait_for_function("__g.screen=='fight'",timeout=240000,polling=200);e=st(g);pruef('schwere Arena: schon vor dem Gong heruntergeschaltet',e[0]>c,e);pruef('keine Skriptfehler',not g.err,g.err[:2]);b.close()
finally: srv.kill()
sys.exit(len(FEHLER)>0)
