// Distracción «mierda»: un señor muy elegante la pisa, patina media pantalla y se va a la pata coja con el zapato en la mano.
// Lo carga distracciones.js.
'use strict';
{
// ANDAR: lo que avanza por segundo. PATINA y ASCO: lo que duran. BRINCO y T: lo que avanza y lo que dura cada salto a la pata coja.
const ANDAR=135,PATINA=1.5,ASCO=1.35,BRINCO=88,T=.44,INICIO=-90,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const mezcla=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),B='#2b0a10',PIEL='#f8cba8',TRAJE='#7d5bb5',TRAJE2='#5d4190',CACA='#8a5a2b',CACA2='#b57c43';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const zapato=sucio=>`<path d="M-15 0 L-15 -17 Q-2 -24 6 -15 Q32 -15 33 0Z" fill="#f7f5ef" stroke="${B}" stroke-width="5"/><path d="M12 -13 Q32 -14 32 -1 L12 -1Z" fill="#4a3a52"/>${sucio?`<path d="M-15 1 Q-10 10 -4 3 Q4 14 12 4 Q20 11 32 1" fill="${CACA}" stroke="${B}" stroke-width="4"/>`:''}`;
function pierna(cx,cy,[x,y,a],c,pie){const mx=(cx+x)/2+15-y*.3,my=(cy+y-14)/2+y*.1;
  return`${trazo(`M${f(cx)} ${f(cy)} Q${f(mx)} ${f(my)} ${f(x)} ${f(y-16)}`,c,21)}<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${pie}</g>`}
const brazo=([x,y],c,dobla)=>`${trazo(`M2 -78 Q${f((2+x)/2+dobla)} ${f((-78+y)/2+18)} ${f(x)} ${f(y)}`,c,19)}<circle cx="${f(x)}" cy="${f(y)}" r="11" fill="#fff" stroke="${B}" stroke-width="4.5"/>`;
function monton(x,aplasta,t,ver){
  const moscas=[0,1,2].map(k=>{const a=t*(5+k)+k*2.1;return`<g transform="translate(${f(x+(38+k*9)*Math.cos(a))} ${f(-72-k*9+17*Math.sin(a*1.7))})"><ellipse cx="-4" cy="-5" rx="6" ry="3.5" fill="#fff" opacity=".8"/><circle r="4.5" fill="${B}"/></g>`}).join('');
  const humo=[-16,6,24].map((a,k)=>`<path d="M${a} -84 q${f(9*Math.sin(t*4+k))} -13 0 -24 q${f(-9*Math.sin(t*4+k))} -12 0 -22" stroke="#d6e08a" stroke-width="5" opacity="${f(.75*(1-aplasta))}"/>`).join('');
  return`<g opacity="${f(ver)}"><g transform="translate(${f(x)} 0)">${humo}<g transform="scale(${f(1+.5*aplasta)} ${f(1-.62*aplasta)})"><path d="M-44 0 Q-60 -22 -36 -30 Q-44 -50 -20 -52 Q-24 -70 4 -82 Q4 -68 18 -62 Q28 -52 22 -48 Q46 -44 36 -28 Q60 -20 44 0Z" fill="${CACA}" stroke="${B}" stroke-width="5.5"/><path d="M-32 -29 Q-4 -20 26 -30 M-16 -51 Q2 -44 16 -50" stroke="${B}" stroke-width="4"/><path d="M-36 -14 Q-20 -8 -8 -9 M-20 -40 Q-10 -36 -2 -36" stroke="${CACA2}" stroke-width="6"/></g></g>${moscas}</g>`}
