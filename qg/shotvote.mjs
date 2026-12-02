import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync(process.env.CDP||'cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();await p.setViewportSize({width:1600,height:1000});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('https://medicine-fax-cooper-sorts.trycloudflare.com/',{timeout:60000});await p.mouse.move(800,5);await p.waitForTimeout(12000);
const cards=p.locator('#grid .t');const n1=await cards.nth(1).getAttribute('data-n'),n2=await cards.nth(2).getAttribute('data-n');
await cards.nth(1).locator('[data-vote="1"]').click();await p.waitForTimeout(800);
await p.locator(`#grid .t[data-n="${n2}"] [data-vote="-1"]`).click();await p.waitForTimeout(1500);await p.mouse.move(800,5);await p.waitForTimeout(800);
const first=await cards.nth(0).getAttribute('data-n');const gone=await p.locator(`#grid .t[data-n="${n2}"]`).count();
const votes=await (await fetch('https://medicine-fax-cooper-sorts.trycloudflare.com/api/votes')).json();
await p.screenshot({path:process.argv[2]});
// zurücksetzen
await p.evaluate(([a,c])=>Promise.all([fetch('/api/vote',{method:'POST',body:JSON.stringify({name:a,v:0})}),fetch('/api/vote',{method:'POST',body:JSON.stringify({name:c,v:0})})]),[n1,n2]);
console.log(JSON.stringify({fav:n1,firstNow:first,denied:n2,deniedStillShown:gone,votes,errs}));process.exit(0)
