// Distracciones: dibujos que cruzan la pantalla por delante de todo, sin quitarle los toques a lo que hay debajo.
// La de cada mote se elige en Administración y sale en jugar.html, control.html y papel.html (docs/distracciones.md).
// Cada una es un archivo de distracciones/ que se baja la primera vez que hace falta y se apunta en «dibujos»:
//   Distracciones.dibujos.ID=(t,ancho)=>({svg,fin})
// «t», segundos desde que sale. El suelo está en y=0 y el dibujo sube hasta unos -300. «ancho», el de la pantalla en esas
// mismas medidas. «fin», cuando ya ha salido del todo.
'use strict';
const Distracciones=(()=>{
  // Para añadir una: su archivo y una línea aquí. El identificador es lo que se guarda en la base: no se cambia.
  const catalogo=[{id:'patos',nombre:'Patos andando'},{id:'cucaracha',nombre:'Cucaracha corriendo'},
    {id:'cama',nombre:'Cama a saltos'},{id:'casita',nombre:'Gato en su casita'},{id:'abuelo',nombre:'Abuelo con bastón'},
    {id:'saco',nombre:'Viejo en el saco'},
    {id:'monjas',nombre:'Monjas a la carrera'},{id:'embarazadas',nombre:'Barrigas que chocan'},
    {id:'mierda',nombre:'Pisotón y patinazo'},{id:'toro',nombre:'Torero y toro'},{id:'abuela',nombre:'Abuela en moto'},
    {id:'cactus',nombre:'Cactus y globo'},{id:'corazon',nombre:'Corazón enamorado'},{id:'pipa',nombre:'Detective con pipa'},{id:'dama',nombre:'Dama con perrito'},
    {id:'galan',nombre:'Galán y peluquín'},{id:'sol',nombre:'Sol con gafas'},{id:'nino',nombre:'Balonazo y zapatilla'},{id:'zapato',nombre:'Zapato que bosteza'},{id:'rosa',nombre:'Rosa con abeja'},
    {id:'banderillas',nombre:'Banderillas flamencas'},{id:'huevos',nombre:'Huevos en fila'},{id:'malapata',nombre:'Escayolado y gato negro'},{id:'cerveza',nombre:'Cerveza con hipo'},{id:'comba',nombre:'Niña a la comba'},
    {id:'flaca',nombre:'Flaca con mala uva'},{id:'guitarra',nombre:'Guitarra rockera'},{id:'barco',nombre:'Barco que se hunde'},{id:'ojos',nombre:'Ojos y mosca'},{id:'carpintero',nombre:'Carpintero y dedo'},{id:'queso',nombre:'Queso cuesta abajo'},
    {id:'primavera',nombre:'Alergia y estornudo'},{id:'melon',nombre:'Melón con mal genio'},{id:'nochebuena',nombre:'Papá Noel atascado'},{id:'arbol',nombre:'Árbol con calambre'},{id:'pollos',nombre:'Pollos asados bailando'},
    {id:'pajarita',nombre:'Pajarita con mal genio'},{id:'alicante',nombre:'Turista y sombrilla'},{id:'portero',nombre:'Portero y llaves'},{id:'leon',nombre:'León sin dentadura'},{id:'tiovivo',nombre:'Caballos de tiovivo'},
    {id:'bomba',nombre:'Bomba con flor'},{id:'velas',nombre:'Tarta y extintor'},{id:'garrote',nombre:'Cavernícola y garrote'},{id:'fuego',nombre:'Bombero y salchicha'},{id:'vampiro',nombre:'Vampiro y picante'},
    {id:'navaja',nombre:'Navaja y jamón'},{id:'cola',nombre:'Perro y su cola'},{id:'mantel',nombre:'Toro flamenco'},{id:'campana',nombre:'Monaguillo y campana'},{id:'carbon',nombre:'Minero y topo'},
    {id:'estrella',nombre:'Estrella fugaz y chichón'},{id:'corona',nombre:'Rey y corona grande'},{id:'tacones',nombre:'Tacones y rata'},{id:'tambor',nombre:'Tambor y vecino'},{id:'chistera',nombre:'Mago y conejo'},
    {id:'mundo',nombre:'Forzudo y mundo'},{id:'borrego',nombre:'Contando borregos'},{id:'breva',nombre:'Esperando la breva'},{id:'cartucho',nombre:'Cazador y churros'},{id:'cabra',nombre:'Cabra que berrea'},
    {id:'tomate',nombre:'Tenor y tomates'},{id:'pimiento',nombre:'Pimientos de Padrón'},{id:'colera',nombre:'Apuro y caseta'},{id:'civiles',nombre:'Civiles y patinete'},{id:'lechuga',nombre:'Caracol y lechuga'},
    {id:'zanahoria',nombre:'Burro y zanahoria'},{id:'limones',nombre:'Chulito y limón'},{id:'canario',nombre:'Canario y gato'},{id:'escopeta',nombre:'Escopeta de feria'},{id:'piojo',nombre:'Piojo surfero'},
    {id:'cebolla',nombre:'Cocinero y cebolla'},{id:'casa',nombre:'Casa que estornuda'},{id:'pelea',nombre:'Pelea y pasodoble'},{id:'fraile',nombre:'Fraile y barrica'},{id:'rosario',nombre:'Beata y rosario'},
    {id:'postura',nombre:'Clase de yoga'},{id:'albaricoque',nombre:'Árbol en la cabeza'},{id:'maestro',nombre:'Maestro y pizarra'},{id:'higo',nombre:'Higo chumbo'},{id:'conejo',nombre:'Conejo y galgo'},
    {id:'escalera',nombre:'Pintor y escalera'},{id:'gato',nombre:'Gato y láser'},{id:'agua',nombre:'Fontanero y géiser'},{id:'banderas',nombre:'Abanderado volador'},{id:'guarro',nombre:'Cerdo señorito'},
    {id:'lavandera',nombre:'Lavandera y marido'},{id:'matrimonio',nombre:'Ronquidos en la cama'},{id:'escupidera',nombre:'Vaquero y escupidera'},{id:'pamela',nombre:'Dama y helado'},{id:'casamiento',nombre:'Boda con lazo'},
    {id:'palmera',nombre:'Náufrago y palmera'},{id:'pescao',nombre:'Pescador pescado'},{id:'gordas',nombre:'Balancín salero'},{id:'gamba',nombre:'Gamba flamenca'}];
  const dibujos=Object.create(null),bajando={},quieto=matchMedia('(prefers-reduced-motion: reduce)');
  let turno=0,capa=null;
  function preparar(id){
    if(!catalogo.some(c=>c.id===id))return Promise.reject(new Error('No existe esa distracción: '+id));
    return bajando[id]??=new Promise((bien,mal)=>{const s=document.createElement('script');s.src=`distracciones/${id}.js`;
      s.onload=bien;s.onerror=()=>{delete bajando[id];s.remove();mal(new Error('No se ha podido cargar: '+id))};document.head.append(s)})}
  function limpiar(){++turno;capa?.remove();capa=null}
  // Sale una vez. Si había otra a medias, la sustituye. Con «reducir movimiento» en el móvil, no sale.
  // Nunca da error: una distracción que falla no puede parar la partida.
  async function lanzar(id){
    limpiar();const mio=turno;if(!id||quieto.matches||document.hidden)return;
    try{await preparar(id)}catch(x){console.warn(x.message);return}
    if(mio!==turno||!dibujos[id])return;
    capa=document.createElementNS('http://www.w3.org/2000/svg','svg');capa.id='distraccion';capa.setAttribute('aria-hidden','true');
    capa.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:4;pointer-events:none';document.body.append(capa);
    let t=0,antes=performance.now();
    const cuadro=h=>{if(mio!==turno)return;
      t+=Math.max(0,Math.min(.05,(h-antes)/1000));antes=h;
      const ancho=capa.clientWidth,alto=capa.clientHeight,k=Math.max(.38,Math.min(.9,ancho/800)),d=dibujos[id](t,ancho/k);
      if(d.fin){limpiar();return}
      // Centrado: el dibujo mide unos 300. Lo que queda por debajo del suelo se corta, porque algunos entran o se esconden por ahí.
      const suelo=Math.min(alto-10,Math.round(alto/2+160*k));capa.style.clipPath=`inset(0 0 ${alto-suelo-10}px 0)`;
      capa.innerHTML=`<g transform="translate(0 ${suelo}) scale(${k})">${d.svg}</g>`;requestAnimationFrame(cuadro)};
    requestAnimationFrame(cuadro)}

  // En la partida: sale al acabar la voz de su bola o, si esta pantalla está en silencio, un rato después de aparecer.
  const SILENCIO=2000,esperan=new Map(); // número → {id, reloj}
  let partida,vistas=0,ultima=null,vuelve=null;
  function olvidar(){for(const e of esperan.values())clearTimeout(e.reloj);esperan.clear()}
  // Esta pantalla ya ha dicho ese número (o ha pasado su rato).
  function dicha(n){const e=esperan.get(n);if(e){clearTimeout(e.reloj);esperan.delete(n);lanzar(e.id)}}
  // Con cada respuesta de la partida. «dice»: si esta pantalla dice los números. Sin partida (o mirando otra cosa), se quita todo.
  // Al entrar o al volver a mirar no se repiten las de bolas ya salidas, y las que esperan se pierden si se para o alguien canta.
  function mirar(p,dice){
    if(!p){olvidar();limpiar();partida=undefined;ultima=vuelve=null;return}
    const n=p.bolas.length,yaSalidas=p.id!==partida||vuelve&&p!==vuelve;if(p!==vuelve)vuelve=null;
    if(p.estado!=='EN_JUEGO')olvidar();
    else if(!yaSalidas)for(const b of p.bolas.slice(Math.max(vistas,n-2))){const id=p.distracciones?.[b];if(id){preparar(id).catch(()=>{});esperan.set(b,{id,reloj:0})}}
    partida=p.id;vistas=n;ultima=p;
    for(const[b,e]of esperan)if(!dice)e.reloj||=setTimeout(()=>dicha(b),SILENCIO);
      else if(p.bolas.indexOf(b)<n-4)esperan.delete(b)} // la voz se la ha saltado
  document.addEventListener('visibilitychange',()=>{if(document.hidden){olvidar();limpiar()}else vuelve=ultima});
  return{catalogo,dibujos,preparar,lanzar,limpiar,mirar,dicha}})();

// ===== FIN DEL ARCHIVO web/distracciones.js =====
