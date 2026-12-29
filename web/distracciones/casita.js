// Distracción «casita»: sale la casita del gato, unos ojos espían desde dentro, pasa un ratón y el gato sale detrás.
// Lo carga distracciones.js.
'use strict';
{
const f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),rebota=x=>x<=0?0:x>=1?1:1-Math.exp(-6*x)*Math.cos(11*x);
const B='#2b0a10',NARANJA='#f2953b',RAYA='#c9651a',CREMA='#ffe9cf';
// Cuándo pasa cada cosa, en segundos.
const RATON=1.15,PARA=1.95,ASOMA=2.05,HUYE=3.45,SALTA=3.6,BAJA=4.75,VR=640,VG=760;
function casa(){
  return`<path d="M-118 0 L-118 -150 L0 -238 L118 -150 L118 0Z" fill="#f6d28b" stroke="${B}" stroke-width="6"/><path d="M-114 -36 L114 -36 M-114 -74 L114 -74 M-114 -112 L114 -112 M-96 -150 L96 -150 M-60 -188 L60 -188" stroke="#cf9d4b" stroke-width="4"/>
 <path d="M-62 0 L-62 -82 Q-62 -142 0 -142 Q62 -142 62 -82 L62 0Z" fill="#241016" stroke="${B}" stroke-width="6"/><path d="M-62 0 L-62 -82 Q-62 -142 0 -142 Q62 -142 62 -82 L62 0" stroke="#8a4f23" stroke-width="8" fill="none"/>`}
const tejado=()=>`<path d="M-142 -132 L0 -244 L142 -132" stroke="${B}" stroke-width="40" fill="none"/><path d="M-142 -132 L0 -244 L142 -132" stroke="#3f7fd0" stroke-width="28" fill="none"/><path d="M-134 -144 L0 -250 L134 -144" stroke="#7fb2ee" stroke-width="6" fill="none"/>
 <path d="M-32 -176 Q-14 -196 10 -182 L28 -194 L26 -164 L10 -174 Q-14 -160 -32 -176Z" fill="#fff" stroke="${B}" stroke-width="4"/><circle cx="-17" cy="-179" r="3" fill="${B}"/>`;
const pupila=(x,y,mx,ancha)=>`<ellipse cx="${f(x+mx)}" cy="${y}" rx="${ancha}" ry="11" fill="${B}"/><circle cx="${f(x+mx+2)}" cy="${y-5}" r="2.5" fill="#fff"/>`;
const ojos=(mx,abre,ancha=5)=>[-20,20].map(x=>`<g transform="translate(0 -12) scale(1 ${f(Math.max(.08,abre)*100)/100}) translate(0 12)"><ellipse cx="${x}" cy="-12" rx="14" ry="14" fill="#c8f04a" stroke="${B}" stroke-width="4"/>${pupila(x,-12,mx,ancha)}</g>`).join('');
const cabeza=(mx,abre,maulla,ancha)=>`<path d="M-46 -24 L-50 -76 L-16 -54Z M46 -24 L50 -76 L16 -54Z" fill="${NARANJA}" stroke="${B}" stroke-width="5"/><path d="M-41 -40 L-43 -62 L-27 -52Z M41 -40 L43 -62 L27 -52Z" fill="#f7b7a3"/>
 <path d="M0 -58 Q56 -56 56 -8 Q54 36 0 38 Q-54 36 -56 -8 Q-56 -56 0 -58Z" fill="${NARANJA}" stroke="${B}" stroke-width="5"/><path d="M0 -54 L0 -36 M-13 -52 L-10 -38 M13 -52 L10 -38 M-54 0 L-38 2 M-52 13 L-38 11 M54 0 L38 2 M52 13 L38 11" stroke="${RAYA}" stroke-width="6"/>
 <ellipse cx="0" cy="18" rx="25" ry="17" fill="${CREMA}"/>${ojos(mx,abre,ancha)}<path d="M-7 6 L7 6 L0 14Z" fill="#e8788a" stroke="${B}" stroke-width="2.5"/>
 ${maulla>.1?`<path d="M-10 20 Q0 16 10 20 Q8 ${f(22+16*maulla)} 0 ${f(23+16*maulla)} Q-8 ${f(22+16*maulla)} -10 20Z" fill="#8c1f2f" stroke="${B}" stroke-width="3.5"/>`:`<path d="M-12 20 Q-6 26 0 17 Q6 26 12 20" stroke="${B}" stroke-width="3.5" fill="none"/>`}
 <path d="M-26 14 L-66 6 M-26 20 L-66 24 M26 14 L66 6 M26 20 L66 24" stroke="#fff" stroke-width="3"/>`;
