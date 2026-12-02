import {chromium} from 'playwright-core';import fs from 'fs';
const b=await chromium.connectOverCDP(fs.readFileSync('cdps.txt','utf8').trim());const p=await b.contexts()[0].newPage();const u=[];
p.on('request',r=>{if(/status|revved|domain/i.test(r.url())&&["xhr","fetch"].includes(r.resourceType()))u.push(r.method()+' '+r.url()+' '+(r.postData()||'').slice(0,200))});
await p.goto('https://www.namecheap.com/domains/registration/results/?domain=keyzone.one',{timeout:60000});await p.waitForTimeout(8000);console.log(u.join('\n'));process.exit(0)
