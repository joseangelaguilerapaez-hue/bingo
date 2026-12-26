// Pantalla de control: abre la partida, canta los números y enseña quién gana.
// Los números los saca el servidor; aquí se marca el ritmo. Si se cierra, la partida espera.
'use strict';
let turno=0,canta=false,visto=0,partidaVista=0,antes=null,ocupado=false,avisoRed='';
// «dichas»: números ya cantados. «aMedias»: el siguiente se cortó antes de acabar; al seguir se repite.
let dichas=0,aMedias=false,hayMal=false;
// Si hay varias pantallas de control abiertas, solo canta una: la última en la que se ha pulsado.
const ESTA=crypto.randomUUID(),mia=()=>Juego.datos?.partida?.control===ESTA;
cantando=()=>canta;encendida=()=>canta||mia()&&Juego.datos.partida.estado==='ABIERTA';Juego.siempre=true;muestra=()=>Juego.datos?.partida?.bolas.at(-1)??73;
alCaducar=()=>{location.href='admin.html'};
$('tablero').replaceChildren(...Array.from({length:90},(_,i)=>nodo('li',i+1)));

Juego.pintar=d=>{
  const p=d.partida,e=p?.estado,viva=['EN_JUEGO','PARADA','ESPERA'].includes(e),acabada=!p||['TERMINADA','CANCELADA'].includes(e);
  $('acumulado').textContent=euros(d.acumulado);$('recaudado').hidden=!p;if(p)$('recaudado').lastElementChild.textContent=euros(e==='CANCELADA'?0:p.recaudado);
  if(p?.id!==partidaVista){partidaVista=p?.id;visto=p?.cantes.at(-1)?.id??0;antes=e;dichas=Math.max(0,(p?.bolas.length??0)-1);aMedias=dichas>0||p?.bolas.length===1;hayMal=false;if(viva)avisar('')}
  if(canta&&!mia()){detener();avisarUnRato('Ahora canta otra pantalla de control.')}
  if(p&&!canta&&(!aMedias||p.bolas.length>dichas+1)){dichas=p.bolas.length;aMedias=false}
  if(e!==antes)cambio(antes,p);antes=e;
  if(!encendida())despierta(false);else if(!pantalla)despierta(true);
  if(p)for(const c of p.cantes)if(c.id>visto){visto=c.id;if(!c.correcto){avisarUnRato(`${c.nombre} ha cantado ${NOMBRES[c.tipo]} y no ${c.tipo==='LINEA'?'la':'lo'} tiene.`);hayMal=canta}}
  const bolas=p&&e!=='CANCELADA'?p.bolas:[],ultima=bolas.at(-1);
  [...$('tablero').children].forEach((li,i)=>{li.className=!bolas.includes(i+1)?'':i+1===ultima?'si ultima':'si'});
  $('tirada').hidden=!viva;
  if(viva){if($('ultima').textContent!==String(ultima??'–')){$('ultima').textContent=ultima??'–';$('ultima').classList.remove('sale');void $('ultima').offsetWidth;$('ultima').classList.add('sale')}
    $('previas').replaceChildren(...bolas.slice(-6,-1).reverse().map(n=>nodo('li',n)));
    const todas=bolas.length>=90;
    $('estado').textContent=e==='ESPERA'?'Comprobando':todas&&!canta?'Ya han salido los 90 números':e==='PARADA'?`Parada · ${bolas.length} de 90`:canta?`${bolas.length} de 90`:p.control&&!mia()?`${bolas.length} de 90 · canta otra pantalla`:'En pausa: pulsa Seguir';
    $('seguir').disabled=ocupado||canta||todas&&!aMedias||e==='ESPERA';$('parar').disabled=!canta;$('repetir').disabled=canta||!ultima||e==='ESPERA';
    $('cerrar').hidden=!todas||canta||e==='ESPERA'}
  pintarEspera();
  const linea=p?.linea_cantada?premios(p,'LINEA'):'',bingo=e==='TERMINADA'?premios(p,'BINGO'):'';
  $('resultado').hidden=!(linea||e==='TERMINADA'||e==='CANCELADA');
  $('rtitulo').textContent=e==='TERMINADA'?(bingo?'¡Bingo!':'Partida terminada sin bingo'):e==='CANCELADA'?'Partida cancelada':'¡Línea!';
  $('rtexto').textContent=e==='CANCELADA'?'Se ha devuelto el dinero de los cartones.':[bingo&&'Bingo: '+bingo,linea&&'Línea: '+linea].filter(Boolean).join('\n');
  const abierta=e==='ABIERTA';$('venta').hidden=!abierta;
  if(abierta){pintarCuenta();$('aqui').hidden=mia();$('vdesc').textContent=`${p.codigo} · ${p.descripcion}`;$('vinfo').textContent=`A ${euros(p.precio)} el cartón. ${p.vendidos?`Van ${cuantos(p.vendidos,'cartón','cartones')} de ${cuantos(p.jugadores,'jugador','jugadores')}.`:'Todavía no ha comprado nadie.'}`;
    const reglas=[['Línea','lo que gastó el ganador, hasta un tercio'],['Al acumulado',`${p.porcentaje} % del resto`],['Bingo','todo lo demás'],['El acumulado se gana',`en ${p.limite} bolas o menos`]];
    $('premios').replaceChildren(...reglas.map(([a,b])=>{const li=nodo('li',a);li.append(nodo('span',b));return li}));$('empezar').disabled=ocupado||!p.vendidos}
  if($('reglas').hidden&&acabada){const f=$('reglas');f.precio.value='0,50';f.minutos.value=2;f.porcentaje.value=p?.porcentaje??10;f.limite.value=p?.limite??60;f.segundos.value=p?.segundos??10}
  $('reglas').hidden=!acabada;
  $('quien').hidden=acabada||!p.ventas.length;if(!acabada)$('ventas').replaceChildren(...p.ventas.map(v=>{const li=nodo('li',v.nombre);li.append(nodo('b',cuantos(v.cartones,'cartón','cartones')));return li}));
  $('cancelar').hidden=acabada||p.linea_cantada||e==='ESPERA';$('cancelar').disabled=ocupado};

