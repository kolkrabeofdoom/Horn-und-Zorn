# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Balance: viele Matches KI gegen KI, ohne zu zeichnen. Aufruf: python3 test/balance.py [Matches je Paarung] [Staerke 0-2, mehrere mit Komma] [Prozesse]
Jede Paarung wird zur Haelfte mit vertauschten Seiten gespielt. Gezaehlt werden Matches (zwei Siegrunden) und einzelne Runden."""
import sys,time,json,subprocess,os,math
from multiprocessing import Pool
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS="""async([N,lvl])=>{const {ai}=await import('./js/fight.js'),F=__g.FIGHTERS,no=()=>{},out=[],err=[];__g.setMode('duel');__g.au.S.speech=false;
await __g.startMatch(F[0],F[1],'klippe');const G0=__g.G,P=G0.f[0].constructor.prototype;P.draw=no;const fx=G0.fx;for(const k of ['burst','ring','shock','light','flash'])fx[k]=no;fx.P.emit=no;
for(let a=0;a<6;a++)for(let b=a+1;b<6;b++)for(let z=0;z<N;z++){const [l,r]=z%2?[b,a]:[a,b];await __g.startMatch(F[l],F[r],'klippe');const G=__g.G;G.ui=null;G.noFin=1;
 const m={l,r,lvl,rd:[],src:[{},{}],t:[]};const hit=G.hit;G.hit=function(x,y,s,...q){const h=y.hp,R=hit.call(this,x,y,s,...q),d=h-y.hp;if(d>0){const k=s.sup?'super':s.sp?'spezial':(x.st==='held'||s.unb?'wurf':'schlag');m.src[x.i][k]=(m.src[x.i][k]||0)+d}return R};
 let k=0;try{while(G.f[0].wins<2&&G.f[1].wins<2&&k<60000){while(G.phase!=='fight'&&k<60000){if(G.phase==='intro')G.pt=119;G.step([ai(G.f[0],lvl),ai(G.f[1],lvl)]);k++}
  let n=0;while(G.phase==='fight'&&k<60000){G.step([ai(G.f[0],lvl),ai(G.f[1],lvl)]);k++;n++}
  if([G.f[0].x,G.f[0].hp,G.f[1].x,G.f[1].hp].some(v=>!isFinite(v)))throw Error('NaN');
  m.rd.push(G.winner?G.winner.i:-1);m.t.push(n/60);if(G.phase==='time')m.zeit=(m.zeit||0)+1;if(G.f[0].wins<2&&G.f[1].wins<2){G.slow=1;G.startRound()}else if(G.f[0].wins===G.f[1].wins){G.f.forEach(f=>f.wins=1);G.startRound()}}}
 catch(e){err.push(F[l].id+'/'+F[r].id+': '+(e.stack||e).slice(0,300));continue}
 if(k>=60000){err.push('haengt '+F[l].id+'/'+F[r].id+' '+G.phase);continue}m.w=G.f[0].wins>G.f[1].wins?0:1;out.push(m)}
return {out,err,ids:F.map(f=>f.id)}}"""
def job(a):
    from playwright.sync_api import sync_playwright
    n,lvl,port=a
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_page(bypass_csp=True,viewport={'width':320,'height':180});g.set_default_timeout(0);g.add_init_script('window.__man=1')
        g.goto(f'http://localhost:{port}/index.html?test&q=0');g.wait_for_function('window.__ok');r=g.evaluate(JS,[n,lvl]);b.close();return r
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 20;L=[int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '1').split(',')];W=int(sys.argv[3]) if len(sys.argv)>3 else 2;port=8131
    srv=subprocess.Popen(['python3','-m','http.server','--bind','127.0.0.1',str(port),'-d',ROOT+'/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6);t0=time.time()
    try:
        jobs=[(max(2,2*round(n/len(L)/W/2)),l,port) for l in L for _ in range(W)]
        with Pool(W) as P: R=P.map(job,jobs,chunksize=1)
    finally: srv.kill()
    ids=R[0]['ids'];M=[m for r in R for m in r['out']];err=[e for r in R for e in r['err']];k=len(ids)
    json.dump(M,open('/tmp/balance.json','w'))
    mw=[[0]*k for _ in ids];mn=[[0]*k for _ in ids];rw=[[0]*k for _ in ids];rn=[[0]*k for _ in ids];side=[0,0];src=[{} for _ in ids];lv={l:[[0,0] for _ in ids] for l in L};lr={l:[[0,0] for _ in ids] for l in L};T=[];zeit=0
    for m in M:
        s=[m['l'],m['r']];w,l=s[m['w']],s[1-m['w']];mw[w][l]+=1;mn[w][l]+=1;mn[l][w]+=1;side[m['w']]+=1;T+=m['t'];zeit+=m.get('zeit',0)
        lv[m['lvl']][w][0]+=1;lv[m['lvl']][w][1]+=1;lv[m['lvl']][l][1]+=1
        for x in m['rd']:
            if x>=0: a,b=s[x],s[1-x];lr[m['lvl']][a][0]+=1;lr[m['lvl']][a][1]+=1;lr[m['lvl']][b][1]+=1;rw[a][b]+=1;rn[a][b]+=1;rn[b][a]+=1
        for i in (0,1):
            for q,v in m['src'][i].items(): src[s[i]][q]=src[s[i]].get(q,0)+v
    pc=lambda a,b:f'{100*a/b:4.0f}' if b else '   -'
    print(f'{len(M)} Matches, {len(T)} Runden in {time.time()-t0:.0f} s; Runde im Schnitt {sum(T)/len(T):.0f} s, {zeit} Zeitablaeufe, linke Seite gewinnt {100*side[0]/len(M):.0f} %');print('Runden gewonnen in %, Zeile gegen Spalte');print(' '*12+' '.join(f'{i[:6]:>6}' for i in ids)+'  Runden Matches  +/-   Schaden aus Schlag/Wurf/Spezial/Super'+('   Matches und Runden je Staerke' if len(L)>1 else ''))
    for i,x in enumerate(ids):
        a,b=sum(rw[i]),sum(rn[i]);c,d=sum(mw[i]),sum(mn[i]);S=src[i];ss=sum(S.values()) or 1
        print(f'{x:12}'+' '.join('     .' if i==j else f'  {pc(rw[i][j],rn[i][j])}' for j in range(k))+f'   {100*a/b:5.1f}   {100*c/d:5.1f}  {98/math.sqrt(b):3.1f}   '+'/'.join(f'{100*S.get(q,0)/ss:.0f}' for q in ['schlag','wurf','spezial','super'])+('   '+' '.join(pc(*lv[l][i]) for l in L)+'  | '+' '.join(f'{100*lr[l][i][0]/max(1,lr[l][i][1]):5.1f}' for l in L) if len(L)>1 else ''))
    print('Fehler:',len(err),err[:3])
