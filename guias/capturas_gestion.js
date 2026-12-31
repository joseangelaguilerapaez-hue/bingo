// Imágenes de las guías del gestor y del administrador, con la web de verdad y gente inventada.
// Uso: con pruebas/servidor_admin.py en marcha y una base recién creada, PUERTO=8191 node guias/capturas_gestion.js
// Deja en guias/img las fotos (g-… y a-…) y puntos_gestion.json, como capturas.js.
'use strict';
const {chromium}=require('playwright'),fs=require('fs'),D=__dirname+'/img/',U=`http://localhost:${process.env.PUERTO||8191}/`;
const SALEN=[3,21,42,16,78,12,45,5,61,19,59,1,53,31,46,17,9,38,47,66,2,29,60,14,71,8,35],MOTES={35:'el fuego',90:'el abuelo'};
const VENTAS=[['Ana',2],['Carmen',3],['Luis',4],['Paco',6]].map(([nombre,cartones])=>({nombre,cartones}));
const PARTIDA={id:9,codigo:'PAR-0009',descripcion:'02/01/2027 21:00 · Partida 1 del día',estado:'EN_JUEGO',empieza:null,precio:'0.50',premios:{linea:'3.00',acumulado:'2.00',bingo:'15.00'},limite:60,segundos:10,despistes:{limite:3,usados:0},bolas:SALEN,motes:MOTES,distracciones:null,cada_distracciones:1,espera:null,pescando:0,pescas:[],segundos_pesca:0,ayuda_pesca:true,infografia_pesca:false,linea_cantada:false,vendidos:40,jugadores:9,recaudado:'20.00',al_acumulado:'0.00',control:'otra',ventas:VENTAS,cantes:[]};
const compra=(...x)=>x.map(([nombre,cartones,compra])=>({nombre,cartones,compra}));
(async()=>{const b=await chromium.launch(),puntos={},p=await b.newPage({viewport:{width:360,height:1000},deviceScaleFactor:3});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>sessionStorage.setItem('presentacion','1'));let datos=null;
 await p.route('**/api/partida',r=>datos?r.fulfill({json:datos}):r.continue());
 const foto=async(n,de,a=de,marca={},m=8)=>{await p.evaluate(()=>{scrollTo(0,0);document.activeElement?.blur()});await p.waitForTimeout(350);
  const r=await p.evaluate(([de,a,marca])=>{const c=s=>{const e=typeof s==='string'?document.querySelector(s):document.querySelectorAll(s[0])[s[1]],r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height}};return{d:c(de),a:c(a),m:Object.fromEntries(Object.entries(marca).map(([k,s])=>[k,c(s)]))}},[de,a,marca]);
  const y=Math.max(0,r.d.y-m),alto=r.a.y+r.a.h+m-y;await p.screenshot({path:`${D}${n}.png`,fullPage:true,clip:{x:0,y,width:360,height:alto}});
  puntos[n]={alto:+(alto/360).toFixed(3)};for(const[k,q]of Object.entries(r.m))puntos[n][k]=[q.x/3.6,(q.y-y)/alto*100,q.w/3.6,q.h/alto*100].map(v=>+v.toFixed(1));console.log(n)};
 const dialogo=async(n,s='#ventana')=>{await p.evaluate(()=>document.activeElement?.blur());await p.waitForTimeout(350);const c=await p.locator(s).boundingBox();await p.screenshot({path:`${D}${n}.png`,clip:{x:0,y:c.y-10,width:360,height:c.height+20}});puntos[n]={alto:+((c.height+20)/360).toFixed(3)};console.log(n)};
 const entrar=async(nombre,pin)=>{await p.fill('#fentrada [name=nombre]',nombre);await p.fill('#fentrada [name=pin]',pin);await p.click('#fentrada button')};
 const ficha=async q=>{await p.click(`#usuarios button:has-text("${q}")`);await p.waitForSelector('#ficha:not([hidden])')},lista=async()=>{await p.click('#volver');await p.waitForSelector('#lista:not([hidden])')};

 // Administración
 await p.goto(U+'admin.html');await entrar('Jefe','482915');await p.waitForSelector('#lista:not([hidden])');
 await p.evaluate(async()=>{const mas={};for(const[nombre,nombre_completo,n,gestor]of[['Ana','Ana García López',1],['Carmen','Carmen Ruiz Vega',2,true],['Luis','Luis Moreno Gil',3],['Paco','Paco Torres Sanz',4]]){
   const u=await api('POST','/usuarios',{nombre,nombre_completo,whatsapp:'60000000'+n,pin:'73016'+n,gestor_juego:!!gestor});mas[nombre]=u.id}
  const c=()=>crypto.randomUUID();for(const[n,importe]of[['Ana','10'],['Carmen','15'],['Luis','20'],['Paco','5']])await api('POST',`/usuarios/${mas[n]}/bizum`,{clave:c(),importe,concepto:''});
  await api('POST',`/usuarios/${mas.Luis}/retirada`,{clave:c(),importe:'8',concepto:'Se lo doy en mano'})});
 await p.reload();await p.waitForSelector('#lista:not([hidden])');
 await foto('a-lista','#ltitulo','#usuarios');await foto('a-total','.total','#reparto');
 await p.click('#nuevo');await p.fill('#ventana [name=nombre]','Rosa');await p.fill('#ventana [name=nombre_completo]','Rosa Díaz Mora');await p.fill('#ventana [name=whatsapp]','600 000 005');await p.fill('#ventana [name=pin]','480517');await dialogo('a-nuevo');await p.click('#vno');
 await ficha('Luis');await foto('a-ficha','#ficha .tarjeta');await foto('a-movimientos','#movimientos');
 await p.click('#ingresar');await p.fill('#ventana [name=importe]','10');await dialogo('a-bizum');await p.click('#vno');
 await p.click('#retirar');await dialogo('a-retirar');await p.click('#vno');
 await p.click('#nombrar');await p.waitForSelector('#ventana[open]');await dialogo('a-tesorero');await p.click('#vno');
 await p.click('#editar');await p.evaluate(()=>{for(const l of document.querySelectorAll('#vcampos label:not(.marca)'))l.remove()});await dialogo('a-casillas');await p.click('#vno');
 await lista();await p.click('#irmensajes');await p.waitForSelector('#mensajeria:not([hidden])');await p.click('#escribir');await p.waitForSelector('#redactar:not([hidden])');
 await p.selectOption('#fnuevo [name=tipo]','ENCUESTA');await p.fill('#fnuevo [name=texto]','¿Qué día jugamos esta semana?');await p.fill('#fnuevo [name=opciones]','Viernes\nSábado\nDomingo');await foto('a-mensaje','#fnuevo');
 await p.evaluate(()=>{const h=new Date('2027-01-02T18:05:00Z'),f=n=>new Date(+h+n*6e5).toISOString();
  ensenar({id:1,tipo:'ENCUESTA',enviado:f(0),autor:'Jefe',varias:false,texto:'¿Qué día jugamos esta semana?',hechos:3,faltan:1,destinatarios:4,cerrado:null,comunicado:false,recuento:[{texto:'Viernes',nombres:['Luis']},{texto:'Sábado',nombres:['Ana','Carmen']},{texto:'Domingo',nombres:[]}],
   personas:[['Ana','Sábado'],['Carmen','Sábado'],['Luis','Viernes'],['Paco']].map(([nombre,r],i)=>({nombre,respondido:r?f(i+1):null,respuesta:r?[r]:[],leido:null,activo:true,falta:!r,whatsapp:r?null:'+34600000004'}))})});
 await foto('a-enviado','#enviado .tarjeta');await foto('a-personas','#personas');
 await p.click('#enviado .amensajes');await p.click('#mensajeria .alista');await p.click('#irmotes');await p.waitForSelector('#losmotes li');await p.evaluate(()=>avisar(''));
 await p.fill('#buscarmote','22');await p.waitForTimeout(200);await foto('a-motes','#losmotes','#losmotes',{t_nombre:'#losmotes .nombre',t_mic:'#losmotes .mic',t_oir:'#losmotes .oir',b_dibujo:'#losmotes select',b_ojo:'#losmotes .ver',b_mas:'#losmotes .mas'},16);
 await p.click('#losmotes .mic');await p.waitForSelector('#grabadora[open]');await dialogo('a-grabar','#grabadora');await p.click('#gcerrar');
 await p.evaluate(()=>api('DELETE','/sesion'));

 // El gestor, en la pantalla de control y en la de juego
 const pon=async(partida,x={})=>{datos={acumulado:'14.20',saldo:'9.00',precio:'0.50',pedido:null,mensajes:[],cartones:[],numeros:[],automaticos:[],pescan:[],...x,partida:partida&&{...PARTIDA,...partida}};await p.evaluate(()=>Juego.pedir('GET','/partida'));await p.waitForTimeout(300)};
 datos={acumulado:'14.20',saldo:'9.00',precio:'0.50',mensajes:[],cartones:[],automaticos:[],partida:null,finalizado:false,compradores:[]};
 await p.goto(U+'jugar.html');await p.waitForSelector('#fentrada');await entrar('Carmen','730162');await p.waitForSelector('#juego:not([hidden])');await p.waitForTimeout(800);
 await foto('g-ir','#mando');
 await p.goto(U+'control.html');await p.waitForSelector('#mesa:not([hidden])');await p.waitForTimeout(700);
 await foto('g-reglas','#reglas h2','.campos',{},12);await foto('g-casillas','#reglas .marca','#reglas .principal',{},12);await foto('g-ajustes','.ajustes');
 await pon(null,{compradores:compra(['Ana',2,'FINALIZADA'],['Luis',4,'COMPRANDO'])});await foto('g-pedidos','#pedidos');
 const v={estado:'ABIERTA',bolas:[],premios:null,infografia_pesca:true,empieza:95.4,vendidos:12,jugadores:3,recaudado:'6.00'};
 await pon(v,{compradores:compra(['Ana',2,'FINALIZADA'],['Luis',4,'COMPRANDO'],['Paco',6,'FINALIZADA'],['Rosa',0,'FINALIZADA'])});await foto('g-comprando','#compras');await foto('g-venta','#venta');
 await p.evaluate(()=>{document.querySelector('#quien').open=true});await foto('g-quien','#quien');await p.evaluate(()=>{document.querySelector('#quien').open=false});
 await pon({...v,vendidos:40,jugadores:9,recaudado:'20.00'},{compradores:compra(['Ana',2,'FINALIZADA'],['Luis',4,'FINALIZADA'],['Paco',6,'FINALIZADA'])});await foto('g-listas','#compras');
 await pon({...v,estado:'REPARTO',empieza:null,vendidos:40,jugadores:9,recaudado:'20.00',propuesta:{linea:'3.00',acumulado:'2.00'}});await foto('g-reparto','#reparto');
 await pon({estado:'PARADA'});await foto('g-tirada','#enjuego','#tirada');
 await pon({estado:'ESPERA',bolas:[...SALEN,90],espera:{tipo:'LINEA',quedan:6.6},cantes:[{id:1,nombre:'Ana',mio:false,tipo:'LINEA',correcto:true,bola:28,orden:28,numero:90,premio:'0.00',acumulado:'0.00'}]});await foto('g-espera','#espera');
 const A=[3,0,21,0,42,0,64,0,85,0,16,25,33,0,51,0,78,0,9,0,0,38,47,0,66,0,90];
 await p.goto(U+'jugar.html');await p.waitForSelector('#juego:not([hidden])');await pon({estado:'PARADA',ayuda_pesca:false},{cartones:[A],numeros:[2371],automaticos:[false],pescan:[false]});await p.waitForTimeout(500);
 await foto('g-movil','.bolas');await foto('g-mando','#cestado','.fila:has(#repetir)');
 datos=null;await p.goto(U+'papel.html');await p.waitForTimeout(700);
 await p.evaluate(()=>{const n=x=>document.querySelector(x);n('#numero').textContent='22';n('#cuenta').textContent='6 de 90';n('#aviso').textContent='Cantando números';n('#mote').textContent='los dos patitos';n('#mote').hidden=false;n('#previas').innerHTML=[8,71,14,60,29].map(x=>`<li>${x}</li>`).join('');for(const q of['#parar','#linea','#bingo'])n(q).disabled=false;n('#empezar').disabled=true});await foto('g-papel','.salida','.ajustes');
 fs.writeFileSync(D+'puntos_gestion.json',JSON.stringify(puntos,null,1)+'\n');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

// ===== FIN DEL ARCHIVO guias/capturas_gestion.js =====
