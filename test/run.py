# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Gemeinsames Geruest: startet einen Webserver und das Spiel, Zeit laeuft nur auf Zuruf (step). PORT und SITE lassen sich als Umgebungsvariablen setzen
import os,subprocess,time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=os.environ.get('PORT','8124')
# Das Spiel bringt alles selbst mit: jeder Zugriff nach draussen waere ein Fehler
def route(r): print('Fremdzugriff',r.request.url); r.abort()
class S:
  def __init__(s,w=1280,h=720,q=2,touch=False):
    s.srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1',PORT,'-d',os.environ.get('SITE',ROOT+'/site')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
    s.p=sync_playwright().start();s.b=s.p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
    c=s.b.new_context(bypass_csp=True,viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);g=s.g=c.new_page();g.route('**/*',lambda r:route(r) if 'localhost' not in r.request.url else r.continue_())
    s.err=[];g.on('console',lambda m:(s.err.append(m.text[:900]),print(m.type,m.text[:900])) if m.type in('error','warning') and 'GPU stall' not in m.text and 'KHR_parallel' not in m.text and 'ERR_FAILED' not in m.text else None);g.on('pageerror',lambda e:(s.err.append(str(e)),print('ERR',e,(e.stack or '')[:700])))
    g.add_init_script('window.__man=1');g.goto(f'http://localhost:{PORT}/index.html?test{"" if q=="auto" else f"&q={q}"}');g.wait_for_function('window.__ok',timeout=120000)
  def ev(s,j): return s.g.evaluate(j)
  def shot(s,n): s.g.screenshot(path=n,timeout=120000)
  def step(s,n,draw=True): s.ev(f'(()=>{{for(let i=0;i<{n};i++)__g.update(1/60,false);{"__g.update(1/60,true)" if draw else ""}}})()')
  def close(s): s.b.close();s.p.stop();s.srv.kill()