const garra=(x,y)=>`<path d="M${x-15} ${f(y+9)} Q${x-17} ${f(y-13)} ${x} ${f(y-13)} Q${x+17} ${f(y-13)} ${x+15} ${f(y+9)} Q${x} ${f(y+15)} ${x-15} ${f(y+9)}Z" fill="${CREMA}" stroke="${B}" stroke-width="4.5"/><path d="M${x-5} ${f(y+9)} l0 -8 M${x+5} ${f(y+9)} l0 -8" stroke="${B}" stroke-width="3"/>`;
// El gato de lado, al galope. «a»: por dónde va la zancada.
function corriendo(a){
  const e=Math.sin(a),pata=(cx,cy,ang,c,atras)=>{const r=ang*Math.PI/180,kx=cx+Math.sin(r)*30,ky=cy+Math.cos(r)*30,r2=r+(atras?-.5:.45)*(1-Math.abs(e)*.7),px=kx+Math.sin(r2)*32,py=ky+Math.cos(r2)*32,d=`M${f(cx)} ${f(cy)} L${f(kx)} ${f(ky)} L${f(px)} ${f(py)} l9 1`;return`<path d="${d}" stroke="${B}" stroke-width="26"/><path d="${d}" stroke="${c}" stroke-width="17"/>`};
  const y=-74-12*Math.cos(a),l=1+.14*e;
  return`<g transform="translate(0 ${f(y)}) rotate(${f(-5*Math.cos(a))})"><path d="M${f(-72*l)} -14 Q-120 -20 -138 ${f(-40+16*Math.sin(a+1))} Q-150 -62 -172 ${f(-56+20*Math.sin(a+.4))}" stroke="${B}" stroke-width="25"/><path d="M${f(-72*l)} -14 Q-120 -20 -138 ${f(-40+16*Math.sin(a+1))} Q-150 -62 -172 ${f(-56+20*Math.sin(a+.4))}" stroke="${NARANJA}" stroke-width="16"/>
 ${pata(-54*l+10,8,-52*e+8,RAYA,1)}${pata(58*l+8,8,52*e-4,RAYA,0)}
 <path d="M${f(-84*l)} -8 Q${f(-80*l)} -40 ${f(-30*l)} ${f(-36+8*e)} Q${f(30*l)} ${f(-38+8*e)} ${f(74*l)} -40 Q${f(98*l)} -14 ${f(76*l)} 14 Q0 ${f(20+6*e)} ${f(-62*l)} 20 Q${f(-86*l)} 14 ${f(-84*l)} -8Z" fill="${NARANJA}" stroke="${B}" stroke-width="5"/><path d="M${f(-50*l)} -34 l-4 20 M${f(-24*l)} ${f(-34+7*e)} l-3 20 M${f(4*l)} ${f(-34+7*e)} l-2 20 M${f(32*l)} -35 l0 18" stroke="${RAYA}" stroke-width="7"/><path d="M${f(-50*l)} 14 Q0 ${f(14+6*e)} ${f(66*l)} 9" stroke="${CREMA}" stroke-width="9"/>
 ${pata(-60*l,10,-52*e-6,NARANJA,1)}${pata(52*l,10,52*e+12,NARANJA,0)}
 <g transform="translate(${f(96*l)} -42) scale(.86) rotate(6)">${cabeza(8,1,.7,8)}</g></g>`}
function raton(a,corre,tiembla,bigote){
  const p=[-16,-6,12,20].map((x,i)=>{const s=corre?12*Math.sin(a+i*1.7):0;return`M${x} -12 L${f(x+s)} ${f(-2-(corre?5*Math.max(0,Math.cos(a+i*1.7)):0))}`}).join(' ');
  return`<g transform="translate(${f(tiembla)} ${f(corre?-3*Math.abs(Math.sin(a)):0)})"><path d="M-34 -16 Q-62 -8 -72 ${f(-26+7*Math.sin(a*.6))} T-104 ${f(-20+9*Math.sin(a*.6+1))}" stroke="${B}" stroke-width="8"/><path d="M-34 -16 Q-62 -8 -72 ${f(-26+7*Math.sin(a*.6))} T-104 ${f(-20+9*Math.sin(a*.6+1))}" stroke="#f0a3a8" stroke-width="4"/>
 <path d="${p}" stroke="${B}" stroke-width="7"/><path d="M-38 -12 Q-40 -46 0 -46 Q26 -46 50 -20 Q52 -10 38 -8 L-30 -7 Q-38 -7 -38 -12Z" fill="#b9bcc8" stroke="${B}" stroke-width="4.5"/><circle cx="8" cy="-48" r="15" fill="#b9bcc8" stroke="${B}" stroke-width="4.5"/><circle cx="8" cy="-48" r="8" fill="#f0a3a8"/>
 <circle cx="29" cy="-28" r="${bigote?7:4.5}" fill="${bigote?'#fff':B}" stroke="${B}" stroke-width="2.5"/>${bigote?`<circle cx="29" cy="-28" r="2.5" fill="${B}"/>`:''}<circle cx="51" cy="-18" r="5" fill="#e8788a" stroke="${B}" stroke-width="2.5"/><path d="M42 -14 l14 5 M40 -11 l10 9" stroke="${B}" stroke-width="2"/></g>`}
