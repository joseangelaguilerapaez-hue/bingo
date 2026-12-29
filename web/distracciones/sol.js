// Distracción «sol»: sale el sol, muy chulo, con sus gafas. Una nube con mala leche le llueve encima, y él la echa de un soplido.
// Lo carga distracciones.js.
'use strict';
{
const f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),entre=(d,a,b)=>suave((d-a)/(b-a)),B='#2b0a10',ORO='#ffd23f';
const mezcla=(a,b,k)=>`rgb(${[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*k)).join()})`;
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
function nube(x,y,t,susto,llueve){
  return`<g transform="translate(${f(x)} ${f(y+4*Math.sin(t*5))}) rotate(${susto?14:0})"><path d="M-92 34 Q-134 30 -126 -8 Q-118 -36 -88 -32 Q-82 -74 -40 -70 Q-14 -98 26 -78 Q62 -84 72 -46 Q118 -50 122 -10 Q124 32 86 34Z" fill="${llueve?'#8fa3c4':'#b9c8e0'}" stroke="${B}" stroke-width="6"/><path d="M-108 -8 Q-104 -20 -86 -18 M-62 -44 Q-54 -58 -36 -56" stroke="#e8eefa" stroke-width="8"/>
 ${[-26,24].map((k,i)=>susto?`<circle cx="${k}" cy="-14" r="14" fill="#fff" stroke="${B}" stroke-width="5"/><circle cx="${k}" cy="-14" r="4" fill="${B}"/>`:`<circle cx="${k}" cy="-12" r="12" fill="#fff" stroke="${B}" stroke-width="4.5"/><circle cx="${k+2}" cy="-7" r="5" fill="${B}"/><path d="${i?`M${k-14} -20 L${k+15} -32`:`M${k-15} -32 L${k+14} -20`}" stroke="${B}" stroke-width="8"/>`).join('')}
 ${susto?`<ellipse cx="0" cy="16" rx="10" ry="10" fill="${B}"/>`:`<path d="M-18 14 Q0 4 20 12 Q14 24 0 23 Q-12 24 -18 14Z" fill="#fff" stroke="${B}" stroke-width="4.5"/><path d="M-7 11 v11 M6 10 v12" stroke="${B}" stroke-width="3"/>`}</g>`}
