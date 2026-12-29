// Distracción «galan»: un guaperas se peina, lanza un beso, guiña un ojo… y se le vuela el peluquín. Sale corriendo detrás.
// Lo carga distracciones.js.
'use strict';
{
// ANDAR y CORRE: lo que avanzan por segundo. VUELA: cuándo salta el peluquín, desde que se para. PERSIGUE: cuándo echa a correr.
const ANDAR=150,CORRE=430,VUELA=2.95,PERSIGUE=4.1,INICIO=-90,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),entre=(d,a,b)=>suave((d-a)/(b-a));
const mezcla=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),B='#2b0a10',PIEL='#eeb088',CHAQUETA='#f7f5ef',CHAQUETA2='#d9d3c6',PANTALON='#4a5d96',PELO='#54333a',ORO='#ffd23f';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const pierna=(cx,[x,y,a],c)=>`${trazo(`M${cx} -100 Q${f((cx+x)/2+15-y*.35)} ${f((y-114)/2+y*.12)} ${f(x)} ${f(y-16)}`,c,21)}<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M-15 0 L-15 -17 Q-2 -24 6 -15 Q34 -14 38 0Z" fill="#c98440" stroke="${B}" stroke-width="5"/></g>`;
const brazo=([x,y],c,dobla)=>`${trazo(`M2 -78 Q${f((2+x)/2+dobla)} ${f((-78+y)/2+20)} ${f(x)} ${f(y)}`,c,19)}<circle cx="${f(x)}" cy="${f(y)}" r="11" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/>`;
const TUPE=`<path d="M-35 6 Q-48 -44 -14 -52 Q8 -84 48 -66 Q70 -48 42 -32 Q14 -36 -8 -22 Q-16 -8 -20 8Z" fill="${PELO}" stroke="${B}" stroke-width="5"/><path d="M-20 -36 Q4 -66 40 -56 M-28 -16 Q-22 -32 -8 -38" stroke="#96666c" stroke-width="5"/>`;
Distracciones.dibujos.galan=(t,ancho)=>{
  const xc=ancho*.4,v=Math.max(ANDAR,(xc-INICIO)/4.5),t1=(xc-INICIO)/v,d=t-t1,w=d-VUELA,r=d-PERSIGUE,anda=d<0,corre=r>0,V=Math.max(CORRE,ancho/3);
  const x=anda?INICIO+v*t:corre?xc+V*(r<.4?r*r/.8:r-.2):xc,ph=anda?d*v/124*Math.PI*2:corre?r*22:0,c=Math.cos(ph),s=Math.sin(ph);
  const pie=(c,s,q)=>anda?[31*c,-15*Math.max(0,-s),0]:corre?[48*c,-48*Math.max(0,-s),38*Math.max(0,-s)]:[q,0,0];
  // Peinarse, lanzar el beso, lucirse, y las manos a la calva.
  const peina=entre(d,.1,.45)*(1-entre(d,1.45,1.7)),beso=entre(d,1.6,1.85)*(1-entre(d,2.5,2.75)),lanza=entre(d,1.95,2.2),calvo=entre(w,.3,.5),pasa=Math.sin((d-.45)*7.5);
  let m1=anda?[-24*c+10,-20-6*Math.abs(c)]:[30,-22],m2=anda?[26*c+4,-22]:[-26,-20];
  m1=mezcla(m1,[18+30*pasa,-172-6*Math.abs(pasa)],peina);m2=mezcla(m2,[66,-112],peina);m1=mezcla(m1,mezcla([34,-100],[78,-112],lanza),beso);
  if(calvo>0){m1=mezcla(m1,corre?[74+6*Math.sin(t*30),-118]:[30,-158],calvo);m2=mezcla(m2,corre?[52,-134+6*Math.sin(t*27)]:[-24,-156],calvo)}
  const guina=d>2.45&&w<.15,susto=w>.25,corazon=d>2.1&&d<3.4?(q=>`<path d="M0 34 Q-34 8 -64 -26 Q-96 -66 -66 -98 Q-30 -124 0 -82 Q30 -124 66 -98 Q96 -66 64 -26 Q34 8 0 34Z" transform="translate(${f(x+92+190*q)} ${f(-212-60*q+14*Math.sin(q*9))}) scale(${f(.22+.2*q)})" fill="#ff6f9f" stroke="${B}" stroke-width="18" opacity="${f(lim((1-q)*4))}"/>`)((d-2.1)/1.3):'';
  // El peluquín: sube, cae delante y se va a saltos, como un bicho.
  const salto=w-.75,xp=w<.75?x+10+125*lim(w/.75):xc+135+(salta=>salta*Math.max(330,V*.86))(salto),yp=w<.75?-224-150*Math.sin(Math.PI*lim(w/.75)*.72)+200*Math.max(0,w/.75-.35)**2*1.05:-6-62*Math.abs(Math.sin(salto*8.5)),peluca=w>0?`<g transform="translate(${f(xp)} ${f(Math.min(yp,-6))}) rotate(${f(w<.75?w*480:14*Math.cos(salto*17))}) scale(.95)"><g transform="translate(-8 ${w<.75?30:4})">${TUPE}</g></g>`:'';
  const viento=w>-.25&&w<.7?[0,1,2,3].map(k=>`<path d="M${f(x-150+520*(w+.25)-k*24)} ${-262+k*34} q40 -14 80 0 t70 -4" stroke="#fff" stroke-width="6" opacity="${f(.8*lim((w+.25)*8)*lim((.7-w)*4))}"/>`).join(''):'';
  const letra=(X,Y,s,n,o,g)=>`<g transform="translate(${f(X)} ${f(Y)}) rotate(${g})"><text font-size="${n}" font-weight="800" text-anchor="middle" fill="${ORO}" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim(o))}">${s}</text></g>`;
  const brillo=d>.7&&d<1.6||w>.5&&!corre?`<path d="M0 -20 L5 -5 L20 0 L5 5 L0 20 L-5 5 L-20 0 L-5 -5Z" transform="translate(${f(x+(w>0?-4:46))} ${w>0?-268:-296}) rotate(${f(t*90)}) scale(${f(.7+.3*Math.sin(t*9))})" fill="#fff" stroke="${B}" stroke-width="3.5"/>`:'';
  const ojos=susto?[7,27].map(k=>`<circle cx="${k}" cy="-4" r="11" fill="#fff" stroke="${B}" stroke-width="4"/><circle cx="${k+3}" cy="-4" r="3.4" fill="${B}"/>`).join(''):[7,27].map((k,i)=>guina&&i||beso>.5&&!lanza?`<path d="M${k-8} -3 q8 7 16 0" stroke="${B}" stroke-width="4.5"/>`:`<path d="M${k-9} -5 Q${k} -13 ${k+9} -5 Q${k} 5 ${k-9} -5Z" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${k+2}" cy="-5" r="3.8" fill="${B}"/>`).join('')+`<path d="M-3 -17 q8 -7 17 -2 M20 -19 q8 -5 16 2" stroke="${B}" stroke-width="5.5"/>`;
  const boca=susto?`<ellipse cx="18" cy="24" rx="9" ry="8" fill="${B}"/>`:beso>.4&&lanza<.8?`<path d="M14 21 q9 0 5 4 q5 3 -5 5" stroke="${B}" stroke-width="4.5" fill="#e3506c"/>`:`<path d="M4 17 Q18 25 33 15 Q30 30 17 30 Q7 29 4 17Z" fill="#fff" stroke="${B}" stroke-width="4"/>`;
  return{fin:corre&&x-130>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="${f(x+4)}" cy="0" rx="50" ry="8" fill="#000" opacity=".3"/>${viento}
 <g transform="translate(${f(x)} ${f(corre?-12*Math.abs(s):anda?-3*Math.abs(s):0)})">${pierna(-6,pie(-c,-s,-14),'#3a4a7c')}${pierna(5,pie(c,s,14),PANTALON)}<g transform="translate(0 -98) rotate(${f(corre?13:anda?-5+2*c:peina?-4:0)})">
 ${calvo>.3&&!corre?'':brazo(m2,CHAQUETA2,peina>.3?4:-12)}${peina>.4?`<g transform="translate(${f(m2[0]+3)} ${f(m2[1]-24)}) rotate(12)"><path d="M0 24 L0 6" stroke="${B}" stroke-width="13"/><path d="M0 24 L0 6" stroke="#ff7eb0" stroke-width="5"/><ellipse cx="0" cy="-10" rx="13" ry="18" fill="#cdeeff" stroke="${B}" stroke-width="5"/><path d="M-5 -14 L4 -20" stroke="#fff" stroke-width="4"/></g>`:''}
 <path d="M-24 -90 Q2 -102 28 -88 Q36 -40 26 10 Q0 18 -26 10 Q-36 -44 -24 -90Z" fill="${CHAQUETA}" stroke="${B}" stroke-width="5.5"/><path d="M4 -94 L28 -88 Q28 -62 18 -34Z" fill="#ff7eb0" stroke="${B}" stroke-width="4"/><path d="M4 -92 L18 -34 L18 12" stroke="${B}" stroke-width="4"/><circle cx="8" cy="-14" r="4" fill="${ORO}" stroke="${B}" stroke-width="2.5"/><path d="M17 -80 L20 -58" stroke="${ORO}" stroke-width="4"/><circle cx="-6" cy="-64" r="8" fill="#e33d5c" stroke="${B}" stroke-width="3.5"/><path d="M-6 -56 l-3 13" stroke="#3f8658" stroke-width="5"/>
 <g transform="translate(5 -118) rotate(${f(susto?0:beso?4*lanza:-8)} -4 26)"><path d="M-31 -2 Q-33 -40 4 -40 Q38 -39 36 -2 Q36 26 20 34 Q8 40 -6 33 Q-29 26 -31 -2Z" fill="${PIEL}" stroke="${B}" stroke-width="5"/><path d="M-31 -8 Q-32 10 -24 14 Q-18 2 -20 -12Z" fill="${PELO}" stroke="${B}" stroke-width="4"/><circle cx="-18" cy="6" r="7.5" fill="${PIEL}" stroke="${B}" stroke-width="4"/>${ojos}<path d="M18 -2 Q30 5 21 11" stroke="${B}" stroke-width="4"/>${boca}${w>0?`<path d="M-18 -26 Q-8 -34 4 -34" stroke="#fff" stroke-width="6" opacity=".8"/>`:TUPE}</g>
 ${calvo>.3&&!corre?brazo(m2,CHAQUETA2,-46):''}${brazo(m1,CHAQUETA,peina>.3||calvo>.3&&!corre?44:beso>.3?16:-6)}${peina>.4?`<g transform="translate(${f(m1[0])} ${f(m1[1]-6)}) rotate(${f(-24+14*pasa)})"><path d="M-24 -4 L24 -4 L24 -13 L-24 -13Z" fill="${ORO}" stroke="${B}" stroke-width="4"/><path d="M-18 -3 v9 M-10 -3 v9 M-2 -3 v9 M6 -3 v9 M14 -3 v9 M21 -3 v9" stroke="${B}" stroke-width="3.5"/></g>`:''}</g></g>
 ${corazon}${brillo}${peluca}${w>.3&&r<.6?letra(xc+20,-322,corre?'¡Mi pelo!':'¡Uy!',52,Math.min((w-.3)*6,(.6-r)*4),-5):''}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/galan.js =====
