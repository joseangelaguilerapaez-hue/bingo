// Mensajes, preguntas y encuestas en el navegador: administrador y dos jugadores, con pruebas/servidor_admin.py.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=`http://localhost:${process.env.PUERTO||8191}/`;
(async()=>{const b=await chromium.launch();fs.mkdirSync(__dirname+'/capturas',{recursive:true});
const nueva=async pagina=>{const p=await(await b.newContext({viewport:{width:360,height:740}})).newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>ok(false,'error de página: '+e.message));await p.addInitScript(()=>sessionStorage.setItem('presentacion','1'));await p.goto(U+pagina);return p};
const foto=(p,n,entera=true)=>p.screenshot({path:`${__dirname}/capturas/mensajes-${n}.png`,fullPage:entera});
const pasa=async(p,f,t,a)=>ok(await p.waitForFunction(f,a).then(()=>true,()=>false),t);
const entra=async(p,n,pin)=>{await p.fill('#fentrada [name=nombre]',n);await p.fill('#fentrada [name=pin]',pin);await p.click('#fentrada button')};
const sale=(p,t)=>pasa(p,t=>document.querySelector('#mensaje').open&&document.querySelector('#mtexto').textContent===t,'le sale: '+t.split('\n')[0],t);
const jefe=await nueva('admin.html');await entra(jefe,'Jefe','482915');await jefe.waitForSelector('#lista:not([hidden])');
const post=(r,d)=>jefe.evaluate(([r,d])=>api('POST',r,d),[r,d]);
for(const n of['Ana','Luis <b>'])await post(`/usuarios/${(await post('/usuarios',{nombre:n,whatsapp:'600000000',pin:'730164'})).id}/bizum`,{importe:'10',clave:crypto.randomUUID()});
const [ana,luis]=await Promise.all([nueva('jugar.html'),nueva('jugar.html')]);await Promise.all([entra(ana,'Ana','730164'),entra(luis,'Luis <b>','730164')]);await ana.waitForSelector('#proxima:not([hidden])');
const escribe=async(tipo,texto,mas=async()=>{})=>{await jefe.click('#escribir');await jefe.waitForSelector('#redactar:not([hidden])');await jefe.selectOption('[name=tipo]',tipo);await jefe.fill('#fnuevo [name=texto]',texto);await mas();await jefe.click('#fnuevo .principal')};
const aDos=async()=>{await jefe.check('[value=algunos]');for(const n of['Ana','Luis <b>'])await jefe.locator('#npersonas label',{hasText:n}).click()};
await jefe.click('#irmensajes');await jefe.waitForSelector('#sinmensajes:not([hidden])');
// Informativo, solo a Ana, con un corte de red después de guardarse.
let cortes=0;await jefe.route('**/api/mensajes',async r=>{if(r.request().method()==='POST'&&cortes++===0){await r.fetch();await r.abort()}else await r.continue()});
await escribe('INFORMATIVO','El sábado hay bingo.\n¡Os espero!',async()=>{await jefe.check('[value=algunos]');await jefe.locator('#npersonas label',{hasText:'Ana'}).click()});
await pasa(jefe,()=>document.querySelector('#fnuevo .error').textContent.includes('No hay conexión'),'corte: lo dice');await jefe.click('#fnuevo .principal');await jefe.waitForSelector('#enviado:not([hidden])');ok(await jefe.locator('#personas li').count()===1,'enviado a Ana');
ok((await jefe.getAttribute('#personas a','href')).startsWith('https://wa.me/34600000000?text=Hola%2C%20Ana.'),'enlace de WhatsApp');
await sale(ana,'El sábado hay bingo.\n¡Os espero!');await foto(ana,'informativo',false);ok(await luis.locator('#mensaje[open]').count()===0,'a Luis no');
await ana.click('#msi');await pasa(ana,()=>!document.querySelector('#mensaje').open&&document.querySelector('#porleer').hidden,'entendido: no vuelve, y el corte no lo duplicó');
// Pregunta: más tarde, recargar y contestar.
await jefe.locator('#enviado .amensajes').click();await jefe.waitForSelector('#mensajeria:not([hidden])');ok((await jefe.textContent('#mensajes')).includes('Lo han leído todos'),'leído por todos');
await escribe('PREGUNTA','¿Jugamos el sábado?',aDos);await jefe.waitForSelector('#enviado:not([hidden])');await Promise.all([ana,luis].map(p=>sale(p,'¿Jugamos el sábado?')));await foto(ana,'pregunta',false);
await ana.click('#msi');await pasa(ana,()=>document.querySelector('#fmensaje .error').textContent==='Elige una respuesta.','hay que elegir');
await ana.click('#mluego');await pasa(ana,()=>!document.querySelector('#mensaje').open&&document.querySelector('#porleer').textContent==='1 mensaje pendiente','más tarde: queda en un botón');await ana.waitForTimeout(3500);ok(!await ana.isVisible('#mensaje'),'y no insiste');
await luis.keyboard.press('Escape');await pasa(luis,()=>!document.querySelector('#porleer').hidden&&!document.querySelector('#mensaje').open,'Escape: también queda');
await ana.click('#porleer');await sale(ana,'¿Jugamos el sábado?');await ana.locator('#mopciones label').first().click();
let n=0;await ana.route('**/respuesta',async r=>{if(n++===0){await r.fetch();await r.abort()}else await r.continue()});await ana.click('#msi');
await pasa(ana,()=>!document.querySelector('#mensaje').open||document.querySelector('#fmensaje .error').textContent.includes('No hay conexión'),'corte al contestar');if(await ana.isVisible('#mensaje'))await ana.click('#msi').catch(()=>{});await pasa(ana,()=>!document.querySelector('#mensaje').open&&document.querySelector('#porleer').hidden,'contestada una vez');
await luis.reload();await sale(luis,'¿Jugamos el sábado?');
// Resultado antes de tiempo avisa de los que faltan; al contestar todos, propone lo decidido.
await jefe.click('#comunicar');await pasa(jefe,()=>document.querySelector('#ventana').open&&document.querySelector('#vtexto').textContent.startsWith('Todavía falta 1 persona'),'avisa de que falta uno');
await luis.locator('#mopciones label').first().click();await luis.click('#msi');await pasa(luis,()=>!document.querySelector('#mensaje').open,'Luis contesta');
await jefe.click('#vsi');await pasa(jefe,()=>document.querySelector('#vform .error').textContent.includes('alguien más'),'no envía un recuento viejo');await jefe.click('#vno');
await pasa(jefe,()=>document.querySelector('#mestado').textContent==='Han contestado todos','han contestado todos, sin recargar');await foto(jefe,'contestada');
await jefe.click('#comunicar');await jefe.waitForSelector('#vcampos textarea');ok(await jefe.inputValue('#vcampos textarea')==='¿Jugamos el sábado?\nHemos decidido: Sí.\nSí: 2 · No: 0','propone el resultado');await foto(jefe,'resultado',false);await jefe.click('#vsi');await pasa(jefe,()=>document.querySelector('#mtipo').textContent==='Informativo','resultado enviado');
await Promise.all([ana,luis].map(async p=>{await sale(p,'¿Jugamos el sábado?\nHemos decidido: Sí.\nSí: 2 · No: 0');await p.click('#msi');await pasa(p,()=>!document.querySelector('#mensaje').open,'visto')}));
// Encuesta con varias, mientras empieza una partida: se quita para poder tachar y vuelve después.
await jefe.locator('#enviado .amensajes').click();await escribe('ENCUESTA','¿Qué días os vienen bien?',async()=>{await jefe.fill('[name=opciones]','Viernes');await aDos();await jefe.click('#fnuevo .principal');await pasa(jefe,()=>document.querySelector('#fnuevo .error').textContent.includes('entre 2 y 10'),'una sola respuesta no vale');await jefe.fill('[name=opciones]','Viernes\n\nSábado <i>por la tarde</i>\nDomingo\n');await jefe.check('[name=varias]');await foto(jefe,'nuevo')});
await jefe.waitForSelector('#enviado:not([hidden])');await sale(ana,'¿Qué días os vienen bien?');ok(await ana.locator('#mopciones input[type=checkbox]').count()===3,'se pueden marcar varias');await foto(ana,'encuesta',false);
const control=crypto.randomUUID(),d=await post('/partidas',{precio:'0.50',limite:60,segundos:3,minutos:5,control});
await ana.evaluate(id=>api('POST',`/partidas/${id}/cartones`,{cantidad:1,clave:crypto.randomUUID()}),d.partida.id);await post(`/partidas/${d.partida.id}/venta/cerrar`);await post(`/partidas/${d.partida.id}/empezar`,{control,linea:'0',acumulado:'0'});
await pasa(ana,()=>!document.querySelector('#mensaje').open&&!document.querySelector('#marcha').hidden&&document.querySelector('#porleer').hidden,'al empezar la partida se quita');ok(await luis.isVisible('#mensaje'),'a quien no juega no se le quita');
await ana.locator('.carton button').first().click();ok(await ana.locator('.carton [aria-pressed=true]').count()===1,'puede tachar');
await post(`/partidas/${d.partida.id}/cancelar`);await sale(ana,'¿Qué días os vienen bien?');await ana.locator('#mopciones label').nth(1).click();await ana.locator('#mopciones label').nth(2).click();await ana.click('#msi');await pasa(ana,()=>document.querySelector('#aviso').textContent.startsWith('Respuesta enviada'),'encuesta contestada');
await jefe.locator('#enviado .amensajes').click();await foto(jefe,'lista');await jefe.locator('#mensajes button').first().click();await pasa(jefe,()=>/Han contestado 1 de 2/.test(document.querySelector('#mestado').textContent)&&document.querySelectorAll('#recuento li')[1].textContent.includes('por la tarde</i>: 1Ana'),'recuento con nombres');await foto(jefe,'encuesta-admin');
await jefe.click('#retirarlo');await jefe.click('#vsi');await pasa(luis,()=>!document.querySelector('#mensaje').open,'retirada: desaparece');ok(await jefe.isVisible('#comunicar'),'aún se puede comunicar');
// Presentación: tapa la página hasta pulsar «Jugar», y los mensajes esperan.
{await post('/mensajes',{clave:crypto.randomUUID(),tipo:'INFORMATIVO',texto:'Tras la presentación'});
const p=await ana.context().newPage();p.on('pageerror',e=>ok(false,'presentación, error de página: '+e.message));await p.setViewportSize({width:360,height:740});await p.goto(U+'jugar.html');await p.waitForSelector('#presentacion[data-modo="3d"]',{timeout:20000}).then(()=>ok(true,'presentación en 3D'),()=>ok(false,'presentación en 3D'));
const cubre=()=>p.evaluate(()=>[[20,20],[180,300],[340,700]].every(([x,y])=>document.elementFromPoint(x,y)?.closest('#presentacion')));
ok(await cubre(),'la presentación tapa la página');await p.waitForTimeout(3500);ok(await cubre()&&!await p.evaluate(()=>document.querySelector('#mensaje').open),'se queda hasta pulsar, y los mensajes esperan');
for(const [w,h]of[[320,568],[740,360],[1280,800],[360,740]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);ok(await p.evaluate(()=>['button'].every(s=>{const r=document.querySelector('#presentacion '+s).getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth})),`presentación: cabe a ${w}×${h}`);if(w!==320)await p.screenshot({path:`${__dirname}/capturas/presentacion-${w}.png`})}
await p.click('#presentacion button');await p.waitForSelector('#presentacion',{state:'detached'});ok(await p.isVisible('#juego'),'«Jugar» abre la página del jugador');await p.waitForFunction(()=>document.querySelector('#mensaje').open).then(()=>ok(true,'y entonces sale el mensaje'),()=>ok(false,'y entonces sale el mensaje'));
// Sin 3D sale la plana, y con el movimiento quitado, quieta.
for(const quieta of[false,true]){const w=await ana.context().newPage();w.on('pageerror',e=>ok(false,'plana, error de página: '+e.message));if(quieta)await w.emulateMedia({reducedMotion:'reduce'});else await w.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return/webgl/.test(t)?null:g.call(this,t,...a)}});
await w.setViewportSize({width:320,height:568});await w.goto(U+'jugar.html');await w.waitForSelector('#presentacion[data-modo=plana] svg');await w.waitForTimeout(quieta?200:7000);ok(await w.evaluate(()=>['svg','button'].every(s=>{const r=document.querySelector('#presentacion '+s).getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth})&&document.querySelector('#p-lema').style.visibility===''),'plana'+(quieta?' y quieta':'')+': cabe y sale entera');await w.screenshot({path:`${__dirname}/capturas/plana-${quieta}.png`});await w.click('#presentacion button');await w.waitForSelector('#presentacion',{state:'detached'});await w.close()}
await p.reload();await p.waitForSelector('#juego:not([hidden])');ok(await p.locator('#presentacion').count()===0,'al recargar no se repite');await p.close();await ana.click('#msi').catch(()=>{})}
// Si en otra pestaña entra otra persona, esta se cierra en vez de actuar en su nombre.
const pestana=await ana.context().newPage();await pestana.addInitScript(()=>sessionStorage.setItem('presentacion','1'));await pestana.goto(U+'jugar.html');await pestana.click('#salir');await entra(pestana,'Luis <b>','730164');await pestana.waitForSelector('#juego:not([hidden])');await pasa(ana,()=>!document.querySelector('#entrada').hidden,'la pestaña de Ana pide entrar');await pestana.close();
for(const [p,x]of[[ana,320],[jefe,320],[jefe,1280]]){await p.setViewportSize({width:x,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+x)}
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/mensajes.js =====
