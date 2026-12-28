// Presentación en 3D de Bingo Compadres. Las medidas van en «radios de bola»: cada compadre mide 1 de radio.
import * as T from './three.module.js';
import {FontLoader} from './FontLoader.js';
import {TextGeometry} from './TextGeometry.js';
import {RoomEnvironment} from './RoomEnvironment.js';

const ORO='#ffd012',NOCHE='#18277a',TINTA='#2b0a10';
const q=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a))),suave=x=>x*x*(3-2*x),sale=x=>1-(1-x)**3;
const rebota=x=>x<=0?0:x>=1?1:1+2.7*(x-1)**3+1.7*(x-1)**2,az=(a=1,b=0)=>b+Math.random()*(a-b);

// La letra «Compadres» ya tiene que estar cargada. «sigue» dice si todavía hace falta; «alFallar», que no puede.
export async function montar({caja,boton,sigue,alFallar}){
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;

const E=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
{const p=new T.PMREMGenerator(R);E.environment=p.fromScene(new RoomEnvironment(),.04).texture;E.environmentIntensity=.5}
// Fondo azul con luz en el centro, como un escenario
{const c=lienzo(16,512),g=c.getContext('2d'),d=g.createLinearGradient(0,0,0,512);d.addColorStop(0,'#17478f');d.addColorStop(.42,'#4a9be8');d.addColorStop(1,'#143f82');g.fillStyle=d;g.fillRect(0,0,16,512);E.background=textura(c)}
E.fog=new T.Fog('#2f74c0',13,30);
const sol=new T.DirectionalLight('#fff4e2',2.5);sol.position.set(-4,8,9);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);sol.shadow.radius=5;sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;
Object.assign(sol.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:24});E.add(sol);
const contra=new T.DirectionalLight('#8fb4ff',2.2);contra.position.set(6,3,-5);E.add(contra,new T.HemisphereLight('#fff1e6','#1d4f94',.8));

function lienzo(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function textura(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const brillo=(color,mas={})=>new T.MeshPhysicalMaterial({color,roughness:.34,clearcoat:1,clearcoatRoughness:.12,...mas});

// Un parche pegado a la esfera: disco de radio angular «ang» mirando a z, con la textura plana.
function parche(radio,ang,mapa,mas={}){const g=new T.SphereGeometry(radio,48,20,0,Math.PI*2,0,ang);g.rotateX(Math.PI/2);
  const p=g.attributes.position,u=g.attributes.uv,m=radio*Math.sin(ang);for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/m/2,.5+p.getY(i)/m/2);
  return new T.Mesh(g,new T.MeshPhysicalMaterial({map:mapa,roughness:.3,clearcoat:1,clearcoatRoughness:.1,...mas}))}
const pinta=(w,f)=>{const c=lienzo(w,w),g=c.getContext('2d');g.translate(w/2,w/2);f(g,w/2);return textura(c)};
const disco=(g,r,f)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=f;g.fill()};

const numero=n=>pinta(256,(g,r)=>{disco(g,r,TINTA);disco(g,r*.88,'#fffdf6');g.fillStyle=TINTA;g.textAlign='center';g.font='150px Compadres';g.fillText(n,0,52)});
const iris=(claro,oscuro)=>pinta(256,(g,r)=>{disco(g,r,'#120a0a');const d=g.createRadialGradient(0,r*.35,r*.1,0,0,r*.92);d.addColorStop(0,claro);d.addColorStop(1,oscuro);disco(g,r*.92,d);
  g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=3;for(let i=0;i<40;i++){const a=i*.157;g.beginPath();g.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);g.lineTo(Math.cos(a)*r*.86,Math.sin(a)*r*.86);g.stroke()}
  disco(g,r*.52,'#080405');g.fillStyle='#fff';g.beginPath();g.arc(-r*.3,-r*.34,r*.2,0,7);g.fill();g.beginPath();g.arc(r*.28,r*.3,r*.09,0,7);g.fill()});
