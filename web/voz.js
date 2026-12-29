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
// Voz propia: la que graba el administrador, con el mote dentro. Lo que falte lo dice la del móvil.
// Cada una dice un mote: solo suenan las del que toca. Las que no se sabe cuál dicen no suenan, salvo en partidas sin motes.
// Con varias se sortea una en cada partida, la misma en todos los móviles: así solo se bajan las que tocan.
const PROPIA='propia',audios={};let mias={},pidiendoMias=null,bajandoMias=false;
let semilla=()=>Juego.datos?.partida?.id??0;
function sorteada(k,mote=losMotes()?.[k]){let l=(mias[k]??[]);if(/^\d/.test(k)&&mote)l=l.filter(g=>g.mote===mote);l=l.map(g=>g.id);if(!/^\d/.test(k))return l[Math.floor(Math.random()*l.length)]; // las frases, al azar cada vez
  let x=Math.imul(semilla()+1,73856093)^Math.imul(+k,19349663);x=Math.imul(x^x>>>15,0x5bd1e995);x=Math.imul(x^x>>>13,0x5bd1e995);return l[((x^x>>>16)>>>0)%l.length]}
const traerMias=()=>pidiendoMias??=api('GET','/voz',null,8000).then(m=>{mias=m;listarVoces();if(voz===PROPIA&&audio)bajarMias()}).catch(()=>{pidiendoMias=null});
const bajarMia=n=>audios[n]??=fetch(`api/voz/${n}.wav`,{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete audios[n];return null});
// Se bajan poco a poco antes de que hagan falta; el móvil las guarda para otro día.
async function bajarMias(){if(bajandoMias)return;bajandoMias=true;const de=semilla(),tocan=Object.keys(mias).flatMap(k=>!/^\d/.test(k)?mias[k].map(g=>g.id):losMotes()?[...new Set(mias[k].map(g=>g.mote))].filter(Boolean).map(m=>sorteada(k,m)):sorteada(k));
  for(const n in audios)if(!tocan.includes(+n))delete audios[n];
  for(const n of tocan){if(voz!==PROPIA||lengua!=='es'||semilla()!==de)break;if(audios[n])continue;await bajarMia(n);await new Promise(f=>setTimeout(f,120))}
  bajandoMias=false}
// null: no se ha podido, que lo diga otra voz.
async function conMiVoz(n,h){if(!audio)preparar();if(!audio)return null;
  const d=await Promise.race([bajarMia(n),new Promise(f=>setTimeout(()=>f(null),3000))]);if(h!==habla)return;if(!d)return null;
  const p=await audio.decodeAudioData(d.slice(0)).catch(()=>null);if(h!==habla)return;if(!p)return null;
  if(!await suenaYa())return h===habla?false:undefined;if(h===habla)await sonar(p,[0,p.duration])}
const esGrabada=()=>propias().some(v=>v[0]===voz);
function nota(t){$('nota').textContent=t;$('nota').hidden=!t}
function listarVoces(){
  const s=$('voces');s.textContent='';const grupo=(titulo,lista)=>{const g=document.createElement('optgroup');g.label=titulo;lista.forEach(([v,t])=>g.append(new Option(t,v)));s.append(g)};
  if(hayMovil)grupo('Voz del móvil',[['movil','Voz del móvil'],...delTelefono().map(v=>['m:'+v.voiceURI,`${v.name} (${v.lang})`])]);
  if(lengua==='es'&&Object.keys(mias).length)grupo('Voz propia',[[PROPIA,'Voz de José']]);
  grupo('Voces grabadas',propias());s.value=voz;
  if(s.selectedIndex<0)s.value=hayMovil?'movil':propias()[0][0]} // la guardada puede tardar en aparecer: no se olvida
