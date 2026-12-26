# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
import subprocess
which=sys.argv[1]
s=S(560,315,1)
s.ev("document.querySelector('#hud').style.display='none'")
fr={'spec':{'n':[17,30,56],'f':[14,24,34],'d':[14,30,48]},'sup':[60,90,130,175],'fin':[60,130,172,230]}
H={'kropotkina':'strasse','fabulosa':'klippe','foucorn':'server','mooswilda':'wald','huf9000':'server','ruediger':'vorstand'}
out=[]
for i,(f,st) in enumerate(H.items()):
    s.ev(f"__g.setMode('two');__g.startMatch(__g.FIGHTERS[{i}],__g.FIGHTERS[{(i+1)%6}],'{st}')");s.g.wait_for_function("__g.screen=='fight'")
    def reset(): s.ev("(()=>{const G=__g.G;G.startRound();G.phase='fight';G.f[0].x=-1.1;G.f[1].x=1.1})()");s.step(20,False)
    cases=[('n','S'),('f','S'),('d','S')] if which=='spec' else [('x','X')]
    for k,_ in cases:
        reset()
        if which=='spec': s.ev(f"__g.G.f[0].special('{k}')");L=fr['spec'][k]
        elif which=='sup': s.ev("__g.G.f[0].meter=100;__g.G.f[0].super()");L=fr['sup']
        else: s.ev("(()=>{const G=__g.G;G.winner=G.f[0];G.f[0].wins=2;G.f[1].set('dizzy');G.f[1].hp=0;G.phase='finish';G.pt=0;G.finKey='%s'})()"%(sys.argv[2] if len(sys.argv)>2 else 'fin'));L=fr['fin']
        t=0
        for n in L:
            s.step(n-t);t=n;fn=f'/tmp/g_{which}_{i}{k}{n}.png';s.shot(fn);out.append(fn)
        print(f,k,s.ev("__g.G.f.map(f=>[f.st,Math.round(f.hp)])"))
s.close()
cols={'spec':9,'sup':4,'fin':4}[which]
if which=='spec':
  for h in (0,1): subprocess.run(['montage',*out[h*27:h*27+27],'-tile','6x','-geometry','330x186+2+2',f'/tmp/m_spec{h}.png'])
else: subprocess.run(['montage',*out,'-tile','4x','-geometry','440x248+2+2',f'/tmp/m_{which}.png'])
