// Distracción «saco»: un saco cruza a saltitos. A mitad se para, se abre y asoma un viejísimo con la barba hasta el suelo;
// mira a los lados, estornuda y del estornudo se vuelve a meter. Lo carga distracciones.js.
'use strict';
{
// SALTO: lo que avanza en cada uno. T: lo que dura; VUELO, la parte que va por el aire. PAUSA: el rato que se asoma.
const SALTO=98,T=.56,VUELO=.7,PAUSA=4.5,INICIO=-140,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const entre=(d,a,b)=>suave((d-a)/(b-a)),B='#2b0a10',PIEL='#f3bf9b',TELA='#d9a866',TELA2='#b57f3f',CANAS='#f7f5ef';
function viejo(mira,ojos,estornuda){ // la cabeza, de frente; la barba va aparte, por fuera del saco
  const g=mira*9;
  return`<path d="M-64 96 Q-62 40 -24 34 L24 34 Q62 40 64 96Z" fill="#8a6fd1" stroke="${B}" stroke-width="5"/>
 <path d="M-36 -14 Q-62 -20 -58 4 Q-66 22 -38 26Z M36 -14 Q62 -20 58 4 Q66 22 38 26Z" fill="${CANAS}" stroke="${B}" stroke-width="4.5"/>
 <ellipse cx="${f(-39-g*.3)}" cy="6" rx="9" ry="13" fill="${PIEL}" stroke="${B}" stroke-width="4"/><ellipse cx="${f(39-g*.3)}" cy="6" rx="9" ry="13" fill="${PIEL}" stroke="${B}" stroke-width="4"/>
 <path d="M-38 6 Q-42 -46 0 -48 Q42 -46 38 6 Q38 40 0 44 Q-38 40 -38 6Z" fill="${PIEL}" stroke="${B}" stroke-width="5"/>
 <path d="M${f(-16+g*.6)} -33 q16 -6 32 0 M${f(-13+g*.6)} -24 q13 -5 26 0" stroke="#c98a66" stroke-width="3"/><path d="M-6 -48 q-10 -14 2 -20 M2 -48 q4 -14 14 -14" stroke="${B}" stroke-width="7"/><path d="M-6 -48 q-10 -14 2 -20 M2 -48 q4 -14 14 -14" stroke="${CANAS}" stroke-width="3"/>
 <g transform="translate(${f(g)} 0)">${[-15,15].map(k=>ojos<.35?`<path d="M${k-10} 0 q10 ${estornuda?-9:7} 20 0" stroke="${B}" stroke-width="4.5"/>`:`<ellipse cx="${k}" cy="-1" rx="11" ry="${f(11*ojos)}" fill="#fff" stroke="${B}" stroke-width="4"/><circle cx="${f(k+mira*5)}" cy="0" r="4" fill="${B}"/>`).join('')}
 ${['M-31 -13 Q-18 -27 -3 -14','M31 -13 Q18 -27 3 -14'].map(d=>`<path d="${d}" stroke="${B}" stroke-width="15"/><path d="${d}" stroke="${CANAS}" stroke-width="9"/>`).join('')}</g>`}
function barba(yCara,yFin,g,onda){ // de la cara hasta donde llegue; la punta se mece
  const w=yFin-yCara,a=9*Math.sin(onda),p=k=>f(yCara+w*k);
  return`<path d="M${f(-36+g*.4)} ${f(yCara-10)} Q${f(-46)} ${p(.35)} ${f(-36+a*.4)} ${p(.6)} Q${f(-32+a)} ${p(.85)} ${f(a*1.5-6)} ${p(1)} Q${f(4+a)} ${p(.9)} ${f(14+a*1.4)} ${p(.96)} Q${f(36+a)} ${p(.8)} ${f(38+a*.4)} ${p(.55)} Q46 ${p(.3)} ${f(36+g*.4)} ${f(yCara-10)} Q${f(g)} ${f(yCara+4)} ${f(-36+g*.4)} ${f(yCara-10)}Z" fill="${CANAS}" stroke="${B}" stroke-width="5"/>
 <path d="M-18 ${p(.2)} Q-24 ${p(.5)} ${f(-14+a*.8)} ${p(.78)} M4 ${p(.24)} Q-2 ${p(.55)} ${f(6+a)} ${p(.84)} M24 ${p(.2)} Q26 ${p(.45)} ${f(22+a*.7)} ${p(.7)}" stroke="#bdb6a8" stroke-width="4"/>`}
Distracciones.dibujos.saco=(t,ancho)=>{
  const nPara=Math.round((ancho/2-INICIO)/SALTO),tPara=nPara*T,d=t-tPara,para=d>=0&&d<PAUSA,ts=d<0?t:para?tPara:t-PAUSA;
  const n=para?nPara:Math.floor(ts/T),q=para?0:ts/T-n,w=q/VUELO,vuela=!para&&w<1;
  const x=INICIO+SALTO*(n+(vuela?suave(w)*.35+w*.65:para?0:1)),y=vuela?-62*4*w*(1-w):0;
  // Se aplasta al caer y se estira al subir; parado, se menea antes de abrirse.
  const s=para?Math.exp(-d*7)*Math.cos(d*22)*.8:vuela?-.5*Math.sin(Math.PI*w):Math.sin(Math.PI*(w-1)/(1/VUELO-1)),menea=para?Math.sin(d*30)*5*lim(d*5)*lim((.75-d)*5)+Math.sin(d*34)*4*lim((d-3.45)*8)*lim((4-d)*4):0,gira=(vuela?6*Math.cos(Math.PI*w):0)+menea;
  const abre=para?entre(d,.6,.9)*(1-entre(d,3.32,3.5)):0,sube=para?entre(d,.8,1.25)*(1-entre(d,3.2,3.36)):0,cuelga=para?entre(d,1.15,1.6)*(1-entre(d,3.18,3.34)):0;
  const mira=para?-entre(d,1.6,1.8)+2*entre(d,2.1,2.35)-entre(d,2.65,2.8):0,coge=para?entre(d,2.75,3.05)*(1-entre(d,3.08,3.16)):0,ya=d>3.08&&para;
  const ojos=ya?0:para?(1-.95*Math.max(0,1-Math.abs(d-1.98)*14))*(1-.9*coge):1;
  const hw=22+44*abre,boca=-158+10*abre,alto=36*(1-abre),cy=boca+62-138*sube-9*coge+(ya?16:0);
  const saco=`M${f(-hw)} ${f(boca)} Q${f(-60-24*abre)} ${f(boca+26)} -86 -88 Q-104 -20 -78 -4 Q0 8 78 -4 Q104 -20 86 -88 Q${f(60+24*abre)} ${f(boca+26)} ${f(hw)} ${f(boca)} Q0 ${f(boca+18*abre)} ${f(-hw)} ${f(boca)}Z`;
  const polvo=(e,X,Y,r)=>e>0&&e<1?[-2,-1,0,1,2].map(k=>`<circle cx="${f(X+k*(24+46*e))}" cy="${f(Y-26*e-(k%2?0:18*e))}" r="${f(r*(.55+e))}" fill="#fff" opacity="${f(.8*(1-e))}"/>`).join(''):'';
  const cae=vuela?(n>0?w*VUELO+1-VUELO:1):para?d/T:q-VUELO;
  const grito=d>3.08&&d<4.3?(e=>`<g transform="translate(${f(x)} ${f(-262-16*e)}) rotate(-6) scale(${f(.6+.4*lim(e*7))})"><text font-size="62" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim((1.22-e)*4))}">¡Achís!</text></g>`)(d-3.08):'';
  return{fin:x-140>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="${f(x)}" cy="0" rx="${f(94+y*.45)}" ry="9" fill="#000" opacity=".3"/>${cae<.5?polvo(cae/.5+.001,x,-8,9):''}
 <g transform="translate(${f(x)} ${f(y)}) scale(${(1+.09*s).toFixed(3)} ${(1-.12*s).toFixed(3)}) rotate(${f(gira)})">
 ${abre>.02?`<ellipse cx="0" cy="${f(boca)}" rx="${f(hw)}" ry="${f(17*abre)}" fill="#4a2410" stroke="${B}" stroke-width="5"/>`:`<path d="M-20 ${f(boca)} Q-34 -178 -46 -192 Q-34 -204 -22 -194 Q-10 -210 2 -196 Q16 -208 24 -194 Q40 -202 46 -188 Q32 -176 20 ${f(boca)}Z" fill="${TELA}" stroke="${B}" stroke-width="5"/><path d="M-10 -164 L-20 -186 M3 -164 L4 -188 M12 -164 L25 -184" stroke="${TELA2}" stroke-width="4"/>`}
 ${sube>.01?`<clipPath id="saco-boca"><path d="M-200 -420 L200 -420 L200 ${f(boca)} L${f(hw)} ${f(boca)} Q0 ${f(boca+34*abre)} ${f(-hw)} ${f(boca)} L-200 ${f(boca)}Z"/></clipPath><g clip-path="url(#saco-boca)"><g transform="translate(0 ${f(cy)}) rotate(${f(mira*5-coge*3)})">${viejo(mira,ojos,ya)}</g></g>`:''}
 <path d="${saco}" fill="${TELA}" stroke="${B}" stroke-width="6"/><path d="M-74 -20 Q0 -4 74 -20" stroke="${TELA2}" stroke-width="7"/><path d="M-76 -78 Q-68 -108 -48 -124 M70 -70 Q66 -96 54 -112" stroke="#f0cd96" stroke-width="6"/>
 <path d="M34 -84 L70 -78 L64 -42 L30 -48Z" fill="#4a90d9" stroke="${B}" stroke-width="4"/><path d="M40 -90 l-1 11 M56 -87 l-1 11 M34 -42 l1 -11 M52 -38 l1 -11 M25 -70 l11 2 M75 -58 l-11 -2" stroke="${B}" stroke-width="3"/>
 <path d="M-66 -52 l12 9 M-54 -56 l-12 17 M-46 -30 l9 7" stroke="${TELA2}" stroke-width="4"/>
 ${abre>.02?`<path d="M${f(-hw)} ${f(boca)} Q0 ${f(boca+34*abre)} ${f(hw)} ${f(boca)}" stroke="${B}" stroke-width="${f(12+8*abre)}"/><path d="M${f(-hw)} ${f(boca)} Q0 ${f(boca+34*abre)} ${f(hw)} ${f(boca)}" stroke="#e9c084" stroke-width="${f(4+7*abre)}"/>`
   :`<path d="M-23 -156 Q0 -146 23 -156" stroke="${B}" stroke-width="17"/><path d="M-23 -156 Q0 -146 23 -156" stroke="#fff3d6" stroke-width="9"/><path d="M14 -150 Q30 ${f(-138+y*.12)} 26 ${f(-120+y*.2)} M10 -150 Q14 ${f(-134+y*.1)} 6 ${f(-122+y*.2)}" stroke="${B}" stroke-width="10"/><path d="M14 -150 Q30 ${f(-138+y*.12)} 26 ${f(-120+y*.2)} M10 -150 Q14 ${f(-134+y*.1)} 6 ${f(-122+y*.2)}" stroke="#fff3d6" stroke-width="4"/>`}
 ${sube>.55?`<g opacity="${f(lim((sube-.55)*8))}">${barba(cy+30,boca+24+(118*cuelga),mira*9,t*4+mira)}<g transform="translate(${f(mira*9)} ${f(cy)})">${coge>.05||ya?`<ellipse cx="0" cy="34" rx="${f(8+7*(ya?1:coge))}" ry="${f(6+9*(ya?1:coge))}" fill="${B}"/>`:''}<path d="M0 19 Q-14 10 -34 24 Q-44 34 -52 24 Q-46 46 -26 42 Q-8 40 0 28 Q8 40 26 42 Q46 46 52 24 Q44 34 34 24 Q14 10 0 19Z" fill="#fff" stroke="${B}" stroke-width="4.5"/><ellipse cx="0" cy="12" rx="13" ry="11" fill="#ea9a80" stroke="${B}" stroke-width="4"/></g>
 ${[-1,1].map(k=>`<g transform="translate(${f(k*(hw-13))} ${f(boca+9)})"><rect x="-13" y="-13" width="26" height="24" rx="11" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/><path d="M-4 -2 l0 10 M5 -2 l0 10" stroke="${B}" stroke-width="3"/></g>`).join('')}</g>`:''}
 </g>${para?polvo((d-.78)/.6,x,boca-20,8)+polvo((d-3.1)/.8,x,-190,20):''}${grito}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/saco.js =====
