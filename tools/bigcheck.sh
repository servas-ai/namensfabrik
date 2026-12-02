#!/bin/bash
# Wartet auf Fabrik-Crawl, filtert DNS-freie Domains, prüft sie bei Namecheap (2 bcli-Sitzungen parallel), synct auf VM
cd ~/code/namensfabrik
[ -n "$SKIPWAIT" ] || until [ "$(ssh vm-namefab 'curl -s 127.0.0.1:8090/api/brandall' | head -c 300 | grep -o '"queue":[0-9]*' | cut -d: -f2)" = "0" ]; do sleep 30; done
scp -q data/bigdom.txt vm-namefab:/tmp/
[ -n "$SKIPWAIT" ] || ssh vm-namefab 'while read d; do curl -s "127.0.0.1:8090/api/offers?d=$d" | grep -q "\"status\":\"free\"" \&\& echo $d; done < /tmp/bigdom.txt' > data/bigfree.txt
echo "frei laut DNS: $(wc -l < data/bigfree.txt)"
python3 -c "l=open('data/bigfree.txt').read().split();open('/tmp/bigpart_aa','w').write('\n'.join(l[0::2])+'\n');open('/tmp/bigpart_ab','w').write('\n'.join(l[1::2])+'\n')"
for x in a b; do
  bcli session create --ttl 6h --json 2>/dev/null | python3 -c "import json,sys;print(json.load(sys.stdin)['cdp_ws_url'])" > /tmp/cdp_$x.txt
done
for x in a b; do (CDP=/tmp/cdp_$x.txt node qg/ncprem.mjs /tmp/bigpart_a$x data/premium-big-$x.json > /tmp/ncbig_$x.log 2>&1) & done
while pgrep -f "bigpart_" >/dev/null; do
  python3 -c "import json;a={};[a.update(json.load(open(f))) for f in ['data/premium-big-a.json','data/premium-big-b.json'] if __import__('os').path.exists(f)];json.dump(a,open('data/premium-big.json','w'))"
  scp -q data/premium-big.json vm-namefab:site/; sleep 120; done
python3 -c "import json;a={};[a.update(json.load(open(f))) for f in ['data/premium-big-a.json','data/premium-big-b.json']];json.dump(a,open('data/premium-big.json','w'))"
scp -q data/premium-big.json vm-namefab:site/; python3 tools/rank.py
git add data/premium-big*.json data/bigfree.txt data/RANKING-ACCESSONE.md data/ranking-accessone.csv
git commit -qm "chore: Namecheap-Prüfung $(wc -l < data/bigfree.txt) Login-Domains + Neu-Ranking" && git push -q origin HEAD && git push -q fintaro HEAD
echo DONE
