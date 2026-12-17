// Rolle (Patient:in / Physio), Patientenauswahl und Demo-Aktionen
(function(){
 const $=id=>document.getElementById(id);
 const L=()=>{const l=document.documentElement.lang;return TX[l]?l:'de'};
 const t=k=>TX[L()][k]??TX.de[k];
 let tm;
 function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>el.classList.remove('on'),2800)}
 function setRole(r){
  document.documentElement.setAttribute('data-role',r);
  try{localStorage.setItem('ba_role',r)}catch(e){}
  var home=r==='physio'?'/':'/app/';document.querySelectorAll('.nav.only-p a:not(.on),.topbar a.sq').forEach(function(a){a.href=r==='physio'&&a.closest('.nav')?'/app/':home});
  document.querySelectorAll('[data-role]').forEach(b=>{if(b.tagName==='BUTTON'){const on=b.dataset.role===r;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}});
 }
 setRole(document.documentElement.getAttribute('data-role')||'patient');
 const sel=$('patSel');
 // echte Patient:innen aus PhysioPro (gleiches Gerät) statt Beispielnamen
 try{var P=JSON.parse(localStorage.getItem('physio_patienten')||'[]');if(P.length){sel.innerHTML=P.map(function(p){var n=((p.vorname||'')+' '+(p.nachname||'')).trim();var ini=((p.vorname||' ')[0]+(p.nachname||' ')[0]).toUpperCase();return '<option value="'+ini.replace(/"/g,'')+'">'+n.replace(/</g,'&lt;')+'</option>'}).join('')}}catch(e){}
 var svgU='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';['meAv','meAvF','meAv2'].forEach(function(i){var e=$(i);if(e)e.innerHTML=svgU});
 const pat=()=>sel.options[sel.selectedIndex].text;
 function syncPat(){if(!sel.options.length)return;document.querySelectorAll('.patName').forEach(e=>e.textContent=pat());$('patAv').textContent=sel.value;$('patAv2').textContent=sel.value;var n=$('pkName');if(n)n.textContent=pat()}
 sel.onchange=syncPat;syncPat();
 // Schöne Patientenliste statt der Standard-Auswahl
 var pkB=$('pkBtn');
 function esc2(x){return String(x).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function pickOpen(){
  var ov=document.createElement('div');ov.className='pk-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="pk-sh"><div class="pk-hd"><h3>'+esc2(t('forLbl'))+'</h3><button type="button" class="pk-x" aria-label="Schließen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
   '<label class="pk-s"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="'+esc2(t('pkSearch'))+'" aria-label="'+esc2(t('pkSearch'))+'"></label><div class="pk-list"></div></div>';
  document.body.appendChild(ov);
  var list=ov.querySelector('.pk-list'),inp=ov.querySelector('input');
  function draw(q){q=(q||'').toLowerCase();var html=[].map.call(sel.options,function(o,i){if(q&&o.text.toLowerCase().indexOf(q)<0)return'';var on=i===sel.selectedIndex;return '<button type="button" class="pk-it'+(on?' on':'')+'" data-i="'+i+'"><span class="av">'+esc2(o.value)+'</span><span>'+esc2(o.text)+'</span>'+(on?'<svg class="ok" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>':'')+'</button>'}).join('');list.innerHTML=html||'<div class="pk-empty">'+esc2(t('pkNone'))+'</div>'}
  draw('');
  inp.addEventListener('input',function(){draw(inp.value)});
  function close(){ov.remove();pkB.focus()}
  ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.pk-x')){close();return}var b=e.target.closest('.pk-it');if(b){sel.selectedIndex=+b.dataset.i;syncPat();close()}});
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&document.body.contains(ov)){close();document.removeEventListener('keydown',k)}});
  if(window.matchMedia('(hover:hover)').matches)inp.focus();
 }
 if(pkB)pkB.onclick=pickOpen;
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]');
  if(a){const k={sendPhysio:'tSent',saveFile:'tSaved',sendPat:'tSentP'}[a.dataset.act];toast(t(k).replace('{p}',pat()));return}
  if(e.target.closest('[data-demo]'))toast(t('tInbox'));
 });
})();
