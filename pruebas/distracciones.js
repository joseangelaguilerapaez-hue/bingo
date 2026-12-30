// Las distracciones salen, dejan pasar los toques, se van solas y la nueva sustituye a la anterior. Lo lanza probar.sh.
const{chromium}=require('playwright');const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=(process.env.URL_WEB||'http://127.0.0.1:8190')+'/papel.html';
(async()=>{const b=await chromium.launch();
const abre=async o=>{const p=await(await b.newContext({viewport:{width:360,height:740},...o})).newPage();p.on('pageerror',e=>ok(false,'error en la página: '+e.message));
  await p.route(/fonts\./,r=>r.abort());await p.goto(U,{waitUntil:'domcontentloaded'});await p.addScriptTag({url:'distracciones.js'});return p};
// Cada dibujo, en su página, y varias a la vez: de uno en uno, con muchos no acabaría nunca.
const p=await abre(),capas=(q=p)=>q.locator('#distraccion').count(),cola=await p.evaluate(()=>Distracciones.catalogo.map(c=>c.id)),total=cola.length;let hechos=0;
const mirar=async()=>{const p=await abre();for(let id;id=cola.shift();){
  await p.evaluate(id=>Distracciones.lanzar(id),id);await p.waitForTimeout(2200);
  ok(await capas(p)===1,id+': sale');
  ok(await p.evaluate(()=>{const c=document.getElementById('distraccion'),r=c.firstChild.getBoundingClientRect(),x=Math.max(1,r.left+r.width/2),y=r.top+r.height/2;return!c.contains(document.elementFromPoint(x,y))&&r.width>30}),id+': deja pasar los toques');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth)===360,id+': no ensancha la página');
  await p.screenshot({path:__dirname+`/capturas/distraccion-${id}.png`});
  await p.evaluate(id=>Distracciones.lanzar(id),id);await p.waitForTimeout(100);ok(await capas(p)===1,id+': la nueva sustituye a la anterior');
  await p.waitForFunction(()=>!document.getElementById('distraccion'),null,{timeout:25000});ok(true,id+': se va sola');hechos++}
  await p.context().close()};
await Promise.all(Array.from({length:16},mirar));ok(total>0&&hechos===total,'miradas todas: '+total);
await p.evaluate(()=>Distracciones.lanzar('no-existe'));ok(await capas()===0,'una que no existe no hace nada');
const q=await abre({reducedMotion:'reduce'});await q.evaluate(()=>Distracciones.lanzar('patos'));await q.waitForTimeout(300);
{const c=await abre(),medios=[];for(const[w,h]of[[390,844],[360,640],[1280,800],[740,340]]){await c.setViewportSize({width:w,height:h});await c.evaluate(()=>Distracciones.lanzar('abuelo'));await c.waitForTimeout(700);
  const r=await c.evaluate(()=>{const r=document.querySelector('#distraccion').firstChild.getBoundingClientRect();return[r.top,r.bottom,(r.top+r.bottom)/2/innerHeight]});medios.push(+r[2].toFixed(2));ok(r[0]>=0&&r[1]<=h&&Math.abs(r[2]-.5)<.08,`centrada en ${w}×${h}: ${r[2].toFixed(2)}`)}await c.close()}
ok(await q.locator('#distraccion').count()===0,'con «reducir movimiento» no sale');
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/distracciones.js =====
