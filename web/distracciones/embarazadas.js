// Distracción «embarazadas»: vienen una por cada lado, se saludan, chocan las barrigas, rebotan y se van muertas de risa.
// Lo carga distracciones.js.
'use strict';
{
// ANDAR: lo que avanzan por segundo. LEJOS: a cuánto del centro queda cada una al chocar. BOTE: lo que rebotan hacia atrás.
const ANDAR=128,LEJOS=86,BOTE=92,VUELO=.55,RISA=2.1,INICIO=-110,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),B='#2b0a10';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const DOS=[
  {piel:'#f8cba8',tela:'#ffd23f',tela2:'#f08a4b',zapato:'#4a90d9',pelo:'#8a4b2a',
   detras:'M-20 -232 Q-44 -246 -58 -224 Q-72 -196 -56 -172 Q-46 -190 -38 -198 Q-28 -206 -16 -212Z',encima:'M-24 -214 Q-34 -262 8 -264 Q42 -264 42 -234 Q22 -234 10 -248 Q0 -230 -12 -228 Q-14 -218 -24 -214Z'},
  {piel:'#b9764c',tela:'#5cc4b8',tela2:'#fff3d6',zapato:'#ff7eb0',pelo:'#3b2430',
   detras:'M-8 -262 Q-34 -270 -40 -248 Q-60 -240 -52 -220 Q-64 -200 -44 -190 Q-30 -178 -16 -192 L0 -240Z',encima:'M-26 -212 Q-44 -226 -32 -242 Q-32 -266 -8 -264 Q6 -280 24 -266 Q46 -264 43 -238 Q34 -230 24 -240 Q10 -232 0 -240 Q-8 -226 -18 -228 Q-16 -216 -26 -212Z'}];
function futura(i,{ph,aire,aplasta,saluda,rie,t}){
  const o=DOS[i],c=Math.cos(ph),s=Math.sin(ph),pie=(c,s)=>aire?[12*c+16,-6,-18]:[24*c,-11*Math.max(0,-s),0];
  const j=-24*aplasta+(rie?4*Math.sin(t*23+i):0),ja=rie?Math.abs(Math.sin(t*11.5+i))*5:0,gira=aire?-9:rie?-5+2*Math.sin(t*11.5+i):1.5*c;
  const pierna=([x,y,a],hx)=>`${trazo(`M${hx} -78 Q${f((hx+x)/2+9)} -46 ${f(x)} ${f(y-14)}`,o.piel,16)}<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><path d="M-15 0 L-14 -15 Q0 -22 8 -12 Q27 -13 28 0Z" fill="${o.zapato}" stroke="${B}" stroke-width="5"/></g>`;
  const traje=`M-20 -188 Q-38 -152 -30 -122 Q-46 -92 -44 -58 Q0 -46 40 -58 Q46 -72 42 -84 Q${f(86+j)} -88 ${f(84+j)} -124 Q${f(80+j)} -162 32 -168 Q26 -186 16 -191Z`;
  const brazo=saluda?`M2 -172 Q40 -180 ${f(52+9*Math.sin(t*15))} -226`:`M0 -172 Q8 -136 ${f(44+j)} -138`,mano=saluda?[54+9*Math.sin(t*15),-233]:[50+j,-138];
  return`${pierna(pie(-c,-s),-10)}${pierna(pie(c,s),8)}<g transform="translate(0 ${f(-ja-(aire?0:2*Math.abs(s)))}) rotate(${f(gira)} 0 -80)">
 <path d="${o.detras}" fill="${o.pelo}" stroke="${B}" stroke-width="5"/>${trazo('M0 -182 L5 -204',o.piel,15)}
 <clipPath id="embarazada-${i}"><path d="${traje}"/></clipPath><path d="${traje}" fill="${o.tela}"/><g clip-path="url(#embarazada-${i})">${i?[-176,-150,-124,-98,-72].map(y=>`<path d="M-60 ${y} Q20 ${y+14} 100 ${y-4}" stroke="${o.tela2}" stroke-width="10"/>`).join(''):[[-22,-160],[8,-150],[44,-154],[-14,-128],[20,-120],[58,-126],[-30,-98],[2,-92],[38,-96],[70,-104],[-18,-66],[16,-62]].map(([x,y])=>`<circle cx="${x+(x>30?j:0)}" cy="${y}" r="6.5" fill="${o.tela2}"/>`).join('')}<path d="M-50 -58 Q0 -44 46 -60" stroke="#fff" stroke-width="12" opacity=".8"/></g>
 <path d="${traje}" stroke="${B}" stroke-width="5.5"/><path d="M${f(50+j)} -84 Q${f(74+j)} -90 ${f(75+j)} -112" stroke="${B}" stroke-width="3.5" opacity=".45"/>
 ${trazo('M-12 -172 Q-66 -150 -40 -120',o.piel,13)}<circle cx="-36" cy="-116" r="9.5" fill="${o.piel}" stroke="${B}" stroke-width="4"/>
 <circle cx="-16" cy="-226" r="7" fill="${o.piel}" stroke="${B}" stroke-width="4"/><path d="M-22 -226 Q-22 -258 8 -258 Q38 -257 38 -228 Q36 -197 10 -196 Q-20 -198 -22 -226Z" fill="${o.piel}" stroke="${B}" stroke-width="5"/>
 <circle cx="-3" cy="-213" r="6.5" fill="#f0705c" opacity=".6"/><circle cx="32" cy="-214" r="5" fill="#f0705c" opacity=".6"/>
 ${[7,27].map(k=>rie?`<path d="M${k-7} -225 q7 -10 14 0" stroke="${B}" stroke-width="4"/>`:`<ellipse cx="${k}" cy="-228" rx="7.5" ry="${aire?10:8.5}" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="${k+2.5}" cy="-227" r="3.8" fill="${B}"/>`).join('')}
 <path d="M17 -222 q9 3 2 8" stroke="${B}" stroke-width="3.5"/>${rie||saluda?`<path d="M5 -211 Q18 -207 31 -212 Q30 -198 18 -198 Q7 -199 5 -211Z" fill="${B}"/><path d="M12 -201 q6 -4 12 0" stroke="#f0705c" stroke-width="4"/>`:aire||aplasta>.1?`<ellipse cx="18" cy="-206" rx="6" ry="6.5" fill="${B}"/>`:`<path d="M9 -208 q9 8 18 -1" stroke="${B}" stroke-width="3.5"/>`}
 <path d="${o.encima}" fill="${o.pelo}" stroke="${B}" stroke-width="5"/>${i?'<path d="M-30 -240 Q4 -262 40 -248" stroke="#ff7eb0" stroke-width="8"/>':'<path d="M-24 -226 l-16 -9 l1 18Z M-24 -226 l5 -17 l9 15Z" fill="#4a90d9" stroke="#2b0a10" stroke-width="3.5"/>'}
 ${trazo(brazo,o.piel,13)}${trazo('M0 -174 Q4 -164 5 -158',o.tela,17)}<circle cx="${f(mano[0])}" cy="${f(mano[1])}" r="10" fill="${o.piel}" stroke="${B}" stroke-width="4"/></g>`}
