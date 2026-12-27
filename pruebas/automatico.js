// Modo automático y «Me he despistado», con pruebas/servidor_admin.py.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=`http://localhost:${process.env.PUERTO||8191}/`;
(async()=>{const b=await chromium.launch();fs.mkdirSync(__dirname+'/capturas',{recursive:true});
const nueva=async pagina=>{const p=await(await b.newContext({viewport:{width:360,height:760}})).newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(false,'error de página: '+e.message));
  await p.addInitScript(()=>{window.dichos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),1);setTimeout(()=>u.onend(),15)}}})});
  await p.goto(U+pagina);return p};
const foto=(p,n)=>p.screenshot({path:`${__dirname}/capturas/auto-${n}.png`,fullPage:true});
const pasa=async(p,f,t,a)=>ok(await p.waitForFunction(f,a).then(()=>true,()=>false),t);
const entra=async(p,n,pin)=>{await p.fill('#fentrada [name=nombre]',n);await p.fill('#fentrada [name=pin]',pin);await p.click('#fentrada button')};
const jefe=await nueva('admin.html');await entra(jefe,'Jefe','482915');await jefe.waitForSelector('#lista:not([hidden])');
const post=(ruta,datos)=>jefe.evaluate(([r,d])=>api('POST',r,d),[ruta,datos]);
for(const n of['Ana','Luis']){const u=await post('/usuarios',{nombre:n,whatsapp:'600000000',pin:'730164'});await post(`/usuarios/${u.id}/bizum`,{importe:'10',clave:crypto.randomUUID()})}
ok(!JSON.stringify(await jefe.evaluate(()=>api('GET','/usuarios'))).includes('automatico'),'en administración no se ve');
await jefe.goto(U+'control.html');await jefe.waitForSelector('#reglas:not([hidden])');await jefe.fill('[name=segundos]','3');ok(await jefe.inputValue('[name=despistes]')==='3','tres despistes de fábrica');await jefe.fill('[name=despistes]','2');await jefe.screenshot({path:__dirname+'/capturas/auto-reglas.png',fullPage:true});await jefe.click('#reglas button');await jefe.waitForSelector('#venta:not([hidden])');
await jefe.evaluate(()=>{const o=document.querySelector('#ritmo').options[2];o.value='250';document.querySelector('#ritmo').value='250'});
const [ana,luis]=await Promise.all([nueva('jugar.html'),nueva('jugar.html')]);await Promise.all([entra(ana,'Ana','730164'),entra(luis,'Luis','730164')]);
for(const p of[ana,luis]){await p.waitForSelector('#venta:not([hidden])');ok(await p.isHidden('#ayudas'),'sin cartones no sale');if(p===ana)for(let i=0;i<5;i++)await p.click('#mas');await p.click('#bcomprar');await p.waitForSelector('.carton');await p.waitForSelector('#ayudas:not([hidden])')}
ok(await ana.isHidden('#despiste')&&!await ana.isChecked('#automatico'),'antes de empezar, solo la casilla y sin marcar');
// Si no hay red, la casilla vuelve a como estaba.
await ana.route('**/automatico',r=>r.abort());await ana.click('#automatico');await pasa(ana,()=>document.querySelector('#aviso').textContent.includes('No hay conexión')&&!document.querySelector('#automatico').checked,'sin red avisa y no se queda marcada');await ana.unroute('**/automatico');
await ana.click('#automatico');await pasa(ana,()=>Juego.datos.automatico&&document.querySelector('#automatico').checked,'se marca');
await jefe.click('#empezar');await pasa(ana,()=>Juego.datos.partida.bolas.length>4,'salen números');ok(await ana.isHidden('#linea')&&await ana.isHidden('#despiste')&&await luis.isVisible('#linea'),'sin botones de cantar, solo a quien va en automático');
const bien=()=>{const s=new Set(Juego.datos.partida.bolas);return[...document.querySelectorAll('.carton button')].every(b=>(b.getAttribute('aria-pressed')==='true')===s.has(+b.textContent))};
ok(await ana.evaluate(bien),'se tachan solos');
await jefe.click('#parar');await pasa(luis,()=>Juego.datos.partida.estado==='PARADA'&&!!Juego.datos.partida.bolas.length,'parada');await foto(ana,'puesto');
// Luis se despista: le sobra uno y le faltan los que hayan salido.
await jefe.click('#seguir');await pasa(luis,()=>{const s=new Set(Juego.datos.partida.bolas);return[...document.querySelectorAll('.carton button')].filter(b=>s.has(+b.textContent)).length>=2},'a Luis le han salido dos');await jefe.click('#parar');await jefe.waitForSelector('#seguir:not([disabled])');await pasa(luis,()=>Juego.datos.partida.estado==='PARADA'||Juego.datos.partida.estado==='ESPERA','parada otra vez');
const [faltan,sobra]=await luis.evaluate(()=>{const s=new Set(Juego.datos.partida.bolas),t=[...document.querySelectorAll('.carton button')],m=t.find(b=>!s.has(+b.textContent));m.click();return[t.filter(b=>s.has(+b.textContent)).map(b=>+b.textContent),+m.textContent]});
ok(await luis.textContent('#despiste')==='Me he despistado (2)','dice cuántos quedan');
// Se guarda, pero la respuesta se pierde: al repetir no gasta otro.
let cae=0;await luis.route('**/despistes',async r=>{if(cae++===0){await r.fetch();await r.abort()}else await r.continue()});await luis.click('#despiste');await pasa(luis,()=>document.querySelector('#aviso').textContent.includes('No hay conexión'),'corte al pulsarlo');
await luis.click('#despiste');await pasa(luis,()=>document.querySelector('#aviso').textContent.startsWith('Te faltaban'),'al repetir, corrige');ok(await luis.textContent('#despiste')==='Me he despistado (1)','y solo ha gastado uno');const dice=await luis.textContent('#aviso');ok(dice.startsWith(`Te faltaban ${faltan.length} por tachar`)&&dice.endsWith(`Te sobraba 1: el ${sobra}.`),'dice lo que faltaba y sobraba: '+dice);ok(await luis.evaluate(bien),'y lo deja bien');await foto(luis,'despiste');
await luis.click('#despiste');ok((await luis.textContent('#aviso')).startsWith('Lo llevas todo bien tachado.')&&await luis.textContent('#despiste')==='Me he despistado (1)','si está bien, lo dice y no gasta');await luis.locator('.carton [aria-pressed=false]').first().click();await luis.click('#despiste');await pasa(luis,()=>document.querySelector('#despiste').textContent==='Sin más despistes'&&document.querySelector('#despiste').disabled,'gastados los dos, se apaga');
await luis.reload();await luis.waitForSelector('.carton');ok(await luis.evaluate(bien)&&await luis.isDisabled('#despiste'),'recargar lo conserva y no da más despistes');
// Quitarlo a media partida deja lo tachado; al volver a ponerlo, se pone al día.
const dice2=[];let acepta=false;ana.on('dialog',d=>{dice2.push(d.message());acepta?d.accept():d.dismiss()});ok(await ana.textContent('#tauto')==='Quitarlo gasta un despiste. Te quedan 2.','avisa de lo que cuesta quitarlo');
await ana.click('#automatico');ok(await ana.isChecked('#automatico')&&await ana.evaluate(()=>Juego.datos.automatico)&&dice2[0].includes('Gasta un despiste. Te quedan 2.'),'pregunta, y si se arrepiente sigue puesto');acepta=true;
await ana.click('#automatico');await pasa(ana,()=>!Juego.datos.automatico&&document.querySelector('#despiste').textContent==='Me he despistado (1)','se quita a media partida y gasta uno');ok(await ana.evaluate(bien)&&await ana.isVisible('#linea')&&await ana.isVisible('#despiste'),'lo tachado se queda y vuelven los botones');await ana.locator('.carton button').first().click();ok(!await ana.evaluate(bien),'y tacha con el dedo');
await ana.click('#automatico');await pasa(ana,()=>Juego.datos.automatico,'se vuelve a poner');ok(await ana.evaluate(bien),'y se pone al día');
await ana.click('#automatico');await pasa(ana,()=>!Juego.datos.automatico&&document.querySelector('#despiste').textContent==='Sin más despistes','se quita otra vez y gasta el último');await ana.click('#automatico');await pasa(ana,()=>Juego.datos.automatico&&document.querySelector('#automatico').disabled,'sin despistes, ya no se quita');ok(dice2.at(-1).includes('no podrás quitarlo')&&(await ana.textContent('#tauto')).startsWith('Ya no se puede quitar'),'y lo dice antes y después');await foto(ana,'fijo');await ana.locator('.carton button').first().click();ok(await ana.evaluate(bien),'con el dedo ya no se cambia');
for(const p of[ana,luis])for(const x of[320,360]){await p.setViewportSize({width:x,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+x)}
// Ana cierra el móvil: la línea y el bingo se cantan igual.
await jefe.evaluate(()=>{const o=document.querySelector('#ritmo').options[2];o.value='20';document.querySelector('#ritmo').value='20'});await ana.close();
const sigue=async()=>{await jefe.waitForSelector('#seguir:not([disabled])');await jefe.click('#seguir')};await sigue();
await jefe.waitForFunction(()=>Juego.datos.partida.linea_cantada,null,{timeout:40000});ok(await jefe.evaluate(()=>{const c=Juego.datos.partida.cantes.find(c=>c.tipo==='LINEA');return c.nombre==='Ana'&&c.correcto&&c.bola===c.orden&&dichos.some(d=>d.includes('cantado línea'))}),'línea de Ana, con el móvil cerrado, y la voz lo cuenta');
const caben=await jefe.evaluate(()=>{const p=Juego.datos.partida,u=String(p.bolas.at(-1));return dichos.findLastIndex(d=>parseInt(d)===+u)<dichos.findIndex(d=>d.includes('cantado línea'))});ok(caben,'primero se oye el número y después la línea');
await sigue();await jefe.waitForFunction(()=>Juego.datos.partida.estado==='TERMINADA',null,{timeout:40000});ok(await jefe.evaluate(()=>Juego.datos.partida.cantes.some(c=>c.tipo==='BINGO'&&c.nombre==='Ana'&&+c.premio>0)),'y el bingo, cobrado');
const otra=await nueva('jugar.html');await entra(otra,'Ana','730164');await otra.waitForSelector('#resultado:not([hidden])');ok(await otra.evaluate(bien)&&await otra.evaluate(()=>Juego.datos.automatico),'al volver a entrar ve sus cartones tachados y sigue en automático');await foto(otra,'fin');
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/automatico.js =====
