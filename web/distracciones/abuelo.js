// Distracción «abuelo»: un anciano encorvado cruza muy despacito con su bastón. A mitad se para a coger aire y lo adelanta un caracol.
// Lo carga distracciones.js.
'use strict';
{
// PASO: lo que avanza en cada paso. RITMO: pasos por segundo. PAUSA: lo que descansa. INICIO: de dónde sale.
const PASO=46,RITMO=2.3,PAUSA=2.7,INICIO=-130,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const B='#2b0a10',PIEL='#f3bf9b',LANA='#5f9a6b',LANA2='#3f7350',PANA='#6f86b5',PANA2='#50658f',MADERA='#c98440';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
function pierna(cx,cy,x,y,c){ // de la cadera al pie, con la rodilla siempre un poco doblada
  const tx=x-6,ty=y-16;
  return trazo(`M${f(cx)} ${f(cy)} Q${f((cx+tx)/2+20)} ${f((cy+ty)/2-4)} ${f(tx)} ${f(ty)}`,c,27)
    +`<path d="M${f(x-24)} ${f(y-1)} L${f(x-24)} ${f(y-19)} Q${f(x-6)} ${f(y-30)} ${f(x+6)} ${f(y-20)} Q${f(x+34)} ${f(y-20)} ${f(x+34)} ${f(y-1)}Z" fill="#c9553d" stroke="${B}" stroke-width="5"/><path d="M${f(x-23)} ${f(y-19)} Q${f(x-6)} ${f(y-29)} ${f(x+7)} ${f(y-19)}" stroke="#fff3d6" stroke-width="7"/><path d="M${f(x+12)} ${f(y-17)} l0 14 M${f(x+22)} ${f(y-16)} l0 13" stroke="#f4d35e" stroke-width="3"/>`}
function caracol(x,t){
  const e=Math.sin(t*9),l=5*e;
  return`<g transform="translate(${f(x)} 4)"><path d="M-104 -14 l-34 0 M-98 -34 l-24 0 M-96 -54 l-34 0" stroke="#fff" stroke-width="5" opacity=".75"/>
 <path d="M${f(-72-l)} -3 Q-40 -20 -6 -20 Q26 -20 32 -46 Q36 -66 54 -62 Q74 -56 66 -32 Q60 -4 ${f(34+l)} -3Z" fill="#f4d35e" stroke="${B}" stroke-width="5"/>
 <path d="M48 -60 Q46 -78 ${f(42+2*e)} -88 M60 -58 Q66 -74 ${f(70+2*e)} -84" stroke="${B}" stroke-width="5"/>
 <circle cx="${f(42+2*e)}" cy="-91" r="8" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${f(70+2*e)}" cy="-87" r="8" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${f(45+2*e)}" cy="-91" r="3.2" fill="${B}"/><circle cx="${f(73+2*e)}" cy="-87" r="3.2" fill="${B}"/><path d="M50 -38 Q60 -34 65 -44" stroke="${B}" stroke-width="3.5"/>
 <g transform="rotate(${f(3*e)} -18 -20)"><circle cx="-20" cy="-46" r="35" fill="#e8743b" stroke="${B}" stroke-width="5"/><path d="M-20 -46 q8 -8 10 3 q-1 14 -16 12 q-18 -5 -12 -24 q9 -20 31 -11 q18 12 10 34" stroke="#8a3416" stroke-width="5"/></g></g>`}
Distracciones.dibujos.abuelo=(t,ancho)=>{
  // En las pantallas anchas aligera un poco, para no estar pasando toda la partida.
  const r=RITMO*Math.max(1,(ancho+260)/1300),nPara=2*Math.round((ancho/2-INICIO)/PASO/2),tPara=nPara/r,d=t-tPara,para=d>0&&d<PAUSA;
  const p=d<=0?r*t:para?nPara:nPara+r*(d-PAUSA),n=Math.floor(p),q=p-n,s=suave(q),par=n%2===0;
  // Un pie quieto y el otro arrastrándose hasta ponerse delante; el cuerpo, en medio de los dos.
  const x=INICIO+(n-.5+s)*PASO,mueve=INICIO+(n-1+2*s)*PASO-x,quieto=INICIO+n*PASO-x,alza=-7*Math.sin(Math.PI*s);
  const pie1=par?[mueve,alza]:[quieto,0],pie2=par?[quieto,0]:[mueve,alza];
  // El bastón, un golpe cada dos pasos.
  const m=Math.floor(p/2),cq=suave((p/2-m-.5)*2.4),tx=INICIO+(2*(m+cq)-.5)*PASO+78-x,ty=-16*Math.sin(Math.PI*cq);
  const reposo=suave(d/.35)*suave((PAUSA-d)/.35),sopla=para?Math.sin(d*7.5):0,tiembla=Math.sin(t*38);
  const baja=3*Math.sin(Math.PI*2*q)*(para?0:1)-5*reposo*sopla,cabeza=8*reposo+3*sopla*reposo+2*Math.sin(p*Math.PI);
  const mx=88+tiembla*.8,my=-124+baja*.5;
  // El caracol lo alcanza mientras descansa.
  const xPara=INICIO+(nPara-.5)*PASO,cx=xPara+150*(d-1.15),ve=lim((cx-x-10)/60)*lim((x+520-cx)/80);
  const miraX=3+3*ve,miraY=ve?2.5:1.5;
  const uf=para&&d>.15&&d<1.5?`<text x="${f(x+118)}" y="${f(-262-24*d)}" font-size="50" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="9" paint-order="stroke" opacity="${f(lim((1.5-d)*4))}">¡Uf!</text>`:'';
  const vaho=para?[0,1].map(k=>{const e=(d*1.15+k*.5)%1;return`<circle cx="${f(x+134+52*e)}" cy="${f(-172-14*e+k*6)}" r="${f(6+12*e)}" fill="#fff" opacity="${f(.75*(1-e)*reposo)}"/>`}).join(''):'';
  return{fin:x-130>ancho&&cx-150>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="${f(x+12)}" cy="0" rx="88" ry="9" fill="#000" opacity=".3"/>
 <g transform="translate(${f(x)} 0)">${pierna(-20,-96+baja,pie2[0]-4,pie2[1]-3,PANA2)}${pierna(-24,-94+baja,pie1[0]-4,pie1[1],PANA)}
 <g transform="translate(0 ${f(baja)})">
 <path d="M-54 -84 Q-78 -176 -34 -214 Q8 -240 54 -204 Q66 -182 48 -160 Q28 -134 18 -82 Q-18 -72 -54 -84Z" fill="${LANA}" stroke="${B}" stroke-width="5.5"/>
 <path d="M-53 -94 Q-18 -82 20 -92" stroke="${LANA2}" stroke-width="9"/><path d="M-60 -140 Q-54 -186 -22 -204" stroke="#8cc295" stroke-width="6"/>
 <path d="M46 -160 Q26 -132 17 -96" stroke="${LANA2}" stroke-width="7"/><circle cx="29" cy="-138" r="4.5" fill="#f4d35e" stroke="${B}" stroke-width="2"/><circle cx="19" cy="-114" r="4.5" fill="#f4d35e" stroke="${B}" stroke-width="2"/>
 <g transform="translate(70 -200) rotate(${f(12+cabeza)} -16 10)">
  <path d="M-26 34 Q-30 8 -20 -4 L18 8 L14 40Z" fill="#fff3d6" stroke="${B}" stroke-width="5"/>
  <path d="M-34 0 Q-36 -40 4 -42 Q38 -40 38 -8 Q40 26 14 34 Q-28 36 -34 0Z" fill="${PIEL}" stroke="${B}" stroke-width="5"/>
  <path d="M-35 -14 Q-50 -4 -42 10 Q-44 26 -26 26 Q-14 10 -20 -12Z" fill="#f7f5ef" stroke="${B}" stroke-width="4"/>
  <path d="M-10 -6 Q-28 -14 -28 4 Q-26 20 -12 14" fill="${PIEL}" stroke="${B}" stroke-width="4"/>
  <path d="M34 -10 Q62 0 54 14 Q46 22 32 12" fill="#ea9a80" stroke="${B}" stroke-width="4.5"/>
  <path d="M40 14 Q22 8 6 22 Q16 34 34 28 Q50 34 52 20Z" fill="#fff" stroke="${B}" stroke-width="4"/>
  ${para?`<ellipse cx="33" cy="${f(33)}" rx="${f(6+2*sopla)}" ry="${f(5+2.5*sopla)}" fill="${B}"/>`:''}
  <path d="M4 -10 L-14 -8" stroke="${B}" stroke-width="4"/><circle cx="17" cy="-9" r="13" fill="#fff" stroke="${B}" stroke-width="4"/><path d="M4 -13 Q17 ${f(-7-6*ve)} 30 -13 A13 13 0 0 0 4 -13Z" fill="${PIEL}" stroke="${B}" stroke-width="3"/><circle cx="${f(17+miraX)}" cy="${f(-7+miraY)}" r="4" fill="${B}"/>
  <path d="M4 ${f(-27-3*ve)} Q18 ${f(-34-5*ve)} 32 ${f(-25-3*ve)}" stroke="${B}" stroke-width="11"/><path d="M4 ${f(-27-3*ve)} Q18 ${f(-34-5*ve)} 32 ${f(-25-3*ve)}" stroke="#fff" stroke-width="6"/>
  <path d="M-44 -22 Q-46 -60 0 -62 Q40 -60 54 -34 Q30 -34 4 -34 Q-22 -34 -44 -22Z" fill="#3c4f7c" stroke="${B}" stroke-width="5"/><path d="M-1 -62 l3 -9" stroke="${B}" stroke-width="7"/><path d="M-28 -44 Q-16 -54 2 -54" stroke="#6f86b5" stroke-width="5"/>
 </g></g>
 ${trazo(`M${f(tx)} ${f(ty-4)} L${f(mx+2)} ${f(my-10)} Q${f(mx)} ${f(my-28)} ${f(mx-17)} ${f(my-24)} Q${f(mx-26)} ${f(my-20)} ${f(mx-24)} ${f(my-10)}`,MADERA,9)}<path d="M${f(tx)} ${f(ty-4)} l${f((mx-tx)*.07)} -9" stroke="${B}" stroke-width="15"/>
 ${trazo(`M14 ${f(-182+baja)} Q18 ${f(-126+baja)} ${f(mx-16)} ${f(my-2)}`,LANA,23)}<circle cx="${f(mx-3)}" cy="${f(my-7)}" r="14" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/><path d="M${f(mx+1)} ${f(my-12)} l9 2 M${f(mx+1)} ${f(my-5)} l9 2" stroke="${B}" stroke-width="3"/>
 ${trazo(`M-24 ${f(-184+baja)} Q-82 ${f(-160+baja)} -62 ${f(-122+baja)}`,LANA,21)}<circle cx="-55" cy="${f(-113+baja)}" r="12.5" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/>
 </g>${vaho}${uf}${caracol(cx,t)}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/abuelo.js =====
