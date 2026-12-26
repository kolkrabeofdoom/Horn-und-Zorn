# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
import time
s=S(1280,720,1);g=s.g
g.add_style_tag(content='*{animation-duration:.01s!important}')
g.click('[data-m=duel]');s.step(40);s.shot('/tmp/u_sel.png')
g.click('#grid button:nth-child(4)');s.step(5,False);g.click('#grid button:nth-child(6)');s.step(30);s.shot('/tmp/u_stage.png')
g.click('#stg button:nth-child(5)');g.click('#go');time.sleep(.02);s.shot('/tmp/u_vs.png')
g.wait_for_function("__g.screen=='fight'",timeout=60000);s.step(130,False)
# echte Tasten
s.ev("__g.G.f[1].x=0.2;__g.G.f[0].x=-.8;__g.G.f[1].hp=1000");import itertools
for k in ['j','j','k','k','u']:
    g.keyboard.down(k);s.step(1,False);g.keyboard.up(k);s.step(9,False)
print('combo',s.ev("[__g.G.f[0].combo,__g.G.f[0].maxCombo,__g.G.f[1].hp]"))
s.step(1);s.shot('/tmp/u_fight.png')
g.keyboard.press('Escape');s.step(2);s.shot('/tmp/u_pause.png');g.click('.act button:nth-child(2)');s.shot('/tmp/u_help.png');g.keyboard.press('Escape');s.step(2)
s.ev("(()=>{const G=__g.G;G.f[0].wins=1;G.f[1].hp=1;G.clear();G.f[0].set('free');G.f[0].y=0;G.f[0].x=-.5;G.f[1].x=G.f[0].x+1;G.f[1].inv=0;G.f[1].set('free');G.hit(G.f[0],G.f[1],{dmg:50},0,1.2)})()")
s.step(210);print(s.ev("__g.G.phase"));s.shot('/tmp/u_fin.png');g.keyboard.down('Space');s.step(1,False);g.keyboard.up('Space');s.step(190);s.shot('/tmp/u_hug.png');print(s.ev("__g.G.phase"));s.step(520);s.shot('/tmp/u_res.png');print(s.ev("[__g.G.phase,document.querySelector('#box').innerText]"))
s.close()
s=S(844,390,1,True);g=s.g;s.step(30);s.shot('/tmp/m_title.png');g.tap('[data-m=arcade]');s.step(30);s.shot('/tmp/m_sel.png');g.tap('#grid button:nth-child(2)');g.wait_for_function("__g.screen=='fight'",timeout=60000);s.step(150);s.shot('/tmp/m_fight.png');s.close()
s=S(400,760,1,True);g=s.g;s.step(30);s.shot('/tmp/p_title.png');g.tap('[data-m=duel]');s.step(30);s.shot('/tmp/p_sel.png');s.ev("__g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[2],'wald')");g.wait_for_function("__g.screen=='fight'",timeout=60000);s.step(150);s.shot('/tmp/p_fight.png');s.close()
