// Porkbun-Suche im bcli-Browser: Verfügbarkeit + Preis (auch Premium) für wenige Domains
import {chromium} from 'playwright-core';import fs from 'fs';
const [inp,outp]=process.argv.slice(2);const ds=fs.readFileSync(inp,'utf8').split('\n').filter(Boolean);
const out=fs.existsSync(outp)?JSON.parse(fs.readFileSync(outp,'utf8')):{};
const b=await chromium.connectOverCDP(fs.readFileSync('cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();
for(const d of ds){if(out[d])continue;
 try{await p.goto('https://porkbun.com/checkout/search?q='+d,{timeout:60000});await p.waitForTimeout(10000)}catch{}
 const t=await p.evaluate(()=>document.body.innerText).catch(()=>'');const i=t.toLowerCase().indexOf(d);const seg=t.slice(i,i+260).replace(/\s+/g,' ');
 const prem=/premium/i.test(seg),taken=/unavailable|taken|registered/i.test(seg),m=seg.match(/\$([\d,]+\.\d\d)/);
 out[d]={available:i>=0&&!taken,premium:prem,price:m?+m[1].replace(',',''):null,cur:'USD',src:'porkbun',seg:seg.slice(0,160)};
 fs.writeFileSync(outp,JSON.stringify(out));console.log(d,JSON.stringify(out[d]));await p.waitForTimeout(3000)}
process.exit(0)
