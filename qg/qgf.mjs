import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync(fs.existsSync('cdp-qg.txt')?'cdp-qg.txt':'cdp.txt','utf8').trim());const p=await b.contexts()[0].newPage();await p.setViewportSize({width:1600,height:1000});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:18090/?qg',{timeout:60000});await p.waitForTimeout(8000);
await p.evaluate(()=>{document.getElementById('pop')?.classList.remove('on');localStorage.removeItem('freef');document.querySelector('[data-tab="test"]').click()});await p.waitForTimeout(30000);
await p.evaluate(()=>document.querySelector('[data-patf="allg"]').click());await p.waitForTimeout(3000);
await p.evaluate(()=>document.querySelector('[data-freef="ai"]').click());await p.waitForTimeout(4000);
await p.screenshot({path:process.argv[2],timeout:90000});
const rows=await p.evaluate(()=>[...document.querySelectorAll('[data-t26]')].slice(0,8).map(e=>e.dataset.t26));
await p.evaluate(()=>{document.querySelector('[data-freef="ai"]').click();document.querySelector('[data-patf="all"]').click()});
console.log(JSON.stringify({errs,rows}));process.exit(0)