const boca=()=>pinta(512,(g,r)=>{const f=()=>{g.beginPath();g.moveTo(-r*.8,-r*.42);g.quadraticCurveTo(0,-r*.16,r*.8,-r*.42);g.bezierCurveTo(r*.74,r*.34,r*.36,r*.66,0,r*.66);g.bezierCurveTo(-r*.36,r*.66,-r*.74,r*.34,-r*.8,-r*.42);g.closePath()};
  g.lineJoin='round';f();g.lineWidth=26;g.strokeStyle=TINTA;g.stroke();g.fillStyle='#5a0714';g.fill();g.save();f();g.clip();
  g.fillStyle='#fffaf0';g.beginPath();g.moveTo(-r,-r*.8);g.lineTo(r,-r*.8);g.lineTo(r*.8,-r*.2);g.quadraticCurveTo(0,r*.08,-r*.8,-r*.2);g.fill();
  g.fillStyle='#f0626e';g.beginPath();g.ellipse(0,r*.62,r*.46,r*.34,0,0,7);g.fill();g.restore()});
const mofletes=pinta(128,(g,r)=>{const d=g.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,'rgba(255,84,84,.8)');d.addColorStop(.55,'rgba(255,84,84,.5)');d.addColorStop(1,'rgba(255,84,84,0)');disco(g,r,d)});

const DEFORMA=new Set();
function compadre(n,color,ojos,lado){
  const todo=new T.Group(),cuerpo=new T.Group();todo.add(cuerpo);
  const piel=brillo(color),bola=new T.Mesh(new T.SphereGeometry(1,64,48),piel);cuerpo.add(bola);
  const pega=(m,x,y)=>{const g=new T.Group();g.rotation.set(-y,x,0,'YXZ');g.add(m);cuerpo.add(g);return g};
  pega(parche(1.012,.39,numero(n)),0,-.6);
  const b=pega(parche(1.014,.34,boca(),{transparent:true}),0,.02);
  for(const s of[-1,1])pega(parche(1.01,.2,mofletes,{transparent:true,clearcoat:0,roughness:.8,depthWrite:false}),s*.72,.1);
  // Ojos: globo, iris que gira y párpado del color de la piel
  const ojo=s=>{const g=new T.Group();g.position.set(s*.285,.43,.73);g.scale.set(1,1.18,.8);cuerpo.add(g);
    const globo=new T.Mesh(new T.SphereGeometry(.27,40,30),new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.12,clearcoat:1}));g.add(globo);
    const mira=new T.Group();mira.add(parche(.274,.66,ojos,{clearcoat:1,roughness:.08}));g.add(mira);
    const pa=new T.Mesh(new T.SphereGeometry(.292,36,20,0,Math.PI*2,0,Math.PI/2),brillo(color,{side:T.DoubleSide}));g.add(pa);
    const ceja=new T.Mesh(new T.CapsuleGeometry(.036,.2,6,14),new T.MeshStandardMaterial({color:TINTA,roughness:.6}));ceja.rotation.z=Math.PI/2-s*.18;ceja.position.set(s*.31,.8,.64);cuerpo.add(ceja);return{mira,pa,ceja,s}};
  const os=[ojo(-1),ojo(1)];
  // Brazo: tubo curvo con la mano enguantada
  const brazo=(puntos,mano)=>{const g=new T.Group(),c=new T.CatmullRomCurve3(puntos.map(p=>new T.Vector3(...p)));g.add(new T.Mesh(new T.TubeGeometry(c,24,.105,16),piel));
    const guante=new T.Group(),bl=brillo('#fff8ee',{roughness:.5});const palma=new T.Mesh(new T.SphereGeometry(.2,28,20),bl);palma.scale.set(1,1.05,.7);guante.add(palma);
    const puno=new T.Mesh(new T.TorusGeometry(.125,.05,12,24),bl);puno.rotation.x=Math.PI/2;puno.position.y=-.17;guante.add(puno);
    for(const[a,l]of[[-.5,.13],[-.05,.17],[.4,.14]]){const d=new T.Mesh(new T.CapsuleGeometry(.066,l,6,12),bl);d.position.set(Math.sin(a)*.22,Math.cos(a)*.24,0);d.rotation.z=-a;guante.add(d)}
    const pu=new T.Mesh(new T.CapsuleGeometry(.066,.1,6,12),bl);pu.position.set(-mano*.2,.03,.03);pu.rotation.z=mano*1.0;guante.add(pu);
    guante.position.set(...puntos.at(-1));g.add(guante);return{g,guante}};
  const arriba=brazo([[0,0,0],[lado*.26,.1,.02],[lado*.42,.42,.05],[lado*.4,.78,.1]],lado);arriba.g.position.set(lado*.9,.08,.12);arriba.guante.rotation.z=-lado*.1;cuerpo.add(arriba.g);
  // El otro brazo pasa por detrás del compadre y le asoma la mano por el hombro
  const abrazo=brazo([[0,0,0],[-lado*.55,.02,-.72],[-lado*1.4,-.05,-.8],[-lado*2.2,-.2,-.5],[-lado*2.52,-.3,.25],[-lado*2.34,-.36,.98]],-lado);abrazo.g.position.set(-lado*.55,-.1,-.45);abrazo.guante.rotation.set(0,-lado*.75,-lado*1.35);cuerpo.add(abrazo.g);
  todo.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent;o.receiveShadow=true}});
  return{todo,cuerpo,os,boca:b,arriba:arriba.g,abrazo:abrazo.g,lado,guino:az(3)}}

