// Screenshot eines Tabs im bcli-Cloud-Browser: node qg/shot.mjs <tab> <out.png>
import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync(process.env.CDP||'cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();await p.setViewportSize({width:1600,height:1000});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('https://medicine-fax-cooper-sorts.trycloudflare.com/',{timeout:60000});await p.waitForTimeout(6000);
await p.evaluate(t=>{document.getElementById('pop')?.classList.remove('on');document.querySelector(`[data-tab="${t}"]`).click()},process.argv[2]);await p.mouse.move(800,5);await p.waitForTimeout(9000);await p.mouse.move(800,5);await p.evaluate(()=>document.getElementById('pop')?.classList.remove('on'));await p.waitForTimeout(800);
await p.screenshot({path:process.argv[3],timeout:90000});console.log(JSON.stringify({errs}));await p.close();process.exit(0);
