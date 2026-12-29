// Distracciones: dibujos que cruzan la pantalla por delante de todo, sin quitarle los toques a lo que hay debajo.
// Todavía no lo carga ninguna página: falta unirlo a los motes y a las partidas (docs/distracciones.md).
// Cada una es un archivo de distracciones/ que se baja la primera vez que hace falta y se apunta en «dibujos»:
//   Distracciones.dibujos.ID=(t,ancho)=>({svg,fin})
// «t», segundos desde que sale. El suelo está en y=0 y el dibujo sube hasta unos -300. «ancho», el de la pantalla en esas
// mismas medidas. «fin», cuando ya ha salido del todo.
'use strict';
const Distracciones=(()=>{
  // Para añadir una: su archivo y una línea aquí. El identificador es lo que se guardará en la base: no se cambia.
  const catalogo=[{id:'patos',nombre:'Patos andando'}];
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
      capa.innerHTML=`<g transform="translate(0 ${alto-10}) scale(${k})">${d.svg}</g>`;requestAnimationFrame(cuadro)};
    requestAnimationFrame(cuadro)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)limpiar()});
  return{catalogo,dibujos,preparar,lanzar,limpiar}})();

// ===== FIN DEL ARCHIVO web/distracciones.js =====
