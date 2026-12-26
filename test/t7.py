# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
import time
s=S(640,360,0);g=s.g;g.keyboard.press('Shift');time.sleep(3);print(s.ev("__g.au.nowPlaying()"))
for st in ['klippe','strasse','wald','server','vorstand']:
    s.ev(f"__g.setMode('duel');__g.startMatch(__g.FIGHTERS[0],__g.FIGHTERS[1],'{st}')");g.wait_for_function("__g.screen=='fight'",timeout=60000);time.sleep(2.5);print(st,s.ev("__g.au.nowPlaying()"))
g.keyboard.press('Escape');g.click('.act button');s.ev("__g.title()");time.sleep(1);print(s.ev("__g.au.nowPlaying()"))
g.route('**/server.mp3',lambda r:r.abort());s.ev("__g.au.music('klippe')");time.sleep(1.5)
print('err',s.err);s.close()
