// Pantalla de administración: usuarios y monederos. Habla con la API en /api/.
'use strict';
const $=id=>document.getElementById(id);
const euros=t=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(t);
const fecha=t=>new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(t));
const PIN={type:'password',inputmode:'numeric',pattern:'[0-9]{6}',maxlength:6,title:'6 cifras',autocomplete:'new-password',required:true};
let yo=null,usuarios=[],ficha=null,turno=0;

class Fallo extends Error{constructor(texto,codigo){super(texto);this.codigo=codigo}}
async function api(metodo,camino,datos){
  let r;
  try{r=await fetch('api'+camino,{method:metodo,headers:datos?{'Content-Type':'application/json'}:{},body:datos&&JSON.stringify(datos),signal:AbortSignal.timeout(20000)})}
  catch{throw new Fallo('No hay conexión con el bingo. Vuelve a intentarlo.',0)}
  if(r.status===204)return null;
  const j=await r.json().catch(()=>null);
  if(!r.ok||j===null){
    if(r.status===401&&yo){yo=null;++turno;const dudosa=duda;duda=false;cerrarVentana();mostrar('entrada');
      error($('fentrada'),dudosa?'Tu sesión ha caducado. Vuelve a entrar y comprueba si lo último se guardó; si estabas cambiando tu PIN, prueba también con el nuevo.':'Tu sesión ha caducado: vuelve a entrar. Lo último no se ha guardado.')}
    throw new Fallo(typeof j?.detail==='string'?j.detail:'El bingo no responde bien. Vuelve a intentarlo.',r.status)}
  return j}

function mostrar(id){for(const m of document.querySelectorAll('main'))m.hidden=m.id!==id;$('salir').hidden=!yo;avisar('');scrollTo(0,0)}
function avisar(t){$('aviso').textContent=t;$('aviso').hidden=!t}
function error(form,t){const p=form.querySelector('.error');p.textContent=t;p.hidden=!t}
function nodo(etiqueta,texto,clase){const n=document.createElement(etiqueta);if(texto!=null)n.textContent=texto;if(clase)n.className=clase;return n}

// Entrada y salida
$('fentrada').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;error(f,'');
  try{const u=await api('POST','/sesion',{nombre:f.nombre.value,pin:f.pin.value});f.pin.value='';await dentro(u)}
  catch(x){f.pin.value='';error(f,x.message)}finally{b.disabled=false}};
async function dentro(u){
  if(!u.es_administrador){await api('DELETE','/sesion').catch(()=>{});throw new Fallo('Esta pantalla es solo para administradores.')}
  yo=u;await verLista();$('ltitulo').focus({preventScroll:true})}
$('salir').onclick=async()=>{try{await api('DELETE','/sesion');yo=null;++turno;usuarios=[];ficha=null;mostrar('entrada')}catch(x){avisar(x.message)}};

// Lista
async function verLista(){const t=++turno,d=await api('GET','/usuarios');if(t!==turno)return;ficha=null;usuarios=d.usuarios;$('total').textContent=euros(d.total);pintarLista();mostrar('lista')}
const llano=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function pintarLista(){const q=llano($('buscar').value.trim());
  const v=usuarios.filter(u=>llano(`${u.nombre} ${u.codigo} ${u.descripcion??''}`).includes(q));
  $('usuarios').replaceChildren(...v.map(u=>{const li=nodo('li'),b=nodo('button',null,u.activo?'':'inactivo'),s=nodo('span',u.nombre);
    s.append(nodo('span',datos(u)));b.append(s,nodo('b',euros(u.saldo)));b.onclick=()=>abrir(u.id);li.append(b);return li}));
  $('vacio').hidden=v.length>0}
const datos=u=>[u.codigo,u.descripcion,u.es_administrador&&'Administrador',!u.activo&&'Desactivado'].filter(Boolean).join(' · ');
$('buscar').oninput=pintarLista;
$('volver').onclick=()=>verLista().then(()=>$('ltitulo').focus({preventScroll:true})).catch(x=>avisar(x.message));
const abrir=id=>verFicha(id).then(()=>$('fnombre').focus({preventScroll:true})).catch(x=>avisar(x.message));

// Ficha
async function verFicha(id){const t=++turno,d=await api('GET',`/usuarios/${id}/movimientos`);if(t!==turno)return;
  ficha=d.usuario;const u=ficha;$('fnombre').textContent=u.nombre;$('fdatos').textContent=datos(u);$('fsaldo').textContent=euros(u.saldo);
  $('retirar').disabled=Number(u.saldo)<=0;$('movimientos').replaceChildren();pintarMovimientos(d);$('sinmov').hidden=d.movimientos.length>0;mostrar('ficha')}
