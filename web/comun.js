// Lo que comparten las pantallas: hablar con la API en /api/, formatos y seguimiento de la partida.
'use strict';
const $=id=>document.getElementById(id);
const euros=t=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(t);
const fecha=t=>new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(t));
const PIN={type:'password',inputmode:'numeric',pattern:'[0-9]{6}',maxlength:6,title:'6 cifras',autocomplete:'new-password',required:true};
let alCaducar=()=>{}; // cada pantalla decide qué hacer cuando ya no hay sesión

class Fallo extends Error{constructor(texto,codigo){super(texto);this.codigo=codigo}}
async function api(metodo,camino,datos,limite=20000){
  let r;
  // no-store: que el navegador no tire de nada guardado, ni siquiera de un desvío antiguo.
  try{r=await fetch('api'+camino,{method:metodo,cache:'no-store',headers:{...datos&&{'Content-Type':datos instanceof Blob?datos.type:'application/json'},...typeof yo!=='undefined'&&yo&&{'X-Usuario':yo.id}},body:datos instanceof Blob?datos:datos&&JSON.stringify(datos),signal:AbortSignal.timeout(limite)})}
  catch{throw new Fallo('No hay conexión con el bingo. Vuelve a intentarlo.',0)}
  if(r.status===204)return null;
  const j=await r.json().catch(()=>null);
  if(!r.ok||j===null){
    if(r.status===401)alCaducar();
    if(r.status===429)throw new Fallo('Hay mucha gente a la vez. Espera unos segundos y repite.',429);
    throw new Fallo(typeof j?.detail==='string'?j.detail:'El bingo no responde bien. Vuelve a intentarlo.',r.status)}
  return j}

function avisar(t){$('aviso').textContent=t;$('aviso').hidden=!t}
let borrar=0;
function avisarUnRato(t){avisar(t);clearTimeout(borrar);borrar=setTimeout(()=>{if($('aviso').textContent===t)avisar('')},6000)}
function error(form,t){const p=form.querySelector('.error');p.textContent=t;p.hidden=!t}
function nodo(etiqueta,texto,clase){const n=document.createElement(etiqueta);if(texto!=null)n.textContent=texto;if(clase)n.className=clase;return n}
const cuantos=(n,uno,varios)=>`${n} ${n===1?uno:varios}`;
const lista=n=>n.length>1?n.slice(0,-1).join(', ')+' y '+n.at(-1):n[0];
const NOMBRES={LINEA:'línea',BINGO:'bingo'};

// La partida: se pregunta cada poco cómo va. «pintar» recibe siempre lo último.
// El mote de la última bola, escrito junto a ella. Sin motes en esta partida, no ocupa sitio.
function pintarMote(p){const m=p.motes,t=m?.[p.bolas.at(-1)]??'';$('mote').hidden=!m;if($('mote').textContent!==t)$('mote').textContent=t}

const Juego={
  datos:null,pintar:()=>{},pedidas:0,aplicada:0,ultimaAccion:0,reloj:0,fallos:0,finEspera:0,empieza:0,
  async pedir(metodo,camino,datos,limite=metodo==='GET'?5000:20000){
    const n=++this.pedidas,d=await api(metodo,camino,datos,limite);
    // Lo que responde una acción manda: las consultas que ya iban de camino pueden traer lo de antes.
    // Y entre acciones, la última: la respuesta atrasada de otra anterior no la deshace.
    const accion=metodo!=='GET';
    if(accion?n>this.ultimaAccion:n>this.aplicada){if(accion)this.ultimaAccion=n;this.aplicada=accion?this.pedidas:n;this.datos=d;const e=d.partida?.espera;this.finEspera=e?performance.now()+e.quedan*1000:0;const h=d.partida?.empieza;this.empieza=h==null?0:performance.now()+h*1000;this.pintar(d)}
    return d},
  hacer(accion,datos,limite){return this.pedir('POST',`/partidas/${this.datos.partida.id}/${accion}`,datos,limite)},
  quedan(){return Math.max(0,Math.ceil((this.finEspera-performance.now())/1000))},
  // «1 minuto 57», «45 segundos»
  cuentaAtras(){const s=Math.max(0,Math.ceil((this.empieza-performance.now())/1000)),m=Math.floor(s/60);
    return m?cuantos(m,'minuto','minutos')+(s%60?' '+s%60:''):cuantos(s,'segundo','segundos')},
  seguir(){clearTimeout(this.reloj);const m=++this.marca;
    const vuelta=async()=>{
      if(!document.hidden||this.siempre)try{await this.pedir('GET','/partida');this.conexion(true)}catch(x){if(x.codigo!==401)this.conexion(false)}
      if(m!==this.marca)return;
      const viva=this.empieza||['REPARTO','EN_JUEGO','PARADA','ESPERA'].includes(this.datos?.partida?.estado);this.reloj=setTimeout(vuelta,viva?1000:3000)};
    return vuelta()},
  marca:0,siempre:false,
  parar(){++this.marca;clearTimeout(this.reloj);this.datos=null;this.aplicada=this.pedidas},
  conexion(bien){this.fallos=bien?0:this.fallos+1;$('sinred').hidden=this.fallos<1}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Juego.datos)Juego.seguir()});

// La pantalla no se apaga mientras haga falta («encendida» lo decide cada página).
let pantalla=null,encendida=()=>false;
async function despierta(si){try{if(si&&!pantalla){pantalla=await navigator.wakeLock.request('screen');pantalla.addEventListener('release',()=>{pantalla=null})}else if(!si){pantalla?.release();pantalla=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&encendida())despierta(true)});

// Gana la bola más temprana: [los que ganan, los que lo completaron después]
function ganan(cantes){const m=Math.min(...cantes.map(c=>c.orden));return[cantes.filter(c=>c.orden===m),cantes.filter(c=>c.orden>m)]}
const vaGanando=cantes=>{const[g,tarde]=ganan(cantes);return tarde.length?` Va ganando ${lista(g.map(c=>c.nombre))}, que lo completó antes.`:''};
const conNumero=c=>`${c.nombre} con el ${c.numero}`;
// «Ana con el 47 y Luis con el 12: 1,00 € cada uno», de los que han acertado ya con el premio repartido.
function premios(partida,tipo){
  const [g,tarde]=ganan(partida.cantes.filter(c=>c.tipo===tipo&&c.correcto));if(!g.length)return'';
  const cada=g.length>1?' cada uno':'',bote=g.filter(c=>Number(c.acumulado));
  return`${lista(g.map(conNumero))}: ${euros(g[0].premio)}${cada}${bote.length?`. Acumulado para ${lista(bote.map(c=>c.nombre))}: ${euros(bote[0].acumulado)}${bote.length>1?' cada uno':''}`:''}${tarde.length?`. ${lista(tarde.map(conNumero))}, más tarde`:''}`}
// «Línea 3,00 € · Bingo 15,00 € · Al acumulado 2,00 €», lo que hay en juego. Cantada la línea, ya no sale.
const enJuego=p=>[!p.linea_cantada&&['Línea',p.premios.linea],['Bingo',p.premios.bingo],['Al acumulado',p.premios.acumulado]].filter(Boolean).map(([que,x])=>`${que} ${euros(x)}`).join(' · ');
// Al acabar: lo que ha entrado en el acumulado y en cuánto se queda.
const alAcumulado=d=>'Acumulado: '+(Number(d.partida.al_acumulado)?`entran ${euros(d.partida.al_acumulado)} y queda en`:'se queda en')+` ${euros(d.acumulado)}`;

// ===== FIN DEL ARCHIVO web/comun.js =====
