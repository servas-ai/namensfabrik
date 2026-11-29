// Namensfabrik MCP-Server (Streamable HTTP, :8091/mcp) – live lesen und bearbeiten für Suite, Macro, OpenUI.
// Auth: Bearer-Token. Mit ACCESSONE_ISSUER wird das Token gegen den AccessOne/ZITADEL-userinfo-Endpunkt geprüft;
// zusätzlich (oder ohne Issuer) ein statisches MCP_TOKEN. Ohne beides startet der Server nicht.
import http from 'node:http';import fs from 'node:fs';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {z} from 'zod';
const API=process.env.NF_API||'http://127.0.0.1:8090',PORT=+(process.env.MCP_PORT||8091);
const ISS=process.env.ACCESSONE_ISSUER||'',TOK=process.env.MCP_TOKEN||'';
if(!ISS&&!TOK){console.error('ACCESSONE_ISSUER oder MCP_TOKEN setzen');process.exit(1)}
const DIR=process.env.NF_DIR||process.cwd(),LAB=DIR+'/labels.txt',TPL=DIR+'/template.html',SL=(process.env.RAMDIR||'/dev/shm/namefab')+'/shortlist.json';
const j=async(p,b)=>{const r=await fetch(API+p,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{});return r.json()};
const clean=n=>String(n).toLowerCase().replace(/[^a-z0-9-]/g,'');
const labels=()=>fs.existsSync(LAB)?fs.readFileSync(LAB,'utf8').split(/\s+/).filter(Boolean):[];
function rebuild(ns){fs.writeFileSync(LAB,[...new Set(ns)].join('\n')+'\n');if(fs.existsSync(TPL))fs.writeFileSync(DIR+'/index.html',fs.readFileSync(TPL,'utf8').replace('__NAMES__',JSON.stringify([...new Set(ns)])))}
const getSL=()=>{try{return JSON.parse(fs.readFileSync(SL,'utf8'))}catch{return[]}};
// gleiche Prüfungen/Gewichte wie die Website (Marken-Test)
const CORE=['Instagram','Twitter','TikTok','YouTube','GitHub','LinkedIn'];
const SCEN={dach:{tmx:30,tms:12,wko:14,nd:8,dai:10,dcom:8,dat:8,dde:5,sok:6,sor:2},intl:{tmx:30,tms:14,wko:4,nd:10,dai:14,dcom:16,dat:1,dde:2,sok:10,sor:4},recht:{tmx:40,tms:25,wko:15,nd:12,dai:2,dcom:2,dat:1,dde:1,sok:1,sor:0},domain:{tmx:15,tms:5,wko:5,nd:3,dai:25,dcom:25,dat:10,dde:6,sok:3,sor:1},social:{tmx:20,tms:6,wko:4,nd:4,dai:8,dcom:6,dat:2,dde:1,sok:30,sor:15}};
const LIVE=/Eingetragen|Registered|Angemeldet|Filed/i,EU=['AT','EM','DE','WO','CH'];
function checks(b,dom){const so=Object.entries(b?.social||{}).filter(([,v])=>v!=='?');const share=a=>a.length?a.filter(([,v])=>v==='free').length/a.length:null;
 const d=t=>dom[t]==null||dom[t]==='unknown'?null:dom[t]==='free'?1:0;
 return{tmx:b?.tm?(b.tm.filter(t=>LIVE.test(t.s)&&EU.includes(t.o)&&t.c.some(c=>[9,35,36,38,42].includes(c))).length?0:b.tm.some(t=>LIVE.test(t.s))?.5:1):null,
  tms:b?.tm?((s=>s>3?0:s?.5:1)((b.tmSim||[]).filter(t=>t.d<=2&&LIVE.test(t.s)&&EU.includes(t.o)).length)):null,
  wko:b?.wko==null?null:b.wko.hits?0:1,nd:b?.northdata==null?null:b.northdata.exact?.3:b.northdata.list.length?.8:1,
  dai:d('ai'),dcom:d('com'),dat:d('at'),dde:d('de'),sok:share(so.filter(([k])=>CORE.includes(k))),sor:share(so.filter(([k])=>!CORE.includes(k)))}}
function score(c,w){let s=0,t=0,m=0;for(const[k,wt]of Object.entries(w)){if(c[k]==null){m+=wt;continue}s+=c[k]*wt;t+=wt}return{score:t?Math.round(s/t*100):null,coverage:Math.round(t/(t+m||1)*100)}}
const PAT={allgemein:n=>n.length<=9&&!/(bau|zug|base|db|stack|grid|frame|ify|ly|hub|flow|kit|os|io|ix|one|gate|zone|line|port|werk)$/.test(n),base:n=>/(base|db|stack|grid|frame)$/.test(n),bau:n=>/(bau|zug)$/.test(n),universal:n=>/^(meta|omni|uni|pan|all|ever|total|voll|grund|ganz|haupt|prime|omega|nova|core)/.test(n),alle:()=>true};
async function rank({scenario='all',pattern='alle',onlyAiFree=false,limit=20,minCoverage=0}){
 const ba=(await j('/api/brandall')).data||{};const names=Object.keys(ba).filter(PAT[pattern]||PAT.alle);
 const doms=await j('/api/check',{domains:names.slice(0,150).flatMap(n=>['ai','com','at','de'].map(t=>n+'.'+t))});
 const rest=names.slice(150);for(let i=0;i<rest.length;i+=150)Object.assign(doms,await j('/api/check',{domains:rest.slice(i,i+150).flatMap(n=>['ai','com','at','de'].map(t=>n+'.'+t))}));
 const ks=scenario==='all'?Object.keys(SCEN):[scenario];
 const rows=names.map(n=>{const c=checks(ba[n],Object.fromEntries(['ai','com','at','de'].map(t=>[t,doms[n+'.'+t]])));const per=Object.fromEntries(ks.map(k=>[k,score(c,SCEN[k])]));
  const sc=ks.map(k=>per[k].score).filter(x=>x!=null);return{name:n,score:sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):null,coverage:per[ks[0]].coverage,ai:doms[n+'.ai'],com:doms[n+'.com'],trademarkChecked:!!ba[n]?.tm,perScenario:Object.fromEntries(ks.map(k=>[k,per[k].score]))}})
  .filter(r=>r.score!=null&&r.coverage>=minCoverage&&(!onlyAiFree||r.ai==='free')).sort((a,b)=>b.score-a.score);
 return rows.slice(0,limit)}
