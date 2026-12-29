// Distracción «huevos»: cinco huevos cruzan en fila, muy formales. El último tropieza, se casca y sale un pollito que los
// adelanta a todos. Lo carga distracciones.js.
'use strict';
{
// ANDAR: lo que avanzan por segundo. HUECO: lo que hay de uno a otro. NACE y CORRE: cuándo sale el pollito y cuándo echa a correr.
const ANDAR=165,HUECO=106,NACE=1.25,CORRE=2.55,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),entre=(d,a,b)=>suave((d-a)/(b-a)),B='#2b0a10',ORO='#ffd23f';
const HUEVO='M0 -132 Q38 -128 47 -72 Q52 -22 0 -20 Q-52 -22 -47 -72 Q-38 -128 0 -132Z',COLOR=[['#fff8ea','#5f8fe6'],['#f0c08e','#e33d5c'],['#fff8ea','#6cc08b'],['#f0c08e','#8a6fd1'],['#fff8ea','#ff7eb0']];
const zapato=(x,y,a=0)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M-11 0 L-10 -13 Q2 -18 8 -10 Q23 -10 24 0Z" fill="#6a4a3a" stroke="${B}" stroke-width="4.5"/></g>`;
const pata=(hx,x,y,a)=>`<path d="M${hx} -26 L${f(x)} ${f(y-10)}" stroke="${B}" stroke-width="12"/>${zapato(x,y,a)}`;
function huevo(i,{ph,anda,gesto,cae=0,gira=0}){ // gesto: 0, serio; 1, asombrado; 2, contento
  const [c,l]=COLOR[i],C=Math.cos(ph),s=Math.sin(ph),A=anda===2?30:17;
  return`${pata(-13,-13-(anda?A*C:0),anda?-12*Math.max(0,s):0,0)}${pata(13,13+(anda?A*C:0),anda?-12*Math.max(0,-s):0,0)}<g transform="translate(0 ${f(anda?-4*Math.abs(s):0)}) rotate(${f(cae+(anda?4*C:0))} 0 -20)"><path d="${HUEVO}" fill="${c}" stroke="${B}" stroke-width="5.5"/><path d="M-31 -70 Q-28 -100 -13 -114" stroke="#fff" stroke-width="8"/><g transform="scale(${gira?-1:1} 1)">
 ${[4,25].map(k=>gesto===1?`<circle cx="${k}" cy="-82" r="10" fill="#fff" stroke="${B}" stroke-width="4"/><circle cx="${k+2}" cy="-82" r="3.4" fill="${B}"/>`:gesto===2?`<path d="M${k-7} -80 q7 -10 14 0" stroke="${B}" stroke-width="4.5"/>`:`<ellipse cx="${k}" cy="-82" rx="7" ry="8.5" fill="#fff" stroke="${B}" stroke-width="4"/><circle cx="${k+2}" cy="-81" r="3.6" fill="${B}"/><path d="M${k-8} -96 h15" stroke="${B}" stroke-width="4.5"/>`).join('')}${gesto===1?`<ellipse cx="15" cy="-61" rx="6" ry="7" fill="${B}"/>`:gesto===2?`<path d="M5 -66 q10 11 20 0Z" fill="${B}" stroke="${B}" stroke-width="4"/>`:`<path d="M8 -62 h14" stroke="${B}" stroke-width="4.5"/>`}
 <path d="M12 -42 L-6 -51 L-6 -33Z M12 -42 L30 -51 L30 -33Z" fill="${l}" stroke="${B}" stroke-width="4"/><circle cx="12" cy="-42" r="4.5" fill="${l}" stroke="${B}" stroke-width="3.5"/></g></g>`}
