const _log=console.log;console.log=(...a)=>{if(/FALLO|ERROR|ROTO/.test(a.join(' ')))process.exitCode=1;_log(...a)};
const {chromium}=require('playwright');const ok=(c,t)=>console.log((c?'ok   ':'FALLO ')+t);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const una=async(sinVoz)=>{const x=await b.newContext({viewport:{width:360,height:740}});const p=await x.newPage();p.on('pageerror',e=>console.log('ERROR',e.message));await p.route(/fonts\./,r=>r.abort());
 await p.addInitScript(s=>{window.dichos=[];if(s){delete window.speechSynthesis;delete Window.prototype.speechSynthesis;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){dichos.push(a);return o.apply(this,a)}}
  else{window.SpeechSynthesisUtterance=function(t){this.text=t};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(u){dichos.push(u.text);setTimeout(()=>u.onstart(),5);setTimeout(()=>u.onend(),15)}}})}
  const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,window.rapido&&ms===900?1:ms,...a)},sinVoz);
 await p.goto('http://127.0.0.1:8190/index.html');return p};
let p=await una(false);await p.screenshot({path:__dirname+'/capturas/a.png'});await p.selectOption('#ritmo','900');await p.click('#empezar');await p.waitForFunction(()=>dichos.length>=5);
await p.click('#linea');const n=await p.textContent('#cuenta');await p.waitForTimeout(1200);ok(await p.textContent('#cuenta')===n,'línea para el juego '+n);await p.screenshot({path:__dirname+'/capturas/c.png'});await p.click('#mal');await p.waitForTimeout(1200);ok(await p.textContent('#cuenta')!==n,'no vale: sigue');
await p.click('#linea');await p.click('#bien');await p.waitForTimeout(100);ok(await p.isDisabled('#linea'),'línea ya cantada');await p.click('#parar');const m=await p.textContent('#cuenta');await p.waitForTimeout(1200);ok(await p.textContent('#cuenta')===m,'parar para');
await p.reload();ok(await p.textContent('#cuenta')===m&&await p.textContent('#empezar')==='Seguir','recargar conserva la partida');
await p.evaluate(()=>{rapido=true});await p.click('#empezar');await p.waitForFunction(()=>document.querySelector('#aviso').textContent.startsWith('Ya han salido'),null,{timeout:20000});ok(await p.locator('.si').count()===90,'90 marcados');
await p.screenshot({path:__dirname+'/capturas/b.png'});await p.click('#bingo');await p.click('#bien');ok(await p.textContent('#empezar')==='Otra partida','bingo termina');
await p.evaluate(()=>{dichos=[]});await p.click('#empezar');await p.waitForFunction(()=>dichos.some(d=>d.startsWith('Ya han')),null,{timeout:20000});const d=(await p.evaluate(()=>dichos)).map(x=>parseInt(x)).filter(x=>x>0);ok(d.length===90&&new Set(d).size===90,'canta los 90 sin repetir');
ok(await p.evaluate(()=>document.documentElement.scrollWidth)===360,'cabe a 360');
p=await una(true);await p.click('#empezar');await p.waitForFunction(()=>dichos.length>=3,null,{timeout:15000});console.log('voz grabada',JSON.stringify(await p.evaluate(()=>dichos)),await p.textContent('#numero'));
ok(await p.locator('#voces option').count()===7,'7 grabadas sin voz de móvil');await p.click('#parar');
for(const v of ['es3','es1','es4','mx1','mx2','robot','es2']){await p.evaluate(()=>{dichos=[]});await p.selectOption('#voces',v);await p.waitForFunction(()=>dichos.length===1,null,{timeout:6000});if(await p.isVisible('#nota'))console.log('FALLO nota',v)}ok(true,'suenan las 7');
await p.selectOption('#voces','es3');await p.reload();ok(await p.inputValue('#voces')==='es3','recuerda la voz');ok(await p.evaluate(()=>document.documentElement.scrollWidth)===360,'cabe');await p.screenshot({path:__dirname+'/capturas/e.png'});
await p.route('**/voz-mx1.mp3',r=>r.abort());await p.selectOption('#voces','mx1');await p.waitForSelector('#nota:not([hidden])');console.log(await p.textContent('#nota'));
await p.setViewportSize({width:1280,height:760});await p.screenshot({path:__dirname+'/capturas/d.png'});await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)})
// ===== FIN DEL ARCHIVO pruebas/partida.js =====
