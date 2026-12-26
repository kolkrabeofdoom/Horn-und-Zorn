# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Menues, Dialoge, Gamepad, kaputte Einstellungen, Hintergrund: python3 test/menue.py
import sys,json,time
from run import S,ROOT,PORT
gut=0;schlecht=[]
def ok(name,wert,soll=True):
    global gut
    if wert==soll: gut+=1;print('ok   ',name)
    else: schlecht.append(name);print('FEHLER',name,'ist',wert,'statt',soll)
s=S(960,540,0);g=s.g;zu="document.querySelector('#dlg').hidden"
def kampf(a=0,b=1,m='two'): s.ev(f"__g.setMode('{m}');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'klippe')");g.wait_for_function("__g.screen=='fight'",timeout=90000)
def ergebnis(): kampf();s.ev("(()=>{const G=__g.G;G.f[0].wins=2;G.f[1].wins=0;G.phase='end';G.pt=0;G.endT=2})()");s.step(4,False)
fokus=lambda:s.ev("document.activeElement?.textContent||document.activeElement?.id||''")
# Gamepad nachstellen: s.pad(taste) drueckt kurz
g.evaluate("()=>{window.P={buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0],connected:true};navigator.getGamepads=()=>[window.P]}")
def pad(n): s.ev(f"(()=>{{P.buttons[{n}].pressed=true;__g.update(1/60,false);P.buttons[{n}].pressed=false;__g.update(1/60,false)}})()")
A,B,HOCH,RUNTER,LINKS,RECHTS,START=0,1,12,13,14,15,9
# --- Ergebnis
ergebnis();ok('Ergebnis erscheint',s.ev(zu),False);ok('Erster Knopf hat den Fokus',fokus(),'Revanche')
g.keyboard.press('ArrowRight');ok('Ergebnis: Pfeiltaste wandert',fokus(),'Andere Einhörner')
time.sleep(.5);pad(RECHTS);ok('Ergebnis: Gamepad wandert',fokus(),'Hauptmenü');pad(LINKS);pad(A);ok('Andere Einhoerner: Dialog ist zu, Auswahl offen',[s.ev(zu),s.ev('__g.screen')],[True,'sel'])
s.ev("document.querySelector('#dlg').hidden=true;__g.title()")
# --- Pause bei "Und jetzt?"
kampf();s.ev("(()=>{const G=__g.G;G.phase='ko';G.pt=60;G.winner=G.f[0];G.f[0].wins=2;G.f[1].hp=0;G.f[1].set('down')})()");s.step(40,False);ok('Frage steht da',s.ev("document.querySelector('#fin').hidden"),False)
g.keyboard.press('Escape');s.ev("[...document.querySelectorAll('.act button')].pop().click()");kampf();ok('Neuer Kampf ohne alte Finisher-Knoepfe',s.ev("document.querySelector('#fin').hidden"))
# --- Pause, Fokus bleibt im Dialog
g.keyboard.press('Escape');ok('Esc haelt an',[s.ev(zu),fokus()],[False,'Weiter'])
drin=[]
for _ in range(9): g.keyboard.press('Tab');drin.append(s.ev("!document.activeElement||document.activeElement===document.body||!!document.activeElement.closest('#dlg')"))
ok('Tab bleibt im Dialog',all(drin));ok('Dialog ist als solcher ausgezeichnet',s.ev("(()=>{const d=document.querySelector('#dlg');return [d.getAttribute('role'),d.getAttribute('aria-modal')]})()"),['dialog','true'])
n=s.ev("(()=>{const f=__g.fx.render;window.nb=0;__g.fx.render=function(){nb++;return f.call(this)};delete window.__man;return 0})()");time.sleep(1.5);s.ev('nb=0');time.sleep(1);ok('Pause zeichnet nicht weiter',s.ev('nb')<=2);s.ev("window.dispatchEvent(new Event('resize'))");time.sleep(.6);ok('Nach Groessenaenderung kommt ein neues Standbild',s.ev('nb')>0);s.ev('window.__man=1')
# --- Einstellungen mit dem Gamepad
s.ev("[...document.querySelectorAll('.act button')][2].click()");time.sleep(.5);s.ev("document.querySelector('#o4').focus()");v=s.ev("document.querySelector('#o4').value");pad(A);ok('Gamepad schaltet ein Auswahlfeld weiter',s.ev("document.querySelector('#o4').value"),str((int(v)+1)%3));ok('und das wird gespeichert',s.ev("JSON.parse(localStorage.hornzorn).lvl"),(int(v)+1)%3)
s.ev("document.querySelector('#o1').focus()");v=s.ev("+document.querySelector('#o1').value");pad(A);ok('Gamepad verstellt einen Regler',s.ev("+document.querySelector('#o1').value")!=v)
ok('Link zum Quellcode',s.ev("document.querySelector('#box a')?.href"),'https://github.com/kolkrabeofdoom/Horn-und-Zorn')
g.keyboard.press('Escape');ok('Esc fuehrt zurueck in den Kampf',[s.ev(zu),s.ev('__g.screen')],[True,'fight'])
# --- Hintergrund: Kampf haelt an, Ton schweigt
g.keyboard.press('Shift');s.step(2,False);time.sleep(.3);ok('Ton laeuft',s.ev('__g.au.nowPlaying().state'),'running')
s.ev("(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.weg});window.weg=true;document.dispatchEvent(new Event('visibilitychange'))})()");time.sleep(.4)
ok('Im Hintergrund: Pause und Ruhe',[s.ev(zu),s.ev('__g.au.nowPlaying().state')],[False,'suspended']);s.ev("(()=>{window.weg=false;document.dispatchEvent(new Event('visibilitychange'))})()");time.sleep(.4);ok('Zurueck: Ton ist wieder da',s.ev('__g.au.nowPlaying().state'),'running')
# --- Grafikkarte weg
s.ev("__g.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()");time.sleep(.5);ok('Grafik-Aussetzer: Hinweis mit Neustart',s.ev("document.querySelector('#box').textContent.includes('Neu starten')"))
s.err=[];s.close()
# --- Kaputte Einstellungen
def laden(ls=None,q='&q=0'):
    from playwright.sync_api import sync_playwright
    import subprocess,os
    srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1',PORT,'-d',os.environ.get('SITE',ROOT+'/site')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.5)
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);c=b.new_context(bypass_csp=True,viewport={'width':480,'height':270});c.add_init_script('window.__man=1;'+(f'if(!sessionStorage.x){{sessionStorage.x=1;localStorage.hornzorn={json.dumps(ls)}}}' if ls else ''));t=c.new_page();fe=[];t.on('pageerror',lambda e:fe.append(str(e)[:90]))
        try:
            t.goto(f'http://127.0.0.1:{PORT}/?test{q}');t.wait_for_function('window.__ok',timeout=25000);t.evaluate("(()=>{__g.setMode('duel');document.dispatchEvent(new Event('x'));void __g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[1],'klippe')})()");t.wait_for_function("__g.screen=='fight'",timeout=25000);t.mouse.click(5,5);t.evaluate("for(let i=0;i<200;i++)__g.update(1/60,false)");r=fe or 'laeuft'
        except Exception as e: r=fe or str(e)[:90]
        b.close()
    srv.kill();return r
for name,ls,q in [('Muell statt JSON','{{{',''),('Zahl statt Objekt','5','&q=0'),('null','null','&q=0'),('Stufen ausserhalb',json.dumps(dict(q='9',lvl=9,tempo=-3)),''),('Text in den Reglern',json.dumps(dict(music='laut',fx=None,lvl='2',tempo=[],hugs={},wins='<b>')),'&q=0'),('?q=9',None,'&q=9'),('?q=quatsch',None,'&q=quatsch'),('?q=',None,'&q=')]: ok('Kaputte Einstellung, '+name,laden(ls,q),'laeuft')
print(f'{gut} gut, {len(schlecht)} Fehler');sys.exit(len(schlecht)>0)
