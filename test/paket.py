# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Beide weitergebbaren Fassungen ohne jedes Internet pruefen
import time,subprocess,shutil,zipfile,os
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T='/tmp/hornzorn';shutil.rmtree(T,ignore_errors=True);zipfile.ZipFile(ROOT+'/out/horn-und-zorn-webserver.zip').extractall(T+'/unter');shutil.copy(ROOT+'/out/Horn-und-Zorn.html',T)
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8126','-d','/tmp/hornzorn'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    for n,u in [('server','http://localhost:8126/unter/horn-und-zorn/'),('datei','file:///tmp/hornzorn/Horn-und-Zorn.html')]:
        c=b.new_context(bypass_csp=True,viewport={'width':1100,'height':620});g=c.new_page();err=[];ext=[]
        def rt(r):
            q=r.request.url
            if q.startswith(('http://localhost:8126','file:','blob:','data:')): r.continue_()
            else: ext.append(q);r.abort()
        g.route('**/*',rt);g.on('console',lambda m:err.append(m.type+' '+m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'KHR_parallel' not in m.text else None);g.on('pageerror',lambda e:err.append('ERR '+str(e)+(e.stack or '')[:300]))
        t=time.time();g.goto(u,timeout=90000);g.wait_for_function('window.__ok',timeout=120000);print(n,'geladen',round(time.time()-t,1),'s');g.wait_for_timeout(1500);g.screenshot(path=f'/tmp/p_{n}1.png')
        print(' Schriften',g.evaluate("[...document.fonts].map(f=>f.family+f.weight+f.status)"))
        g.click('[data-m=duel]');g.wait_for_timeout(700);g.click('#grid button:nth-child(2)');g.wait_for_timeout(300);g.click('#grid button:nth-child(5)');g.wait_for_timeout(300);g.click('[data-s="1"]');g.wait_for_timeout(500);g.click('#go');g.wait_for_function("__g.screen=='fight'",timeout=90000);g.wait_for_timeout(9000);g.keyboard.press('j');g.wait_for_timeout(1200);g.screenshot(path=f'/tmp/p_{n}2.png')
        g.evaluate("location.hash='';0");print(' Kampf',g.evaluate("[__g.G.phase,__g.G.f.map(f=>f.f.id+' rig:'+!!f.u.rig+' '+(f.hp|0)),__g.G.stage.id]"));print(' Musik',g.evaluate("(async()=>{try{const A=new AudioContext();const b=window.__hz?__hz.buf('music/strasse.mp3'):await(await fetch('music/strasse.mp3')).arrayBuffer();return (await A.decodeAudioData(b)).duration.toFixed(1)+' s'}catch(e){return 'FEHLER '+e}})()"));print(' Fehler',err,'Fremdzugriffe',ext,'gespeichert',g.evaluate("(()=>{try{localStorage.x=1;return localStorage.x}catch(e){return ''+e}})()"));c.close()
    b.close()
srv.kill()
