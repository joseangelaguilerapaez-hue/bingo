// Distracción «cama»: una cama cruza a saltos con un señor dormido dentro. A mitad de camino pega uno tan grande que lo despierta.
// Lo carga distracciones.js.
'use strict';
{
// V: lo que avanza por segundo. T: lo que dura un salto; VUELO, la parte que va por el aire.
const V=245,T=.62,VUELO=.76,INICIO=-260,f=n=>n.toFixed(1),lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>(x=lim(x),x*x*(3-2*x));
const B='#2b0a10',HIERRO='#f2c14e',HIERRO2='#c98f1f',PIEL='#f5c09a';
const palo=(d,w=11)=>`<path d="${d}" stroke="${B}" stroke-width="${w+6}"/><path d="${d}" stroke="${HIERRO}" stroke-width="${w}"/>`;
const bola=(x,y,r=11)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${HIERRO}" stroke="${B}" stroke-width="4"/><circle cx="${x-3}" cy="${y-4}" r="3" fill="#fff" opacity=".8"/>`;
const PARCHES=['#4a90d9','#fff3d6','#f08a4b','#6cc08b','#fff3d6','#8a6fd1','#f4d35e','#4a90d9'];
function senor(despierto,gorro,ronca){
  return`<g transform="rotate(-58)"><path d="M-31 -8 Q-34 -40 0 -42 Q34 -40 31 -8 Q32 32 0 34 Q-32 32 -31 -8Z" fill="${PIEL}" stroke="${B}" stroke-width="5"/><circle cx="-32" cy="2" r="8" fill="${PIEL}" stroke="${B}" stroke-width="4"/><circle cx="32" cy="2" r="8" fill="${PIEL}" stroke="${B}" stroke-width="4"/>
  ${despierto?`<circle cx="-12" cy="-6" r="10" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="12" cy="-6" r="10" fill="#fff" stroke="${B}" stroke-width="3.5"/><circle cx="-12" cy="-6" r="3.5" fill="${B}"/><circle cx="12" cy="-6" r="3.5" fill="${B}"/><ellipse cx="0" cy="24" rx="7" ry="8" fill="${B}"/>`:`<path d="M-20 -6 Q-12 2 -5 -6 M5 -6 Q12 2 20 -6" stroke="${B}" stroke-width="4" fill="none"/><ellipse cx="0" cy="25" rx="${f(4+3*ronca)}" ry="${f(3+4*ronca)}" fill="${B}"/>`}
  <ellipse cx="0" cy="6" rx="8" ry="7" fill="#e8967a" stroke="${B}" stroke-width="3"/><path d="M0 13 Q-12 6 -24 17 Q-12 24 0 17 Q12 24 24 17 Q12 6 0 13Z" fill="#f4f1ea" stroke="${B}" stroke-width="3"/>
  <g transform="translate(0 ${f(-gorro)})"><path d="M-33 -20 Q-30 -62 -4 -70 Q-40 -98 -72 ${f(-72-gorro*.8)} Q-40 -66 -33 -20 M-33 -20 Q-28 -58 -2 -70 Q30 -58 33 -20Z" fill="#3f6fc4" stroke="${B}" stroke-width="4.5"/><circle cx="-74" cy="${f(-70-gorro*.8)}" r="11" fill="#fff" stroke="${B}" stroke-width="4"/><path d="M-34 -22 Q0 -36 34 -22" stroke="${B}" stroke-width="17"/><path d="M-34 -22 Q0 -36 34 -22" stroke="#fff" stroke-width="10"/></g></g>`}
Distracciones.dibujos.cama=(t,ancho)=>{
  const x=INICIO+V*t,n=Math.floor(t/T),q=t/T-n,gordo=Math.round((ancho/2-INICIO)/V/T-.5),es=n===gordo,alto=es?135:46,w=q/VUELO,vuela=w<1;
  const y=vuela?-alto*4*w*(1-w):0,s=vuela?0:Math.sin(Math.PI*(w-1)/(1/VUELO-1)),gira=vuela?-7*Math.cos(Math.PI*w)*(es?1.7:1):0,cae=vuela?2*w-1:0;
  // Al bajar la cama, el señor se queda un poco en el aire.
  const sube=vuela?Math.sin(Math.PI*lim((w-.3)/.7))*(es?82:16):0,despierto=es&&w>.28||n===gordo+1&&q<.55,ronca=.5+.5*Math.sin(t*5);
  const manta=-cae*(es?16:9),hem=[-86,-50,-14,22,58,94,130,166].map((a,i)=>[a,-48+manta*(i%2?1.2:.6)+(i%2?7:0)]);
  const bulto=sube*.55;
  const cubre=`M-86 -104 Q-60 ${f(-150-bulto)} 0 ${f(-134-bulto*.7)} Q70 -126 112 ${f(-140-bulto*.2)} Q150 -140 166 -104 L166 ${f(hem[7][1])} ${[...hem].reverse().slice(1).map(([a,b])=>`Q${a+18} ${f(b+12)} ${a} ${f(b)}`).join(' ')}Z`;
  const zetas=despierto?'':[0,1,2].map(k=>{const e=((t/1.5+k/3)%1);return`<text x="${f(x-120-70*e+12*Math.sin(e*7))}" y="${f(y-175-120*e)}" font-size="${f(22+30*e)}" font-weight="800" fill="#fff" stroke="${B}" stroke-width="5" paint-order="stroke" opacity="${f(lim(e*5)*lim((1-e)*3))}">Z</text>`}).join('');
  const polvo=q=>[-1,1].map(k=>[0,1].map(j=>`<circle cx="${f(x-V*T*q+k*(165+60*q+j*26))}" cy="${f(-10-22*q-j*8)}" r="${f((13-j*4)*(.6+q))}" fill="#fff" opacity="${f(.7*(1-q))}"/>`).join('')).join('');
  const caida=vuela?(n>0?w*VUELO+1-VUELO:1):q-VUELO;
  const susto=es&&w>.3?`<g transform="translate(${f(x+10)} ${f(y-215)}) rotate(8)"><text font-size="58" font-weight="800" text-anchor="middle" fill="#ffd23f" stroke="${B}" stroke-width="9" paint-order="stroke">¡Ay!</text></g>`:'';
  return{fin:x-330>ancho,svg:`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="${f(x)}" cy="0" rx="${f(190+y*.55)}" ry="10" fill="#000" opacity="${f(.3+y*.0012)}"/>${caida<.55&&caida>=0?polvo(caida/.55):''}${zetas}
 <g transform="translate(${f(x)} ${f(y)}) scale(${f(100+5*s)/100} ${(1-.1*s).toFixed(3)}) rotate(${f(gira)} 0 -60)">
 ${palo('M-182 -6 L-182 -190 M-150 -70 L-150 -196')}${palo('M-182 -180 Q-166 -222 -150 -180',9)}${bola(-182,-196)}${bola(-150,-200,8)}
 <path d="M-178 -108 L172 -108 L172 -62 L-178 -62Z" fill="#fff8ea" stroke="${B}" stroke-width="5"/><path d="M-150 -62 L-150 -108 M-128 -62 L-128 -108 M-106 -62 L-106 -108" stroke="#8fb6de" stroke-width="7"/>
 <path d="M-180 -56 L176 -56" stroke="${B}" stroke-width="17"/><path d="M-180 -56 L176 -56" stroke="${HIERRO2}" stroke-width="10"/>
 <path d="M-172 ${f(-112)} Q-180 -142 -146 -144 Q-104 -150 -80 -138 Q-66 -122 -84 -108Z" fill="#fff" stroke="${B}" stroke-width="5"/>
 ${sube>14?[['#2b0a10',52],['#fff',42],['#7fb2ee',26],['#fff',12]].map(([c,g])=>`<path d="M-40 -112 Q-62 ${f(-120-sube*.45)} -92 ${f(-124-sube)}" stroke="${c}" stroke-width="${g}" stroke-linecap="butt"/>`).join(''):''}
 <g transform="translate(-112 ${f(-140-sube)}) rotate(${f(sube*.25)})">${senor(despierto,es?sube*.35:sube*.2,ronca)}</g>
 <clipPath id="cama-manta"><path d="${cubre}"/></clipPath><g clip-path="url(#cama-manta)"><path d="${cubre}" fill="#4a90d9"/>${PARCHES.map((c,i)=>`<path d="M${-90+i*36} -240 l36 0 l0 118 l-36 0Z" fill="${c}"/><path d="M${-90+i*36} -122 l36 0 l0 150 l-36 0Z" fill="${PARCHES[(i+3)%8]}"/>`).join('')}<path d="M-90 -122 L180 -122 ${[1,2,3,4,5,6,7].map(i=>`M${-90+i*36} -240 l0 270`).join(' ')}" stroke="${B}" stroke-width="2" stroke-dasharray="6 7" opacity=".55"/></g>
 <path d="${cubre}" stroke="${B}" stroke-width="5"/><path d="M-90 -106 Q-64 ${f(-150-bulto)} -40 ${f(-143-bulto)}" stroke="${B}" stroke-width="20"/><path d="M-90 -106 Q-64 ${f(-150-bulto)} -40 ${f(-143-bulto)}" stroke="#fff" stroke-width="12"/>
 ${palo('M178 -6 L178 -138')}${bola(178,-146)}${bola(-182,-4,8)}${bola(178,-4,8)}
 </g>${susto}</g>`}};
}

// ===== FIN DEL ARCHIVO web/distracciones/cama.js =====