function pintarMovimientos(d){
  $('movimientos').append(...d.movimientos.map(m=>{const li=nodo('li',null,'mov'+(m.anulado?' anulado':'')),s=nodo('span',m.descripcion+(m.anulado?' (anulado)':''));
    s.append(nodo('small',[fecha(m.fecha),m.autor&&'por '+m.autor,m.concepto].filter(Boolean).join(' · ')),nodo('small','Saldo: '+euros(m.saldo_posterior)));
    li.append(s,nodo('b',(m.signo>0?'+':'−')+euros(m.importe),m.signo>0?'sube':''));
    if(!m.anulado&&!m.anula_a_id){const b=nodo('button','Anular','suave');b.setAttribute('aria-label',`Anular ${m.descripcion} de ${euros(m.importe)}`);b.onclick=()=>anular(m);li.append(b)}
    return li}));
  $('mas').hidden=!d.hay_mas;$('mas').dataset.antes=d.movimientos.at(-1)?.id??''}
$('mas').onclick=async()=>{const b=$('mas'),t=turno,antes=b.dataset.antes;b.disabled=true;
  try{const d=await api('GET',`/usuarios/${ficha.id}/movimientos?antes_de=${antes}`);if(t===turno&&antes===b.dataset.antes)pintarMovimientos(d)}
  catch(x){avisar(x.message)}finally{b.disabled=false}};

// Ventana con un formulario. «hacer» recibe los valores; si falla, la ventana sigue abierta.
let hacer=null,ocupada=false,duda=false; // duda: se envió algo y no se sabe si llegó a guardarse
function ventana({titulo,texto='',campos=[],boton,accion}){
  $('vtitulo').textContent=titulo;$('vtexto').textContent=texto;$('vtexto').hidden=!texto;$('vsi').textContent=boton;error($('vform'),'');
  $('vcampos').replaceChildren(...campos.map(([nombre,rotulo,attrs={},valor=''])=>{const l=nodo('label',rotulo+' '),i=nodo('input');i.name=nombre;
    for(const[k,v]of Object.entries(attrs))if(v!==false)i.setAttribute(k,v===true?'':v);
    if(attrs.type==='checkbox'){i.checked=!!valor;l.className='marca';l.prepend(i)}else{i.value=valor??'';l.append(i)}return l}));
  hacer=accion;duda=false;$('ventana').showModal()}
function cerrarVentana(){hacer=null;if($('ventana').open)$('ventana').close();$('vcampos').replaceChildren()}
$('vno').onclick=()=>{if(!ocupada)cerrarVentana()};
$('ventana').oncancel=e=>{if(ocupada)e.preventDefault()};
$('ventana').onclose=async()=>{
  if($('ventana').open)return;
  if(ocupada&&hacer)return $('ventana').showModal(); // el navegador puede forzar el cierre a media operación
  $('vcampos').replaceChildren();
  if(duda&&yo){duda=false;const t='No sé si lo último llegó a guardarse. Compruébalo aquí antes de repetirlo.';avisar(t);
    try{await(ficha?verFicha(ficha.id):verLista());avisar(t)}catch{if(yo)avisar(t+' No he podido refrescar la pantalla: recárgala.')}}};
$('vform').onsubmit=async e=>{e.preventDefault();if(ocupada)return;ocupada=true;$('vsi').disabled=$('vno').disabled=true;error(e.target,'');
  const v={};for(const i of $('vcampos').querySelectorAll('input'))v[i.name]=i.type==='checkbox'?i.checked:i.value;
  const libre=()=>{ocupada=false;$('vsi').disabled=$('vno').disabled=false};let fin;
  try{fin=await hacer(v)}
  catch(x){libre();if(x.codigo===0||x.codigo>=500)duda=true;if(yo)error(e.target,x.message);return}
  duda=false;libre();cerrarVentana();avisar(fin.texto);
  try{await fin.ver();avisar(fin.texto);if(document.activeElement===document.body)$(ficha?'fnombre':'ltitulo').focus({preventScroll:true})}
  catch{if(yo)avisar(fin.texto+' No he podido refrescar la pantalla: recárgala.')}};

// «1.234,50», «1234,5» y «12.50» → «1234.50», «1234.5» y «12.50». «1.234» es dudoso y se rechaza.
function importe(t){t=t.replace(/[\s€]/g,'');
  if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t))t=t.replace(/\./g,'');
  t=t.replace(',','.');
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(t)||Number(t)<=0)throw new Fallo('Escribe un importe como 10 o 12,50.');
  return t}
const IMPORTE={inputmode:'decimal',autocomplete:'off',required:true},CONCEPTO=['concepto','Concepto (opcional)',{maxlength:200,autocomplete:'off'}];
const refrescar=(id,texto)=>({texto,ver:()=>verFicha(id)});