// Lluvia
const MAPAS=[];const COL=['#ffd012','#18277a','#e8331f','#1f9a55','#f27a1a'];
function mapaBola(n){if(MAPAS[n])return MAPAS[n];const c=lienzo(512,256),g=c.getContext('2d');g.fillStyle=COL[n%5];g.fillRect(0,0,512,256);
  for(const x of[128,384]){g.save();g.translate(x,128);disco(g,66,TINTA);disco(g,60,'#fffdf6');g.fillStyle=TINTA;g.textAlign='center';g.font='74px Compadres';g.fillText(n,0,26);if([6,9,66,68,86,89].includes(n))g.fillRect(-22,35,44,6);g.restore()}return MAPAS[n]=textura(c)}
let bombo=[];const saca=()=>{if(!bombo.length){bombo=Array.from({length:90},(_,i)=>i+1);for(let i=89;i>0;i--){const j=Math.random()*(i+1)|0;[bombo[i],bombo[j]]=[bombo[j],bombo[i]]}}return bombo.pop()};
const MON=[['5','CÉNT','#e07a45','#e07a45',.36],['10','CÉNT','#f5bd30','#f5bd30',.35],['50','CÉNT','#f5bd30','#f5bd30',.42],['1','EURO','#e6b43a','#d9dde0',.4]];
function moneda([t,u,borde,centro,r]){const cara=(color,num)=>{const c=lienzo(256,256),g=c.getContext('2d');g.translate(128,128);disco(g,128,color?borde:'#808080');disco(g,color&&centro!==borde?86:104,color?centro:'#6a6a6a');
    g.fillStyle=color?'rgba(60,25,5,.55)':'#e8e8e8';g.textAlign='center';g.font='112px Compadres';g.fillText(t,0,num);g.font='32px Compadres';g.fillText(u,0,num+34);
    for(let i=0;i<24;i++){g.beginPath();g.arc(116*Math.cos(i*.2618),116*Math.sin(i*.2618),4,0,7);g.fill()}return c};
  const mapa=textura(cara(true,28)),rel=new T.CanvasTexture(cara(false,28));
  const lado=new T.MeshStandardMaterial({color:borde,metalness:.75,roughness:.32}),k=new T.MeshStandardMaterial({map:mapa,bumpMap:rel,bumpScale:3,metalness:.6,roughness:.34});
  const g=new T.CylinderGeometry(r,r,.075,48,1,true);g.rotateX(Math.PI/2);const d=new T.CircleGeometry(r,48);
  return()=>{const m=new T.Group();m.add(new T.Mesh(g,lado));for(const s of[1,-1]){const c=new T.Mesh(d,k);c.position.z=s*.0375;c.rotation.y=s<0?Math.PI:0;m.add(c)}return m}}
