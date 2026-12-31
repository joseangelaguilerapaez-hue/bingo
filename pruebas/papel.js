// Las distracciones en los cartones de papel (papel.html), con los motes de mentira. Lo lanza probar.sh.
const{chromium}=require('playwright');const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=(process.env.URL_WEB||'http://127.0.0.1:8190')+'/papel.html';
// Todos los números con dos motes, cada uno con su distracción; el 90, sin ninguna.
const NUMEROS=Array.from({length:90},(_,i)=>String(i+1)),MOTES=Object.fromEntries(NUMEROS.map(n=>[n,['uno','dos']])),
  DIBUJOS=Object.fromEntries(NUMEROS.slice(0,89).map(n=>[n,['patos','cucaracha']]));
(async()=>{const b=await chromium.launch();
const abre=async motes=>{const p=await(await b.newContext({viewport:{width:360,height:740}})).newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>ok(false,'error en la página: '+e.message));
  await p.route(/fonts\./,r=>r.abort());await p.route('**/api/**',r=>r.request().url().endsWith('/motes/papel')?r.fulfill({json:motes}):r.fulfill({json:{}}));
  // «pasos»: lo que se dice (cuando acaba) y las distracciones, en orden.
  await p.addInitScript(()=>{window.pasos=[];window.SpeechSynthesisUtterance=function(t){this.text=t};
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},cancel(){},speak(u){setTimeout(()=>u.onstart(),5);setTimeout(()=>{pasos.push(u.text);u.onend()},60)}}});
    addEventListener('DOMContentLoaded',()=>{const de=Distracciones.lanzar;Distracciones.lanzar=id=>{pasos.push('*'+id);return de(id)}});
    const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,ms===900?120:ms,...a)});
  await p.goto(U);await p.waitForSelector('#mote:not([hidden])',{state:'attached'});await p.selectOption('#ritmo','900');return p};
// Para la partida en cuanto han salido n números y se ha acabado de decir el último.
const juega=async(p,n)=>{await p.evaluate(()=>{pasos=[]});await p.click('#empezar');await p.waitForFunction(n=>pasos.filter(x=>parseInt(x)>0).length>=n,n);await p.waitForTimeout(20);
  await p.click('#parar');return p.evaluate(()=>[pasos,JSON.parse(localStorage.getItem('bingo-90'))])};
// Tras qué bolas (1.ª, 2.ª…) ha salido.
const tras=pasos=>{let n=0;const r=[];for(const x of pasos)if(parseInt(x)>0)n++;else if(x[0]==='*')r.push(n);return r};
const nueva=async p=>{await p.click('#nueva');await p.click('#nueva')};

const p=await abre({...MOTES,distracciones:DIBUJOS});ok(await p.inputValue('#distracciones')==='1'&&await p.isEnabled('#distracciones'),'de fábrica, en todas las bolas');
let[pasos,g]=await juega(p,4);const con=g.bolas.slice(0,4).map((n,i)=>n===90?0:i+1).filter(Boolean);
ok(con.every(i=>tras(pasos).includes(i))&&tras(pasos).every((n,i,a)=>!i||n>a[i-1]),'una por bola, después de la voz: '+tras(pasos));
ok(pasos.filter(x=>x[0]==='*').every(x=>x===(g.bolas[0]%2?'*cucaracha':'*patos')),'la del mote que toca');ok(await p.locator('#distraccion').count()===0,'parar la quita');
await p.evaluate(()=>{pasos=[]});await p.click('#repetir');await p.waitForFunction(()=>pasos.length);await p.waitForTimeout(200);ok(tras(await p.evaluate(()=>pasos)).length===0,'repetir el número no la repite');
await p.reload();await p.waitForTimeout(400);ok(await p.evaluate(()=>pasos.length)===0&&await p.locator('#distraccion').count()===0,'al recargar no se repite');
await nueva(p);await p.selectOption('#distracciones','3');[pasos]=await juega(p,7);g=await p.evaluate(()=>JSON.parse(localStorage.getItem('bingo-90')));
ok(tras(pasos).join()===[3,6].filter(i=>g.bolas[i-1]!==90).join(),'cada 3: tras la '+tras(pasos).join(' y la '));
await p.reload();ok(await p.inputValue('#distracciones')==='3','se recuerda');
await p.uncheck('#conmotes');ok(await p.isDisabled('#distracciones')&&await p.inputValue('#distracciones')==='0','sin motes, ninguna');await nueva(p);[pasos]=await juega(p,4);ok(!tras(pasos).length,'y no sale');
await p.reload();ok(await p.isDisabled('#distracciones'),'al recargar, tampoco');await p.check('#conmotes');ok(await p.inputValue('#distracciones')==='3','al volver a ponerlos, lo que había');
await p.selectOption('#distracciones','0');await nueva(p);[pasos]=await juega(p,4);ok(!tras(pasos).length,'ninguna: no sale');
// En medio de la partida, y cantar línea la quita.
await p.click('#empezar');await p.selectOption('#distracciones','1');await p.waitForSelector('#distraccion',{state:'attached'});ok(true,'se cambia con la partida en marcha');await p.screenshot({path:__dirname+'/capturas/papel-distraccion.png'});
await p.click('#linea');await p.waitForTimeout(150);ok(await p.locator('#distraccion').count()===0,'cantar línea la quita');
await p.click('#mal');await p.waitForSelector('#distraccion',{state:'attached'});await p.selectOption('#distracciones','0');ok(await p.locator('#distraccion').count()===0,'elegir ninguna quita la que haya');await p.click('#parar');
for(const x of[320,360,1280]){await p.setViewportSize({width:x,height:740});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cabe a '+x);{const[hay,pide]=await p.evaluate(()=>{const s=document.querySelector('#distracciones'),hay=s.offsetWidth,c=s.cloneNode(true);c.removeAttribute('id');c.style.cssText='position:absolute;width:auto;flex:none';s.parentNode.append(c);const pide=c.offsetWidth;c.remove();return[hay,pide]});ok(hay>=pide,`se lee entero lo elegido a ${x}: ${hay} de ${pide}`)}await p.screenshot({path:__dirname+`/capturas/papel-${x}.png`,fullPage:true})}
// Con el servidor de antes, que no las manda, se canta con motes y ya está.
const q=await abre(MOTES);[pasos]=await juega(q,3);ok(!tras(pasos).length&&pasos.filter(x=>parseInt(x)>0).every(x=>/¡(Uno|Dos)!$/.test(x)),'servidor sin poner al día: motes sin distracciones');
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/papel.js =====
