// Quien dice que pesca, sale en todas las pantallas: una bola con cara por cada cartón y número con el que pesca,
// por delante de toda la pantalla. Entran por cualquier borde hacia el centro, donde chocan y rebotan, también en los lados y arriba. La que se pierde por abajo vuelve
// a entrar por otro sitio, mientras pesque o los segundos elegidos al abrir la partida.
// En el bocadillo, con cuántas pesca; en el cartel, quién es.
// Contra las distracciones también rebotan. Después de comun.js y distracciones.js. Los dibujos (pesca/0.webp… 4.webp) son tiras de 10 fotogramas, un color cada una.
'use strict';
const Pesca=(()=>{
  const DIBUJOS=5,JUNTAS=12,MUCHAS=4,quieto=matchMedia('(prefers-reduced-motion: reduce)');
  let partida=0,linea=false,vida=0,dichas=new Set(),cola=[],reloj=0,turno=0,vivas=[],giro=0,antes=0,rumbo=Math.random()*7,parejas=0,listas=false,vuelve=false;
  const caja=nodo('div');caja.id='pescas';caja.setAttribute('aria-hidden','true');document.body.append(caja);
  // Con el móvil bloqueado no se pregunta: lo que se haya dicho mientras tanto ya no es nuevo.
  document.addEventListener('visibilitychange',()=>{vuelve=true});
  function preparar(){if(listas)return;listas=true;for(let i=0;i<DIBUJOS;i++)new Image().src=`pesca/${i}.webp`}
  function suelta(){reloj=0;if(!cola.length)return;
    if(caja.childElementCount<JUNTAS){const{numero,cuantas,nombre,carton}=cola.shift(),b=nodo('div',null,'pesca'),c=nodo('div',null,'cara'),g=nodo('p','pesco con','globo');
      c.style.backgroundImage=`url(pesca/${numero%DIBUJOS}.webp)`;c.append(nodo('b',numero));g.append(nodo('b',cuantas));b.append(c,g,nodo('p',nombre,'cartel'));
      caja.append(b);echa(b,{numero,nombre,carton})}
    reloj=setTimeout(suelta,cola.length>6?1100:1500)}
  // Cada bola entra por un borde, cualquiera, y va hacia el centro, donde se cruza con las demás. «t» es el ancho del dibujo;
  // «h», el alto con su cartel; «x» e «y», su esquina de arriba a la izquierda.
  function echa(b,es){
    const ancho=caja.clientWidth,alto=caja.clientHeight,t=b.offsetWidth,h=b.offsetHeight;
    if(quieto.matches){b.es=es;b.style.left=[.5,0,1][turno++%3]*(ancho-t)+'px';setTimeout(()=>b.remove(),5000);return}
    const muchas=vivas.length+cola.length>=MUCHAS,o={b,...es,t,h,paso:(alto+t)/7*(muchas?.75+Math.random()*.6:1),nace:performance.now(),golpe:0};
    entra(o);vivas.push(o);mueve();
    if(!giro){antes=performance.now();giro=requestAnimationFrame(cuadro)}}
  // Desde dónde entra cada una, fuera del todo de la pantalla, con su bocadillo y su cartel.
  const bordes=o=>({izq:-o.t*1.1,der:caja.clientWidth+o.t*.1,sube:-o.h,baja:caja.clientHeight+o.t*.45});
  // De dos en dos, cada una enfrente de la otra; la pareja siguiente, por otro sitio. «rumbo»: dónde cae en el contorno.
  function entra(o){
    rumbo+=(parejas++%2?Math.PI:2.4)+(Math.random()-.5)*.5;
    const l=bordes(o),c=Math.cos(rumbo),s=Math.sin(rumbo),m=.499/Math.max(Math.abs(c),Math.abs(s));
    o.x=(l.izq+l.der)/2+c*m*(l.der-l.izq);o.y=(l.sube+l.baja)/2+s*m*(l.baja-l.sube);
    const dx=(caja.clientWidth-o.t)/2+(Math.random()-.5)*o.t*.5-o.x,dy=(caja.clientHeight-o.h)/2+(Math.random()-.5)*o.t*.5-o.y;
    lanza(o,dx,dy)}
  function lanza(o,dx,dy){const d=Math.hypot(dx,dy)||1;o.vx=dx/d*o.paso;o.vy=dy/d*o.paso}
  function mueve(){for(const o of vivas)o.b.style.transform=`translate(${o.x}px,${o.y}px)`}
  function cuadro(h){
    const s=Math.max(0,Math.min(.05,(h-antes)/1000));antes=h;
    for(const o of vivas){o.x+=o.vx*s;o.y+=o.vy*s;
      // Los lados y arriba son paredes. Cada rebote la baja un poco, para que ninguna se quede yendo de lado a lado.
      const lado=o.vx<0?o.x<0:o.x>caja.clientWidth-o.t;if(lado){lanza(o,-o.vx,o.vy+o.paso*.3);golpea(o,h)}
      if(o.vy<0&&o.y<o.t*.45){lanza(o,o.vx,-o.vy);golpea(o,h)}
      if(h-o.nace>vida)lanza(o,o.vx,o.vy+o.paso*2*s)} // ya ha estado bastante: se va yendo hacia abajo
    for(let i=0;i<vivas.length;i++)for(let j=i+1;j<vivas.length;j++)choca(vivas[i],vivas[j],h);
    const figuras=Distracciones.donde();for(const f of figuras)for(const o of vivas)topa(o,f,s,h);
    // Solo se pierden por abajo. Vuelve al momento por otro sitio, salvo que ya haya estado bastante.
    vivas=vivas.filter(o=>{
      if(o.y<bordes(o).baja)return true;
      if(h-o.nace>vida){o.b.remove();return false}
      if(vida===Infinity&&cola.length&&vivas.length>=JUNTAS){o.b.remove();cola.push({numero:o.numero,nombre:o.nombre,carton:o.carton,cuantas:+o.b.querySelector('.globo b').textContent});return false} // se turnan
      entra(o);return true});
    mueve();giro=vivas.length?requestAnimationFrame(cuadro):0}
  // Dos que se tocan rebotan como dos bolas de billar: cambian lo que llevaban una hacia la otra. Si ya se separan, nada.
  function choca(a,b,h){
    let dx=b.x-a.x,dy=b.y-a.y;const d=Math.hypot(dx,dy);if(d>a.t*.8)return;
    if(d<1){dx=1;dy=0}else{dx/=d;dy/=d}
    const va=a.vx*dx+a.vy*dy,vb=b.vx*dx+b.vy*dy;if(va<=vb)return;
    // Siguen a su paso de siempre, y siempre se apartan un poco: ni se quedan paradas ni van pegadas.
    for(const[o,sale]of[[a,Math.min(vb-va,-a.paso*.4)],[b,Math.max(va-vb,b.paso*.4)]]){lanza(o,o.vx+sale*dx,o.vy+sale*dy);golpea(o,h)}}
  // Contra una distracción: la bola rebota y el dibujo sigue a lo suyo. Si le viene encima, la va apartando.
  function topa(o,f,s,h){
    const r=o.t*.36,cx=o.x+o.t/2,cy=o.y+o.t*.4,px=Math.max(f.x,Math.min(f.x2,cx)),py=Math.max(f.y,Math.min(f.y2,cy));
    let nx=cx-px,ny=cy-py,d=Math.hypot(nx,ny),hondo=r-d;if(hondo<=0)return;
    if(d>.01){nx/=d;ny/=d}
    else{ // el centro ya está dentro: sale por el lado que tenga más cerca
      const por=[[cx-f.x,-1,0],[f.x2-cx,1,0],[cy-f.y,0,-1],[f.y2-cy,0,1]].reduce((a,b)=>b[0]<a[0]?b:a);hondo=por[0]+r;nx=por[1];ny=por[2]}
    const aparta=Math.min(hondo,o.paso*4*s);o.x+=nx*aparta;o.y+=ny*aparta;
    const v=o.vx*nx+o.vy*ny;if(v<0){lanza(o,o.vx-2*v*nx,o.vy-2*v*ny);golpea(o,h)}}
  function golpea(o,h){if(h-o.golpe<250)return;o.golpe=h;o.b.classList.remove('golpe');void o.b.offsetWidth;o.b.classList.add('golpe')}
  function limpiar(){cola=[];vivas=[];caja.replaceChildren()}
  const quita=f=>{cola=cola.filter(o=>!f(o));for(const b of[...caja.children])if(b.es&&f(b.es))b.remove();vivas=vivas.filter(o=>{if(!f(o))return true;o.b.remove();return false})};
  return{limpiar,
    // «sale»: si esa pantalla lo enseña ahora. Las que duran unos segundos no se repiten al entrar o al volver a mirar;
    // las que no tienen límite están mientras alguien pesque.
    mirar(p,sale=true){
      if(p?.infografia_pesca===false){p={...p,pescas:null};dichas.clear()} // se eligió no verlas al abrir la partida
      if(p?.pescas)preparar();
      if(p?.id!==partida||!!p?.linea_cantada!==linea){limpiar();dichas.clear();vuelve||=p?.id!==partida;partida=p?.id;linea=!!p?.linea_cantada}
      vida=p?.segundos_pesca?p.segundos_pesca*1000:Infinity;
      // Con qué pesca cada cartón: todo lo que se ha dicho, menos lo que ya ha salido. Dos cartones con el mismo número, dos bolas.
      const salidos=new Set(p?.bolas),pescan=new Map();
      for(const x of['EN_JUEGO','PARADA','ESPERA'].includes(p?.estado)?p.pescas??[]:[])for(const n of x.numeros)if(!salidos.has(n)){if(!pescan.has(x.carton))pescan.set(x.carton,{nombre:x.nombre,numeros:new Set()});pescan.get(x.carton).numeros.add(n)}
      const cuantas={};for(const{nombre,numeros}of pescan.values())cuantas[nombre]=(cuantas[nombre]??0)+numeros.size;
      quita(o=>!pescan.get(o.carton)?.numeros.has(o.numero));
      for(const o of vivas){const n=String(cuantas[o.nombre]),g=o.b.querySelector('.globo b');if(g.textContent!==n)g.textContent=n}
      const mira=sale&&!document.hidden,calla=vida<Infinity&&(!mira||vuelve);if(!mira){limpiar();if(vida===Infinity)dichas.clear()}
      for(const[carton,{nombre,numeros}]of pescan)for(const numero of numeros){const k=numero+' '+carton;if(dichas.has(k)||!mira&&!calla)continue;dichas.add(k);if(!calla)cola.push({numero,nombre,carton})}
      for(const o of cola)o.cuantas=cuantas[o.nombre];
      if(mira)vuelve=false;if(cola.length&&!reloj)suelta()},
    // Cuántos cartones pescan ahora mismo.
    pintar(p){const n=p.pescando;$('pescando').hidden=n==null;const t=`Pescando: ${n}`;if($('pescando').textContent!==t)$('pescando').textContent=t}}})();

// ===== FIN DEL ARCHIVO web/pesca.js =====
