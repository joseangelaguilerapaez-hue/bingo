// Administración: grabar los números y las frases con voz propia (después de motes.js).
// El móvil graba en su formato; aquí se recorta el silencio, se iguala el volumen y se manda como WAV.
'use strict';
const FRASES_PROPIAS={empezar:'Empezamos.',seguir:'Seguimos.',linea:'¡Han cantado línea! Paramos para comprobar.',lineaok:'Línea correcta. ¡Seguimos para bingo!',bingo:'¡Han cantado bingo! Paramos para comprobar.',bingook:'¡Bingo correcto! Enhorabuena.',mal:'No es correcto. Seguimos jugando.',fin:'Ya han salido los noventa números.'};
const SEGUNDOS=8,FRECUENCIA=24000;
let grabadas={};
async function verGrabadas(){grabadas=await api('GET','/voz')}
const esNumero=k=>/^\d/.test(k);
// Qué se graba: {k, mote}. «k» es el número o la frase; «mote», el que se dice (null en las frases y en los números sin mote).
const todas=()=>[...Array.from({length:90},(_,i)=>String(i+1)).flatMap(k=>{const m=motes.filter(m=>String(m.numero)===k);return m.length?m.map(mote=>({k,mote})):[{k,mote:null}]}),...Object.keys(FRASES_PROPIAS).map(k=>({k,mote:null}))];
const suyas=({k,mote})=>(grabadas[k]??[]).filter(g=>g.mote_id===(mote?.id??null)),igual=(a,b)=>a.k===b.k&&a.mote?.id===b.mote?.id;
// Las de números con mote que no se sabe cuál dicen: son de antes de unirlas (migración 0015) o se ha quitado su mote.
const sueltas=()=>Object.keys(grabadas).filter(k=>motes.some(m=>String(m.numero)===k)&&grabadas[k].some(g=>g.mote_id===null));
function microfono(que){const van=suyas(que).length,b=nodo('button',null,van?'mic hecho':'mic suave');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15z" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';if(van>1)b.append(nodo('small',van));
  b.setAttribute('aria-label',(van?`${cuantos(van,'grabación','grabaciones')}. Ver o añadir: `:'Grabar ')+(esNumero(que.k)?`el ${que.k}${que.mote?', '+que.mote.nombre:''}`:`«${FRASES_PROPIAS[que.k]}»`));b.onclick=()=>abrirGrabadora(que);return b}
// El altavoz: cómo suena ese mote. Con tu grabación (si hay varias, cada toque dice la siguiente) o, si no la tiene, con la voz del móvil.
const porCual={},CIFRAS=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve'];let boton=null;
function escuchador(que){const van=suyas(que),{k,mote}=que,b=nodo('button',null,van.length?'oir hecho':'oir suave');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  b.setAttribute('aria-label',`Escuchar el ${k}${mote?', '+mote.nombre:''}${van.length?'':', con la voz del móvil'}`);
  b.onclick=()=>{const seguia=boton===b;callarToma();if(seguia)return;boton=b;b.classList.add('sonando');
    const fin=()=>{if(boton===b)callarToma()},mal=t=>{if(boton!==b)return;callarToma();avisarUnRato(t)};
    if(van.length){const c=k+'/'+(mote?.id??''),i=(porCual[c]??0)%van.length;porCual[c]=i+1;
      const a=altavoz=new Audio(`api/voz/${van[i].id}.wav`);a.onended=fin;a.onerror=()=>mal('No se ha podido escuchar. Mira la conexión y vuelve a pulsar.');a.play().catch(()=>a.onerror());return}
    if(!('speechSynthesis'in window))return mal('Este navegador no tiene voz para decirlo.');
    // Lo mismo que dice en la partida la voz del móvil (voz.js).
    const f=frase=new SpeechSynthesisUtterance(`${k}${k>9?`; ${[...k].map(c=>CIFRAS[c]).join(', ')}.`:''}${mote?` ¡${mote.nombre[0].toUpperCase()+mote.nombre.slice(1)}!`:''}`),v=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('es'));
    f.lang='es-ES';f.rate=.95;f.voice=v.find(v=>v.lang.replace('_','-')==='es-ES')??v[0]??null;f.onend=fin;f.onerror=()=>mal('La voz del móvil no responde.');speechSynthesis.speak(f)};return b}
