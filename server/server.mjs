// Namenswahl backend v5: index.html, live DNS check, persistent cache, background prewarm, stats, Porkbun prices
import http from 'node:http';import zlib from 'node:zlib';import fs from 'node:fs';import dns from 'node:dns/promises';import {brand,enqueue,enqueueSocial,qstatus,all} from './brand.mjs';
const R=new dns.Resolver({timeout:2500,tries:2});R.setServers(['1.1.1.1','8.8.8.8','9.9.9.9']);
const RAMD=process.env.RAMDIR||'/dev/shm/namefab';fs.mkdirSync(RAMD,{recursive:true});const CJ=fs.existsSync(RAMD+'/cache.json')?RAMD+'/cache.json':'cache.json';
const cache=new Map(Object.entries(JSON.parse(fs.existsSync(CJ)?fs.readFileSync(CJ,'utf8'):'{}')));
let prices={};const warm=[];const seen=new Set();let done=0,t0=Date.now(),active=0;
async function loadPrices(){try{const j=await(await fetch('https://api.porkbun.com/api/json/v3/pricing/get',{method:'POST',body:'{}'})).json();
 for(const[t,v]of Object.entries(j.pricing||{}))prices[t]={reg:+v.registration,renew:+v.renewal,special:v.specialType||null}}catch(e){console.log('price err',e.message)}}
let IANA=[];fetch('https://data.iana.org/TLD/tlds-alpha-by-domain.txt').then(r=>r.text()).then(t=>{IANA=t.split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.toLowerCase())}).catch(()=>{});
async function check(d){if(cache.has(d))return cache.get(d);let s;
 try{const ns=await R.resolveNs(d);s=ns.length?'taken':'free'}catch(e){
  if(e.code==='ENOTFOUND'||e.code==='NXDOMAIN')s='free';else if(e.code==='ENODATA')s='taken';else s='unknown'}
 if(s!=='unknown'){cache.set(d,s);done++}return s}
// RDAP-Verifikation: DNS-"frei" + RDAP 404 = wirklich registrierbar. RDAP 200 => vergeben (Cache wird korrigiert).
const V=new Map();let vq=0;const vwait=[];let vpause=0;const RB=new Map();
const UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36';const slp=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{const j=await(await fetch('https://data.iana.org/rdap/dns.json',{headers:{'user-agent':UA}})).json();for(const[tl,urls]of j.services){const u=urls.find(x=>x.startsWith('https'))||urls[0];for(const t of tl)RB.set(t,u.replace(/\/$/,''))}console.log('rdap bootstrap',RB.size)}catch(e){console.log('rdap bootstrap err',e.message)}})();
async function rdap(d){if(V.has(d))return V.get(d);if(cache.get(d)==='taken')return null;
 while(vq>=4)await new Promise(r=>vwait.push(r));vq++;
 try{while(Date.now()<vpause)await slp(1000);const base=RB.get(d.split('.').pop());const r=await fetch((base?base+'/domain/':'https://rdap.org/domain/')+d,{redirect:'follow',signal:AbortSignal.timeout(12000),headers:{accept:'application/rdap+json','user-agent':UA}});
  if(r.status===200){V.set(d,'reg');cache.set(d,'taken');return 'reg'}if(r.status===404){V.set(d,'ok');return 'ok'}
  if(r.status===429){vpause=Date.now()+30000;console.log('rdap 429 pause',d)}else console.log('rdap status',d,r.status)}catch(e){console.log('rdap err',d,e.message,e.cause?.code||'')}
 finally{await slp(120);vq--;vwait.shift()?.()}return null}
const ok=d=>/^[a-z0-9-]{1,40}\.[a-z]{2,10}$/.test(d);
// background prewarm workers
for(let i=0;i<200;i++)(async function w(){for(;;){const d=warm.shift();if(!d){await new Promise(r=>setTimeout(r,300));continue}active++;await check(d);active--}})();
setInterval(()=>fs.writeFileSync(RAMD+'/cache.json',JSON.stringify(Object.fromEntries(cache))),5000);setInterval(()=>{try{fs.copyFileSync(RAMD+'/cache.json','cache.json')}catch{}},120000);
const pricesReady=loadPrices();
let REQ=null;let NC={};try{NC=JSON.parse(fs.readFileSync('nc-prices.json','utf8'))}catch{}
const offers=d=>{const t=d.split('.').pop(),p=prices[t],n=NC[t];const e=encodeURIComponent(d);
 const o=[{registrar:'Porkbun',price:p?.reg??null,renew:p?.renew??null,currency:'USD',url:'https://porkbun.com/checkout/search?q='+e},
  {registrar:'Cloudflare',price:null,note:'Selbstkostenpreis',url:'https://domains.cloudflare.com/?domain='+e},
  {registrar:'Namecheap',price:n?.reg??null,renew:n?.renew??null,currency:'USD',url:'https://www.namecheap.com/domains/registration/results/?domain='+e},
  {registrar:'Spaceship',price:null,url:'https://www.spaceship.com/domain-search/?query='+e},
  {registrar:'INWX',price:null,note:'AT/DE',url:'https://www.inwx.de/de/domain/check'}];
 return o.sort((a,b)=>(a.price??1e9)-(b.price??1e9))};