Distracciones.dibujos.casita=(t,ancho)=>{
  const c=Math.max(150,ancho*.37),quieto=c+215,llega=RATON+(PARA-RATON);
  const sale=rebota(t/.75),baja=t>BAJA?Math.pow((t-BAJA)/.35,2):0,y=280*(1-sale)+300*baja,mece=t>SALTA?5*Math.exp(-(t-SALTA)*4)*Math.cos((t-SALTA)*24):0;
  const xr=t<llega?-90+(quieto+90)*lim((t-RATON)/(PARA-RATON)):t<HUYE?quieto:quieto+VR*(t-HUYE),corre=t<llega||t>HUYE,visto=t>HUYE-.38;
  const mira=t<RATON?6*Math.sin(t*4.2):lim((xr-c)/16,-7,7),guina=[.95,2.75].some(b=>t>b&&t<b+.13),asoma=suave((t-ASOMA)/.75),maulla=Math.max(0,Math.sin(Math.PI*lim((t-2.95)/.5)));
  const fuera=t>SALTA,xg=c+20+VG*(t-SALTA),salto=fuera?-85*Math.sin(Math.PI*lim((t-SALTA)/.42)):0,culo=t>3.15&&!fuera?4*Math.sin(t*38):0;
  const gato=fuera?'':t<ASOMA?t>.6?`<g transform="translate(0 -62)">${ojos(mira,guina?0:lim((t-.6)/.15),7)}</g>`:'':`<g transform="translate(${f(culo+22*asoma)} ${f(-62-6*asoma)}) scale(${(.82+.2*asoma).toFixed(3)})">${asoma>.05?cabeza(mira,guina?0:1,maulla,9):ojos(mira,1,7)}</g>${asoma>.4?garra(-22,-8)+garra(62,-8):''}`;
  const bocado=maulla>.05?`<g transform="translate(${f(c-70)} -300) scale(${lim(maulla*2.2).toFixed(2)}) rotate(-7)"><path d="M-86 -34 Q-86 -58 -50 -58 L62 -58 Q92 -58 92 -30 Q92 0 60 0 L26 0 L40 26 L-2 0 L-50 0 Q-86 0 -86 -34Z" fill="#fff" stroke="${B}" stroke-width="5"/><text x="2" y="-15" text-anchor="middle" font-size="42" font-weight="800" fill="${B}">¡Miau!</text></g>`:'';
  const alarma=visto&&t<HUYE+.25?`<text x="${f(xr+8)}" y="-78" text-anchor="middle" font-size="62" font-weight="800" fill="#ffd23f" stroke="${B}" stroke-width="9" paint-order="stroke">!</text>`:'';
  return{fin:t>BAJA+.4&&xg-260>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><g transform="translate(${f(c)} ${f(y)}) rotate(${f(mece)})"><ellipse cx="0" cy="2" rx="135" ry="9" fill="#000" opacity=".28"/>${casa()}${tejado()}${gato}</g>${bocado}
 ${t>RATON?`<g transform="translate(${f(xr)} 0)"><ellipse cx="0" cy="0" rx="42" ry="5" fill="#000" opacity=".28"/>${raton(t*42,corre,visto&&!corre?2.5*Math.sin(t*90):0,visto)}</g>`:''}${alarma}
 ${fuera?`<ellipse cx="${f(xg)}" cy="0" rx="${f(105+salto*.4)}" ry="8" fill="#000" opacity=".28"/><g transform="translate(${f(xg)} ${f(salto)})">${corriendo((t-SALTA)*17+1.2)}</g>`:''}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/casita.js =====
