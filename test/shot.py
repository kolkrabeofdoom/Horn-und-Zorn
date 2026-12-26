# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys,subprocess,time
from playwright.sync_api import sync_playwright
ROOT=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
url,out,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8123','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_page(bypass_csp=True,viewport={'width':w,'height':h})
    g.on('console',lambda m:print(m.type,m.text[:1500]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);g.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]))
    g.goto('http://localhost:8123/'+url);g.wait_for_function('window.done',timeout=90000);print('ms',g.evaluate('window.ms'));g.screenshot(path=out);b.close()
finally: srv.kill()
