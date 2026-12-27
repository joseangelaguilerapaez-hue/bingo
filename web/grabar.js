// Administración: grabar los números y las frases con voz propia (después de motes.js).
// El móvil graba en su formato; aquí se recorta el silencio, se iguala el volumen y se manda como WAV.
'use strict';
const FRASES_PROPIAS={empezar:'Empezamos.',seguir:'Seguimos.',linea:'¡Han cantado línea! Paramos para comprobar.',lineaok:'Línea correcta. ¡Seguimos para bingo!',bingo:'¡Han cantado bingo! Paramos para comprobar.',bingook:'¡Bingo correcto! Enhorabuena.',mal:'No es correcto. Seguimos jugando.',fin:'Ya han salido los noventa números.'};
const TODAS=[...Array.from({length:90},(_,i)=>String(i+1)),...Object.keys(FRASES_PROPIAS)],SEGUNDOS=8,FRECUENCIA=24000;
let grabadas={};
async function verGrabadas(){grabadas=await api('GET','/voz')}
const esNumero=k=>/^\d/.test(k);
function microfono(k){const b=nodo('button',null,grabadas[k]?'mic hecho':'mic suave');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15z" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  b.setAttribute('aria-label',(grabadas[k]?'Grabado. Volver a grabar ':'Grabar ')+(esNumero(k)?'el '+k:`«${FRASES_PROPIAS[k]}»`));b.onclick=()=>abrirGrabadora(k);return b}
function pintarGrabadas(){
  const van=TODAS.filter(k=>grabadas[k]),n=van.filter(esNumero).length;
  $('grabadas').textContent=`Llevas ${n} de 90 números y ${van.length-n} de 8 frases. Para oírla al jugar, elige «Voz de José» en el selector de voces. Lo que falte lo dirá la voz del móvil.`;
  $('grabarfaltan').hidden=van.length===TODAS.length;
  $('lasfrases').replaceChildren(...Object.entries(FRASES_PROPIAS).map(([k,t])=>{const li=nodo('li');li.append(nodo('div',t),microfono(k));return li}))}

// La grabadora
let cual='',flujo=null,grabando=null,toma=null,tope=0,vez=0,guardando=false,altavoz=null,contexto=null;
function soltar(){clearTimeout(tope);const g=grabando;grabando=null;if(g?.state==='recording'){g.onstop=null;g.stop()}flujo?.getTracks().forEach(t=>t.stop());flujo=null}
function callarToma(){altavoz?.pause();altavoz=null}
function pintarGrabadora(estado){
  const hay=!!grabadas[cual];if(estado!=null)$('gestado').textContent=estado;
  $('ggrabar').textContent=grabando?'Parar':toma?'Repetir':'Grabar';$('ggrabar').className=grabando?'grabando':toma?'oscuro':'principal';
  $('goir').textContent=toma||!hay?'Escuchar':'Escuchar la guardada';$('goir').disabled=!!grabando||!toma&&!hay;
  $('gguardar').disabled=!toma||!!grabando||guardando;$('ggrabar').disabled=$('gsaltar').disabled=$('gcerrar').disabled=guardando;
  $('gborrar').hidden=!hay||!!toma||!!grabando;$('gborrar').disabled=guardando}
function preparada(k,aviso=''){++vez;soltar();callarToma();cual=k;toma=null;
  $('gtitulo').textContent=esNumero(k)?`El ${k}`:'Frase';
  const suyos=motes.filter(m=>String(m.numero)===k).map(m=>m.nombre);
  $('gtexto').textContent=esNumero(k)?`Di el número y su mote, todo seguido: «¡El ${k}${suyos.length?', '+suyos[0]:''}!»`:`Por ejemplo: «${FRASES_PROPIAS[k]}»`;
  pintarGrabadora(aviso+(grabadas[k]?'Ya está grabado. Puedes escucharlo o grabarlo de nuevo.':'Pulsa Grabar y habla cerca del móvil.'))}
function abrirGrabadora(k){preparada(k);if(!$('grabadora').open)$('grabadora').showModal()}
function siguiente(){const i=TODAS.indexOf(cual),orden=[...TODAS.slice(i+1),...TODAS.slice(0,i)];return orden.find(k=>!grabadas[k])}
$('grabarfaltan').onclick=()=>abrirGrabadora(TODAS.find(k=>!grabadas[k]));
$('gcerrar').onclick=()=>$('grabadora').close();
$('grabadora').oncancel=e=>{if(guardando)e.preventDefault()};
$('grabadora').onclose=()=>{++vez;soltar();callarToma();toma=null;if(yo&&enMotes())pintarMotes()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&grabando)preparada(cual,'Se ha cortado. ')});
$('gsaltar').onclick=()=>{const k=siguiente();if(k)preparada(k);else $('grabadora').close()};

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
    if(v!==vez)return;toma=w;pintarGrabadora(w?'Escúchala. Si te gusta, guárdala.':'No se ha oído nada. Repítela más cerca del móvil.');if(w)oir()};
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

function oir(){callarToma();const u=toma?URL.createObjectURL(toma):`api/voz/${cual}.wav?v=${grabadas[cual]}`,a=altavoz=new Audio(u);
  a.onended=a.onpause=()=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u)};a.play().catch(()=>{if(altavoz===a)$('gestado').textContent='Pulsa Escuchar para oírla.'})}
$('goir').onclick=oir;
async function cambiarGrabada(pedir,luego){guardando=true;callarToma();pintarGrabadora('Guardando…');
  try{grabadas=await pedir();guardando=false;luego()}
  catch(x){guardando=false;if(!yo)$('grabadora').close();else pintarGrabadora(x.message)}}
$('gguardar').onclick=()=>{const k=cual;cambiarGrabada(()=>api('PUT',`/voz/${k}`,toma),()=>{const s=siguiente();if(s)preparada(s,`${esNumero(k)?'El '+k:'La frase'}, guardado. `.replace('frase, guardado','frase, guardada'));else{$('grabadora').close();avisar('¡Ya están todos grabados!')}})};
$('gborrar').onclick=()=>{if(confirm('¿Borrar esta grabación?'))cambiarGrabada(()=>api('DELETE',`/voz/${cual}`),()=>preparada(cual,'Borrada. '))};

// ===== FIN DEL ARCHIVO web/grabar.js =====