function pollito(t,corre,asoma){
  const s=Math.sin(t*26),c=Math.cos(t*26),ala=corre?-26+24*Math.sin(t*40):14*Math.sin(t*22);
  return`${corre!==null?[[-10,1],[10,-1]].map(([x,k])=>`<path d="M${x} -26 L${f(x+(corre?24*c*k:0))} ${f(-3-(corre?20*Math.max(0,s*k):0))} l13 0 m-13 0 l-7 -5" stroke="${B}" stroke-width="11"/><path d="M${x} -26 L${f(x+(corre?24*c*k:0))} ${f(-3-(corre?20*Math.max(0,s*k):0))} l13 0 m-13 0 l-7 -5" stroke="#f08a4b" stroke-width="4.5"/>`).join(''):''}
 <g transform="translate(0 ${f(corre?-8*Math.abs(s):0)}) rotate(${corre?10:0} 0 -40)"><path d="M-36 -52 Q-54 -62 -56 -78 Q-40 -76 -30 -70Z" fill="${ORO}" stroke="${B}" stroke-width="5"/><path d="M0 -112 Q40 -112 40 -66 Q40 -20 0 -20 Q-40 -20 -40 -66 Q-40 -112 0 -112Z" fill="${ORO}" stroke="${B}" stroke-width="5.5"/><ellipse cx="6" cy="-40" rx="22" ry="14" fill="#ffe88f"/>
 ${[4,26].map(k=>`<circle cx="${k}" cy="-78" r="8" fill="${B}"/><circle cx="${k+2.5}" cy="-81" r="2.8" fill="#fff"/>`).join('')}<path d="M8 -68 L16 -58 L26 -68 Q17 -74 8 -68Z M10 -${f(62-3)} Q16 -${f(48-4*Math.sin(t*20))} 23 -59" fill="#f08a4b" stroke="${B}" stroke-width="4"/><circle cx="-8" cy="-64" r="6" fill="#ff7a5c" opacity=".7"/>
 <g transform="rotate(${f(ala)} -22 -62)"><path d="M-22 -66 Q-52 -60 -50 -40 Q-32 -34 -16 -48Z" fill="#ffbf2b" stroke="${B}" stroke-width="4.5"/></g><path d="M-37 -88 Q-34 -134 4 -138 Q40 -134 42 -88 L30 -98 L20 -84 L8 -98 L-4 -84 L-16 -98 L-26 -84Z" fill="#fff8ea" stroke="${B}" stroke-width="5"/><path d="M-20 -108 Q-14 -124 2 -127" stroke="#fff" stroke-width="6"/></g>`}
