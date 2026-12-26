# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import json,glob,subprocess,re,numpy as np
from scipy.signal import stft
SR=44100;U='wav/'
T={'menu':('Horn__Zorn_Titelthema','9c571240'),'klippe':('Regenbogenklippe','44b7fdd9'),'strasse':('Rossa_Stra_e_161','9c4b51fd'),'wald':('Pilzwald','5bcaf29c'),'server':('Serverraum_404','a12f1ec9'),'vorstand':('Vorstandsetage','d0bf0a6f')}
A={}
for f in glob.glob('analyse/*.txt'):
    try:
        j=json.load(open(f))
        if j.get('beats'):A[j['audio_id'][:8]]=j
    except Exception:pass
out={}
for k,(fn,aid) in T.items():
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',U+fn+'.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    dur=len(x)/SR;m=x.mean(1);hop=1024
    f,_,Z=stft(m,SR,nperseg=4096,noverlap=4096-hop);M=np.abs(Z)
    e=np.unique(np.geomspace(4,1500,60).astype(int));F=np.log1p(200*np.stack([M[a:b].mean(0) for a,b in zip(e[:-1],e[1:])]));F-=F.mean()
    db=[b['time_s'] for b in A[aid]['beats'] if b['bar_position']==1];per=np.median(np.diff(db));W=int(2*per*SR/hop)
    def sim(a,b):
        i,j=int(a*SR/hop),int(b*SR/hop);n0=min(W,i);p,q=F[:,i-n0:i+W],F[:,j-n0:j+W];n=min(p.shape[1],q.shape[1])
        if j+W//2>F.shape[1]:return -1
        p,q=p[:,:n],q[:,:n];return float((p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()+1e-9))
    h2=128;f2,_,Z2=stft(m,SR,nperseg=1024,noverlap=1024-h2);Q=np.log1p(100*np.abs(Z2));ed=[0,4,12,40,120,513]
    B=np.stack([Q[u:v].mean(0) for u,v in zip(ed[:-1],ed[1:])]);FL=np.maximum(0,B[:,3:]-B[:,:-3]);kk=np.hanning(7);kk/=kk.sum();FL=np.stack([np.convolve(r,kk,'same') for r in FL]);fr=SR/h2
    def ons(a,b):
        n=int(4*per*fr);i=int(a*fr);j=int(b*fr);n=min(n,FL.shape[1]-j-int(.1*fr));r=FL[:,i:i+n];r=r-r.mean(1,keepdims=True);R=int(.09*fr);best=(-1,0)
        for d in range(-R,R+1):
            if j+d<0:continue
            t=FL[:,j+d:j+d+n];t=t-t.mean(1,keepdims=True);c=float((r*t).sum()/np.sqrt((r*r).sum()*(t*t).sum()+1e-9))
            if c>best[0]:best=(c,d/fr)
        return best
    cand=[]
    for ia,a in enumerate(db):
        if a>dur*.45 or a<.5:continue
        for ib,b in enumerate(db):
            if b-a<44 or b>dur-3*per:continue
            nb=ib-ia;cand.append((sim(a,b)+.0008*(b-a)+(.05 if nb%4==0 else 0)+(.03 if nb%8==0 else 0),a,b,nb))
    best=[];n=int(4*per*fr);F0=FL-FL.mean(1,keepdims=True);en=np.convolve((F0**2).sum(0),np.ones(n),'valid')
    for ia,a in enumerate(db):
        i=int(a*fr)
        if a>dur*.5 or a<.5 or i+n>F0.shape[1]:continue
        r=F0[:,i:i+n];from_=sum(np.correlate(F0[q],r[q],'valid') for q in range(len(F0)))/np.sqrt((r*r).sum()*en+1e-9)
        lo,hi=int((a+44)*fr),min(len(from_)-1,int((dur-2.5*per)*fr))
        if hi<=lo:continue
        o=np.argsort(-from_[lo:hi])[:12]+lo
        for q in o:
            b=q/fr;c=float(from_[q]);best.append((c+.35*sim(a,b)+.0006*(b-a),a,b,round((b-a)/per,2),c,0))
    s,a,b,nb,ec,dd=max(best);i=int(a*SR);j=int((b+dd)*SR)
    if k=='server':i=int(15.08431*SR);j=int(62.07732*SR)
    full=k in('menu','klippe')
    L=int(.35*SR);rr=m[i:i+L];rg=range(-int(.006*SR),int(.006*SR));c=[float(np.dot(rr,m[j+d:j+d+L])/np.sqrt((rr*rr).sum()*(m[j+d:j+d+L]**2).sum()+1e-9)) for d in rg];j+=rg[int(np.argmax(c))];d=j-int(b*SR);print('   takte',nb,'sim',round(sim(a,b),2))
    if full:
        i=int(max(0,db[0]-.02)*SR);last=np.nonzero(np.abs(m)>.004)[0][-1]/SR;bars=[q for q in db if q<=last+.15];bar=np.median(np.diff(db));end=bars[-1] if last-bars[-1]<.6*bar else bars[-1]+bar;j=int((end-.02)*SR)
        body=np.zeros((j,2),np.float32);n=min(j,len(x));body[:n]=x[:n];tail=np.abs(m[max(0,n-int(.4*SR)):n]).mean();X=int(1.1*SR);body[-X:]*=(np.cos(np.linspace(0,np.pi/2,X))**1.2)[:,None].astype(np.float32);c=[0];ec=0;d=0;print('   komplett, Ende',round(last,2),'Pegel vor Ende',round(float(tail),3))
    else:
        X=min(int(.09*SR),i-1);w=np.linspace(0,1,X)[:,None];body=x[:j].copy();g=(np.cos(w*np.pi/2),np.sin(w*np.pi/2)) if max(c)<.5 else (1-w,w);body[-X:]=body[-X:]*g[0]+x[i-X:i]*g[1]
    y=np.concatenate([body,x[i:i+int(.5*SR)]])
    p=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-af','ebur128','-f','null','-'],input=y.tobytes(),capture_output=True).stderr.decode();lu=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',p)[-1]);gain=10**((-15-lu)/20);pk=np.abs(y).max()*gain
    if pk>.97:gain*=.97/pk
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-b:a','160k','-map_metadata','-1',f'site/music/{k}.mp3'],input=(y*gain).astype(np.float32).tobytes(),check=True)
    out[k]=[round(i/SR,5),round(j/SR,5)];print(k,'dur',round(dur,1),'lufs',lu,'gain',round(gain,2),'loop',out[k],'onset',round(ec,2),'bars',round((j-i)/SR/per,2),'corr',round(max(c),2),'shift ms',round(d/SR*1000,1))
json.dump(out,open('loops.json','w'))
