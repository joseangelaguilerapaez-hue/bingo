// Presentación: lo primero que se ve al entrar. Sale una vez por pestaña y se queda hasta pulsar «Jugar»; se quita
// sola si hay una partida en marcha. No para nada de lo que hay detrás.
// Es en 3D (tres/compadres.js); si el móvil no puede, sale la plana, que está aquí.
'use strict';
(()=>{
let vista=false;try{vista=!!sessionStorage.getItem('presentacion');sessionStorage.setItem('presentacion','1')}catch(e){}
if(vista)return;
const raiz=document.createElement('div');raiz.id='presentacion';raiz.innerHTML='<button class="principal">Jugar</button>';document.body.append(raiz);
const boton=raiz.querySelector('button');let fuera=false,escena=null;boton.focus({preventScroll:true});
const jugando=()=>typeof Juego!=='undefined'&&['EN_JUEGO','PARADA','ESPERA'].includes(Juego.datos?.partida?.estado);
const vigila=setInterval(()=>{if(jugando())quitar()},300);
function quitar(){if(fuera)return;fuera=true;clearInterval(vigila);raiz.classList.add('fuera');setTimeout(()=>{escena?.parar();raiz.remove()},350)}
boton.onclick=quitar;

function plana(){
if(fuera||raiz.dataset.modo==='plana')return;raiz.dataset.modo='plana';
boton.insertAdjacentHTML('beforebegin',`<canvas></canvas><i></i>
    <svg viewBox="0 0 640 730" role="img" aria-label="Bingo Compadres, tu bingo familiar"><g transform="translate(60 48)"><g id="p-ba"><path d="M85 170Q30 130 28 62" fill="none" stroke="#2b0a10" stroke-width="42" stroke-linecap="round"/><path d="M85 170Q30 130 28 62" fill="none" stroke="#ffd23f" stroke-width="27" stroke-linecap="round"/></g><g id="p-bb"><path d="M435 170Q490 130 492 62" fill="none" stroke="#2b0a10" stroke-width="42" stroke-linecap="round"/><path d="M435 170Q490 130 492 62" fill="none" stroke="#17235f" stroke-width="27" stroke-linecap="round"/></g><g id="p-a"><g transform="translate(150 190) rotate(-6)"><circle r="120" fill="#ffd23f" stroke="#2b0a10" stroke-width="8"/>
    <path d="M-88 -52A102 102 0 0 1 -38 -95" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="-30" cy="-62" rx="11" ry="15" fill="#2b0a10"/><ellipse cx="30" cy="-62" rx="11" ry="15" fill="#2b0a10"/>
    <path d="M-26 -36Q0 -8 26 -36Z" fill="#2b0a10" stroke="#2b0a10" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="-58" cy="-34" r="12" fill="#ff7b6b" opacity=".75"/><circle cx="58" cy="-34" r="12" fill="#ff7b6b" opacity=".75"/>
    <circle cy="50" r="50" fill="#fff" stroke="#2b0a10" stroke-width="6"/><text y="70" text-anchor="middle" font-family="Compadres" font-size="58" fill="#2b0a10">14</text></g></g><g id="p-b"><g transform="translate(370 190) rotate(6)"><circle r="120" fill="#17235f" stroke="#2b0a10" stroke-width="8"/>
    <path d="M-88 -52A102 102 0 0 1 -38 -95" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="-30" cy="-62" rx="11" ry="15" fill="#fff"/><ellipse cx="30" cy="-62" rx="11" ry="15" fill="#fff"/>
    <path d="M-26 -36Q0 -8 26 -36Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="-58" cy="-34" r="12" fill="#ff7b6b" opacity=".75"/><circle cx="58" cy="-34" r="12" fill="#ff7b6b" opacity=".75"/>
    <circle cy="50" r="50" fill="#fff" stroke="#2b0a10" stroke-width="6"/><text y="70" text-anchor="middle" font-family="Compadres" font-size="58" fill="#2b0a10">22</text></g></g><g id="p-ma"><path d="M34 256L70 240" fill="none" stroke="#2b0a10" stroke-width="42" stroke-linecap="round"/><path d="M34 256L70 240" fill="none" stroke="#17235f" stroke-width="27" stroke-linecap="round"/></g><g id="p-mb"><path d="M486 256L450 240" fill="none" stroke="#2b0a10" stroke-width="42" stroke-linecap="round"/><path d="M486 256L450 240" fill="none" stroke="#ffd23f" stroke-width="27" stroke-linecap="round"/></g></g><g id="p-n1"></g><g id="p-n2"></g><g id="p-lema"><rect x="110" y="630" width="420" height="78" rx="39" fill="#17235f" stroke="#2b0a10" stroke-width="8"/><text x="320" y="684" text-anchor="middle" font-family="Compadres" font-size="44" letter-spacing="1.5" fill="#fff">Tu bingo familiar</text></g></svg>`);
const NS='http://www.w3.org/2000/svg',$=i=>raiz.querySelector('#p-'+i),q=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
const sal=x=>1-(1-x)**3,reb=x=>x<=0?0:x>=1?1:1+2.7*(x-1)**3+1.7*(x-1)**2;
let L=[];function nombre(id,t,y,s,c,b,sp){const m=document.createElementNS(NS,'text');m.setAttribute('font-family','Compadres');m.setAttribute('font-size',s);m.setAttribute('letter-spacing',sp);m.textContent=t;$(id).append(m);
 const w=m.getComputedTextLength()-sp,xs=[...t].map((_,i)=>m.getStartPositionOfChar(i).x);m.remove();
 const capas=[0,1].map(()=>$(id).appendChild(document.createElementNS(NS,'g')));
 [...t].forEach((ch,i)=>{const e=capas.map((g,k)=>{const x=document.createElementNS(NS,'text');x.textContent=ch;for(const[a,v]of Object.entries({x:320-w/2+xs[i],y,'font-family':'Compadres','font-size':s,fill:k?c:'#2b0a10',stroke:'#2b0a10','stroke-width':k?0:b,'stroke-linejoin':'round'}))x.setAttribute(a,v);return g.appendChild(x)});
 L.push({e,cx:320-w/2+xs[i]+s*.3,cy:y-s*.35,n:L.length})})}
const letras=()=>{nombre('n1','BINGO',486,150,'#ffd23f',18,8);nombre('n2','COMPADRES',594,104,'#fff',16,4)};
const pon=t=>{
 // ruedan, chocan, se abrazan y saltan
 const v=sal(q(0,1.0,t)),ch=q(1.0,1.35,t),d=430*(1-v)+Math.sin(ch*Math.PI)*26;
 const salto=t>3.3?Math.abs(Math.sin((t-3.3)*Math.PI/.45))*26*(t<4.2?1:0):0,apl=ch>0&&ch<1?1-.07*Math.sin(ch*Math.PI):1;
 const rueda=(id,cx,sg,g)=>$(id).setAttribute('transform',`translate(${sg*d} ${-salto}) rotate(${g} ${cx} 190) translate(${cx} 190) scale(${apl} ${2-apl}) translate(${-cx} -190)`);
 rueda('a',150,-1,-360*(1-v)*1.3);rueda('b',370,1,360*(1-v)*1.3);
 const br=reb(q(1.35,1.75,t)),men=t>2.9?Math.sin((t-2.9)*11)*13*(t<4.2?1:Math.max(0,1-(t-4.2)*3)):0;
 const brz=(id,x,y,sg)=>{$(id).style.visibility=br>0?'':'hidden';$(id).setAttribute('transform',`translate(0 ${-salto}) rotate(${sg*(men-100*(1-br))} ${x} ${y})`)};brz('ba',85,170,1);brz('bb',435,170,-1);
 const mm=reb(q(1.55,1.9,t));for(const[id,x,y]of[['ma',34,256],['mb',486,256]]){$(id).style.visibility=mm>0?'':'hidden';$(id).setAttribute('transform',`translate(0 ${-salto}) translate(${x} ${y}) scale(${Math.max(.01,mm)}) translate(${-x} ${-y})`)}
 const kl=reb(q(2.75,3.1,t));$('lema').style.visibility=kl>0?'':'hidden';$('lema').setAttribute('transform',`translate(320 669) scale(${Math.max(.01,kl)}) translate(-320 -669)`);
 for(const l of L){const k=reb(q(1.8+l.n*.06,2.15+l.n*.06,t));for(const e of l.e){e.style.visibility=k>0?'':'hidden';e.setAttribute('transform',`translate(${l.cx} ${l.cy}) scale(${Math.max(.01,k)}) translate(${-l.cx} ${-l.cy})`)}}
}
// Lluvia: las 90 bolas, barajadas. No se repite ninguna hasta que han salido todas.
const lz=raiz.querySelector('canvas'),x=lz.getContext('2d'),COL=[['#ffd23f','#2b0a10'],['#17235f','#fff'],['#e8432f','#fff'],['#2f9e62','#fff'],['#f27a1a','#fff']];
let bombo=[],dibujos=[],bolas=[],W=0,H=0;
const saca=()=>{if(!bombo.length){bombo=Array.from({length:90},(_,i)=>i+1);for(let i=89;i>0;i--){const j=Math.random()*(i+1)|0;[bombo[i],bombo[j]]=[bombo[j],bombo[i]]}}return bombo.pop()};
const LADO=160;function dibuja(n){const c=document.createElement('canvas');c.width=c.height=LADO;const g=c.getContext('2d');g.translate(80,80);
  const disco=(r,f)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=f;g.fill()};disco(78,'#2b0a10');disco(72,COL[n%5][0]);
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(0,0,60,3.5,4.4);g.stroke();
  disco(46,'#2b0a10');disco(42,'#fff');g.fillStyle='#2b0a10';g.font='52px Compadres';g.textAlign='center';g.fillText(n,0,19);if(n===6||n===9||n===66||n===89||n===68||n===86)g.fillRect(-17,25,34,5);return c}
// Monedas: cobre la de 5 céntimos, doradas las de 10 y 50, y de dos metales la de 1 euro.
function moneda([t,u,canto,cara,tam]){const c=document.createElement('canvas');c.width=c.height=LADO;const g=c.getContext('2d');g.translate(80,80);
  const disco=(r,f)=>{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=f;g.fill()};disco(78,'#2b0a10');disco(72,canto);
  g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=5;g.beginPath();g.arc(0,0,63,0,7);g.stroke();disco(56,cara);
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=8;g.lineCap='round';g.beginPath();g.arc(0,0,60,3.5,4.4);g.stroke();
  g.fillStyle='#2b0a10';g.textAlign='center';g.font='66px Compadres';g.fillText(t,0,u?12:21);if(u){g.font='22px Compadres';g.fillText(u,0,36)}return{c,tam}}
const MONEDAS=[['5','cént','#c9713c','#dd8d57',.9],['10','cént','#d9a92b','#f2cb57',.88],['50','cént','#d9a92b','#f2cb57',1.06],['1 €','','#f0c64a','#dfe3e6',1.02]];
// Billetes dibujados, sin parecerse a los de verdad.
function billete([t,a,b,o]){const c=document.createElement('canvas');c.width=300;c.height=164;const g=c.getContext('2d');
  const caja=(m,r,f)=>{g.beginPath();g.roundRect(m,m,300-2*m,164-2*m,r);g.fillStyle=f;g.fill()};caja(0,16,'#2b0a10');caja(6,11,a);caja(17,6,b);
  g.fillStyle=a;g.beginPath();g.arc(150,82,58,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(150,82,50,0,7);g.fill();
  g.fillStyle=o;g.textAlign='center';g.font=(t==='5'?64:50)+'px Compadres';g.fillText(t+'€',150,t==='5'?104:99);g.font='46px Compadres';g.fillText(t,52,62);g.fillText(t,248,138);
  g.fillStyle='#ffd23f';for(const[x0,y0]of[[250,42],[50,122]])for(let i=0;i<8;i++){g.beginPath();g.arc(x0+17*Math.cos(i*.785),y0+13*Math.sin(i*.785),3.4,0,7);g.fill()}return c}
const BILLETES=[['5','#7f9aa3','#cfdde0','#2c4a54'],['10','#d9586b','#f8cdd0','#8a0c20']];let monedas=[],billetes=[],dinero=[];
function mide(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;lz.width=W*d;lz.height=H*d;x.setTransform(d,0,0,d,0,0)}
function siembra(){let cuantas=Math.round(Math.min(130,Math.max(56,W*H/3700))),cols=Math.max(6,Math.round(W/58));bombo=[];if(cols%5===0)cols++;
  const nm=Math.max(16,Math.round(cuantas*.38)),nb=W>700?7:4,az=Math.random;
  dinero=[...Array.from({length:nm},(_,i)=>{const m=monedas[i%4],x0=()=>((i*.618%1)*.94+.03+(az()-.5)*.08)*W;return{m,r:(25+az()*8)*m.tam,x0,x:x0(),y:-40-((i*.382+.1)%1)*H*1.2,v:H*(.42+az()*.2),f:az()*7,g:2.5+az()*3,a:az()*.8-.4}}),
    ...Array.from({length:nb},(_,i)=>{const x0=()=>(.16+.68*((i+az()*.7)/nb))*W;return{b:billetes[i%2],x0,x:x0(),y:-60-i/nb*H*.9-az()*40,v:H*(.15+az()*.05),f:az()*7,g:1.3+az()*.5,a:0}})];
 
  // z: 0 lejos (pequeñas y lentas), 1 cerca (grandes y rápidas)
  bolas=Array.from({length:cuantas},(_,i)=>{const z=i/cuantas,rad=18+z*20,c=i*5%cols,x0=()=>(c+.1+Math.random()*.8)*W/cols;return{r:rad,x0,x:x0(),y:-rad-(i*.618%1)*H*1.12,v:H*(.34+z*.3+Math.random()*.08),f:Math.random()*7,g:1+Math.random()*1.5,n:saca()}})}
function llueve(dt){x.clearRect(0,0,W,H);for(const b of bolas){b.y+=b.v*dt;b.f+=b.g*dt;if(b.y>H+b.r){b.y=-b.r-Math.random()*60;b.x=b.x0();b.n=saca()}
  if(b.y<-b.r)continue;x.save();x.translate(b.x,b.y);x.rotate(Math.sin(b.f)*.45);x.drawImage(dibujos[b.n],-b.r,-b.r,b.r*2,b.r*2);x.restore()}
  for(const d of dinero){d.y+=d.v*dt;d.f+=d.g*dt;if(d.y>H+60){d.y=-60-Math.random()*H*.3;d.x=d.x0()}if(d.y<-60)continue;x.save();
    if(d.m){const k=Math.cos(d.f),e=Math.max(.13,Math.abs(k));x.translate(d.x,d.y);x.rotate(d.a);x.scale(e,1);x.drawImage(d.m.c,-d.r,-d.r,d.r*2,d.r*2)}
    else{x.translate(d.x+Math.sin(d.f)*30,d.y+Math.cos(d.f*2)*6);x.rotate(Math.cos(d.f)*.32);x.scale(1,.72+.28*Math.cos(d.f*1.7));x.drawImage(d.b,-64,-35,128,70)}
    x.restore()}}
const ESPERA=1.9;letras();
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return pon(4.6);
for(let n=1;n<=90;n++)dibujos[n]=dibuja(n);monedas=MONEDAS.map(moneda);billetes=BILLETES.map(billete);addEventListener('resize',mide);
let ini=null,antes=0;mide();siembra();pon(0);
const paso=h=>{if(fuera)return removeEventListener('resize',mide);ini??=h;const t=(h-ini)/1000;
  llueve(Math.min(.05,t-antes));antes=t;raiz.querySelector('i').style.opacity=.8*q(ESPERA-.5,ESPERA+.6,t);pon(Math.min(Math.max(0,t-ESPERA),4.6));requestAnimationFrame(paso)};
requestAnimationFrame(paso)}

const antesDe=(ms,p)=>Promise.race([p,new Promise((_,mal)=>setTimeout(mal,ms,Error('tarda')))]);
const puede3D=()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;try{const g=document.createElement('canvas').getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return!!g}catch(e){return false}};
// Preparar el 3D ocupa al móvil: antes se mira si hay partida en marcha, que entonces no hace falta.
const seSabe=async()=>{const fin=Date.now()+2500;while(!fuera&&Date.now()<fin&&!(typeof Juego!=='undefined'&&Juego.datos)&&document.getElementById('entrada')?.hidden!==false)await new Promise(r=>setTimeout(r,60));if(jugando())quitar()};
const letra=new FontFace('Compadres','url(lilita-one.woff2)');
antesDe(4000,letra.load()).then(async()=>{document.fonts.add(letra);await seSabe();if(fuera)return;
  if(!puede3D())return plana();
  try{raiz.classList.add('tres');const sigue=()=>!fuera&&raiz.dataset.modo!=='plana',alFallar=()=>{raiz.classList.remove('tres');plana()};
    const hecha=await antesDe(9000,import('./tres/compadres.js').then(m=>m.montar({caja:raiz,boton,sigue,alFallar})));
    if(!hecha)return;escena=hecha;if(fuera)escena.parar();else raiz.dataset.modo??='3d'}
  catch(e){raiz.classList.remove('tres');plana()}
}).catch(()=>{}); // sin la letra queda el botón, que es lo que importa
})();

// ===== FIN DEL ARCHIVO web/presentacion.js =====