function cabeza(gesto,gira,sube){ // 0, muy digno; 1, susto; 2, asco
  const ojo=k=>gesto===1?`<circle cx="${k}" cy="-4" r="10" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${k+1}" cy="-4" r="3" fill="${B}"/>`:gesto===2?`<path d="M${k-7} -9 L${k+5} -3 L${k-7} 3" stroke="${B}" stroke-width="4"/>`:`<path d="M${k-7} -4 q7 6 14 0" stroke="${B}" stroke-width="4"/>`;
  return`<g transform="translate(5 -118) rotate(${f(gira)} -4 26)"><path d="M-31 -2 Q-33 -38 4 -38 Q38 -37 36 -2 Q34 33 6 34 Q-28 32 -31 -2Z" fill="${gesto===2?'#cfd98a':PIEL}" stroke="${B}" stroke-width="5"/><path d="M-32 -14 Q-36 6 -24 12 Q-18 -4 -16 -22Z" fill="#5a3a28" stroke="${B}" stroke-width="4"/><circle cx="-18" cy="4" r="7.5" fill="${gesto===2?'#cfd98a':PIEL}" stroke="${B}" stroke-width="4"/>${ojo(6)}${ojo(26)}
 ${gesto?'':`<circle cx="26" cy="-4" r="12" stroke="${B}" stroke-width="7"/><circle cx="26" cy="-4" r="12" stroke="#ffd23f" stroke-width="3.5"/><path d="M37 0 Q44 20 28 40" stroke="#ffd23f" stroke-width="3"/>`}
 <path d="M17 -1 Q34 2 27 11 Q20 14 14 10" fill="#ea9a80" stroke="${B}" stroke-width="4"/>${gesto===1?`<ellipse cx="17" cy="25" rx="8" ry="6.5" fill="${B}"/>`:gesto===2?`<path d="M7 25 q5 -6 10 0 t10 0" stroke="${B}" stroke-width="4"/>`:`<path d="M12 25 q6 -4 12 0" stroke="${B}" stroke-width="4"/>`}<path d="M17 15 Q6 10 -3 19 Q-10 20 -10 11 M17 15 Q28 10 36 18 Q43 18 43 9" stroke="${B}" stroke-width="6"/>
 <g transform="translate(2 ${f(-30-sube)}) rotate(${f(-4+sube*.5)})"><path d="M-30 2 L-27 -56 Q0 -64 29 -56 L32 2Z" fill="${TRAJE2}" stroke="${B}" stroke-width="5"/><path d="M-29 -14 Q0 -8 31 -14 L32 1 L-30 1Z" fill="#ffd23f" stroke="${B}" stroke-width="4"/><path d="M-46 0 Q0 13 49 0" stroke="${B}" stroke-width="16"/><path d="M-46 0 Q0 13 49 0" stroke="${TRAJE2}" stroke-width="8"/></g></g>`}