Distracciones.dibujos.sol=(t,ancho)=>{
  const xc=ancho/2,sale=entre(t,0,1.15),mete=entre(t,7.5,8.4),y=130-292*sale-16*Math.sin(Math.PI*lim((t-.9)/.5))+300*mete;
  const llueve=t>3&&t<5.05,moja=entre(t,3,3.5)*(1-entre(t,5.9,6.4)),furia=entre(t,3.9,4.8)*(1-entre(t,5.9,6.5)),sopla=t>5&&t<5.95,hincha=entre(t,4.4,4.95)*(1-entre(t,5.75,6)),coloca=entre(t,6.35,6.6)*(1-entre(t,7,7.3)),chulo=t<3||t>6.5;
  const xn=t<3?-170+(xc-20+170)*entre(t,1.7,2.95):t<5.15?xc-20:xc-20+900*Math.max(0,t-5.15)**1.7*Math.max(1,ancho/900),yn=-318-(t>5.15?150*(t-5.15):0);
  const color=mezcla([255,200,45],[255,92,48],furia),luz=mezcla([255,232,130],[255,160,90],furia),tiembla=furia*(1-lim((t-5)*3))*3*Math.sin(t*60),R=80+13*hincha;
  const rayos=Array.from({length:12},(_,k)=>`<path d="M-15 ${f(-R-13)} L0 ${f(-R-(k%2?40:54)-6*Math.sin(t*5+k)-10*furia)} L15 ${f(-R-13)}Z" transform="rotate(${f(k*30+t*22)})" fill="${k%2?luz:color}" stroke="${B}" stroke-width="5"/>`).join('');
  // Las gafas se le escurren con el agua y luego se las coloca con el dedo.
  const cae=22*moja*(1-coloca)*(t<6.6?1:0),gy=-16+cae+(t>3&&t<6.4?4*moja:0),brilla=t>1.2&&t<1.9||t>6.9&&t<7.5;
  const ojos=[-28,28].map((k,i)=>`<ellipse cx="${k}" cy="-18" rx="14" ry="13" fill="#fff" stroke="${B}" stroke-width="4.5"/><circle cx="${k}" cy="${f(-22+8*furia*(t>5?0:.2))}" r="5" fill="${B}"/>${moja>.3?`<path d="${i?`M${k-17} -30 L${k+16} -40`:`M${k-16} -40 L${k+17} -30`}" stroke="${B}" stroke-width="8"/>`:''}`).join('');
  const gafas=`<g transform="translate(0 ${f(gy)})"><path d="M-74 -8 L-50 -4 M74 -8 L50 -4" stroke="${B}" stroke-width="8"/><path d="M-56 -14 L-7 -14 Q-6 18 -31 18 Q-56 16 -56 -14Z M7 -14 L56 -14 Q56 16 31 18 Q6 18 7 -14Z" fill="#40304a" stroke="${B}" stroke-width="6"/><path d="M-8 -11 Q0 -17 8 -11" stroke="${B}" stroke-width="7"/><path d="M-46 -4 L-34 8 M-36 -6 L-26 4 M18 -4 L30 8 M28 -6 L38 4" stroke="#fff" stroke-width="4" opacity=".7"/></g>`;
  const boca=sopla||hincha>.5?`<ellipse cx="4" cy="42" rx="${sopla?12:6}" ry="${sopla?11:5}" fill="${B}"/>`:moja>.3?`<path d="M-22 46 Q0 30 22 44" stroke="${B}" stroke-width="6.5"/>`:`<path d="M-32 26 Q4 46 40 18 Q34 56 4 56 Q-22 54 -32 26Z" fill="#fff" stroke="${B}" stroke-width="5.5"/>`;
  const mofletes=[-46,48].map(k=>`<circle cx="${k}" cy="28" r="${f(10+11*hincha)}" fill="#ff7a5c" stroke="${B}" stroke-width="${f(4*hincha)}" opacity="${f(.55+.45*hincha)}"/>`).join('');
  const estira=entre(t,1.15,1.5)*(1-entre(t,2.4,2.8)),mano=(X,Y)=>`<circle cx="${f(X)}" cy="${f(Y)}" r="14" fill="#fff" stroke="${B}" stroke-width="5"/>`,brazo=(k,X,Y,c)=>trazo(`M${k*74} 14 Q${f((k*74+X)/2+k*c)} ${f((14+Y)/2+22)} ${f(X)} ${f(Y)}`,ORO,11)+mano(X,Y);
  const saluda=9*Math.sin(t*10),b1=estira>.3?[-132,-78+saluda]:furia>.4&&!coloca?[-92,64]:[-112,50],b2=coloca>.3?[52,0-10*Math.abs(Math.sin(t*9))]:estira>.3?[132,-78-saluda]:furia>.4?[92,64]:[112,50];
  const gotas=llueve?Array.from({length:12},(_,k)=>{const q=(t*2.1+k*.37)%1,X=xn-88+k*16,tope=Math.max(24,y-R-20+Math.abs(X-xc)*.9-(yn+38));return`<path d="M0 -11 Q9 4 0 9 Q-9 4 0 -11Z" transform="translate(${f(X)} ${f(yn+42+Math.min(1,q*1.2)*tope)}) rotate(6)" fill="#8fd3ff" stroke="${B}" stroke-width="3.5" opacity="${f(lim((t-3)*5)*lim((1-q)*5))}"/>`}).join(''):'';
  const churro=moja>.2?[-58,-14,40,66].map((X,k)=>{const q=(t*.9+k*.27)%1;return`<path d="M0 -9 Q8 4 0 8 Q-8 4 0 -9Z" transform="translate(${X} ${f(-40+86*q)})" fill="#8fd3ff" stroke="${B}" stroke-width="3" opacity="${f(moja*lim((1-q)*4))}"/>`}).join(''):'';
  const humo=furia>.5&&t<5.1?[-1,1].map(k=>[0,1].map(j=>{const q=(t*2.2+j*.5)%1;return`<circle cx="${f(xc+k*(62+40*q))}" cy="${f(y-88-56*q)}" r="${f(8+12*q)}" fill="#fff" opacity="${f(.85*(1-q))}"/>`}).join('')).join(''):'';
  const aire=sopla?[0,1,2,3].map(k=>{const q=((t-5)*2.6+k*.25)%1;return`<path d="M${f(xc+22+170*q)} ${f(y+20-190*q+k*20-26)} q26 -34 60 -44 q22 -2 18 -18" stroke="#fff" stroke-width="7" opacity="${f(lim(q*6)*(1-q))}"/>`}).join(''):'';
  const letra=(X,Y,s,n,o,g)=>`<g transform="translate(${f(X)} ${f(Y)}) rotate(${g})"><text font-size="${n}" font-weight="800" text-anchor="middle" fill="${ORO}" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim(o))}">${s}</text></g>`;
  const brillo=brilla?`<path d="M0 -22 L5 -5 L22 0 L5 5 L0 22 L-5 5 L-22 0 L-5 -5Z" transform="translate(${f(xc+50)} ${f(y-28)}) rotate(${f(t*120)}) scale(${f(.8+.4*Math.sin(t*9))})" fill="#fff" stroke="${B}" stroke-width="3.5"/>`:'';
  return{fin:t>8.45,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><g transform="translate(${f(xc+tiembla)} ${f(y)})">${rayos}<g transform="rotate(${f(chulo?4*Math.sin(t*4):0)})">${brazo(-1,...b1,-18)}<circle r="${f(R)}" fill="${color}" stroke="${B}" stroke-width="6.5"/><path d="M-60 -24 Q-52 -52 -24 -63" stroke="${luz}" stroke-width="10"/>${ojos}${mofletes}${boca}${gafas}${churro}${brazo(1,...b2,18)}</g></g>
 ${gotas}${humo}${xn>-170&&xn<ancho+240?nube(xn,yn,t,t>5.1,llueve):''}${aire}${brillo}${sopla?letra(Math.max(xc-215,130),y-118,'¡FUUUU!',56,Math.min((t-5)*8,(5.95-t)*5),-12):''}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/sol.js =====