function billete([t,a,b,o]){const c=lienzo(600,328),g=c.getContext('2d');const caja=(m,r,f)=>{g.beginPath();g.roundRect(m,m,600-2*m,328-2*m,r);g.fillStyle=f;g.fill()};
  g.fillStyle=a;g.fillRect(0,0,600,328);caja(20,16,b);g.save();g.translate(300,164);disco(g,122,a);disco(g,104,'#fff');g.restore();
  g.fillStyle=o;g.textAlign='center';g.font=(t==='5'?130:104)+'px Compadres';g.fillText(t+'€',300,t==='5'?209:200);g.font='92px Compadres';g.fillText(t,98,122);g.fillText(t,500,280);
  g.fillStyle='#f2b90f';for(const[x,y]of[[500,80],[100,248]])for(let i=0;i<8;i++){g.beginPath();g.arc(x+34*Math.cos(i*.785),y+26*Math.sin(i*.785),7,0,7);g.fill()}
  const m=new T.MeshStandardMaterial({map:textura(c),roughness:.75,side:T.DoubleSide});return()=>new T.Mesh(new T.PlaneGeometry(1.75,.96,18,4),m)}

let cosas=[],ANCHO=4,ALTO=8;const cae=new T.Group();E.add(cae);
const GB=new T.SphereGeometry(1,32,24);GB.rotateY(-Math.PI/2);
function siembra(){cae.clear();cosas=[];bombo=[];const mk=MON.map(moneda),bk=[['5','#7f9aa3','#cfdde0','#2c4a54'],['10','#d9586b','#f8cdd0','#8a0c20']].map(billete);
  const nb=Math.round(Math.min(46,Math.max(26,ANCHO*5))),nm=Math.round(nb*.6),np=5;
  const pon=(m,i,n,tipo,v)=>{const z=-1.8-((i*.618)%1)*6.5,k=(cam.position.z-z)/cam.position.z;const o={m,tipo,z,k,v:v*az(1.15,.85),i,f:az(7),g:az(1,.5),gx:az(2,-2),gy:az(2,-2),n};
    o.sitio=()=>{m.position.x=(((i*.382+az(.16))%1)-.5)*ANCHO*k*1.1};o.sitio();m.position.z=z;m.position.y=ALTO*k*(.55+((i*.7548)%1)*1.15);m.rotation.set(az(1,-1)*.5,az(1,-1)*.5,az(1,-1)*.4);cae.add(m);cosas.push(o)};
  for(let i=0;i<nb;i++){const m=new T.Mesh(GB,new T.MeshStandardMaterial({map:mapaBola(saca()),roughness:.28}));m.scale.setScalar(az(.5,.38));pon(m,i,nb,'b',4.2)}
  for(let i=0;i<nm;i++)pon(mk[i%4](),i+.5,nm,'m',4.8);
  for(let i=0;i<np;i++)pon(bk[i%2](),i*1.7+.2,np,'p',1.5)}
function llueve(dt){for(const o of cosas){const m=o.m,b=ALTO*o.k*.56+1;m.position.y-=o.v*dt;o.f+=dt*o.g*2.2;
  if(m.position.y<-b){m.position.y=b+az(1.5);o.sitio();if(o.tipo==='b')m.material.map=mapaBola(saca())}
  if(o.tipo==='b'){m.rotation.x+=o.gx*dt*.35;m.rotation.y=Math.sin(o.f*.6)*.7;m.rotation.z=Math.sin(o.f*.5)*.35}
  else if(o.tipo==='m'){m.rotation.y+=(3+Math.abs(o.gy))*dt;m.rotation.x=Math.sin(o.f)*.5}
  else{m.position.x+=Math.cos(o.f)*dt*.9;m.rotation.set(-.35+Math.sin(o.f*1.1)*.55,Math.sin(o.f*.6)*.5,Math.cos(o.f)*.35);const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*2.6+o.f*2)*.14);p.needsUpdate=true;m.geometry.computeVertexNormals()}}}

