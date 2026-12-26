# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Prueft den Offline-Vorrat: erster Besuch, Neustart ohne Server, Updates beim Laden und mitten im Spiel, falsche Pruefsumme. Aufruf: python3 test/offline.py"""
import os,re,shutil,subprocess,sys,tempfile
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=tempfile.mkdtemp();S=T+'/spiel/site';os.makedirs(T+'/spiel/tools');shutil.copytree(ROOT+'/site',S);shutil.copy(ROOT+'/tools/sw.py',T+'/spiel/tools/')
log=[];UM=[]
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a): super().__init__(*a,directory=T+'/spiel')
    def do_GET(s): # UM: wie manche Anbieter /index.html auf / umleiten
        if UM and s.path.split('?')[0].endswith('/index.html'): s.send_response(308);s.send_header('Location',s.path.replace('index.html',''));s.send_header('Content-Length','0');s.end_headers()
        else: super().do_GET()
    def log_message(s,f,*a): log.append((s.path,a[1] if len(a)>1 else ''))
def an(): s=ThreadingHTTPServer(('localhost',8141),H);Thread(target=s.serve_forever,daemon=True).start();return s
def pruef(n,ok,t=''): print('ok ' if ok else 'FEHLER',n,t);sys.exitcode=getattr(sys,'exitcode',0) or (not ok)
liste=lambda:subprocess.run([sys.executable,T+'/spiel/tools/sw.py'],check=True,stdout=subprocess.DEVNULL)
liste();srv=an();U='http://localhost:8141/site/?test&q=0&sw'
with sync_playwright() as p:
    # Die Spielschleife laeuft hier absichtlich mit: Solange ein Spiel zeichnet, fragt der Browser nie von allein nach Updates
    c=p.chromium.launch_persistent_context(T+'/profil',bypass_csp=True,args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'],viewport={'width':320,'height':180});g=c.new_page();g.set_default_timeout(240000);E=[];g.on('pageerror',lambda e:E.append(str(e)));LADEN=[];g.on('framenavigated',lambda f:LADEN.append(f.url))
    vor="async()=>{const c=await caches.open('horn-und-zorn'),k=await c.keys();let n=0;for(const q of k)n+=(await(await c.match(q)).arrayBuffer()).byteLength;return[k.length,n/1e6]}"
    def bis(f,n=120):
        for _ in range(n):
            try:
                if f(): return True
            except Exception: pass # die Seite laedt gerade neu
            g.wait_for_timeout(500)
        return False
    marke=lambda:g.evaluate("import('./js/data.js').then(m=>m.TESTMARKE??0)");neu=lambda:not g.evaluate("document.querySelector('[data-m=neu]').hidden");laeuft=lambda:g.evaluate("!!window.__ok")
    def aendern(n): open(S+'/js/data.js','w').write(DATEN+f'\nexport const TESTMARKE = {n};\n');liste();log.clear();LADEN.clear()
    DATEN=open(S+'/js/data.js').read()
    g.goto(U);g.wait_for_function('window.__ok');bis(lambda:g.evaluate('!!navigator.serviceWorker.controller'));n=g.evaluate(vor);mus=[x for x,_ in log if 'music/' in x and 'menu' not in x];pruef('erster Besuch, Vorrat angelegt',n[0]>=40 and not mus,f'{n[0]} Dateien, {n[1]:.1f} MB')
    srv.shutdown();srv.server_close();g.goto(U);g.wait_for_function('window.__ok');pruef('Neustart ohne Server',g.evaluate("[...document.querySelectorAll('#grid button')].length")==6 and not E,str(E[:2]))
    pruef('Knopf fuer neue Fassung bleibt weg',not neu())
    srv=an();UM.append(1);g.evaluate("caches.open('horn-und-zorn').then(async c=>{for(const k of await c.keys())if(k.url.endsWith('/index.html'))await c.delete(k)})");E.clear()
    try: g.goto(U);da=bis(lambda:g.evaluate('!!window.__ok'),60)
    except Exception as e: da=False;print(str(e)[:120])
    UM.clear();pruef('Server leitet /index.html um und die Seite fehlt im Vorrat: laedt trotzdem',da)
    g.evaluate("navigator.serviceWorker.ready.then(r=>r.active.postMessage('alles'))");bis(lambda:g.evaluate(vor)[0]>=50);n=g.evaluate(vor);pruef('als App: alles im Vorrat',n[0]>=50,f'{n[0]} Dateien, {n[1]:.1f} MB')
    aendern(42);g.goto(U);ok=bis(lambda:laeuft() and marke()==42);geholt=sorted({x.split('?')[0] for x,_ in log if 'sw.js' not in x});pruef('neue Fassung auf dem Server: das Spiel wechselt beim Laden von allein',ok and not neu(),f'{len(LADEN)} mal geladen')
    pruef('dabei nur Geaendertes geholt',geholt==['/site/js/data.js'],str(geholt));g.wait_for_timeout(4000);pruef('danach kein weiteres Neuladen',len(LADEN)==2,str(len(LADEN)))
    aendern(43);g.evaluate("(()=>{const d=Date.now;Date.now=()=>d()+7e5;document.dispatchEvent(new Event('visibilitychange'))})()");ok=bis(neu,40);pruef('neue Fassung mitten im Spiel: Knopf erscheint, nichts laedt von allein',ok and not LADEN and marke()==42)
    g.evaluate("document.querySelector('[data-m=neu]').click()");pruef('nach dem Antippen laeuft sie',bis(lambda:laeuft() and marke()==43));n=g.evaluate(vor);pruef('alte Dateien sind raus',n[0]==g.evaluate("fetch('sw.js').then(r=>r.text()).then(t=>Object.keys(JSON.parse(t.match(/FILES = (\\{.*?\\});/)[1])).length)"),str(n[0]))
    s=open(S+'/sw.js').read();open(S+'/sw.js','w').write(re.sub(r'("js/fx.js":")[0-9a-f]+',r'\g<1>0000000000000000',s));LADEN.clear();g.goto(U);g.wait_for_function('window.__ok');g.wait_for_timeout(4000);r=g.evaluate("navigator.serviceWorker.getRegistration().then(r=>[!!r.waiting,!!r.installing,r.active.state])");pruef('falsche Pruefsumme wird nicht uebernommen',r==[False,False,'activated'] and len(LADEN)==1 and marke()==43,str(r))
    pruef('Einstellungen nennen die Fassung',g.evaluate("(document.querySelector('[data-m=opts]').click(),document.querySelector('#box .s').textContent)").startswith('Fassung '),g.evaluate("document.querySelector('#box .s').textContent"));pruef('keine Skriptfehler',not E,str(E[:3]));c.close()
srv.shutdown();shutil.rmtree(T);sys.exit(int(bool(getattr(sys,'exitcode',0))))
