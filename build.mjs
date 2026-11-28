// Baut web/index.html aus template.html + data/labels.txt
import fs from 'node:fs';
const names=fs.readFileSync('data/labels.txt','utf8').split(/\s+/).filter(Boolean);
fs.writeFileSync('server/index.html',fs.readFileSync('web/template.html','utf8').replace('__NAMES__',JSON.stringify(names)));
console.log('index.html mit',names.length,'Namen');
