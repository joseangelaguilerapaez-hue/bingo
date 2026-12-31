// Cantar la partida (después de comun.js y distracciones.js; usa voz.js). Lo comparten la pantalla de control y la de juego del administrador.
// Los números los saca el servidor; aquí se marca el ritmo. Si se cierra, la partida espera.
'use strict';
const Canto=(()=>{
  // Solo canta una pantalla: la última en la que se ha pulsado. Al pasar del juego al control en la misma pestaña,
  // la que se va deja su identidad y la que llega la recoge: así una pestaña duplicada no la comparte.
  const CLAVE='bingoControl',recoger=()=>{try{const v=sessionStorage.getItem(CLAVE);sessionStorage.removeItem(CLAVE);return v}catch{return null}};
  const esta=recoger()??crypto.randomUUID();
  const partida=()=>Juego.datos?.partida,mia=()=>partida()?.control===esta,pinta=()=>{if(Juego.datos)Juego.pintar(Juego.datos)};
  const esperar=ms=>new Promise(r=>setTimeout(r,ms));
  // «dichas»: números ya cantados. «aMedias»: el siguiente se cortó antes de acabar; al seguir se repite.
  let turno=0,canta=false,visto=0,vista=0,antes=null,avisoRed='',dichas=0,aMedias=false,hayMal=false,hablaba=false,firma='',desde=0,probado=false;
  function detener(){++turno;canta=false;hayMal=false;if(typeof callar==='function')callar()}
  function mirar(d){
    const p=d.partida,e=p?.estado,f=[p?.id,e,p?.control,p?.bolas.length].join();if(f!==firma){firma=f;desde=performance.now()}
    if(!probado&&mia()&&(e==='ABIERTA'||e==='REPARTO')){probado=true;preparar()} // por si ya deja sonar sin tocar
    if(p?.id!==vista){vista=p?.id;visto=p?.cantes.at(-1)?.id??0;antes=e;dichas=Math.max(0,(p?.bolas.length??0)-1);aMedias=dichas>0||p?.bolas.length===1;hayMal=false}
    if(canta&&!mia()){detener();avisarUnRato('Ahora canta otra pantalla.')}
    if(p&&!canta&&(!aMedias||p.bolas.length>dichas+1)){dichas=p.bolas.length;aMedias=false}
    if(p&&e!==antes)cambio(antes,p);antes=e;
    if(p)for(const c of p.cantes)if(c.id>visto){visto=c.id;if(!c.correcto){hayMal=canta;Canto.alFallar(c)}}}
  // Cambios que hay que contar en voz alta
  function cambio(de,p){
    const habla=canta||de==='ESPERA'&&hablaba;
    if((de==='REPARTO'||de==='PARADA')&&p.estado==='EN_JUEGO'&&mia()){setTimeout(()=>{if(!canta&&mia()&&partida().estado==='EN_JUEGO')cantar(de==='REPARTO'?'empezar':'seguir')});return}
    if(p.estado==='ESPERA'){hablaba=canta;detener();if(hablaba)decir(p.espera.tipo==='LINEA'?'linea':'bingo')}
    else if(de==='ESPERA'&&habla)decir(p.estado==='TERMINADA'?'bingook':'lineaok');
    else if(p.estado!=='EN_JUEGO')detener();
    if(p.estado==='TERMINADA'||p.estado==='CANCELADA')hablaba=false}
  async function cantar(saludo){
    const t=++turno;canta=true;despierta(true);pinta();await decir(saludo);
    while(t===turno){
      const bolas=()=>partida().bolas;
      // Con los 90 fuera, puede que alguien en automático tenga bingo.
      if(dichas>=90){await Juego.hacer('bola',{orden:91,control:esta},6000).catch(()=>{});if(t!==turno)return;detener();pinta();decir('fin');return}
      aMedias=true;
      if(bolas().length<=dichas){
        try{await Juego.hacer('bola',{orden:dichas+1,control:esta},6000)}
        catch(x){if(t!==turno)return;avisar(avisoRed=x.message);if(x.codigo!==0&&x.codigo<500&&x.codigo!==429){detener();pinta();return}await esperar(1500);continue}
        if(t!==turno)return;if(avisoRed&&$('aviso').textContent===avisoRed)avisar('');avisoRed='';
        // Otra acción posterior ha contestado antes: se mira cómo está de verdad.
        if(bolas().length<=dichas)await Juego.pedir('GET','/partida').catch(()=>{});if(t!==turno)return;
        if(bolas().length<=dichas){detener();pinta();return}}
      const suena=await decir(bolas()[dichas]);if(t!==turno)return;
      if(suena===false){detener();avisar('El sonido se ha cortado. Pulsa Seguir.');Juego.hacer('parar').catch(()=>{});return}
      Distracciones.dicha(bolas()[dichas]);dichas++;aMedias=false;
      for(const fin=performance.now()+ +$('ritmo').value;performance.now()<fin||hayMal;){
        if(hayMal){hayMal=false;await decir('mal')}else await esperar(Math.min(100,fin-performance.now()));
        if(t!==turno)return}}}
  // Al irse a otra página deja de sonar: la partida se para para todos, y no se queda esperando números.
  addEventListener('pageshow',e=>{if(e.persisted)recoger()});
  addEventListener('pagehide',()=>{if(mia())try{sessionStorage.setItem(CLAVE,esta)}catch{}if(!canta)return;const id=partida().id;detener();
    fetch(`api/partidas/${id}/parar`,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({control:esta})}).catch(()=>{})});
  return{esta,mia,mirar,detener,alFallar(){},get canta(){return canta},get aMedias(){return aMedias},get dichas(){return dichas},
    // La otra pantalla debería estar cantando y hace rato que no sale nada: se habrá cerrado.
    muda(){const p=partida();return!!p&&p.estado==='EN_JUEGO'&&!mia()&&performance.now()-desde>12000},
    // Sin nadie cantando: parada, o a medias porque se cerró o se recargó la que cantaba.
    quieta(){const p=partida();return!!p&&!canta&&(p.estado==='PARADA'||p.estado==='EN_JUEGO'&&(mia()||!p.control||Canto.muda()))},
    // El navegador no deja sonar una página recién cargada hasta que se toca.
    suena:()=>typeof audio!=='undefined'&&audio?.state==='running',
    encendida:()=>canta||mia()&&['ABIERTA','REPARTO'].includes(partida().estado),
    async seguir(){await Juego.hacer('seguir',{control:esta});if(!canta)cantar('seguir')},
    parar(){detener();return Juego.hacer('parar')}}})();

function pintarTablero(bolas){
  if(!$('tablero').childElementCount)$('tablero').replaceChildren(...Array.from({length:90},(_,i)=>nodo('li',i+1)));
  [...$('tablero').children].forEach((li,i)=>{li.className=!bolas.includes(i+1)?'':i+1===bolas.at(-1)?'si ultima':'si'})}
const PREGUNTA_CANCELAR='¿Cancelar la partida? Se devuelve el dinero de todos los cartones.',PREGUNTA_CERRAR='¿Seguro que nadie tiene bingo? El dinero del bingo irá al acumulado.';

// ===== FIN DEL ARCHIVO web/canto.js =====
