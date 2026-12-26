# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Inhaltsregeln (Content-Security-Policy) im Ernstfall: Das Spiel laeuft, ohne sie zu verletzen, und nichts kommt nach draussen. Aufruf: python3 test/csp.py
Mit einem Dateinamen wird die Einzeldatei geprueft: python3 test/csp.py out/Horn-und-Zorn.html"""
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));DATEI=len(sys.argv)>1;schlecht=0
def ok(name,wert,soll=True):
    global schlecht
    gut=wert==soll;schlecht+=not gut;print('ok   ' if gut else 'FEHLER',name,'' if gut else f'ist {wert} statt {soll}')
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8127','-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_page(viewport={'width':480,'height':270});raus=[];g.on('request',lambda r:raus.append(r.url) if r.url.startswith('http') and '127.0.0.1:8127' not in r.url else None)
    # evaluate von Playwright braucht eval, und genau das ist hier verboten. Also direkt ueber die Entwicklerschnittstelle
    c=g.context.new_cdp_session(g);ev=lambda x:c.send('Runtime.evaluate',{'expression':x,'returnByValue':True,'awaitPromise':True,'allowUnsafeEvalBlockedByCSP':False})['result'].get('value')
    def bis(x,n=240):
        for _ in range(n):
            if ev(x): return
            time.sleep(.5)
        sys.exit('Zeit um: '+x)
    g.add_init_script("window.V=[];window.__man=1;addEventListener('securitypolicyviolation',e=>V.push(e.effectiveDirective+' '+e.blockedURI))")
    g.goto('file://'+os.path.abspath(sys.argv[1]) if DATEI else 'http://127.0.0.1:8127/?test&q=0',timeout=120000);bis('!!window.__ok')
    ok('Figuren sind da (WebAssembly laeuft)',ev("(async()=>{__g.setMode('two');void __g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[1],'strasse');return 1})()"),1);bis("__g.screen==='fight'");ok('mit Skelett aus Blender',ev("__g.G.f.every(f=>!!f.u.rig)"))
    for i in range(6): # jede Figur einmal mit allen Angriffen
        ev(f"void __g.startMatch(__g.FIGHTERS[{i}],__g.FIGHTERS[{(i+1)%6}],__g.STAGES[{i%5}].id)");time.sleep(.3);bis("__g.screen==='fight'")
        ev("(()=>{const G=__g.G,[a,b]=G.f;G.phase='fight';for(const k of ['n','f','d','x']){a.reset();b.reset();a.x=-1;b.x=1;k==='x'?(a.meter=100,a.super()):a.special(k);for(let i=0;i<170;i++)__g.update(1/60,i%40===0)}G.f[0].wins=2;G.winner=a;b.set('dizzy');a.set('free');a.y=0;G.phase='finish';G.finKey='fin';for(let i=0;i<460;i++)__g.update(1/60,i%60===0)})()")
    ev("(()=>{for(const m of ['help','opts'])document.querySelector(`[data-m=${m}]`).click()})()");g.mouse.click(3,3);time.sleep(1.5);ok('Musik spielt',ev("__g.au.nowPlaying().file!==null"));ok('keine Regel verletzt',ev('V'),[]);ok('keine Anfrage nach draussen',raus,[])
    # Gegenprobe: Haelt der Riegel?
    z='https://example.org/'
    ok('fetch nach draussen ist gesperrt',ev(f"fetch('{z}').then(()=>'durch',()=>'gesperrt')"),'gesperrt');ok('Bilder von draussen sind gesperrt',ev(f"new Promise(r=>{{const i=new Image();i.onload=()=>r('durch');i.onerror=()=>r('gesperrt');i.src='{z}x.png'}})"),'gesperrt')
    if not DATEI: ok('eingeschleuster Code laeuft nicht',ev("new Promise(r=>{window.boese=0;const d=document.createElement('div');d.innerHTML='<img src=\"gibtsnicht.png\" onerror=\"boese=1\">';document.body.append(d);setTimeout(()=>r(boese),700)})"),0)
    ok('eval ist gesperrt',ev("(()=>{try{return (0,eval)('1')}catch{return 'gesperrt'}})()"),'gesperrt');ok('verletzte Regeln werden bemerkt',ev('V.length')>=3);b.close()
srv.kill();sys.exit(schlecht>0)
