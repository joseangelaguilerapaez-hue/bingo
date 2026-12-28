// Quien dice que pesca, sale en todas las pantallas: una bola con cara por cada cartón y número con el que pesca,
// que pasa por delante de toda la pantalla. Si se tocan, chocan y salen en diagonal. La que se pierde por abajo vuelve
// por arriba, y por un lado, por el contrario: mientras pesque o los segundos elegidos al abrir la partida.
// En el bocadillo, con cuántas pesca; en el cartel, quién es.
// Después de comun.js. Los dibujos (pesca/0.webp… 4.webp) son tiras de 10 fotogramas, un color cada una.
'use strict';
const Pesca=(()=>{
  const DIBUJOS=5,JUNTAS=12,MUCHAS=4,quieto=matchMedia('(prefers-reduced-motion: reduce)');
  let partida=0,linea=false,vida=0,dichas=new Set(),cola=[],reloj=0,turno=0,vivas=[],giro=0,antes=0,listas=false,vuelve=false;
  const caja=nodo('div');caja.id='pescas';caja.setAttribute('aria-hidden','true');document.body.append(caja);
  // Con el móvil bloqueado no se pregunta: lo que se haya dicho mientras tanto ya no es nuevo.
  document.addEventListener('visibilitychange',()=>{vuelve=true});
  function preparar(){if(listas)return;listas=true;for(let i=0;i<DIBUJOS;i++)new Image().src=`pesca/${i}.webp`}
  function suelta(){reloj=0;if(!cola.length)return;
    if(caja.childElementCount<JUNTAS){const{numero,cuantas,nombre,carton}=cola.shift(),b=nodo('div',null,'pesca'),c=nodo('div',null,'cara'),g=nodo('p','pesco con','globo');
      c.style.backgroundImage=`url(pesca/${numero%DIBUJOS}.webp)`;c.append(nodo('b',numero));g.append(nodo('b',cuantas));b.append(c,g,nodo('p',nombre,'cartel'));
      caja.append(b);echa(b,{numero,nombre,carton})}
    reloj=setTimeout(suelta,cola.length>6?1100:1500)}
  // Cada bola cae a su paso. «t» es el ancho del dibujo; «x» e «y», su esquina de arriba a la izquierda.
  // Entran por donde haya más sitio: por arriba o, si hay muchas, una de cada tres en diagonal por un lado.
  function echa(b,es){
    const ancho=caja.clientWidth,alto=caja.clientHeight,t=b.offsetWidth,sale=-b.offsetHeight;
    if(quieto.matches){b.es=es;b.style.left=[.5,0,1][turno++%3]*(ancho-t)+'px';setTimeout(()=>b.remove(),5000);return}
    const muchas=vivas.length+cola.length>=MUCHAS,v=(alto+t)/7*(muchas?.75+Math.random()*.6:1);
    const lado=muchas&&turno++%3===2,sitios=Array.from({length:8},()=>lado?{x:Math.random()<.5?-t:ancho,y:Math.random()*alto*.6}:{x:Math.random()*(ancho-t),y:sale});
    const hueco=s=>Math.min(1e9,...vivas.map(o=>Math.hypot(o.x-s.x,o.y-s.y))),{x,y}=sitios.reduce((a,s)=>hueco(s)>hueco(a)?s:a);
    vivas.push({b,...es,t,x,y,vx:lado?(x<0?1:-1)*v*.6:muchas?(Math.random()-.5)*110:0,vy:lado?v*.6:v,paso:v,nace:performance.now(),ya:new Set()});mueve();
    if(!giro){antes=performance.now();giro=requestAnimationFrame(cuadro)}}
  function mueve(){for(const o of vivas)o.b.style.transform=`translate(${o.x}px,${o.y}px)`}
  function cuadro(h){
    const s=Math.max(0,Math.min(.05,(h-antes)/1000)),ancho=caja.clientWidth,alto=caja.clientHeight;antes=h;
    for(const o of vivas){o.x+=o.vx*s;o.y+=o.vy*s}
    for(let i=0;i<vivas.length;i++)for(let j=i+1;j<vivas.length;j++)choca(vivas[i],vivas[j]);
    // Fuera del todo, con su bocadillo y su cartel. Vuelve al momento por el lado contrario, salvo que ya haya estado bastante.
    vivas=vivas.filter(o=>{
      const abajo=o.y>=alto+o.t*.45,izq=o.x<=-o.t*1.1,der=o.x>=ancho+o.t*.1;if(!abajo&&!izq&&!der)return true;
      if(h-o.nace>vida){o.b.remove();return false}
      if(vida===Infinity&&cola.length&&vivas.length>=JUNTAS){o.b.remove();cola.push({numero:o.numero,nombre:o.nombre,carton:o.carton,cuantas:+o.b.querySelector('.globo b').textContent});return false} // se turnan
      if(abajo)o.y=-o.b.offsetHeight;else o.x=izq?ancho+o.t*.09:-o.t*1.09;
      o.ya.clear();return true});
    mueve();giro=vivas.length?requestAnimationFrame(cuadro):0}
  // Dos que se tocan se separan en diagonal, cada una hacia su lado, sin dejar de caer. Entre ellas, una vez.
  function choca(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,toca=a.t*.8;if(dx*dx+dy*dy>toca*toca||a.ya.has(b))return;
    a.ya.add(b);b.ya.add(a);const lado=Math.abs(dx)>1?Math.sign(dx):Math.random()<.5?-1:1;
    for(const[o,d]of[[a,-lado],[b,lado]]){o.vx=d*o.paso*(.7+Math.random()*.5);o.vy=o.paso*(.55+Math.random()*.35);
      o.b.classList.remove('golpe');void o.b.offsetWidth;o.b.classList.add('golpe')}}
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
