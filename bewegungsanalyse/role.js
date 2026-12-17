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
 function syncPat(){document.querySelectorAll('.patName').forEach(e=>e.textContent=pat());$('patAv').textContent=sel.value;$('patAv2').textContent=sel.value}
 sel.onchange=syncPat;syncPat();
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]');
  if(a){const k={sendPhysio:'tSent',saveFile:'tSaved',sendPat:'tSentP'}[a.dataset.act];toast(t(k).replace('{p}',pat()));return}
  if(e.target.closest('[data-demo]'))toast(t('tInbox'));
 });
})();
