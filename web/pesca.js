// Quien dice que pesca, sale en todas las pantallas: una bola con cara por cada número con el que pesca,
// que cae por delante de la partida. En el bocadillo, con cuántas pesca; en el cartel, quién es.
// Después de comun.js. Los dibujos (pesca/0.webp… 4.webp) son tiras de 10 fotogramas, un color cada una.
'use strict';
const Pesca=(()=>{
  const DIBUJOS=5,CARRILES=[.5,.12,.88,.3,.7],JUNTAS=10;
  let partida=0,visto=0,cola=[],reloj=0,turno=0,listas=false,vuelve=false;
  const caja=nodo('div');caja.id='pescas';caja.setAttribute('aria-hidden','true');document.body.append(caja);
  // Con el móvil bloqueado no se pregunta: lo que se haya dicho mientras no cae al volver.
  document.addEventListener('visibilitychange',()=>{vuelve=true});
  function preparar(){if(listas)return;listas=true;for(let i=0;i<DIBUJOS;i++)new Image().src=`pesca/${i}.webp`}
  function suelta(){reloj=0;if(!cola.length)return;
    if(caja.childElementCount<JUNTAS){const{numero,cuantas,nombre}=cola.shift(),b=nodo('div',null,'pesca'),c=nodo('div',null,'cara'),g=nodo('p','pesco con','globo');
      c.style.backgroundImage=`url(pesca/${numero%DIBUJOS}.webp)`;c.append(nodo('b',numero));g.append(nodo('b',cuantas));b.append(c,g,nodo('p',nombre,'cartel'));
      b.style.setProperty('--x',CARRILES[turno++%CARRILES.length]);b.onanimationend=e=>{if(e.target===b)b.remove()};caja.append(b)}
    reloj=setTimeout(suelta,cola.length>6?700:950)}
  function limpiar(){cola=[];caja.replaceChildren()}
  return{limpiar,
    // «sale»: si esa pantalla lo enseña ahora. Lo que se dijo antes de entrar, o sin mirar, no se repite.
    mirar(p,sale=true){
      const l=p?.pescas??[],ultima=l.at(-1)?.id??0;if(p?.pescas)preparar();
      if(p?.id!==partida){partida=p?.id;visto=ultima;limpiar();return}
      if(!sale||document.hidden||vuelve||['TERMINADA','CANCELADA'].includes(p?.estado))limpiar();
      else for(const x of l)if(x.id>visto)for(const numero of x.numeros)cola.push({numero,cuantas:x.numeros.length,nombre:x.nombre});
      if(!document.hidden)vuelve=false;visto=Math.max(visto,ultima);if(cola.length&&!reloj)suelta()},
    // Cuántos jugadores pescan ahora mismo.
    pintar(p){const n=p.pescando;$('pescando').hidden=n==null;const t=`Pescando: ${n}`;if($('pescando').textContent!==t)$('pescando').textContent=t}}})();

// ===== FIN DEL ARCHIVO web/pesca.js =====
