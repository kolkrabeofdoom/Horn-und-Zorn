# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Fingerbedienung: Steuerkreuz mit Rutschen und Schraegen, mehrere Finger. Dazu Bildschirmfotos nach /tmp/m*.png
import sys,time
from run import S
schlecht=0
def ok(name,wert,soll=True):
    global schlecht
    gut=wert==soll;schlecht+=not gut;print('ok   ' if gut else 'FEHLER',name,'' if gut else f'ist {wert} statt {soll}')
s=S(844,390,1,True);g=s.g;s.step(30);s.shot('/tmp/m0.png');cdp=g.context.new_cdp_session(g)
def finger(art,*P): cdp.send('Input.dispatchTouchEvent',{'type':'touch'+art,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]});time.sleep(.03)
s.ev("__g.setMode('two');void __g.startMatch(__g.FIGHTERS[2],__g.FIGHTERS[3],'wald')");g.wait_for_function("__g.screen=='fight'",timeout=90000);time.sleep(.5)
an=lambda:sorted(s.ev("[...document.querySelectorAll('#touch .on')].map(b=>b.textContent)"));H=390
mitte=lambda t:tuple(s.ev(f"(()=>{{const r=[...document.querySelectorAll('#touch button')].find(b=>b.textContent==='{t}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()"))
for t in '◄►▲▼': finger('Start',mitte(t));ok(f'Tipp auf {t}',an(),[t]);finger('End');ok(f'{t} losgelassen',an(),[])
r,o,l=mitte('►'),mitte('▲'),mitte('◄');schraeg=((r[0]+o[0])/2+6,(r[1]+o[1])/2-6)
finger('Start',r);finger('Move',schraeg);ok('Rutschen nach schraeg oben: beides',an(),sorted('►▲'));finger('Move',o);ok('weiter nach oben',an(),['▲']);finger('Move',l);ok('hinueber nach links',an(),['◄']);finger('End');ok('alles los',an(),[])
finger('Start',r,mitte('Schlag'));ok('Zwei Finger: laufen und schlagen',an(),sorted(['►','Schlag']));finger('End');ok('beide los',an(),[])
s.ev("(()=>{const G=__g.G;G.startRound();G.phase='fight';G.tempo=1;G.f[0].x=-3;G.f[1].x=3})()");finger('Start',r);s.step(10,False);finger('Move',schraeg);s.step(20,False);ok('Sprung nach vorn mit einem Daumen',s.ev("[__g.G.f[0].st,__g.G.f[0].vx>.03,__g.G.f[0].y>.5]"),['air',True,True]);finger('End')
finger('Start',r);s.ev("window.dispatchEvent(new Event('blur'))");ok('Fenster verloren: nichts bleibt gedrueckt',[an(),s.ev("__g.update(1/60,false),__g.G.f[0].I.r")],[[],0]);finger('End')
s.ev("(()=>{const G=__g.G;G.startRound();G.phase='fight'})()");s.step(100);s.shot('/tmp/m1.png')
s.ev("void __g.startMatch(__g.FIGHTERS[5],__g.FIGHTERS[1],'strasse')");time.sleep(.3);s.shot('/tmp/m2.png');g.wait_for_function("__g.screen=='fight'",timeout=90000);s.ev("(()=>{const G=__g.G;G.phase='fight';G.f[0].x=-1.6;G.f[1].x=1.6;G.f[0].meter=100;G.f[0].super()})()");s.step(115);s.shot('/tmp/m3.png')
print(s.err,s.ev("__g.renderer.info.memory"));s.close();sys.exit(schlecht>0)
