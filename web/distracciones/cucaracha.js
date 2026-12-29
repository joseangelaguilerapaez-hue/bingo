// Distracción «cucaracha»: entra corriendo, se para, mueve las antenas, mira, se asusta y sale disparada. Lo carga distracciones.js.
'use strict';
{
// V y V2: lo que corre por segundo al entrar y al huir. FRENA: lo que patina al parar. PASO: lo que avanza con cada zancada.
// Las patas van con lo recorrido y no con el tiempo: así no resbalan a ninguna velocidad.
const V=820,V2=1500,FRENA=110,PASO=150,QUIETA=3,SALTO=.42,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const C={borde:'#2e1206',pata:'#6b2f10',ala:'#c4681f',ala2:'#9c4a12',brillo:'#f0a24e',cuello:'#e08a35',cuello2:'#8c3f10',cabeza:'#a9521a',panza:'#7d3810'};
// Cada pata: cadera, dónde pisa y la rodilla, hacia atrás o hacia delante.
const PATAS=[[56,122,44],[4,-22,-34],[-46,-146,-58]];
function pata(i,lejos,x,v,sube,extra){
  const[cad,pie,rod]=PATAS[i],p=(((x/PASO+(i%2?.5:0)+(lejos?.5:0))%1)+1)%1,L=PASO/4,g=lim(v/200);let dx,dy;
  if(p<.5){dx=L-p*4*L;dy=0}else{const q=(p-.5)*2;dx=-L+2*L*suave(q);dy=-24*Math.sin(Math.PI*q)}
  const px=pie+dx*g+(extra?.[0]??0)+(lejos?12:0),py=dy*g+(extra?.[1]??0)-(lejos?5:0)-sube*.75,cx=cad+(lejos?8:0),cy=-42-sube,kx=(cx+px)/2+rod*.45,ky=Math.min(cy,py)-16+(py+42)*.12,c=lejos?C.borde:C.pata;
  const pelos=[.35,.6].map(q=>{const a=kx+(px-kx)*q,b=ky+(py-ky)*q;return`M${f(a)} ${f(b)} l${pie>cad?9:-9} -3`}).join('');
  return`<path d="M${f(cx)} ${f(cy)} Q${f((cx+kx)/2)} ${f(ky-4)} ${f(kx)} ${f(ky)}" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M${f(kx)} ${f(ky)} L${f(px)} ${f(py-3)} l${pie>cad||i===1?15:-13} 0" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${pelos}" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`}
function antena(bx,by,ang,curva,largo,onda){
  const p=q=>{const a=ang+curva*q+onda*q*q;return[bx+Math.cos(a)*largo*q,by-Math.sin(a)*largo*q]};
  const pts=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1].map(p),d='M'+pts.map(([a,b])=>f(a)+' '+f(b)).join(' L');
  return`<path d="${d}" stroke="${C.borde}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${C.cuello}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}
const ojo=(x,y,r,mx,my,cierra,abre)=>cierra?`<circle cx="${x}" cy="${y}" r="${r}" fill="${C.cabeza}" stroke="${C.borde}" stroke-width="4"/><path d="M${x-r+4} ${y+2} Q${x} ${y+9} ${x+r-4} ${y+2}" stroke="${C.borde}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`:
  `<circle cx="${x}" cy="${y}" r="${f(r*(1+.22*abre))}" fill="#fff" stroke="${C.borde}" stroke-width="4"/><circle cx="${f(x+mx)}" cy="${f(y+my)}" r="${f(r*(.52-.2*abre))}" fill="#1a0a04"/><circle cx="${f(x+mx+3)}" cy="${f(y+my-4)}" r="${f(r*.17)}" fill="#fff"/>`;
const nube=(x,q,r)=>q<0||q>1?'':`<circle cx="${f(x-60*q)}" cy="${f(-14-38*q)}" r="${f(r*(.5+q))}" fill="#fff" opacity="${f(.75*(1-q))}"/>`;
Distracciones.dibujos.cucaracha=(t,ancho)=>{
  const medio=ancho/2-10,sale=-260,recto=(medio-FRENA-sale)/V,frenar=2*FRENA/V,para=recto+frenar,susto=para+QUIETA,huye=susto+SALTO;
  let x,v;
  if(t<recto){v=V;x=sale+V*t}else if(t<para){const s=t-recto;v=V*(1-s/frenar);x=medio-FRENA+V*s-V*s*s/2/frenar}
  else if(t<huye){v=0;x=medio}else{const s=t-huye,A=5200,ta=V2/A;v=Math.min(V2,A*s);x=medio+(s<ta?A*s*s/2:V2*ta/2+V2*(s-ta))}
  const c=t-para,j=lim((t-susto)/SALTO),salta=t>susto&&t<huye?Math.sin(Math.PI*j)*62:0,asusta=t>susto?1:0,calma=suave(c/.3)*(1-asusta),corre=lim(v/400);
  // Al frenar, se inclina hacia delante; al huir, hacia atrás.
  const incl=t<recto?-2:t<para?5*(1-v/V):t<susto?5*Math.exp(-c*7)*Math.cos(c*22):t<huye?-9*Math.sin(Math.PI*j):-7,bota=corre*3.5*Math.sin(x/PASO*4*Math.PI),y=-salta+bota;
  // Mira atrás, adelante y a quien juega; parpadea. Con la pata de delante da golpecitos.
  const mira=[[0,7,2],[.55,-9,0],[1.15,9,0],[1.8,0,4]].filter(m=>c>=m[0]).at(-1)??[0,8,1],pestanea=!asusta&&[.5,1.1,2.1,2.34].some(b=>c>b&&c<b+.12);
  const toca=c>.7&&c<1.75&&!asusta?[8,-20*Math.abs(Math.sin((c-.7)*3*Math.PI/1.05))]:null;
  const onda=calma*.75*Math.sin(c*7.5),onda2=calma*.75*Math.sin(c*7.5+2.1),tiembla=asusta?.12*Math.sin(t*70):0;
  const a1=corre*2.55+(1-corre)*(1.05+.5*asusta)+calma*.22*Math.sin(c*5),a2=corre*2.75+(1-corre)*(.62+.55*asusta)+calma*.22*Math.sin(c*5+1.6);
  const patas=lejos=>[2,1,0].map(i=>pata(i,lejos,x,v,salta,salta?[(i-1)*-26*j,-salta*.2]:i===0&&!lejos?toca:null)).join('');
  const g=`<ellipse cx="${f(x)}" cy="2" rx="${f(125-salta*.6)}" ry="9" fill="#000" opacity=".28"/>
 ${[0,.05,.1,.16].map((d,i)=>nube(medio-FRENA*.2+90-i*12,(t-recto-.06-d)/.45,20-i*2)).join('')}${[0,.04,.09,.15,.21].map((d,i)=>nube(medio-40-i*26,(t-huye-d)/.55,30-i*2)).join('')}
 <g transform="translate(${f(x)} 0)">${patas(true)}
 <g transform="translate(0 ${f(y)}) rotate(${f(incl)} 0 -50)">
 <path d="M-128 -62 L-168 -82 M-128 -50 L-170 -54" stroke="${C.borde}" stroke-width="7" stroke-linecap="round"/>
 ${antena(112,-118,a2,corre*.5-.35*calma,170,onda2+tiembla)}
 <path d="M-140 -50 Q-120 -26 -40 -24 Q50 -22 92 -46 L80 -80 L-120 -78Z" fill="${C.panza}" stroke="${C.borde}" stroke-width="5" stroke-linejoin="round"/>
 <path d="M-92 -30 L-86 -52 M-52 -25 L-48 -50 M-10 -24 L-8 -50 M30 -26 L30 -50" stroke="${C.borde}" stroke-width="4" stroke-linecap="round"/>
 <path d="M-152 -50 Q-140 -92 -60 -108 Q10 -120 62 -108 L58 -52 Q-50 -42 -152 -50Z" fill="${C.ala}" stroke="${C.borde}" stroke-width="5" stroke-linejoin="round"/>
 <path d="M-146 -53 Q-60 -72 56 -62 L57 -54 Q-50 -44 -146 -53Z" fill="${C.ala2}"/>
 <path d="M50 -96 Q-40 -92 -138 -58 M44 -80 Q-30 -78 -100 -60" stroke="${C.ala2}" stroke-width="4" fill="none" stroke-linecap="round"/>
 <path d="M-104 -84 Q-60 -101 0 -106" stroke="${C.brillo}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="17" cy="-106" r="4.5" fill="${C.brillo}"/>
 <path d="M42 -112 Q74 -128 102 -104 Q116 -76 98 -48 Q68 -38 44 -50 Q30 -82 42 -112Z" fill="${C.cuello}" stroke="${C.borde}" stroke-width="5" stroke-linejoin="round"/>
 <path d="M58 -96 Q76 -106 90 -92 Q98 -76 88 -62 Q72 -54 58 -62 Q50 -80 58 -96Z" fill="${C.cuello2}"/><path d="M56 -108 Q72 -117 88 -107" stroke="#ffd092" stroke-width="6" fill="none" stroke-linecap="round"/>
 <path d="M96 -110 Q136 -122 152 -88 Q158 -58 130 -46 Q104 -42 94 -62Z" fill="${C.cabeza}" stroke="${C.borde}" stroke-width="5" stroke-linejoin="round"/>
 ${asusta?`<ellipse cx="137" cy="-60" rx="8" ry="${f(8+3*Math.sin(t*50))}" fill="${C.borde}"/>`:`<path d="M116 -62 Q130 -50 146 -66" stroke="${C.borde}" stroke-width="5" fill="none" stroke-linecap="round"/>`}
 ${antena(126,-116,a1,corre*.5+.3*calma,190,onda+tiembla)}
 ${ojo(112,-104,19,mira[1]*.75*(1-asusta),mira[2]*(1-asusta),pestanea,asusta)}${ojo(143,-100,20,mira[1]*(1-asusta),mira[2]*(1-asusta),pestanea,asusta)}
 </g>${patas(false)}</g>`;
  return{fin:x-420>ancho,svg:g}};
}

// ===== FIN DEL ARCHIVO web/distracciones/cucaracha.js =====
