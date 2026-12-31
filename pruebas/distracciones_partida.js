// Las distracciones en una partida de verdad: tras la voz, a los 2 segundos en silencio y sin repetirse. Con pruebas/servidor_admin.py.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=`http://localhost:${process.env.PUERTO||8191}/`;
(async()=>{const b=await chromium.launch();fs.mkdirSync(__dirname+'/capturas',{recursive:true});
const nueva=async(ancho,pagina)=>{const p=await(await b.newContext({viewport:{width:ancho,height:760}})).newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(false,'error de página: '+e.message));await p.addInitScript(()=>{sessionStorage.setItem('presentacion','1');
  // Una voz que tarda medio segundo. «pasos»: qué ha pasado y cuándo.
  window.pasos=[];const pon=(que,n)=>pasos.push({que,n,t:performance.now()});window.SpeechSynthesisUtterance=function(t){this.text=t};
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){setTimeout(()=>u.onstart(),1);setTimeout(()=>{pon('voz',parseInt(u.text));u.onend()},500)}}});
  addEventListener('DOMContentLoaded',()=>{new MutationObserver(l=>{for(const m of l)for(const x of m.addedNodes)if(x.id==='distraccion')pon('dibujo',0)}).observe(document.body,{childList:true});
    if(document.querySelector('#ultima'))new MutationObserver(()=>pon('bola',+document.querySelector('#ultima').textContent)).observe(document.querySelector('#ultima'),{childList:true})})});
  await p.goto(U+pagina);return p};
