# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
"""Traegt alle Dateien des Spiels mit Pruefsumme in site/sw.js ein. Nach jeder Aenderung an site/ aufrufen: python3 tools/sw.py
Mit --pruefen wird nur verglichen (Fehler, wenn die Liste veraltet ist)."""
import os,re,sys,json,hashlib
S=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'site');P=S+'/sw.js'
NICHT=re.compile(r'^(sw\.js|web\.config|LIESMICH\.txt|lizenzen/.*|.*LICENSE.*|\..*)$')
def liste():
    L={}
    for r,_,fs in os.walk(S):
        for f in fs:
            p=os.path.relpath(os.path.join(r,f),S).replace(os.sep,'/')
            if not NICHT.match(p): L[p]=hashlib.sha256(open(os.path.join(r,f),'rb').read()).hexdigest()[:16]
    return dict(sorted(L.items()))
s=open(P,encoding='utf8').read();neu,n=re.subn(r'^const FILES = \{.*?\};$',lambda m:'const FILES = '+json.dumps(liste(),separators=(',',':'),ensure_ascii=False)+';',s,count=1,flags=re.M|re.S);assert n==1
if '--pruefen' in sys.argv:
    if neu!=s: sys.exit('site/sw.js ist veraltet, bitte python3 tools/sw.py aufrufen')
    print('Liste ist aktuell')
else: open(P,'w',encoding='utf8').write(neu);print(len(liste()),'Dateien eingetragen')
