# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Echte Schleife ohne Testhaken: Titel, Vorbau der Arenen, Kampf, Speicher, Einstellungen
import time,subprocess;
from run import route
from playwright.sync_api import sync_playwright
ROOT=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8125','-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);c=b.new_context(bypass_csp=True,viewport={'width':1100,'height':620});g=c.new_page();err=[]
    g.route('**/*',lambda r:route(r) if 'localhost' not in r.request.url else r.continue_());g.on('console',lambda m:err.append(m.type+' '+m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'ERR_FAILED' not in m.text else None);g.on('pageerror',lambda e:err.append('ERR '+str(e)+(e.stack or '')[:400]))
    t=time.time();g.goto('http://localhost:8125/index.html');g.wait_for_function('window.__ok',timeout=120000);print('geladen',round(time.time()-t,1),g.evaluate('__g.lv'));g.wait_for_timeout(25000);print('Titel',g.evaluate("[__g.screen,__g.lv,__g.renderer.info.memory,__g.renderer.info.programs.length]"));g.screenshot(path='/tmp/li1.png')
    g.click('[data-m=opts]');g.check('#o7');g.wait_for_timeout(500);g.screenshot(path='/tmp/li2.png');g.click('.act button')
    g.click('[data-m=duel]');g.wait_for_timeout(1500);g.screenshot(path='/tmp/li3.png');g.click('#grid button:nth-child(2)');g.wait_for_timeout(300);g.click('#grid button:nth-child(5)');g.wait_for_timeout(300);g.click('[data-s="1"]');g.wait_for_timeout(1000);g.click('#go');t=time.time();g.wait_for_function("__g.screen=='fight'",timeout=60000);print('VS',round(time.time()-t,1));g.wait_for_timeout(9000);g.keyboard.press('j');g.keyboard.press('u');g.wait_for_timeout(2500);g.screenshot(path='/tmp/li4.png');print(g.evaluate("[document.querySelector('#perf').textContent,__g.G.phase,__g.G.f.map(f=>[f.st,f.x.toFixed(2),f.hp|0]),__g.renderer.info.memory,__g.renderer.info.programs.length]"))
    print('Fehler',err);b.close()
srv.kill()
