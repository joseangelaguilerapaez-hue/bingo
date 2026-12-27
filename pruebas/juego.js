// Partidas enteras en el navegador: control y dos jugadores, con pruebas/servidor_admin.py.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=`http://localhost:${process.env.PUERTO||8191}/`;
let b0;(async()=>{const b=b0=await chromium.launch();fs.mkdirSync(__dirname+'/capturas',{recursive:true});
const nueva=async(ancho,pagina,rapido)=>{const p=await(await b.newContext({viewport:{width:ancho,height:760}})).newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(false,'error de página: '+e.message));
  await p.addInitScript(r=>{window.dichos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),1);setTimeout(()=>u.onend(),r?25:3)}}})},rapido);
  await p.goto(U+pagina);return p};
const foto=(p,n)=>p.screenshot({path:`${__dirname}/capturas/juego-${n}.png`,fullPage:true});
const pasa=async(p,f,t,a)=>ok(await p.waitForFunction(f,a).then(()=>true,()=>false),t);
const entra=async(p,n,pin)=>{await p.fill('#fentrada [name=nombre]',n);await p.fill('#fentrada [name=pin]',pin);await p.click('#fentrada button')};
const texto=(p,s)=>p.textContent(s);
const jefe=await nueva(1280,'admin.html',true);await entra(jefe,'Jefe','482915');await jefe.waitForSelector('#lista:not([hidden])');
const post=(ruta,datos)=>jefe.evaluate(([r,d])=>api('POST',r,d),[ruta,datos]);
for(const n of['Ana','Luis']){const u=await post('/usuarios',{nombre:n,whatsapp:'600000000',pin:'730164'});await post(`/usuarios/${u.id}/bizum`,{importe:'10',clave:crypto.randomUUID()})}
await jefe.goto(U+'control.html');await jefe.waitForSelector('#reglas:not([hidden])');ok(await jefe.inputValue('[name=precio]')==='0,50','precio de siempre');
const [ana,luis]=await Promise.all([nueva(360,'jugar.html'),nueva(360,'jugar.html')]);await foto(ana,'entrada');
await Promise.all([entra(ana,'ana','730164'),entra(luis,'Luis','730164')]);await ana.waitForSelector('#nada:not([hidden])');
await jefe.fill('[name=precio]','abc');await jefe.click('#reglas button');ok((await texto(jefe,'#reglas .error')).includes('0,50'),'precio mal escrito');
await jefe.fill('[name=precio]','0,50');await jefe.fill('[name=segundos]','3');await jefe.click('#reglas button');await jefe.waitForSelector('#venta:not([hidden])');ok(await jefe.isDisabled('#empezar'),'sin cartones no empieza');
await ana.waitForSelector('#venta:not([hidden])');for(let i=0;i<2;i++)await ana.click('#mas');ok((await texto(ana,'#bcomprar')).startsWith('Comprar 3 cartones por 1,50'),'precio de la compra');await foto(ana,'venta');
// Corte después de guardar la compra: al repetir no se cobra otra vez.
let cortes=0;await ana.route('**/cartones',async r=>{if(cortes++===0){await r.fetch();await r.abort()}else await r.continue()});
await ana.click('#bcomprar');await pasa(ana,()=>document.querySelector('#aviso').textContent.includes('Cartones comprados, aunque'),'corte después de guardar: lo descubre sola');
ok(await ana.locator('.carton').count()===3&&(await texto(ana,'#saldo')).startsWith('8,50'),'3 cartones cobrados una vez');
// Luis, sin red del todo: falla, y al volver la red compra con normalidad.
await luis.waitForSelector('#venta:not([hidden])');await luis.route('**/api/**',r=>r.abort());await luis.click('#bcomprar');await pasa(luis,()=>document.querySelector('#aviso').textContent.includes('No hay conexión')&&!document.querySelector('#sinred').hidden,'sin red avisa');await luis.unroute('**/api/**');await luis.waitForSelector('#sinred[hidden]',{state:'attached'});
for(let i=0;i<5;i++)await luis.click('#mas');ok(await luis.isDisabled('#mas'),'tope de 6');await luis.click('#bcomprar');await luis.waitForSelector('#vtope:not([hidden])');
await pasa(jefe,()=>document.querySelector('#vinfo').textContent.includes('9 cartones de 2 jugadores'),'control ve las ventas');await foto(jefe,'control-venta');
await jefe.evaluate(()=>{const o=document.querySelector('#ritmo').options[2];o.value='60';document.querySelector('#ritmo').value='60'});
// Consultas que se cruzan con los números: el servidor contesta ya, pero la respuesta llega tarde o pronto al azar.
await jefe.route('**/api/partida',async r=>{const x=await r.fetch();await new Promise(f=>setTimeout(f,Math.random()*60));await r.fulfill({response:x}).catch(()=>{})});
await jefe.route('**/bola',async r=>{const x=await r.fetch();await new Promise(f=>setTimeout(f,40));await r.fulfill({response:x}).catch(()=>{})});
const cruza=()=>jefe.evaluate(()=>{for(let i=0;i<3;i++)(async()=>{for(;;){if(Canto.canta)await Juego.pedir('GET','/partida').catch(()=>{});await new Promise(f=>setTimeout(f,10))}})()});await cruza();
ok(/^Nueva partida comienza en (2 minutos|1 minuto \d+|\d+ segundos)$/.test(await texto(ana,'#vtitulo')),await texto(ana,'#vtitulo'));ok(/PAR-0001 · .* · Partida 1 del día/.test(await texto(ana,'#vdesc')),await texto(ana,'#vdesc'));
await jefe.click('#aplazar');await pasa(ana,()=>/en 2 minutos/.test(document.querySelector('#vtitulo').textContent),'un minuto más, para todos');
await jefe.click('#empezar');await ana.waitForSelector('#marcha:not([hidden])');await pasa(ana,()=>Juego.datos.partida.bolas.length>0,'empiezan a salir');
// Altavoz: apagado al principio; al tocarlo, oye los números que salen, y solo esa jugadora.
ok(await ana.isVisible('#altavoz')&&await ana.getAttribute('#altavoz','aria-pressed')==='false'&&await ana.evaluate(()=>typeof VOCES==='undefined'&&!dichos.length),'altavoz apagado: ni suena ni baja la voz');
await ana.click('#altavoz');await pasa(ana,()=>dichos.length>2,'al tocarlo, se oye');const oye=await ana.evaluate(()=>[dichos.map(d=>parseInt(d)).filter(x=>x>0),Juego.datos.partida.bolas]);ok(oye[0].length>1&&oye[0].every(x=>oye[1].includes(x))&&new Set(oye[0]).size===oye[0].length,'dice los que salen, sin repetir');ok((await luis.evaluate(()=>dichos)).length===0,'a Luis no le suena');
// Tacha el jugador, no el sistema.
const tachados=p=>p.locator('.carton [aria-pressed=true]').count();ok(await tachados(ana)===0,'el sistema no tacha nada');
const casillas=ana.locator('.carton').first().locator('button');await casillas.nth(0).click();await casillas.nth(7).click();ok(await tachados(ana)===2,'tacha con el dedo');await casillas.nth(7).click();ok(await tachados(ana)===1,'y lo quita');
const alto=()=>ana.evaluate(()=>document.querySelector('.carton').getBoundingClientRect().top+scrollY),antesAviso=await alto();await ana.click('#linea');await pasa(ana,()=>document.querySelector('#aviso').textContent.includes('No tienes línea'),'cante malo: a quien canta');ok(await alto()===antesAviso&&await ana.isVisible('#aviso'),'el aviso no mueve los cartones');await pasa(luis,()=>document.querySelector('#aviso').textContent.includes('Ana ha cantado línea y no la tiene'),'cante malo: a los demás');
await Promise.all([jefe,ana].map(p=>pasa(p,()=>dichos.some(d=>/no es|no vale|incorrect/i.test(d)),'cante malo: en voz alta')));
await jefe.click('#parar');await pasa(ana,()=>document.querySelector('#estado').textContent==='Partida parada','parada');const n=await jefe.locator('#tablero .si').count();for(let i=1;i<5;i++)await casillas.nth(i).click();ok(await ana.locator('.carton .linea').count()===1,'fila entera tachada');await ana.click('#salidos summary');await foto(ana,'juego');await foto(jefe,'control-juego');
await jefe.waitForTimeout(1300);ok(await jefe.locator('#tablero .si').count()===n,'parada no saca números');ok(await tachados(ana)===5,'las consultas no borran lo tachado');
await foto(luis,'altavoz-apagado');await foto(ana,'altavoz');await ana.reload();await ana.waitForSelector('.carton');ok(await ana.getAttribute('#altavoz','aria-pressed')==='true'&&!(await ana.evaluate(()=>dichos)).length,'recargar conserva el altavoz y no repite los viejos');ok(await tachados(ana)===5,'recargar conserva lo tachado');
// Recargar el control no pierde nada.
await jefe.reload();await jefe.waitForSelector('#seguir:not([disabled])');await jefe.evaluate(()=>{const o=document.querySelector('#ritmo').options[2];o.value='60';document.querySelector('#ritmo').value='60'});await cruza();await jefe.click('#seguir');
const tiene=(p,q)=>p.waitForFunction(q=>{const d=Juego.datos;if(!d?.partida)return false;const s=new Set(d.partida.bolas),f=c=>[0,9,18].filter(i=>c.slice(i,i+9).every(n=>!n||s.has(n))).length;return d.cartones.some(c=>f(c)>=(q==='linea'?1:3))},q,{timeout:60000});
const gana=async q=>{const quien=await Promise.race([ana,luis].map(p=>tiene(p,q).then(()=>p)));await quien.click('#'+q);return quien};
let g=await gana('linea'),otro=g===ana?luis:ana;await jefe.waitForSelector('#espera:not([hidden])');await Promise.all([g,otro].map(p=>p.waitForSelector('#espera:not([hidden])')));
ok((await texto(g,'#tespera')).includes('¡Tu línea es correcta, con el ')&&(await texto(otro,'#tespera')).includes('¿Alguien más?'),'espera para los demás');await foto(otro,'espera');await foto(jefe,'control-espera');
await pasa(ana,()=>dichos.some(d=>d.includes('cantado línea'))&&dichos.some(d=>d.includes('Línea correcta')),'también se cuenta la línea');await ana.click('#altavoz');ok(await ana.getAttribute('#altavoz','aria-pressed')==='false','se apaga');await ana.evaluate(()=>{dichos=[]});
await jefe.waitForSelector('#seguir:not([disabled])');ok(/^Línea: (Ana|Luis) con el \d+.*: 1,50/.test(await texto(jefe,'#rtexto')),'línea pagada: '+await texto(jefe,'#rtexto'));
ok(await jefe.evaluate(()=>dichos.some(d=>d.includes('cantado línea'))&&dichos.some(d=>d.includes('Línea correcta'))),'la voz lo cuenta');
ok(await jefe.isHidden('#cancelar'),'ya no se cancela');// Otra pantalla de control: solo canta una, y no repite los números viejos.
const tele=await jefe.context().newPage();tele.on('pageerror',e=>ok(false,'error de página: '+e.message));await tele.addInitScript(()=>{window.dichos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),1);setTimeout(()=>u.onend(),25)}}})});
await tele.goto(U+'control.html');await tele.waitForSelector('#mesa:not([hidden])');await jefe.click('#seguir');await pasa(tele,()=>/canta otra pantalla/.test(document.querySelector('#estado').textContent),'la segunda solo mira');ok((await tele.evaluate(()=>dichos)).length===0,'y calla');
await jefe.click('#parar');await jefe.waitForSelector('#seguir:not([disabled])');const van=await jefe.evaluate(()=>Juego.datos.partida.bolas.length);await tele.waitForSelector('#seguir:not([disabled])');await tele.click('#seguir');await pasa(tele,()=>dichos.length>1,'la segunda toma el mando');
const suyos=await tele.evaluate(()=>[dichos.map(d=>parseInt(d)).filter(x=>x>0)[0],Juego.datos.partida.bolas]);ok(suyos[1].indexOf(suyos[0])>=van-1,'sin repetir los viejos');
await jefe.click('#seguir');await tele.waitForFunction(()=>!Canto.canta);await tele.close();await gana('bingo');
await jefe.waitForSelector('#reglas:not([hidden])',{timeout:20000});await pasa(ana,()=>document.querySelector('#rtitulo').textContent==='¡Bingo!','fin para los jugadores');ok((await ana.evaluate(()=>dichos)).length===0,'apagado, calla');console.log('     ',await texto(jefe,'#rtexto'));await foto(ana,'fin');await foto(jefe,'control-fin');
const nums=await jefe.evaluate(()=>[Juego.datos.partida.bolas,dichos.map(d=>parseInt(d)).filter(x=>x>0)]);ok(new Set(nums[0]).size===nums[0].length&&nums[1].every(x=>nums[0].includes(x)),'canta lo que saca el servidor');
await jefe.goto(U+'admin.html');await jefe.waitForSelector('#lista:not([hidden])');ok((await texto(jefe,'#total')).startsWith('20,00'),'cuadra: 20 € en total: '+await texto(jefe,'#reparto'));
await ana.click('#cuentas summary');await ana.waitForSelector('.mov');await foto(ana,'monedero');
// Segunda partida: cancelar devuelve el dinero.
const antes=await texto(ana,'#saldo');await jefe.goto(U+'control.html');await jefe.waitForSelector('#reglas:not([hidden])');ok(await jefe.inputValue('[name=segundos]')==='3','recuerda las reglas');await jefe.fill('[name=precio]','1');await jefe.fill('[name=minutos]','5');await jefe.click('#reglas button');
await ana.waitForSelector('#venta:not([hidden])');ok(await ana.locator('.carton').count()===0,'cartones viejos fuera');await ana.click('#bcomprar');await ana.waitForSelector('.carton');ok(await tachados(ana)===0,'cartón nuevo sin tachar');await ana.locator('.carton button').first().click();ok(await tachados(ana)===0,'antes de empezar no se tacha');
jefe.on('dialog',d=>d.accept());await jefe.click('#cancelar');await pasa(ana,t=>document.querySelector('#saldo').textContent===t&&document.querySelector('#rtitulo').textContent==='Partida cancelada','dinero devuelto',antes);
// Tercera partida: empieza sola al acabar la cuenta y la voz arranca sin tocar nada.
await jefe.waitForSelector('#reglas:not([hidden])');await jefe.fill('[name=minutos]','1');await jefe.click('#reglas button');await ana.waitForSelector('#venta:not([hidden])');await ana.click('#bcomprar');await ana.waitForSelector('.carton');
await jefe.evaluate(()=>{dichos=[]});await fetch(U+'adelantar',{method:'POST'});await pasa(jefe,()=>dichos.length>1&&dichos[0].startsWith('Empezamos')&&dichos[1]>'','empieza y canta sola');await pasa(ana,()=>document.querySelectorAll('.bola').length&&!document.querySelector('#marcha').hidden,'el jugador lo ve empezar');await jefe.click('#cancelar');await jefe.waitForSelector('#reglas:not([hidden])');
for(const [p,x]of[[ana,320],[ana,360],[jefe,360],[jefe,1280]]){await p.setViewportSize({width:x,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+x)}
ok(await jefe.evaluate(()=>{const r=document.querySelector('#tablero').getBoundingClientRect();return r.height<innerHeight&&r.width>300}),'el tablero entero se ve');await foto(jefe,'control-ancho');await jefe.setViewportSize({width:360,height:740});await foto(jefe,'control-movil');
await ana.goto(U+'admin.html');await ana.waitForURL('**/jugar.html');ok(true,'un jugador no se queda en administración');
// El administrador juega y dirige con un solo móvil.
await ana.waitForSelector('#nada:not([hidden]),#resultado:not([hidden])');ok(await ana.isHidden('#mando')&&await ana.isHidden('#arriba'),'un jugador no ve el mando');
const jid=(await jefe.evaluate(()=>api('GET','/yo'))).id;await post(`/usuarios/${jid}/bizum`,{importe:'5',clave:crypto.randomUUID()});
await jefe.waitForSelector('#reglas:not([hidden])');await jefe.fill('[name=precio]','0,50');await jefe.fill('[name=minutos]','1');await jefe.click('#reglas button');await jefe.waitForSelector('#venta:not([hidden])');
await jefe.click('header a');await jefe.waitForSelector('#venta:not([hidden])');await pasa(jefe,()=>document.querySelector('#cestado').textContent.includes('este móvil'),'al volver a su juego, sigue siendo el que canta');
await jefe.click('#mas');await jefe.click('#bcomprar');await jefe.waitForSelector('.carton');await jefe.evaluate(()=>{dichos=[];const o=document.querySelector('#ritmo').options[2];o.value='60';document.querySelector('#ritmo').value='60'});await fetch(U+'adelantar',{method:'POST'});
await pasa(jefe,()=>dichos.length>3&&dichos[0].startsWith('Empezamos'),'empieza y canta en su pantalla de juego');ok(await jefe.isHidden('#parada')&&await jefe.isEnabled('#parar'),'jugando, solo Parar');ok(await jefe.isHidden('#altavoz'),'quien dirige no necesita altavoz');await foto(jefe,'mando-jugando');
await jefe.locator('.carton button').first().click();ok(await tachados(jefe)===1,'y tacha sus cartones');
await jefe.click('#parar');await jefe.waitForSelector('#parada:not([hidden])');await pasa(jefe,()=>document.querySelectorAll('#tablero .si').length===Juego.datos.partida.bolas.length&&!document.querySelector('#cancelar').hidden,'parada: tablero, repetir y cancelar');await foto(jefe,'mando-parada');
await pasa(ana,()=>document.querySelector('#estado').textContent==='Partida parada','los demás la ven parada');await jefe.evaluate(()=>{dichos=[]});await jefe.click('#repetir');await pasa(jefe,()=>parseInt(dichos[0])===Juego.datos.partida.bolas.at(-1),'repite el último');
await jefe.click('#seguir');await pasa(jefe,()=>document.querySelector('#parada').hidden&&Canto.canta,'al seguir, se quita todo');
// El botón de arriba, a la vista también con los cartones abajo del todo.
for(const x of[320,360]){await jefe.setViewportSize({width:x,height:740});await jefe.evaluate(()=>scrollTo(0,document.body.scrollHeight));ok(await jefe.evaluate(()=>{const r=document.querySelector('#arriba').getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight&&r.right<=innerWidth}),'botón de arriba siempre a la vista a '+x)}
await jefe.evaluate(()=>scrollTo(0,0));await foto(jefe,'mando-arriba');await jefe.click('#arriba');await pasa(jefe,()=>document.querySelector('#arriba').textContent==='Seguir'&&!document.querySelector('#parada').hidden,'para desde arriba');await foto(jefe,'mando-arriba-parada');await jefe.click('#arriba');await pasa(jefe,()=>Canto.canta&&document.querySelector('#arriba').textContent==='Parar','y sigue desde arriba');
// Con otra pantalla cantando (la tele), el móvil la para y la reanuda sin quitarle la voz.
const sala=await jefe.context().newPage();sala.on('pageerror',e=>ok(false,'error de página: '+e.message));await sala.addInitScript(()=>{window.dichos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),1);setTimeout(()=>u.onend(),25)}}})});
await sala.goto(U+'control.html');await sala.click('#seguir');await pasa(jefe,()=>document.querySelector('#cestado').textContent==='Canta otra pantalla'&&!Canto.canta,'la tele toma la voz');
await jefe.click('#parar');await pasa(sala,()=>!Canto.canta&&Juego.datos.partida.estado==='PARADA','el móvil para la tele');await jefe.click('#alli');await pasa(sala,()=>Canto.canta,'y la tele sigue');ok(!await jefe.evaluate(()=>Canto.canta),'sin que cante el móvil');
await jefe.click('#seguir');await pasa(jefe,()=>Canto.canta,'cantar aquí');await sala.close();
// Una pestaña duplicada no comparte la voz.
const [copia]=await Promise.all([jefe.context().waitForEvent('page'),jefe.evaluate(()=>{window.open(location.href)})]);await copia.waitForFunction(()=>Juego.datos?.partida);ok(await copia.evaluate(()=>!Canto.mia())&&await jefe.evaluate(()=>Canto.canta),'pestaña duplicada: solo mira');await copia.close();
// El número pedido justo antes de Parar llega después: no vuelve a arrancar.
await jefe.click('#parar');await jefe.waitForSelector('#seguir:not([disabled])');await jefe.unroute('**/bola');let tarde=0;await jefe.route('**/bola',async r=>{const x=await r.fetch();tarde++;await new Promise(f=>setTimeout(f,900));await r.fulfill({response:x}).catch(()=>{})});
await jefe.click('#seguir');for(let i=0;i<300&&!tarde;i++)await jefe.waitForTimeout(20);await jefe.click('#parar');await jefe.waitForSelector('#parada:not([hidden])');await jefe.evaluate(()=>{dichos=[]});await jefe.waitForTimeout(1500);ok(await jefe.evaluate(()=>!Canto.canta&&!dichos.length)&&await jefe.isVisible('#parada'),'parada es parada, aunque llegue tarde un número');
await jefe.unroute('**/bola');await jefe.click('#seguir');await pasa(jefe,()=>Canto.canta,'y se reanuda');
// La que cantaba se ha cerrado: el mando lo dice y deja seguir aquí.
await jefe.evaluate(()=>{const c=crypto.randomUUID();return Juego.hacer('control',{control:c})});await pasa(jefe,()=>document.querySelector('#cestado').textContent==='Canta otra pantalla','otra pantalla que no existe');await jefe.waitForFunction(()=>document.querySelector('#cestado').textContent.startsWith('No sale ningún número')&&!document.querySelector('#parada').hidden,null,{timeout:20000});ok(true,'avisa de que no canta nadie');await jefe.click('#seguir');await pasa(jefe,()=>Canto.canta,'y sigue aquí');
// Irse a la pantalla de control la para para todos, y se sigue desde allí.
await jefe.click('#mando a');await jefe.waitForSelector('#tirada:not([hidden])');await pasa(jefe,()=>Juego.datos.partida.estado==='PARADA'||(Juego.datos.partida.linea_cantada),'al irse, se para');await jefe.click('#seguir');await pasa(jefe,()=>Canto.canta,'y sigue desde el control');
await jefe.click('#parar');await jefe.waitForSelector('#seguir:not([disabled])');await jefe.click('header a');await jefe.waitForSelector('#parada:not([hidden])');await jefe.click('#seguir');await pasa(jefe,()=>Canto.canta,'sigue');
await jefe.click('#salir');await jefe.waitForSelector('#entrada:not([hidden])');await pasa(ana,()=>document.querySelector('#estado').textContent==='Partida parada','al salir, se para para todos');await entra(jefe,'Jefe','482915');await jefe.waitForSelector('#parada:not([hidden])');await jefe.click('#cancelar');await pasa(jefe,()=>document.querySelector('#rtitulo').textContent==='Partida cancelada'&&document.querySelector('#cbotones').hidden,'cancela desde su juego');
for(const x of[320,360]){await jefe.setViewportSize({width:x,height:740});ok(await jefe.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mando: cabe a '+x)}
await ana.click('#salir');await ana.waitForSelector('#entrada:not([hidden])');ok(await ana.locator('#sinred').isHidden(),'sale');
await b.close()})().catch(async e=>{for(const c of b0?.contexts()??[])for(const p of c.pages())console.log(p.url(),await p.evaluate(()=>JSON.stringify([document.querySelector('#estado')?.textContent,document.querySelector('#aviso')?.textContent,window.Juego===undefined&&typeof Juego!=='undefined'?[Juego.datos?.partida?.estado,Juego.datos?.partida?.bolas.length,Juego.datos?.partida?.cantes]:0,typeof Canto!=='undefined'&&[Canto.canta,Canto.dichas]])).catch(x=>x.message));console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/juego.js =====
