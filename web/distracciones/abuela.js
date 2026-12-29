// Distracción «abuela»: una abuela llega en moto a toda pastilla, da un frenazo, guiña un ojo y se va haciendo el caballito.
// Lo carga distracciones.js.
'use strict';
{
// LLEGA: lo que tarda en frenar en el centro. QUIETA: lo que está parada. SALE: con cuánta fuerza se va.
const LLEGA=1.7,QUIETA=1.75,SALE=1150,INICIO=-190,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),B='#2b0a10',PIEL='#f8cba8',MOTO='#5cc4b8',MOTO2='#3a9a8f',BATA='#a98be0',BATA2='#fff3d6',CANAS='#e9e6ee';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const rueda=(x,g)=>`<circle cx="${x}" cy="-27" r="27" fill="#4a3a42" stroke="${B}" stroke-width="5"/><circle cx="${x}" cy="-27" r="13" fill="#e9e6ee" stroke="${B}" stroke-width="4"/><g transform="rotate(${f(g)} ${x} -27)"><path d="M${x-9} -27 h18 M${x} -36 v18" stroke="${B}" stroke-width="3.5"/></g>`;
function abuela({viento,echa,guina,mira,t,g,motor}){ // viento: 0, parada; 1, a toda pastilla
  const ola=k=>7*viento*Math.sin(t*26+k),bolso=62*viento+6*Math.sin(t*(viento>.2?19:5)),y=f(motor*1.6*Math.sin(t*60));
  return`${rueda(-66,g)}${rueda(80,g)}<g transform="translate(0 ${y})">
 <path d="M60 -30 Q76 -64 94 -36" stroke="${B}" stroke-width="15"/><path d="M60 -30 Q76 -64 94 -36" stroke="${MOTO2}" stroke-width="8"/>${trazo('M79 -36 L62 -136',MOTO2,10)}
 <path d="M-112 -48 Q-114 -92 -66 -94 L-14 -92 Q-2 -90 2 -60 Q6 -44 30 -44 Q40 -46 44 -70 L52 -118 Q70 -122 74 -110 L68 -50 Q62 -20 30 -20 L-24 -20 Q-32 -56 -66 -58 Q-94 -56 -98 -34Z" fill="${MOTO}" stroke="${B}" stroke-width="5.5"/><path d="M-98 -64 Q-94 -82 -66 -82" stroke="#a9ebe2" stroke-width="7"/><path d="M-98 -32 l-22 4" stroke="${B}" stroke-width="13"/><path d="M-98 -32 l-22 4" stroke="#c9c4d0" stroke-width="6"/>
 <path d="M-92 -98 Q-46 -112 -8 -96" stroke="${B}" stroke-width="21"/><path d="M-92 -98 Q-46 -112 -8 -96" stroke="#c9553d" stroke-width="12"/><circle cx="74" cy="-122" r="11" fill="#fff6b0" stroke="${B}" stroke-width="4.5"/>
 <g transform="rotate(${f(echa)} -40 -104)">
  ${trazo('M-34 -106 Q18 -112 18 -80 L16 -52',PIEL,17)}<path d="M4 -44 L4 -58 Q18 -66 26 -56 Q46 -56 46 -42Z" fill="#ff7eb0" stroke="${B}" stroke-width="5"/><circle cx="35" cy="-55" r="6.5" fill="#fff" stroke="${B}" stroke-width="3"/>
  <path d="M-62 -176 Q${f(-92-26*viento)} ${f(-150+ola(0))} ${f(-86-44*viento)} ${f(-112-26*viento+ola(1))} Q-70 -92 -46 -92 L6 -92 Q26 -98 20 -116 Q-8 -128 -6 -178 Q-34 -196 -62 -176Z" fill="${BATA}" stroke="${B}" stroke-width="5.5"/>${[[-58,-156],[-34,-170],[-28,-140],[-54,-124],[-24,-110],[4,-106],[-76,-134]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.5" fill="${BATA2}"/><circle cx="${x}" cy="${y}" r="2" fill="#e33d5c"/>`).join('')}
  <g transform="translate(-6 -146) rotate(${f(bolso)})"><path d="M-9 0 Q-12 34 -20 36 M9 0 Q12 34 20 36" stroke="${B}" stroke-width="5"/><path d="M-27 34 L27 34 L32 74 Q0 82 -32 74Z" fill="#e33d5c" stroke="${B}" stroke-width="5"/><path d="M-28 48 Q0 56 28 48" stroke="${B}" stroke-width="3.5"/><circle cx="0" cy="53" r="5" fill="#ffd23f" stroke="${B}" stroke-width="3"/></g>
  <g transform="translate(-6 -214) rotate(${f(mira*4)})">
   <path d="M-30 32 Q${f(-60-34*viento)} ${f(26+ola(2))} ${f(-78-44*viento)} ${f(44-22*viento+ola(3))} L${f(-66-36*viento)} ${f(60-22*viento+ola(4))} Q-44 48 -14 44Z" fill="#ffd23f" stroke="${B}" stroke-width="5"/>
   <circle cx="-22" cy="-56" r="19" fill="${CANAS}" stroke="${B}" stroke-width="5"/><path d="M-32 -58 q9 -11 19 -2 q3 9 -6 10" stroke="#a7a1b3" stroke-width="4"/><path d="M-46 -64 L4 -46" stroke="${B}" stroke-width="7"/><path d="M-46 -64 L4 -46" stroke="#ffd23f" stroke-width="3"/>
   <path d="M-32 0 Q-34 -38 4 -38 Q38 -37 36 0 Q34 33 6 35 Q-28 33 -32 0Z" fill="${PIEL}" stroke="${B}" stroke-width="5"/><path d="M-36 -2 Q-44 -50 4 -50 Q46 -48 42 -14 Q4 -26 -10 -10 L-14 14 Q-32 18 -36 -2Z" fill="#ff7eb0" stroke="${B}" stroke-width="5"/><path d="M-22 -32 Q-10 -42 8 -41" stroke="#ffc4dc" stroke-width="6"/><path d="M-16 8 Q-14 32 8 37" stroke="${B}" stroke-width="4"/>
   <circle cx="-3" cy="17" r="6.5" fill="#f0705c" opacity=".6"/><circle cx="33" cy="15" r="5" fill="#f0705c" opacity=".6"/>
   ${[7,28].map((k,i)=>`<circle cx="${k}" cy="0" r="11.5" fill="#fff" stroke="${B}" stroke-width="4"/>${guina&&i?`<path d="M${k-7} 2 q7 -8 14 0" stroke="${B}" stroke-width="4"/>`:`<circle cx="${f(k+3*(1-mira))}" cy="1" r="4" fill="${B}"/>`}`).join('')}<path d="M16 7 q10 3 4 10" stroke="${B}" stroke-width="4"/><path d="M4 21 Q16 27 30 19 Q28 32 17 32 Q7 31 4 21Z" fill="${B}"/><path d="M12 24 l8 0" stroke="#fff" stroke-width="4"/></g>
  <path d="M-46 -174 Q-22 -158 4 -176" stroke="${B}" stroke-width="16"/><path d="M-46 -174 Q-22 -158 4 -176" stroke="#ffd23f" stroke-width="8"/>
  ${trazo('M-30 -160 Q-4 -118 44 -136',BATA,18)}</g>
 <path d="M40 -140 L70 -134" stroke="${B}" stroke-width="14"/><path d="M40 -140 L56 -137" stroke="#4a3a42" stroke-width="7"/><circle cx="50" cy="-139" r="10.5" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/></g>`}
Distracciones.dibujos.abuela=(t,ancho)=>{
  const xc=ancho/2-10,u=lim(t/LLEGA),d=t-LLEGA,e=d-QUIETA,dist=xc-INICIO;
  const x=e<0?INICIO+dist*(1-(1-u)**2.2):xc+SALE*Math.max(0,e-.15)**2*.5+260*Math.max(0,e-.15),vel=e<0?(1-u):lim((e-.1)*3);
  // Al frenar levanta la rueda de atrás; al salir, la de delante.
  const morro=d<0?9*suave((t-.95)/.35)*(1-suave((t-1.5)/.2)):0,caballo=e>0?-34*suave(e/.4)+4*Math.sin(t*14)*lim(e*2):0,acelera=d>1?lim((d-1)*4):0;
  const frena=t>.9&&d<.35?lim((t-.9)*6)*lim((.35-d)*5):0,letras=(X,Y,s,n,o,r)=>`<g transform="translate(${f(X)} ${f(Y)}) rotate(${r})"><text font-size="${n}" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim(o))}">${s}</text></g>`;
  const humo=(n,x0,ritmo,g,o)=>Array.from({length:n},(_,k)=>{const q=(t*ritmo+k/n)%1;return`<circle cx="${f(x0-90*q)}" cy="${f(-22-34*q)}" r="${f(g*(.6+1.3*q))}" fill="#fff" opacity="${f(o*(1-q))}"/>`}).join('');
  const rayas=vel>.45?[-60,-130,-200].map((y,k)=>`<path d="M${f(x-170-20*k)} ${y} h${f(-120*vel)}" stroke="#fff" stroke-width="6" opacity="${f(.7*lim((vel-.45)*4))}"/>`).join(''):'';
  const huella=t>.9&&e<.6?`<path d="M${f(Math.max(-60,INICIO+dist*(1-(1-.9/LLEGA)**2.2)))} -3 L${f(Math.min(x,xc)-66)} -3" stroke="${B}" stroke-width="7" opacity="${f(.55*lim((t-.9)*5)*lim((.6-e)*3))}"/>`:'';
  return{fin:x-330>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none">${huella}<ellipse cx="${f(x)}" cy="0" rx="118" ry="9" fill="#000" opacity=".3"/>${rayas}${humo(4,x-120,2.4,acelera>0||d<0?13:6,acelera>0||d<0?.8:.45)}${frena?`<g opacity="${f(frena)}">${humo(5,x-40,3,15,.9)}</g>`:''}
 <g transform="translate(${f(x)} 0) ${morro?`rotate(${f(morro)} 80 -4)`:`rotate(${f(caballo)} -66 -4)`}">${abuela({viento:e<0?suave(vel*1.6):lim(e*4),echa:d<0?10*(1-suave((t-.9)/.3))-9*suave((t-.95)/.3)*(1-suave(d/.4)):e>0?9*lim(e*4):0,guina:d>.75&&d<1.3,mira:d>.2&&e<-.1?1:0,t,g:x*2.1,motor:d>0&&!acelera?.8:1.4})}</g>
 ${frena?letras(lim(x-20,140,ancho-140),-318,'¡Ñiiiic!',54,frena,-5):''}${acelera&&e<.75?letras(xc,-324,'¡Bruuuum!',58+4*Math.sin(t*50),Math.min(acelera,(.75-e)*4),-4):''}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/abuela.js =====
