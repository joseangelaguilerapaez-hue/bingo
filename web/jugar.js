// Pantalla del jugador: comprar cartones, tacharlos con el dedo y cantar.
'use strict';
const A_MANO=3,TOPE=100; // a partir de A_MANO, los cartones van siempre en automático (api/servicios/partidas.py)
let yo=null,compra={},cantidad=1,visto=0,partidaVista=0,saldoVisto=null,ocupado=false;

function mostrar(id){for(const m of document.querySelectorAll('main'))m.hidden=m.id!==id;$('salir').hidden=!yo;$('irmicuenta').hidden=id!=='juego';if(id!=='juego')Distracciones.mirar(null)}
function fuera(texto=''){yo=null;mando=false;Juego.siempre=false;$('mando').hidden=$('arriba').hidden=$('altavoz').hidden=true;ponerAltavoz(false);Canto.detener();Pesca.limpiar();aplazados.clear();hechos.clear();cerrarMensaje();Juego.parar();$('sinred').hidden=true;avisar('');mostrar('entrada');error($('fentrada'),texto)}
const enMarcha=()=>['EN_JUEGO','PARADA','ESPERA'].includes(Juego.datos?.partida?.estado);
encendida=()=>enMarcha()||mando&&Canto.encendida();
alCaducar=()=>{if(yo)fuera('Tu sesión ha caducado: vuelve a entrar.')};

$('fentrada').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;error(f,'');
  try{const u=await api('POST','/sesion',{nombre:f.nombre.value,pin:f.pin.value});await dentro(u)}
  catch(x){error(f,x.message)}finally{f.pin.value='';b.disabled=false}};
async function dentro(u){yo=u;$('codigo').textContent=u.codigo;$('miusuario').textContent=u.nombre;ponerTesorero();if(u.es_administrador||u.gestor_juego)await dirigir();if(!u.es_administrador&&recordado())ponerAltavoz(await conVoz());partidaVista=visto=0;saldoVisto=null;await Juego.seguir();if(yo){mostrar('juego');scrollTo(0,0)}}
$('salir').onclick=async()=>{
  if(mando&&Canto.encendida()&&!confirm('Este móvil canta la partida. Si sales, se quedará sin cantar hasta que alguien pulse Seguir.'))return;
  try{if(Canto.canta)await Canto.parar();await api('DELETE','/sesion');fuera()}catch(x){avisar(x.message)}};

// Al acabar una partida se quedan a la vista los cartones y el resultado hasta que se pulsa «Esperar nueva partida». Se recuerda en ese móvil.
const CLAVE_DEJADA='bingo-dejada';let dejada='',pide=0,pedidoVisto=null;try{dejada=localStorage.getItem(CLAVE_DEJADA)??''}catch{}
const clavePartida=p=>`${yo.id}-${p.id}`;
$('esperar').onclick=()=>{dejada=clavePartida(Juego.datos.partida);try{localStorage.setItem(CLAVE_DEJADA,dejada)}catch{}avisar('');Juego.pintar(Juego.datos);scrollTo(0,0)};
// Pedir cartones para la siguiente. Se compran y se cobran al abrirse.
function pintarProxima(d,ve){
  $('proxima').hidden=!ve||!d.precio;if($('proxima').hidden)return;
  const q=d.pedido?.fallo?null:d.pedido,precio=Math.round(d.precio*100),saldo=Math.round(d.saldo*100);
  if((q?.cantidad??0)!==pedidoVisto){pedidoVisto=q?.cantidad??0;pide=pedidoVisto||1}
  pide=Math.max(1,Math.min(pide,TOPE));const llega=precio*pide<=saldo,igual=pide===q?.cantidad;
  const por=n=>`${cuantos(n,'cartón','cartones')} por ${euros(precio*n/100)}`;
  $('pinfo').textContent=q?`Has pedido ${por(q.cantidad)}. Se comprarán solos en cuanto se abra, si el cartón sigue a ${euros(d.precio)}. Hasta entonces no se cobran.`:'Todavía no está abierta. Puedes pedir ya tus cartones: se compran solos, y se cobran, en cuanto se abra.';
  $('pcantidad').textContent=pide;$('pmenos').disabled=ocupado||pide<=1;$('pmas').disabled=ocupado||pide>=TOPE;
  $('bpedir').textContent=igual?'Pedidos':!llega?'No te llega el saldo':q?`Cambiar a ${por(pide)}`:`Pedir ${por(pide)}`;$('bpedir').disabled=ocupado||igual||!llega;
  $('bquitar').hidden=!q;$('bquitar').disabled=ocupado}
