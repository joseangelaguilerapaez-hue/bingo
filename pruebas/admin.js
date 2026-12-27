// Administración de punta a punta, con el servidor de pruebas/servidor_admin.py.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:360,height:740}})).newPage();p.setDefaultTimeout(8000);
fs.mkdirSync(__dirname+'/capturas',{recursive:true});const foto=n=>p.screenshot({path:`${__dirname}/capturas/admin-${n}.png`,fullPage:true});
p.on('pageerror',e=>ok(false,'error de página: '+e.message));
const aviso=async t=>{await p.waitForFunction(t=>document.querySelector('#aviso').textContent.includes(t),t);ok(true,t)};
const pasa=(f,t)=>p.waitForFunction(f).then(()=>ok(true,t),()=>ok(false,t));
const dentro=n=>p.locator(`#vcampos [name=${n}]`),si=()=>p.click('#vsi'),falla=t=>p.waitForFunction(t=>document.querySelector('#vform .error').textContent.includes(t),t).then(()=>ok(true,t));
await p.goto('http://localhost:8191/admin.html');await p.fill('[name=nombre]','jefe');await p.fill('[name=pin]','111222');await p.click('#fentrada button');
await p.waitForSelector('#fentrada .error:not([hidden])');ok((await p.textContent('#fentrada .error')).startsWith('Nombre o PIN incorrectos'),'PIN malo');await foto('entrada');
await p.fill('[name=pin]','482915');await p.click('#fentrada button');await p.waitForSelector('#lista:not([hidden])');ok(true,'entra');
await p.click('#nuevo');await dentro('nombre').fill('María José de la Santísima Trinidad');await dentro('descripcion').fill('Compañera <b>de la</b> oficina');await dentro('pin').fill('123456');await dentro('whatsapp').fill('912345678');await si();ok(await p.isVisible('#vsi'),'ventana');await dentro('whatsapp').fill('600 000 000');await si();await falla('muy fácil');
ok(await dentro('nombre').inputValue()!=='','el fallo no borra lo escrito');await dentro('pin').fill('730164');await si();await aviso('Su código para el Bizum es BIN-');
await p.click('#ingresar');await dentro('importe').fill('1.234');await si();await falla('Escribe un importe');
// Corte de red después de que el servidor lo anote: repetir no lo duplica.
let cortes=0;await p.route('**/bizum',async r=>{if(cortes++===0){await r.fetch();await r.abort()}else await r.continue()});
await dentro('importe').fill('1.020,50');await dentro('concepto').fill('Lunes');await si();await falla('No hay conexión');await si();await aviso('Apuntados');
await pasa(()=>document.querySelector('#fsaldo').textContent.startsWith('1020,50'),'saldo tras repetir');
// Corte y cancelar: la ficha se refresca y avisa, y cambiar el importe dice que ya estaba guardado.
await p.unroute('**/bizum');cortes=0;await p.route('**/bizum',async r=>{if(cortes++===0){await r.fetch();await r.abort()}else await r.continue()});
await p.click('#ingresar');await dentro('importe').fill('7');await si();await falla('No hay conexión');await dentro('importe').fill('8');await si();await falla('Ya se había guardado con 7.00');await p.click('#vno');await aviso('No sé si lo último');
ok(await p.waitForFunction(()=>document.querySelector('#fsaldo').textContent.startsWith('1027,50')).then(()=>true,()=>false),'cancelar tras un corte refresca el saldo');
// Escape dos veces a media operación: la ventana sigue ahí y el fallo se ve.
await p.unroute('**/bizum');await p.route('**/bizum',async r=>{await r.fetch();await new Promise(f=>setTimeout(f,900));await r.abort()});
await p.click('#ingresar');await dentro('importe').fill('3');await si();await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await falla('No hay conexión');ok(await p.isVisible('#vsi'),'Escape no cierra a media operación');await p.click('#vno');await aviso('No sé si lo último');
await p.unroute('**/bizum');for(let i=0;i<2;i++){await p.locator('.mov button').first().click();const n=await p.locator('.mov').count();await si();await p.waitForFunction(n=>document.querySelectorAll('.mov').length===n+1,n);ok(true,'anulado '+(i+1))}
await pasa(()=>document.activeElement!==document.body,'el foco no se pierde');
await p.click('#retirar');await foto('retirar');await dentro('importe').fill('2000');await si();await falla('No hay saldo suficiente');await dentro('importe').fill('20,5');await si();await aviso('Ahora hazle el Bizum');
await p.locator('.mov',{hasText:'Retirada'}).getByRole('button').click();await si();await aviso('Movimiento anulado');await foto('ficha');
await pasa(()=>document.querySelectorAll('.mov').length===7&&document.querySelectorAll('.mov button').length===1,'solo se puede anular lo que toca');
await p.click('#retirar');await si();await aviso('Retirados');await pasa(()=>document.querySelector('#retirar').disabled,'retirada total deja cero');
ok((await p.textContent('#fcontacto')).includes('+34600000000'),'WhatsApp en la ficha');await p.click('#editar');await foto('editar');await dentro('email').fill('maria@example.com');await dentro('activo').uncheck();await si();await aviso('Datos guardados');await pasa(()=>document.querySelector('#fdatos').textContent.includes('Desactivado'),'desactivado');
await p.click('#volver');await p.waitForSelector('#lista:not([hidden])');await p.fill('#buscar','maria jose');ok(await p.locator('#usuarios li').count()===1,'busca sin tildes');await p.fill('#buscar','');await foto('lista');
ok(await p.locator('#usuarios b b,#usuarios span b').count()===0,'el texto no se interpreta como HTML');
// Motes: vienen puestos; se añaden, cambian y quitan.
await p.click('#irmotes');await p.waitForSelector('#motes:not([hidden])');ok(await p.locator('#losmotes li').count()===90&&await p.locator('#losmotes div button').count()===93,'90 números con sus motes');await foto('motes');
await p.fill('#buscarmote','nina');ok(await p.locator('#losmotes li').count()===1,'busca motes sin tildes');await p.fill('#buscarmote','15');await p.click('#losmotes li>button');await dentro('nombre').fill('la <b>guapa</b>');await si();await aviso('Añadido al 15');ok(await p.locator('#losmotes div button').count()===2&&await p.locator('#losmotes b b').count()===0&&await p.isVisible('#motes'),'mote añadido');
const guapa=p.locator('#losmotes div button').nth(1);await guapa.click();await dentro('nombre').fill('La niña bonita');await si();await falla('ya tiene ese mote');await dentro('nombre').fill('la guapa');await si();await aviso('Mote guardado');ok(await guapa.textContent()==='la guapa','mote cambiado');
await guapa.click();await dentro('quitar').check();await si();await aviso('quitado');ok(await p.locator('#losmotes div button').count()===1,'mote quitado');await p.fill('#buscarmote','');for(const a of[320,360]){await p.setViewportSize({width:a,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'motes: cabe a '+a)}
await p.click('#motes .alista');await p.waitForSelector('#lista:not([hidden])');
await p.click('#mipin');await dentro('pin_actual').fill('482915');await dentro('pin_nuevo').fill('615283');await dentro('otra').fill('615284');await si();await falla('no coinciden');await dentro('otra').fill('615283');await si();await aviso('PIN cambiado');
for(const a of[320,360,1280]){await p.setViewportSize({width:a,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+a)}
await p.reload();await p.waitForSelector('#lista:not([hidden])');ok(true,'recargar no echa');
await p.context().clearCookies();await p.locator('#usuarios button').first().click();await p.waitForSelector('#entrada:not([hidden])');ok((await p.textContent('#fentrada .error')).includes('sesión ha caducado'),'sin sesión vuelve a la entrada y lo explica');
await p.fill('[name=nombre]','Jefe');await p.fill('[name=pin]','615283');await p.click('#fentrada button');await p.waitForSelector('#lista:not([hidden])');await p.route('**/movimientos',async r=>{const x=await r.fetch();await new Promise(f=>setTimeout(f,700));await r.fulfill({response:x})});
await p.locator('#usuarios button').first().click();await p.click('#salir');await p.waitForTimeout(1000);ok(await p.isVisible('#entrada')&&!await p.isVisible('#ficha'),'salir no deja aparecer una ficha pendiente');
// Cartones de papel, sin entrar: motes de la base, casilla para quitarlos y sin servidor.
const x=await b.newContext({viewport:{width:360,height:740}});await x.addInitScript(()=>{window.dichos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),1);setTimeout(()=>u.onend(),9)}}})});
const y=await x.newPage();y.setDefaultTimeout(8000);y.on('pageerror',e=>ok(false,'papel, error de página: '+e.message));await y.route(/fonts\./,r=>r.abort());await y.goto('http://localhost:8191/papel.html');await y.waitForSelector('#mote:not([hidden])',{state:'attached'});
const canta=(f,t)=>y.waitForFunction(f).then(()=>ok(true,t),()=>ok(false,t));
await y.selectOption('#ritmo','900');await y.evaluate(()=>{dichos=[]});await y.click('#empezar');await canta(()=>dichos.filter(d=>parseInt(d)>0).length>2,'papel canta');await y.click('#parar');
ok(await y.evaluate(()=>dichos.filter(d=>parseInt(d)>0).every(d=>/¡.+!$/.test(d))),'papel: cada número con su mote');const escrito=await y.textContent('#mote');ok(escrito.length>3&&await y.evaluate(t=>dichos.at(-1).toLowerCase().includes('¡'+t.toLowerCase()+'!'),escrito),'papel: y escrito: '+escrito);await y.screenshot({path:__dirname+'/capturas/admin-papel.png',fullPage:true});
await y.reload();await y.waitForSelector('#mote:not([hidden])');ok(await y.textContent('#mote')===escrito,'papel: recargar no cambia el mote');for(const a of[320,360,1280]){await y.setViewportSize({width:a,height:740});ok(await y.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'papel: cabe a '+a)}
await y.uncheck('#conmotes');await y.evaluate(()=>{dichos=[]});await y.click('#repetir');await canta(()=>dichos.length===1&&!dichos[0].includes('¡'),'papel: sin motes');ok(await y.isHidden('#mote'),'papel: ni escritos');await y.reload();ok(!await y.isChecked('#conmotes'),'papel: recuerda que no los quieres');await y.check('#conmotes');
await y.route('**/api/**',r=>r.abort());await y.reload();await y.evaluate(()=>{dichos=[]});await y.click('#empezar');await canta(()=>dichos.filter(d=>parseInt(d)>0&&!d.includes('¡')).length>1,'papel: sin servidor canta los números');
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/admin.js =====
