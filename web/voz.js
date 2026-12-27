// La voz que canta (después de comun.js): la usan control.html, papel.html y, para el administrador, jugar.html, con los selectores #idioma, #voces y #ritmo.
// Cada página puede cambiar «cantando» (si hay números en marcha) y «muestra» (qué decir al elegir voz).
'use strict';
const LOCAL={es:'es-ES',en:'en-GB',fr:'fr-FR',de:'de-DE',it:'it-IT',pt:'pt-PT'},CLAVE_VOZ='bingo-voz';
let cantando=()=>false,muestra=()=>73;
const propias=()=>VOCES.filter(v=>v[2]===lengua);

// Voces: las del móvil («m:» y su nombre, o «movil» sin elegir) y las grabadas (web/voz-*.mp3).
const hayMovil='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window,pistas={};
let audio=null,sonando=null,fallos=0,frase=null,voz=hayMovil?'movil':VOCES[0][0],lengua='es';
const delTelefono=()=>{try{return speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lengua))}catch(e){return[]}};
const esGrabada=()=>propias().some(v=>v[0]===voz);
function nota(t){$('nota').textContent=t;$('nota').hidden=!t}
function listarVoces(){
  const s=$('voces');s.textContent='';const grupo=(titulo,lista)=>{const g=document.createElement('optgroup');g.label=titulo;lista.forEach(([v,t])=>g.append(new Option(t,v)));s.append(g)};
  if(hayMovil)grupo('Voz del móvil',[['movil','Voz del móvil'],...delTelefono().map(v=>['m:'+v.voiceURI,`${v.name} (${v.lang})`])]);
  grupo('Voces grabadas',propias());s.value=voz;
  if(s.selectedIndex<0)s.value=hayMovil?'movil':propias()[0][0]} // la guardada puede tardar en aparecer: no se olvida
async function cargar(id){
  const abrir=async()=>{const datos=await fetch(`voz-${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
    return audio.decodeAudioData(datos)};
  pistas[id]??=abrir().catch(()=>{delete pistas[id];return null});return pistas[id]}
function preparar(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();cargar(esGrabada()?voz:propias()[0][0]);if(esGrabada()&&conMotes())cargar('motes-'+voz)}catch(e){}}
let habla=0;
function callar(){habla++;try{speechSynthesis.cancel()}catch(e){}try{sonando?.stop()}catch(e){}sonando=null}
async function grabacion(k,h,id,mote){if(!audio)preparar();let p=await cargar(id);
  if(!p&&id!==VOCES[0][0]){nota('No se ha podido cargar esa voz.');id=VOCES[0][0];p=await cargar(id)}
  if(!p||h!==habla)return;
  // El móvil puede cortar el audio (una llamada, la pantalla bloqueada): si no vuelve, se avisa a quien canta.
  if(audio.state!=='running'){await Promise.race([audio.resume().catch(()=>{}),new Promise(f=>setTimeout(f,1000))]);if(h!==habla)return;if(audio.state!=='running')return false}
  await sonar(p,POS[id][k]);
  // Los motes van en otra grabación. Los que no están grabados (los añade el administrador) solo se ven escritos.
  const trozo=mote&&POS_MOTES[id]?.[mote.toLowerCase()];if(!trozo||h!==habla)return;
  const m=await Promise.race([cargar('motes-'+id),new Promise(f=>setTimeout(f,3000))]);if(m&&h===habla)await sonar(m,trozo)}
const sonar=(p,trozo)=>new Promise(fin=>{sonando=audio.createBufferSource();sonando.buffer=p;sonando.connect(audio.destination);sonando.onended=fin;sonando.start(0,...trozo);setTimeout(fin,trozo[1]*1000+400)});
function delMovil(k,mote){return new Promise(fin=>{let listo=false,empezo=false;const acabar=v=>{if(!listo){listo=true;fin(v)}};
  try{frase=new SpeechSynthesisUtterance(FRASES[lengua][k]+(mote?` ¡${mote[0].toUpperCase()+mote.slice(1)}!`:''));frase.lang=LOCAL[lengua];frase.rate=.95;
    const v=delTelefono(),una=v.find(x=>'m:'+x.voiceURI===voz)||v.find(x=>x.lang.replace('_','-').startsWith(LOCAL[lengua]))||v[0];if(una){frase.voice=una;frase.lang=una.lang}
    frase.onstart=()=>{empezo=true};frase.onend=()=>acabar(true);frase.onerror=()=>acabar(empezo);
    speechSynthesis.speak(frase);setTimeout(()=>empezo||acabar(false),4000);setTimeout(()=>acabar(true),9000)}catch(e){acabar(false)}})}
// Devuelve false si no ha podido sonar.
async function decir(k){k=String(k);callar();const h=habla,mote=moteDe(k);let id=voz;
  if(!esGrabada()){if(await delMovil(k,mote)){fallos=0;return}if(h!==habla)return;
    id=propias()[0][0];if(++fallos>1){voz=id;listarVoces();nota('La voz del móvil no responde aquí: suena una grabada.')}
    try{speechSynthesis.cancel()}catch(e){}}
  return grabacion(k,h,id,mote)}

// El mote de ese número en esta partida. Solo se dice en español.
const moteDe=k=>lengua==='es'&&typeof Juego!=='undefined'&&Juego.datos?.partida?.motes?.[k]||'';
const conMotes=()=>lengua==='es'&&typeof Juego!=='undefined'&&!!Juego.datos?.partida?.motes;

// Selectores
function guardarVoz(){try{localStorage.setItem(CLAVE_VOZ,JSON.stringify({voz,lengua,ritmo:$('ritmo').value}))}catch(e){}}
function probarVoz(){fallos=0;nota('');listarVoces();guardarVoz();preparar();if(!cantando())decir(muestra())}
$('idioma').onchange=()=>{lengua=$('idioma').value;voz=hayMovil?'movil':propias()[0][0];probarVoz()};
$('voces').onchange=()=>{voz=$('voces').value;probarVoz()};
$('ritmo').onchange=guardarVoz;
try{speechSynthesis.addEventListener('voiceschanged',listarVoces)}catch(e){}
try{const g=JSON.parse(localStorage.getItem(CLAVE_VOZ));
  if(g&&[...$('ritmo').options].some(o=>o.value===g.ritmo))$('ritmo').value=g.ritmo;
  if(g&&Object.hasOwn(LOCAL,g.lengua))lengua=g.lengua;voz=hayMovil?'movil':propias()[0][0];if(g?.voz&&(propias().some(v=>v[0]===g.voz)||hayMovil))voz=g.voz}catch(e){}
$('idioma').value=lengua;listarVoces();

// ===== FIN DEL ARCHIVO web/voz.js =====