Distracciones.dibujos.embarazadas=(t,ancho)=>{
  // «a»: lo que ha avanzado cada una desde su orilla. «lado» pasa de 1 a -1 al darse la vuelta.
  const hasta=ancho/2-LEJOS-INICIO,v=Math.max(ANDAR,hasta/5),tc=hasta/v,d=t-tc,w=lim((d-.12)/VUELO),r=d-.12-VUELO,g=r-RISA;
  const aire=d>.12&&w<1,aplasta=lim(1-Math.abs(d-.06)/.12),rie=r>.15;
  const a=d<0?v*t:hasta+(d<.18?24*aplasta:0)-BOTE*(1-(1-w)*(1-w))-(g>.35?v*1.15*(g-.35):0),y=aire?-46*4*w*(1-w):0,lado=g<0?1:Math.cos(Math.PI*suave(g/.35)),anda=d<0||g>.35;
  const ph=(a/96)*Math.PI*2*(g>0?-1:1)+1.57,saluda=d>-1.5&&d<-.25,polvo=r>0&&r<.5?r*2:0;
  const una=i=>{const X=i?ancho-INICIO-a:INICIO+a,m=(i?-1:1)*(Math.abs(lado)<.08?.08:lado);
    return`<ellipse cx="${f(X)}" cy="0" rx="${f(62+y*.4)}" ry="8" fill="#000" opacity=".3"/>${polvo?[-1,1].map(k=>`<circle cx="${f(X+k*(26+40*polvo))}" cy="${f(-8-18*polvo)}" r="${f(7+9*polvo)}" fill="#fff" opacity="${f(.75*(1-polvo))}"/>`).join(''):''}<g transform="translate(${f(X)} ${f(y)}) scale(${m.toFixed(3)} 1)">${futura(i,{ph:anda?ph:1.57,aire,aplasta,saluda,rie,t})}</g>`};
  const letras=(X,Y,s,n,gr,o)=>`<text x="${f(X)}" y="${f(Y)}" transform="rotate(${gr} ${f(X)} ${f(Y)})" font-size="${n}" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="9" paint-order="stroke" opacity="${f(lim(o))}">${s}</text>`;
  const boing=d>=0&&d<.95?`<g transform="translate(${f(ancho/2)} -124) scale(${f(.4+.6*lim(d*9))})" opacity="${f(lim((.95-d)*4))}">${[0,1,2,3,4,5,6,7].map(k=>`<path d="M0 ${f(-34-30*d)} l0 -24" transform="rotate(${k*45+22})" stroke="#fff" stroke-width="8"/>`).join('')}</g>${letras(ancho/2,-282-20*d,'¡BOING!',64,-5,(.95-d)*4)}`:'';
  const jajas=r>.2&&g<.5?[0,1,2,3].map(k=>{const u=r-.2-k*.42;return u>0&&u<1.15?letras(ancho/2+(k%2?1:-1)*(26+52*u)*(k<2?1:.5),-262-52*u,'¡Ja!',36+(k%2)*8,k%2?9:-9,(1.15-u)*3):''}).join(''):'';
  return{fin:g>.5&&a<-20,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none">${una(0)}${una(1)}${boing}${jajas}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/embarazadas.js =====
