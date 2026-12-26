// Pantalla del jugador: comprar cartones, ver cómo se marcan y cantar.
'use strict';
let yo=null,compra={},cantidad=1,visto=0,partidaVista=0,saldoVisto=null,ocupado=false;

function mostrar(id){for(const m of document.querySelectorAll('main'))m.hidden=m.id!==id;$('salir').hidden=!yo}
function fuera(texto=''){yo=null;Juego.parar();$('sinred').hidden=true;avisar('');mostrar('entrada');error($('fentrada'),texto)}
encendida=()=>['EN_JUEGO','PARADA','ESPERA'].includes(Juego.datos?.partida?.estado);
alCaducar=()=>{if(yo)fuera('Tu sesión ha caducado: vuelve a entrar.')};

$('fentrada').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;error(f,'');
  try{const u=await api('POST','/sesion',{nombre:f.nombre.value,pin:f.pin.value});await dentro(u)}
  catch(x){error(f,x.message)}finally{f.pin.value='';b.disabled=false}};
async function dentro(u){yo=u;$('codigo').textContent=u.codigo;$('iradmin').hidden=!u.es_administrador;partidaVista=visto=0;saldoVisto=null;$('cuentas').open=false;await Juego.seguir();if(yo){mostrar('juego');scrollTo(0,0)}}
$('salir').onclick=async()=>{try{await api('DELETE','/sesion');fuera()}catch(x){avisar(x.message)}};

Juego.pintar=d=>{
  if(!yo)return;const p=d.partida,e=p?.estado,viva=['EN_JUEGO','PARADA','ESPERA'].includes(e),mios=d.cartones.length;
  $('saldo').textContent=euros(d.saldo);$('acumulado').textContent=euros(d.acumulado);
  if(p&&p.id!==partidaVista){if(partidaVista)avisar('');partidaVista=p.id;visto=p.cantes.at(-1)?.id??0;cantidad=1}
  if(p)for(const c of p.cantes)if(c.id>visto){visto=c.id;if(!c.correcto)avisarUnRato(c.mio?`No tienes ${NOMBRES[c.tipo]} todavía. La partida sigue.`:`${c.nombre} ha cantado ${NOMBRES[c.tipo]} y no ${c.tipo==='LINEA'?'la':'lo'} tiene. Se sigue jugando.`)}
  if(!viva)despierta(false);else if(!pantalla)despierta(true);
  // En marcha
  $('marcha').hidden=!viva;
  if(viva){const b=p.bolas,u=b.at(-1);if($('ultima').textContent!==String(u??'–')){$('ultima').textContent=u??'–';$('ultima').classList.remove('sale');void $('ultima').offsetWidth;$('ultima').classList.add('sale')}
    $('estado').textContent=e==='PARADA'?'Partida parada':b.length?`${b.length} de 90`:'Empezamos…';
    $('previas').replaceChildren(...b.slice(-6,-1).reverse().map(n=>nodo('li',n)));
    $('linea').textContent=p.linea_cantada?'Línea cantada':'¡Línea!';
    const canta=t=>p.cantes.some(c=>c.mio&&c.tipo===t&&c.correcto&&e==='ESPERA');
    $('linea').disabled=ocupado||!mios||!b.length||p.linea_cantada||canta('LINEA')||p.espera?.tipo==='BINGO';
    $('bingo').disabled=ocupado||!mios||!b.length||canta('BINGO')||p.espera?.tipo==='LINEA'}
  pintarEspera();
  // Lo que ha pasado
  const linea=p?.linea_cantada?premios(p,'LINEA'):'',bingo=e==='TERMINADA'?premios(p,'BINGO'):'';
  $('resultado').hidden=!(linea||e==='TERMINADA'||e==='CANCELADA');
  $('rtitulo').textContent=e==='TERMINADA'?(bingo?'¡Bingo!':'Partida terminada sin bingo'):e==='CANCELADA'?'Partida cancelada':'¡Línea!';
  $('rtexto').textContent=e==='CANCELADA'?'Se ha devuelto el dinero de los cartones.':[bingo&&'Bingo: '+bingo,linea&&'Línea: '+linea].filter(Boolean).join('\n');
  // Venta
  const abierta=e==='ABIERTA';$('venta').hidden=!abierta;$('nada').hidden=!!p&&!['TERMINADA','CANCELADA'].includes(e);
  if(abierta){pintarCuenta();$('vdesc').textContent=`${p.codigo} · ${p.descripcion}`;const tope=6-mios;cantidad=Math.max(1,Math.min(cantidad,tope));
    $('vinfo').textContent=`Cartón a ${euros(p.precio)}. Van ${cuantos(p.vendidos,'cartón vendido','cartones vendidos')}. El acumulado se gana con bingo en ${p.limite} bolas o menos.`;
    $('comprar').hidden=!tope;$('vtope').hidden=!!tope;$('vtope').textContent='Ya tienes 6 cartones, el máximo. ¡Suerte!';
    $('cantidad').textContent=cantidad;$('menos').disabled=ocupado||cantidad<=1;$('mas').disabled=ocupado||cantidad>=tope;
    const cuesta=Math.round(p.precio*100)*cantidad,llega=cuesta<=Math.round(d.saldo*100);
    $('bcomprar').textContent=llega?`Comprar ${cuantos(cantidad,'cartón','cartones')} por ${euros(cuesta/100)}`:'No te llega el saldo';$('bcomprar').disabled=ocupado||!llega}
  pintarCartones(d,viva||e==='TERMINADA'?p.bolas:[],e);
  if(d.saldo!==saldoVisto){saldoVisto=d.saldo;if($('cuentas').open)verMovimientos()}};

