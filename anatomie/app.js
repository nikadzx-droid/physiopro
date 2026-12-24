{
const $=i=>document.getElementById(i),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=window.ppLang?ppLang.t(String(x)):x;if(c)e.className=c;return e};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const speicher={lies(k,d){try{return JSON.parse(localStorage.getItem('ppa-'+k))??d}catch{return d}},schreib(k,v){try{localStorage.setItem('ppa-'+k,JSON.stringify(v))}catch{}}};
const MU=Object.fromEntries(MUSKELN.map(m=>[m.id,m])),NV=Object.fromEntries(NERVEN.map(n=>[n.id,n]));
const Z={modus:speicher.lies('modus2','a'),tab:'atlas',region:'alle',tiefe:0,teil:0,ebenen:{b:1,m:1,l:0,n:0,v:0,g:0},wahl:null,frei:null,weg:[],glas:new Set(),marken:new Set(),nur:null,farbe:new Map(),labels:true,quiz:null,bild:null,bew:null,nerv:null};
const PAT=()=>Z.modus==='p',DEU=()=>Z.modus==='t'||PAT();
const EB=[['b','Knochen','#4f86d4'],['m','Muskeln','#dc4a4a'],['l','Bänder','#8a68cf'],['n','Nerven','#e2a02c'],['v','Gefäße','#dd4573'],['g','Organe','#2ba394']];

/* ---------- 3D-Szene ---------- */
const stage=$('stage'),ren=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false});
ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=.7;stage.prepend(ren.domElement);ren.domElement.tabIndex=0;ren.domElement.setAttribute('aria-label','3D-Körpermodell, mit Pfeiltasten drehen');
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.02,20);sc.add(cam);
const L1=new THREE.DirectionalLight(0xfff1e2,1.45);L1.position.set(-1.1,1.5,1.5);const L2=new THREE.DirectionalLight(0xb4cfff,.85);L2.position.set(1.7,.5,-1.3);const L3=new THREE.DirectionalLight(0xffc9a8,.32);L3.position.set(1.3,-.5,1);
for(const l of[L1,L2,L3]){cam.add(l,l.target);l.target.position.set(0,0,-.001)}
{ // Studio-Umgebung für weiche Spiegelungen
 const u=new THREE.Scene(),f=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.lookAt(0,0,0);u.add(m)};
 u.background=new THREE.Color(0x2b3140);f(0xffffff,7,5,2.4,-3,5,3);f(0xdfeaff,4,2,6,6,1,1);f(0xffe3cf,2.4,2,6,-6,0,-1);f(0xffffff,3,6,1.2,0,2,-6);f(0x5a6275,1,12,12,0,-6,0);
 const g=new THREE.PMREMGenerator(ren);sc.environment=g.fromScene(u,.03).texture;g.dispose()}
const C=h=>new THREE.Color(h).convertSRGBToLinear();
// Muskelfasern, Sehnenglanz und eingebackene Schatten
function mat(c,o={}){const m=new THREE.MeshStandardMaterial({color:C(c),roughness:o.r??.5,metalness:0,envMapIntensity:o.env??.46,side:THREE.DoubleSide,transparent:!!o.op,opacity:o.op||1,depthWrite:!o.op||o.op>.5,vertexColors:!!o.vc,emissive:C(o.em||'#000')});
 const F=!!o.vc,G=!!o.ao||F;if(!G)return m;m.customProgramCacheKey=()=>'pp'+F;
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao;varying float vAo;varying vec3 vLoc;'+(F?'attribute vec3 mid;attribute float seh;varying vec3 vMid;varying float vSeh;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;vLoc=position;'+(F?'vMid=mid;vSeh=seh;':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vAo;varying vec3 vLoc;${F?'varying vec3 vMid;varying float vSeh;':''}
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float lage(vec3 p,float k){vec3 q=p*k;float w=max(length(dFdx(q)),length(dFdy(q)));return (ns(q)-.5)*(1.-smoothstep(.35,1.1,w));}`)
  .replace('#include <color_fragment>','#include <color_fragment>\n'+(F?`float fa=lage(vMid,260.)*.55+lage(vMid,620.)*.75+lage(vMid,1500.)*.5+lage(vLoc,38.)*.22;float se=smoothstep(.12,.8,vSeh);
diffuseColor.rgb*=1.+fa*mix(.95,.34,se);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.86,.8),clamp(-fa*1.3,0.,1.)*(1.-se));`:`diffuseColor.rgb*=1.+lage(vLoc,55.)*.14+lage(vLoc,330.)*.12;`)+'\ndiffuseColor.rgb*=mix(vec3(.42,.2,.17),vec3(1.),smoothstep(.0,.95,vAo));')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(F?'roughnessFactor=clamp(mix(roughnessFactor-fa*.3,.52,se),.38,.95);':''))
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(F?`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hh=fa*mix(.00017,.00008,se);vec3 ka=cross(sy,normal),kb=cross(normal,sx);float de=dot(sx,ka);vec3 gr=sign(de)*(dFdx(hh)*ka+dFdy(hh)*kb);normal=normalize(abs(de)*normal-gr);}`:''))
  .replace('#include <aomap_fragment>',`float oc=mix(.3,1.,vAo);reflectedLight.indirectDiffuse*=oc*oc;reflectedLight.indirectSpecular*=oc*vAo;reflectedLight.directDiffuse*=mix(.55,1.,vAo);reflectedLight.directSpecular*=vAo*.6;reflectedLight.indirectSpecular*=.75;
