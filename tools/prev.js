<script>
(function(){
const PM=[['Finanzen','coins'],['Buchhaltung','calculator'],['Mail','envelope'],['Chat','chats-circle'],['Dokumente','file-text'],['Tabellen','table'],['Aufgaben','list-checks'],['Kalender','calendar'],['Kontakte','address-book'],['Zugang','shield-check'],['Abläufe','flow-arrow'],['PC Live','desktop'],['Browser','browser']];
const ACS=['#2563eb','#16a34a','#7c3aed','#ea580c','#0891b2','#be123c'];
let PN=localStorage.getItem('pvn')||'plugbau',AC=localStorage.getItem('pvac')||ACS[0],DOMS={};
const C=n=>n.charAt(0).toUpperCase()+n.slice(1);
const slug=p=>p.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ /g,'');
function split(n){let parts=[];try{parts=(typeof mean==='function'?mean(n).parts:[])||[]}catch{}
 if(parts.length>1&&n.startsWith(parts[0]))return[C(parts[0]),n.slice(parts[0].length)];const h=Math.ceil(n.length/2);return[C(n.slice(0,h)),n.slice(h)]}
async function loadDoms(n){DOMS={};await Promise.all(['ai','com','at','de'].map(async t=>{const d=n+'.'+t;try{DOMS[d]=await(await fetch('/api/offers?d='+d)).json()}catch{}}));render()}
function dom(n,t){const o=DOMS[n+'.'+t];const st=o?.status||'…';const best=(o?.offers||[]).find(x=>x.price!=null);
 const link=best?`<a href="${best.url}" target="_blank" rel="noopener">${best.registrar} $${best.price.toFixed(2)}</a>`:(o?.offers?`<a href="${o.offers[0].url}" target="_blank" rel="noopener">${o.offers[0].registrar}</a>`:'');
 return `<span class="d">${n}.${t}</span><span class="s ${st}">${st==='free'?'frei':st==='taken'?'vergeben':st}</span><span>${link}</span>`}
function render(){const el=document.getElementById('prevview');if(!el)return;const n=PN,[a,b]=split(n),W=C(n);el.style.setProperty('--ac',AC);
 const sl=(typeof SHORT==='function'?SHORT():[]).slice(0,8);
 el.innerHTML=`<div class="pv-top"><input id="pvin" value="${n}" placeholder="Name eingeben …"><span class="chips">${ACS.map(c=>`<button data-pvac="${c}" class="${c===AC?'on':''}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c}"></span></button>`).join('')}</span><span class="lbl">Enter übernimmt · Shortlist: ${sl.map(x=>`<a href="#" data-pvn="${x}">${C(x)}</a>`).join(' · ')||'–'}</span></div>
 <div class="pv-grid">
 <div class="pv-card"><h4><i class="ph ph-text-aa"></i>Schriftzug · 6 Stile</h4>
  <div class="wm wm1">${W}</div><div class="wm wm5">${a}<i>${b}</i></div><div class="wm wm6"><b>${a}</b>${b}</div>
  <div class="wm wm2 dark">${W}</div><div class="wm wm3">${n}<span style="color:var(--ac)">_</span></div><div class="wm wm4 acc">${n}</div></div>
 <div class="pv-card"><h4><i class="ph ph-stack"></i>Produkte · Dachmarke + verständlicher Name</h4>
  ${PM.map(([p,i])=>`<div class="lk"><i class="ph ph-${i}" style="color:var(--ac)"></i><span class="b">${a}<i>${b}</i></span><span class="p">${p}</span><span class="u">${slug(p)}.${n}.ai</span></div>`).join('')}
  <div class="lk"><i class="ph ph-coins" style="color:#16a34a"></i><span class="b">Fintaro</span><span class="p">Buchhaltung</span><span class="u">powered by ${W}</span></div></div>
 <div class="pv-card"><h4><i class="ph ph-globe"></i>Domains · günstigster Anbieter</h4><div class="dm">${['ai','com','at','de'].map(t=>dom(n,t)).join('')}</div>
  <p class="lbl" style="margin-top:10px">Preise: Porkbun + Namecheap (USD, 1. Jahr). Links öffnen den Anbieter.</p></div>
 <div class="pv-card" style="grid-column:span 2"><h4><i class="ph ph-app-window"></i>App-Mockup</h4><div class="app"><div class="sb"><div class="b">${a}<i>${b}</i></div>${PM.slice(0,9).map(([p,i],k)=>`<div class="m ${k==1?'on':''}"><i class="ph ph-${i}"></i>${p}</div>`).join('')}</div>
  <div class="mn"><h3>Buchhaltung</h3><p>${W} · Belege, Konten, UVA – alles an einem Ort.</p></div></div></div>
 <div class="pv-card"><h4><i class="ph ph-lock-key"></i>Anmelden · Zugang (AccessOne)</h4><div class="login"><div class="b">${a}<i>${b}</i></div><small>Anmelden bei ${W} Zugang</small><div class="f">E-Mail</div><div class="f">Passwort</div><div class="go">Weiter</div><small style="margin:10px 0 0">zugang.${n}.ai</small></div></div>
 </div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){document.body.classList.toggle('prev',t.dataset.tab==='prev');if(t.dataset.tab==='prev'){render();loadDoms(PN)}}
 const c=e.target.closest('[data-pvac]');if(c){AC=c.dataset.pvac;localStorage.setItem('pvac',AC);render()}
 const k=e.target.closest('[data-pvn]');if(k){e.preventDefault();PN=k.dataset.pvn;localStorage.setItem('pvn',PN);render();loadDoms(PN)}},true);
document.addEventListener('keydown',e=>{if(e.target.id==='pvin'&&e.key==='Enter'){const v=e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'');if(v){PN=v;localStorage.setItem('pvn',v);render();loadDoms(v)}}});
window.pvShow=n=>{PN=n;render();loadDoms(n)};
})();
</script>
