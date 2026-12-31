// Pantalla de control: abre la partida, canta los números y enseña quién gana.
// Lo de cantar está en canto.js.
'use strict';
const CADA=n=>!n?'no':n===1?'en todas las bolas':`cada ${n} bolas`;
let partidaVista=0,ocupado=false;
const mia=Canto.mia;
cantando=()=>Canto.canta;encendida=Canto.encendida;Juego.siempre=true;muestra=()=>Juego.datos?.partida?.bolas.at(-1)??73;
alCaducar=()=>{location.href='admin.html'};
Canto.alFallar=c=>avisarUnRato(`${c.nombre} ha cantado ${NOMBRES[c.tipo]} y no ${c.tipo==='LINEA'?'la':'lo'} tiene.`);

Juego.pintar=d=>{
  const p=d.partida,e=p?.estado,viva=['EN_JUEGO','PARADA','ESPERA'].includes(e),acabada=!p||['TERMINADA','CANCELADA'].includes(e);
  $('acumulado').textContent=euros(d.acumulado);$('recaudado').hidden=!p;if(p)$('recaudado').lastElementChild.textContent=euros(e==='CANCELADA'?0:p.recaudado);
  if(p?.id!==partidaVista){partidaVista=p?.id;if(viva)avisar('')}
  Canto.mirar(d);const canta=Canto.canta;
  if(!encendida())despierta(false);else if(!pantalla)despierta(true);
  const bolas=p&&e!=='CANCELADA'?p.bolas:[],ultima=bolas.at(-1);
  pintarTablero(bolas);
  $('tirada').hidden=!viva;
  Pesca.mirar(p);Distracciones.mirar(p,canta);if(viva){pintarMote(p);Pesca.pintar(p);if($('ultima').textContent!==String(ultima??'–')){$('ultima').textContent=ultima??'–';$('ultima').classList.remove('sale');void $('ultima').offsetWidth;$('ultima').classList.add('sale')}
    $('previas').replaceChildren(...bolas.slice(-6,-1).reverse().map(n=>nodo('li',n)));
    const todas=bolas.length>=90;
    $('estado').textContent=e==='ESPERA'?'Comprobando':todas&&!canta?'Ya han salido los 90 números':e==='PARADA'?`Parada · ${bolas.length} de 90`:canta?`${bolas.length} de 90`:p.control&&!mia()?`${bolas.length} de 90 · canta otra pantalla`:'En pausa: pulsa Seguir';
    $('seguir').disabled=ocupado||canta||todas&&!Canto.aMedias||e==='ESPERA';$('parar').disabled=!canta;$('repetir').disabled=canta||!ultima||e==='ESPERA';
    $('cerrar').hidden=!todas||canta||e==='ESPERA'}
  pintarEspera();
  const linea=p?.linea_cantada?premios(p,'LINEA'):'',bingo=e==='TERMINADA'?premios(p,'BINGO'):'';
  $('resultado').hidden=!(linea||e==='TERMINADA'||e==='CANCELADA');
  $('rtitulo').textContent=e==='TERMINADA'?(bingo?'¡Bingo!':'Partida terminada sin bingo'):e==='CANCELADA'?'Partida cancelada':'¡Línea!';
  $('rtexto').textContent=e==='CANCELADA'?'Se ha devuelto el dinero de los cartones.':[bingo&&'Bingo: '+bingo,linea&&'Línea: '+linea,e==='TERMINADA'&&alAcumulado(d)].filter(Boolean).join('\n');
  const abierta=e==='ABIERTA';$('venta').hidden=!abierta;
  if(abierta){pintarCuenta();$('aqui').hidden=mia()&&Canto.suena();$('vdesc').textContent=`${p.codigo} · ${p.descripcion}`;$('vinfo').textContent=`A ${euros(p.precio)} el cartón. ${p.vendidos?`Van ${cuantos(p.vendidos,'cartón','cartones')} de ${cuantos(p.jugadores,'jugador','jugadores')}.`:'Todavía no ha comprado nadie.'}`;
    const reglas=[['Premios','se ponen al cerrar la venta'],['El acumulado se gana',`en ${p.limite} bolas o menos`],['Distracciones',CADA(p.cada_distracciones)],['Despistes',p.despistes?.limite?`${p.despistes.limite} por jugador`:'no hay'],['Ayuda a la pesca',p.ayuda_pesca?'sí':'no'],['Infografía de pesca',p.infografia_pesca===false?'no':'sí']];
    $('premios').replaceChildren(...reglas.map(([a,b])=>{const li=nodo('li',a);li.append(nodo('span',b));return li}));$('cventa').disabled=ocupado||!p.vendidos}
  pintarReparto(p);pintarCompras(d);$('cventa').hidden=comprasListas(d);
  $('enjuego').hidden=!viva||!p.premios;if(viva&&p.premios)$('enjuego').textContent=enJuego(p);
  if($('reglas').hidden&&acabada){const f=$('reglas');f.precio.value='0,50';f.minutos.value=2;f.limite.value=p?.limite??60;f.segundos.value=p?.segundos??10;f.despistes.value=p?.despistes?.limite??3;f.motes.checked=p?.motes!==null;f.distracciones.value=f.motes.checked?p?.cada_distracciones??1:0;f.distracciones.disabled=!f.motes.checked;f.segundos_pesca.value=p?.segundos_pesca??0;f.ayuda_pesca.checked=true;f.infografia_pesca.checked=p?.infografia_pesca!==false}
  $('reglas').hidden=!acabada;const compran=d.compradores??[],van=compran.filter(x=>x.cartones);if(!acabada)$('pedidos').hidden=true;else $('pedidos').hidden=!van.length;if(van.length)$('pedidos').textContent=`Ya han pedido cartones, a ${euros(d.precio)}: ${lista(van.map(x=>`${x.nombre} (${x.cartones})`))}. Se compran al abrir la partida, si no cambias el precio.`;
  const gente=d.compradores??(acabada?[]:p.ventas);$('quien').hidden=!gente.length;$('ventas').replaceChildren(...gente.map(v=>{const li=nodo('li',v.nombre),x=v.compra==='FINALIZADA'&&!v.cartones?'no juega':[v.cartones&&cuantos(v.cartones,'cartón','cartones'),ESTA_COMPRA[v.compra]].filter(Boolean).join(', ');li.append(nodo('b',x));return li}));
  $('cancelar').hidden=acabada||p.linea_cantada||e==='ESPERA';$('cancelar').disabled=ocupado};

