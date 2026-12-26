# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
s=S(1280,720,2);g=s.g;g.add_style_tag(content='.x{}')
s.ev("__g.setMode('duel');__g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[5],'strasse')");g.wait_for_function("__g.screen=='fight'",timeout=90000);s.step(125,False)
s.ev("(()=>{const G=__g.G;G.f[0].x=-.7;G.f[1].x=.6;G.f[1].set('free')})()")
g.keyboard.down('l');s.step(1,False);g.keyboard.up('l');s.step(18);s.shot('/tmp/v1.png');print(s.ev("__g.G.f.map(f=>[f.st,f.hp])"))
def ko(): s.ev("(()=>{const G=__g.G;G.clear();G.phase='fight';G.f[0].wins=1;G.f.forEach((f,i)=>{f.set('free');f.y=0;f.x=i?.6:-.6;f.inv=0});G.f[1].hp=1;G.hit(G.f[0],G.f[1],{dmg:50,unb:1},0,1.2)})()");s.step(10,False); 
ko()
for i in range(60):
    if s.ev("__g.G.phase")=='finish':break
    s.step(10,False)
s.step(30,False);g.keyboard.down('Space');s.step(1,False);g.keyboard.up('Space');s.step(190);print(s.ev("[__g.G.phase,__g.G.hugged]"));s.shot('/tmp/v2.png')
for i in range(80):
    if s.ev("__g.G.phase")=='done':break
    s.step(10,False)
print(s.ev("document.querySelector('#box').innerText"));g.click('.act button');g.wait_for_function("__g.screen=='fight'",timeout=90000);print('revanche ok',s.ev("__g.G.f.map(f=>f.hp)"))
# Turnier komplett durchgewinnen
s.setq=s.ev("__g.setQ(0)");s.ev("__g.setMode('arcade');__g.sel.a=1;__g.startArcade()")
for k in range(5):
    g.wait_for_function("__g.screen=='fight'",timeout=90000);s.step(130,False);ko();done=0
    for i in range(90):
        if s.ev("__g.G.phase")=='finish' and not done: done=1;g.keyboard.down('u');s.step(1,False);g.keyboard.up('u')
        if s.ev("__g.G.phase")=='done':break
        s.step(10,False)
    print(k,s.ev("[__g.G.f[1].f.id,document.querySelector('#box').innerText.slice(0,160)]"));g.click('.act button')
print('screen',s.ev('__g.screen'));print('Fehler:',s.err);s.close()
