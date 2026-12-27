// Administración: escribir mensajes, preguntas y encuestas, y ver qué ha contestado cada uno.
'use strict';
const TIPOS={INFORMATIVO:'Informativo',PREGUNTA:'Pregunta',ENCUESTA:'Encuesta'};
const estado=m=>{const info=m.tipo==='INFORMATIVO';
  return(m.faltan||!m.hechos?`${info?'Lo han leído':'Han contestado'} ${m.hechos} de ${m.hechos+m.faltan||m.destinatarios}`:info?'Lo han leído todos':'Han contestado todos')+(m.cerrado?' · Cerrado':'')};
const conAviso=f=>f.catch(x=>avisar(x.message));

async function verMensajeria(antes){const t=++turno,d=await api('GET','/mensajes'+(antes?`?antes_de=${antes}`:''));if(t!==turno)return;
  ficha=mensaje=null;if(!antes)$('mensajes').replaceChildren();
  $('mensajes').append(...d.mensajes.map(m=>{const li=nodo('li'),b=nodo('button');b.append(nodo('small',`${TIPOS[m.tipo]} · ${fecha(m.enviado)}`),nodo('span',m.texto),nodo('small',estado(m)));b.onclick=()=>conAviso(verMensaje(m.id));li.append(b);return li}));
  $('sinmensajes').hidden=$('mensajes').childElementCount>0;$('masmensajes').hidden=!d.hay_mas;$('masmensajes').dataset.antes=d.mensajes.at(-1)?.id??'';if(!antes){mostrar('mensajeria');$('titulomensajes').focus({preventScroll:true})}}
$('irmensajes').onclick=()=>conAviso(verMensajeria());
$('masmensajes').onclick=()=>conAviso(verMensajeria($('masmensajes').dataset.antes));
for(const b of document.querySelectorAll('.amensajes'))b.onclick=()=>conAviso(verMensajeria());
for(const b of document.querySelectorAll('.alista'))b.onclick=()=>conAviso(verLista().then(()=>$('ltitulo').focus({preventScroll:true})));

// Escribir. La clave es de este mensaje: repetir tras un corte no lo envía dos veces.
let claveNuevo='';
$('escribir').onclick=()=>conAviso((async()=>{const t=++turno,d=await api('GET','/usuarios');if(t!==turno)return;
  const f=$('fnuevo'),activos=d.usuarios.filter(u=>u.activo);f.reset();error(f,'');claveNuevo=crypto.randomUUID();$('atodos').textContent=`A todos (${activos.length})`;
  $('npersonas').replaceChildren(...activos.map(u=>{const l=nodo('label',null,'marca'),i=nodo('input');i.type='checkbox';i.name='persona';i.value=u.id;l.append(i,nodo('span',u.nombre));return l}));
  f.onchange();mostrar('redactar');$('titulonuevo').focus({preventScroll:true})})());
$('fnuevo').onchange=()=>{const f=$('fnuevo');$('deencuesta').hidden=f.tipo.value!=='ENCUESTA';$('npersonas').hidden=f.aquien.value!=='algunos'};
$('fnuevo').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.principal'),encuesta=f.tipo.value==='ENCUESTA',t=turno;error(f,'');b.disabled=true;
  try{const m=await api('POST','/mensajes',{clave:claveNuevo,tipo:f.tipo.value,texto:f.texto.value,
      opciones:encuesta?f.opciones.value.split('\n').map(o=>o.trim()).filter(Boolean):[],varias:encuesta&&f.varias.checked,
      usuarios:f.aquien.value==='todos'?null:[...f.querySelectorAll('[name=persona]:checked')].map(i=>Number(i.value))});
    if(t!==turno)return;ensenar(m);avisar('Enviado. Les aparecerá al entrar en el bingo.')}
  catch(x){if(yo)error(f,x.message)}finally{b.disabled=false}};

