// Baut web/index.html aus template.html + data/labels.txt
import fs from 'node:fs';
const names=fs.readFileSync('data/labels.txt','utf8').split(/\s+/).filter(Boolean);
const ae=fs.existsSync('data/accessone-en.txt')?fs.readFileSync('data/accessone-en.txt','utf8').split(/\s+/).filter(Boolean):[];
const ao=fs.existsSync('data/accessone.txt')?fs.readFileSync('data/accessone.txt','utf8').split(/\s+/).filter(Boolean):[];
fs.writeFileSync('server/index.html',fs.readFileSync('web/template.html','utf8').replace('__NAMES__',JSON.stringify(names)).replace('__AO__',JSON.stringify(ao)).replace('__AE__',JSON.stringify(ae)).replace('__ECHT__',JSON.stringify(fs.existsSync('data/echt.txt')?fs.readFileSync('data/echt.txt','utf8').split(/\s+/).filter(Boolean):[])));
console.log('index.html mit',names.length,'Namen +',ao.length,'AccessOne +',ae.length,'AccessOne-EN');
