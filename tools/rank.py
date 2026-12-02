#!/usr/bin/env python3
"""AccessOne-Ranking: bewertet alle Namen aus data/accessone-en.txt (100 Punkte) und schreibt
data/RANKING-ACCESSONE.md (Top 100) + data/ranking-accessone.csv (alle). Aufruf: python3 tools/rank.py"""
import json,glob,re,csv
LOGIN=re.compile(r'(login|logon|signin|sign|log|pass|auth|key|anmelde|id|pin|otp|mfa|sso|cred|token|gate|door|entry|enter|access|user|member|session|passkey|portal|badge|admit|grant|permit|code|tap|scan|face|bio|fido|card|touch|check|confirm|approve|allow|unlock|open|port|hub|identity|profile|account|magic|ticket|device|finger|web)')
SAFE=re.compile(r'(safe|secure|sure|trust|guard|vault|shield|lock|sicher|wache|ok|clear|valid|proof|true|legit|solid|steady|strong|robust|stable|certain|honest|genuine|reliable|proven|verified|verify|verity|cert|attest|loyal|faithful|sentry|warden|keeper|beacon|haven|anchor|aegis|argus|vigil|fort|bastion|seal|sealed|protect|defend)')
BAD=re.compile(r'(keylog|pipe|flow|connect|link$)')
prem={}
for f in glob.glob('data/premium*.json'):prem.update(json.load(open(f)))
rows=[]
for line in open('data/accessone-en.txt').read().split():
  n,_,t=line.partition('|');dom=(n[:-len(t)]+'.'+t) if t else n+'.com';base=dom.replace('.','')
  s=0;why=[]
  if LOGIN.search(n) and SAFE.search(n):s+=40;why.append('Login+sicher')
  elif LOGIN.search(n) or SAFE.search(n):s+=15;why.append('halber Sinn')
  L=len(base);s+=max(0,20-max(0,L-5)*3);why.append(f'{L} Z.')
  if t:s+=15;why.append('Domain fließt')
  if t in('here','now','one'):s+=10;why.append('Favoriten-Endung')
  if t in('you','online','plus','live','direct','fyi','support','host'):s-=30;why.append('Endung abgewählt')
  p=prem.get(dom)
  if t=='keys':s-=60;why.append('.keys keine echte Endung (Handshake)')
  if t=='id':s-=60;why.append('.id nicht kaufbar (nur Indonesien)')
  if p and p.get('available') is True and not p.get('premium'):s+=20;why.append('kaufbar ✅')
  elif p and p.get('premium'):s-=20;why.append(f"Premium ${round(p.get('price') or 0)}")
  elif p and p.get('available') is False:s-=20;why.append('vergeben')
  else:why.append('ungeprüft')
  if not re.search(r'[^aeiouy]{4}',n):s+=5
  if BAD.search(n):s-=30;why.append('Beiklang/Off-Topic')
  rows.append((s,n,dom,', '.join(why)))
rows.sort(key=lambda r:(-r[0],len(r[2])))
with open('data/ranking-accessone.csv','w',newline='') as f:
  w=csv.writer(f);w.writerow(['rang','punkte','name','domain','begruendung']);[w.writerow([i+1,*r]) for i,r in enumerate(rows)]
md=['# AccessOne-Ranking (automatisch, tools/rank.py)','','Punkte: Login+sicher 40 · Kürze 20 · Domain fließt 15 · .here/.now/.one +10 · kaufbar 20 (Premium/vergeben −20; .id −60) · Klang 5 · Off-Topic −30','','| # | Punkte | Domain | Begründung |','|---|---|---|---|']
md+= [f'| {"👑" if i==0 else i+1} | {r[0]} | **{r[2]}** | {r[3]} |' for i,r in enumerate(rows[:100])]
open('data/RANKING-ACCESSONE.md','w').write('\n'.join(md)+'\n');print(len(rows),'bewertet; Top 5:',[r[2] for r in rows[:5]])
