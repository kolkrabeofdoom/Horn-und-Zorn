# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Sucht zu starke Einzelattacken: eine Seite wiederholt stur denselben Angriff (und blockt dazwischen), die andere ist die normale KI.
Aufruf: python3 test/spam.py [Runden je Gegner] [Staerke der KI] [Prozesse]"""
import sys,time,subprocess,os
from multiprocessing import Pool
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS="""async([N,lvl,ids])=>{const {ai}=await import('./js/fight.js'),F=__g.FIGHTERS,no=()=>{},res={};__g.setMode('duel');__g.au.S.speech=false;await __g.startMatch(F[0],F[1],'klippe');const G0=__g.G,P=G0.f[0].constructor.prototype;P.draw=no;const fx=G0.fx;for(const k of ['burst','ring','shock','light','flash'])fx[k]=no;fx.P.emit=no;
const B=()=>({l:0,r:0,u:0,d:0,B:0,P_:0,K_:0,H_:0,S_:0,X_:0,u_:0}),R={P:1.0,K:1.35,H:1.7,dK:1.3,dH:1.05,T:.85,aH:1.6,n:99,f:2.4,d:99};
const bot=(me,mv,blk,t)=>{const I=B(),G=me.G;if(!G.can(me))return I;const fw=me.op.x>me.x?'r':'l',d=me.dist;if(me.st==='air'){if(mv==='aH'&&me.vy<.03)I.H_=1;return I}if(me.st!=='free'&&!(mv==='P'&&me.st==='atk')){I.B=blk;return I}if(me.op.st==='down'||me.op.st==='getup'){I.B=blk;return I}
 if('nfd'.includes(mv)){if(me.cd>0||d>R[mv]){if(d>R[mv])I[fw]=1;else I.B=blk;return I}I.S_=1;if(mv==='f')I[fw]=1;if(mv==='d')I.d=1;return I}
 if(d>R[mv]){I[fw]=1;return I}if(mv==='aH'){I.u_=I.u=1;I[fw]=1;return I}if(mv==='T'){I.B=1;I.P_=1;return I}if(mv[0]==='d')I.d=1;I[mv.slice(-1)+'_']=1;return I};
for(const a of ids)for(const mv of ['P','K','H','dK','dH','T','aH','n','f','d']){let w=0,n=0;for(let b=0;b<6;b++){if(a===b)continue;await __g.startMatch(F[a],F[b],'klippe');const G=__g.G;G.ui=null;G.noFin=1;for(let z=0;z<N;z++){G.f[0].wins=G.f[1].wins=0;G.slow=1;G.startRound();G.pt=119;let k=0;while((G.phase==='intro'||G.phase==='fight')&&k++<6000)G.step([bot(G.f[0],mv,1,k),ai(G.f[1],lvl)]);n++;if(G.winner===G.f[0])w++;G.winner=null}}(res[F[a].id]=res[F[a].id]||{})[mv]=Math.round(100*w/n)}return res}"""
def job(a):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_page(bypass_csp=True,viewport={'width':320,'height':180});g.set_default_timeout(0);g.add_init_script('window.__man=1');g.on('pageerror',lambda e:print('ERR',e))
        g.goto('http://localhost:8132/index.html?test&q=0');g.wait_for_function('window.__ok');r=g.evaluate(JS,a);b.close();return r
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 6;l=int(sys.argv[2]) if len(sys.argv)>2 else 1;W=int(sys.argv[3]) if len(sys.argv)>3 else 2
    srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1','8132','-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
    try:
        with Pool(W) as P: R=P.map(job,[[n,l,list(range(i,6,W))] for i in range(W)],chunksize=1)
    finally: srv.kill()
    A={k:v for r in R for k,v in r.items()};K=['P','K','H','dK','dH','T','aH','n','f','d'];N=['Schlag','Tritt','Horn','Feger','AufwH','Wurf','Sturz','Spez','VorSp','RunSp']
    print(f'Gewonnene Runden in % gegen KI-Staerke {l}, je {n*5} Runden');print(' '*12+' '.join(f'{x:>6}' for x in N))
    for f in ['kropotkina','fabulosa','foucorn','mooswilda','huf9000','ruediger']: print(f'{f:12}'+' '.join(f'{A[f][k]:6}' for k in K))
