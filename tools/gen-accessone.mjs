#!/usr/bin/env node
// AccessOne-Alternativen: Hand-Liste + Wortbausteine (Tor/Schlüssel/Zugang/Vertrauen/Identität/Weitergabe, mehrsprachig)
// → data/accessone.txt (eine Zeile pro Name). Aufruf: node tools/gen-accessone.mjs
import fs from 'node:fs';
const W = (s) => s.split(/\s+/).filter(Boolean);

// ---- 1) Hand-Liste: echte/halbechte Wörter, Mythen, Rollen, Kunstwörter -------------------------------------
const HAND = W(`
pforte pfoertner schleuse sluice wicket turnstile lintel threshold vestibule foyer atrium portico postern gatehouse barbican drawbridge portcullis
sentry warden steward chamberlain seneschal concierge doorman usher herald marshal beadle verger porter janitor turnkey keeper huetter wachtmeister torwart torhueter
schluesselwart schluesselbund schluesselring schluesselfertig zugangsrecht zutritt einlass eintritt zugriff zugang durchlass durchgang durchlauf zugo einlo eintro zutra
janus janua ianua ianitor heimdall heimdal cerberus zerberus hekate hecate anubis cardea cardia forculus limentia limentinus carna argus argos aegis aegir
sesam sesamo simsim opensesam aperio apertum aditus aditio aditum introitus accessus ingress ingressa egress
limen limena limeno limina liminal liminis liminara
clavis clavio clavia clavera clavora clavion clavex clavix clavero clavigo claviger clavius
sleutel sleuta nyckel nyckla noegle avaimo klucho klucza kagiro kagiya miftah anahtar chiavo chiavia chiavera llavero llavia llavio
keystone keyhole keyring keycard keymaster keyholder keywarden keyward keygate keyport keypass keyvault keybridge keyflow keyhub keynode keyzone
passkey passage passagio passaro passora passiva passport passwart passwerk passgate passbau passweg passzug passkern
gatekeeper gatewarden gateward gatehub gatelink gatepass gatepoint gatepost gatewise gateflow gatefort gateburg
openkey opengate openward opendoor openway openport openhub opensesame
loginia loginio logina logino logix logiva logora logwart logtor
signa signio signora signero signivo signum signet signete signal
identa identio identia identor identix identiva identum identwart egida egidia egidio ego egon egora
selvia selvio selva selvo selvik selvora
truva truvia truvio truvo trauwerk trauhub traugate trauring trauto
fidus fidia fidio fidora fidelis fidelio fidelia fidero fidex fidenz fidanza fiducia fiduzia fiducio
credo credia credio credora credix credenz credenza credent
vigil vigila vigilo vigilia vigilio vigilant vigor
custos custodia custodio custora custoro
arx arca arcus arcana arcano arcora
bastio bastia bastion bastiona bastora burgwart burgtor burgring
zitadelle citadel citadella citadelo citara
bollwerk bollwart bulwark bulwarc
vallum vallo vallis vallora
munio munia munita
tutela tutelo tutora
securo securia securio sicheron sicherna sichora sichwart sichtor
einzug einzugo einlog einlogo einlogin einkey einpass einpforte einhub einport einring
unum unio unisa uniso unity unitor unitas
henos hena henio henora
eins einsa einso einsbund einswert einsring einskern
ichi ichio ichora
monogate monokey monopass monolog monolock monoport
solokey sologate solopass solowart sololog solora solvo
omnigate omnikey omnipass omniport omnilog omniwart omniring
unigate unikey unipass uniport unilog uniwart uniring unitor
relaya relayo relayra stabo stabwerk stabring stabtor reicha reicho reichweit
uebergabe uebergabo uebertor uebergang uebergate
traditio tradio tradora
delega delego delegio delegor delegat
medio mediora medius
bruecke bruckia brucko ponte pontio pontia pontis pontor
nexo nexa nexia nexio nexor nexus nexis nexum
fuga fugio fugora
kupplo kupplung kopplung kopplio
anschluss anschlo anschlora
dockia dockio dockor jacko jackora
`);

// ---- 2) Wortbausteine × Endungen (deterministisch, nur aussprechbare) ---------------------------------------
const ROOTS = W(`
port pyl thyr janu tori tor dwar limen vest ostia atri
clav cle schlus
accen adit intro entr zug
sesam apert aper oeff
cust vigil wach wart hut sent argu aeg bast citad zitad burg fest bulwar vall muni tutel secur sicher fid fidu trau vertr cred loy
ident ego selv pers sign nym
uno uni unum hen eins ein ichi mono sol solo
relay stab reich passa tradi deleg bruck pont medi
nex join fug plug dock
lock ward gate door pass key
`);
const SUF = W(`a o io ia ium ix ex is us ora ero iva ent ar on ly ona ira ido ion ri ra ro`);

const V = /[aeiouy]/;
const join = (r, s) => (V.test(r.slice(-1)) && V.test(s[0]) ? r.slice(0, -1) + s : r + s);
const CL = /(str|sch|nst|rst|ngt|nkt|spr|spl|scr|thr|chr|tch|ght|ntr|ndr|rtr|ntl)/;
const ok = (n) => n.length >= 5 && n.length <= 10 && !/(.)\1/.test(n.replace(/(ss|ll|tt|ee|oo)/g, '')) && V.test(n)
  && !/[^aeiouy]{4}/.test(n) && !/[^aeiouy]{3}$/.test(n)
  && !(/[^aeiouy]{3}/.test(n) && !CL.test(n))
  && !/(?:ch|sch|ck|tz)(?:ch|sch|ck|tz)/.test(n) && !/yn|yo|yi|iy/.test(n);

const GEN = new Set();
let h = 7;
for (const r of ROOTS) for (const s of SUF) {
  const n = join(r, s);
  if (!ok(n)) continue;
  // gleichmäßig ~40 % behalten (deterministisch), damit der Pool nicht ausufert
  h = (h * 31 + n.length * 17 + n.charCodeAt(0) + n.charCodeAt(n.length - 1)) % 1009;
  if (h % 100 < 40) GEN.add(n);
}

const clean = (n) => n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
const all = [...new Set([...HAND, ...GEN].map(clean))].filter((n) => n.length >= 3 && n.length <= 14).sort();
fs.writeFileSync(new URL('../data/accessone.txt', import.meta.url), all.join('\n') + '\n');
const old = new Set(fs.readFileSync(new URL('../data/labels.txt', import.meta.url), 'utf8').split(/\s+/));
console.log(`${all.length} Namen (Hand ${new Set(HAND).size}, Bausteine ${GEN.size}), davon neu gegenüber labels.txt: ${all.filter((n) => !old.has(n)).length}`);
