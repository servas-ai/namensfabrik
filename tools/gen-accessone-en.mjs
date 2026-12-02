#!/usr/bin/env node
// Prompt-gefilterter Kandidatenpool; schreibt nie direkt in den kanonischen Katalog.
// Ausgabe data/accessone-en.txt: "name" oder "name|tld" (tld = fließende Endung). Aufruf: node tools/gen-accessone-en.mjs
import fs from 'node:fs';
import { loadPromptContext, validateCandidate } from './accessone-prompt-check.mjs';
const W = (s) => s.split(/\s+/).filter(Boolean);

// A) Material/Tier/Natur × Tor/Schlüssel/Burg-Kern  (ironkey, oakgate, ravenward …)
const MAT = W(`iron steel stone oak onyx cobalt titan atlas north summit crest anchor harbor haven bright true clear sure prime noble crown royal sterling slate flint basalt granite ridge solid steady sound firm blue red silver gold amber ivory ebony cedar pine birch maple raven falcon eagle wolf lion fox owl hawk`);
const CORE = W(`gate key lock vault keep ward guard shield pass port bridge door hold bolt seal bond link hub wall fort tower arch`);

// B) Fließende Domains: label + Endung = ein Wort (gate.zone, key.one …)
const LAB = W(`key gate pass safe trust vault seal bond haven shield guard ward lock sign proof verify secure sure true clear open enter allow grant admit access entry iron steel stone oak north summit anchor harbor bridge beacon sentry sentinel warden keeper steward bastion citadel aegis argus vigil crest atlas orbit bolt latch hinge hold wall fort tower arch crown royal prime noble bright solid steady sound`);
const TLD = W(`in me one to ac is so sh codes ai io app com eu pro link cloud`);

// C) Erfundene, englisch klingende Kunstwörter (Sicherheits-Gefühl)
const ROOT = W(`ver tru sec sur kei lok gat pas ward guar shiel vaul sig auth cred sent bast cit arg aeg vig hav har anch beac lant pol van red ram pal gar bai moa don cas key lock gate safe trust seal bond clear true sure`);
const SUF = W(`a o ia io ly ify er ix is on ar um us ent ant ora ex ity ful ia ex ora ium eon`);

// D) Handverlesene Wörter und Marken-Kandidaten
const HAND = W(`
bastion bulwark citadel keystone lodestar northstar polaris vanguard redoubt rampart parapet palisade stockade garrison bailey moat donjon castle
sentinel sentry warden keeper steward chamberlain concierge doorman usher herald marshal custodian guardian protector defender
aegis argus vigil beacon lantern harbor haven anchor mooring berth lighthouse
veriq verio vervo verity veritas veri verox sekra secura secuvo secury securo trusta trusto trustly truvia truwa truly trueway
kiro keyro keyla keyvo keyly keyra lokio lockra lockly gatra gatio gatly gately passly passio passra passage passport passkey
wardly wardo wardex guardo guardia guardly shieldo shieldly vaulta vaultly vaultex sealio seally bondly bondio
signa signly signio authly authio authra authora authex credly credo credia
onegate onekey onepass oneward onelock onevault oneport onedoor onehub onelink oneseal onebond
allgate allkey allpass allport allwise alldoor
opengate openkey openpass openward openport opendoor openhub
safegate safekey safepass safeward safeport safedoor safehub safelink safeseal
trustgate trustkey trustpass trustward trustport trustdoor trusthub trustlink trustseal
sureway surepass suregate surekey truepass truegate truekey trueward
clearpass clearkey cleargate clearward clearport clearseal
brightgate brightkey brightpass brightward
nodelock nodekey nodegate nodeward nodepass
hexgate hexkey hexward hexlock hexpass hexvault
orbitgate orbitkey orbitpass orbitward orbitlock orbitvault
quantgate quantkey quantpass quantward quantlock
zerogate zerokey zeropass zeroward zerolock zerotrust
primegate primekey primepass primeward primelock primevault
`);

const V = /[aeiouy]/;
const join = (r, s) => (V.test(r.slice(-1)) && V.test(s[0]) ? r.slice(0, -1) + s : r + s);
const CL = /(str|sch|nst|rst|ngt|nkt|spr|spl|scr|thr|chr|tch|ght|ntr|ndr|rtr|ntl|rch|rld|rnd|ldg)/;
const ok = (n) => n.length >= 5 && n.length <= 10 && V.test(n)
  && !/[^aeiouy]{4}/.test(n) && !/[^aeiouy]{3}$/.test(n) && !(/[^aeiouy]{3}/.test(n) && !CL.test(n))
  && !/(.)\1\1/.test(n) && !/yn|yo|yi|iy|ae|uu|ii/.test(n) && !/(sch|tz|ß|ä|ö|ü)/.test(n);

const out = new Map(); // name -> tld|''
const add = (n, t = '') => { n = n.toLowerCase().replace(/[^a-z0-9]/g, ''); if (n.length < 4 || n.length > 14) return; if (t || !out.has(n)) out.set(n, t || out.get(n) || ''); };

for (const m of MAT) for (const c of CORE) add(m + c);
for (const l of LAB) for (const t of TLD) if (l !== t && (l + t).length <= 13) add(l + t, t);
let h = 11;
for (const r of ROOT) for (const s of SUF) {
  const n = join(r, s); if (!ok(n)) continue;
  h = (h * 29 + n.length * 13 + n.charCodeAt(0) + n.charCodeAt(n.length - 1)) % 997;
  if (h % 100 < 38) add(n);
}

