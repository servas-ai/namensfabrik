// Namenswahl backend v5: index.html, live DNS check, persistent cache, background prewarm, stats, Porkbun prices
import http from 'node:http';import zlib from 'node:zlib';import fs from 'node:fs';import dns from 'node:dns/promises';import {brand,enqueue,enqueueSocial,qstatus,all} from './brand.mjs';
const R=new dns.Resolver({timeout:2500,tries:2});R.setServers(['1.1.1.1','8.8.8.8','9.9.9.9']);
const RAMD=process.env.RAMDIR||'/dev/shm/namefab';fs.mkdirSync(RAMD,{recursive:true});const CJ=fs.existsSync(RAMD+'/cache.json')?RAMD+'/cache.json':'cache.json';
const cache=new Map(Object.entries(JSON.parse(fs.existsSync(CJ)?fs.readFileSync(CJ,'utf8'):'{}')));
let prices={};const warm=[];const seen=new Set();let done=0,t0=Date.now(),active=0;
async function loadPrices(){try{const j=await(await fetch('https://api.porkbun.com/api/json/v3/pricing/get',{method:'POST',body:'{}'})).json();
 for(const[t,v]of Object.entries(j.pricing||{}))prices[t]={reg:+v.registration,renew:+v.renewal}}catch(e){console.log('price err',e.message)}}
async function check(d){if(cache.has(d))return cache.get(d);let s;
 try{const ns=await R.resolveNs(d);s=ns.length?'taken':'free'}catch(e){
  if(e.code==='ENOTFOUND'||e.code==='NXDOMAIN')s='free';else if(e.code==='ENODATA')s='taken';else s='unknown'}
 if(s!=='unknown'){cache.set(d,s);done++}return s}
const ok=d=>/^[a-z0-9-]{1,40}\.[a-z]{2,10}$/.test(d);
// background prewarm workers
for(let i=0;i<200;i++)(async function w(){for(;;){const d=warm.shift();if(!d){await new Promise(r=>setTimeout(r,300));continue}active++;await check(d);active--}})();
setInterval(()=>fs.writeFileSync(RAMD+'/cache.json',JSON.stringify(Object.fromEntries(cache))),5000);setInterval(()=>{try{fs.copyFileSync(RAMD+'/cache.json','cache.json')}catch{}},120000);
loadPrices();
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
 if(q.url.startsWith('/api/prices'))return json(s,prices);
 if(q.url.startsWith('/api/cache'))return json(s,Object.fromEntries(cache));
 if(q.url.startsWith('/api/stats'))return json(s,{cached:cache.size,queue:warm.length,active,rate:Math.round(done/((Date.now()-t0)/1000)*10)/10});
 if(q.method==='POST'){let b='';for await(const c of q)b+=c;let ds=[];try{ds=(JSON.parse(b).domains||[]).filter(ok)}catch{}
  if(q.url.startsWith('/api/warm')){let n=0;for(const d of ds)if(!cache.has(d)&&!seen.has(d)){seen.add(d);warm.push(d);n++}return json(s,{queued:n})}
  if(q.url.startsWith('/api/check')){ds=ds.slice(0,600);const out={};let i=0;await Promise.all(Array.from({length:60},async()=>{while(i<ds.length){const d=ds[i++];out[d]=await check(d)}}));return json(s,out)}}
 s.setHeader('content-type','text/html; charset=utf-8');s.end(fs.readFileSync('index.html'));
}).listen(8090,'127.0.0.1',()=>console.log('up 8090'));