const entra=async(p,n,pin)=>{await p.fill('#fentrada [name=nombre]',n);await p.fill('#fentrada [name=pin]',pin);await p.click('#fentrada button')};
const pasa=async(p,f,t,a)=>ok(await p.waitForFunction(f,a).then(()=>true,()=>false),t);
const jefe=await nueva(1280,'admin.html');await entra(jefe,'Jefe','482915');await jefe.waitForSelector('#lista:not([hidden])');
const post=(ruta,datos)=>jefe.evaluate(([r,d])=>api('POST',r,d),[ruta,datos]);
const ana0=await post('/usuarios',{nombre:'Ana',whatsapp:'600000000',pin:'730164'});await post(`/usuarios/${ana0.id}/bizum`,{importe:'10',clave:crypto.randomUUID()});
// Todos los motes con patos: así salen con cualquier bola.
await jefe.evaluate(async()=>{for(const m of await api('GET','/motes'))await api('PUT',`/motes/${m.id}`,{nombre:m.nombre,distraccion:'patos'})});
await jefe.goto(U+'control.html');await jefe.waitForSelector('#reglas:not([hidden])');const dis=jefe.locator('[name=distracciones]'),conMotes=jefe.locator('[name=motes]');
const vale=()=>dis.inputValue();
ok(await vale()==='1','en todas las bolas, de fábrica');await conMotes.uncheck();ok(await vale()==='0'&&await dis.isDisabled(),'sin motes, no hay distracciones');await conMotes.check();ok(await vale()==='1'&&await dis.isEnabled(),'con motes, otra vez');
await jefe.evaluate(()=>{const o=document.querySelector('#ritmo').options[2];o.value='3200';document.querySelector('#ritmo').value='3200'});
const ana=await nueva(360,'jugar.html'),oye=await nueva(360,'jugar.html');await oye.evaluate(()=>localStorage.setItem('bingo-altavoz','si'));for(const p of[ana,oye])await entra(p,'Ana','730164');
const abre=async()=>{await jefe.click('#reglas .principal');await ana.waitForSelector('#venta:not([hidden])');await ana.click('#bcomprar');await ana.waitForSelector('.carton');await jefe.click('#cventa');await jefe.click('#empezar')};
await abre();
const dos=()=>pasos.filter(x=>x.que==='dibujo').length>=2;await Promise.all([jefe,ana,oye].map((p,i)=>pasa(p,dos,['control','en silencio','con altavoz'][i]+': salen')));
const espera=(p,que)=>p.evaluate(que=>pasos.filter(x=>x.que==='dibujo').map(d=>d.t-pasos.filter(x=>x.que===que&&x.n>0&&x.t<=d.t).at(-1)?.t),que);
for(const[p,n]of[[jefe,'control'],[oye,'con altavoz']]){const v=await espera(p,'voz');ok(v.every(x=>x>=0&&x<400),`${n}: justo al acabar la voz (${v.map(Math.round)} ms)`)}
{const v=await espera(ana,'bola');ok(v.every(x=>x>1950&&x<2500),`en silencio: 2 segundos después de la bola (${v.map(Math.round)} ms)`)}
ok(await ana.evaluate(()=>pasos.filter(x=>x.que==='bola'&&x.n>0).length-pasos.filter(x=>x.que==='dibujo').length)<=1,'una por bola');
await jefe.waitForSelector('#distraccion');await jefe.waitForTimeout(1500);await jefe.screenshot({path:__dirname+'/capturas/distraccion-control.png'});await ana.waitForSelector('#distraccion');await ana.waitForTimeout(1200);await ana.screenshot({path:__dirname+'/capturas/distraccion-jugar.png'});
// Mi cuenta: fuera, y al volver no se repite la última.
const hay=p=>p.locator('#distraccion').count(),limpia=p=>p.evaluate(()=>{pasos=[]}),dibujos=p=>p.evaluate(()=>pasos.filter(x=>x.que==='dibujo').length);
await ana.click('#irmicuenta');ok(await hay(ana)===0,'en Mi cuenta se quita');await limpia(ana);await ana.waitForTimeout(4500);ok(await dibujos(ana)===0,'y no sale');
// Se para antes de que le toque: ya no sale. Tampoco al recargar ni al volver a mirar.
await ana.click('#aljuego');await ana.waitForTimeout(1200);await limpia(ana);await pasa(ana,()=>pasos.some(x=>x.que==='bola'),'otra bola');await jefe.click('#parar');await ana.waitForTimeout(3000);ok(await dibujos(ana)===0,'parada antes de los 2 segundos: no sale');
await ana.reload();await ana.waitForSelector('.carton');await ana.waitForTimeout(3000);ok(await dibujos(ana)===0,'al recargar no se repite');
await limpia(jefe);await jefe.click('#repetir');await pasa(jefe,()=>pasos.some(x=>x.que==='voz'),'repetir número');await jefe.waitForTimeout(400);ok(await dibujos(jefe)===0,'repetir el número no la repite');
{const v=await ana.evaluate(async()=>{const q=structuredClone(Juego.datos.partida),ver=(id,bolas)=>Distracciones.mirar({...q,id,estado:'EN_JUEGO',bolas,distracciones:{1:'patos',2:'patos'}},true),esta=async()=>{await new Promise(f=>setTimeout(f,150));const s=!!document.querySelector('#distraccion');Distracciones.limpiar();return+s};
  Juego.parar();const r=[];ver(1e6,[]);ver(1e6,[1]);Distracciones.dicha(1);r.push(await esta());Distracciones.dicha(1);r.push(await esta());
  document.dispatchEvent(new Event('visibilitychange'));ver(1e6,[1,2]);Distracciones.dicha(2);r.push(await esta());ver(1e6+1,[2]);Distracciones.dicha(2);r.push(await esta());ver(1e6+2,[]);ver(1e6+2,[3]);Distracciones.dicha(3);r.push(await esta());return r.join('')});
ok(v==='10000','una vez; ni al volver a mirar, ni al entrar, ni con otro mote sin ella: '+v)}
await ana.reload();
// Cada 2 bolas: en la 2.ª y en la 4.ª, las mismas en las dos pantallas.
jefe.on('dialog',d=>d.accept());const otra=async(antes,cada)=>{await jefe.click('#cancelar');await jefe.waitForSelector('#reglas:not([hidden])');ok(await vale()===antes,'recuerda lo elegido: '+antes);await dis.selectOption(cada);await limpia(jefe);await limpia(ana);await abre()};
await otra('1','2');ok((await jefe.textContent('#premios')).includes('cada 2 bolas'),'lo dice el resumen');await Promise.all([pasa(jefe,dos,'control: cada 2'),pasa(ana,dos,'jugador: cada 2')]);
{const tras=(p,que)=>p.evaluate(que=>pasos.filter(x=>x.que==='dibujo').map(d=>pasos.filter(x=>x.que===que&&x.n>0&&x.t<=d.t).length).join(),que),v=[await tras(jefe,'voz'),await tras(ana,'bola')];ok(v.every(x=>x==='2,4'),'tras la 2.ª y la 4.ª: '+v.join(' | '))}
// Partida sin distracciones.
await otra('2','0');await limpia(jefe);await limpia(ana);
await pasa(jefe,()=>pasos.filter(x=>x.que==='voz'&&x.n>0).length>=2,'canta sin ellas');ok(await dibujos(jefe)+await dibujos(ana)===0&&await jefe.isVisible('#mote'),'con mote y sin distracciones');
await jefe.click('#cancelar');await jefe.waitForSelector('#reglas:not([hidden])');ok(await vale()==='0'&&await dis.isEnabled(),'recuerda que iba sin ellas');
for(const x of[320,360]){await jefe.setViewportSize({width:x,height:740});ok(await jefe.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+x)}await jefe.screenshot({path:__dirname+'/capturas/distraccion-reglas.png',fullPage:true});
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/distracciones_partida.js =====