function pintarGrabadas(){
  const motivos=todas(),van=motivos.filter(q=>suyas(q).length),n=van.filter(q=>esNumero(q.k)).length,total=Object.values(grabadas).reduce((t,l)=>t+l.length,0),sin=sueltas();
  $('sueltas').hidden=!sin.length;$('sueltas').querySelector('p').textContent=`Hay grabaciones que no sé qué mote dicen (${sin.length>1?'los números':'el'} ${lista(sin)}). No sonarán hasta que lo digas.`;
  $('grabadas').textContent=`Llevas ${n} de ${motivos.length-8} motes y ${van.length-n} de 8 frases${total>van.length?`, con ${total} grabaciones en total`:''}. Suena la del mote que toca y, si tiene varias, en cada partida una al azar. Para oírla al jugar, elige «Voz de José» en el selector de voces. Lo que falte lo dirá la voz del móvil.`;
  $('grabarfaltan').hidden=van.length===motivos.length;
  $('lasfrases').replaceChildren(...Object.entries(FRASES_PROPIAS).map(([k,t])=>{const li=nodo('li');li.append(nodo('div',t),microfono({k,mote:null}));return li}))}

// La grabadora
let cual={k:'',mote:null},flujo=null,grabando=null,toma=null,tope=0,vez=0,guardando=false,idToma='',altavoz=null,frase=null,contexto=null;
function soltar(){clearTimeout(tope);const g=grabando;grabando=null;if(g?.state==='recording'){g.onstop=null;g.stop()}flujo?.getTracks().forEach(t=>t.stop());flujo=null}
function callarToma(){altavoz?.pause();altavoz=null;if(frase){frase=null;speechSynthesis.cancel()}boton?.classList.remove('sonando');boton=null}
function pintarGrabadora(estado){
  if(estado!=null)$('gestado').textContent=estado;const van=suyas(cual),lleno=van.length>=10;
  $('ggrabar').textContent=grabando?'Parar':toma?'Repetir':van.length?'Grabar otra':'Grabar';$('ggrabar').className=grabando?'grabando':toma?'oscuro':'principal';
  $('gtoma').hidden=!toma||!!grabando;$('gotra').hidden=van.length>=9;
  $('ggrabar').disabled=guardando||lleno;for(const b of ['goir','gguardar','gotra','gsaltar','gcerrar'])$(b).disabled=guardando;
  $('gguardadas').replaceChildren(...(grabando||toma?[]:van).map(({id:n},i)=>{const li=nodo('li',`${i+1}.`),o=nodo('button','Escuchar','suave'),b=nodo('button','Borrar','suave');
    o.setAttribute('aria-label',`Escuchar la grabación ${i+1}`);b.setAttribute('aria-label',`Borrar la grabación ${i+1}`);o.disabled=b.disabled=guardando;o.onclick=()=>oir(n);b.onclick=()=>borrarGrabada(n);li.append(o,b);return li}))}
function preparada(que,aviso=''){++vez;soltar();callarToma();cual=que;toma=null;const{k,mote}=que,van=suyas(que).length;
  $('gtitulo').textContent=esNumero(k)?`El ${k}`:'Frase';
  $('gtexto').textContent=esNumero(k)?`Di el número y su mote, todo seguido: «¡El ${k}${mote?', '+mote.nombre:''}!»`:`Por ejemplo: «${FRASES_PROPIAS[k]}»`;
  pintarGrabadora(aviso+(van>=10?'Ya tiene 10, el máximo.':van?'Puedes añadir otra distinta.':'Pulsa Grabar y habla cerca del móvil.'))}