$('pmenos').onclick=()=>{pide--;Juego.pintar(Juego.datos)};
$('pmas').onclick=()=>{pide++;Juego.pintar(Juego.datos)};
// «Finalizar compra»: quien dirige sabe así que ya no tiene que esperarle. Vale para antes de abrirse la partida y con la venta abierta.
function pintarFinal(d,fin,abierta){
  const hecho=d.finalizado===true,suyos=abierta?d.cartones.length:d.pedido&&!d.pedido.fallo?d.pedido.cantidad:0,sinTocar=abierta||!suyos||pide===suyos;
  $('fincompra').hidden=d.finalizado===undefined||!abierta&&!fin||dirige()&&!suyos&&!hecho;if($('fincompra').hidden){$('pedir').hidden=false;return}
  $('ftexto').hidden=!hecho;if(hecho){$('comprar').hidden=$('vtope').hidden=true;if(!suyos)$('proxima').hidden=true;
    const t=suyos?`Has finalizado tu compra: ${cuantos(suyos,'cartón','cartones')}. Esperando a los demás.`:abierta?'No juegas esta partida.':'No juegas la próxima partida.';if($('ftexto').textContent!==t)$('ftexto').textContent=t}
  $('pedir').hidden=hecho;$('finalizar').textContent=hecho?suyos?'Quiero más cartones':'Quiero jugar':suyos?'Finalizar compra':abierta?'No juego esta partida':'No juego la próxima';
  $('finalizar').className=hecho||!suyos?'suave':'oscuro';$('finalizar').disabled=ocupado||!hecho&&!sinTocar}
const dirige=()=>yo.es_administrador||yo.gestor_juego;
$('finalizar').onclick=()=>accion(()=>Juego.pedir('PUT','/compra',{finalizada:!Juego.datos.finalizado}));
$('bpedir').onclick=()=>accion(async()=>{await Juego.pedir('PUT','/pedido',{cantidad:pide});avisarUnRato('Pedido. Se comprarán en cuanto se abra la partida.')});
$('bquitar').onclick=()=>accion(async()=>{await Juego.pedir('DELETE','/pedido');avisarUnRato('Pedido quitado. No se te cobrará nada.')});

Juego.pintar=d=>{
  if(!yo)return;if(mando)Canto.mirar(d);const p=d.partida,e=p?.estado,acabada=['TERMINADA','CANCELADA'].includes(e),fin=!p||acabada&&dejada===clavePartida(p),viva=['EN_JUEGO','PARADA','ESPERA'].includes(e),mios=d.cartones.length;
  $('saldo').textContent=euros(d.saldo);$('acumulado').textContent=euros(d.acumulado);
  if(p&&p.id!==partidaVista){if(partidaVista)avisar('');if(pedidoVisto&&!acabada&&mios)avisarUnRato(`Tu pedido se ha comprado: ${cuantos(mios,'cartón','cartones')}. ¡Suerte!`);pedidoVisto=null;partidaVista=p.id;visto=p.cantes.at(-1)?.id??0;cantidad=1}
  if(p)for(const c of p.cantes)if(c.id>visto){visto=c.id;if(!c.correcto)avisarUnRato(c.mio?`No tienes ${NOMBRES[c.tipo]} todavía. La partida sigue.`:`${c.nombre} ha cantado ${NOMBRES[c.tipo]} y no ${c.tipo==='LINEA'?'la':'lo'} tiene. Se sigue jugando.`)}
  if(!encendida())despierta(false);else if(!pantalla)despierta(true);
  Pesca.mirar(p,!$('juego').hidden);Distracciones.mirar($('juego').hidden?null:p,Canto.canta||altavoz&&!Canto.mia());
  // En marcha
  $('marcha').hidden=!viva;$('enjuego').hidden=!viva||!p.premios;if(viva&&p.premios)$('enjuego').textContent=enJuego(p);
  if(viva){const b=p.bolas,u=b.at(-1);if($('ultima').textContent!==String(u??'–')){$('ultima').textContent=u??'–';$('ultima').classList.remove('sale');void $('ultima').offsetWidth;$('ultima').classList.add('sale')}
    $('estado').textContent=e==='PARADA'?'Partida parada':b.length?`${b.length} de 90`:'Empezamos…';
    $('previas').replaceChildren(...b.slice(-6,-1).reverse().map(n=>nodo('li',n)));
    pintarMote(p);Pesca.pintar(p)}
  // Los cartones en automático los canta el servidor, aunque este móvil esté apagado.
  const autos=d.automaticos??[],solos=autos.filter(Boolean).length,todos=mios>0&&solos===mios,x=p?.despistes,q=quedanDespistes(),abiertos=viva||e==='ABIERTA'||e==='REPARTO';
  $('ayudas').hidden=!mios||!abiertos||!d.automaticos;$('automatico').disabled=ocupado||viva&&todos&&!q;
  if(!ocupado){$('automatico').checked=todos;$('automatico').indeterminate=solos>0&&!todos}
  $('tauto').textContent=!viva||!autos.slice(0,A_MANO).some(Boolean)?'Se tachan y se cantan solos':q?'Quitarlo gasta un despiste':'Ya no se puede quitar';
  $('despiste').hidden=!viva||todos||!x?.limite;$('despiste').disabled=ocupado||!q;$('despiste').textContent=q?`Me he despistado (${q})`:'Sin más despistes';
  pintarEspera();
  // Lo que ha pasado
  const linea=p?.linea_cantada?premios(p,'LINEA'):'',bingo=e==='TERMINADA'?premios(p,'BINGO'):'';
  $('resultado').hidden=fin||!(linea||acabada);$('esperar').hidden=!acabada||fin;
  $('rtitulo').textContent=e==='TERMINADA'?(bingo?'¡Bingo!':'Partida terminada sin bingo'):e==='CANCELADA'?'Partida cancelada':'¡Línea!';
  $('rtexto').textContent=e==='CANCELADA'?'Se ha devuelto el dinero de los cartones.':[bingo&&'Bingo: '+bingo,linea&&'Línea: '+linea,e==='TERMINADA'&&alAcumulado(d)].filter(Boolean).join('\n');
  // Venta
  const abierta=e==='ABIERTA',reparto=e==='REPARTO';$('venta').hidden=!abierta&&!reparto;if(reparto)$('comprar').hidden=$('vtope').hidden=true;
  if(reparto){pintarCuenta();$('vdesc').textContent=`${p.codigo} · ${p.descripcion}`;$('vinfo').textContent=`Se han vendido ${cuantos(p.vendidos,'cartón','cartones')}. Se están repartiendo los premios: la partida empieza enseguida.`}
  $('nada').hidden=!fin||!!d.precio;pintarProxima(d,fin);const f=d.pedido?.fallo;$('vpedido').hidden=!f||!abierta;
  if(f&&abierta)$('vpedido').textContent=`No se ha comprado tu pedido de ${cuantos(d.pedido.cantidad,'cartón','cartones')}: ${f==='PRECIO'?`el cartón cuesta ahora ${euros(p.precio)}`:'no te llega el saldo'}. No se te ha cobrado nada.`;
  if(abierta){pintarCuenta();$('vdesc').textContent=`${p.codigo} · ${p.descripcion}`;const tope=TOPE-mios;cantidad=Math.max(1,Math.min(cantidad,tope));
    $('vinfo').textContent=`Cartón a ${euros(p.precio)}. Van ${cuantos(p.vendidos,'cartón vendido','cartones vendidos')}. El acumulado se gana con bingo en ${p.limite} bolas o menos.`;
    $('comprar').hidden=!tope;$('vtope').hidden=!!tope;$('vtope').textContent=`No caben más de ${TOPE} cartones por persona. ¡Suerte!`;
    $('cantidad').textContent=cantidad;$('menos').disabled=ocupado||cantidad<=1;$('mas').disabled=ocupado||cantidad>=tope;
    const cuesta=Math.round(p.precio*100)*cantidad,llega=cuesta<=Math.round(d.saldo*100);
    $('bcomprar').textContent=llega?`Comprar ${cuantos(cantidad,'cartón','cartones')} por ${euros(cuesta/100)}`:'No te llega el saldo';$('bcomprar').disabled=ocupado||!llega}
  pintarFinal(d,fin,abierta);pintarCompras(d,fin||abierta);
  pintarCartones(fin?{...d,cartones:[],numeros:[]}:d,e);
  const salidas=viva||e==='TERMINADA'&&!fin?p.bolas:[];$('salidos').hidden=!salidas.length;$('salidos').querySelector('p').textContent=[...salidas].sort((a,b)=>a-b).join(' · ');
  if(mando)pintarMando(p,e);if(!yo.es_administrador)escuchar(p,e);
  verMensajes(d);
  // Mirando la cuenta, la partida sigue por detrás.
  $('aljuego').textContent=viva&&mios?'← Volver: la partida está en marcha':'← Volver al juego';$('mcsaldo').textContent=euros(d.saldo);
  if(d.saldo!==saldoVisto){saldoVisto=d.saldo;if(enCuenta())verMovimientos()}};

