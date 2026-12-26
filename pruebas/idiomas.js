const _log=console.log;console.log=(...a)=>{if(/FALLO|ERROR|ROTO/.test(a.join(' ')))process.exitCode=1;_log(...a)};
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
await Promise.all(['en','fr','de','it','pt'].map(async l=>{const p=await(await b.newContext({viewport:{width:360,height:740}})).newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log('ERROR',e.message));await p.route(/fonts\./,r=>r.abort());
await p.addInitScript(()=>{window.d=0;delete window.speechSynthesis;delete Window.prototype.speechSynthesis;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){d++;return o.apply(this,a)}});
await p.goto('http://127.0.0.1:8190/index.html');await p.selectOption('#idioma',l);await p.waitForFunction(()=>d===1);
const v=await p.locator('#voces option').evaluateAll(x=>x.map(o=>o.value));for(const k of v.slice(1)){await p.evaluate(()=>{d=0});await p.selectOption('#voces',k);await p.waitForFunction(()=>d===1)}
await p.click('#empezar');await p.waitForFunction(()=>document.querySelectorAll('.si').length>1,null,{timeout:15000});await p.click('#linea');await p.screenshot({path:__dirname+`/capturas/l-${l}.png`});await p.click('#bien');await p.click('#parar');await p.reload();
console.log(l,v.join(','),'|',(await p.locator('button:visible').allTextContents()).join(' · '),'|',await p.evaluate(()=>document.documentElement.scrollWidth),await p.inputValue('#idioma'),(await p.isVisible('#nota'))||await p.textContent('#parar')!=='Parar'?'FALLO nota':'ok')}));await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)})
// ===== FIN DEL ARCHIVO pruebas/idiomas.js =====
