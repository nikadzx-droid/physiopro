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
 // Schöne Auswahl-Listen (Patient:in, Übung, Tempo) statt der Standard-Auswahl
 function esc2(x){return String(x).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 var lockY=0;
 function lock(on){var H=document.documentElement;if(on){lockY=window.scrollY;document.body.style.top=-lockY+'px';H.classList.add('pk-lock')}else{H.classList.remove('pk-lock');document.body.style.top='';window.scrollTo(0,lockY)}}
 function picker(sel,btn,title,o){
  o=o||{};
  var ov=document.createElement('div');ov.className='pk-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  var search=o.search&&sel.options.length>7;
  ov.innerHTML='<div class="pk-sh"><div class="pk-hd"><h3>'+esc2(title)+'</h3><button type="button" class="pk-x" aria-label="'+esc2(t('cdStop'))+'"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
   (search?'<label class="pk-s"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="'+esc2(o.ph||t('pkSearch'))+'" aria-label="'+esc2(o.ph||t('pkSearch'))+'"></label>':'')+'<div class="pk-list"></div></div>';
  document.body.appendChild(ov);lock(true);
  var list=ov.querySelector('.pk-list'),inp=ov.querySelector('input');
  var OK='<svg class="ok" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
  function draw(q){q=(q||'').toLowerCase();var html=[].map.call(sel.options,function(op,i){if(q&&op.text.toLowerCase().indexOf(q)<0)return'';var on=i===sel.selectedIndex;return '<button type="button" class="pk-it'+(on?' on':'')+'" data-i="'+i+'">'+(o.avatar?'<span class="av">'+esc2(op.value)+'</span>':'')+'<span>'+esc2(op.text)+'</span>'+(on?OK:'')+'</button>'}).join('');list.innerHTML=html||'<div class="pk-empty">'+esc2(t('pkNone'))+'</div>'}
  draw('');if(inp)inp.addEventListener('input',function(){draw(inp.value)});
  var cur=list.querySelector('.on');if(cur)cur.scrollIntoView({block:'center'});
  function close(){document.removeEventListener('keydown',key);ov.remove();lock(false)}
  function key(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',key);
  ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.pk-x')){close();return}var b=e.target.closest('.pk-it');if(b){sel.selectedIndex=+b.dataset.i;close();sel.dispatchEvent(new Event('change',{bubbles:true}))}});
  // Wischen im Fenster bewegt nie die Seite dahinter
  ov.addEventListener('touchmove',function(e){if(!e.target.closest('.pk-list'))e.preventDefault()},{passive:false});
 }
 function bind(selId,btnId,titleKey,o){
  var sel=$(selId),btn=$(btnId);if(!sel||!btn)return;
  var lbl=btn.querySelector('b')||btn.querySelector('#pkName');
  function sync(){var op=sel.options[sel.selectedIndex];if(lbl)lbl.textContent=op?op.text:'–'}
  sel.addEventListener('change',sync);try{new MutationObserver(sync).observe(sel,{childList:true,subtree:true,characterData:true})}catch(e){}
  btn.addEventListener('click',function(){picker(sel,btn,t(titleKey),o)});sync();
 }
 bind('patSel','pkBtn','forLbl',{avatar:true,search:true});
 bind('exSel','exBtn','pkEx',{search:true,ph:t('pkEx')});
 bind('speed','spBtn','pkSpeed',{});
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]');
  if(a){const k={sendPhysio:'tSent',saveFile:'tSaved',sendPat:'tSentP'}[a.dataset.act];toast(t(k).replace('{p}',pat()));return}
  if(e.target.closest('[data-demo]'))toast(t('tInbox'));
 });
})();