function abrirGrabadora(que){preparada(que);if(!$('grabadora').open)$('grabadora').showModal()}
function siguiente(){const t=todas(),i=t.findIndex(q=>igual(q,cual)),orden=[...t.slice(i+1),...t.slice(0,i)];return orden.find(q=>!suyas(q).length)}
$('grabarfaltan').onclick=()=>abrirGrabadora(todas().find(q=>!suyas(q).length));
$('gcerrar').onclick=()=>$('grabadora').close();
$('grabadora').oncancel=e=>{if(guardando)e.preventDefault()};
$('grabadora').onclose=()=>{++vez;soltar();callarToma();toma=null;if(yo&&enMotes())pintarMotes()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&grabando)preparada(cual,'Se ha cortado. ')});
$('gsaltar').onclick=()=>{const q=siguiente();if(q)preparada(q);else $('grabadora').close()};

$('ggrabar').onclick=async()=>{
  if(grabando){if(grabando.state==='recording')grabando.stop();return}
  callarToma();const v=++vez;toma=null;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return pintarGrabadora('Este navegador no puede grabar. Prueba con Chrome o Safari actualizados.');
  contexto??=new(window.AudioContext||window.webkitAudioContext)();contexto.resume();
  $('ggrabar').disabled=true;$('gestado').textContent='Preparando el micrófono…';let f;
  try{f=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,autoGainControl:true,echoCancellation:false}})}
  catch(x){if(v===vez)pintarGrabadora(x.name==='NotAllowedError'?'El móvil no deja usar el micrófono. Dale permiso a esta página en el candado, junto a la dirección, y vuelve a pulsar.':x.name==='NotFoundError'?'No encuentro ningún micrófono.':'El micrófono no responde. Cierra otras aplicaciones que lo usen y repite.');return}
  if(v!==vez||!$('grabadora').open)return f.getTracks().forEach(t=>t.stop());
  flujo=f;const trozos=[],g=new MediaRecorder(f);grabando=g;
  g.ondataavailable=e=>{if(e.data.size)trozos.push(e.data)};
  g.onstart=()=>{if(v===vez)pintarGrabadora('Habla ahora…')};
  g.onerror=()=>{if(v===vez)preparada(cual,'No se ha podido grabar. ')};
  g.onstop=async()=>{if(v!==vez)return;clearTimeout(tope);soltar();$('ggrabar').disabled=true;$('gestado').textContent='Un momento…';let w=null;
    try{w=await enWav(new Blob(trozos,{type:g.mimeType}))}catch{}
    if(v!==vez)return;toma=w;idToma=crypto.randomUUID();pintarGrabadora(w?'Escúchala. Si te gusta, guárdala.':'No se ha oído nada. Repítela más cerca del móvil.');if(w)oir()};
  g.start();tope=setTimeout(()=>{if(g.state==='recording')g.stop()},SEGUNDOS*1000)};

// Sin silencio al principio y al final, con un volumen parecido en todas y en mono.
async function enWav(b){
  const a=await contexto.decodeAudioData(await b.arrayBuffer()),n=Math.ceil(a.duration*FRECUENCIA),o=new OfflineAudioContext(1,n,FRECUENCIA),s=o.createBufferSource();
  s.buffer=a;s.connect(o.destination);s.start();const x=(await o.startRendering()).getChannelData(0);
  const paso=FRECUENCIA/100,fuerza=[];for(let i=0;i+paso<=x.length;i+=paso){let t=0;for(let j=i;j<i+paso;j++)t+=x[j]*x[j];fuerza.push(Math.sqrt(t/paso))}
  const max=Math.max(...fuerza);if(!(max>.008))return null;const umbral=Math.max(max*.06,.003),voz=fuerza.flatMap((e,i)=>e>umbral?[i]:[]);
  const de=Math.max(0,voz[0]-10)*paso,hasta=Math.min(x.length,(voz.at(-1)+20)*paso),y=x.subarray(de,hasta);if(y.length<FRECUENCIA*.25)return null;
  let pico=0;for(const m of y)pico=Math.max(pico,Math.abs(m));const media=Math.sqrt(voz.reduce((t,i)=>t+fuerza[i]**2,0)/voz.length),gana=Math.min(.16/media,.97/pico);
  const d=new DataView(new ArrayBuffer(44+y.length*2)),txt=(p,t)=>[...t].forEach((c,i)=>d.setUint8(p+i,c.charCodeAt(0)));
  txt(0,'RIFF');d.setUint32(4,36+y.length*2,true);txt(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,FRECUENCIA,true);d.setUint32(28,FRECUENCIA*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);txt(36,'data');d.setUint32(40,y.length*2,true);
  y.forEach((m,i)=>d.setInt16(44+i*2,Math.round(m*gana*32767),true));return new Blob([d],{type:'audio/wav'})}