const json=(s,o)=>{s.setHeader('content-type','application/json');const b=JSON.stringify(o);if(b.length>50000&&/gzip/.test(REQ?.headers['accept-encoding']||'')){s.setHeader('content-encoding','gzip');return s.end(zlib.gzipSync(b))}s.end(b)};
http.createServer(async(q,s)=>{REQ=q;
 if(q.url.startsWith('/api/brandall'))return json(s,{status:qstatus(),data:all()});
 if(q.url.startsWith('/api/socialq')&&q.method==='POST'){let b='';for await(const c of q)b+=c;let ns=[];try{ns=JSON.parse(b).names||[]}catch{};return json(s,{queued:enqueueSocial(ns),...qstatus()})}
 if(q.url.startsWith('/api/brandq')&&q.method==='POST'){let b='';for await(const c of q)b+=c;let ns=[];try{ns=JSON.parse(b).names||[]}catch{};return json(s,{queued:enqueue(ns.slice(0,300)),...qstatus()})}
 if(q.url.startsWith('/api/brand')){const n=new URL(q.url,'http://x').searchParams.get('name')||'';const u=new URL(q.url,'http://x');try{return json(s,await brand(n,{tmOnly:u.searchParams.get('tm')==='1'}))}catch(e){return json(s,{error:String(e).slice(0,200)})}}
 if(q.url.startsWith('/api/offers')){const d=new URL(q.url,'http://x').searchParams.get('d')||'';return json(s,{domain:d,status:cache.get(d)||null,offers:offers(d)})}
 if(q.url.startsWith('/api/votes')){let j={};try{j=JSON.parse(fs.readFileSync('votes.json','utf8'))}catch{}return json(s,j)}
 if(q.url.startsWith('/api/vote')&&q.method==='POST'){let b='';for await(const c of q)b+=c;let j={};try{j=JSON.parse(fs.readFileSync('votes.json','utf8'))}catch{};try{const {name,v}=JSON.parse(b);if(/^[a-z0-9-]{1,40}$/.test(name)){if(v===0)delete j[name];else j[name]={v:v>0?1:-1,t:Date.now()};fs.writeFileSync('votes.json',JSON.stringify(j))}}catch{};return json(s,{ok:1,n:Object.keys(j).length})}
 if(q.url.startsWith('/api/tldinfo')){await pricesReady;return json(s,{iana:IANA,prices})}
 if(q.url.startsWith('/api/premium')){let j={};for(const f of ['premium.json','premium-login.json','premium-short.json','premium-mine.json','premium-tld.json','premium-big.json','premium-bild.json','premium-echt.json','premium-ws.json','premium-uno.json'])try{Object.assign(j,JSON.parse(fs.readFileSync(f,'utf8')))}catch{}return json(s,j)}
 if(q.url.startsWith('/api/prices')){await pricesReady;return json(s,prices)}
 if(q.url.startsWith('/api/cache'))return json(s,Object.fromEntries(cache));
 if(q.url.startsWith('/api/verified'))return json(s,Object.fromEntries(V));
 if(q.url.startsWith('/api/verify')&&q.method==='POST'){let b='';for await(const c of q)b+=c;let ds=[];try{ds=JSON.parse(b).domains||[]}catch{};ds=ds.filter(ok).slice(0,400);const out={};await Promise.all(ds.map(async d=>{out[d]=await rdap(d)}));return json(s,out)}
 if(q.url.startsWith('/api/stats'))return json(s,{cached:cache.size,queue:warm.length,active,rate:Math.round(done/((Date.now()-t0)/1000)*10)/10});
 if(q.method==='POST'){let b='';for await(const c of q)b+=c;let ds=[];try{ds=(JSON.parse(b).domains||[]).filter(ok)}catch{}
  if(q.url.startsWith('/api/warm')){let n=0;for(const d of ds)if(!cache.has(d)&&!seen.has(d)){seen.add(d);warm.push(d);n++}return json(s,{queued:n})}
  if(q.url.startsWith('/api/check')){ds=ds.slice(0,600);const out={};let i=0;await Promise.all(Array.from({length:60},async()=>{while(i<ds.length){const d=ds[i++];out[d]=await check(d)}}));return json(s,out)}}
 s.setHeader('content-type','text/html; charset=utf-8');s.end(fs.readFileSync('index.html'));
}).listen(8090,'127.0.0.1',()=>console.log('up 8090'));
