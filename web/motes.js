// Administración: motes de las bolas y su distracción (después de admin.js y distracciones.js).
'use strict';
let motes=[];
const enMotes=()=>!$('motes').hidden;
async function verMotes(lista){const t=++turno,[d]=await Promise.all([lista??api('GET','/motes'),verGrabadas()]);if(t!==turno)return;
  motes=d;ficha=mensaje=null;pintarMotes();if(!enMotes())mostrar('motes')}
function pintarMotes(){
  const q=llano($('buscarmote').value.trim()),n=/^\d+$/.test(q);
  const filas=Array.from({length:90},(_,i)=>({numero:i+1,suyos:motes.filter(m=>m.numero===i+1)})).filter(f=>!q||(n?String(f.numero)===q:f.suyos.some(m=>llano(m.nombre).includes(q))));
  $('losmotes').replaceChildren(...filas.map(f=>{const li=nodo('li'),d=nodo('div');li.append(nodo('b',f.numero),d);
    for(const m of f.suyos){const b=nodo('button',m.nombre);if(m.distraccion)b.append(nodo('small',nombreDistraccion(m.distraccion)));b.onclick=()=>cambiarMote(m);d.append(b)}
    const b=nodo('button','+','suave mas');b.setAttribute('aria-label',`Añadir un mote al ${f.numero}`);b.onclick=()=>nuevoMote(f.numero);li.append(b,microfono(String(f.numero)));return li}));
  pintarGrabadas();
  $('sinmotes').hidden=filas.length>0}
const MOTE=v=>['nombre','Mote',{maxlength:40,autocomplete:'off',required:true,placeholder:'la niña bonita'},v];
const nombreDistraccion=id=>Distracciones.catalogo.find(c=>c.id===id)?.nombre??id;
// Si el mote tiene una que ya no está en el catálogo, se sigue viendo: guardar otra cosa no la quita.
const DISTRACCION=v=>['distraccion','Distracción',{opciones:[['','Ninguna'],...Distracciones.catalogo.map(c=>[c.id,c.nombre]),...v&&!Distracciones.catalogo.some(c=>c.id===v)?[[v,v]]:[]]},v];
const nuevoMote=numero=>ventana({titulo:`Mote nuevo para el ${numero}`,texto:'Lo dirá la voz del móvil. Las voces grabadas solo dicen los que venían puestos; los demás se ven escritos.',boton:'Añadir',campos:[MOTE(),DISTRACCION()],
  accion:async v=>{const d=await api('POST','/motes',{numero,nombre:v.nombre,distraccion:v.distraccion||null});return{texto:`Añadido al ${numero}.`,ver:()=>verMotes(d)}}});
const cambiarMote=m=>ventana({titulo:`Mote del ${m.numero}`,boton:'Guardar',campos:[MOTE(m.nombre),DISTRACCION(m.distraccion),['quitar','Quitar este mote',{type:'checkbox'},false]],
  accion:async v=>{const d=v.quitar?await api('DELETE',`/motes/${m.id}`):await api('PUT',`/motes/${m.id}`,{nombre:v.nombre,distraccion:v.distraccion||null});return{texto:v.quitar?`«${m.nombre}» quitado.`:'Mote guardado.',ver:()=>verMotes(d)}}});
$('buscarmote').oninput=pintarMotes;
$('irmotes').onclick=()=>{$('buscarmote').value='';verMotes().then(()=>$('titulomotes').focus({preventScroll:true})).catch(x=>avisar(x.message))};

// ===== FIN DEL ARCHIVO web/motes.js =====
