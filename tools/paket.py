# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
# Baut aus site/ zwei weitergebbare Fassungen nach out/: ZIP fuer jeden Webserver und eine einzelne HTML-Datei zum Doppelklicken
# Vorher einmal: npm install
import os,sys,re,shutil,base64,subprocess,zipfile
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=R+'/site';ES=shutil.which('esbuild',path=R+'/node_modules/.bin') or sys.exit('esbuild fehlt, bitte einmal npm install aufrufen')
def lies(p):
    with open(p,encoding='utf8') as f: return f.read()
def schreib(p,t):
    with open(p,'w',encoding='utf8',newline='\n') as f: f.write(t)
os.makedirs(R+'/out',exist_ok=True)
subprocess.run([sys.executable,R+'/tools/sw.py'],check=True)
h=lies(O+'/index.html')
def sub(h,pat,new,n=1):
    h2,k=re.subn(pat,lambda m:new,h);assert k==n,(pat,k);return h2
I=r'<script type="importmap">.*?</script>'
VORSCHAU=r'<meta property="og:type"[^\n]*\n' # Angaben fuer Linkvorschauen, die einzigen Adressen in der Seite
assert not re.search(r'(src|href)="?https?://|url\(https?:|"https?://',sub(h,VORSCHAU,'')),'site/index.html greift nach draussen zu'
z=R+'/out/horn-und-zorn-webserver.zip'
if os.path.exists(z): os.remove(z)
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as Z:
    for r,_,fs in os.walk(O):
        for f in sorted(fs): p=os.path.join(r,f);Z.write(p,'horn-und-zorn/'+os.path.relpath(p,O),zipfile.ZIP_STORED if f.endswith(('.mp3','.jpg','.woff2')) else None)
# ---- Einzeldatei ----
B=R+'/out/einzel';shutil.rmtree(B,ignore_errors=True);shutil.copytree(R+'/site/js',B)
def ed(f,a,b):
    s=lies(f'{B}/{f}');assert s.count(a)==1,(f,a,s.count(a));schreib(f'{B}/{f}',s.replace(a,b))
ed('main.js','i.src = `img/portraet-${id}.jpg`','i.src = __hz.url(`img/portraet-${id}.jpg`)')
ed('stage.js','.load(`img/${file}.jpg`','.load(__hz.url(`img/${file}.jpg`)')
ed('unicorn.js','await fetch(`models/${id}.glb`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })','__hz.buf(`models/${id}.glb`)')
ed('audio.js','fetch(`music/${id}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })','Promise.resolve().then(() => __hz.buf(`music/${id}.mp3`))')
subprocess.run([ES,B+'/main.js','--bundle','--format=iife','--minify-syntax','--charset=utf8','--target=es2022',f'--alias:three={O}/lib/three/build/three.module.min.js',f'--alias:three/addons={O}/lib/three/addons','--outfile='+B+'/b.js'],check=True)
js=lies(B+'/b.js').replace('</script','<\\/script')
def b64(p):
    with open(p,'rb') as f: return base64.b64encode(f.read()).decode()
one=re.sub(r'url\(fonts/([^)]+)\)',lambda m:'url(data:font/woff2;base64,'+b64(O+'/fonts/'+m[1])+')',h)
one=sub(one,r'</head>','<style>:root{--titelbild:url(data:image/jpeg;base64,'+b64(O+'/img/titel.jpg')+')}</style>\n</head>')
one=sub(one,r'url\(img/titel\.jpg\)','var(--titelbild)',3);one=sub(one,I,'');one=sub(one,r'<link rel="manifest"[^\n]*\n','');one=sub(one,VORSCHAU,'')
# Hier steckt alles in der Seite selbst, also darf sie gar nichts mehr nachladen
one=sub(one,r'(?<=<meta http-equiv="Content-Security-Policy" content=")[^"]*',"default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src blob: data:; font-src data:; base-uri 'none'; form-action 'none'")
shutil.rmtree(B);data=''
for d in ['img','models','music']:
    for f in sorted(os.listdir(f'{R}/site/{d}')):
        if f!='titel.jpg': data+=f'<script type="text/plain" id="hz:{d}/{f}">{b64(f"{R}/site/{d}/{f}")}</script>\n'
for f in ['lizenzen/AGPL-3.0.txt','lizenzen/CC-BY-NC-SA-4.0.txt','lib/three/LICENSE','lib/three/addons/libs/LICENSE-meshoptimizer.md','fonts/LICENSE-dela-gothic-one.txt','fonts/LICENSE-chakra-petch.txt']: data+=f'<script type="text/plain" id="lizenz:{f}">\n{lies(O+"/"+f)}\n</script>\n'
hz='''<script>/* Horn & Zorn, alles in einer Datei. Enthaelt three.js (MIT, threejs.org), meshoptimizer (MIT) und die Schriften Dela Gothic One und Chakra Petch (SIL OFL 1.1). */
window.__hz={buf(p){const e=document.getElementById('hz:'+p);if(!e)throw Error('fehlt: '+p);const s=atob(e.textContent),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);if(p.endsWith('.glb'))e.remove();return a.buffer},url(p){return URL.createObjectURL(new Blob([this.buf(p)],{type:'image/jpeg'}))}}</script>\n'''
one=sub(one,r'<script type="module" src="js/main\.js"></script>',data+hz+'<script>'+js+'</script>')
assert not re.search(r'(src|href)="?https?://|fonts\.googleapis|cdn\.jsdelivr',(one.split('id="hz:')[0]+js).replace('<a href="https://github.com/kolkrabeofdoom/Horn-und-Zorn"','')),'Fremdadresse'
schreib(R+'/out/Horn-und-Zorn.html',one)
for p in [z,R+'/out/Horn-und-Zorn.html']: print(p,round(os.path.getsize(p)/1e6,1),'MB')