// Uno enviado
async function verMensaje(id){const t=++turno,m=await api('GET',`/mensajes/${id}`);if(t===turno)ensenar(m)}
function ensenar(m){pintarMensaje(m);mostrar('enviado');$('mtipo').focus({preventScroll:true})}
// Con la ficha abierta, las respuestas van apareciendo solas.
let pintado='';
setInterval(async()=>{if(!mensaje||mensaje.cerrado||$('enviado').hidden||$('ventana').open||document.hidden)return;
  const t=turno;try{const m=await api('GET',`/mensajes/${mensaje.id}`);if(t===turno&&!$('ventana').open)pintarMensaje(m)}catch{}},5000);
function pintarMensaje(m){
  ficha=null;mensaje=m;const firma=JSON.stringify(m);if(firma===pintado)return;pintado=firma;const info=m.tipo==='INFORMATIVO';
  $('mtipo').textContent=TIPOS[m.tipo];$('mdatos').textContent=`${fecha(m.enviado)} · por ${m.autor}${m.varias?' · Se pueden elegir varias':''}`;$('mtexto').textContent=m.texto;
  $('mestado').textContent=estado(m)+(m.comunicado?' · Resultado comunicado':'');
  $('recuento').replaceChildren(...m.recuento.map(r=>{const li=nodo('li');li.append(nodo('b',`${r.texto}: ${r.nombres.length}`),nodo('small',r.nombres.join(', ')));return li}));
  $('comunicar').hidden=info||m.comunicado;$('comunicar').className=m.faltan?'oscuro':'principal';$('retirarlo').hidden=!!m.cerrado||!m.faltan;
  const avisables=m.personas.some(p=>p.falta&&p.whatsapp)&&!m.cerrado;$('ayudawa').hidden=!avisables;
  $('personas').replaceChildren(...m.personas.map(p=>{const li=nodo('li',null,'mov'),s=nodo('span',p.nombre);
    s.append(nodo('small',p.respondido?`${p.respuesta.join(', ')} · ${fecha(p.respondido)}`:p.leido?`${info?'Leído':'Lo ha visto, sin contestar'} · ${fecha(p.leido)}`:p.activo?'Sin leer':'Desactivado'));li.append(s);
    if(p.falta&&!m.cerrado){if(p.whatsapp){const a=nodo('a','Avisar','boton suave');a.href=`https://wa.me/${p.whatsapp.slice(1)}?text=${encodeURIComponent(`Hola, ${p.nombre}. Tienes ${info?'un mensaje':m.tipo==='PREGUNTA'?'una pregunta':'una encuesta'} en el bingo: ${location.origin}`)}`;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',`Avisar a ${p.nombre} por WhatsApp`);li.append(a)}else li.append(nodo('small','Sin WhatsApp'))}
    return li}))}
$('comunicar').onclick=()=>conAviso((async()=>{
  const t=turno,m=await api('GET',`/mensajes/${mensaje.id}`);if(t!==turno||$('ventana').open)return;pintarMensaje(m);if(m.comunicado)return;const clave=crypto.randomUUID();ventana({titulo:'Comunicar el resultado',boton:'Enviar',
  texto:(m.faltan?`Todavía ${m.faltan===1?'falta 1 persona':`faltan ${m.faltan} personas`} por contestar, y ya no ${m.faltan===1?'podrá':'podrán'} hacerlo. `:'')+'Les llegará a todos los que lo recibieron. Puedes cambiar el texto.',
  campos:[['texto','Mensaje',{rows:7,maxlength:2000,required:true},m.propuesta]],
  accion:async v=>{const r=await api('POST',`/mensajes/${m.id}/resultado`,{clave,texto:v.texto,contestados:m.hechos});return{texto:'Resultado enviado.',ver:()=>verMensaje(r.id)}}})})());
$('retirarlo').onclick=()=>{const m=mensaje;ventana({titulo:'Retirar mensaje',texto:'Dejará de aparecerles a los que faltan. Lo ya contestado se conserva.',boton:'Retirar',
  accion:async()=>{await api('POST',`/mensajes/${m.id}/retirar`);return{texto:'Mensaje retirado.',ver:()=>verMensaje(m.id)}}})};

// ===== FIN DEL ARCHIVO web/mensajes.js =====