function pintarEspera(){const e=Juego.datos?.partida?.espera;$('espera').hidden=!e;if(!e)return;
  const p=Juego.datos.partida,g=p.cantes.filter(c=>c.correcto&&c.tipo===e.tipo&&c.bola===p.bolas.length),otros=g.filter(c=>!c.mio),mio=g.find(c=>c.mio);
  let t=mio?`¡Tu ${NOMBRES[e.tipo]} es ${e.tipo==='LINEA'?'correcta':'correcto'}, con el ${mio.numero}!${otros.length?` También ${lista(otros.map(conNumero))}.`:''}`:`¡${NOMBRES[e.tipo]==='línea'?'Línea':'Bingo'} de ${lista(otros.map(conNumero))}! ¿Alguien más?`;
  t+=vaGanando(g);if($('tespera').textContent!==t)$('tespera').textContent=t;$('cuenta').textContent=Juego.quedan()}
function pintarCuenta(){const t=Juego.empieza?`La venta se cierra en ${Juego.cuentaAtras()}`:Juego.datos?.partida?.estado==='REPARTO'?'Venta cerrada':'Partida nueva';if($('vtitulo').textContent!==t)$('vtitulo').textContent=t}
setInterval(()=>{pintarEspera();pintarCuenta()},250);

// Los cartones los tacha el jugador con el dedo; el sistema solo ayuda en automático o si pulsa «Me he despistado».
// Lo tachado («cartón-casilla») se guarda en este móvil, para no perderlo al recargar.
let dibujo='',marcas=new Set(),claveMarcas='';
const CLAVE_MARCAS='bingo-tachados';
// En los huecos, los muñecos de la portada con uno de estos números y de un color. Números y colores van barajados según el
// cartón: cada uno conserva los suyos. Los de color oscuro llevan la cara blanca.
const EN_HUECOS=[22,14,74,28,16,12,80,86],SVG='http://www.w3.org/2000/svg',CLAROS=['#ffd23f','#ff8c2b','#8ee03c','#2fd6c3','#5cc4ff','#ff8fc7'],OSCUROS=['#2f45a8','#12874a','#8a3ad1','#e0218a'];
function munecos(carton){
  let s=carton.reduce((a,n)=>(a*31+n)%2147483647,7),i=0;const azar=()=>(s=s*48271%2147483647)/2147483647;
  // Reparte todos antes de repetir, y nunca el mismo dos veces seguidas.
  const reparte=lista=>{let quedan=[],ultimo;return()=>{if(!quedan.length){quedan=lista.map(x=>[azar(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);if(quedan.at(-1)===ultimo)quedan.reverse()}return ultimo=quedan.pop()}};
  const numero=reparte(EN_HUECOS),color=reparte([...CLAROS,...OSCUROS]);
  return()=>{const v=document.createElementNS(SVG,'svg'),u=document.createElementNS(SVG,'use'),t=document.createElementNS(SVG,'text'),c=color();
    v.setAttribute('viewBox','0 0 100 124');v.setAttribute('aria-hidden','true');v.style.setProperty('--c',c);v.style.setProperty('--k',OSCUROS.includes(c)?'#fff':'#2b0a10');
    u.setAttribute('href',i++%2?'#diestro':'#zurdo');t.setAttribute('x',50);t.setAttribute('y',103);t.textContent=numero();v.append(u,t);return v}}
function pintarCartones(d,estado){
  const p=d.partida,dueno=p?`${yo.id}-${p.id}`:'';
  if(dueno!==claveMarcas){claveMarcas=dueno;marcas=new Set();try{const g=JSON.parse(localStorage.getItem(CLAVE_MARCAS));if(g?.de===dueno)marcas=new Set(g.marcas)}catch{}}
  $('cartones').classList.toggle('quietos',!enMarcha());
  const firma=JSON.stringify([dueno,d.cartones,d.numeros,estado==='CANCELADA']);if(firma!==dibujo){dibujo=firma;
  $('cartones').replaceChildren(...(estado==='CANCELADA'?[]:d.cartones).map((c,i)=>{
    const muneco=munecos(c),t=nodo('table',null,'carton'),cuerpo=nodo('tbody');t.append(cuerpo);
    for(let f=0;f<3;f++){const tr=nodo('tr');cuerpo.append(tr);
      for(let k=f*9;k<f*9+9;k++){const td=nodo('td');tr.append(td);if(!c[k]){td.className='hueco';td.append(muneco());continue}
        const b=nodo('button',c[k]);b.type='button';b.dataset.casilla=`${i}-${k}`;b.setAttribute('aria-pressed',marcas.has(`${i}-${k}`));b.onclick=()=>tachar(b);td.append(b)}
      filaCompleta(tr)}
    const pe=nodo('button',null,'pescar');pe.type='button';pe.append(nodo('span'));pe.onclick=()=>pe.dataset.canta?Date.now()-pe.desde>700&&cantar(pe.dataset.canta):pescar(i);
    const caja=nodo('div',null,'caja'),l=nodo('label',null,'solo'),a=nodo('input');a.type='checkbox';a.setAttribute('aria-label',`Cartón ${nombreDe(i)} en automático${i<A_MANO?'':', siempre'}`);a.onchange=()=>cambiarAutomatico(a,i);l.append(a,nodo('span','Automático'));
    const p=nodo('p');p.append(nodo('b',nombreDe(i)),i<A_MANO?'':' · siempre en automático',nodo('span',null,'faltan'));caja.append(p,l,t,pe);caja.classList.toggle('fijo',i>=A_MANO);return caja}))}
  // El automático de cada cartón, a su izquierda, y su pesca, a la derecha. Los que van solos se ponen al día y pescan solos.
  const viva=enMarcha(),q=quedanDespistes();
  [...$('cartones').children].forEach((caja,i)=>{const si=!!d.automaticos?.[i],a=caja.querySelector('input');caja.classList.toggle('va-solo',si);if(!ocupado)a.checked=si;
    a.disabled=i>=A_MANO||ocupado||!d.automaticos||!(viva||estado==='ABIERTA'||estado==='REPARTO')||viva&&si&&!q;
    // Al decir que pesca, el botón pasa a cantar lo que está en juego. «desde»: que un doble toque no cante sin querer.
    const pe=caja.querySelector('.pescar'),ya=!!d.pescan?.[i],que=viva&&ya&&!si?p.linea_cantada?'BINGO':'LINEA':'',cantado=que&&estado==='ESPERA'&&p.cantes.some(c=>c.mio&&c.correcto&&c.tipo===que&&c.bola===p.bolas.length),t=que?que==='LINEA'?'¡Línea!':'¡Bingo!':ya?'¡Pescando!':si?'Pesca solo':'Estoy pescando';
    if(que!==(pe.dataset.canta??'')){pe.desde=Date.now();if(que)pe.dataset.canta=que;else delete pe.dataset.canta}
    pe.hidden=!d.pescan;pe.disabled=ocupado||si||!viva||!p.bolas.length||cantado;pe.setAttribute('aria-pressed',ya&&!que);
    if(pe.textContent!==t){pe.firstChild.textContent=t;pe.setAttribute('aria-label',`${t}, cartón ${nombreDe(i)}`)}});
  if(viva||estado==='TERMINADA')corregir(b=>vaSolo(b));
  for(const caja of $('cartones').children)pintarFaltan(caja);
  ayudarAPescar(p,viva)}
// Ayuda a la pesca, si se eligió al abrir la partida: parpadea en rojo el cartón al que le falta un número y, en verde, la fila donde está con sus números.
// Cuenta lo que ha salido, no lo tachado.
function ayudarAPescar(p,viva){
  const salidos=new Set(p?.bolas);
  for(const caja of $('cartones').children){const filas=[...caja.querySelectorAll('tr')],faltan=filas.map(tr=>[...tr.querySelectorAll('button')].filter(b=>!salidos.has(+b.textContent)).length),total=faltan.reduce((a,b)=>a+b,0);
    const pescan=faltan.map(n=>!!(viva&&p.ayuda_pesca)&&n===1&&(!p.linea_cantada||total===1));
    caja.classList.toggle('pescando',pescan.some(Boolean));filas.forEach((tr,i)=>tr.classList.toggle('pesca-aqui',pescan[i]))}}
const vaSolo=b=>!!Juego.datos.automaticos?.[+b.dataset.casilla.split('-')[0]];
// Los números que faltan por tachar y los que sobran. «corregir» deja tachado justo lo que ha salido.
function malTachados(cuales=()=>true){const salidos=new Set(Juego.datos.partida.bolas);
  return[...$('cartones').querySelectorAll('.carton button')].filter(cuales).map(b=>({b,n:+b.textContent,falta:salidos.has(+b.textContent)})).filter(x=>x.falta!==marcas.has(x.b.dataset.casilla))}
function corregir(cuales){const f=malTachados(cuales);for(const x of f)marcar(x.b,x.falta);if(f.length)guardarMarcas();return f}
// Cuántas le faltan al cartón para el bingo. Cuenta lo tachado, no lo que ha salido: así no descubre las que se han pasado.
function pintarFaltan(caja){const n=caja.querySelectorAll('.carton [aria-pressed=false]').length,t=['EN_JUEGO','PARADA','ESPERA','TERMINADA'].includes(Juego.datos?.partida?.estado)?n?`${n===1?'Falta':'Faltan'} ${n} para bingo`:'Todo tachado':'',s=caja.querySelector('.faltan');if(s.textContent!==t)s.textContent=t}
// El número de serie del cartón en la partida.
const nombreDe=i=>`Nº ${Juego.datos.numeros?.[i]??i+1}`;
function filaCompleta(tr){tr.classList.toggle('linea',!tr.querySelector('[aria-pressed=false]'))}
function tachar(b){if(!enMarcha()||vaSolo(b))return;marcar(b,!marcas.has(b.dataset.casilla));guardarMarcas()}
function marcar(b,si){marcas[si?'add':'delete'](b.dataset.casilla);b.setAttribute('aria-pressed',si);filaCompleta(b.closest('tr'));pintarFaltan(b.closest('.caja'))}
function guardarMarcas(){try{localStorage.setItem(CLAVE_MARCAS,JSON.stringify({de:claveMarcas,marcas:[...marcas]}))}catch{}}
const quedanDespistes=()=>{const x=Juego.datos?.partida?.despistes;return x?Math.max(0,x.limite-x.usados):0};
// Quitarlo en plena partida gasta un despiste: si no, ponerlo y quitarlo corregiría los cartones gratis.
// «cual»: un cartón (0, 1, 2…) o, sin él, todos.
function cambiarAutomatico(casilla,cual){
  const activo=casilla.checked,q=quedanDespistes(),que=cual===undefined?!activo&&Juego.datos.cartones.length>A_MANO?`en los ${A_MANO} primeros cartones`:'en todos los cartones':`en el cartón ${nombreDe(cual)}`;
  if(enMarcha()&&!confirm(!activo?`¿Quitar el automático ${que}? Gasta un despiste. Te ${q>1?'quedan':'queda'} ${q}.`:`¿Poner el automático ${que}? `+(q?'Quitarlo antes de que acabe la partida gasta un despiste.':'No te quedan despistes: no podrás quitarlo hasta que acabe la partida.'))){Juego.pintar(Juego.datos);return}
  accion(()=>Juego.hacer('automatico',{activo,carton:cual}))}
$('automatico').onchange=e=>cambiarAutomatico(e.target);
// Solo gasta si hay algo que corregir. La cuenta la lleva el servidor; repetir tras un corte no gasta otro.
let despiste=null;
$('despiste').onclick=()=>{if(!enMarcha())return;
  if(!malTachados().length)return avisarUnRato('Lo llevas todo bien tachado. No has gastado ningún despiste.');
  accion(async()=>{const p=Juego.datos.partida;if(despiste?.de!==claveMarcas)despiste={de:claveMarcas,orden:p.despistes.usados+1};
    try{await Juego.hacer('despistes',{orden:despiste.orden})}catch(x){if(x.codigo&&x.codigo<500)despiste=null;throw x}
    despiste=null;if(!yo)return;const c=corregir(),f=c.filter(x=>x.falta).map(x=>x.n),s=c.filter(x=>!x.falta).map(x=>x.n);
    const cuales=n=>{const u=[...new Set(n)].sort((a,b)=>a-b);return u.length>8?'':`: ${u.length>1?'los números':'el'} ${lista(u)}`};
    avisarUnRato([f.length&&`${f.length>1?'Te faltaban':'Te faltaba'} ${f.length} por tachar${cuales(f)}.`,s.length&&`${s.length>1?'Te sobraban':'Te sobraba'} ${s.length}${cuales(s)}.`].filter(Boolean).join(' '))})};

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
// Decir que se pesca es obligatorio y va cartón a cartón: sin haberlo dicho antes de que salga el número, se pierde el turno.
const pescar=cual=>accion(async()=>{const d=await Juego.hacer('pescas',{carton:cual,vistas:Juego.datos.partida.bolas.length},4000),l=d.tarde==='LINEA',que=`Cartón ${nombreDe(cual)}: `;
  avisarUnRato(que+(d.tarde?`ya tenías ${l?'la línea':'el bingo'} y no habías dicho que pescabas. Pierdes el turno. ${d.partida.espera?.tipo===d.tarde?'Otro se ha adelantado.':'Podrás cantar cuando salga el número siguiente.'}`:!d.pesca?'todavía no pescas, te falta más de un número.':d.nueva?`has dicho que pescas. Cuando lo tengas, pulsa ahí mismo ${d.partida.linea_cantada?'¡Bingo!':'¡Línea!'}`:'ya habías dicho que pescas.'))});

// El administrador y el gestor del juego dirigen la partida desde aquí, sin dejar de jugar. Se abre en la pantalla de control.
let mando=false,bajando=null;
const cargarGuion=src=>new Promise((si,no)=>{const s=document.createElement('script');s.src=src;s.onload=si;s.onerror=()=>{s.remove();no(new Fallo('No se ha podido cargar la voz. Recarga la página y vuelve a probar.'))};document.head.append(s)});
async function dirigir(){
  if(!await conVoz())return;
  mando=Juego.siempre=true;$('mando').hidden=$('lavoz').hidden=$('elritmo').hidden=false}
async function conVoz(){
  try{await(bajando??=cargarGuion('voz-datos.js').then(()=>cargarGuion('voz.js')))}catch(x){bajando=null;avisar(x.message);return false}
  cantando=()=>Canto.canta||hablando;muestra=()=>Juego.datos?.partida?.bolas.at(-1)??73;return true}
// Al empezar sola la partida, el móvil solo deja sonar si antes se ha tocado la pantalla.
document.addEventListener('click',()=>{if(altavoz)preparar();if(mando&&Canto.encendida()){preparar();setTimeout(()=>{if(Juego.datos)Juego.pintar(Juego.datos)},300)}});
function pintarMando(p,e){
  const viva=enMarcha(),canta=Canto.canta,mia=Canto.mia(),quieta=Canto.quieta(),n=p?.bolas.length??0,todas=n>=90,otra=viva&&p.control&&!mia;
  pintarReparto(p);$('cestado').textContent=e==='ABIERTA'||e==='REPARTO'?mia?Canto.suena()?'Cuando empiece, los números los cantará este móvil.':'Toca la pantalla: si no, este móvil no podrá cantar cuando empiece.':'Los números los cantará otra pantalla.':!viva?'':e==='ESPERA'?'Comprobando':Canto.muda()?'No sale ningún número: parece que la otra pantalla se ha cerrado. Pulsa Seguir aquí.':quieta?`${e==='PARADA'?'Parada':'En pausa: pulsa Seguir'} · ${n} de 90`:canta?'Canta este móvil':'Canta otra pantalla';
  $('cbotones').hidden=!viva;$('parar').disabled=ocupado||e!=='EN_JUEGO'||quieta;
  $('seguir').disabled=ocupado||canta||e==='ESPERA'||todas&&!Canto.aMedias;$('seguir').textContent=otra?quieta?'Seguir aquí':'Cantar aquí':'Seguir';
  $('alli').hidden=!(e==='PARADA'&&otra)||todas;$('alli').disabled=ocupado;
  // El de arriba, junto a la bola, está siempre a la vista: para o sigue, lo que toque.
    // Si canta otra pantalla y está parada, sigue ella.
  const b=$('arriba');hace=!quieta?'parar':e==='PARADA'&&otra?'alli':'seguir';b.hidden=!viva;b.textContent=quieta?'Seguir':'Parar';b.className=quieta?'principal':'oscuro';b.disabled=$(hace).disabled||hace==='alli'&&todas;
  $('parada').hidden=!quieta;if(!quieta)return;
  $('repetir').disabled=!n;$('cancelar').hidden=p.linea_cantada;$('cancelar').disabled=ocupado;$('cerrar').hidden=!todas;$('cerrar').disabled=ocupado;pintarTablero(p.bolas)}
$('parar').onclick=()=>{Canto.detener();accion(Canto.parar)};
$('seguir').onclick=()=>{preparar();accion(Canto.seguir)};
let hace='parar';$('arriba').onclick=()=>$(hace).click();
$('alli').onclick=()=>accion(()=>Juego.hacer('seguir',{control:Juego.datos.partida.control}));
$('repetir').onclick=()=>{preparar();decir(muestra())};
$('cancelar').onclick=()=>{if(confirm(PREGUNTA_CANCELAR))accion(()=>Juego.hacer('cancelar'))};
$('cerrar').onclick=()=>{if(confirm(PREGUNTA_CERRAR))accion(()=>Juego.hacer('cerrar'))};

// Si la que canta es otra (la tele), al empezar desde aquí sigue siendo ella.
quienCanta=()=>Juego.datos.partida.control??Canto.esta;

// Altavoz: cada jugador puede oír los números en su móvil. Solo repite lo que va saliendo; no marca el ritmo.
// Empieza apagado: si están en la misma habitación, sonarían varios a destiempo.
let altavoz=false,hablando=false,cola=[],oidas=0,oido='',anterior=null,quejas=0;
const CLAVE_ALTAVOZ='bingo-altavoz',recordado=()=>{try{return localStorage.getItem(CLAVE_ALTAVOZ)==='si'}catch{return false}};
function ponerAltavoz(si){altavoz=si;cola=[];$('altavoz').setAttribute('aria-pressed',si);$('lavoz').hidden=!si&&!mando;$('elritmo').hidden=!mando;
  if(!si){$('nota').hidden=true;if(typeof callar==='function')callar()}}
$('altavoz').onclick=async()=>{const si=!altavoz;
  if(si&&(!await conVoz()||!yo))return;ponerAltavoz(si);try{localStorage.setItem(CLAVE_ALTAVOZ,si?'si':'no')}catch{}
  if(si){preparar();const u=Juego.datos?.partida?.bolas.at(-1);if(u)hablar(u)}};
function escuchar(p,e){
  const n=p?.bolas.length??0,nueva=p&&oido!==String(p.id),de=anterior,mal=p?.cantes.filter(c=>!c.correcto).length??0;anterior=e;
  $('altavoz').hidden=Canto.mia(); // si canta este móvil, ya se oye
  if(Canto.mia())cola=[];
  if(!p||nueva||!altavoz||Canto.mia()){oido=String(p?.id??'');oidas=n;quejas=mal;return}
  if(e!==de){
    if(de==='REPARTO'&&e==='EN_JUEGO')hablar('empezar');
    if(e==='ESPERA'){cola=[];hablar(p.espera.tipo==='LINEA'?'linea':'bingo')}
    if(de==='ESPERA')hablar(e==='TERMINADA'?'bingook':'lineaok');
    if(e==='CANCELADA'){cola=[];callar()}}
  if(mal>quejas&&e==='EN_JUEGO')hablar('mal');quejas=mal;
  // Si se ha quedado atrás (sin red, en otra aplicación), dice solo lo último.
  if(n>oidas){for(const b of p.bolas.slice(Math.max(oidas,n-2)))hablar(b);oidas=n}}
async function hablar(k){
  cola.push(k);if(cola.length>4)cola=cola.slice(-2);if(hablando)return;hablando=true;
  try{while(altavoz&&cola.length){const k=cola.shift();if(await decir(k)===false&&altavoz){ponerAltavoz(false);avisarUnRato('Toca el altavoz para oír los números.')}Distracciones.dicha(k)}}
  finally{hablando=false}}

// Mensajes: salen solos, de uno en uno, salvo mientras se juegan cartones. «Más tarde» los deja en un botón.
const aplazados=new Set(),hechos=new Set();let abierto=0,enviando=false;
function cerrarMensaje(){abierto=0;if($('mensaje').open)$('mensaje').close()}
function verMensajes(d){
  // «hechos»: una respuesta que venía de antes no los hace salir otra vez.
  const lista=d.mensajes.filter(m=>!hechos.has(m.id)),jugando=enMarcha()&&(mando||d.cartones.length>0),m=jugando?null:lista.find(m=>!aplazados.has(m.id));
  $('porleer').hidden=jugando||!lista.length;$('porleer').textContent=cuantos(lista.length,'mensaje pendiente','mensajes pendientes');
  if(enviando)return;
  if(abierto&&(jugando||!lista.some(m=>m.id===abierto)))cerrarMensaje();
  if(m&&!abierto&&!$('presentacion'))abrirMensaje(m)}
function abrirMensaje(m){
  abierto=m.id;const info=m.tipo==='INFORMATIVO',ops=m.tipo==='PREGUNTA'?[{id:'si',texto:'Sí'},{id:'no',texto:'No'}]:m.opciones;
  $('mtitulo').textContent=info?'Mensaje':m.tipo==='PREGUNTA'?'Pregunta':'Encuesta';$('mtexto').textContent=m.texto;error($('fmensaje'),'');
  $('mopciones').replaceChildren(...(m.varias?[nodo('p','Puedes elegir varias.','gris')]:[]),...ops.map(o=>{const l=nodo('label',null,'marca'),i=nodo('input');i.type=m.varias?'checkbox':'radio';i.name='opcion';i.value=o.id;l.append(i,nodo('span',o.texto));return l}));
  $('mluego').hidden=info;$('msi').textContent=info?'Entendido':'Enviar respuesta';$('mensaje').showModal();$('mtitulo').focus()}
$('porleer').onclick=()=>{aplazados.clear();if(Juego.datos)Juego.pintar(Juego.datos)};
$('mensaje').oncancel=e=>{if(enviando)e.preventDefault()};
// Se ha cerrado con el botón de atrás o con Escape: queda para más tarde.
$('mensaje').onclose=()=>{if(!abierto||$('mensaje').open)return;aplazados.add(abierto);abierto=0;if(yo&&Juego.datos)Juego.pintar(Juego.datos)};
async function mandar(camino,datos){
  if(enviando||!abierto)return;enviando=true;$('msi').disabled=$('mluego').disabled=true;error($('fmensaje'),'');const id=abierto,envia=()=>Juego.pedir('POST',`/mensajes/${id}/${camino}`,datos);let mal='';
  try{try{await envia()}catch(x){if(x.codigo&&x.codigo<500)throw x;await envia()}hechos.add(id)} // repetir lo mismo no cuenta dos veces
  catch(x){mal=x.message;if(x.codigo&&x.codigo<500&&yo)await Juego.pedir('GET','/partida').catch(()=>{})}
  finally{enviando=false;$('msi').disabled=$('mluego').disabled=false}
  if(!yo)return;
  if(mal&&Juego.datos?.mensajes.some(m=>m.id===id)){if(!$('mensaje').open&&abierto)$('mensaje').showModal();return error($('fmensaje'),mal)}
  if(camino==='respuesta')avisarUnRato(mal||'Respuesta enviada. ¡Gracias!');
  cerrarMensaje();Juego.pintar(Juego.datos)}
$('mluego').onclick=()=>{aplazados.add(abierto);api('POST',`/mensajes/${abierto}/leido`).catch(()=>{});cerrarMensaje();Juego.pintar(Juego.datos)};
$('fmensaje').onsubmit=e=>{e.preventDefault();const m=Juego.datos?.mensajes.find(m=>m.id===abierto);if(!m)return;
  if(m.tipo==='INFORMATIVO')return mandar('leido');
  const v=[...$('mopciones').querySelectorAll('input:checked')].map(i=>i.value);if(!v.length)return error(e.target,'Elige una respuesta.');
  mandar('respuesta',m.tipo==='PREGUNTA'?{respuesta:v[0]==='si'}:{opciones:v.map(Number)})};

// Mi cuenta: monedero, datos propios y PIN. Es otra vista de esta misma página, para que la partida no se corte.
const enCuenta=()=>!$('micuenta').hidden;let altura=0;
// A quién se le hace el Bizum, y lo que cambia si el tesorero es uno mismo.
const telefono=t=>t.startsWith('+34')?t.slice(3).replace(/(...)(?=.)/g,'$1 '):t;
function ponerTesorero(){const suyo=yo.tesorero&&!yo.es_administrador,t=yo.bizum_a;
  $('iradmin').hidden=!yo.es_administrador&&!yo.tesorero;$('iradmin').textContent=yo.es_administrador?'Administración':'Monederos';
  $('meter').hidden=suyo;$('lomio').hidden=!suyo;$('aquien').textContent=t?`al tesorero (${t.nombre}, ${telefono(t.whatsapp)})`:'al administrador'}
function ponerDatos(){const f=$('fmisdatos');for(const c of['nombre_completo','whatsapp','email'])f[c].value=yo[c]??'';error(f,'')}
$('irmicuenta').onclick=()=>{altura=scrollY;ponerDatos();for(const d of $('micuenta').querySelectorAll('details'))d.open=false;$('fpin').reset();error($('fpin'),'');mostrar('micuenta');scrollTo(0,0);$('mctitulo').focus({preventScroll:true});verMovimientos();
  api('GET','/yo').then(u=>{if(!yo||!enCuenta())return;const tocado=['nombre_completo','whatsapp','email'].some(c=>$('fmisdatos')[c].value!==(yo[c]??''));Object.assign(yo,u);ponerTesorero();if(!tocado)ponerDatos()}).catch(()=>{})};
$('aljuego').onclick=()=>{mostrar('juego');scrollTo(0,altura)};
$('fmisdatos').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');error(f,'');b.disabled=true;
  try{const u=await api('PUT','/yo',{nombre_completo:f.nombre_completo.value,whatsapp:f.whatsapp.value,email:f.email.value});if(!yo)return;Object.assign(yo,u);ponerDatos();avisarUnRato('Datos guardados.')}
  catch(x){error(f,x.message)}finally{b.disabled=false}};
let tanda=0;
async function verMovimientos(antes){const t=++tanda;
  try{const d=await api('GET','/yo/movimientos'+(antes?`?antes_de=${antes}`:''));if(t!==tanda)return;if(!antes)$('movimientos').replaceChildren();
    $('movimientos').append(...d.movimientos.map(m=>{const li=nodo('li',null,'mov'+(m.anulado?' anulado':'')),s=nodo('span',m.descripcion+(m.anulado?' (anulado)':''));
      s.append(nodo('small',[fecha(m.fecha),m.concepto].filter(Boolean).join(' · ')),nodo('small','Saldo: '+euros(m.saldo_posterior)));
      li.append(s,nodo('b',(m.signo>0?'+':'−')+euros(m.importe),m.signo>0?'sube':''));return li}));
    $('sinmov').hidden=$('movimientos').childElementCount>0;$('masmov').hidden=!d.hay_mas;$('masmov').dataset.antes=d.movimientos.at(-1)?.id??''}
  catch(x){if(yo)avisar(x.message)}}
$('masmov').onclick=()=>verMovimientos($('masmov').dataset.antes);
$('fpin').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');error(f,'');
  if(f.pin_nuevo.value!==f.otra.value)return error(f,'Los dos PIN nuevos no coinciden.');b.disabled=true;
  try{await api('POST','/yo/pin',{pin_actual:f.pin_actual.value,pin_nuevo:f.pin_nuevo.value});f.reset();f.closest('details').open=false;avisarUnRato('PIN cambiado.')}
  catch(x){error(f,x.codigo===0?x.message+' Puede que se haya cambiado: prueba también con el nuevo.':x.message)}finally{b.disabled=false}};

(async()=>{try{await dentro(await api('GET','/yo'))}catch(x){fuera(x.codigo===401?'':x.message)}})();

// ===== FIN DEL ARCHIVO web/jugar.js =====
