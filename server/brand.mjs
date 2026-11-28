// Brand-Crawler v2 (läuft auf der VM): TMview exakt+ähnlich, WKO Firmen A-Z, North Data, Sherlock-OSINT; Cache + Hintergrund-Queue
import {chromium} from 'playwright-core';import fs from 'node:fs';import {execFile} from 'node:child_process';
const RAM=process.env.RAMDIR||'/dev/shm/namefab';fs.mkdirSync(RAM,{recursive:true});
const src=fs.existsSync(RAM+'/brand.json')?RAM+'/brand.json':fs.existsSync('brand.json')?'brand.json':null;
const cache=src?JSON.parse(fs.readFileSync(src,'utf8')):{};
let dirty=false;const save=()=>{dirty=true};
setInterval(()=>{if(!dirty)return;dirty=false;fs.writeFileSync(RAM+'/brand.json',JSON.stringify(cache))},3000);
setInterval(()=>{try{fs.copyFileSync(RAM+'/brand.json','brand.json')}catch{}},120000);
const CDPS=[(fs.existsSync('cdps.txt')?fs.readFileSync('cdps.txt','utf8'):fs.readFileSync('cdp.txt','utf8')).split('\n').map(x=>x.trim()).filter(Boolean)[0]];// keine Rotation: Bot-Schutz wird respektiertlet cdpi=0;
let ctx=null;let tmPg=null;let tmLast=0;let tmLock=Promise.resolve();let blockedUntil=0;const STATS={tm:0,blocked:0,rotations:0};
async function getCtx(){if(ctx)return ctx;const b=await chromium.connectOverCDP(CDPS[cdpi%CDPS.length]);ctx=b.contexts()[0];return ctx}
async function rotate(){STATS.rotations++;cdpi++;try{await tmPg?.close()}catch{}tmPg=null;ctx=null}
async function tmPage(){if(tmPg&&!tmPg.isClosed())return tmPg;const p=await(await getCtx()).newPage();await p.goto('https://www.tmdn.org/tmview/#/tmview',{timeout:90000});await p.waitForTimeout(3000);tmPg=p;return p}
const lev=(a,b)=>{a=a.toLowerCase();b=b.toLowerCase();const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]};
async function tmRaw(name,crit){const p=await tmPage();
 return p.evaluate(async([n,c])=>{const r=await fetch('/tmview/api/search/results?translate=true',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({page:'1',pageSize:'60',criteria:c,basicSearch:n,newPage:true,fields:['tmName','tmOffice','tradeMarkStatus','niceClass','applicantName']})});const t=await r.text();
  if(!t.startsWith('{'))return{blocked:true,status:r.status};const j=JSON.parse(t);return{list:(j.tradeMarks||[]).map(t=>({n:t.tmName,o:t.tmOffice,s:t.tradeMarkStatus,c:t.niceClass||[],a:(t.applicantName||[])[0]||''}))}},[name,crit])}
function tm(name,crit){const run=async()=>{for(let attempt=0;attempt<1;attempt++){if(blockedUntil>Date.now())throw new Error('TMview pausiert');const wait=Math.max(0,tmLast+12000-Date.now());if(wait)await new Promise(r=>setTimeout(r,wait));tmLast=Date.now();
  let r;try{r=await tmRaw(name,crit)}catch(e){r={blocked:true,err:e.message}}STATS.tm++;
  if(!r.blocked)return r.list;STATS.blocked++;blockedUntil=Date.now()+30*60*1000}
  throw new Error('TMview gesperrt')};const p=tmLock.then(run,run);tmLock=p.catch(()=>{});return p}
async function pageText(url,wait=5000){const p=await(await getCtx()).newPage();try{await p.goto(url,{timeout:60000});await p.waitForTimeout(wait);return await p.innerText('body')}catch(e){return 'ERR '+e.message}finally{await p.close()}}
async function wko(name){const t=await pageText('https://firmen.wko.at/suche_name?firmenname='+encodeURIComponent(name),5000);
 if(/keinen Treffer/i.test(t))return{hits:0,list:[]};const m=t.match(/(\d+)\s+Treffer/);const list=t.split('\n').map(s=>s.trim()).filter(s=>s.toLowerCase().includes(name.toLowerCase())&&s.length<90).slice(0,6);return{hits:m?+m[1]:list.length,list}}
async function northdata(name){const t=await pageText('https://www.northdata.com/'+encodeURIComponent(name),4500);
 const list=t.split('\n').map(s=>s.trim()).filter(s=>s.includes(',')&&/\b(GmbH|AG|e\.U\.|KG|OG|Ltd|Inc|SE|UG|SARL|B\.V\.|LLC|S\.A\.)\b/.test(s)&&!/^SEARCH FOR/i.test(s)&&s.length<140).slice(0,8);
 return{list,exact:list.filter(s=>s.split(',')[0].toLowerCase().replace(/[^a-z0-9]/g,'').includes(name.toLowerCase())).length}}
