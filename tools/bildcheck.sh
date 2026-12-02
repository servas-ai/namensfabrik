#!/bin/bash
# Wartet auf Fabrik-Crawl, filtert DNS-freie Domains, prüft sie bei Namecheap (2 bcli-Sitzungen parallel), synct auf VM
cd ~/code/namensfabrik
[ -n "$SKIPWAIT" ] || until [ "$(ssh vm-namefab 'curl -s 127.0.0.1:8090/api/brandall' | head -c 300 | grep -o '"queue":[0-9]*' | cut -d: -f2)" = "0" ]; do sleep 30; done
scp -q data/bilddom.txt vm-namefab:/tmp/
[ -n "$SKIPWAIT" ] || ssh vm-namefab 'while read d; do curl -s "127.0.0.1:8090/api/offers?d=$d" | grep -q "\"status\":\"free\"" \&\& echo $d; done < /tmp/bilddom.txt' > data/bildfree.txt
echo "frei laut DNS: $(wc -l < data/bildfree.txt)"
python3 -c "l=open('data/bildfree.txt').read().split();open('/tmp/bildpart_aa','w').write('\n'.join(l[0::2])+'\n');open('/tmp/bildpart_ab','w').write('\n'.join(l[1::2])+'\n')"
for x in a b; do
  bcli session create --ttl 6h --json 2>/dev/null | python3 -c "import json,sys;print(json.load(sys.stdin)['cdp_ws_url'])" > /tmp/cdp_$x.txt
done
for x in a b; do (CDP=/tmp/cdp_$x.txt node qg/ncprem.mjs /tmp/bildpart_a$x data/premium-bild-$x.json > /tmp/ncbild_$x.log 2>&1) & done
while pgrep -f "bildpart_" >/dev/null; do
  python3 -c "import json;a={};[a.update(json.load(open(f))) for f in ['data/premium-bild-a.json','data/premium-bild-b.json'] if __import__('os').path.exists(f)];json.dump(a,open('data/premium-bild.json','w'))"
  scp -q data/premium-bild.json vm-namefab:site/; sleep 120; done
python3 -c "import json;a={};[a.update(json.load(open(f))) for f in ['data/premium-bild-a.json','data/premium-bild-b.json']];json.dump(a,open('data/premium-bild.json','w'))"
scp -q data/premium-bild.json vm-namefab:site/; python3 tools/rank.py
git add data/premium-bild*.json data/bildfree.txt data/RANKING-ACCESSONE.md data/ranking-accessone.csv
git commit -qm "chore: Namecheap-Prüfung $(wc -l < data/bildfree.txt) Bild-Domains + Neu-Ranking" && git push -q origin HEAD && git push -q fintaro HEAD
echo DONE
