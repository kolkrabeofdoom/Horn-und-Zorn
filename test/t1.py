# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
s=S()
s.step(120);s.shot('/tmp/t_title.png')
s.ev("__g.setMode('duel');__g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[1],'klippe')");s.g.wait_for_function("__g.screen=='fight'")
s.ev("__g.G.auto=1");s.step(60);s.shot('/tmp/t_f1.png');s.step(200);s.shot('/tmp/t_f2.png')
print(s.ev("[__g.G.phase,__g.G.f.map(f=>[f.st,f.x,f.y,f.hp,f.meter])]"));s.close()
