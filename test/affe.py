# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Der Affe an der Tastatur: wilde Zufallseingaben in Kaempfen und Menues, dabei werden Grundregeln ueberwacht.
Aufruf: python3 test/affe.py [Kaempfe] [Klicks] [Startwert]   Gleicher Startwert, gleicher Ablauf"""
import sys
from run import S
N,K,SAAT=[int(sys.argv[i]) if len(sys.argv)>i else d for i,d in ((1,60),(2,1500),(3,1))]
s=S(480,270,0);g=s.g
s.ev("""void(window.saat=n=>{let a=n>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})""")
KAMPF="""async([N,SAAT])=>{const F=__g.FIGHTERS,W=n=>Math.random()*n|0,funde={},zahl={phasen:{},zustaende:{},schritte:0},fund=(k,t)=>{const f=funde[k]||(funde[k]={n:0,t});f.n++};__g.au.S.speech=false;
const T='l r u d B P K H S X'.split(' '),MAXPHASE={intro:125,fight:75*60+99,ko:335,finish:485,cinema:900,end:195,time:205};
for(let z=0;z<N;z++){saat(SAAT*1000+z);const a=W(6),b=W(6),m=Math.random();__g.setMode(m<.6?'two':m<.8?'duel':'train');await __g.startMatch(F[a],F[b],z%7?'klippe':__g.STAGES[W(5)].id);const G=__g.G,wer=F[a].id+'/'+F[b].id+' #'+z;G.tempo=[.92,1.1,1.3][W(3)];G.lvl=W(3);if(m>.9)G.auto=1;G.timer=Math.min(G.timer,W(75*60));
 // Tasten: jede bleibt eine zufaellige Weile gedrueckt oder los
 const Z=[0,1].map(()=>Object.fromEntries(T.map(t=>[t,[0,W(60)]]))),wild=2+W(40);let ph='',seit=0,frei=[0,0],eis=[0,0],loch=[0,0],alt=0,fertig=0;G.onDone=g=>{const[x,y]=g.f;if(x.wins<2&&y.wins<2||x.wins===y.wins){g.round++;g.startRound()}else fertig=1};
 const st=G.step.bind(G);G.step=I=>{for(const i of [0,1]){if(i&&(m>=.6)||m>.9)continue;for(const t of T){const q=Z[i][t];if(--q[1]<=0){q[0]=+(Math.random()<(t==='B'||t==='d'?.25:.4));q[1]=1+W(wild);if(q[0])I[i][t+'_']=1}I[i][t]=q[0]}}if(G.phase==='finish'&&Math.random()<.02)G.finKey=['fin','hug'][W(2)];st(I);zahl.schritte++;
  if(G.phase!==ph||G.pt<alt){ph=G.phase;seit=0;zahl.phasen[ph]=(zahl.phasen[ph]||0)+1}alt=G.pt;if(!G.stop&&!G.freeze)seit++;if(m<.8&&seit>(MAXPHASE[ph]||1e9))fund('Phase haengt: '+ph,wer);
  for(const f of G.f){const i=f.i,w=wer+' '+f.f.id+' '+f.st+' '+ph;zahl.zustaende[f.st]=1;for(const k of ['x','y','vx','vy','hp','meter','red','stun','spin','ph'])if(!Number.isFinite(f[k]))fund('keine Zahl: '+k,w);for(const k in f.pose){const v=f.pose[k];if([v].flat().some(x=>!Number.isFinite(x)))fund('Haltung kaputt: '+k,w)}
   if(Math.abs(f.x)>6.71)fund('ausserhalb der Arena',w+' '+f.x);if(f.y<0||f.y>9)fund('Hoehe',w+' '+f.y);if(f.hp<0||f.hp>f.f.hp||f.meter<0||f.meter>100)fund('Leben oder Zorn ausserhalb',w+' '+f.hp+' '+f.meter);if(f.hp<=0&&ph==='fight')fund('tot, aber der Kampf laeuft',w);
   frei[i]=f.y>0&&!['air','atk','spec','launch','held'].includes(f.st)?frei[i]+1:0;if(frei[i]>110)fund('schwebt',w+' '+f.y);const U=f.u.U;eis[i]=U.uFrost.value>.05&&f.st!=='frozen'?eis[i]+1:0;if(eis[i]>30)fund('Eis klebt',w);loch[i]=U.uDis.value>0&&f.st!=='spec'&&ph!=='cinema'&&ph!=='end'&&ph!=='done'?loch[i]+1:0;if(loch[i]>3)fund('halb aufgeloest',w);
   if(f.st==='held'&&ph!=='cinema'&&ph!=='end'&&ph!=='done'&&f.op.hold!==f)fund('wird festgehalten, aber niemand haelt',w)}
  if(G.ents.length>260)fund('zu viele Effekte',wer+' '+G.ents.length);for(const e of G.ents)if(e.t>1200&&e.t<9000&&e!==G.prop)fund('Effekt endet nie',wer+' '+ph+' '+String(e.u).slice(0,160))};
 let n=0;try{const max=m<.8?26000:4000;while(!fertig&&n++<max){__g.update([1/240,1/144,1/75,1/60,1/30,.05,.13][W(7)],false);if(Math.random()<.0004)G.startRound()}if(!fertig&&m<.8)fund('Kampf endet nie',wer+' '+G.phase)}catch(e){fund('Absturz: '+e.message,wer+' '+(e.stack||'').slice(0,400))}
 zahl.effekte=Math.max(zahl.effekte||0,G.ents.length)}
return{funde,zahl,szene:__g.G.scene.children.length}}"""
r=g.evaluate(KAMPF,[N,SAAT]);F=dict(r['funde']);print(N,'Kaempfe,',r['zahl']['schritte'],'Schritte, Phasen',r['zahl']['phasen'],'\n Zustaende',' '.join(r['zahl']['zustaende']),'| Teile in der Szene',r['szene'])
# Menues: zufaellig klicken, tippen, Gamepad druecken, dazwischen spielen
MENUE="""async([K,SAAT])=>{saat(SAAT);const $=s=>document.querySelector(s),W=n=>Math.random()*n|0,funde={},weg=[],zahl={},fund=(k)=>{const f=funde[k]||(funde[k]={n:0,t:weg.slice(-14).join(' > ')});f.n++},da=e=>e.offsetParent&&!e.closest('[inert]'),warte=n=>new Promise(r=>setTimeout(r,n));addEventListener('error',e=>fund('Fehler: '+e.message));addEventListener('unhandledrejection',e=>fund('Fehler: '+(e.reason?.message||e.reason)));
document.addEventListener('click',e=>e.target.closest?.('a')&&e.preventDefault(),true);const P={buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0]};navigator.getGamepads=()=>[P];__g.au.S.speech=false;HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error('nein'));Element.prototype.requestFullscreen=()=>Promise.reject(Error('nein'));__g.title();
const TA=['Escape','Enter','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','KeyU','KeyI','KeyP','Tab'],taste=(c,t)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true,cancelable:true}));
for(let k=0;k<K;k++){const L=[...document.querySelectorAll('button,select,input')].filter(e=>da(e)&&!/installieren|Neue Fassung|Neu starten/.test(e.textContent)&&!e.closest('#touch')),q=Math.random();
 if(q<.45&&L.length){const e=L[W(L.length)];weg.push((e.textContent||e.id).slice(0,18));if(e.tagName==='SELECT'){e.selectedIndex=W(e.length);e.onchange?.()}else if(e.type==='range'){e.value=Math.random();e.oninput?.()}else e.click()}
 else if(q<.7){const c=TA[W(TA.length)];weg.push(c);taste(c,'keydown');__g.update(1/60,false);taste(c,'keyup')}
 else if(q<.85){const i=[0,1,2,3,9,12,13,14,15][W(9)];weg.push('Pad'+i);P.buttons[i].pressed=true;__g.update(1/60,false);P.buttons[i].pressed=false;__g.update(1/60,false)}
 else if(q<.88){weg.push('blur');dispatchEvent(new Event('blur'))}
 else if(q<.90&&__g.screen==='fight'&&!__g.paused){const G=__g.G;if(G.phase==='fight'&&!G.train){weg.push('KO');const w=G.f[W(2)];w.op.hp=1;w.op.inv=0;w.op.set('free');w.op.y=0;G.hit(w,w.op,{dmg:50,unb:1},0,1);}}
 const n=W(30)*W(8);for(let i=0;i<n;i++)__g.update(1/60,false);if(k%5===0||__g.screen==='vs')await warte(__g.screen==='vs'?60:0);if(Math.random()<.2)await warte(360);
 const S=__g.screen;zahl[S]=(zahl[S]||0)+1;const auf=!$('#dlg').hidden,sicht=['title','sel','vs'].filter(i=>!$('#'+i).hidden);if(S!=='fight'&&(sicht.length!==1||sicht[0]!==S)||S==='fight'&&sicht.length)fund('falscher Bildschirm: '+S+' zeigt '+sicht);
 if($('#hud').hidden!==(S!=='fight'))fund('Anzeige passt nicht zum Bildschirm');if(__g.paused&&!auf)fund('Pause ohne Dialog');if(__g.paused&&S!=='fight')fund('Pause ausserhalb des Kampfs');if(S==='fight'&&auf&&!__g.paused&&__g.G.phase!=='done')fund('Dialog mitten im Kampf ohne Pause');if(S==='fight'&&!auf&&__g.G.phase==='done')fund('Kampf vorbei, aber kein Ergebnis');if(S==='sel'&&auf)fund('Dialog vor der Auswahl');
 if(auf&&!$('#dlg').querySelector('button'))fund('Dialog ohne Ausgang');if(['title','sel'].includes(S)&&!document.querySelectorAll('#'+S+' button').length)fund('Sackgasse');if(!$('#fin').hidden&&S==='fight'&&__g.G.phase!=='finish')fund('Finisher-Knoepfe zur falschen Zeit');if($('#title').inert!==auf)fund('Sperre hinter dem Dialog stimmt nicht');
 try{const z=JSON.parse(localStorage.hornzorn||'{}');if(![0,1,2].includes(z.lvl??1)||![0,1,2].includes(z.tempo??1)||!(z.music>=0&&z.music<=1))fund('Einstellungen kaputt gespeichert')}catch{fund('Einstellungen unlesbar')}}
return{funde,zahl}}"""
r=g.evaluate(MENUE,[K,SAAT]);F.update(r['funde']);print(K,'Schritte in Menues, davon',r['zahl'])
for k,v in F.items(): print('FEHLER',k,f"({v['n']} mal)",v['t'])
if s.err: print('Meldungen',s.err[:3])
print('Nichts gefunden' if not F else f'{len(F)} Funde');s.close();sys.exit(bool(F))