function pintarEspera(){const e=Juego.datos?.partida?.espera;$('espera').hidden=!e;if(!e)return;
  const p=Juego.datos.partida,g=p.cantes.filter(c=>c.correcto&&c.tipo===e.tipo&&c.bola===p.bolas.length);
  const t=`¡${e.tipo==='LINEA'?'Línea':'Bingo'} de ${lista(g.map(conNumero))}! ¿Alguien más?${vaGanando(g)}`;if($('tespera').textContent!==t)$('tespera').textContent=t;$('cuenta').textContent=Juego.quedan()}
function pintarCuenta(){const t=Juego.empieza?`La venta se cierra en ${Juego.cuentaAtras()}`:'Cartones a la venta';if($('vtitulo').textContent!==t)$('vtitulo').textContent=t}
setInterval(()=>{pintarEspera();pintarCuenta()},250);

const esperar=ms=>new Promise(r=>setTimeout(r,ms));
async function accion(f){if(ocupado)return;ocupado=true;avisar('');Juego.pintar(Juego.datos);
  try{await f()}catch(x){avisar(x.message)}finally{ocupado=false;Juego.pintar(Juego.datos)}}
// Van con los motes: sin ellos, no hay.
// Sin motes no hay distracciones. Al volver a ponerlos, lo que estaba elegido.
let cadaAntes=1;
$('reglas').motes.onchange=()=>{const f=$('reglas'),d=f.distracciones;if(!f.motes.checked)cadaAntes=d.value;d.value=f.motes.checked?cadaAntes:0;d.disabled=!f.motes.checked};
$('reglas').onsubmit=e=>{e.preventDefault();const f=e.target;error(f,'');const precio=f.precio.value.replace(/[\s€]/g,'').replace(',','.');
  if(!/^\d{1,3}(\.\d{1,2})?$/.test(precio)||!Number(precio))return error(f,'Escribe un precio como 0,50 o 1.');
  preparar();accion(()=>Juego.pedir('POST','/partidas',{control:Canto.esta,precio,minutos:+f.minutos.value,limite:+f.limite.value,segundos:+f.segundos.value,motes:f.motes.checked,distracciones:+f.distracciones.value,despistes:+f.despistes.value,segundos_pesca:+f.segundos_pesca.value,ayuda_pesca:f.ayuda_pesca.checked,infografia_pesca:f.infografia_pesca.checked}))};
$('cventa').onclick=()=>accion(()=>Juego.hacer('venta/cerrar'));
$('aplazar').onclick=()=>accion(()=>Juego.hacer('aplazar'));
$('aqui').onclick=()=>{preparar();accion(()=>Juego.hacer('control',{control:Canto.esta}))};
$('seguir').onclick=()=>{preparar();accion(Canto.seguir)};
$('parar').onclick=()=>{Canto.detener();accion(Canto.parar)};
$('repetir').onclick=()=>{preparar();decir(muestra())};
$('cancelar').onclick=()=>{if(confirm(PREGUNTA_CANCELAR))accion(()=>Juego.hacer('cancelar'))};
$('cerrar').onclick=()=>{if(confirm(PREGUNTA_CERRAR))accion(()=>Juego.hacer('cerrar'))};

(async()=>{for(;;){try{await Juego.pedir('GET','/partida');break}catch(x){if(x.codigo===401)return;avisar(x.message);await esperar(3000)}}
  api('GET','/yo').then(u=>{$('iradmin').hidden=!u.es_administrador}).catch(()=>{});
  avisar('');$('cargando').hidden=true;$('mesa').hidden=false;Juego.seguir()})();

// ===== FIN DEL ARCHIVO web/control.js =====
