// Quality-Gate: Screenshots im bcli-Cloudbrowser (nicht lokal)
import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync(fs.existsSync('cdp-qg.txt')?'cdp-qg.txt':'cdp.txt','utf8').trim());const ctx=b.contexts()[0];const p=await ctx.newPage();await p.setViewportSize({width:1600,height:1000});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:18090/?qg',{timeout:60000});await p.waitForTimeout(6000);await p.evaluate(()=>document.querySelector(`[data-tab="test"]`).click()).catch(()=>{});await p.waitForFunction(()=>Object.keys(window.BA||{}).length>0||document.body.innerText.includes(" Namen fertig geprüft")&&!/ 0 Namen fertig/.test(document.body.innerText),null,{timeout:120000}).catch(()=>console.log("brand-data timeout"));
const out=process.argv[2]||'/Users/mh/Downloads/werkos-domains/qg';
await p.keyboard.press("Escape");await p.mouse.move(5,5);
for(const t of (process.argv[3]||'test,komp,crea,arch').split(',')){await p.keyboard.press("Escape");await p.mouse.move(5,5);await p.evaluate(t=>{document.getElementById("pop")?.classList.remove("on");document.querySelector(`[data-tab="${t}"]`).click()},t).catch(()=>{});await p.waitForTimeout(+(process.env.QGW||4000));await p.screenshot({timeout:90000,animations:"disabled",path:`${out}-${t}.png`})}
console.log(JSON.stringify({errors:errs.slice(0,5)}));await p.close();process.exit(0);
