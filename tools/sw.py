# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Haelt drei Angaben aktuell: die Fassung aus package.json und die Pruefsummen der eingebetteten Skripte in site/index.html,
dazu die Liste aller Dateien des Spiels mit Pruefsumme in site/sw.js.
Nach jeder Aenderung an site/ aufrufen: python3 tools/sw.py
Mit --pruefen wird nur verglichen (Fehler, wenn etwas veraltet ist)."""
import os,re,sys,json,base64,hashlib
S=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'site');NUR='--pruefen' in sys.argv
NICHT=re.compile(r'^(sw\.js|web\.config|LIESMICH\.txt|lizenzen/.*|.*LICENSE.*|(.*/)?(\..*|Thumbs\.db|desktop\.ini))$')
def lies(p):
    with open(p,encoding='utf8') as f: return f.read()
def ersetze(text,muster,neu): # genau eine Stelle, sonst stimmt etwas nicht
    t,n=re.subn(muster,neu,text,flags=re.M|re.S);assert n==1,(muster,n);return t
def ablegen(name,alt,neu):
    if neu==alt: return
    if NUR: sys.exit(f'site/{name} ist veraltet, bitte python3 tools/sw.py aufrufen')
    with open(f'{S}/{name}','w',encoding='utf8',newline='\n') as f: f.write(neu)
def liste():
    L={}
    for r,_,fs in os.walk(S):
        for f in fs:
            p=os.path.relpath(os.path.join(r,f),S).replace(os.sep,'/')
            if not NICHT.match(p):
                with open(os.path.join(r,f),'rb') as d: L[p]=hashlib.sha256(d.read()).hexdigest()[:16]
    return dict(sorted(L.items()))
h=neu=lies(S+'/index.html');paket=os.path.join(os.path.dirname(S),'package.json')
if os.path.exists(paket): v=json.loads(lies(paket))['version'];neu=ersetze(neu,r'(<meta name="version" content=")[^"]*',lambda m:m[1]+v)
# Die Inhaltsregeln (Content-Security-Policy) erlauben nur eigene Dateien und genau die Skripte, die in der Seite stehen
summen=[base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() for x in re.findall(r'<script(?![^>]*\ssrc=)[^>]*>(.*?)</script>',neu,re.S)]
neu=ersetze(neu,r"(script-src 'self' 'wasm-unsafe-eval')( 'sha256-[^']+')*;",lambda m:m[1]+''.join(f" 'sha256-{x}'" for x in summen)+';')
ablegen('index.html',h,neu)
s=lies(S+'/sw.js');L=liste();ablegen('sw.js',s,ersetze(s,r'^const FILES = \{.*?\};$',lambda m:'const FILES = '+json.dumps(L,separators=(',',':'),ensure_ascii=False)+';'))
print('Alles aktuell' if NUR else f'{len(L)} Dateien eingetragen')
