#!/usr/bin/env python3
"""AccessOne-Ranking: bewertet alle Namen aus data/accessone-en.txt (100 Punkte) und schreibt
data/RANKING-ACCESSONE.md (Top 100) + data/ranking-accessone.csv (alle). Aufruf: python3 tools/rank.py"""
import json,glob,re,csv
LOGIN=re.compile(r'(login|logon|signin|sign|log|pass|auth|key|anmelde|id|pin|otp|totp|mfa|sso|fido|fido2|cred|token|gate|door|entry|enter|access|member|session|passkey|passcode|portal|badge|admit|grant|permit|code|tap|scan|face|bio|card|touch|check|confirm|approve|allow|unlock|open|identity|profile|account|device|finger|saml|oidc|oauth|jwt|idp|authn|authz|webauthn|kerberos|radius|ldap|scim|spiffe|spire|credential|assertion|principal|authorize|federate|consent|claims|register|recover|recovery|u2f)')
SAFE=re.compile(r'(safe|secure|sure|trust|trusted|guard|vault|shield|lock|sicher|wache|clear|valid|proof|true|legit|solid|robust|stable|reliable|verified|verify|cert|attest|sentry|warden|keeper|haven|anchor|aegis|argus|vigil|fort|bastion|seal|protect|defend|private|secret|cipher|crypt|cyber|iron|steel|prime|firm|honest|genuine|proven|ward|sentinel|guardian|custos|surety|assure|verity|veritas|watch|armor|adamant|onyx|granite|flint|titan|noble|royal|regal|crown|clavis|janus)')
BILD=re.compile(r'^(warden|latch|seal|bolt|sentry|keeper|porter|usher|bastion|aegis|rampart|citadel|turnstile|gatekeeper|doorman|hallpass|keycard|keyring|keystone|padlock|deadbolt|lockbox|strongbox|passport|badge|signet|sigil|cipher|vault|tumbler|ward|guardian|sentinel|watchman|steward|concierge|bouncer|custodian|lockkeeper|locksmith|keysmith|gatehouse|portcullis|drawbridge|threshold|checkpoint|wicket|postern|sesame|opensesame)')
BAD=re.compile(r'(keylog|pipe|flow|connect|link|phish|attack|fraud)')
ECHT=set(open('data/echt.txt').read().split()) if __import__('os').path.exists('data/echt.txt') else set()
prem={}
for f in glob.glob('data/premium*.json'):prem.update(json.load(open(f)))
dns=set()
try:dns=set(json.load(open('data/accessone-dns-batch-3.json')).get('domains',[]))
except (OSError,ValueError):pass
rows=[]
for line in open('data/accessone-en.txt').read().split():
  n,_,t=line.partition('|');dom=(n[:-len(t)]+'.'+t) if t else n+'.com';base=dom.replace('.','')
  s=0;why=[]
  if n in ECHT:s+=40;why.append('Echt-Klang')
  elif LOGIN.search(n) and SAFE.search(n):s+=40;why.append('Login+sicher')
  elif BILD.search(n):s+=40;why.append('Bild: Pförtner/Schloss')
  elif LOGIN.search(n) or SAFE.search(n):s+=15;why.append('halber Sinn')
  L=len(n)-len(t) if t else len(n);s+=max(0,20-max(0,L-5)*3);why.append(f'{L} Z.')
  if t:s+=15;why.append('Domain fließt')
  if t in('you','uno','here','now','one'):s+=10;why.append('Favoriten-Endung')
  if t in('online','plus','live','direct','fyi','support','host'):s-=30;why.append('Endung abgewählt')
  p=prem.get(dom)
  if t=='keys':s-=60;why.append('.keys keine echte Endung (Handshake)')
  if t=='id':s-=60;why.append('.id nicht kaufbar (nur Indonesien)')
  if p and p.get('available') is True and not p.get('premium'):s+=20;why.append('kaufbar ✅')
  elif p and p.get('premium'):s-=20;why.append(f"Premium ${round(p.get('price') or 0)}")
  elif p and p.get('available') is False:s-=20;why.append('vergeben')
  else:why.append('ungeprüft')
  if not re.search(r'[^aeiouy]{4}',n):s+=5
  if BAD.search(n):s-=30;why.append('Beiklang/Off-Topic')
  if dom in dns:why.append('DNS frei (RDAP offen)')
  rows.append((s,n,dom,', '.join(why)))
rows.sort(key=lambda r:(-r[0],len(r[2])))
with open('data/ranking-accessone.csv','w',newline='') as f:
  w=csv.writer(f);w.writerow(['rang','punkte','name','domain','begruendung']);[w.writerow([i+1,*r]) for i,r in enumerate(rows)]
md=['# AccessOne-Ranking (automatisch, tools/rank.py)','','Punkte: Sinn Login+sicher 40 · Kürze 20 · Domain fließt 15 · kaufbar 20 (Premium/vergeben −20) · Klang 5 · Off-Topic −30','','| # | Punkte | Domain | Begründung |','|---|---|---|---|']
md+= [f'| {"👑" if i==0 else i+1} | {r[0]} | **{r[2]}** | {r[3]} |' for i,r in enumerate(rows[:100])]
open('data/RANKING-ACCESSONE.md','w').write('\n'.join(md)+'\n');print(len(rows),'bewertet; Top 5:',[r[2] for r in rows[:5]])