// E) Kräftige Kurzwörter (Tiere/Mythos/Stärke) × Tor/Schlüssel/ID – Stil "bond.id", "lion gate"
const BEAST = W(`lion wolf bear bull tiger panther lynx stag ram orca viper cobra rhino bison mammoth griffin phoenix dragon hydra titan atlas zeus thor odin ares apollo nova apex alpha omega delta sigma vega orion rigel sirius bond core prime peak crest forge rock iron steel flint onyx jade opal ruby stone raven falcon hawk eagle fox orbit pulse spark bolt blaze storm thunder shadow ghost phantom nomad ranger scout pilot captain admiral knight templar paladin warden sentinel marshal sheriff crown royal regal noble sterling summit ridge cliff canyon glacier arctic polar boreal`);
const POWER = W(`gate key id pass vault guard ward lock shield door port hold keep fort link hub`);
for (const b of BEAST) for (const p of POWER) add(b + p, ['id'].includes(p) ? 'id' : '');
for (const b of BEAST) for (const t of W('in me one to ac is so sh codes ai io app com eu pro link cloud')) add(b + t, t);

// F) Fließende Domains: Wort + Endung liest sich als Satz/Wort (safe.zone, trust.works, gate.systems)
const FW = W(`login signin signon passkey token badge pass key id access entry door gate lock unlock vault guard guardian shield ward warden keeper keep safe secure trust sure true sound solid sealed locked quiet silent clear clean pure prime first open smart swift direct simple easy bright bold brave keen sharp wise fair just right trusted verified approved cleared granted one single unified united shared common mutual joint auth identity me my our your we`);
const FT = W(`in me one to ac is so sh codes ai io app com eu pro link cloud`);
const FOK = new Set(['in','me','one','to','ac','is','so','sh','codes','ai','io','app','com','eu','pro','link','cloud']);
for (const w of FW) for (const t of FT) {
  if (w === t || (w + t).length > 13 || !FOK.has(t)) continue;
  // nur Kombinationen, die als echte Redewendung/Wort taugen: Wort ≥3 Zeichen, Endung sinnvoll zur Wortart
  const ADJ = /^(safe|secure|trust|sure|true|sound|solid|steady|firm|sealed|locked|hidden|quiet|silent|calm|clear|clean|pure|prime|first|final|open|smart|swift|rapid|instant|direct|simple|easy|plain|bright|bold|brave|keen|sharp|wise|fair|just|right|proper|trusted|verified|approved|cleared|granted)$/;
  const NOUN = /^(vault|guard|guardian|shield|ward|warden|keeper|keep|hold|gate|gatekeeper|door|key|pass|passage|portal|access|entry|login|signin|one|single|unified|united|shared|common|mutual|joint|team|crew|squad|circle|club|guild|union|alliance|pact|bond|link|tie|knot|thread|chain|bridge|route|path|way|track|trail|lane|road|hub|core|base|root|origin|source)$/;
  const PLACE = /^(north|south|east|west|up|over|under|in|out|all|every|any|each|next|now|here|there|home|my|our|your|we)$/;
  const good = ADJ.test(w) ? ['zone','works','space','pay','work','page','tools','cloud','systems','link','run','one','ai','pro'].includes(t)
    : NOUN.test(w) ? ['zone','works','systems','tools','cloud','link','run','team','one','ai','pay','work','page','pro','network','space'].includes(t)
    : PLACE.test(w) ? ['zone','works','team','space','cloud','link','one','ai','page','pay'].includes(t) : false;
  if (good) add(w + t, t);
}

// G) Noch mehr starke Wörter × Login-Endungen (Stil bond.id / lion.link)
const BEAST2 = W(`jaguar puma cougar leopard cheetah hyena jackal coyote badger otter beaver moose elk bison yak oryx ibex condor osprey kestrel harrier merlin swift heron crane stork owl wren finch lark sparrow robin raven crow magpie jay kite vulture albatross pelican shark marlin manta barracuda kraken leviathan hydra sphinx chimera pegasus centaur minotaur cyclops golem wraith specter valkyrie viking spartan trojan roman saxon norse celt samurai ronin shogun ninja shaman druid oracle sage monk abbot bishop cardinal baron duke earl count prince regent tsar kaiser caesar consul tribune legion cohort phalanx bastion citadel keepfort castle tower turret rampart bulwark moat drawbridge portcullis`);
for (const b of BEAST2) for (const t of W('in me one to ac is so sh codes ai io app com eu pro link cloud')) add(b + t, t);
for (const b of BEAST2) for (const p of W('gate key pass vault lock guard ward shield door')) if (ok(b + p)) add(b + p);
for (const n of HAND) add(n);

const context = loadPromptContext();
const candidates = [];
const seenNames = new Set();
const seenDomains = new Set();
for (const [n, t] of out.entries()) {
  const line = t ? n + '|' + t : n;
  const candidate = validateCandidate(line, context);
  if (!candidate || candidate.errors.length) continue;
  if (context.existingNames.has(candidate.name) || context.existingDomains.has(candidate.domain)) continue;
  if (seenNames.has(candidate.name) || seenDomains.has(candidate.domain)) continue;
  seenNames.add(candidate.name);
  seenDomains.add(candidate.domain);
  candidates.push(candidate);
}
candidates.sort((a, b) => a.domain.localeCompare(b.domain));
const lines = candidates.map((candidate) => candidate.raw);
fs.writeFileSync(new URL('../data/accessone-candidates.txt', import.meta.url), lines.join('\n') + (lines.length ? '\n' : ''));
const verified = candidates.filter((candidate) => candidate.availability === 'available').length;
console.log(lines.length + ' prompt-konforme Kandidaten in data/accessone-candidates.txt; ' + verified + ' mit frischem Verfügbarkeits-Snapshot; ' + (lines.length - verified) + ' ungeprüft. Hauptkatalog bleibt unverändert.');
