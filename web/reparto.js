// Repartir los premios con la venta cerrada (después de comun.js y canto.js).
'use strict';
// Canta la pantalla donde se pulsa. «quienCanta» lo cambia la de juego.
let quienCanta=()=>Canto.esta;
// El reparto de los premios, en cartones: así no hay céntimos sueltos. Lo que no va a la línea ni al acumulado es del bingo.
// La llenan la pantalla de control y la de juego de quien dirige, que traen «accion» y «ocupado».
let reparto={};
// Cómo van las compras, para quien dirige: quién ha pulsado «Finalizar compra» y a quién se espera.
$('compras').innerHTML='<h2 id="ctitulo"></h2><p id="ctexto" role="status"></p><button type="button" id="ccerrar" class="principal">Cerrar la venta y repartir</button>';
const ESTA_COMPRA={FINALIZADA:'ha finalizado',COMPRANDO:'comprando',FUERA:'ha salido del juego'};
function comprasListas(d){const c=d.compradores??[];return c.some(x=>x.cartones)&&c.some(x=>x.compra==='FINALIZADA')&&!c.some(x=>x.compra==='COMPRANDO')}
function pintarCompras(d,ve=true){
  const c=(d.compradores??[]).filter(x=>x.compra!=='FUERA');$('compras').hidden=!ve||!c.length;if($('compras').hidden)return;
  const abierta=d.partida?.estado==='ABIERTA',faltan=c.filter(x=>x.compra==='COMPRANDO').map(x=>x.nombre),listas=comprasListas(d),pon=(q,t)=>{if($(q).textContent!==t)$(q).textContent=t};
  $('compras').classList.toggle('listas',listas);
  pon('ctitulo',listas?'Todos han terminado de comprar':abierta?'Compra de cartones':'Cartones para la próxima');
  pon('ctexto',`Han finalizado ${c.length-faltan.length} de ${c.length}.`+(faltan.length?` ${faltan.length>1?'Faltan':'Falta'} ${lista(faltan)}.`:listas?abierta?' Ya puedes repartir los premios.':' Abre la partida: se les compran los cartones y ya puedes repartir los premios.':''));
  $('ccerrar').hidden=!abierta||!listas&&!!$('cventa');$('ccerrar').disabled=ocupado||!d.partida?.vendidos}
$('ccerrar').onclick=()=>accion(()=>Juego.hacer('venta/cerrar'));
$('reparto').innerHTML=`
  <h2>Reparto de premios</h2>
  <p id="rinfo"></p>
  <div class="premio"><label for="plinea">Línea (€)</label><button type="button" class="suave" data-que="linea" data-pasos="-1" aria-label="Menos para la línea">−</button><input id="plinea" inputmode="decimal" autocomplete="off"><button type="button" class="suave" data-que="linea" data-pasos="1" aria-label="Más para la línea">+</button></div>
  <div class="premio"><label for="pacumulado">Al acumulado (€)</label><button type="button" class="suave" data-que="acumulado" data-pasos="-1" aria-label="Menos para el acumulado">−</button><input id="pacumulado" inputmode="decimal" autocomplete="off"><button type="button" class="suave" data-que="acumulado" data-pasos="1" aria-label="Más para el acumulado">+</button></div>
  <div class="premio"><span>Bingo</span><output id="pbingo" for="plinea pacumulado"></output></div>
  <p id="rnota" class="gris"></p>
  <div class="fila"><button type="button" id="reabrir" class="suave">Vender 1 minuto más</button><button type="button" id="empezar" class="principal">Empezar la partida</button></div>`;
function pintarReparto(p){
  $('reparto').hidden=p?.estado!=='REPARTO'||!p.propuesta;if($('reparto').hidden)return;
  const precio=Math.round(p.precio*100),en=x=>Math.round(x*100/precio),de=`${p.id}-${p.recaudado}`;
  if(reparto.de!==de)reparto={de,precio,total:en(p.recaudado),linea:en(p.propuesta.linea),acumulado:en(p.propuesta.acumulado)};
  const euro=n=>euros(n*precio/100),bingo=reparto.total-reparto.linea-reparto.acumulado;
  $('rinfo').textContent=`Venta cerrada: ${cuantos(p.vendidos,'cartón','cartones')} de ${cuantos(p.jugadores,'jugador','jugadores')}. Hay ${euros(p.recaudado)} para repartir.`;
  for(const q of['linea','acumulado']){const c=$('p'+q);if(document.activeElement!==c)c.value=(reparto[q]*precio/100).toFixed(2).replace('.',',')}
  $('pbingo').textContent=euro(bingo);$('rnota').textContent=`De ${euro(1)} en ${euro(1)}, lo que vale un cartón. El bingo se lleva lo que queda.`;
  for(const b of document.querySelectorAll('#reparto [data-que]'))b.disabled=ocupado||(+b.dataset.pasos<0?!reparto[b.dataset.que]:bingo<=1);
  $('empezar').disabled=$('reabrir').disabled=ocupado}
// Siempre queda al menos un cartón para el bingo.
const ponerPremio=(que,n)=>{const otro=reparto[que==='linea'?'acumulado':'linea'];reparto[que]=Math.max(0,Math.min(n,reparto.total-otro-1));Juego.pintar(Juego.datos)};
for(const b of document.querySelectorAll('#reparto [data-que]'))b.onclick=()=>ponerPremio(b.dataset.que,reparto[b.dataset.que]+ +b.dataset.pasos);
for(const q of['linea','acumulado'])$('p'+q).onchange=$('p'+q).onblur=e=>{const x=Number(e.target.value.replace(/[\s€]/g,'').replace(',','.'));e.target.value='';ponerPremio(q,Number.isFinite(x)?Math.round(x*100/reparto.precio):reparto[q]);e.target.value=(reparto[q]*reparto.precio/100).toFixed(2).replace('.',',')};
$('reabrir').onclick=()=>accion(()=>Juego.hacer('aplazar'));
// «Intro» en el teclado del móvil solo acaba de escribir: no empieza la partida.
$('reparto').onsubmit=e=>{e.preventDefault();document.activeElement?.blur()};
$('empezar').onclick=()=>{preparar();const euro=n=>(n*reparto.precio/100).toFixed(2);
  accion(()=>Juego.hacer('empezar',{control:quienCanta(),linea:euro(reparto.linea),acumulado:euro(reparto.acumulado)}))};

// ===== FIN DEL ARCHIVO web/reparto.js =====
