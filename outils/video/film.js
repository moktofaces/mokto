const T=THREE,Q=new URLSearchParams(location.search),W=+Q.get('w')||1080,HT=+Q.get('h')||1920,film=document.getElementById('film');film.style.setProperty('--w',W+'px');film.style.setProperty('--h',HT+'px');
const b01=x=>x<0?0:x>1?1:x,seg=(t,a,b)=>b01((t-a)/(b-a)),doux=x=>x*x*(3-2*x),sort=x=>1-(1-x)**3,rebond=x=>x<=0?0:x>=1?1:1+2.2*(x-1)**3+1.2*(x-1)**2,mix=(a,b,k)=>a+(b-a)*k;
const el=(c,h,p=film,s='')=>{const n=document.createElement('div');n.className=c;n.innerHTML=h;n.style.cssText=s;p.append(n);return n};
const cv=document.createElement('canvas');film.append(cv);const R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(W,HT,false);cv.style.width=W+'px';R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene(),cam=new T.PerspectiveCamera(24,W/HT,10,5000);cam.up.set(0,0,1);S.add(new T.HemisphereLight(0xfff4dd,0xc98a2a,.72));const L=new T.DirectionalLight(0xffffff,.78);L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.radius=6;L.shadow.bias=-.0006;L.shadow.normalBias=.6;S.add(L,L.target);const L2=new T.DirectionalLight(0xffe2b0,.25);L2.position.set(200,-60,60);S.add(L2);
const sol=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.ShadowMaterial({color:0x5a2d00,opacity:.28}));sol.receiveShadow=true;S.add(sol);
const coul=h=>new T.Color(h.startsWith('#')?h:'#'+h).convertSRGBToLinear();
const visages={};function visage(nom,d,coque){const v=document.createElement('mokto-visage');if(coque)v.setAttribute('coque','');v.visage=d;return v}
let base;
// un perso en 3D : ses vraies pieces, la carte, l'ecran vivant
async function perso(nom,sur){
  const d=await(await fetch('/__film/geo/'+nom+'.json')).json(),G=new T.Group(),f={nom,G,pieces:{},acc:[],dim:d.dim};
  const maille=(m,mt)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(m.p,3));q.setAttribute('normal',new T.Float32BufferAttribute(m.n,3));if(m.uv)q.setAttribute('uv',new T.Float32BufferAttribute(m.uv,2));const o=new T.Mesh(q,mt);o.castShadow=o.receiveShadow=true;return o};
  const fd=sur??base.find(x=>x.nom===nom),cc=fd.coque.couleur,ca=fd.coque.accent;
  for(const m of d.P){const c=m.genre==='clips'?'#f4c34c':m.genre==='corps'?cc:sur?ca:m.c;const o=maille(m,new T.MeshStandardMaterial({color:coul(c),roughness:.62,side:T.DoubleSide}));G.add(o);o.userData.dir=m.dir;if(m.nom==='Devant')f.devant=o;else if(m.nom==='Derrière')f.derriere=o;else if(m.genre==='clips')f.bloc=o;else{f.acc.push(o);const c=new T.Box3().setFromObject(o).getCenter(new T.Vector3());o.userData.c=c}}
  f.v=visage(nom,fd);document.getElementById('stock').append(f.v);const toile=f.v.shadowRoot.querySelector('canvas');f.tx=new T.CanvasTexture(toile);f.tx.encoding=T.sRGBEncoding;f.tx.anisotropy=8;
  for(const o of d.O){if(o.type==='coupe')continue;const g=new T.Group();for(const m of o.mailles){const mt=m.map?(f.img=new T.MeshBasicMaterial({map:f.tx})):new T.MeshStandardMaterial({color:coul(m.c),roughness:.5});const q=maille(m,mt);if(m.map)q.castShadow=q.receiveShadow=false;g.add(q)}G.add(g);if(o.type==='ecran')f.ecran=g;else f.carte=g}
  S.add(G);return f}
function eclater(f,k){ // k : devant, ecran, carte, derriere, accents, de 0 (monte) a 1
  for(const o of[f.devant,f.derriere,f.bloc,f.ecran])o.position.z=0;f.devant.position.y=-78*k.devant;f.ecran.position.y=-40*k.ecran;f.carte.position.y=-34*(k.carteAvant??0)+6*k.carte;f.carte.position.z=(k.carteHaut??0)*60;f.derriere.position.y=62*k.derriere;f.bloc.position.y=6*k.bloc;
  for(const a of f.acc){const c=a.userData.c,s=Math.sign(c.x)||0;const ar=c.y>f.dim[1]*.2;a.position.set(s*34*k.acc*(Math.abs(c.x)>4?1:0),ar?(62*k.derriere+40*k.acc):0,ar&&Math.abs(c.x)<4?0:42*k.acc)}}
const monte={devant:0,ecran:0,carte:0,derriere:0,acc:0,bloc:0};
function camera(c,ang,haut,D,vise=[0,0,0],dec=0){const b=Math.cos(haut);cam.fov=24;cam.aspect=W/HT;cam.position.set(c[0]+Math.sin(ang)*b*D,c[1]-Math.cos(ang)*b*D,c[2]+Math.sin(haut)*D);cam.lookAt(...c);cam.setViewOffset(W,HT,window.DX||0,dec,W,HT);cam.updateProjectionMatrix();
  const e=D*.28;L.position.set(c[0]+Math.sin(ang-.7)*D*.6,c[1]-Math.cos(ang-.7)*D*.6,c[2]+D*.75);L.target.position.set(...c);Object.assign(L.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:10,far:D*3});L.shadow.camera.updateProjectionMatrix()}
function rendre(liste){for(const k in visages)visages[k].tx.needsUpdate=true;R.render(S,cam)}
const proj=(x,y,z)=>{const v=new T.Vector3(x,y,z).project(cam);return[(v.x+1)/2*W,(1-v.y)/2*HT]};
window.pret=(async()=>{base=await(await fetch('/galerie/base.json')).json();await document.fonts.load('600 40px Pix');await document.fonts.load('600 40px DM');await document.fonts.load('400 40px DM');const mode=Q.get('mode')||'film';window.image=await(mode==='film'?[SCENES[0],creer,sesYeux,SCENES[2],SCENES[3],SCENES[1],SCENES[4]][+Q.get('s')||0]:VERSIONS[mode]?VERSIONS[mode]:mode[0]==='p'&&PAYS[+mode.slice(1)]?PAYS[+mode.slice(1)]:AFFICHES[mode])();const large=/^p\d/.test(mode);if(mode==='film'||large){const s=el('',logo(large?62:70),film,large?'position:absolute;left:110px;top:70px':'position:absolute;left:0;right:0;top:165px;display:grid;justify-items:center'),f=window.image,g=film.querySelectorAll('.grand');if(g.length)s.remove();window.image=t=>{f(t);for(const n of[s,...g])teinter(n,film.style.background)}}})();
const mettre=(n,o,y=0,s=1)=>{n.style.opacity=o;n.style.transform=`translateY(${y}px) scale(${s})`},texte=(n,t,a,b)=>{const e=rebond(seg(t,a,a+.35)),q=seg(t,b-.2,b);mettre(n,t<a?0:b01(seg(t,a,a+.12))*(1-q),(1-e)*60-q*40)};
const fond=(c)=>{film.style.background=c};
