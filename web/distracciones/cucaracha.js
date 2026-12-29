// Distracción «cucaracha»: vista desde arriba, como si anduviera por el cristal. Corre a tirones, se para, tantea con las antenas,
// se limpia una, abre las alas y sale disparada. Lo carga distracciones.js.
'use strict';
{
const E=1.3,PASO=112,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),pulso=(t,a,b,r=.15)=>suave((t-a)/r)*suave((b-t)/r);
// Por dónde va: la altura según lo avanzado, y hacia dónde mira.
const alto=u=>-172+30*Math.sin(u/118+.6)+13*Math.sin(u/47),rumbo=u=>Math.atan(30/118*Math.cos(u/118+.6)+13/47*Math.cos(u/47));
const en=(u,g,[a,b])=>[u+a*Math.cos(g)-b*Math.sin(g),alto(u)+a*Math.sin(g)+b*Math.cos(g)];
// Tramos: [cuándo empieza, cuánto dura, hasta dónde llega (parte de la pantalla, más un trozo)].
const TRAMOS=[[0,.55,.3,0],[1.45,.16,.3,62],[2.05,.34,.56,0],[4.35,.62,1,430]],INICIO=-270,LIMPIA=[2.65,3.6],ALAS=[3.75,4.3];
// Cada pata: cadera, dónde pisa, muslo, canilla y hacia dónde dobla.
const PATAS=[[[50,15],[122,64],50,56,1],[[20,18],[8,116],55,66,1],[[-10,17],[-122,98],66,92,1]];
function rodilla([ax,ay],[bx,by],m,c,lado){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1;const r=lim(d,Math.abs(m-c)+4,m+c-3),k=(m*m-c*c+r*r)/2/r,h=Math.sqrt(Math.max(0,m*m-k*k));dx/=d;dy/=d;return[ax+dx*k-dy*h*lado,ay+dy*k+dx*h*lado]}
function pata(i,s,u,g,agarra){
  const[cad,pie,m,c]=PATAS[i],des=(i+(s>0?1:0))%2*.5,p=u/PASO+des,n=Math.floor(p),r=p-n;
  // Mientras apoya, el pie no se mueve del sitio: se calcula dónde lo puso.
  const pisa=n=>{const v=(n-des+.25)*PASO;return en(v,rumbo(v),[pie[0],pie[1]*s])},A=pisa(n);let P=A;
  if(r>=.5){const B=pisa(n+1),q=suave((r-.5)*2);P=[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q]}
  if(agarra){const B=en(u,g,agarra.a);P=[P[0]+(B[0]-P[0])*agarra.q,P[1]+(B[1]-P[1])*agarra.q]}
  const C=en(u,g,[cad[0],cad[1]*s]),R=rodilla(C,P,m,c,i===2?s:-s),T=[R[0]+(P[0]-R[0])*.72,R[1]+(P[1]-R[1])*.72],pts=(...l)=>'M'+l.map(q=>f(q[0])+' '+f(q[1])).join(' L');
  const ang=Math.atan2(P[1]-R[1],P[0]-R[0]);let pelos='';
  for(let k=1;k<7;k++)for(const w of[-1,1]){const q=.1*k+(w>0?.05:0),x=R[0]+(P[0]-R[0])*q,y=R[1]+(P[1]-R[1])*q,a=ang+w*.75,l=11-k*.7;pelos+=`M${f(x)} ${f(y)} l${f(Math.cos(a)*l)} ${f(Math.sin(a)*l)} `}
  return{sombra:pts(C,R,P),dibujo:`<path d="${pelos}" stroke="#2a0d04" stroke-width="1.8" stroke-linecap="round"/><path d="${pts(R,T,P)}" stroke="#2a0d04" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${pts(R,T)}" stroke="#7d3a15" stroke-width="5.5" stroke-linecap="round"/>
   <path d="${pts(C,R)}" stroke="#2a0d04" stroke-width="13" stroke-linecap="round"/><path d="${pts(C,R)}" stroke="#94491c" stroke-width="9" stroke-linecap="round"/><path d="${pts(C,R)}" stroke="#d08a48" stroke-width="2" stroke-linecap="round" transform="translate(-1.5 -2)"/>`}}