Distracciones.dibujos.huevos=(t,ancho)=>{
  const xt=Math.max(ancho*.36,150),v=Math.max(ANDAR,(xt+70+4*HUECO)/5.5),t1=(xt+70+4*HUECO)/v,d=t-t1,r=d-CORRE,V=Math.max(540,ancho/2),xp=xt+44+(r>0?V*r*lim(r*2.5):0);
  const cola=i=>{ // los cuatro de delante: se paran al oír el golpe y luego salen detrás del pollito
    const X=xt+(4-i)*HUECO,sale=r-.35-(4-i)*.07,x=d<.15?X+v*Math.min(d,.15):X+v*.15+(sale>0?310*sale*lim(sale*2.5):0),corre=sale>0;return{x,corre,svg:`<ellipse cx="${f(x)}" cy="0" rx="36" ry="7" fill="#000" opacity=".3"/><g transform="translate(${f(x)} ${f(!corre&&d>.15&&d<.5?-18*Math.sin(Math.PI*(d-.15)/.35):0)})">${huevo(i,{ph:(d<.15?t*v:sale*620)/70*Math.PI*2+i*.4,anda:corre?2:d<.15?1:0,gesto:corre?2:d<.2?0:1,gira:d>.2&&(xp<x||r<0)&&!corre?1:0})}</g>`}};
  const fila=[0,1,2,3].map(cola);
  // El último: tropieza con una piedra, cae rodando y se casca.
  const cae=d>0,k=lim(d/.45),rota=d>.45,parte=entre(d,NACE,NACE+.18),menea=rota&&d<NACE?5*Math.sin(d*46):0,xh=cae?xt+44*suave(k):xt+v*d;
  const grieta=`M-47 -74 L-31 -62 L-17 -80 L-2 -62 L13 -80 L28 -63 L47 -76`,media=(arr)=>`<clipPath id="huevos-${arr?'a':'b'}"><path d="${arr?`${grieta} L80 -200 L-80 -200Z`:`${grieta} L80 40 L-80 40Z`}"/></clipPath><g clip-path="url(#huevos-${arr?'a':'b'})"><path d="${HUEVO}" fill="${COLOR[4][0]}" stroke="${B}" stroke-width="5.5"/></g><path d="${grieta}" stroke="${B}" stroke-width="4.5"/>`;
  let ultimo;
  if(!cae)ultimo=huevo(4,{ph:t*v/52*Math.PI*2,anda:1,gesto:0});
  else if(!rota)ultimo=`<g transform="translate(0 ${f(-62*Math.sin(Math.PI*k))}) rotate(${f(360*k)} 0 -66)">${huevo(4,{ph:t*30,anda:1,gesto:1})}</g>`;
  else ultimo=`<g transform="translate(0 20) rotate(${f(menea)} 0 -20)">${d>NACE&&r<0?`<g transform="translate(0 ${f(-6-30*entre(d,NACE,NACE+.3)-7*Math.abs(Math.sin((d-NACE)*8)))})">${pollito(t,null)}</g>`:''}${media(0)}${parte<.05?media(1):''}${d<NACE?`<path d="${`M-8 -128 L4 -108 L-8 -94 L5 -76`}" stroke="${B}" stroke-width="4.5" opacity="${f(lim((d-.6)*6))}"/>`:''}</g>`;
  const letra=(X,Y,s,n,o,g)=>`<g transform="translate(${f(X)} ${f(Y)}) rotate(${g})"><text font-size="${n}" font-weight="800" text-anchor="middle" fill="${ORO}" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim(o))}">${s}</text></g>`;
  const polvo=r>0?[0,1,2,3].map(k=>{const u=(r*3+k/4)%1;return`<circle cx="${f(xp-30-80*u)}" cy="${f(-8-22*u)}" r="${f(6+11*u)}" fill="#fff" opacity="${f(.7*(1-u))}"/>`}).join(''):'';
  const queda=lim((ancho+120-fila[3].x)/140);
  return{fin:r>0&&fila[3].x-80>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M${f(xt+16)} 2 Q${f(xt+18)} -17 ${f(xt+34)} -17 Q${f(xt+52)} -15 ${f(xt+52)} 2Z" fill="#a7a1b3" stroke="${B}" stroke-width="5" opacity="${f(suave(t/.3)*(r>0?queda:1))}"/>${[3,2,1,0].map(i=>fila[i].svg).join('')}
 <g opacity="${f(r>0?queda:1)}"><ellipse cx="${f(xh)}" cy="0" rx="38" ry="7" fill="#000" opacity=".3"/><g transform="translate(${f(xh)} 0)">${ultimo}</g></g>${polvo}${r>0?`<g transform="translate(${f(xp)} ${f(r<.25?-70*Math.sin(Math.PI*r/.25):0)})">${pollito(t,1)}</g>`:''}
 ${d>.4&&d<1.2?letra(xt+20,-196,'¡CRAC!',56,Math.min((d-.4)*9,(1.2-d)*4),-6):''}${d>NACE+.2&&r<.1?letra(xt+50,-222-6*Math.sin(t*12),'¡Pío!',48,Math.min((d-NACE-.2)*7,(.1-r)*5),6):''}${r>.15?letra(Math.min(xp,ancho-110),-196,'¡Pío, pío!',42,Math.min((r-.15)*7,(ancho+160-xp)/90),-4):''}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/huevos.js =====
