# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Prueft den Offline-Vorrat: erster Besuch, Neustart ohne Server, Update mit geaenderter Datei, falsche Pruefsumme. Aufruf: python3 test/offline.py"""
import os,re,shutil,subprocess,sys,time,tempfile
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=tempfile.mkdtemp();S=T+'/spiel/site';os.makedirs(T+'/spiel/tools');shutil.copytree(ROOT+'/site',S);shutil.copy(ROOT+'/tools/sw.py',T+'/spiel/tools/')
log=[]
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a): super().__init__(*a,directory=T+'/spiel')
    def log_message(s,f,*a): log.append((s.path,a[1] if len(a)>1 else ''))
def an(): s=ThreadingHTTPServer(('localhost',8141),H);Thread(target=s.serve_forever,daemon=True).start();return s
def pruef(n,ok,t=''): print('ok ' if ok else 'FEHLER',n,t);sys.exitcode=getattr(sys,'exitcode',0) or (not ok)
liste=lambda:subprocess.run([sys.executable,T+'/spiel/tools/sw.py'],check=True,stdout=subprocess.DEVNULL)
liste();srv=an();U='http://localhost:8141/site/?test&q=0&sw'
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(T+'/profil',args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'],viewport={'width':320,'height':180});g=c.new_page();g.set_default_timeout(240000);g.add_init_script('window.__man=1');E=[];g.on('pageerror',lambda e:E.append(str(e)))
    vor="async()=>{const c=await caches.open('horn-und-zorn'),k=await c.keys();let n=0;for(const q of k)n+=(await(await c.match(q)).arrayBuffer()).byteLength;return[k.length,n/1e6]}"
    g.goto(U);g.wait_for_function('window.__ok');g.wait_for_function('navigator.serviceWorker.controller');n=g.evaluate(vor);mus=[x for x,_ in log if 'music/' in x and 'menu' not in x];pruef('erster Besuch, Vorrat angelegt',n[0]>=40 and not mus,f'{n[0]} Dateien, {n[1]:.1f} MB')
    srv.shutdown();srv.server_close();g.goto(U);g.wait_for_function('window.__ok');pruef('Neustart ohne Server',g.evaluate("[...document.querySelectorAll('#grid button')].length")==6 and not E,str(E[:2]))
    pruef('Knopf fuer neue Fassung bleibt weg',g.evaluate("document.querySelector('[data-m=neu]').hidden"))
    srv=an();g.evaluate("navigator.serviceWorker.ready.then(r=>r.active.postMessage('alles'))");n=[0,0]
    for _ in range(60):
        n=g.evaluate(vor)
        if n[0]>=50: break
        g.wait_for_timeout(500)
    pruef('als App: alles im Vorrat',n[0]>=50,f'{n[0]} Dateien, {n[1]:.1f} MB')
    f=S+'/js/data.js';open(f,'a').write('\nexport const TESTMARKE = 42;\n');liste();log.clear();g.goto(U);g.wait_for_function('window.__ok');alt=g.evaluate("import('./js/data.js').then(m=>m.TESTMARKE??0)")
    g.wait_for_function("!document.querySelector('[data-m=neu]').hidden");geholt=sorted({x.split('?')[0] for x,_ in log if 'sw.js' not in x});pruef('Update holt nur Geaendertes',geholt==['/site/js/data.js'],str(geholt)+f', vorher {alt}')
    g.evaluate("document.querySelector('[data-m=neu]').click()");g.wait_for_timeout(1500);g.wait_for_function('window.__ok');pruef('neue Fassung laeuft nach dem Neuladen',g.evaluate("import('./js/data.js').then(m=>m.TESTMARKE)")==42);n=g.evaluate(vor);pruef('alte Dateien sind raus',n[0]==g.evaluate("fetch('sw.js').then(r=>r.text()).then(t=>Object.keys(JSON.parse(t.match(/FILES = (\\{.*?\\});/)[1])).length)"),str(n[0]))
    s=open(S+'/sw.js').read();open(S+'/sw.js','w').write(re.sub(r'("js/fx.js":")[0-9a-f]+',r'\g<1>0000000000000000',s));g.goto(U);g.wait_for_function('window.__ok');g.wait_for_timeout(3000);r=g.evaluate("navigator.serviceWorker.getRegistration().then(r=>[!!r.waiting,!!r.installing,r.active.state])");pruef('falsche Pruefsumme wird nicht uebernommen',r==[False,False,'activated'],str(r));pruef('keine Skriptfehler',not E,str(E[:3]));c.close()
srv.shutdown();shutil.rmtree(T);sys.exit(int(bool(getattr(sys,'exitcode',0))))
