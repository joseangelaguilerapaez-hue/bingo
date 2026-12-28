// Hace guias/guia-del-jugador.pdf con jugador.html y las fotos de capturas.js. Uso: node guias/hacer.js
'use strict';
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:460,height:700}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/jugador.html');
await p.evaluate(puntos=>{const q=(s,r=document)=>[...r.querySelectorAll(s)];
 for(const i of q('.bola')){const n=i.textContent;i.textContent='';i.style.backgroundImage=`url(../web/pesca/${i.dataset.c}.webp)`;i.style.backgroundPosition='22.22% 0';const c=document.createElement('b');c.textContent=n;i.append(c);if(getComputedStyle(i).position==='static')i.style.position='relative'}
 for(const f of q('figure')){const n=f.dataset.foto,m=document.createElement('img');m.src=`img/${n}.png`;f.append(m);(f.dataset.n?.split(' ')??[]).forEach((k,i)=>{const[x,y,w,h]=puntos[n][k],e=document.createElement('i');e.className='n';e.textContent=i+1;e.style.left=(k==='carton'?x+w+1:Math.max(0,x-3.6))+'%';e.style.top=y+(['pescar','linea','bingo'].includes(k)?0:h/2)+'%';if(['pescar','linea','bingo'].includes(k))e.style.left=x+w/2+'%';if(k==='despiste')e.style.left=x+w+2.6+'%';f.append(e)})}
 const pag=q('.pag');pag.forEach((s,i)=>{if(!i||s.matches('.fin'))return;const pie=document.createElement('div');pie.className='pie';pie.innerHTML=`<span>Bingo Compadres · Guía del jugador</span><b>${i+1}</b>`;s.append(pie)});
 const donde=id=>pag.findIndex(s=>s.id===id)+1;
 document.getElementById('lindice').innerHTML=pag.filter(s=>s.dataset.t).map(s=>`<li><a href="#${s.id}"><span>${s.dataset.t}</span><b>${donde(s.id)}</b></a></li>`).join('');
 for(const e of q('[data-de]'))e.textContent=donde(e.dataset.de)},JSON.parse(fs.readFileSync(__dirname+'/img/puntos.json')));
await p.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())]));
// Que nada se salga de su página.
for(const s of await p.evaluate(()=>[...document.querySelectorAll('.txt')].map(t=>({id:t.parentNode.id,sobra:Math.round(t.getBoundingClientRect().bottom-Math.max(...[...t.children].map(c=>c.getBoundingClientRect().bottom)))}))))console.log(s.sobra<6?'NO CABE':'ok',s.id,s.sobra);
await p.pdf({path:__dirname+'/guia-del-jugador.pdf',preferCSSPageSize:true,printBackground:true,outline:false,tagged:true});await b.close()})().catch(e=>{console.error(e);process.exit(1)});

// ===== FIN DEL ARCHIVO guias/hacer.js =====
