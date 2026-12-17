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
 document.querySelectorAll('button[data-role]').forEach(b=>b.onclick=()=>setRole(b.dataset.role));
 var def='patient';try{if(localStorage.getItem('pp_role')==='physio'||localStorage.getItem('physio_owner_uid'))def='physio'}catch(e){}
 setRole(document.documentElement.getAttribute('data-role')||def);
 const sel=$('patSel');
 const pat=()=>sel.options[sel.selectedIndex].text;
 function syncPat(){document.querySelectorAll('.patName').forEach(e=>e.textContent=pat());$('patAv').textContent=sel.value;$('patAv2').textContent=sel.value}
 sel.onchange=syncPat;syncPat();
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]');
  if(a){const k={sendPhysio:'tSent',saveFile:'tSaved',sendPat:'tSentP'}[a.dataset.act];toast(t(k).replace('{p}',pat()));return}
  if(e.target.closest('[data-demo]'))toast(t('tInbox'));
 });
})();