// Escena principal
const grupo=new T.Group();E.add(grupo);let A,B,letras=[],cinta;
function rotulo(fuente,texto,alto,y,color,sep){const u=alto/.72,ancho=[...texto].reduce((s,c)=>s+fuente.data.glyphs[c].ha/1000*u+sep,-sep);let x=-ancho/2;
  [...texto].forEach(c=>{const w=fuente.data.glyphs[c].ha/1000*u,capa=(mas,prof,mat,z)=>{const g=new TextGeometry(c,{font:fuente,size:u,depth:prof,curveSegments:8,bevelEnabled:true,bevelThickness:.07,bevelSize:mas,bevelSegments:4});g.translate(-w/2,-alto/2,z);const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m};
    const g=new T.Group();g.add(capa(.022,.22,brillo(color,{roughness:.42,clearcoat:.35,envMapIntensity:.55}),.12),capa(.1,.2,brillo(TINTA,{roughness:.45}),-.2));g.position.set(x+w/2,y,0);grupo.add(g);letras.push(g);x+=w+sep});return ancho}
let ANCHOG=0;
function monta(fuente){
  A=compadre(14,ORO,iris('#b5763a','#4a230d'),-1);B=compadre(22,NOCHE,iris('#7fd0ff','#1766b8'),1);A.todo.position.z=0;B.todo.position.z=.06;grupo.add(A.todo,B.todo);
  rotulo(fuente,'BINGO',1.12,.28,'#ffcf14',.1);ANCHOG=rotulo(fuente,'COMPADRES',.78,-1.0,'#fffaf2',.075);
  const s=new T.Shape(),w=1.62,h=.3;s.absarc(w-h,0,h,-Math.PI/2,Math.PI/2);s.absarc(-w+h,0,h,Math.PI/2,Math.PI*1.5);
  cinta=new T.Group();const base=(k,mat,z)=>{const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.12,bevelSize:k,bevelThickness:.05,bevelSegments:4,curveSegments:24}),mat);m.position.z=z;m.castShadow=m.receiveShadow=true;return m};
  const tx=new TextGeometry('Tu bingo familiar',{font:fuente,size:.34,depth:.05,curveSegments:6,bevelEnabled:true,bevelSize:.006,bevelThickness:.015,bevelSegments:2});tx.computeBoundingBox();const bb=tx.boundingBox;tx.translate(-(bb.max.x+bb.min.x)/2,-.125,.2);
  cinta.add(base(.09,brillo(TINTA),-.1),base(.02,brillo(NOCHE),.04),new T.Mesh(tx,brillo('#ffffff',{emissive:'#ffffff',emissiveIntensity:.12})));cinta.position.y=-1.98;grupo.add(cinta)}

function mide(){const w=caja.clientWidth,h=caja.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,calidad));R.setSize(w,h,false);cam.aspect=w/h;
  // Lo que ocupa el logo tiene que caber entre arriba y el botón
  const libre=(boton.getBoundingClientRect().top-8)/h,alto=7.1,tan=Math.tan(cam.fov*Math.PI/360),d=Math.max((ANCHOG+.55)/(2*tan*cam.aspect),alto/(2*tan*libre));
  cam.position.z=d;ALTO=2*tan*d;ANCHO=ALTO*cam.aspect;grupo.position.y=ALTO*(1-libre)/2-.72;E.fog.near=d+1.2;E.fog.far=d+12;cam.updateProjectionMatrix()}