const SITES=['GitHub','GitLab','Codeberg','BitBucket','Instagram','Twitter','TikTok','YouTube','LinkedIn','Reddit','Medium','Pinterest','Twitch','threads','Bluesky','Fosstodon','Behance','Dribbble','ProductHunt','Telegram','Snapchat','Vimeo','SoundCloud','Patreon','Linktree','npm','PyPi','Docker Hub','HackerNews','Discord','Hugging Face','Kaggle','Gumroad','Gravatar','Keybase','Flickr','DailyMotion','Spotify','Substack','Hashnode','DEV Community','Packagist','Open Collective','BuyMeACoffee','Trello','Carrd','About.me','Disqus'];
function social(name){return new Promise(res=>{execFile(process.env.HOME+'/.local/bin/sherlock',[name,'--print-all','--no-color','--timeout','10',...SITES.flatMap(s=>['--site',s])],{timeout:180000},(e,out)=>{
 const r={};for(const l of String(out||'').split('\n')){const m=l.match(/^\[(.)\]\s+([^:]+):\s*(.*)$/);if(m&&!/Checking username/.test(m[2]))r[m[2].trim()]=m[1]==='+'?'taken':m[1]==='-'?'free':'?'}res(r)})})}
export async function brand(name,opt={}){name=name.toLowerCase().replace(/[^a-z0-9-]/g,'');if(!name)return{};
 if(opt.socialOnly&&cache[name]?.v===2){cache[name].social=await social(name);cache[name].socV=2;save();return cache[name]}
 const key=opt.tmOnly?'tm:'+name:name;if(cache[key]&&(opt.tmOnly||cache[key].v===2)&&!cache[key].tmPending)return cache[key];if(opt.tmOnly&&cache[name]?.v===2)return cache[name];
 const prev=cache[key];if(!opt.tmOnly&&prev?.v===2&&prev.tmPending){const [a2,f2]=await Promise.allSettled([tm(name,'C'),tm(name,'F')]);if(a2.status==='fulfilled'){const ex=a2.value;prev.tm=ex;prev.tmSim=(f2.status==='fulfilled'?f2.value:[]).filter(t=>!ex.some(e=>e.n===t.n&&e.o===t.o)).map(t=>({...t,d:lev(t.n.replace(/[^A-Za-z0-9]/g,''),name)}));prev.tmPending=false;save()}return prev}
 const job=[tm(name,'C'),opt.tmOnly?Promise.resolve([]):tm(name,'F'),opt.tmOnly?Promise.resolve(null):wko(name),opt.tmOnly?Promise.resolve(null):northdata(name),opt.tmOnly?Promise.resolve({}):social(name)];
 const [a,f,w,nd,so]=await Promise.allSettled(job);const val=x=>x.status==='fulfilled'?x.value:null;
 const exact=val(a)||[],fz=(val(f)||[]).filter(t=>!exact.some(e=>e.n===t.n&&e.o===t.o)).map(t=>({...t,d:lev(t.n.replace(/[^A-Za-z0-9]/g,''),name)}));
 const out={v:opt.tmOnly?1:2,name,tm:val(a)?exact:null,tmSim:fz,wko:val(w),northdata:val(nd),social:val(so)||{},at:new Date().toISOString()};
 out.tmPending=!out.tm;if(out.tm||!opt.tmOnly){const prev=cache[key];if(!out.tm&&prev?.tm){out.tm=prev.tm;out.tmSim=prev.tmSim;out.tmPending=false}cache[key]=out}save();return out}
// Hintergrund-Queue
const Q=[];let running=null;const done=new Set();
const SOCQ=new Set();export function enqueueSocial(names){let n=0;for(const k of names){if(cache[k]?.v===2&&cache[k].socV!==2&&!SOCQ.has(k)){SOCQ.add(k);Q.push(k);n++}}pump();return n}
export function enqueue(names){let n=0;for(const x of names){const k=String(x).toLowerCase().replace(/[^a-z0-9-]/g,'');if(k&&!Q.includes(k)&&!RUN.has(k)&&(cache[k]?.v!==2||cache[k]?.tmPending)){Q.push(k);n++}}pump();return n}
const WORK=+(process.env.WORKERS||4);const TMQ=[];setInterval(()=>{if(!Q.length&&TMQ.length&&Date.now()>blockedUntil){Q.push(TMQ.shift());pump()}},15000);let active=0;const RUN=new Set();
async function pump(){while(active<WORK&&Q.length){const n=Q.shift();active++;RUN.add(n);(async()=>{try{const r=await brand(n,{socialOnly:SOCQ.has(n)});SOCQ.delete(n);if(!r.tm){TMQ.push(n)}}catch(e){console.log('brand err',n,e.message);Q.push(n)}done.add(n);RUN.delete(n);active--;setTimeout(pump,500)})()}}
export function qstatus(){return{queue:Q.length,running:[...RUN].join(', ')||null,workers:WORK,tmQueries:STATS.tm,tmBlocked:STATS.blocked,rotations:STATS.rotations,pausedMin:Math.max(0,Math.round((blockedUntil-Date.now())/60000)),cached:Object.values(cache).filter(x=>x.v===2).length,tmPending:Object.values(cache).filter(x=>x.v===2&&x.tmPending).length,tmRetryQueue:TMQ.length,socialV2:Object.values(cache).filter(x=>x.socV===2).length,socialQueue:SOCQ.size,ramMB:Math.round(process.memoryUsage().rss/1e6)}}
export function all(){return Object.fromEntries(Object.entries(cache).filter(([k,v])=>v.v===2))}