// La clave se crea al abrir la ventana: repetir tras un corte no anota el dinero dos veces.
$('ingresar').onclick=()=>{const u=ficha,clave=crypto.randomUUID();ventana({titulo:`Bizum de ${u.nombre}`,texto:'Apúntalo cuando ya lo hayas recibido.',boton:'Apuntar',
  campos:[['importe','Importe en euros',IMPORTE],CONCEPTO],
  accion:async v=>{const m=await api('POST',`/usuarios/${u.id}/bizum`,{clave,importe:importe(v.importe),concepto:v.concepto});return refrescar(u.id,`Apuntados ${euros(m.importe)} a ${u.nombre}.`)}})};
$('retirar').onclick=()=>{const u=ficha,clave=crypto.randomUUID();ventana({titulo:`Retirada de ${u.nombre}`,texto:`Tiene ${euros(u.saldo)}. Para una retirada parcial, cambia el importe.`,boton:'Retirar',
  campos:[['importe','Importe en euros',IMPORTE,u.saldo.replace('.',',')],CONCEPTO],
  accion:async v=>{const m=await api('POST',`/usuarios/${u.id}/retirada`,{clave,importe:importe(v.importe),concepto:v.concepto});return refrescar(u.id,`Retirados ${euros(m.importe)} de ${u.nombre}. Ahora hazle el Bizum.`)}})};
function anular(m){const u=ficha,clave=crypto.randomUUID();ventana({titulo:'Anular movimiento',texto:`${m.descripcion}: ${euros(m.importe)}, del ${fecha(m.fecha)}. Se anotará otro movimiento que lo deshace.`,boton:'Anular movimiento',
  campos:[['concepto','Motivo (opcional)',{maxlength:200,autocomplete:'off'}]],
  accion:async v=>{await api('POST',`/movimientos/${m.id}/anular`,{clave,concepto:v.concepto});return refrescar(u.id,'Movimiento anulado.')}})}

// Usuarios
const NOMBRE=v=>['nombre','Nombre (con él entra)',{maxlength:60,autocomplete:'off',required:true},v],DESCRIPCION=v=>['descripcion','Descripción (opcional)',{maxlength:150,autocomplete:'off'},v],
  ADMIN=v=>['es_administrador','Es administrador',{type:'checkbox'},v];
$('nuevo').onclick=()=>ventana({titulo:'Nuevo usuario',boton:'Crear',campos:[NOMBRE(),DESCRIPCION(),['pin','PIN de 6 cifras',{...PIN,type:'text',autocomplete:'off'}],ADMIN(false)],
  accion:async v=>{const u=await api('POST','/usuarios',v);return refrescar(u.id,`Creado ${u.nombre}. Su código para el Bizum es ${u.codigo}.`)}});
$('editar').onclick=()=>{const u=ficha;ventana({titulo:'Cambiar datos',boton:'Guardar',campos:[NOMBRE(u.nombre),DESCRIPCION(u.descripcion),ADMIN(u.es_administrador),['activo','Activo (puede entrar y jugar)',{type:'checkbox'},u.activo]],
  accion:async v=>{await api('PUT',`/usuarios/${u.id}`,v);return refrescar(u.id,'Datos guardados.')}})};
$('nuevopin').onclick=()=>{const u=ficha;if(u.id===yo.id)return cambiarMiPin();ventana({titulo:`PIN nuevo para ${u.nombre}`,texto:'Se cerrarán sus sesiones y tendrá que entrar con el PIN nuevo.',boton:'Poner PIN',campos:[['pin','PIN de 6 cifras',{...PIN,type:'text',autocomplete:'off'}]],
  accion:async v=>{await api('PUT',`/usuarios/${u.id}/pin`,v);return refrescar(u.id,`PIN cambiado. Díselo a ${u.nombre}.`)}})};
function cambiarMiPin(){const vuelta=ficha?.id;ventana({titulo:'Cambiar mi PIN',boton:'Cambiar',campos:[['pin_actual','PIN actual',{...PIN,autocomplete:'current-password'}],['pin_nuevo','PIN nuevo',PIN],['otra','Repite el PIN nuevo',PIN]],
  accion:async v=>{if(v.pin_nuevo!==v.otra)throw new Fallo('Los dos PIN nuevos no coinciden.');await api('POST','/yo/pin',{pin_actual:v.pin_actual,pin_nuevo:v.pin_nuevo});return{texto:'PIN cambiado.',ver:()=>vuelta?verFicha(vuelta):verLista()}}})}
$('mipin').onclick=cambiarMiPin;

(async()=>{try{await dentro(await api('GET','/yo'))}catch(x){yo=null;mostrar('entrada');if(x.codigo!==401)error($('fentrada'),x.message)}})();

// ===== FIN DEL ARCHIVO web/admin.js =====