Distracciones.dibujos.mierda=(t,ancho)=>{
  const xm=ancho*.33,xt=xm-30,v=Math.max(ANDAR,(xt-INICIO)/4),tm=(xt-INICIO)/v,d=t-tm,D=ancho*.3,u=lim(d/PATINA),a=d-PATINA,h=a-ASCO;
  const patina=d>=0&&a<0,asco=a>=0&&h<0,salta=h>=0,q=salta?h/T:0,n=Math.floor(q),w=lim((q-n)/.75),alto=salta?-34*4*w*(1-w):0;
  const x=d<0?INICIO+v*t:xt+D*(1-(1-u)*(1-u))+(salta?BRINCO*(n+suave(w)):0);
  const ph=d/120*v*Math.PI*2,c=Math.cos(ph),s=Math.sin(ph),pie=(c,s)=>[30*c,-15*Math.max(0,-s),12*c*Math.max(0,-s)];
  const loco=t*17,k=suave(d/.12),fin=suave((d-1.15)/.35),k2=suave((a-.6)/.35);
  // Cada postura: pies (x, y, giro), manos (x, y) y lo que se inclina el cuerpo.
  let p1,p2,m1,m2,cae;
  if(d<0){p1=pie(c,s);p2=pie(-c,-s);m1=[-26*c+8,-22-6*Math.abs(c)];m2=[30*c+10,-24-6*Math.abs(c)];cae=-4}
  else if(patina){p1=mezcla(mezcla([30,0,0],[46,0,-12],k),[20,0,0],fin);p2=mezcla(mezcla([-30,0,0],[-46+12*Math.sin(loco),-62+14*Math.cos(loco),40],k),[-10,0,0],fin);
    m1=mezcla([2+64*Math.cos(loco),-78+64*Math.sin(loco)],[40,-60],fin);m2=mezcla([2-64*Math.cos(loco),-78-64*Math.sin(loco)],[-30,-40],fin);cae=(-20+13*Math.sin(t*11))*k*(1-fin)}
  else{p1=mezcla([20,0,0],[30,-44,-38],suave(a/.25));if(k2>0)p1=mezcla(p1,[20,-42,8],k2);p2=[-4,0,0];m1=mezcla([40,-60],[33,-106],k2);m2=mezcla([-30,-40],[86,-70],k2);cae=mezcla([8],[0],k2)[0]}
  const descalzo=k2>.5,gesto=d<0?0:patina?1:2,pata=asco&&!descalzo;
  const manchas=d>0&&d<.6?[-3,-2,-1,1,2,3].map(i=>`<circle cx="${f(xm+i*70*d+i*8)}" cy="${f(-20-260*d*(1-d/.6)-Math.abs(i%2)*20)}" r="${6-Math.abs(i)}" fill="${CACA}" stroke="${B}" stroke-width="3"/>`).join(''):'';
  const xr=xt+D*(1-(1-u)*(1-u))+30-10*fin,ver=suave(t/.3)*(salta?lim((ancho+130-x)/160):1);
  const rastro=d>0?`<g opacity="${f(ver)}">${trazo(`M${f(xm)} -5 Q${f((xm+xr)/2)} -9 ${f(xr)} -5`,CACA,8)}<path d="M${f(xm+18)} -7 L${f(xr-14)} -7" stroke="${CACA2}" stroke-width="3" stroke-dasharray="26 18"/></g>`:'';
  const letras=(X,Y,s,n,e,dura)=>e>0&&e<dura?`<g transform="translate(${f(X)} ${f(Y-14*e)}) rotate(-6) scale(${f(.5+.5*lim(e*8))})"><text font-size="${n}" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim((dura-e)*4))}">${s}</text></g>`:'';
  const olor=descalzo?`<path d="M76 14 q8 -8 0 -16 M92 14 q8 -8 0 -16" transform="translate(6 -50)" stroke="#d6e08a" stroke-width="4.5"/>`:'';
  return{fin:x-130>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none">${rastro}${monton(xm,k,t,ver)}<ellipse cx="${f(x+4)}" cy="0" rx="${f(48+alto*.4)}" ry="8" fill="#000" opacity=".3"/>${manchas}
 <g transform="translate(${f(x)} ${f(alto-(d<0?3*Math.abs(s):0))})">${pierna(-6,-100,p2,TRAJE2,zapato(false))}${pierna(4,-100,p1,TRAJE,descalzo?`<path d="M-13 -1 L-13 -18 Q0 -22 8 -13 Q27 -13 28 -1Z" fill="#f08a4b" stroke="${B}" stroke-width="5"/><circle cx="24" cy="-7" r="5.5" fill="${PIEL}" stroke="${B}" stroke-width="3"/>`:zapato(d>.02))}
 <g transform="translate(0 -98) rotate(${f(cae)})">${brazo(m2,TRAJE2,-6)}${descalzo?`<g transform="translate(${f(m2[0]+4)} ${f(m2[1]+30)}) rotate(76)">${zapato(true)}</g>${olor}`:''}
 <path d="M-24 -4 Q-52 14 -46 44 Q-26 40 -10 8Z" fill="${TRAJE}" stroke="${B}" stroke-width="5"/><path d="M-22 -90 Q4 -100 26 -88 Q34 -40 24 6 Q0 14 -24 6 Q-34 -44 -22 -90Z" fill="${TRAJE}" stroke="${B}" stroke-width="5.5"/><path d="M6 -92 L24 -86 Q30 -40 22 2 L12 6 Q10 -40 6 -92Z" fill="#fff" stroke="${B}" stroke-width="4"/><path d="M13 -58 Q30 -56 27 -18 L22 2 L12 6Z" fill="#ffd23f" stroke="${B}" stroke-width="3.5"/><path d="M17 -80 l-12 -9 l1 18Z M17 -80 l13 -8 l-1 17Z" fill="#e33d5c" stroke="${B}" stroke-width="3.5"/>
 ${cabeza(gesto,d<0?-9:patina?-6+8*Math.sin(t*11):pata?22:0,patina?14*k*(1-fin)+5*Math.sin(t*13)*k*(1-fin):0)}${brazo(m1,TRAJE,d>=PATINA?22:-6)}</g></g>${letras(Math.max(110,xm-20),-332,'¡CHOF!',58,d,.95)}${letras(Math.min(x+40,ancho-110),-326,'¡Puaj!',56,a-.15,1.3)}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/mierda.js =====
