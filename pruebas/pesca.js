// Las bolas de quien pesca: entran por todos los bordes, van al centro, chocan, rebotan en los lados y se pierden por abajo. Con web/ en localhost:8190 (probar.sh).
// VIDEO=carpeta node pruebas/pesca.js guarda además un vídeo de cada pantalla.
'use strict';
const {chromium}=require('playwright');let mal=0;const ok=(b,t)=>{console.log(b?'ok  ':'MAL ',t);if(!b)mal++};
// Contra las distracciones: rebotan, y el dibujo no las pisa (el centro de la bola, casi nunca dentro).
async function dibujos(b){const p=await b.newPage({viewport:{width:360,height:740}});p.on('pageerror',e=>ok(false,'dibujos: '+e.message));
  await p.addInitScript(()=>sessionStorage.setItem('presentacion','1'));await p.route('**/api/**',r=>r.fulfill({status:401,json:{detail:'x'}}));await p.goto('http://localhost:8190/jugar.html');
  const r=await p.evaluate(async()=>{await Distracciones.preparar('patos');const pescas=[1,2,3,4,5].map(i=>({nombre:'Ana',carton:i,numeros:[i]}));Pesca.mirar({id:1,estado:'EN_JUEGO',bolas:[],pescas});
    const r={cuadros:0,dentro:0,cerca:0,max:0},fin=performance.now()+20000;let va=false;
    while(performance.now()<fin){await new Promise(f=>requestAnimationFrame(f));if(!document.querySelector('#distraccion')){if(!va){va=true;setTimeout(()=>{Distracciones.lanzar('patos');va=false},300)}continue}
      const f=Distracciones.donde();r.max=Math.max(r.max,f.length);
      for(const e of document.querySelectorAll('.pesca')){const m=new DOMMatrix(getComputedStyle(e).transform),t=e.offsetWidth,x=m.e+t/2,y=m.f+t*.4;if(x<0||x>innerWidth||y<0||y>innerHeight)continue;r.cuadros++;
        for(const q of f){if(x>q.x+6&&x<q.x2-6&&y>q.y+6&&y<q.y2-6)r.dentro++;else if(x>q.x-t*.5&&x<q.x2+t*.5&&y>q.y-t*.5&&y<q.y2+t*.5)r.cerca++}}}
    return r});
  ok(r.max===2,'dibujos: los dos patos, cada uno por su lado');ok(r.cerca>20&&r.dentro<r.cuadros*.03,`dibujos: las bolas chocan con ellos y no los atraviesan (${r.dentro} de ${r.cuadros})`);await p.close()}
(async()=>{const b=await chromium.launch(),V=process.env.VIDEO;
await Promise.all([dibujos(b),...[['móvil',360,740,2],['móvil, muchas',360,740,12],['tele',1100,700,5],['móvil, una',360,740,1]].map(async([donde,width,height,cuantas])=>{
  const c=await b.newContext({viewport:{width,height},...V&&{recordVideo:{dir:V,size:{width,height}}}}),p=await c.newPage();p.on('pageerror',e=>ok(false,donde+': '+e.message));
  await p.addInitScript(()=>sessionStorage.setItem('presentacion','1'));await p.route('**/api/**',r=>r.fulfill({status:401,json:{detail:'x'}}));
  await p.goto('http://localhost:8190/jugar.html');await p.waitForFunction(()=>typeof Pesca!=='undefined');
  const r=await p.evaluate(async cuantas=>{
    const pescas=Array.from({length:cuantas},(_,i)=>({nombre:['Ana','Luis','Paco'][i%3],carton:i+1,numeros:[7*i+3]}));
    Pesca.mirar({id:1,estado:'EN_JUEGO',bolas:[],pescas});
    const W=innerWidth,H=innerHeight,ve=new Map(),r={lados:new Set(),golpes:0,centro:0,lejos:0,quietas:0,fugas:0},fin=performance.now()+16000+cuantas*900;
    while(performance.now()<fin){await new Promise(f=>requestAnimationFrame(f));
      for(const e of document.querySelectorAll('.pesca')){const m=new DOMMatrix(getComputedStyle(e).transform),t=e.offsetWidth,x=m.e+t/2,y=m.f+e.offsetHeight/2,a=ve.get(e),h=performance.now();
        const nueva=!a||Math.hypot(x-a.x,y-a.y)>t*.5;
        if(nueva){r.lados.add(x<0?'izq':x>W?'der':y<H/2?'arriba':'abajo');if(a&&a.y<H)r.fugas++}
        else if(h-a.h>10){const v=Math.hypot(x-a.x,y-a.y)/(h-a.h);if(v<.02)r.quietas++}
        if(Math.hypot(x-W/2,y-H/2)<t*.75)r.centro++;if(x<-t||x>W+t||y<-t*1.5||y>H+t*1.5)r.lejos++;
        const g=e.classList.contains('golpe');if(g&&!(a?.g))r.golpes++;ve.set(e,{x,y,h,g})}}
    r.lados=[...r.lados].sort();r.bolas=document.querySelectorAll('.pesca').length;
    Pesca.mirar({id:1,estado:'EN_JUEGO',bolas:pescas.map(x=>x.numeros[0]),pescas});r.quedan=document.querySelectorAll('.pesca').length;return r},cuantas);
  ok(r.bolas===cuantas&&!r.lejos,`${donde}: siguen las ${cuantas}, sin perderse`);ok(r.centro>0,`${donde}: pasan por el centro`);
  if(cuantas>1)ok(r.golpes>=2&&(cuantas>2||r.golpes>0),`${donde}: chocan`);ok(r.lados.length>=Math.min(3,cuantas),`${donde}: entran por ${r.lados.join(', ')}`);
  ok(!r.fugas,`${donde}: solo se pierden por abajo`);ok(r.quietas<20,`${donde}: no se quedan paradas (${r.quietas})`);ok(!r.quedan,`${donde}: se quitan al salir su número`);await c.close()})]);
await b.close();process.exit(mal?1:0)})();

// ===== FIN DEL ARCHIVO pruebas/pesca.js =====