function antena(s,ang,curva,onda,largo=215){let x=110,y=6*s,d=`M${x} ${y}`,d2='';const N=18;
  for(let k=1;k<=N;k++){const q=k/N,a=s*(ang+curva*q)+onda*q*q;x+=Math.cos(a)*largo/N;y+=Math.sin(a)*largo/N;d+=` L${f(x)} ${f(y)}`;if(k===7)d2=d}
  return`<path d="${d}" stroke="#2a0d04" stroke-width="2.6"/><path d="${d2}" stroke="#2a0d04" stroke-width="5"/><path d="${d}" stroke="#c07a3c" stroke-width="1.1"/>`}
const ala=s=>`<path d="M52 ${2*s} Q46 ${35*s} 8 ${39*s} Q-70 ${41*s} -128 ${17*s} Q-146 ${6*s} -138 ${-5*s} Q-60 ${-9*s} 52 ${2*s}Z" fill="url(#cuc-ala)" stroke="#2a0d04" stroke-width="2.5"/>
 <path d="M44 ${11*s} Q-20 ${33*s} -118 ${19*s} M40 ${8*s} Q-30 ${21*s} -128 ${11*s} M34 ${5*s} Q-30 ${10*s} -134 ${3*s} M42 ${20*s} Q0 ${36*s} -84 ${31*s} M-20 ${22*s} L-34 ${32*s} M-48 ${20*s} L-62 ${32*s} M-74 ${17*s} L-88 ${28*s} M-4 ${13*s} L-24 ${20*s} M-52 ${12*s} L-72 ${17*s}" stroke="#4a1a08" stroke-width="1.3" fill="none" opacity=".75"/>
 <path d="M36 ${31*s} Q-40 ${40*s} -112 ${22*s}" stroke="#e0a05a" stroke-width="2.5" fill="none" opacity=".8"/>`;
const vela=(s,q)=>`<path d="M40 ${6*s} Q10 ${70*s} -78 ${66*s} Q-128 ${44*s} -112 ${4*s}Z" fill="#e7b987" opacity="${f(.62*q)}" stroke="#6b3215" stroke-width="1.5"/><path d="M40 ${6*s} L-40 ${66*s} M36 ${6*s} L-82 ${62*s} M30 ${6*s} L-108 ${42*s}" stroke="#6b3215" stroke-width="1.2" opacity="${f(.6*q)}"/>`;
const DEFS=`<defs><linearGradient id="cuc-ala" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5a2009"/><stop offset=".3" stop-color="#a34e1b"/><stop offset=".55" stop-color="#8a3c13"/><stop offset="1" stop-color="#4d1a07"/></linearGradient>
 <radialGradient id="cuc-cuello" cx=".55" cy=".35" r=".75"><stop offset="0" stop-color="#e3a75c"/><stop offset=".55" stop-color="#b9702f"/><stop offset="1" stop-color="#6e300f"/></radialGradient></defs>`;