function pose(t){
  const v=sale(q(0,1.15,t)),ch=q(1.02,1.5,t),golpe=Math.sin(ch*Math.PI)*(1-ch*.4);
  const saltos=t>3.5&&t<4.9?(t-3.5)/.7:0,fs=saltos%1,sube=saltos?Math.sin(fs*Math.PI)*.42:0;
  for(const p of[A,B]){const l=p.lado,K=1.24,lejos=(ANCHO/2+1.6)*(1-v);p.todo.position.x=l*(.97*K+lejos+golpe*.2);
    p.cuerpo.rotation.z=l*-lejos*.85+l*-.09*q(1.1,1.5,t)+(t>4.9?Math.sin((t-4.9)*2)*.035:0);p.cuerpo.rotation.y=-l*.2*q(1.1,1.7,t)*(1-.5*q(2.4,3,t));
    // Se aplastan al chocar y al caer; se estiran al saltar
    const cho=ch>0&&ch<1?Math.sin(ch*Math.PI*3)*(1-ch)*.17:0,cae1=saltos&&fs<.14?(.14-fs)*.9:0,est=saltos?Math.sin(fs*Math.PI)*.07:0,resp=Math.sin(t*2.6+l)*.012;
    const sy=1+cho-cae1+est+resp;p.todo.scale.set(1/Math.sqrt(sy)-cho*.5,sy,1/Math.sqrt(sy)).multiplyScalar(K);p.todo.position.y=2.3+sube-(1-sy)*K;
    const br=rebota(q(1.5,2.0,t));p.arriba.scale.setScalar(Math.max(.001,br));p.arriba.rotation.z=l*(-.12+(t>3.2?Math.sin(t*9+l)*.24*(1-.75*q(5,6,t)):0));
    const ab=rebota(q(1.7,2.2,t));p.abrazo.scale.setScalar(Math.max(.001,ab));
    // Ojos: primero se miran, luego al que ve la pantalla, y de vez en cuando a la lluvia
    const am=1-suave(q(2.1,2.5,t)),ll=t>6?Math.max(0,Math.sin(t*.9+p.guino))**6:0,mx=-l*.55*am+l*.3*ll,my=-.5*ll;
    const c=(t+p.guino)%3.4,cierra=c<.16?Math.sin(c/.16*Math.PI):0,ap=ch>0&&ch<.75?Math.sin(ch/.75*Math.PI):0;
    for(const o of p.os){o.mira.rotation.set(my,mx-o.s*.05,0);const k=Math.max(cierra,ap);o.pa.rotation.x=-.8+k*2.2;o.ceja.position.y=.8+(saltos?.04:0)-ap*.07+cierra*-.02}
    const bo=1+(saltos?.18:0)+(ch>0&&ch<1?-.35*Math.sin(ch*Math.PI):0);p.boca.scale.set(1,bo,1)}
  letras.forEach((g,i)=>{const a=1.9+i*.065,k=rebota(q(a,a+.4,t));g.scale.setScalar(Math.max(.001,k));g.rotation.y=(1-q(a,a+.55,t))*-2.4;g.rotation.x=t>5?Math.sin(t*1.6-i*.35)*.05:0;g.visible=k>0});
  const c=rebota(q(2.95,3.4,t));cinta.visible=c>0;cinta.scale.setScalar(Math.max(.001,c));cinta.rotation.x=(1-q(2.95,3.5,t))*1.6;
  grupo.rotation.y=Math.sin(t*.5)*.07*q(4.5,6,t)}

// Si el móvil no llega, baja la nitidez, luego quita sombras y, si ni así, avisa para poner la plana.
let calidad=2,n=0,desde=0,ini=null,antes=0,fin=false;const ENTRA=1.5,cuenta=()=>{n=0;desde=0};
function parar(){if(fin)return;fin=true;removeEventListener('resize',mide);document.removeEventListener('visibilitychange',cuenta);R.domElement.remove();R.dispose();R.forceContextLoss()}
function mal(){parar();alFallar()}
function paso(h){if(fin)return;ini??=h;const t=(h-ini)/1000;llueve(Math.min(.05,t-antes));antes=t;pose(Math.max(0,t-ENTRA));R.render(E,cam);
  if(!desde){desde=t||.001;n=0}else if(++n&&t-desde>1.5){const fps=n/(t-desde);n=0;desde=t;
    if(fps<34&&calidad>1){calidad=Math.max(1,calidad-.5);mide()}else if(fps<34&&sol.castShadow)sol.castShadow=false;else if(fps<15)return mal()}
  requestAnimationFrame(paso)}

const f=await new FontLoader().loadAsync(new URL('letras.json',import.meta.url).href);
if(!sigue()){parar();return null}
monta(f);mide();siembra();pose(0);R.render(E,cam);
R.domElement.addEventListener('webglcontextlost',()=>{if(!fin)mal()});
addEventListener('resize',mide);document.addEventListener('visibilitychange',cuenta);caja.prepend(R.domElement);requestAnimationFrame(paso);
return{parar}}

// ===== FIN DEL ARCHIVO web/tres/compadres.js =====
