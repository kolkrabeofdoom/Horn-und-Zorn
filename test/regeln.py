# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Randfaelle der Kampfregeln, jeder war einmal ein Fehler: python3 test/regeln.py
import sys
from run import S
s=S(320,180,0);g=s.g;gut=0;schlecht=[]
def ok(name,wert,soll=True):
    global gut
    if wert==soll: gut+=1;print('ok   ',name)
    else: schlecht.append(name);print('FEHLER',name,'ist',wert,'statt',soll)
def kampf(a,b,st='klippe'): s.ev(f"__g.setMode('two');void __g.startMatch(__g.FIGHTERS[{a}],__g.FIGHTERS[{b}],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=90000)
# lage: Aufstellung (JS, kennt G, a, b), n: Schritte, danach wert (JS)
def lauf(lage,n,wert='0'): return s.ev(f"(()=>{{const G=__g.G,[a,b]=G.f;G.startRound();G.f.forEach(f=>f.wins=0);G.phase='fight';G.tempo=1;G.acc=G.pt=0;G.winner=null;G.finKey=null;a.x=-.55;b.x=.55;const los=n=>{{for(let i=0;i<n;i++)__g.update(1/60,false)}};{lage};los({n});return {wert}}})()")
finish="const fin=()=>{a.wins=2;G.winner=a;b.hp=0;b.set('dizzy');G.phase='finish';G.pt=0}"
kampf(0,1)
for wer in 'ab': ok(f'Nach Ablauf der Zeit springt {wer}: beide landen',lauf(f"b.hp-=100;G.timer=1;los(26);{wer}.set('air');{wer}.vy=.186",130,'[a.y,b.y]'),[0,0])
ok('Zeit laeuft mitten im Wurf ab: beide landen',lauf("a.go('TH');los(12);G.timer=2",150,'[a.hold?1:0,a.y,b.y]'),[0,0,0])
ok('Werfer wird mitten im Wurf getroffen: beide landen',lauf("a.go('TH');los(26);G.hit(b,a,{dmg:5,unb:1},a.x,1)",120,'[a.y,b.y]'),[0,0])
ok('Wurf bei "Und jetzt?" beendet den Kampf',lauf(finish+";fin();a.go('TH');los(60)",0,"[G.phase,b.st==='free']"),['end',False])
ok('Umarmen beim Laufen: beide kommen an',lauf(finish+";fin();a.x=-2.5;b.x=1;a.vx=-.05;G.finKey='hug';los(190)",0,"[Math.abs(a.x-b.x)<.8,document.querySelector('#big b').textContent]"),[True,'Umarmung'])
ok('Umarmen an der Wand',lauf(finish+";fin();b.x=6.7;a.x=5.9;G.finKey='hug';los(230)",0,"[Math.abs(a.x-b.x)<.8,document.querySelector('#big b').textContent]"),[True,'Umarmung'])
ok('Umarmen im allerletzten Moment',lauf(finish+";fin();while(G.pt<480)los(1);G.finKey='hug';los(1)",60,'G.phase'),'cinema')
ok('Eingefroren bis zum Schluss: Eis ist weg',lauf("b.hp-=50;b.set('frozen');b.stun=500;los(20);G.timer=2",120,'b.u.U.uFrost.value'),0)
ok('Doppeltipp waehrend des Taumelns: kein Sprint danach',lauf("b.set('hit');b.stun=50;b.dq=0;for(const r of [1,0,1,0]){b.input({r});};los(1)",70,"b.st+(Math.abs(b.x-.55)<.6)"),'freetrue')
ok('Kein Angriff vor dem Gong',lauf("G.phase='intro';G.pt=0;a.dir=1;a.set('dash');a.buf.P=99;a.x=-3;los(12)",0,"a.st==='atk'"),False)
ok('Zusammengestossene Geschosse treffen nicht mehr',lauf("a.x=-1.2;b.x=1.2;a.special('n');b.special('n');b.spec=null;b.set('free');los(17);const p=G.ents.filter(e=>e.pr);p.forEach(e=>e.t=9999);const h=b.hp;p.forEach(e=>e.x=b.x-.2);los(3)",0,'b.hp===h&&!G.ents.some(e=>e.pr)'))
# Superangriff erledigt den Gegner mit dem ersten Treffer: Die Frage "Und jetzt?" muss trotzdem gestellt werden und stehen bleiben
for i in range(6):
    if i: kampf(i,(i+1)%6)
    ok(f'Super als letzter Treffer, Figur {i}: Finisher bleibt moeglich',lauf("a.wins=1;b.hp=12;a.meter=100;a.super();let n=0;while(G.phase!=='finish'&&n++<900)los(1);los(150)",0,"G.phase"),'finish')
    if i==2: ok('Foucorn beim Verschwinden getroffen: wieder ganz da',lauf("a.special('f');los(3);G.hit(b,a,{dmg:5},a.x,1);los(2)",0,'a.u.U.uDis.value'),0)
    if i==5: ok('Ruediger: unterbrochenes Aussaugen wirkt spaeter nicht nach',lauf("a.special('f');let n=0;while(!(a.suck>5)&&n++<90)los(1);G.hit(b,a,{dmg:5},a.x,1);los(80);a.x=-5;b.x=5;a.cd=0;b.set('free');b.y=0;const h=b.hp;a.special('f');los(3)",0,'[n<90,b.hp===h]'),[True,True])
print(f'{gut} gut, {len(schlecht)} Fehler');s.close();sys.exit(len(schlecht)>0)
