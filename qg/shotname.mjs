import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync('cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();await p.setViewportSize({width:1600,height:1000});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('https://medicine-fax-cooper-sorts.trycloudflare.com/',{timeout:60000});await p.waitForTimeout(8000);
await p.fill('#q',process.argv[2]);await p.press('#q','Enter');await p.waitForTimeout(8000);
await p.screenshot({path:process.argv[3]});console.log(JSON.stringify({errs}));process.exit(0)