const txt=o=>({content:[{type:'text',text:JSON.stringify(o,null,1)}]});
function build(){const s=new McpServer({name:'namensfabrik',version:'1.0.0'});
 s.tool('status','Crawler-Status: Warteschlange, geprüfte Namen, Markensperre',{},async()=>txt((await j('/api/brandall')).status));
 s.tool('domains_check','Domains live prüfen (frei/vergeben) inkl. Porkbun-Preis',{domains:z.array(z.string()).max(600)},async({domains})=>{const r=await j('/api/check',{domains});const p=await j('/api/prices');const o=await Promise.all(Object.keys(r).slice(0,60).map(d=>j('/api/offers?d='+encodeURIComponent(d))));return txt(Object.fromEntries(Object.entries(r).map(([d,s])=>[d,{status:s,price:p[d.split('.').pop()]||null,offers:(o.find(x=>x.domain===d)||{}).offers}])))});
 s.tool('brand_test','Ergebnis Marken-Test für einen Namen (Marke, Firmen AT/EU, 48 Socials); startet Prüfung falls neu',{name:z.string()},async({name})=>{const n=clean(name);const ba=(await j('/api/brandall')).data||{};if(!ba[n]){await j('/api/brandq',{names:[n]});return txt({name:n,status:'eingereiht'})}return txt(ba[n])});
 s.tool('ranking','Bestenliste nach Szenario (all|dach|intl|recht|domain|social) und Muster (alle|allgemein|base|bau|universal)',{scenario:z.enum(['all','dach','intl','recht','domain','social']).optional(),pattern:z.enum(['alle','allgemein','base','bau','universal']).optional(),onlyAiFree:z.boolean().optional(),minCoverage:z.number().min(0).max(100).optional(),limit:z.number().min(1).max(200).optional()},async a=>txt(await rank(a)));
 s.tool('names_list','Namenskatalog lesen (optional gefiltert)',{contains:z.string().optional(),limit:z.number().max(2000).optional()},async({contains,limit=200})=>{const l=labels().filter(n=>!contains||n.includes(clean(contains)));return txt({total:l.length,names:l.slice(0,limit)})});
 s.tool('names_add','Namen live in den Katalog aufnehmen (Website wird neu gebaut) und prüfen lassen',{names:z.array(z.string()).min(1).max(500)},async({names})=>{const add=names.map(clean).filter(Boolean);const l=labels();const neu=add.filter(n=>!l.includes(n));rebuild([...l,...neu]);const q=await j('/api/brandq',{names:neu.slice(0,300)});return txt({added:neu.length,total:l.length+neu.length,queued:q.queued})});
 s.tool('names_remove','Namen aus dem Katalog entfernen',{names:z.array(z.string()).min(1)},async({names})=>{const rm=new Set(names.map(clean));const l=labels();rebuild(l.filter(n=>!rm.has(n)));return txt({removed:l.filter(n=>rm.has(n)).length})});
 s.tool('shortlist_get','Gemeinsame Shortlist lesen',{},async()=>txt(getSL()));
 s.tool('shortlist_set','Name auf Shortlist setzen oder entfernen (mit Notiz)',{name:z.string(),on:z.boolean(),note:z.string().max(500).optional()},async({name,on,note})=>{const n=clean(name);let sl=getSL().filter(x=>x.name!==n);if(on)sl.push({name:n,note:note||'',at:new Date().toISOString()});fs.writeFileSync(SL,JSON.stringify(sl));return txt(sl)});
 return s}
async function authOk(req){const h=req.headers.authorization||'';const t=h.startsWith('Bearer ')?h.slice(7):'';if(!t)return false;if(TOK&&t===TOK)return true;
 if(ISS){try{const r=await fetch(ISS.replace(/\/$/,'')+'/oidc/v1/userinfo',{headers:{authorization:'Bearer '+t}});return r.ok}catch{return false}}return false}
http.createServer(async(req,res)=>{
 if(req.url==='/health'){res.end('ok');return}
 if(!req.url.startsWith('/mcp')){res.statusCode=404;return res.end()}
 if(!(await authOk(req))){res.statusCode=401;res.setHeader('www-authenticate','Bearer realm="AccessOne"');return res.end('unauthorized')}
 let body='';for await(const c of req)body+=c;
 const server=build();const tr=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 res.on('close',()=>{tr.close();server.close()});await server.connect(tr);await tr.handleRequest(req,res,body?JSON.parse(body):undefined);
}).listen(PORT,'127.0.0.1',()=>console.log('mcp up',PORT,ISS?'AccessOne':'token'));