async function cargar(id){
  const abrir=async()=>{const datos=await fetch(`voz-${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
    return audio.decodeAudioData(datos)};
  pistas[id]??=abrir().catch(()=>{delete pistas[id];return null});return pistas[id]}
function preparar(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();cargar(esGrabada()?voz:propias()[0][0]);if(esGrabada()&&conMotes())cargar('motes-'+voz);traerMias();if(voz===PROPIA)bajarMias()}catch(e){}}
let habla=0;
function callar(){habla++;try{speechSynthesis.cancel()}catch(e){}try{sonando?.stop()}catch(e){}sonando=null}
async function grabacion(k,h,id,mote){if(!audio)preparar();let p=await cargar(id);
  if(!p&&id!==VOCES[0][0]){nota('No se ha podido cargar esa voz.');id=VOCES[0][0];p=await cargar(id)}
  if(!p||h!==habla)return;
  // El móvil puede cortar el audio (una llamada, la pantalla bloqueada): si no vuelve, se avisa a quien canta.
  if(!await suenaYa())return h===habla?false:undefined;if(h!==habla)return;
  await sonar(p,POS[id][k]);
  // Los motes van en otra grabación. Los que no están grabados (los añade el administrador) solo se ven escritos.
  const trozo=mote&&POS_MOTES[id]?.[mote.toLowerCase()];if(!trozo||h!==habla)return;
  const m=await Promise.race([cargar('motes-'+id),new Promise(f=>setTimeout(f,3000))]);if(m&&h===habla)await sonar(m,trozo)}
async function suenaYa(){if(audio.state!=='running')await Promise.race([audio.resume().catch(()=>{}),new Promise(f=>setTimeout(f,1000))]);return audio.state==='running'}
const sonar=(p,trozo)=>new Promise(fin=>{sonando=audio.createBufferSource();sonando.buffer=p;sonando.connect(audio.destination);sonando.onended=fin;sonando.start(0,...trozo);setTimeout(fin,trozo[1]*1000+400)});
function delMovil(k,mote){return new Promise(fin=>{let listo=false,empezo=false;const acabar=v=>{if(!listo){listo=true;fin(v)}};
  try{frase=new SpeechSynthesisUtterance(FRASES[lengua][k]+(mote?` ¡${mote[0].toUpperCase()+mote.slice(1)}!`:''));frase.lang=LOCAL[lengua];frase.rate=.95;
    const v=delTelefono(),una=v.find(x=>'m:'+x.voiceURI===voz)||v.find(x=>x.lang.replace('_','-').startsWith(LOCAL[lengua]))||v[0];if(una){frase.voice=una;frase.lang=una.lang}
    frase.onstart=()=>{empezo=true};frase.onend=()=>acabar(true);frase.onerror=()=>acabar(empezo);
    speechSynthesis.speak(frase);setTimeout(()=>empezo||acabar(false),4000);setTimeout(()=>acabar(true),9000)}catch(e){acabar(false)}})}
// Devuelve false si no ha podido sonar.
async function decir(k){k=String(k);callar();const h=habla,mote=moteDe(k);let id=voz;
  const suya=voz===PROPIA&&lengua==='es'?sorteada(k):0;
  if(suya){const r=await conMiVoz(suya,h);bajarMias();if(r!==null)return r;if(h!==habla)return}
  if(!esGrabada()){if(await delMovil(k,mote)){fallos=0;return}if(h!==habla)return;
    id=propias()[0][0];if(++fallos>1&&voz!==PROPIA){voz=id;listarVoces();nota('La voz del móvil no responde aquí: suena una grabada.')}
    try{speechSynthesis.cancel()}catch(e){}}
  return grabacion(k,h,id,mote)}

// Los motes de esta partida, por número (cada página puede cambiarlo). Solo se dicen en español.
let losMotes=()=>Juego.datos?.partida?.motes;
const conMotes=()=>lengua==='es'&&!!losMotes(),moteDe=k=>conMotes()&&losMotes()[k]||'';

// Selectores
function guardarVoz(){try{localStorage.setItem(CLAVE_VOZ,JSON.stringify({voz,lengua,ritmo:$('ritmo').value}))}catch(e){}}
function probarVoz(){fallos=0;nota('');listarVoces();guardarVoz();preparar();if(!cantando()){const k=muestra();decir(voz===PROPIA&&!mias[k]?Object.keys(mias)[0]:k)}}
$('idioma').onchange=()=>{lengua=$('idioma').value;voz=hayMovil?'movil':propias()[0][0];probarVoz()};
$('voces').onchange=()=>{voz=$('voces').value;probarVoz()};
$('ritmo').onchange=guardarVoz;
try{speechSynthesis.addEventListener('voiceschanged',listarVoces)}catch(e){}
try{const g=JSON.parse(localStorage.getItem(CLAVE_VOZ));
  if(g&&[...$('ritmo').options].some(o=>o.value===g.ritmo))$('ritmo').value=g.ritmo;
  if(g&&Object.hasOwn(LOCAL,g.lengua))lengua=g.lengua;voz=hayMovil?'movil':propias()[0][0];if(g?.voz&&(g.voz===PROPIA||propias().some(v=>v[0]===g.voz)||hayMovil))voz=g.voz}catch(e){}
$('idioma').value=lengua;listarVoces();traerMias();

// ===== FIN DEL ARCHIVO web/voz.js =====
