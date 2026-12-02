// Premium-Prüfung über normale Namecheap-Suche im bcli-Browser (1 Seite je Domain, ~12 s Takt)
import {chromium} from 'playwright-core';import fs from 'fs';
const [inp,outp]=process.argv.slice(2);const ds=fs.readFileSync(inp,'utf8').split('\n').filter(Boolean);
const out=fs.existsSync(outp)?JSON.parse(fs.readFileSync(outp,'utf8')):{};
const b=await chromium.connectOverCDP(fs.readFileSync(process.env.CDP||'cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();
p.on('response',async r=>{if(!/domainStatus/.test(r.url()))return;try{const j=await r.json();for(const s of j.status||[]){out[s.name]={available:s.available,premium:!!s.premium,price:s.fee?.retailAmount??null,renew:s.renewalFee?.retailAmount??null,cur:s.fee?.currency||'USD',t:Date.now()}}}catch{}});
let blocked=0;
for(const d of ds){if(out[d])continue;
 try{await p.goto('https://www.namecheap.com/domains/registration/results/?domain='+d,{timeout:60000});await p.waitForTimeout(9000)}catch(e){}
 const tt=await p.title().catch(()=>'');if(/attention|just a moment|blocked/i.test(tt)){if(++blocked>=2){console.log('BLOCKED stop');break}}
 fs.writeFileSync(outp,JSON.stringify(out));console.log(d,JSON.stringify(out[d]||null));await p.waitForTimeout(3000)}
fs.writeFileSync(outp,JSON.stringify(out));process.exit(0)
