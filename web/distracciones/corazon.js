// Distracción «corazon»: un corazón va latiendo tan tranquilo, le dan un flechazo y se va flotando, enamorado perdido.
// Lo carga distracciones.js.
'use strict';
{
// ANDAR: lo que avanza por segundo. SUSTO: lo que tarda en enamorarse. BOBO: el rato que se queda embobado antes de irse.
const ANDAR=140,SUSTO=.75,BOBO=1.5,INICIO=-110,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x)),B='#2b0a10',ROSA='#ff6f9f',CLARO='#ffc0d6',ORO='#ffd23f';
const trazo=(d,c,w)=>`<path d="${d}" stroke="${B}" stroke-width="${w+9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const FORMA='M0 34 Q-34 8 -64 -26 Q-96 -66 -66 -98 Q-30 -124 0 -82 Q30 -124 66 -98 Q96 -66 64 -26 Q34 8 0 34Z';
const chico=(x,y,g,o,c=ROSA)=>`<path d="${FORMA}" transform="translate(${f(x)} ${f(y)}) scale(${g.toFixed(3)})" fill="${c}" stroke="${B}" stroke-width="22" opacity="${f(o)}"/>`;
const flecha=`<path d="M-120 0 L0 0" stroke="${B}" stroke-width="15"/><path d="M-120 0 L0 0" stroke="#c98440" stroke-width="7"/><path d="M-96 0 L-112 -18 L-140 -18 L-124 0 L-140 18 L-112 18Z" fill="#fff" stroke="${B}" stroke-width="5"/>`;
Distracciones.dibujos.corazon=(t,ancho)=>{
  const xc=ancho/2,v=Math.max(ANDAR,(xc-INICIO)/6),t1=(xc-INICIO)/v,d=t-t1,e=d-SUSTO,g=e-BOBO,anda=d<0,amor=e>0,vuela=g>0;
  const ph=d*v/112*Math.PI*2,c=Math.cos(ph),s=Math.sin(ph),ritmo=amor?t*2.4:t*1.25,l=ritmo%1;
  // El latido: pum, pum… y un descanso.
  const late=Math.exp(-((l-.12)**2)/.004)+.6*Math.exp(-((l-.36)**2)/.005),G=1+(amor?.15:.06)*late;
  const V=Math.max(210,ancho/4),x=anda?INICIO+v*t:xc+26*Math.sin(Math.PI*lim(d/.3)/2)*(1-suave((d-.3)/.3))+(vuela?V*g*lim(g*1.5):0),y=d>0&&d<.4?-52*Math.sin(Math.PI*d/.4):vuela?-95*suave(g/.9)-26*Math.sin(g*4):0;
  const pie=(c,s)=>anda?[30*c,-16*Math.max(0,-s)]:vuela||y<0?[-12+10*Math.sin(t*6+s),-6]:[0,0],pierna=(hx,[X,Y],r)=>`${trazo(`M${hx} -62 Q${f(hx+X/2+8)} -36 ${f(hx+X)} ${f(Y-14)}`,'#f8cba8',11)}<g transform="translate(${f(hx+X)} ${f(Y)}) rotate(${r})"><path d="M-14 0 L-13 -17 Q2 -24 9 -14 Q28 -14 29 0Z" fill="#fff" stroke="${B}" stroke-width="5"/><path d="M-13 -5 L28 -5" stroke="#4a90d9" stroke-width="5"/></g>`;
  const mano=(X,Y)=>`<circle cx="${f(X)}" cy="${f(Y)}" r="12" fill="#fff" stroke="${B}" stroke-width="5"/>`,brazo=(X0,Y0,X,Y,k)=>trazo(`M${X0} ${Y0} Q${f((X0+X)/2)} ${f((Y0+Y)/2+k)} ${f(X)} ${f(Y)}`,'#f8cba8',10)+mano(X,Y);
  const susto=d>0&&!amor,ojo=k=>susto?`<circle cx="${k}" cy="-54" r="16" fill="#fff" stroke="${B}" stroke-width="5"/><circle cx="${k}" cy="-54" r="4" fill="${B}"/>`:amor?`<path d="${FORMA}" transform="translate(${k} -44) scale(${f(.21+.05*late)})" fill="#e3123f" stroke="${B}" stroke-width="20"/>`:`<ellipse cx="${k}" cy="-54" rx="12" ry="15" fill="#fff" stroke="${B}" stroke-width="5"/><circle cx="${k+4}" cy="-52" r="6" fill="${B}"/>`;
  const boca=susto?`<ellipse cx="6" cy="-18" rx="9" ry="11" fill="${B}"/>`:amor?`<path d="M-15 -26 Q6 -18 27 -27 Q24 2 6 3 Q-12 2 -15 -26Z" fill="${B}"/><path d="M-4 -3 q10 -9 20 0" stroke="#e3123f" stroke-width="6"/>`:`<path d="M-6 -24 q13 13 26 0" stroke="${B}" stroke-width="5.5"/>`;
  const xf=d<0?x-58+1500*d:x-58,vf=d>-.6?`<g transform="translate(${f(xf)} ${f(y-104)}) rotate(${f(d<0?4:8+(d<.5?9*Math.sin(d*60)*(1-d*2):0))})">${flecha}</g>`:'';
  const sueltos=amor?Array.from({length:9},(_,k)=>{const q=e*.75-k*.13,n=Math.floor(q),u=q-n;if(q<0)return'';const X0=vuela?x-40-V*.55*u:x;return chico(X0+(k%2?1:-1)*(26+(k*17)%60)*(vuela?.5:1)*(1+u*.6),y-190-150*u*(vuela?.45:1)+(vuela?60:0),.14+.12*((k*7)%5)/5,lim(u*7)*lim((1-u)*2.5),k%3?ROSA:k%2?ORO:'#fff')}).join(''):'';
  const pum=anda&&l<.6?`<text x="${f(x+92)}" y="${f(-168-30*l)}" font-size="${l<.25?30:24}" font-weight="800" fill="#fff" stroke="${B}" stroke-width="7" paint-order="stroke" opacity="${f(lim((.6-l)*5))}">pum</text>`:'';
  const zas=susto?`<g transform="translate(${f(xc)} -262) rotate(-6) scale(${f(.5+.5*lim(d*9))})"><text font-size="64" font-weight="800" text-anchor="middle" fill="${ORO}" stroke="${B}" stroke-width="10" paint-order="stroke" opacity="${f(lim((SUSTO-d)*6))}">¡ZAS!</text></g>`:'';
  return{fin:vuela&&x-260>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="${f(x)}" cy="0" rx="${f(56+y*.18)}" ry="8" fill="#000" opacity=".3"/>${sueltos}
 <g transform="translate(${f(x)} ${f(y+(anda?-4*Math.abs(s):0))})">${vf?`<g transform="translate(${f(-x)} ${f(-y)})">${vf}</g>`:''}${pierna(-16,pie(-c,-s),vuela?24:0)}${pierna(16,pie(c,s),vuela?18:0)}
 <g transform="translate(0 -76) rotate(${f(anda?3*c:amor?7*Math.sin(t*4):0)}) scale(${G.toFixed(3)})">${amor?brazo(-58,-30,-22,-2,34):brazo(-60,-34,anda?-80-16*c:-104,anda?6:-86,10)}
 <path d="${FORMA}" fill="${ROSA}" stroke="${B}" stroke-width="6.5"/><path d="M-62 -58 Q-66 -84 -44 -90" stroke="${CLARO}" stroke-width="10"/><circle cx="-34" cy="-26" r="9" fill="#e3123f" opacity=".45"/><circle cx="46" cy="-26" r="8" fill="#e3123f" opacity=".45"/>${ojo(-13)}${ojo(25)}${boca}
 ${amor?brazo(60,-30,34,2,32):brazo(60,-34,anda?80+16*c:106,anda?6:-86,10)}</g></g>${pum}${zas}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/corazon.js =====
