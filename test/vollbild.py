# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Schalter fuer Vollbild: einschalten, merken, nach dem Neuladen mit dem ersten Knopf, Herausrutschen im Kampf, ausschalten, App ohne Schalter. Aufruf: python3 test/vollbild.py"""
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8171;FEHLER=[]
def pruef(n,ok,t=''): print(' ok   ' if ok else 'FEHLER',n,t);ok or FEHLER.append(n)
srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1',str(PORT),'-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        for name,o in [('Handy',dict(viewport={'width':899,'height':308},device_scale_factor=2.25,has_touch=True,is_mobile=True)),('Rechner',dict(viewport={'width':1100,'height':640}))]:
            print(name);c=b.new_context(bypass_csp=True,**o);g=c.new_page();g.set_default_timeout(120000);E=[];g.on('pageerror',lambda e:E.append(str(e)[:300]))
            tipp=lambda q:(g.locator(q).first.tap() if name=='Handy' else g.locator(q).first.click(),g.wait_for_timeout(400));ist=lambda:g.evaluate('!!document.fullscreenElement');dlg=lambda:g.evaluate("document.querySelector('#dlg').hidden?null:document.querySelector('#box h2').textContent")
            laden=lambda:(g.goto(f'http://localhost:{PORT}/index.html?test&q=0'),g.wait_for_function('window.__ok'))
            def bis(f,n=40):
                for _ in range(n):
                    if f(): return True
                    g.wait_for_timeout(250)
                return False
            def kampf(): tipp('[data-m=duel]');g.wait_for_timeout(500);tipp('#grid button:nth-child(1)');tipp('#grid button:nth-child(3)');tipp('[data-s="0"]');tipp('#go');g.wait_for_function("__g.screen=='fight'")
            laden();tipp('[data-m=opts]');pruef('Schalter ist da und aus',g.evaluate("document.querySelector('#o9')?.checked")==False);tipp('.act button');kampf();pruef('ohne Haken bleibt alles im Fenster',not ist())
            laden();tipp('[data-m=opts]');tipp('#o9');pruef('Haken gesetzt: sofort Vollbild',bis(ist));tipp('.act button')
            laden();pruef('nach dem Neuladen erst mal Fenster',not ist());kampf();pruef('mit dem ersten Knopf wieder Vollbild',ist() and dlg() is None)
            g.evaluate('document.exitFullscreen()');pruef('herausgerutscht: Kampf haelt an',bis(lambda:dlg()=='Pause') and not ist());tipp('.act button');pruef('Weiter: zurueck ins Vollbild',bis(ist) and dlg() is None)
            if name=='Rechner': g.keyboard.press('Escape');pruef('Esc ist im Vollbild weiter die Pause',bis(lambda:dlg()=='Pause'),f'Vollbild {ist()}')
            else: tipp('#pbt')
            tipp('.act button:nth-child(3)');tipp('#o9');pruef('Haken weg: Fenster',bis(lambda:not ist()) and dlg()=='Einstellungen',dlg());tipp('.act button');tipp('.act button');g.wait_for_timeout(600);pruef('und es bleibt dabei',not ist() and dlg() is None,dlg());pruef('keine Skriptfehler',not E,E[:2]);c.close()
        print('Installierte App');c=b.new_context(bypass_csp=True,viewport={'width':997,'height':448},has_touch=True,is_mobile=True);g=c.new_page();g.add_init_script("const mm=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('display-mode: fullscreen')?{matches:true,addEventListener(){}}:mm(q)");g.goto(f'http://localhost:{PORT}/index.html?test&q=0');g.wait_for_function('window.__ok',timeout=120000);g.locator('[data-m=opts]').tap();pruef('Schalter entfaellt, sie ist schon Vollbild',g.evaluate("!document.querySelector('#o9')&&!!document.querySelector('#o5')"));b.close()
finally: srv.kill()
sys.exit(len(FEHLER)>0)