function pintarEspera(){const e=Juego.datos?.partida?.espera;$('espera').hidden=!e;if(!e)return;
  const p=Juego.datos.partida,g=p.cantes.filter(c=>c.correcto&&c.tipo===e.tipo&&c.bola===p.bolas.length),yo=g.some(c=>c.mio),otros=g.filter(c=>!c.mio).map(c=>c.nombre);
  const t=yo?`¡Tu ${NOMBRES[e.tipo]} es ${e.tipo==='LINEA'?'correcta':'correcto'}!${otros.length?` También canta ${lista(otros)}.`:''}`:`¡${lista(otros)} ${otros.length>1?'han':'ha'} cantado ${NOMBRES[e.tipo]}! ¿Alguien más?`;
  if($('tespera').textContent!==t)$('tespera').textContent=t;$('cuenta').textContent=Juego.quedan()}
function pintarCuenta(){const t=Juego.empieza?`Nueva partida comienza en ${Juego.cuentaAtras()}`:'Partida nueva';if($('vtitulo').textContent!==t)$('vtitulo').textContent=t}
setInterval(()=>{pintarEspera();pintarCuenta()},250);

let dibujo='';
function pintarCartones(d,bolas,estado){
  const firma=JSON.stringify([d.cartones,bolas,estado]);if(firma===dibujo)return;dibujo=firma;const salidas=new Set(bolas),ultima=bolas.at(-1);
  $('cartones').replaceChildren(...(estado==='CANCELADA'?[]:d.cartones).map((c,i)=>{
    const t=nodo('table',null,'carton'),cuerpo=nodo('tbody');t.append(nodo('caption',`Cartón ${i+1}`),cuerpo);
    for(let f=0;f<3;f++){const fila=c.slice(f*9,f*9+9),tr=nodo('tr',null,fila.every(n=>!n||salidas.has(n))?'linea':'');
      tr.append(...fila.map(n=>{const td=nodo('td',n||null,!n?'hueco':salidas.has(n)?'si'+(n===ultima?' ultima':''):'');if(n&&salidas.has(n))td.setAttribute('aria-label',`${n}, marcado`);return td}));cuerpo.append(tr)}
    return t}))}