float rd=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.2);totalEmissiveRadiance+=rd*vAo*vec3(.02,.026,.045);`)};return m}
const M={b:mat('#d9c69c',{ao:1,r:.58}),m:mat('#ffffff',{vc:1,r:.6}),l:mat('#b9d3dc',{ao:1,r:.4}),n:mat('#f3c61f',{r:.4}),v:mat('#cf2436',{r:.33}),w:mat('#3a62c4',{r:.33}),g:mat('#c26f74',{ao:1,r:.36}),lunge:mat('#d8939a',{ao:1,r:.42}),leber:mat('#8a2f2b',{ao:1,r:.28}),hirn:mat('#dba99f',{ao:1,r:.4}),O:mat('#e0204f',{r:.5,em:'#4a0a1c'}),E:mat('#1f6fe8',{r:.5,em:'#08265c'}),wahl:mat('#ffffff',{vc:1,r:.4,em:'#6b2c0c'}),wahlB:mat('#58b4ff',{ao:1,em:'#0a2c55'}),amber:mat('#ffa61a',{ao:1,r:.42,em:'#5a3000'}),frage:mat('#3f9bff',{ao:1,r:.42,em:'#0a2c66'}),glasm:mat('#c2463b',{ao:1,op:.2}),glas:mat('#e3d3b0',{ao:1,op:.2}),durch:mat('#ffffff',{vc:1,op:.86}),nervm:mat('#ffffff',{vc:1,op:.45})};
for(const k of['O','E','n','v','w']){M[k].polygonOffset=true;M[k].polygonOffsetFactor=-3;M[k].polygonOffsetUnits=-60}
const S=[];// Strukturen {k,n,s(eite),mesh,m(uskel-id),lat,de,schicht}
const VENE=/vein|vena/i;
const ORD=['','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'],ROM=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function nummer(n){let m=/^(\w+) (rib|metacarpal bone|metatarsal bone)$/.exec(n);const i=w=>ORD.findIndex(o=>o.toLowerCase()===w.toLowerCase());if(m)return{rib:[`${i(m[1])}. Rippe`,`Costa ${ROM[i(m[1])]}`],'metacarpal bone':[`${i(m[1])}. Mittelhandknochen`,`Os metacarpale ${ROM[i(m[1])]}`],'metatarsal bone':[`${i(m[1])}. Mittelfußknochen`,`Os metatarsale ${ROM[i(m[1])]}`]}[m[2]];
 if(m=/^(Proximal|Middle|Distal) phalanx of (\w+) finger of (hand|foot)$/.exec(n))return[{Proximal:'Grundglied',Middle:'Mittelglied',Distal:'Endglied'}[m[1]]+`, ${i(m[2])}. ${m[3]==='hand'?'Finger':'Zehe'}`,{Proximal:'Phalanx proximalis',Middle:'Phalanx media',Distal:'Phalanx distalis'}[m[1]]+` ${m[3]==='hand'?'manus':'pedis'} ${ROM[i(m[2])]}`];
 if(m=/^Costal cartilage of (\w+) rib$/.exec(n))return[`${i(m[1])}. Rippenknorpel`,`Cartilago costalis ${ROM[i(m[1])]}`];return null}
const kurz=s=>s.replace(/^Musculus /,'M. ').replace(/^Musculi /,'Mm. ').replace(/^Nervus /,'N. ').replace(/^Nervi /,'Nn. ').replace(/^Arteria /,'A. ').replace(/^Arteriae /,'Aa. ').replace(/^Vena /,'V. ').replace(/^Venae /,'Vv. ').replace(/^Ligamentum /,'Lig. ').replace(/^Ligamenta /,'Ligg. ');
function dek(b,T){if(!b)return new T(0);const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)}
function baue(d){
 const P=dek(d.p,Uint16Array),I=dek(d.i,Uint16Array),A=dek(d.a,Uint8Array),NO=dek(d.n,Int8Array),AO=dek(d.o,Uint8Array),QM=dek(d.q,Uint16Array),f=d.s/65535;
 const vonTeil={},vonFl={};MUSKELN.forEach(m=>{m.teile.forEach(t=>vonTeil[t]=m);[...m.teile,...m.flaechen].forEach(t=>(vonFl[t.replace(/[()]/g,'')]??=[]).push(m.id))});
 const sehne=C('#dccaae');
 d.items.forEach(([k,n,links,vo,vn,io,ic,lat,qo])=>{
  const g=new THREE.BufferGeometry(),p=new Float32Array(vn*3);
  for(let i=0;i<vn;i++){const q=(vo+i)*3;p[i*3]=P[q]*f+d.lo[0];p[i*3+1]=P[q+2]*f+d.lo[2];p[i*3+2]=-(P[q+1]*f+d.lo[1])}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(I.subarray(io,io+ic),1));{const nn=new Int8Array(vn*3);for(let i=0;i<vn;i++){const q=(vo+i)*3;nn[i*3]=NO[q];nn[i*3+1]=NO[q+2];nn[i*3+2]=-NO[q+1]}g.setAttribute('normal',new THREE.BufferAttribute(nn,3,true));g.setAttribute('ao',new THREE.BufferAttribute(AO.subarray(vo,vo+vn),1,true))}g.computeBoundingBox();const ze=g.boundingBox.getCenter(new THREE.Vector3());g.computeBoundingSphere();
  const mu=k==='m'?vonTeil[n]:null;
  if(k==='m'){const h=[...n].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7),t=((h>>>0)%100)/100,c=C('#7d1412').lerp(C('#9c2820'),t),col=new Float32Array(vn*3);
   const nurS=/aponeur|retinac|fascia|Calcaneal tendon|tract|ligament|Linea alba/i.test(n);
   for(let i=0;i<vn;i++){const w=nurS?1:A[vo+i]/255;col[i*3]=c.r+(sehne.r-c.r)*w;col[i*3+1]=c.g+(sehne.g-c.g)*w;col[i*3+2]=c.b+(sehne.b-c.b)*w}g.setAttribute('color',new THREE.BufferAttribute(col,3));const mq=new Float32Array(vn*3),sh=new Uint8Array(vn);for(let i=0;i<vn;i++){const q=(qo+i)*3;mq[i*3]=QM[q]*f+d.lo[0];mq[i*3+1]=QM[q+2]*f+d.lo[2];mq[i*3+2]=-(QM[q+1]*f+d.lo[1]);sh[i]=nurS?255:A[vo+i]}g.setAttribute('mid',new THREE.BufferAttribute(mq,3));g.setAttribute('seh',new THREE.BufferAttribute(sh,1,true))}
  for(const s of links?[1,-1]:[0]){const me=new THREE.Mesh(g,M.b);if(s<0)me.scale.x=-1;
   const de=mu?mu.de:DEUTSCH[n]||(BAENDER[n]||{}).de||((/^Intervertebral disc (.*)/.exec(n)||[])[1]?'Bandscheibe '+RegExp.$1.replace(/T/g,'Th'):'')||((/^Vertebra (.*)/.exec(n)||[])[1]?'Wirbel '+RegExp.$1.replace('T','Th'):'');
   const nu=nummer(n);const st={k,n,s,mesh:me,m:mu&&mu.id,fl:k==='O'||k==='E'?vonFl[n]||[]:null,lat:mu?mu.lat:nu?nu[1]:LATEIN[n]||kurz(lat||n.replace(/[()]/g,'')),de:de||(nu?nu[0]:''),schicht:mu?mu.schicht:/^(Fro|Occipitalis|Epicr|Temporop|Orbic|Zygo|Leva.*(labii|angu|naso)|Depr|Ris|Ment|Nasalis|Proc|Corr|Palmar apo|Plantar apo)/.test(n)?1:3,id:S.length+1};
   me.userData=st;st.c=ze.clone();if(s<0)st.c.x*=-1;st.idm=new THREE.MeshBasicMaterial({color:new THREE.Color((st.id&255)/255,(st.id>>8)/255,0),side:THREE.DoubleSide,toneMapped:false});
   S.push(st);sc.add(me)}
 })}
const gruppe=st=>st.m?S.filter(x=>x.m===st.m&&(x.s===st.s||!x.s)):[st];
const key=st=>(st.m||st.n)+'/'+st.s;
const nachName=(ref,seite)=>ref[0]==='@'?S.filter(x=>x.m===ref.slice(1)&&(x.s===seite||!x.s)):ref[0]==='#'?(NV[ref.slice(1)].re?S.filter(x=>x.k==='n'&&new RegExp(NV[ref.slice(1)].re).test(x.n)&&(x.s===seite||!x.s)):[]):S.filter(x=>x.n===ref&&!'OE'.includes(x.k)&&(x.s===seite||!x.s));

function basis(s){if(s.k==='v')return VENE.test(s.n)?M.w:M.v;if(s.k==='g')return /lung/.test(s.n)?M.lunge:/Liver|ventricle|atrium/.test(s.n)?M.leber:/Telen|Cereb|Brain/.test(s.n)?M.hirn:M.g;return M[s.k]}
const NAHB={fuss:/Calcaneus|Talus|Navicular|Cuboid|cuneiform|metatarsal|of foot|Tibia|Fibula/,hand:/metacarpal|of hand|Radius|Ulna|Capitate|Hamate|Lunate|Scaphoid|Triquetrum|Pisiform|Trapez/};
function zerlege(){const e=Z.teil;for(const s of S){const c=s.c,q=s.mesh.position;if(!e){q.set(0,0,0);continue}const f=(s.k==='b'?.42:s.k==='m'||s.fl?1+(3-s.schicht)*.28:.75)*e,ax=Math.abs(c.x)>.13?Math.sign(c.x)*.17:0;q.set((c.x-ax)*1.5*f+ax*1.1*f,(c.y-.9)*.3*f,(c.z+.01)*3*f)}male()}
function farben(){ // Sichtbarkeit und Material aller Strukturen
 const w=Z.wahl,wk=w&&key(w);
 for(const s of S){const k=key(s);let v,m=basis(s);
  if(s.fl){v=!!w&&w.m&&s.fl.includes(w.m)&&(s.s===w.s||!s.s)&&!Z.quiz;s.mesh.visible=v;s.mesh.material=m;continue}
  if(Z.nur){v=Z.nur.has(s)||(s.k==='b'&&!(Z.bild&&(Z.bild.nurSkelett&&s.s>0||(Z.bild.ohne||[]).includes(s.n)||NAHB[Z.bild.region]&&(s.s>0||!NAHB[Z.bild.region].test(s.n)))))}
  else{v=!!Z.ebenen[s.k];if(s.k==='m')v=v&&s.schicht>Z.tiefe}
  if(Z.frei)v=k===Z.frei||s.k==='b';
  if(Z.weg.includes(k))v=false;
  if(Z.farbe.has(s)){m=Z.farbe.get(s);v=!Z.weg.includes(k)}
  if(Z.glas.has(k))m=s.k==='m'?M.glasm:M.glas;
  if(Z.marken.has(k)){m=M.amber;v=!Z.weg.includes(k)&&(!Z.frei||k===Z.frei||s.k==='b')}
  if(wk===k){v=true;if(m!==M.amber&&!Z.glas.has(k))m=Z.quiz?M.frage:s.k==='m'?(Z.frei===k?M.durch:M.wahl):M.wahlB}
  s.mesh.visible=v;s.mesh.material=m}
 $('zurueck').hidden=!Z.weg.length;$('alles').hidden=!(Z.weg.length||Z.frei||Z.glas.size||Z.marken.size)||!!Z.quiz;male()}

/* ---------- Kamera ---------- */
const K={t:0,p:0,d:4.6,z:new THREE.Vector3(0,.86,0)},ziel={t:0,p:0,d:4.6,z:K.z.clone()};let lauf=0,ruhe=0,dreckig=false,bb=[1,1];
const ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
function stell(o){cam.position.set(o.z.x+o.d*Math.sin(o.t)*Math.cos(o.p),o.z.y+o.d*Math.sin(o.p),o.z.z+o.d*Math.cos(o.t)*Math.cos(o.p));cam.lookAt(o.z);cam.updateMatrixWorld()}
function male(){dreckig=true;lbWeg();if(!lauf)lauf=requestAnimationFrame(schritt)}
function schritt(){lauf=0;const f=ruhig?1:.2;let r=0;
 for(const a of['t','p','d']){const x=ziel[a]-K[a];r+=Math.abs(x);K[a]+=x*f}r+=K.z.distanceTo(ziel.z);K.z.lerp(ziel.z,f);
 if(r<.0015){K.t=ziel.t;K.p=ziel.p;K.d=ziel.d;K.z.copy(ziel.z)}
 stell(K);ren.render(sc,cam);dreckig=false;clearTimeout(ruhe);if(r>=.0015)lauf=requestAnimationFrame(schritt);else ruhe=setTimeout(beschrifte,140)}
const naeh=t=>{while(t-K.t>Math.PI)t-=2*Math.PI;while(t-K.t<-Math.PI)t+=2*Math.PI;return t};
function box(liste){const b=new THREE.Box3(),c=new THREE.Box3();liste.forEach(s=>{s.mesh.updateMatrixWorld();c.copy(s.mesh.geometry.boundingBox).applyMatrix4(s.mesh.matrixWorld);b.union(c)});return b}
function passe(b,t=ziel.t,p=ziel.p,rand=1.12){const g=b.getSize(new THREE.Vector3()),h=Math.tan(cam.fov*Math.PI/360);const br=Math.abs(g.x*Math.cos(t))+Math.abs(g.z*Math.sin(t)),ho=Math.abs(p)>1?g.z+g.x*.3:g.y;
 ziel.d=Math.min(6,Math.max(.32,Math.max(ho/2/h,br/2/h/cam.aspect)*rand+(Math.abs(p)>1?g.y:g.z)*.4));b.getCenter(ziel.z);ziel.t=naeh(t);ziel.p=p}
const RB={kopf:/^(Frontal|Mandible|Occipital|Parietal)/,hals:/^(Vertebra C|Atlas|Axis|Hyoid|Mandible|First rib|Clavicle)/,schulter:/^(Scapula|Clavicle)/,arm:/^(Humerus)/,unterarm:/^(Radius|Ulna)$/,hand:/(metacarpal|of hand|Lunate|Capitate)/,rumpf:/( rib$|Vertebra L|Sacrum|Hip bone|sternum)/,huefte:/^(Hip bone)/,oberschenkel:/^Femur/,knie:/^Patella/,unterschenkel:/^(Tibia|Fibula)/,fuss:/^(Calcaneus|Talus|.*metatarsal|.*of foot)/};
const PAAR=/schulter|arm|hand|huefte|schenkel|knie|fuss/;
function regBox(r){if(r==='alle')return box(S.filter(s=>s.k==='b'));const b=box(S.filter(s=>s.k==='b'&&RB[r].test(s.n)&&!(r==='hand'&&/foot/.test(s.n))&&(!PAAR.test(r)||s.s<=0)));
 if(r==='knie')b.expandByVector(new THREE.Vector3(.05,.13,.03)).translate(new THREE.Vector3(0,-.03,-.03));if(r==='schulter')b.expandByScalar(.03);return b}
const BLICK={vorn:[0,0],hinten:[Math.PI,0],aussen:[-Math.PI/2,.05],knoechel:[-1.15,.05],innen:[Math.PI/2,.05],schraeg:[-.5,.28],unten:[0,-1.35],hintenschraeg:[Math.PI+.75,.08],knie:[-.12,.12]};
let ansicht=0;
function region(r,t,p){if(r!=='alle')$('tipp').hidden=true;Z.region=r;passe(regBox(r),t??(r==='alle'?0:ziel.t),p??0,r==='alle'?1.1:1.18);chips();male()}

/* ---------- ID-Bild: Auswahl per Tippen, Beschriftung, beste Ansicht ---------- */
const rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
function idBild(w,h){rt.setSize(w,h);const alt=S.map(s=>s.mesh.material),enc=ren.outputEncoding;S.forEach(s=>{s.mesh.material=s.idm});
 S.forEach((s,i)=>{if(alt[i]===M.glas||alt[i]===M.glasm)s.mesh.layers.set(1)});
 ren.outputEncoding=THREE.LinearEncoding;ren.setRenderTarget(rt);ren.clear();ren.render(sc,cam);const px=new Uint8Array(w*h*4);ren.readRenderTargetPixels(rt,0,0,w,h,px);ren.setRenderTarget(null);ren.outputEncoding=enc;
 S.forEach((s,i)=>{s.mesh.material=alt[i];s.mesh.layers.set(0)});return px}
const von=(px,i)=>px[i+3]?S[(px[i]|px[i+1]<<8)-1]:null;
function treffer(x,y){const q=.6,w=Math.round(bb[0]*q),h=Math.round(bb[1]*q);stell(K);const px=idBild(w,h),cx=Math.round(x*q),cy=h-1-Math.round(y*q);
 for(let r=0;r<7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const s=von(px,(Y*w+X)*4);if(s&&!s.fl)return s}return null}
function besteAnsicht(liste){const set=new Set(liste),sp={...ziel,z:ziel.z.clone()};let best=[-1,0];const sei=liste[0].s||0,b=box(liste);
 for(const t of[0,Math.PI,-.7,.7,sei*Math.PI/2||Math.PI/2,Math.PI-.7*(sei||1)]){passe(b,t,0,1.5);const o={t:ziel.t,p:0,d:ziel.d,z:ziel.z};stell(o);const px=idBild(120,120);let c=0;for(let i=0;i<px.length;i+=4)if(px[i+3]&&set.has(von(px,i)))c++;if(c>best[0]*1.12)best=[c,t]}
 Object.assign(ziel,sp);stell(K);return best[1]}
const lbWeg=()=>{$('lab').replaceChildren();$('lbs').replaceChildren()};
function beschrifte(){lbWeg();if(!S.length||!Z.labels||Z.quiz||dreckig)return;const [W,H]=bb,q=.4,w=Math.max(40,Math.round(W*q)),h=Math.max(40,Math.round(H*q));stell(K);const px=idBild(w,h),A=new Map();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=von(px,(y*w+x)*4);if(!s||s.fl)continue;const k=key(s);let a=A.get(k);if(!a)A.set(k,a={s,c:0,x:0,y:0,p:[]});a.c++;a.x+=x;a.y+=y;if(a.c%3===1)a.p.push(x,y)}
 const imF=Z.nur||Z.frei,wk=Z.wahl&&key(Z.wahl);const namen=new Set();
 let c=[...A.values()].filter(a=>a.c>w*h*(Z.farbe.has(a.s)?.0002:.0009)&&(a.s.k!=='b'||!Z.ebenen.m||Z.tiefe>2||imF)&&(a.s.k!=='b'||!Z.frei&&(!Z.nur||Z.nur.has(a.s))));
 c.forEach(a=>{a.g=a.c*(key(a.s)===wk?1e6:Z.farbe.has(a.s)||Z.marken.has(key(a.s))?1e4:a.s.k==='b'&&imF?.2:a.s.k==='m'&&!a.s.m?.15:a.s.m&&MU[a.s.m].region===Z.region?6:1)});
 c.sort((a,b)=>b.g-a.g);c=c.filter(a=>{const n=a.s.m||a.s.n;if(namen.has(n))return false;namen.add(n);return true});
 const max=Math.max(2,Math.min(W<420&&H<300?3:W<600?4:W<1100?8:11,Math.floor((H-50)/40))),oben=$('frage').hidden?22:80;const L=[],R=[];
 for(const a of c.slice(0,max*2+2)){const mx=a.x/a.c,my=a.y/a.c;let bd=1e9,bx=0,by=0;for(let i=0;i<a.p.length;i+=2){const e=(a.p[i]-mx)**2+(a.p[i+1]-my)**2;if(e<bd)bd=e,bx=a.p[i],by=a.p[i+1]}a.X=bx/q;a.Y=H-by/q;const li=a.X<W/2;let sp=li?L:R,an=li?R:L;const mR=W<820?Math.max(1,Math.floor((H-120)/40)):max;const voll=s=>s.length>=(s===R?Math.min(max,mR):max);if(voll(sp))sp=an;if(!voll(sp))sp.push(a)}
 const txt=s=>(DEU()?s.de||s.lat:s.lat).replace(/(Oberschenkel|Unterschenkel|Mittelhand|Mittelfuß|Oberarm|Hinterhaupt)(knochen|bein|muskel)/,'$1\u00AD$2').replace(W<600?/^Mm?\. (.)/:/^$/,(m,c)=>c?c.toUpperCase():m);
 const N='http://www.w3.org/2000/svg';for(const [sp,re] of[[L,0],[R,1]]){sp.sort((a,b)=>a.Y-b.Y);const unten=H-(re?($('bplus').offsetHeight?282:172):$('alles').hidden&&$('zurueck').hidden?12:64);
  for(const a of sp){const e=a.e=el('div',txt(a.s),'lb');e.style[re?'right':'left']='8px';$('lbs').append(e);a.h=e.offsetHeight+5}
  let rest=sp.reduce((n,a)=>n+a.h,0),y=oben-18;while(sp.length&&rest>unten-y){const a=sp.reduce((m,a)=>a.g<m.g?a:m);a.e.remove();rest-=a.h;sp.splice(sp.indexOf(a),1)}
  for(const a of sp){a.l=Math.max(y+a.h/2,Math.min(a.Y,unten-rest+a.h/2));y=a.l+a.h/2;rest-=a.h}
  for(const a of sp){a.e.style.top=a.l+'px';const r=a.e.offsetWidth+8,x1=re?W-r:r,l=document.createElementNS(N,'line'),k=document.createElementNS(N,'circle');for(const[n,v]of Object.entries({x1,y1:a.l,x2:a.X,y2:a.Y}))l.setAttribute(n,v);k.setAttribute('cx',a.X);k.setAttribute('cy',a.Y);k.setAttribute('r',3.2);$('lab').append(l,k)}}}

/* ---------- Bedienung am Modell ---------- */
{const c=ren.domElement,P=new Map();let weit=0,ab=0,last=null;
 c.onpointerdown=e=>{$('tipp').hidden=true;c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){weit=0;ab=Date.now()}else weit=99;last=null};
 c.onpointermove=e=>{if(!P.has(e.pointerId))return;const a=P.get(e.pointerId),dx=e.clientX-a[0],dy=e.clientY-a[1];P.set(e.pointerId,[e.clientX,e.clientY]);weit+=Math.abs(dx)+Math.abs(dy);
  const schieb=(x,y)=>{const f=2*Math.tan(cam.fov*Math.PI/360)*ziel.d/bb[1],r=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),u=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);ziel.z.addScaledVector(r,-x*f).addScaledVector(u,y*f);ziel.z.clamp(new THREE.Vector3(-.5,0,-.3),new THREE.Vector3(.5,1.75,.3))};
  if(P.size===1){if(weit<7)return;if(e.shiftKey||e.buttons===2)schieb(dx,dy);else{ziel.t-=dx*.008;ziel.p=Math.max(-1.45,Math.min(1.45,ziel.p+dy*.006));K.t=ziel.t;K.p=ziel.p}}
  else{const[p,q]=[...P.values()],n=[(p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(p[0]-q[0],p[1]-q[1])];if(last){ziel.d=Math.max(.25,Math.min(6,ziel.d*last[2]/Math.max(20,n[2])));schieb(n[0]-last[0],n[1]-last[1]);K.d=ziel.d;K.z.copy(ziel.z)}last=n}male()};
 const hoch=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);last=null;if(e.type==='pointerup'&&weit<9&&Date.now()-ab<600&&!P.size){const r=c.getBoundingClientRect();getippt(treffer(e.clientX-r.left,e.clientY-r.top))}};c.onpointerup=hoch;c.onpointercancel=hoch;c.oncontextmenu=e=>e.preventDefault();
 c.addEventListener('wheel',e=>{e.preventDefault();ziel.d=Math.max(.25,Math.min(6,ziel.d*Math.exp(e.deltaY*.0012)));male()},{passive:false});
 c.onkeydown=e=>{const k={ArrowLeft:['t',-.2],ArrowRight:['t',.2],ArrowUp:['p',.15],ArrowDown:['p',-.15]}[e.key];if(k){e.preventDefault();ziel[k[0]]+=k[1];ziel.p=Math.max(-1.45,Math.min(1.45,ziel.p));male()}}}
function getippt(s){if(s)voll(false);if(Z.quiz)return quizTipp(s);if(!s){if(Z.wahl){Z.wahl=null;Z.frei=null;farben();blatt()}return}Z.wahl=s;if(Z.frei)Z.frei=key(s);farben();blatt()}
function waehle(s,frei){$('tipp').hidden=true;Z.wahl=s;if(s.k!=='m')Z.ebenen[s.k]=1;Z.frei=null;Z.weg=Z.weg.filter(k=>k!==key(s));
 if(frei){Z.frei=key(s);Z.farbe.clear();farben();const g=gruppe(s),b=box(g),n=b.getSize(new THREE.Vector3()).length();b.expandByScalar(Math.max(.03,n*.12));passe(b,besteAnsicht(g),0,1.15)}farben();blatt()}
const seite=()=>-1;
const finde=(ref)=>{const r=nachName(ref,seite());return r[0]};

/* ---------- Ansichten ---------- */
const IC={atlas:'<g class="v"><circle cx="12" cy="3.9" r="2.4"/><path d="M3.2 7.3 9.5 8h5l6.3-.7a.95.95 0 0 1 .2 1.9L15 10.1v11a1.05 1.05 0 0 1-2.1.1L12.3 15h-.6l-.6 6.2a1.05 1.05 0 0 1-2.1-.1v-11L3 9.2a.95.95 0 0 1 .2-1.9z"/></g>',
bew:'<circle class="v" cx="15" cy="4" r="2.3"/><path stroke-width="2.5" d="M12.6 8.4 10 13.6l3.8 2.6-.7 5M10 13.6 8 17.4H3.8"/><path stroke-width="2.1" d="M12.6 8.4 8.6 8.8 6.6 12M12.6 8.4l2.7 3.3 3.8.4"/>',
nerv:'<circle cx="12" cy="12" r="3.3"/><path d="M12 8.7V5.6M12 5.6 10 3M12 5.6 14 3M14.9 10.4 17.8 9M17.8 9l.5-3M17.8 9 21 10M14.5 14.2l2.5 2.6M17 16.8l3.3-.2M17 16.8l.2 3.4M9.5 14.2 7 16.8M7 16.8l-3.3-.2M7 16.8l-.2 3.4M9.1 10.4 6.2 9M6.2 9l-.5-3M6.2 9 3 10"/>',
quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 2M12 16.9v.1"/>',
bild:'<path d="M9 4.5H6.5A1.5 1.5 0 0 0 5 6v13.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H15M9 3h6v3H9zM8.5 11h7M8.5 14h7M8.5 17h4"/>'},
NN={atlas:'Atlas',bew:'Bewegung',nerv:'Nerven',quiz:'Quiz',bild:'Befunde'},NAV={a:['atlas','bew','nerv','quiz','bild'],s:['atlas','bew','nerv','quiz'],t:['atlas','bild','bew','nerv'],p:['atlas','bild','bew']};
function chips(){const r=$('regionen');if(!r.children.length)for(const k in REGIONEN){const b=el('button',REGIONEN[k],'chip');b.dataset.r=k;b.onclick=()=>{if(Z.quiz)quizStart(k);else region(k)};r.append(b)}
 for(const b of r.children){const an=b.dataset.r===Z.region;b.setAttribute('aria-pressed',an);if(an&&r.scrollWidth>r.clientWidth)r.scrollTo({left:b.offsetLeft-r.clientWidth/2+b.offsetWidth/2,behavior:ruhig?'auto':'smooth'})}}
function nav(){$('nav').innerHTML=NAV[Z.modus].map(n=>`<button data-t="${n}" aria-pressed="${Z.tab===n}"><svg class="i" viewBox="0 0 24 24">${IC[n]}</svg>${PAT()&&n==='bild'?'Beschwerden':PAT()&&n==='atlas'?'Körper':NN[n]}</button>`).join('');for(const b of $('modus').children)b.setAttribute('aria-pressed',b.dataset.m===Z.modus)}
function leer(){Object.assign(Z,{wahl:null,frei:null,weg:[],nur:null,quiz:null,bild:null,bew:null,nerv:null});Z.glas.clear();Z.marken.clear();Z.farbe.clear();if(Z.teil){Z.teil=0;zerlege()}$('frage').hidden=true;document.body.classList.remove('zeig')}
function tab(t){if(t!=='atlas')$('tipp').hidden=true;leer();Z.tab=t;nav();farben();blatt()}
const akt=(t,f,an,k)=>{const b=el('button',t,k);if(an!=null)b.setAttribute('aria-pressed',an);b.onclick=f;return b};
function kopfz(t,u,zu){const d=el('div',null,'kz'),l=el('div');l.append(el('h2',t));if(u)l.append(el('p',u,'de'));d.append(l);if(zu){const b=el('button',null,'ib');b.setAttribute('aria-label','Schließen');b.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';b.onclick=zu;d.append(b)}return d}
function dl(z){const d=el('dl');z.forEach(([a,b,f])=>{if(!b)return;const t=el('dt');if(f){const i=el('i');i.style.background=f;t.append(i)}t.append(a);d.append(t,el('dd',b))});return d}
function zeile(a,b,f){const e=el('button',null,'li');e.append(el('b',a));if(b)e.append(el('span',b));e.onclick=f;return e}
const punkte=(h,l)=>{const f=document.createDocumentFragment(),u=el('ul');l.forEach(x=>u.append(el('li',x)));f.append(el('h3',h),u);return f};

function blatt(){const s=$('sheet');s.replaceChildren();s.scrollTop=0;if(!S.length)return;
 if(Z.quiz)return quizBlatt(s);if(Z.wahl)return karte(s,Z.wahl);({atlas:atlasBlatt,bew:bewBlatt,nerv:nervBlatt,bild:bildBlatt,quiz:quizWahl})[Z.tab](s)}
function atlasBlatt(s){const zb=()=>{ziel.d=Math.min(6,passD*(1+Z.teil*.55))};let passD=Z.teil?ziel.d/(1+Z.teil*.55):ziel.d;const d=el('div',null,'sch'),T=['Oberfläche','Mitte','Tief','Ohne Muskeln'];d.innerHTML=`<label for="tiefe">Schicht <span id="tn">${T[Z.tiefe]}</span></label><input type="range" id="tiefe" min="0" max="3" step="1" value="${Z.tiefe}">`;const d2=el('div',null,'sch');d2.innerHTML=`<label for="teil">Zerlegen <span id="zn">${Math.round(Z.teil*100)} %</span></label><input type="range" id="teil" min="0" max="100" value="${Z.teil*100}">`;const reg=el('div',null,'regler');reg.append(d,d2);s.append(reg);
 const fuell=i=>i.style.setProperty('--w',100*(i.value-i.min)/(i.max-i.min)+'%');[d,d2].forEach(x=>{const i=x.querySelector('input');fuell(i);i.addEventListener('input',()=>fuell(i))});
 d2.querySelector('input').onpointerdown=()=>{passD=ziel.d/(1+Z.teil*.55)};d2.querySelector('input').oninput=e=>{Z.teil=e.target.value/100;$('zn').textContent=e.target.value+' %';zerlege();zb()};
 d.querySelector('input').oninput=e=>{Z.tiefe=+e.target.value;$('tn').textContent=T[Z.tiefe];farben()};
 const g=el('div',null,'eb');EB.forEach(([k,n,c])=>{const b=el('button');b.style.setProperty('--c',c);b.append(el('i'),n);b.setAttribute('aria-pressed',!!Z.ebenen[k]);b.onclick=()=>{Z.ebenen[k]=Z.ebenen[k]?0:1;b.setAttribute('aria-pressed',!!Z.ebenen[k]);farben()};g.append(b)});s.append(g);
 const q=el('button','3D-Modell: Z-Anatomy, CC BY-SA 4.0','klein');q.style.cssText='padding:12px 0 2px;text-decoration:underline;text-align:left';q.onclick=()=>quelle(s);s.append(q)}
function quelle(s){s.replaceChildren(kopfz('Quelle und Lizenz',null,blatt));s.append(el('p','3D-Modell: Z-Anatomy, The libre 3D atlas of anatomy, CC BY-SA 4.0. Grundlage: BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 Japan. Hirnnerven: University of Dundee, CAHID, CC BY 4.0.'),el('p','Änderungen: Auswahl von Strukturen, geglättete und vereinfachte Netze, neue Farben, Faserverlauf und Schatten, Zuordnung zu Muskelgruppen. Nieren und Innenohr fehlen, weil deren Vorlagen keine kommerzielle Nutzung erlauben. Das bearbeitete Modell steht ebenfalls unter CC BY-SA 4.0.'));
 const p=el('p');for(const[t,h]of[['Z-Anatomy','https://github.com/Z-Anatomy/Models-of-human-anatomy'],['Lizenztext','https://creativecommons.org/licenses/by-sa/4.0/deed.de']]){const a=el('a',t);a.href=h;a.style.cssText='color:var(--petrol);margin-right:18px;display:inline-block;padding:8px 0';p.append(a)}s.append(p,el('p','Prototyp. Die Fachtexte sind vor dem Einsatz in Ausbildung und Praxis fachlich zu prüfen.','klein'))}
function karteP(s,w,zu){const k=key(w),m=w.m&&MU[w.m];s.append(kopfz(w.de||w.lat,w.s?(w.s>0?'Linke Seite':'Rechte Seite'):'',zu),el('p',m?m.pat:({b:'Ein Knochen',m:'Ein Muskel oder eine Sehnenplatte',l:'Ein Band oder Teil eines Gelenks',n:'Ein Nerv',v:'Ein Blutgefäß',g:'Ein Organ'}[w.k]+'.'),'satz'));
 const a=el('div',null,'akt');a.append(akt('Einzeln zeigen',()=>{if(Z.frei===k){Z.frei=null;farben();blatt()}else waehle(w,true)},Z.frei===k,'f'),akt('Ausblenden',()=>{Z.weg.push(k);Z.wahl=null;Z.frei=null;farben();blatt()}));s.append(a)}
function karte(s,w){const k=key(w),m=w.m&&MU[w.m],th=Z.modus==='t',zu=()=>{Z.wahl=null;Z.frei=null;farben();blatt()};if(PAT())return karteP(s,w,zu);
 s.append(kopfz(th&&w.de?w.de:w.lat,th&&w.de?w.lat:w.de||(w.s?(w.s>0?'Links':'Rechts'):''),zu));
 if(th&&m)s.append(el('p',m.pat,'satz'));
 const a=el('div',null,'akt');a.append(akt('Ausblenden',()=>{Z.weg.push(k);Z.wahl=null;Z.frei=null;farben();blatt()}),akt('Durchsichtig',()=>{Z.glas.has(k)?Z.glas.delete(k):Z.glas.add(k);farben();blatt()},Z.glas.has(k)),akt('Freistellen',()=>{if(Z.frei===k){Z.frei=null;farben();blatt()}else waehle(w,true)},Z.frei===k,'f'));
 if(th)a.append(akt('Schmerz markieren',()=>{Z.marken.has(k)?Z.marken.delete(k):Z.marken.add(k);farben();blatt()},Z.marken.has(k)),akt('Patient zeigen',()=>zeig(w.de||w.lat,m?m.pat:(BAENDER[w.n]||{}).fkt||'')));s.append(a);
 if(m){s.append(dl([['Ursprung',m.urs,'var(--urs)'],['Ansatz',m.ans,'var(--ans)'],['Innervation',m.inn],['Funktion',m.fkt],['Praxis',m.praxis]]));
  const w2=el('div',null,'wr');w2.style.marginTop='12px';if(NV[m.nerv])w2.append(chip(NV[m.nerv].lat,()=>{tab('nerv');nervZeig(m.nerv)}));s.append(w2);
  if(S.some(x=>x.fl&&x.fl.includes(m.id))&&Z.frei!==k)s.append(el('p','Freistellen zeigt Ursprung (rot) und Ansatz (blau) am Knochen, soweit im Modell vorhanden.','klein'))}
 else{const b=BAENDER[w.n],n=w.k==='n'&&NERVEN.find(n=>n.re&&new RegExp(n.re).test(w.n));if(b)s.append(dl([['Funktion',b.fkt],['Praxis',b.praxis]]));else if(n){s.append(dl([['Segmente',n.seg],['Praxis',n.praxis]]));const x=el('div',null,'akt');x.append(akt('Versorgte Muskeln zeigen',()=>{tab('nerv');nervZeig(n.id)}));s.append(x)}
  else s.append(el('p',{b:'Knochen',m:'Muskel oder Sehnenplatte',l:'Band oder Gelenkstruktur',n:'Nerv',v:'Gefäß',g:'Organ'}[w.k]+'. Für diese Struktur gibt es noch keinen Steckbrief.','klein'))}}
const chip=(t,f,an)=>{const b=el('button',t,'chip');b.setAttribute('aria-pressed',!!an);b.onclick=f;return b};
function zeig(t,p){const z=$('zeig');z.replaceChildren(el('h2',t),el('p',p));const w=el('div',null,'akt'),b=el('button','Zurück','p');b.style.minWidth='150px';w.append(b);b.onclick=()=>{document.body.classList.remove('zeig')};z.append(w);voll(false);document.body.classList.add('zeig')}
function gruppeZeig(liste,extra,t){Z.nur=new Set(liste.concat(extra));Z.farbe.clear();const b=box(liste.length?liste:extra);b.expandByScalar(.05);passe(b,t??0,0,1.12);farben()}
function bewBlatt(s){if(!Z.bew){s.append(el('h2',PAT()?'Welche Muskeln arbeiten?':'Welche Muskeln machen die Bewegung?'));BEWEGUNGEN.forEach(([g,o])=>{const w=el('div',null,'wr');for(const c in o)w.append(chip(PAT()?BEW_P[c]:o[c],()=>bewZeig(c)));s.append(el('h3',g),w)});return}
 const g=BEWEGUNGEN.find(b=>b[1][Z.bew]),l=MUSKELN.filter(m=>m.bew.includes(Z.bew));s.append(kopfz(PAT()?BEW_P[Z.bew]:g[1][Z.bew],g[0]+', '+l.length+(l.length===1?' Muskel':' Muskeln'),()=>tab('bew')));l.forEach(m=>s.append(zeile(DEU()?m.de:m.lat,PAT()?m.pat:m.inn,()=>waehle(finde('@'+m.id),true))))}
function bewZeig(c){Z.bew=c;const l=MUSKELN.filter(m=>m.bew.includes(c)).flatMap(m=>nachName('@'+m.id,-1));Z.region='';chips();gruppeZeig(l,[],0);ziel.t=naeh(besteAnsicht(l));farben();blatt()}
function nervBlatt(s){if(!Z.nerv){s.append(el('h2','Nerv wählen und versorgte Muskeln sehen'));const w=el('div',null,'wr');w.style.marginTop='12px';NERVEN.forEach(n=>w.append(chip(n.lat,()=>nervZeig(n.id))));s.append(w);return}
 const n=NV[Z.nerv],l=MUSKELN.filter(m=>m.nerv===n.id);s.append(kopfz(n.lat,n.seg,()=>tab('nerv')),el('p',n.praxis,'satz'));if(l.length)s.append(el('h3','Versorgte Muskeln'));l.forEach(m=>s.append(zeile(DEU()?m.de:m.lat,m.fkt,()=>waehle(finde('@'+m.id),true))))}
function nervZeig(id){Z.nerv=id;Z.region='';chips();const n=nachName('#'+id,-1),l=MUSKELN.filter(m=>m.nerv===id).flatMap(m=>nachName('@'+m.id,-1));gruppeZeig(l.concat(n),n,0);const a=l.length?l:n;ziel.t=naeh(besteAnsicht(a));l.forEach(x=>{if(n.length)Z.farbe.set(x,M.nervm)});farben();blatt()}
function bildBlatt(s){if(!Z.bild){s.append(el('h2',PAT()?'Was tut dir weh?':'Befund am Modell erklären'));BILDER.forEach(b=>s.append(zeile(PAT()?BILD_P[b.id]:b.name,REGIONEN[b.region],()=>bildZeig(b))));return}
 const b=Z.bild;if(PAT()){s.append(kopfz(BILD_P[b.id],null,()=>tab('bild')),el('p',b.pat,'satz'));if(/lws|kreuz|piri/.test(b.id))s.append(el('p','Sofort in die Notaufnahme bei neuen Problemen mit Blase oder Darm, Taubheit im Schritt oder zunehmender Schwäche im Bein.','warn'));if(b.id==='nacken')s.append(el('p','Sofort den Notruf 112 wählen bei plötzlichem, sehr starkem Kopfschmerz, Lähmung, Seh- oder Sprachstörung.','warn'));
  s.append(el('p','Das erklärt nur und ersetzt keine Untersuchung. Sprich mit deiner Physiotherapie oder Arztpraxis, wenn die Beschwerden bleiben oder stärker werden.','klein'),el('h3','Diese Teile sind beteiligt'));[...b.teile,...b.kontext].forEach(r=>{const x=finde(r);if(x&&x.de&&r[0]!=='#')s.append(zeile(x.de,'',()=>waehle(x,true)))});return}
 s.append(kopfz(b.name,null,()=>tab('bild')),el('p',b.pat,'satz'));const a=el('div',null,'akt'),z=akt('Patient zeigen',()=>zeig(b.name,b.pat));z.className='p';const u=akt('Untersuchen',()=>{const t=s.querySelector('h3');s.scrollTo({top:t.offsetTop-14,behavior:ruhig?'auto':'smooth'})},null,'t');u.insertAdjacentHTML('beforeend','<svg class="i" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>');a.append(z,u);s.append(a,punkte('Untersuchen',b.test),punkte('Behandlungsideen',b.idee));
 s.append(el('h3','Beteiligte Strukturen'));[...b.teile,...b.kontext].forEach(r=>{const x=finde(r);if(x&&r[0]!=='#')s.append(zeile(DEU()?x.de||x.lat:x.lat,x.de?x.lat:'',()=>waehle(x,true)))})}
function bildZeig(b){Z.bild=b;const t=b.teile.flatMap(r=>nachName(r,-1)),k=b.kontext.flatMap(r=>nachName(r,-1));Z.nur=new Set(t.concat(k));Z.farbe.clear();t.forEach(x=>Z.farbe.set(x,M.amber));Z.region=b.region;
 const gr=b.nurSkelett||/hand|fuss|knie|schulter/.test(b.region)?regBox(b.region):box(t.concat(b.region==='rumpf'?S.filter(s=>/^(Sacrum|Vertebra L)/.test(s.n)):[]));if(b.id==='lwsband'){gr.min.set(-.14,.8,-.1);gr.max.set(.14,1.14,.06)}if(b.nurSkelett&&b.region==='knie'){gr.min.y+=.075;gr.max.y-=.075}if(b.id==='itb'){gr.min.y-=.02;gr.max.y+=.16}if(b.id==='umknick'){gr.copy(box(t));gr.expandByScalar(.035)}if(b.id==='kreuzband')nachName('Femur',-1).forEach(x=>Z.farbe.set(x,M.glas));if(b.id==='nacken')gr.min.y=1.25;gr.expandByScalar(.02);
 const[th,ph]=BLICK[b.blick];passe(gr,th,ph,1.12);chips();farben();blatt()}

/* ---------- Quiz ---------- */
let stand=speicher.lies('quiz',{});
const misch=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pool=r=>r==='knie'?MUSKELN.filter(m=>/k[feio]/.test(m.bew.join())):MUSKELN.filter(m=>r==='alle'||m.region===r);
function quizWahl(s){const r=Z.region||'alle',p=pool(r),fest=p.filter(m=>(stand[m.id]||0)>=3).length;s.append(el('h2','Quiz: '+REGIONEN[r]));s.append(el('p',`${fest} von ${p.length} Muskeln sitzen`,'klein'));const b=el('div',null,'bar'),i=el('b');i.style.width=100*fest/p.length+'%';b.append(i);s.append(b);
 const a=el('div',null,'opt');for(const[t,n]of[['finden','Muskel am Modell finden'],['name','Markierten Muskel benennen'],['steck','Ursprung, Ansatz und Innervation'],['mix','Gemischt']]){const x=el('button',n);x.onclick=()=>{Z.quizArt=t;quizStart(r)};a.append(x)}s.append(a,el('p','Unsichere Muskeln kommen häufiger dran. Die Region wählst du oben.','klein'))}
function quizStart(r){leer();Z.region=r;const p=misch(pool(r)).sort((a,b)=>(stand[a.id]||0)-(stand[b.id]||0)).slice(0,10);Z.quiz={r,p:misch(p),i:0,ok:0,art:Z.quizArt||'mix',done:null};quizFrage()}
function quizFrage(){const q=Z.quiz;Z.wahl=null;Z.frei=null;Z.farbe.clear();Z.weg=[];q.done=null;if(q.i>=q.p.length){$('frage').hidden=true;farben();return blatt()}
 const m=q.p[q.i];q.t=q.art==='mix'?['finden','name','steck'][q.i%3]:q.art;Object.assign(Z.ebenen,{b:1,m:1,l:0,n:0,v:0,g:0});Z.tiefe=m.schicht-1;const st=finde('@'+m.id),alle=pool(q.r);
 if(q.t!=='finden')Z.wahl=st;farben();const b=regBox(m.region);passe(b,besteAnsicht(gruppe(st)),0,1.2);
 const nah=x=>(x.region===m.region?0:1);const andere=misch(MUSKELN.filter(x=>x.id!==m.id)).sort((a,b)=>nah(a)-nah(b));
 if(q.t==='name'){q.f='Wie heißt der markierte Muskel?';q.o=misch([m,...andere.slice(0,3)]).map(x=>[x.lat,x===m])}
 if(q.t==='steck'){const f=[['urs','Wo hat der Muskel seinen Ursprung?'],['ans','Wo setzt der Muskel an?'],['inn','Welcher Nerv versorgt den Muskel?']][Math.random()*3|0],ges=new Set([m[f[0]]]),nv=new Set([m.nerv]),o=[[m[f[0]],true]];for(const x of andere){if(o.length>3)break;if(ges.has(x[f[0]])||f[0]==='inn'&&nv.has(x.nerv))continue;ges.add(x[f[0]]);nv.add(x.nerv);o.push([x[f[0]],false])}q.f=m.lat+': '+f[1];q.o=misch(o)}
 if(q.t==='finden')q.f='Tippe an: '+m.lat;$('frage').hidden=false;$('frage').textContent=q.f;farben();blatt()}
function quizWert(ok,m){const q=Z.quiz;q.done=ok?'ja':'nein';if(ok)q.ok++;stand[m.id]=ok?Math.min(5,(stand[m.id]||0)+1):0;speicher.schreib('quiz',stand)}
function quizTipp(s){const q=Z.quiz;if(!q||q.t!=='finden'||q.done||!s||q.i>=q.p.length)return;const m=q.p[q.i],ok=s.m===m.id;q.war=ok?'':(s.lat);quizWert(ok,m);Z.wahl=ok?s:finde('@'+m.id);farben();blatt()}
function quizBlatt(s){const q=Z.quiz,ende=()=>{tab('quiz')};if(q.i>=q.p.length){s.append(kopfz(`${q.ok} von ${q.p.length} richtig`,null,ende));const a=el('div',null,'akt'),n=akt('Neue Runde',()=>quizStart(q.r));n.className='p';a.append(n,akt('Zur Übersicht',ende));s.append(a);return}
 const m=q.p[q.i];s.append(kopfz(`Frage ${q.i+1} von ${q.p.length}`,null,ende));if(q.t==='finden'&&!q.done)s.append(el('p','Drehe das Modell und tippe auf den Muskel.','klein'));
 if(q.t!=='finden'){const o=el('div',null,'opt');q.o.forEach(([t,r])=>{const b=el('button',t);if(q.done){b.disabled=true;if(r)b.className='ok';else if(q.war===t)b.className='no'}b.onclick=()=>{if(q.done)return;q.war=t;quizWert(r,m);blatt()};o.append(b)});s.append(o)}
 if(q.done){const w=el('div',null,'akt'),n=akt('Weiter',()=>{q.i++;quizFrage()});n.className='p';w.append(n);const p=el('p',q.done==='ja'?'Richtig.':q.t==='finden'?`Das war ${q.war}. Gesucht ist der markierte Muskel.`:'Leider falsch.','satz');s.children[0].after(p,w);if(q.t!=='steck'||1)s.append(el('h3',`${m.lat} (${m.de})`),dl([['Ursprung',m.urs],['Ansatz',m.ans],['Innervation',m.inn],['Funktion',m.fkt]]))}}

/* ---------- Suche ---------- */
const UE=s=>s&&window.ppLang?ppLang.t(s):'';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function suche(){const q=norm($('q').value.trim()),t=$('treffer');t.replaceChildren();const h=[];
 if(q.length>1){BILDER.forEach(b=>norm(b.name+' '+BILD_P[b.id]+' '+UE(b.name)+' '+UE(BILD_P[b.id])).includes(q)&&h.push([PAT()?BILD_P[b.id]:b.name,PAT()?'Beschwerde':'Befund',()=>{if(!PAT())Z.modus='t';tab('bild');bildZeig(b)}]));if(!PAT())NERVEN.forEach(n=>norm(n.lat).includes(q)&&h.push([n.lat,'Nerv, '+n.seg,()=>{tab('nerv');nervZeig(n.id)}]));const da=new Set();
  S.forEach(x=>{if(x.fl||x.s>0)return;const k=x.m||x.n;if(da.has(k)||!norm(x.lat+' '+x.de+' '+x.n+' '+UE(x.de)).includes(q))return;da.add(k);h.push([PAT()?x.de||x.lat:x.lat,PAT()?EB.find(e=>e[0]===x.k)[1]:x.de||EB.find(e=>e[0]===x.k)[1],()=>{tab('atlas');waehle(x,true)}])})}
 h.slice(0,60).forEach(([a,b,f])=>t.append(zeile(a,b,()=>{$('suche').hidden=true;f()})));if(!h.length)t.append(el('p',q.length>1?'Nichts gefunden. Probiere den lateinischen oder den deutschen Namen.':'Zum Beispiel: supraspinatus, Kniescheibe, Tennisarm.','klein'))}
$('suchknopf').onclick=()=>{$('suche').hidden=false;$('q').value='';suche();$('q').focus()};$('qzu').onclick=()=>$('suche').hidden=true;$('q').oninput=suche;addEventListener('keydown',e=>{if(e.key==='Escape')$('suche').hidden=true});

/* ---------- Darstellung ---------- */
const DA=speicher.lies('darstellung',null)||{f:(()=>{try{return{dark:'dunkel',light:'hell'}[localStorage.getItem('physio_theme')]||'auto'}catch{return'auto'}})(),h:50};
{const v=new URLSearchParams(location.search).get('von'),z={physio:'/',student:'/student/'}[v];if(z){$('heim').hidden=false;$('heim').href=z;document.documentElement.classList.add('mz');$('heim').onclick=e=>{if(document.referrer.startsWith(location.origin)&&history.length>1){e.preventDefault();history.back()}};let m;try{m=localStorage.getItem('ppa-modus2')}catch{}if(!m)Z.modus=v==='physio'?'t':'s'}}
function darstellung(){document.documentElement.style.colorScheme=DA.f==='hell'?'light':DA.f==='dunkel'?'dark':'';ren.toneMappingExposure=.34*Math.pow(4.2,DA.h/100);$('hell').value=DA.h;$('hell').style.setProperty('--w',DA.h+'%');for(const b of $('farbe').children)b.setAttribute('aria-pressed',b.dataset.f===DA.f);male()}
$('farbe').onclick=e=>{const f=e.target.closest('button')?.dataset.f;if(f){DA.f=f;speicher.schreib('darstellung',DA);darstellung()}};$('hell').oninput=e=>{DA.h=+e.target.value;speicher.schreib('darstellung',DA);darstellung()};
$('dknopf').onclick=()=>{const z=$('darst');z.hidden=!z.hidden;$('dknopf').setAttribute('aria-expanded',!z.hidden)};
addEventListener('pointerdown',e=>{if(!$('darst').hidden&&!e.target.closest('#darst,#dknopf')){$('darst').hidden=true;$('dknopf').setAttribute('aria-expanded',false)}});
darstellung();

/* ---------- Knöpfe ---------- */
$('modus').onclick=e=>{const m=e.target.dataset.m;if(!m)return;Z.modus=m;speicher.schreib('modus2',m);tab(NAV[m].includes(Z.tab)?Z.tab:m==='t'?'bild':'atlas')};
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
$('bplus').onclick=()=>{ziel.d=Math.max(.25,ziel.d*.75);male()};$('bminus').onclick=()=>{ziel.d=Math.min(6,ziel.d*1.33);male()};
$('bdreh').onclick=()=>{ziel.t=Math.round(ziel.t/(Math.PI/2)+1)*Math.PI/2;ziel.p=0;male()};
const voll=x=>{document.body.classList.toggle('voll',x);$('bvoll').setAttribute('aria-pressed',x)};$('bvoll').onclick=()=>{const x=!document.body.classList.contains('voll');document.body.classList.remove('zeig');voll(x)};
$('blab').onclick=()=>{Z.labels=!Z.labels;$('blab').setAttribute('aria-pressed',Z.labels);beschrifte()};
$('zurueck').onclick=()=>{Z.weg.pop();farben()};$('alles').onclick=()=>{Z.weg=[];Z.frei=null;Z.glas.clear();Z.marken.clear();farben();blatt()};
const groesse=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const alt=cam.aspect;bb=[w,h];ren.setSize(w,h);cam.aspect=w/h;
 if(S.length&&alt!==cam.aspect){const f=a=>Math.min(1,a);ziel.d=Math.min(6,ziel.d*(f(alt/.62)/f(cam.aspect/.62)))}cam.updateProjectionMatrix();if(S.length)male()});groesse.observe(stage);
chips();nav();
window.PPA={Z,S,tab,region,waehle,finde,bildZeig,quizStart,nervZeig,bewZeig,ziel,K,quizTipp};
const lade=async(u,f)=>{const r=await fetch(u);if(!r.ok)throw Error(u);const rd=r.body.getReader(),t=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;t.push(value);n+=value.length;f&&f(n)}return JSON.parse(await new Blob(t).text())};
(async()=>{try{const g=10127885;baue(await lade('koerper.json',n=>{$('lb').style.width=Math.min(100,n/g*100)+'%';$('lt').textContent='Das 3D-Modell wird geladen, '+Math.min(100,Math.round(n/g*100))+' %'}));$('lade').hidden=true;$('tipp').hidden=false;region('alle',-.42,.02);Object.assign(K,{t:ziel.t,p:ziel.p,d:ziel.d});K.z.copy(ziel.z);tab('atlas')}
 catch(e){console.error(e);$('lt').textContent='Das 3D-Modell konnte nicht geladen werden. Bitte die Seite neu laden.';return}
 try{baue(await lade('innen.json'));if(Z.nerv)nervZeig(Z.nerv);else if(Z.bild)bildZeig(Z.bild);else farben();if(Z.teil)zerlege();window.PPA.voll=true}catch(e){console.error(e)}})();
}