// Cambios que hay que contar en voz alta
function cambio(de,p){
  const habla=canta||de==='ESPERA'&&hablaba;
  if(de==='ABIERTA'&&p.estado==='EN_JUEGO'&&mia()){setTimeout(()=>cantar('empezar'));return}
  if(p.estado==='ESPERA'){hablaba=canta;detener();if(hablaba)decir(p.espera.tipo==='LINEA'?'linea':'bingo')}
  else if(de==='ESPERA'&&habla)decir(p.estado==='TERMINADA'?'bingook':'lineaok');
  else if(p.estado!=='EN_JUEGO')detener();
  if(p.estado==='TERMINADA'||p.estado==='CANCELADA')hablaba=false}
let hablaba=false;
function detener(){++turno;canta=false;hayMal=false;callar()}

function pintarEspera(){const e=Juego.datos?.partida?.espera;$('espera').hidden=!e;if(!e)return;
  const p=Juego.datos.partida,g=p.cantes.filter(c=>c.correcto&&c.tipo===e.tipo&&c.bola===p.bolas.length);
  const t=`¡${e.tipo==='LINEA'?'Línea':'Bingo'} de ${lista(g.map(conNumero))}! ¿Alguien más?${vaGanando(g)}`;if($('tespera').textContent!==t)$('tespera').textContent=t;$('cuenta').textContent=Juego.quedan()}
function pintarCuenta(){const t=Juego.empieza?`Empieza en ${Juego.cuentaAtras()}`:'Cartones a la venta';if($('vtitulo').textContent!==t)$('vtitulo').textContent=t}
setInterval(()=>{pintarEspera();pintarCuenta()},250);

const esperar=ms=>new Promise(r=>setTimeout(r,ms));
async function cantar(saludo){
  const t=++turno;canta=true;despierta(true);Juego.pintar(Juego.datos);await decir(saludo);
  while(t===turno){
    const bolas=()=>Juego.datos.partida.bolas;
    if(dichas>=90){detener();Juego.pintar(Juego.datos);decir('fin');return}
    aMedias=true;
    if(bolas().length<=dichas){
      try{await Juego.hacer('bola',{orden:dichas+1,control:ESTA},6000)}
      catch(x){if(t!==turno)return;avisar(avisoRed=x.message);if(x.codigo!==0&&x.codigo<500&&x.codigo!==429){detener();Juego.pintar(Juego.datos);return}await esperar(1500);continue}
      if(t!==turno)return;if(avisoRed&&$('aviso').textContent===avisoRed)avisar('');avisoRed='';
      if(bolas().length<=dichas){detener();Juego.pintar(Juego.datos);return}}
    const suena=await decir(bolas()[dichas]);if(t!==turno)return;
    if(suena===false){detener();avisar('El sonido se ha cortado. Pulsa Seguir.');Juego.hacer('parar').catch(()=>{});return}
    dichas++;aMedias=false;
    for(const fin=performance.now()+ +$('ritmo').value;performance.now()<fin||hayMal;){
      if(hayMal){hayMal=false;await decir('mal')}else await esperar(Math.min(100,fin-performance.now()));
      if(t!==turno)return}}}

async function accion(f){if(ocupado)return;ocupado=true;avisar('');Juego.pintar(Juego.datos);
  try{await f()}catch(x){avisar(x.message)}finally{ocupado=false;Juego.pintar(Juego.datos)}}
$('reglas').onsubmit=e=>{e.preventDefault();const f=e.target;error(f,'');const precio=f.precio.value.replace(/[\s€]/g,'').replace(',','.');
  if(!/^\d{1,3}(\.\d{1,2})?$/.test(precio)||!Number(precio))return error(f,'Escribe un precio como 0,50 o 1.');
  preparar();accion(()=>Juego.pedir('POST','/partidas',{control:ESTA,precio,minutos:+f.minutos.value,porcentaje:+f.porcentaje.value,limite:+f.limite.value,segundos:+f.segundos.value}))};
$('empezar').onclick=()=>{preparar();accion(()=>Juego.hacer('empezar',{control:ESTA}))};
$('aplazar').onclick=()=>accion(()=>Juego.hacer('aplazar'));
$('aqui').onclick=()=>{preparar();accion(()=>Juego.hacer('control',{control:ESTA}))};
$('seguir').onclick=()=>{preparar();accion(async()=>{await Juego.hacer('seguir',{control:ESTA});cantar('seguir')})};
$('parar').onclick=()=>{detener();accion(()=>Juego.hacer('parar'))};
$('repetir').onclick=()=>{preparar();decir(muestra())};
$('cancelar').onclick=()=>{if(confirm('¿Cancelar la partida? Se devuelve el dinero de todos los cartones.'))accion(()=>Juego.hacer('cancelar'))};
$('cerrar').onclick=()=>{if(confirm('¿Seguro que nadie tiene bingo? El dinero del bingo irá al acumulado.'))accion(()=>Juego.hacer('cerrar'))};

(async()=>{for(;;){try{await Juego.pedir('GET','/partida');break}catch(x){if(x.codigo===401)return;avisar(x.message);await esperar(3000)}}
  avisar('');$('cargando').hidden=true;$('mesa').hidden=false;Juego.seguir()})();

// ===== FIN DEL ARCHIVO web/control.js =====