async function accion(f){if(ocupado)return;ocupado=true;avisar('');Juego.pintar(Juego.datos);
  try{await f()}catch(x){if(yo)avisar(x.message)}finally{ocupado=false;if(yo&&Juego.datos)Juego.pintar(Juego.datos)}}
$('menos').onclick=()=>{cantidad--;Juego.pintar(Juego.datos)};
$('mas').onclick=()=>{cantidad++;Juego.pintar(Juego.datos)};
// La clave es de una compra concreta: repetirla tras un corte no cobra dos veces, y otra compra lleva otra.
$('bcomprar').onclick=()=>accion(async()=>{
  const p=Juego.datos.partida.id,antes=Juego.datos.cartones.length,firma=[yo.id,p,antes,cantidad].join();
  if(compra.firma!==firma)compra={firma,clave:crypto.randomUUID()};
  try{await Juego.hacer('cartones',{cantidad,clave:compra.clave});cantidad=1;avisarUnRato('Cartones comprados. ¡Suerte!')}
  catch(x){if(!yo||x.codigo&&x.codigo<500)throw x;
    // No se sabe si llegó: se mira antes de dejar repetir.
    try{await Juego.pedir('GET','/partida')}catch{throw x}
    if(Juego.datos.partida?.id!==p||Juego.datos.cartones.length<=antes)throw x;
    cantidad=1;avisarUnRato('Cartones comprados, aunque la conexión ha fallado. ¡Suerte!')}});
const cantar=tipo=>accion(async()=>{const d=await Juego.hacer('cantes',{tipo},4000);if(!d.correcto)avisarUnRato(`No tienes ${NOMBRES[tipo]} todavía. La partida sigue.`)});
$('linea').onclick=()=>cantar('LINEA');
$('bingo').onclick=()=>cantar('BINGO');

// Monedero
let tanda=0;
async function verMovimientos(antes){const t=++tanda;
  try{const d=await api('GET','/yo/movimientos'+(antes?`?antes_de=${antes}`:''));if(t!==tanda)return;if(!antes)$('movimientos').replaceChildren();
    $('movimientos').append(...d.movimientos.map(m=>{const li=nodo('li',null,'mov'+(m.anulado?' anulado':'')),s=nodo('span',m.descripcion+(m.anulado?' (anulado)':''));
      s.append(nodo('small',[fecha(m.fecha),m.concepto].filter(Boolean).join(' · ')),nodo('small','Saldo: '+euros(m.saldo_posterior)));
      li.append(s,nodo('b',(m.signo>0?'+':'−')+euros(m.importe),m.signo>0?'sube':''));return li}));
    $('sinmov').hidden=$('movimientos').childElementCount>0;$('masmov').hidden=!d.hay_mas;$('masmov').dataset.antes=d.movimientos.at(-1)?.id??''}
  catch(x){if(yo)avisar(x.message)}}
$('cuentas').ontoggle=()=>{if($('cuentas').open)verMovimientos()};
$('masmov').onclick=()=>verMovimientos($('masmov').dataset.antes);
$('fpin').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');error(f,'');
  if(f.pin_nuevo.value!==f.otra.value)return error(f,'Los dos PIN nuevos no coinciden.');b.disabled=true;
  try{await api('POST','/yo/pin',{pin_actual:f.pin_actual.value,pin_nuevo:f.pin_nuevo.value});f.reset();f.closest('details').open=false;avisarUnRato('PIN cambiado.')}
  catch(x){error(f,x.codigo===0?x.message+' Puede que se haya cambiado: prueba también con el nuevo.':x.message)}finally{b.disabled=false}};

(async()=>{try{await dentro(await api('GET','/yo'))}catch(x){fuera(x.codigo===401?'':x.message)}})();

// ===== FIN DEL ARCHIVO web/jugar.js =====
