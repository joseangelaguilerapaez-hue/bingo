// Hace los PDF de las guías con las fotos de capturas.js y capturas_gestion.js. Uso: node guias/hacer.js [jugador|gestor|administrador|presentacion]
'use strict';
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:460,height:700}});p.on('pageerror',e=>console.log('ERR',e.message));
for(const[html,pdf]of[['jugador','guia-del-jugador'],['gestor','guia-del-gestor'],['administrador','guia-del-administrador'],['presentacion','presentacion']].filter(([h])=>!process.argv[2]||h===process.argv[2])){
await p.goto(`file://${__dirname}/${html}.html`);
await p.evaluate(puntos=>{const q=(s,r=document)=>[...r.querySelectorAll(s)];
 for(const i of q('.bola')){const n=i.textContent;i.textContent='';i.style.backgroundImage=`url(../web/pesca/${i.dataset.c}.webp)`;i.style.backgroundPosition='22.22% 0';const c=document.createElement('b');c.textContent=n;i.append(c);if(getComputedStyle(i).position==='static')i.style.position='relative'}
 for(const f of q('figure')){const n=f.dataset.foto,m=document.createElement('img');m.src=`img/${n}.png`;f.append(m);(f.dataset.n?.split(' ')??[]).forEach((k,i)=>{const[x,y,w,h]=puntos[n][k],e=document.createElement('i');e.className='n';e.textContent=i+1;e.style.left=(k==='pesco'?x+w+1.6:k==='carton'?x+w/2:Math.max(0,x-3.6))+'%';e.style.top=y+(h/2)+'%';if(k==='despiste')e.style.left=x+w+2.6+'%';if(/^[tb]_/.test(k)){e.style.left=x+w/2+'%';e.style.top=(k[0]==='t'?y:y+h)+'%'}f.append(e)})}
 const pag=q('.pag');pag.forEach((s,i)=>{if(!i||s.matches('.fin'))return;const pie=document.createElement('div');pie.className='pie';pie.innerHTML=`<span>${document.body.dataset.pie}</span><b>${i+1}</b>`;s.append(pie)});
 const donde=id=>pag.findIndex(s=>s.id===id)+1;
 if(document.getElementById('lindice'))document.getElementById('lindice').innerHTML=pag.filter(s=>s.dataset.t).map(s=>`<li><a href="#${s.id}"><span>${s.dataset.t}</span><b>${donde(s.id)}</b></a></li>`).join('');
 for(const e of q('[data-de]'))e.textContent=donde(e.dataset.de)},{...JSON.parse(fs.readFileSync(__dirname+'/img/puntos.json')),...JSON.parse(fs.readFileSync(__dirname+'/img/puntos_gestion.json'))});
await p.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())]));
// Que nada se salga de su página.
for(const s of await p.evaluate(()=>[...document.querySelectorAll('.txt')].map(t=>({id:t.parentNode.id,pres:!!t.closest('.pres'),sobra:Math.round(t.getBoundingClientRect().bottom-parseFloat(getComputedStyle(t).paddingBottom)-Math.max(...[...t.children].map(c=>c.getBoundingClientRect().bottom)))}))))console.log(s.sobra<(s.pres?0:6)?'NO CABE':'ok',s.id,s.sobra);
await p.pdf({path:`${__dirname}/${pdf}.pdf`,preferCSSPageSize:true,printBackground:true,outline:false,tagged:true})}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});

// ===== FIN DEL ARCHIVO guias/hacer.js =====
