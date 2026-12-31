// Imágenes de la guía del jugador, con la web de verdad y jugadores inventados.
// Uso: con pruebas/servidor_admin.py en marcha, PUERTO=8191 node guias/capturas.js
// Deja en guias/img las fotos y puntos.json: dónde está cada cosa en cada foto, en tanto por ciento.
'use strict';
const {chromium}=require('playwright'),fs=require('fs'),D=__dirname+'/img/',U=`http://localhost:${process.env.PUERTO||8191}/`;
const A=[3,0,21,0,42,0,64,0,85, 0,16,25,33,0,51,0,78,0, 9,0,0,38,47,0,66,0,90],
 B=[0,12,0,30,45,57,0,73,0, 5,0,28,0,49,0,61,0,88, 7,19,0,36,0,59,0,75,0],
 D4=[2,0,29,0,43,0,60,0,84, 0,11,0,35,0,55,65,0,87, 4,0,27,37,0,58,0,71,0],
 C=[1,0,22,0,0,53,0,70,81, 0,14,0,31,46,0,62,0,83, 8,17,0,39,0,0,69,74,0];
const SALEN=[3,21,42,16,78,12,45,5,61,19,59,1,53,31,46,17,9,38,47,66,2,29,60,14,71,8,35],MOTES={35:'el fuego',90:'el abuelo',22:'los dos patitos'};
const PARTIDA={id:9,codigo:'PAR-0009',descripcion:'sábado 21:00 · Partida 1 del día',estado:'EN_JUEGO',empieza:null,precio:'0.50',premios:{linea:'3.00',acumulado:'2.00',bingo:'15.00'},limite:60,segundos:10,despistes:{limite:3,usados:0},bolas:SALEN,motes:MOTES,distracciones:null,espera:null,pescando:0,pescas:[],segundos_pesca:0,ayuda_pesca:false,infografia_pesca:true,linea_cantada:false,vendidos:40,jugadores:9,recaudado:'20.00',al_acumulado:'0.00',cantes:[]};
const cante=(id,nombre,tipo,numero,premio,mio,x)=>({id,nombre,mio,tipo,correcto:true,bola:28,orden:28,numero,premio,acumulado:'0.00',...x});
(async()=>{fs.mkdirSync(D,{recursive:true});const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),puntos={};
 // Portada: la presentación en 3D, sin el botón.
 const portada=async()=>{const p=await b.newPage({viewport:{width:420,height:596},deviceScaleFactor:2.5});
  await p.route('**/tres/compadres.js',async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('fps<15','false').replace('fps<34&&sol','false&&sol')})});
  await p.goto(U+'jugar.html');await p.addStyleTag({content:'#presentacion button{visibility:hidden}'});await p.waitForSelector('#presentacion[data-modo="3d"]',{timeout:30000});await p.waitForTimeout(+process.env.ESPERA||20000);
  await p.screenshot({path:D+'portada.jpg',quality:88,type:'jpeg'});await p.close()};
 const p=await b.newPage({viewport:{width:360,height:740},deviceScaleFactor:3});p.on('pageerror',e=>console.log('ERR',e.message));
 let datos={};await p.addInitScript(()=>sessionStorage.setItem('presentacion','1'));
 await p.route('**/api/partida',r=>r.fulfill({json:datos}));
 await p.route('**/api/yo/movimientos*',r=>r.fulfill({json:{hay_mas:false,movimientos:[
  [4,'Premio de una partida','PAR-0009: línea','3.00',1,'12.00'],[3,'Compra de cartones','PAR-0009: 2 cartones','1.00',-1,'9.00'],[1,'Ingreso por Bizum al administrador','','10.00',1,'10.00']].map(([id,descripcion,concepto,importe,signo,saldo_posterior],i)=>({id,descripcion,concepto,importe,signo,saldo_posterior,anulado:false,fecha:`2027-01-02T${20-i}:0${i+4}:00Z`}))}}));
 // «de» y «a»: primer y último elemento que entran en la foto. «marca»: los que se numeran en la guía.
 const foto=async(n,de,a,marca={},m=10)=>{await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(450);
  const r=await p.evaluate(([de,a,marca])=>{const c=s=>{const e=typeof s==='string'?document.querySelector(s):document.querySelectorAll(s[0])[s[1]],r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height}};return{d:c(de),a:c(a),m:Object.fromEntries(Object.entries(marca).map(([k,s])=>[k,c(s)]))}},[de,a,marca]);
  const y=Math.max(0,r.d.y-m),alto=r.a.y+r.a.h+m-y;await p.screenshot({path:`${D}${n}.png`,fullPage:true,clip:{x:0,y,width:360,height:alto}});
  puntos[n]={alto:+(alto/360).toFixed(3)};for(const[k,q]of Object.entries(r.m))puntos[n][k]=[q.x/3.6,(q.y-y)/alto*100,q.w/3.6,q.h/alto*100].map(v=>+v.toFixed(1));console.log(n)};
 const pon=async(partida,x={})=>{datos={acumulado:'14.20',saldo:'9.00',precio:'0.50',pedido:null,mensajes:[],cartones:[A,B],numeros:[2371,2372,2373,2374],automaticos:[false,false],pescan:[false,false],...x,partida:partida&&{...PARTIDA,...partida}};await p.evaluate(()=>Juego.pedir('GET','/partida'));await p.waitForTimeout(300)};
 const tachados=()=>p.evaluate(()=>corregir(()=>true).length);
 datos={acumulado:'14.20',saldo:'10.00',mensajes:[],cartones:[],automaticos:[],partida:null};
 await p.goto(U+'admin.html');await p.fill('#fentrada [name=nombre]','Jefe');await p.fill('#fentrada [name=pin]','482915');await p.click('#fentrada button');await p.waitForSelector('#lista:not([hidden])');
 await p.evaluate(()=>api('POST','/usuarios',{nombre:'Ana',nombre_completo:'Ana García López',whatsapp:'600000000',pin:'730164'}).catch(()=>{}));await p.evaluate(()=>api('DELETE','/sesion'));
 await p.goto(U+'jugar.html');await p.waitForSelector('#fentrada');await p.fill('#fentrada [name=nombre]','Ana');await p.fill('#fentrada [name=pin]','730164');await foto('entrar','header','#fentrada',{usuario:'[name=nombre]',pin:'[name=pin]',boton:'#fentrada button'});
 await p.click('#fentrada button');await p.waitForSelector('#juego:not([hidden])');
 await pon({estado:'ABIERTA',empieza:154.4,bolas:[],vendidos:26,premios:null},{finalizado:false,cartones:[],automaticos:[],saldo:'10.00'});await p.click('#mas');
 await foto('comprar','.dinero','#venta',{saldo:'.dinero p',acumulado:'.dinero p+p',cuenta:'#vtitulo',cantidad:'.cantidad',boton:'#bcomprar'});
 // Con dos cartones ya comprados: finalizar la compra, y cómo queda.
 {const v={estado:'ABIERTA',empieza:131.4,bolas:[],vendidos:28,premios:null};await pon(v,{finalizado:false});await foto('finalizar','#bcomprar','#fincompra');await pon(v,{finalizado:true});await foto('finalizada','#fincompra','#fincompra')}
 await pon({bolas:[]});await foto('enjuego','#enjuego','#enjuego');
 await pon({});await tachados();await p.evaluate(()=>avisar(''));
 await foto('arriba','header','#pescando',{cuenta:'#irmicuenta',saldo:'.dinero p',acumulado:'.dinero p+p',premios:'#enjuego',bola:'#ultima',previas:'#previas',altavoz:'#altavoz',mote:'#mote',pescando:'#pescando'});
 await foto('abajo','#ayudas','#salidos',{todos:'#ayudas .marca',despiste:'#despiste',numero:['.caja>p b',0],faltan:['.faltan',0],carton:['.carton',0],solo:['.solo',1],pesco:['.pescar',1],salidos:'#salidos'});
 await foto('carton','.carton','.carton',{},4);await foto('carton2','.caja','.caja',{},4);await foto('boton','.caja','.caja',{},4);
 // Pesca Ana con el 90 y Luis con dos.
 await pon({pescando:3,pescas:[{id:1,nombre:'Ana',carton:1,numeros:[90]},{id:2,nombre:'Luis',carton:2,numeros:[22]},{id:3,nombre:'Luis',carton:3,numeros:[77]}]},{pescan:[true,false]});await p.waitForTimeout(5000);
 // Las dos de Luis, quietas donde se vean bien.
 await p.evaluate(()=>[...document.querySelectorAll('.pesca')].forEach(e=>{const n=e.querySelector('.cara b').textContent,x={22:40,77:215}[n];if(x){const c=e.cloneNode(true);c.style.transform=`translate(${x}px,${n==='22'?442:505}px)`;e.parentNode.append(c)}e.style.display='none'}));
 await p.screenshot({path:D+'pescar.png',clip:{x:0,y:215,width:360,height:425}});puntos.pescar={alto:1.181};
 await p.evaluate(()=>Pesca.limpiar());await pon({infografia_pesca:false},{pescan:[true,false]});await foto('pescando','.caja','.caja',{},4);
 // Los patos del 22, a medio cruzar.
 await pon({bolas:[...SALEN,22],infografia_pesca:false});await p.evaluate(()=>avisar(''));await p.evaluate(()=>Distracciones.lanzar('patos'));await p.waitForTimeout(+process.env.PATOS||2850);
 await p.screenshot({path:D+'patos.png',clip:{x:0,y:215,width:360,height:404}});puntos.patos={alto:1.122};await p.evaluate(()=>Distracciones.mirar(null));
 await pon({ayuda_pesca:true,infografia_pesca:false});await p.evaluate(()=>document.getAnimations().filter(a=>/avisa/.test(a.animationName)).forEach(a=>{a.pause();a.currentTime=700}));await foto('ayuda','.caja','.caja',{},4);
 const linea=[...SALEN,90];
 await pon({bolas:linea,estado:'ESPERA',infografia_pesca:false,espera:{tipo:'LINEA',quedan:8.6},cantes:[cante(1,'Ana','LINEA',90,'0.00',true)]});await foto('cantada','#espera','#espera');
 await pon({bolas:linea,estado:'ESPERA',infografia_pesca:false,espera:{tipo:'LINEA',quedan:6.6},cantes:[cante(1,'Luis','LINEA',22,'0.00',false)]});await foto('otro','#espera','#espera');
 await pon({bolas:[...linea,...Array.from({length:35},(_,i)=>i)],estado:'TERMINADA',linea_cantada:true,al_acumulado:'2.00',cantes:[cante(1,'Ana','LINEA',90,'3.00',true),cante(2,'Luis','BINGO',77,'15.00',false,{orden:63,bola:63})]},{acumulado:'16.20',saldo:'12.00'});await foto('resultado','#esperar','#resultado');
 await pon(null,{cartones:[],automaticos:[],saldo:'12.00',pedido:{cantidad:3,precio:'0.50',fallo:null},finalizado:false});await foto('proxima','#proxima','#fincompra');
 await pon({infografia_pesca:false},{automaticos:[false,true]});await foto('automatico','#ayudas','.caja:last-child',{todos:'#ayudas .marca',despiste:'#despiste',solo:['.solo',1]});
 await pon({infografia_pesca:false},{cartones:[A,B,C,D4],automaticos:[false,false,false,true],pescan:[false,false,false,false]});await tachados();await foto('cuarto',['.caja',2],['.caja',3],{},4);
 await pon(null,{cartones:[],automaticos:[],saldo:'12.00',mensajes:[{id:1,tipo:'PREGUNTA',texto:'¿Jugamos el sábado a las nueve?',opciones:[],varias:false}]});await p.waitForSelector('#mensaje[open]');{const c=await p.locator('#mensaje').boundingBox();await p.screenshot({path:D+'mensaje.png',clip:{x:0,y:c.y-24,width:360,height:c.height+48}});puntos.mensaje={alto:+((c.height+48)/360).toFixed(3)}}
 await pon(null,{cartones:[],automaticos:[],saldo:'12.00'});await p.click('#irmicuenta');await p.waitForSelector('#movimientos li');await foto('micuenta','#mctitulo','#movimientos');
 // La pantalla grande, que canta los números.
 {const c=await b.newContext({viewport:{width:1100,height:700},deviceScaleFactor:1.6}),q=await c.newPage();q.on('pageerror',e=>console.log('ERR',e.message));await q.goto(U+'admin.html');await q.fill('#fentrada [name=nombre]','Jefe');await q.fill('#fentrada [name=pin]','482915');await q.click('#fentrada button');await q.waitForSelector('#lista:not([hidden])');
 datos={acumulado:'14.20',saldo:'0.00',mensajes:[],cartones:[],automaticos:[],partida:{...PARTIDA,pescando:3,infografia_pesca:false,control:'otra',ventas:[['Ana',2],['Carmen',6],['Luis',4],['Paco',6]].map(([nombre,cartones])=>({nombre,cartones}))}};
 await q.route('**/api/partida',r=>r.fulfill({json:datos}));await q.goto(U+'control.html');await q.waitForTimeout(2500);await q.evaluate(()=>{document.querySelector('#estado').textContent='27 de 90'});await q.screenshot({path:D+'control.png',clip:{x:0,y:0,width:1100,height:662}});puntos.control={alto:.602};console.log('control')}
 await p.close();if(!process.env.SIN_PORTADA)await portada();
 fs.writeFileSync(D+'puntos.json',JSON.stringify(puntos,null,1)+'\n');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

// ===== FIN DEL ARCHIVO guias/capturas.js =====