function oir(n){callarToma();const u=n?`api/voz/${n}.wav`:URL.createObjectURL(toma),a=altavoz=new Audio(u);
  a.onended=a.onpause=()=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u)};a.play().catch(()=>{if(altavoz===a)$('gestado').textContent='Pulsa Escuchar para oírla.'})}
$('goir').onclick=()=>oir();
async function cambiarGrabada(pedir,luego){guardando=true;callarToma();pintarGrabadora('Guardando…');
  try{grabadas=await pedir();guardando=false;luego()}
  catch(x){guardando=false;if(!yo)$('grabadora').close();else pintarGrabadora(x.message)}}
const guardarToma=luego=>{const que=cual,{k,mote}=que,hecho=esNumero(k)?`El ${k}, guardado. `:'La frase, guardada. ';cambiarGrabada(()=>api('POST',`/voz/${k}?toma=${idToma}${mote?`&mote=${mote.id}`:''}`,toma),()=>luego(que,hecho))};
$('gguardar').onclick=()=>guardarToma((q,hecho)=>{const s=siguiente();if(s)preparada(s,hecho);else{$('grabadora').close();avisar('¡Ya están todos grabados!')}});
$('gotra').onclick=()=>guardarToma(preparada);
const borrarGrabada=n=>{if(confirm('¿Borrar esta grabación?'))cambiarGrabada(()=>api('DELETE',`/voz/${n}`),()=>preparada(cual,'Borrada. '))};

// Repartir: escuchar cada grabación sin mote y tocar el que dice.
let repartiendo=false;
function pintarReparto(estado=''){
  const k=sueltas()[0];if(!k){if($('repartovoz').open){$('repartovoz').close();avisar('Ya está cada grabación con su mote.')}return}
  $('rnumero').textContent=`El ${k}`;$('restado').textContent=estado;const van=grabadas[k].filter(g=>g.mote_id===null);
  $('rlista').replaceChildren(...van.map((g,i)=>{const li=nodo('li'),boton=(t,c,f)=>{const b=nodo('button',t,c);b.disabled=repartiendo;b.onclick=f;return b},fila=nodo('div',null,'fila');
    fila.append(boton(van.length>1?`Escuchar la ${i+1}`:'Escuchar','oscuro',()=>oir(g.id)),boton('Borrar','suave',()=>{if(confirm('¿Borrar esta grabación?'))repartir(()=>api('DELETE',`/voz/${g.id}`),'Borrada.')}));
    li.append(fila,nodo('p','¿Qué mote dice?'),...motes.filter(m=>String(m.numero)===k).map(m=>boton(m.nombre,'principal',()=>repartir(()=>api('PUT',`/voz/${g.id}`,{mote_id:m.id}),`Guardada con «${m.nombre}».`))));return li}))}
async function repartir(pedir,hecho){if(repartiendo)return;repartiendo=true;callarToma();pintarReparto('Guardando…');
  try{grabadas=await pedir();repartiendo=false;pintarReparto(hecho)}
  catch(x){repartiendo=false;if(yo)pintarReparto(x.message);else $('repartovoz').close()}}
$('repartir').onclick=()=>{pintarReparto();if(sueltas().length)$('repartovoz').showModal()};
$('rcerrar').onclick=()=>$('repartovoz').close();
$('repartovoz').onclose=()=>{callarToma();if(yo&&enMotes())pintarMotes()};

// ===== FIN DEL ARCHIVO web/grabar.js =====