Distracciones.dibujos.cucaracha=(t,ancho)=>{
  const A=ancho/E;let u=INICIO,corre=0;
  for(const[ini,dura,parte,mas]of TRAMOS)if(t>ini){const q=lim((t-ini)/dura),hasta=A*parte+mas;u+=(hasta-u)*(q<1?q*q*(3-2*q)*.5+q*.5:1);if(q<1)corre=1}
  // Parada, el cuerpo gira un poco sobre las patas, que siguen donde estaban.
  const gira=.16*pulso(t,.7,1.4)-.13*pulso(t,2.5,4.2,.25)+.02*Math.sin(t*31)*(1-corre),g=rumbo(u)+gira;
  const limpia=pulso(t,...LIMPIA,.16),alas=pulso(t,...ALAS,.09),abre=alas*(22+4*Math.sin(t*95)),frota=Math.sin(t*24);
  const patas=[];for(const i of[2,1,0])for(const s of[-1,1])patas.push(pata(i,s,u,g,i===0&&s>0&&limpia?{q:limpia,a:[122+9*frota,10+5*frota]}:null));
  // Las antenas van cada una a lo suyo, a tirones.
  const tic=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.7+b*3)*.25+Math.sin(t*a*6.1)*.1;
  const an1=antena(-1,corre?.32:.55+.42*tic(4.6,0),corre?.55:.35+.4*tic(3.1,1),.18*Math.sin(t*19)),an2=antena(1,(corre?.32:.55+.42*tic(5.3,2))*(1-limpia)-.12*limpia,(corre?.55:.35+.4*tic(3.7,4))*(1-limpia)+(.9+.25*frota)*limpia,.18*Math.sin(t*17+2));
  const late=1+.025*Math.sin(t*9),palpos=[-1,1].map(s=>{const a=s*(.5+.35*Math.sin(t*27+s));return`M116 ${5*s} l${f(9*Math.cos(a))} ${f(9*Math.sin(a))} l${f(7*Math.cos(a-s*.9))} ${f(7*Math.sin(a-s*.9))}`}).join(' ');
  const X=f(u),Y=f(alto(u)),G=f(g*180/Math.PI),cuerpo='M118 0 Q112 -20 96 -26 Q78 -42 50 -38 Q-70 -46 -132 -18 Q-150 0 -132 18 Q-70 46 50 38 Q78 42 96 26 Q112 20 118 0Z';
  return{fin:u-260>A,svg:`${DEFS}<g transform="scale(${E})" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <g transform="translate(7 11)" opacity=".33"><path d="${patas.map(p=>p.sombra).join(' ')}" stroke="#000" stroke-width="7"/><path d="${cuerpo}" fill="#000" transform="translate(${X} ${Y}) rotate(${G})"/></g>
 ${patas.map(p=>p.dibujo).join('')}
 <g transform="translate(${X} ${Y}) rotate(${G})">
 <path d="M-122 -14 Q-146 -24 -164 -42 M-122 14 Q-146 24 -164 42" stroke="#2a0d04" stroke-width="6"/><path d="M-122 -14 Q-146 -24 -164 -42 M-122 14 Q-146 24 -164 42" stroke="#94491c" stroke-width="3" stroke-dasharray="4 3"/>
 <g transform="scale(1 ${late.toFixed(3)})"><path d="M50 -30 Q-60 -43 -122 -20 Q-140 0 -122 20 Q-60 43 50 30Z" fill="#5d240b" stroke="#2a0d04" stroke-width="2.5"/><path d="${[[10,34],[-14,35],[-38,35],[-62,32],[-86,27],[-108,21]].map(([x,h])=>`M${x} ${-h} Q${x-9} 0 ${x} ${h}`).join(' ')}" stroke="#d8924c" stroke-width="2.5" opacity=".7"/></g>
 ${alas>.02?vela(-1,alas)+vela(1,alas):''}<g transform="rotate(${f(-abre)} 50 6)">${ala(1)}</g><g transform="rotate(${f(abre)} 50 -6)">${ala(-1)}<path d="M30 -23 Q-30 -31 -96 -20" stroke="#ffe2b4" stroke-width="5" opacity=".5"/><path d="M20 -26 Q-10 -30 -40 -28" stroke="#fff" stroke-width="3" opacity=".6"/></g>
 ${an1}${an2}<path d="${palpos}" stroke="#2a0d04" stroke-width="3"/>
 <path d="M88 -19 Q112 -18 119 -6 Q122 0 119 6 Q112 18 88 19Z" fill="#4a1a08" stroke="#2a0d04" stroke-width="2.5"/><path d="M98 -18 Q110 -16 113 -8 Q104 -7 98 -18Z M98 18 Q110 16 113 8 Q104 7 98 18Z" fill="#0c0402"/><path d="M103 -15 l5 3 M103 15 l5 -3" stroke="#fff" stroke-width="1.6" opacity=".75"/>
 <path d="M40 0 Q38 -34 64 -39 Q94 -38 103 -16 Q107 0 103 16 Q94 38 64 39 Q38 34 40 0Z" fill="url(#cuc-cuello)" stroke="#2a0d04" stroke-width="3"/>
 <path d="M54 -4 Q50 -25 70 -27 Q90 -24 88 -10 Q80 -2 72 -4 Q62 0 54 -4Z M54 4 Q50 25 70 27 Q90 24 88 10 Q80 2 72 4 Q62 0 54 4Z" fill="#3a1206" opacity=".9"/><path d="M58 -32 Q74 -36 90 -25" stroke="#fff3d6" stroke-width="4" opacity=".75"/>
 </g></g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/cucaracha.js =====
