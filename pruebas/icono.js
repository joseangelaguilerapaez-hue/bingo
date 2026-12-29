// El manifest y los iconos cargan en todas las páginas, sin sesión, y Chrome la da por instalable. Lo lanza probar.sh.
const{chromium}=require('playwright');const ok=(c,t)=>{console.log((c?'ok   ':'FALLO ')+t);if(!c)process.exitCode=1};
const U=(process.env.URL_WEB||'http://127.0.0.1:8190')+'/',PNG={'icono-192.png':192,'icono-512.png':512,'icono-maskable-512.png':512,'apple-touch-icon.png':180};
(async()=>{const b=await chromium.launch();
for(const n of['jugar','admin','control','papel']){const c=await b.newContext(),p=await c.newPage(),s=await c.newCDPSession(p);await p.route(/fonts\.googleapis/,r=>r.abort());await p.goto(U+n+'.html',{waitUntil:'domcontentloaded'});
  const m=await s.send('Page.getAppManifest'),d=JSON.parse(m.data||'{}'),e=(await s.send('Page.getInstallabilityErrors')).installabilityErrors.map(x=>x.errorId).filter(x=>x!=='in-incognito');
  ok(!m.errors.length&&d.short_name==='Bingo'&&d.id==='/'&&d.start_url==='/'&&d.scope==='/'&&d.display==='standalone',n+': manifest');ok(!e.length,n+': instalable '+e.join());
  // Desde fuera de la página: Playwright no deja pedir el favicon dentro.
  const f=await p.evaluate(()=>[...document.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon],link[rel=manifest]')].map(l=>l.href)),r=[];for(const u of f)r.push((await c.request.get(u,{maxRedirects:0})).status());
  ok(r.join()==='200,200,200,200',n+': los cuatro enlaces cargan '+r);
  if(n==='jugar')for(const[f,l]of Object.entries(PNG)){const t=await p.evaluate(async f=>{const i=await createImageBitmap(await(await fetch(f,{credentials:'omit'})).blob());return i.width+'x'+i.height},f);ok(t===`${l}x${l}`,`${f}: ${t}`)}
  await c.close()}
await b.close()})().catch(e=>{console.log('ROTO',e.message);process.exit(1)});
// ===== FIN DEL ARCHIVO pruebas/icono.js =====
