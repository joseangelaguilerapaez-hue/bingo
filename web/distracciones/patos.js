// Distracción «patos»: un pato y una pata cruzan andando de izquierda a derecha. Lo carga distracciones.js.
'use strict';
{
// V: lo que avanzan por segundo. CY: lo que dura un paso. Van juntos: si se cambia uno solo, los pies resbalan.
const V=264,CY=.62,G=0,f=n=>n.toFixed(2);
const M={body:'#b9bec4',belly:'#d9dce0',breast:'#6e4128',wing:'#9a9188',wing2:'#7f766e',head:'#1f7a4d',head2:'#2f9d66',ring:'#fff',tail:'#2c2f33',bill:'#f0b429',bill2:'#cf9216',leg:'#f28c28',leg2:'#c96d16',spec:'#3d5fc4',male:1};
const F={body:'#b98a5b',belly:'#d9b588',breast:'#a87546',wing:'#8f6540',wing2:'#74502f',head:'#a87a4e',head2:'#bd9063',tail:'#74502f',bill:'#e8973a',bill2:'#c27622',leg:'#f28c28',leg2:'#c96d16',spec:'#3d5fc4'};
function pata(p,hx,col,hipY){p=((p%1)+1)%1;const S=V*CY/2/2;let x,y=0,r=0;
 if(p<.5)x=S-p*2*2*S;else{const q=(p-.5)*2,e=q*q*(3-2*q);x=-S+2*S*e;y=-26*Math.sin(Math.PI*q);r=32*Math.sin(Math.PI*q)*(1-q)*1.5-10*q*Math.sin(Math.PI*q)}
 const ax=hx+x,ay=y-9,kx=(hx+ax)/2-7,ky=(hipY+ay)/2;
 return `<path d="M${f(hx)} ${f(hipY)} Q${f(kx)} ${f(ky)} ${f(ax)} ${f(ay)}" stroke="${col}" stroke-width="11" fill="none" stroke-linecap="round"/><g transform="translate(${f(ax)} ${f(ay)}) rotate(${f(r)})"><path d="M-9 -4 Q2 -8 12 -2 L36 4 Q40 9 34 9 L-8 9 Q-14 5 -9 -4Z" fill="${col}"/></g>`}
function pato(c,x,t,ph,sc,blink,quack){const p=t/CY+ph,a=2*Math.PI*p,bob=-5*Math.abs(Math.sin(a)),rot=2.6*Math.sin(a),hx=6*Math.sin(2*a+.6),hy=2.5*Math.cos(2*a),tw=5*Math.sin(2*a);
 return `<g transform="translate(${f(x)} ${G}) scale(${sc})">${pata(p+.5,10,c.leg2,-72+bob)}${pata(p,-6,c.leg,-66+bob)}
 <g transform="translate(0 ${f(bob)}) rotate(${f(rot)} 0 -80)">
 <g transform="rotate(${f(tw)} -95 -125)"><path d="M-80 -150 Q-125 -160 -160 -182 Q-150 -140 -90 -100Z" fill="${c.tail}"/>${c.male?'<path d="M-112 -154 Q-140 -190 -112 -196 Q-98 -194 -106 -182" fill="none" stroke="#2c2f33" stroke-width="8" stroke-linecap="round"/>':''}</g>
 <path d="M-125 -152 Q-70 -172 10 -166 Q70 -170 98 -150 Q124 -118 92 -82 Q58 -50 -8 -52 Q-88 -56 -125 -152Z" fill="${c.body}"/>
 <path d="M-98 -108 Q-20 -70 104 -104 Q88 -72 60 -62 Q30 -51 -8 -52 Q-66 -55 -98 -108Z" fill="${c.belly}"/>
 <path d="M62 -150 Q92 -160 104 -142 Q118 -108 88 -79 Q74 -66 58 -61 Q76 -112 62 -150Z" fill="${c.breast}"/>
 <g transform="translate(${f(hx)} ${f(hy)})"><path d="M44 ${f(-150-hy)} Q66 -190 64 -236 L112 -232 Q104 -190 108 ${f(-132-hy)} Q80 -112 44 ${f(-150-hy)}Z" fill="${c.head}"/>
 ${c.male?'<path d="M59 -186 Q82 -172 106 -178 L107 -166 Q80 -158 54 -174Z" fill="#fff"/>':''}
 <path d="M120 -244 Q150 -242 172 ${f(-228+quack*9)} Q174 ${f(-220+quack*10)} 160 ${f(-221+quack*9)} Q138 -222 118 -226Z" fill="${c.bill2}"/>
 <path d="M118 -262 Q140 -258 154 -244 Q172 -240 178 -232 Q176 -226 160 -228 Q140 -232 116 -232Z" fill="${c.bill}" transform="rotate(${f(-quack*9)} 118 -240)"/><path d="M137 -249 l7 3" stroke="${c.bill2}" stroke-width="3.5" stroke-linecap="round"/>
 <ellipse cx="92" cy="-250" rx="38" ry="34" fill="${c.head}"/><path d="M62 -262 Q78 -284 108 -276 Q92 -270 62 -262Z" fill="${c.head2}"/>
 ${c.male?'':'<path d="M70 -254 Q96 -262 124 -250" stroke="#74502f" stroke-width="6" fill="none" stroke-linecap="round"/>'}
 ${blink?'<path d="M96 -256 Q104 -251 112 -256" stroke="#151515" stroke-width="4" fill="none" stroke-linecap="round"/>':'<circle cx="104" cy="-257" r="8" fill="#fff"/><circle cx="105.5" cy="-257" r="6" fill="#151515"/><circle cx="108" cy="-259.5" r="2" fill="#fff"/>'}</g>
 <g transform="rotate(${f(1.5*Math.sin(2*a+1))} 40 -140)"><path d="M48 -146 Q20 -164 -40 -156 Q-90 -152 -134 -150 Q-104 -98 -40 -88 Q30 -84 48 -146Z" fill="${c.wing}"/>
 <path d="M-104 -126 Q-70 -118 -34 -120 Q-40 -104 -58 -93 Q-88 -102 -104 -126Z" fill="${c.spec}"/><path d="M-108 -131 Q-70 -122 -32 -124" stroke="#fff" stroke-width="5" fill="none"/>
 <path d="M26 -138 Q8 -118 -14 -128 M-2 -142 Q-20 -126 -42 -136" stroke="${c.wing2}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
 </g></g>`}
const parpadea=(t,a)=>a.some(b=>t>b&&t<b+.13),pico=(t,a)=>Math.max(0,...a.map(b=>t>b&&t<b+.26?Math.sin((t-b)/.26*Math.PI):0));
// Parpadean y abren el pico cada 5 segundos.
Distracciones.dibujos.patos=(t,ancho)=>{const x=-190+V*t,c=t%5;return{fin:x-500>ancho,
  svg:pato(F,x-345,t,.37,.9,parpadea(c,[1.2,3.4]),pico(c,[2.2,2.55]))+pato(M,x,t,0,1,parpadea(c,[.6,2.9]),pico(c,[3.4,3.75]))}};
}

// ===== FIN DEL ARCHIVO web/distracciones/patos.js =====
