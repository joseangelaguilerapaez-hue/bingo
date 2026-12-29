// Distracción «monjas»: dos monjas cruzan muy serias, en fila. A mitad se paran, se remangan el hábito y salen corriendo
// a merendar, con los calcetines de colores al aire. Lo carga distracciones.js.
'use strict';
{
// ANDAR y CORRER: lo que avanzan por segundo. PAUSA: el rato que se paran. HUECO: lo que va la segunda detrás.
const ANDAR=100,CORRER=430,PAUSA=1.7,HUECO=165,INICIO=-80,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const B='#2b0a10',PIEL='#f8cba8',HABITO='#46527f',HABITO2='#333d63',VELO='#2c3557';
function pierna(hx,hy,x,y,[c1,c2],punta){ // el calcetín, a rayas, y el zapato
  const kx=(hx+x)/2+16-y*.25,ky=(hy+y-12)/2+y*.12,d=`M${f(hx)} ${f(hy)} Q${f(kx)} ${f(ky)} ${f(x)} ${f(y-14)}`;
  return`<path d="${d}" stroke="${B}" stroke-width="26"/><path d="${d}" stroke="${c1}" stroke-width="17"/><path d="${d}" stroke="${c2}" stroke-width="17" stroke-dasharray="9 9" stroke-linecap="butt"/><g transform="translate(${f(x)} ${f(y)}) rotate(${f(punta)})"><path d="M-15 0 L-15 -16 Q0 -22 8 -14 Q28 -14 29 0Z" fill="#5a4038" stroke="${B}" stroke-width="5"/></g>`}
function monja({x,ph,corre,sube,mira,abre,gafas,calcetines,ancha,alta,t}){
  const c=Math.cos(ph),s=Math.sin(ph),pie=(c,s)=>corre?[46*c,-46*Math.max(0,-s),s<0?35*-s:0]:[15*c,-5*Math.max(0,-s),0];
  const p1=pie(c,s),p2=pie(-c,-s),bota=corre?-13*Math.abs(s):-3*Math.abs(s),bajo=-12-74*sube,inclina=corre?9*lim(sube):1.6*c,vuelo=corre?Math.sin(t*22)*7:0;
  const w=62*ancha,rezan=sube<.12;
  const mano=(X,Y)=>`<circle cx="${f(X)}" cy="${f(Y)}" r="11" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/>`,manga=d=>`<path d="${d}" stroke="${B}" stroke-width="32"/><path d="${d}" stroke="${HABITO}" stroke-width="22"/>`;
  return`<ellipse cx="${f(x)}" cy="0" rx="${f(66*ancha)}" ry="8" fill="#000" opacity=".3"/><g transform="translate(${f(x)} ${f(bota)}) scale(1 ${alta})">
 ${pierna(-8,-92,p2[0]-6,p2[1]-bota*.8,calcetines,p2[2])}${pierna(8,-92,p1[0]+4,p1[1]-bota*.8,calcetines,p1[2])}
 <g transform="rotate(${f(inclina)} 0 -90)">
 <path d="M-22 -262 Q-62 -236 ${f(-52-34*sube)} ${f(-168-30*sube+vuelo)} Q${f(-36-26*sube)} ${f(-150-18*sube-vuelo)} -20 -160 L20 -190Z" fill="${VELO}" stroke="${B}" stroke-width="5"/>
 <path d="M-26 -196 Q${f(-w*.75)} -130 ${f(-w)} ${f(bajo)} Q${f(-w*.5)} ${f(bajo+11+vuelo*.6)} 0 ${f(bajo+4)} Q${f(w*.5)} ${f(bajo+11-vuelo*.6)} ${f(w)} ${f(bajo)} Q${f(w*.75)} -130 26 -196Z" fill="${HABITO}" stroke="${B}" stroke-width="5.5"/>
 <path d="M${f(-w*.42)} ${f(bajo-6)} Q${f(-w*.4)} -120 -14 -150 M${f(w*.5)} ${f(bajo-8)} Q${f(w*.42)} -110 22 -140" stroke="${HABITO2}" stroke-width="6"/>
 <path d="M-34 -186 Q0 -222 36 -186 Q30 -152 2 -150 Q-28 -152 -34 -186Z" fill="#fff" stroke="${B}" stroke-width="5"/>
 ${rezan?`<g>${manga('M-24 -164 Q-34 -122 2 -122')}${manga('M30 -164 Q44 -124 16 -122')}<path d="M4 -112 Q0 -128 9 -142 Q18 -128 16 -112Z" fill="${PIEL}" stroke="${B}" stroke-width="4.5"/><path d="M10 -108 Q2 -84 10 -76 Q20 -84 12 -108" stroke="#f4d35e" stroke-width="4" stroke-dasharray=".5 7"/><path d="M10 -74 l0 16 M4 -68 l12 0" stroke="#f4d35e" stroke-width="5"/></g>`
   :`${manga(`M-26 -166 Q${f(-w-16)} -140 ${f(-w+2)} ${f(bajo-14)}`)}${mano(-w+2,bajo-4)}${manga(`M28 -166 Q${f(w+18)} -140 ${f(w-2)} ${f(bajo-14)}`)}${mano(w-2,bajo-4)}`}
 <path d="M-37 -214 Q-42 -264 4 -266 Q46 -264 42 -214 Q36 -182 4 -181 Q-30 -182 -37 -214Z" fill="#fff" stroke="${B}" stroke-width="5"/>
 <path d="M-22 -216 Q-24 -248 8 -248 Q37 -247 35 -216 Q31 -190 8 -189 Q-18 -190 -22 -216Z" fill="${PIEL}" stroke="${B}" stroke-width="4"/>
 <circle cx="-9" cy="-207" r="6" fill="#f0907c" opacity=".7"/><circle cx="28" cy="-207" r="6" fill="#f0907c" opacity=".7"/>
 ${[0,19].map(k=>abre>.4?`<circle cx="${k+1}" cy="-222" r="${gafas?10:8.5}" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${f(k+1+mira*4)}" cy="-221" r="3.8" fill="${B}"/>`:`${gafas?`<circle cx="${k+1}" cy="-222" r="10" fill="#fff" stroke="${B}" stroke-width="3.5"/>`:''}<path d="M${k-6} -222 q7 6 14 0" stroke="${B}" stroke-width="3.5"/>`).join('')}
 <path d="M8 -216 q8 4 1 8" stroke="${B}" stroke-width="3.5"/>${sube>.3?`<path d="M-3 -204 Q10 -199 22 -205 Q19 -190 9 -191 Q-1 -192 -3 -204Z" fill="${B}"/>`:abre>.4?`<path d="M4 -199 q6 -3 12 1" stroke="${B}" stroke-width="3.5"/>`:`<path d="M3 -197 q7 -6 14 0" stroke="${B}" stroke-width="3.5"/>`}
 <path d="M-36 -226 Q-46 -286 6 -288 Q54 -284 47 -228 Q42 -262 6 -262 Q-28 -262 -36 -226Z" fill="${VELO}" stroke="${B}" stroke-width="5"/><path d="M-22 -268 Q-8 -279 10 -278" stroke="#5a689c" stroke-width="5"/>
 </g></g>`}
Distracciones.dibujos.monjas=(t,ancho)=>{
  const xPara=ancho/2+50,v=Math.max(ANDAR,(xPara-INICIO)/8),tPara=(xPara-INICIO)/v,d=t-tPara,e=d-PAUSA;
  const x=d<0?INICIO+v*t:e<0?xPara:xPara+(e<.5?CORRER*e*e:CORRER*(e-.25)),corre=e>0;
  const sube=suave((d-1.25)/.35),ph=corre?e*21+1.57:Math.min(d,0)*v/60*Math.PI+1.57;
  const abre=d>.15?1:0,mira=d<.3?0:d<1.3?Math.sin((d-.3)*6.3):.6;
  const dos=[{x:x-HUECO,ancha:.86,alta:1.07,gafas:true,calcetines:['#f4d35e','#8a6fd1'],mira:d<1.25?lim((d-.3)*3):.6,ph:ph+.5},{x,ancha:1.12,alta:.93,gafas:false,calcetines:['#6fd08c','#ff7eb0'],mira:d<1.25&&d>.3?-1:.6,ph}];
  const polvo=corre?[0,1,2,3,4,5].map(k=>{const u=(e*2.6+k/6)%1,q=x-HUECO*(k%2)-50-90*u;return e*2.6+k/6>1||k<3?`<circle cx="${f(q)}" cy="${f(-10-26*u)}" r="${f(7+12*u)}" fill="#fff" opacity="${f(.7*(1-u))}"/>`:''}).join(''):'';
  const grito=d>.75&&e<.7?`<g transform="translate(${f(Math.min(xPara-60,ancho-190))} ${f(-322-8*lim(d-.75))}) rotate(-4) scale(${f(.6+.4*lim((d-.75)*7))})"><text font-size="54" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim((.7-e)*4))}">¡A merendar!</text></g>`:'';
  return{fin:corre&&x-HUECO-160>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none">${polvo}${dos.map(m=>monja({...m,corre,sube,abre,t})).join('')}${grito}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/monjas.js =====
