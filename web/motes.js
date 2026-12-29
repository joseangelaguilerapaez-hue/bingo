// Administración: motes de las bolas y su distracción (después de admin.js y distracciones.js).
'use strict';
let motes=[];
const enMotes=()=>!$('motes').hidden;
async function verMotes(lista){const t=++turno,[d]=await Promise.all([lista??api('GET','/motes'),verGrabadas()]);if(t!==turno)return;
  motes=d;ficha=mensaje=null;pintarMotes();if(!enMotes())mostrar('motes')}
function pintarMotes(){
  const q=llano($('buscarmote').value.trim()),n=/^\d+$/.test(q);
  const filas=Array.from({length:90},(_,i)=>({numero:i+1,suyos:motes.filter(m=>m.numero===i+1)})).filter(f=>!q||(n?String(f.numero)===q:f.suyos.some(m=>llano(m.nombre).includes(q))));
  // Cada mote, con lo suyo: su nombre, su micrófono y su altavoz; debajo, su distracción y el ojo para verla.
  $('losmotes').replaceChildren(...filas.map(f=>{const li=nodo('li'),d=nodo('div');li.append(nodo('b',f.numero),d);
    const mas=nodo('button','+ Otro mote','mas');mas.setAttribute('aria-label',`Añadir otro mote al ${f.numero}`);mas.onclick=()=>nuevoMote(f.numero);
    for(const m of f.suyos){const fila=nodo('div',null,'mote'),b=nodo('button',m.nombre,'nombre');b.onclick=()=>cambiarMote(m);const que={k:String(m.numero),mote:m};fila.append(b,microfono(que),escuchador(que),elegirDistraccion(m),ojo(m));d.append(fila)}
    if(f.suyos.length)d.lastChild.append(mas);else{const fila=nodo('div',null,'mote');const que={k:String(f.numero),mote:null};fila.append(nodo('span','Sin mote'),microfono(que),escuchador(que),mas);d.append(fila)}
    return li}));
  pintarGrabadas();
  $('sinmotes').hidden=filas.length>0}
const MOTE=v=>['nombre','Mote',{maxlength:40,autocomplete:'off',required:true,placeholder:'la niña bonita'},v];
// Si el mote tiene una que ya no está en el catálogo, se sigue viendo: guardar otra cosa no la quita.
// Solo las libres y la suya: cada una se usa en un mote.
const opcionesDe=v=>[['','Sin distracción'],...Distracciones.catalogo.filter(c=>c.id===v||!motes.some(m=>m.distraccion===c.id)).map(c=>[c.id,c.nombre]),...v&&!Distracciones.catalogo.some(c=>c.id===v)?[[v,v]]:[]];
function elegirDistraccion(m){const s=nodo('select');s.setAttribute('aria-label',`Distracción de «${m.nombre}», el ${m.numero}`);s.append(...opcionesDe(m.distraccion).map(([v,t])=>new Option(t,v)));s.value=m.distraccion??'';s.classList.toggle('puesta',!!m.distraccion);
  s.onchange=async()=>{s.disabled=true;const nombre=s.selectedOptions[0].text;
    try{motes=await api('PUT',`/motes/${m.id}`,{nombre:m.nombre,distraccion:s.value||null});if(!yo)return;avisar(`«${m.nombre}»: ${nombre}.`);if(enMotes())pintarMotes()}
    catch(x){s.value=m.distraccion??'';s.disabled=false;if(yo)avisar(x.message)}};return s}
// El ojo: la distracción sale aquí mismo, por delante de la lista. Al salir de los motes, se quita.
function ojo(m){const c=Distracciones.catalogo.find(c=>c.id===m.distraccion),b=nodo('button',null,'ver suave');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>';
  b.disabled=!c;b.setAttribute('aria-label',c?`Ver la distracción de «${m.nombre}»: ${c.nombre}`:`«${m.nombre}» no tiene distracción`);
  b.onclick=async()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return avisarUnRato('Este móvil tiene activado «reducir movimiento»: por eso aquí no salen las distracciones.');
    try{await Distracciones.preparar(c.id)}catch{return avisarUnRato('No se ha podido cargar la distracción. Mira la conexión y vuelve a pulsar.')}
    if(enMotes())Distracciones.lanzar(c.id)};return b}
new MutationObserver(()=>{if(!enMotes()){Distracciones.limpiar();callarToma()}}).observe($('motes'),{attributes:true,attributeFilter:['hidden']});
const nuevoMote=numero=>ventana({titulo:`Mote nuevo para el ${numero}`,texto:'Lo dirá la voz del móvil. Las voces grabadas solo dicen los que venían puestos; los demás se ven escritos.',boton:'Añadir',campos:[MOTE(),['distraccion','Distracción',{opciones:opcionesDe()}]],
  accion:async v=>{const d=await api('POST','/motes',{numero,nombre:v.nombre,distraccion:v.distraccion||null});return{texto:`Añadido al ${numero}.`,ver:()=>verMotes(d)}}});
const cambiarMote=m=>ventana({titulo:`Mote del ${m.numero}`,texto:suyas({k:String(m.numero),mote:m}).length?'Tiene grabaciones: si cambias el nombre, seguirán diciendo el de antes.':'',boton:'Guardar',campos:[MOTE(m.nombre),['quitar','Quitar este mote',{type:'checkbox'},false]],
  accion:async v=>{const d=v.quitar?await api('DELETE',`/motes/${m.id}`):await api('PUT',`/motes/${m.id}`,{nombre:v.nombre});return{texto:v.quitar?`«${m.nombre}» quitado.`:'Mote guardado.',ver:()=>verMotes(d)}}});
$('buscarmote').oninput=pintarMotes;
$('irmotes').onclick=()=>{$('buscarmote').value='';verMotes().then(()=>$('titulomotes').focus({preventScroll:true})).catch(x=>avisar(x.message))};

// ===== FIN DEL ARCHIVO web/motes.js =====
