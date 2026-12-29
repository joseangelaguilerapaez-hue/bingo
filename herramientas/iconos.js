// Los iconos de la web (pantalla de inicio, iPhone y pestaña), a partir de web/logo.webp: node herramientas/iconos.js
const{chromium}=require('playwright'),fs=require('fs'),W=__dirname+'/../web/';
const ROJO='#b3122c',LOGO='data:image/webp;base64,'+fs.readFileSync(W+'logo.webp','base64');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
// «ancho»: lo que ocupa el logotipo, de 0 a 1. «radio»: esquinas redondas. «solo»: solo los dos muñecos, sin las letras.
const saca=async(lado,ancho,{radio=0,solo=false}={})=>{const w=lado*ancho,h=w*355/480;await p.setViewportSize({width:lado,height:lado});
  await p.setContent(`<style>*{margin:0}body{width:${lado}px;height:${lado}px;}main{width:100%;height:100%;display:grid;place-items:center;border-radius:${lado*radio}px;background:${ROJO}}div{width:${w}px;height:${solo?h*.515:h}px;overflow:hidden}img{display:block;width:${w}px}</style><main><div><img src="${LOGO}"></div></main>`);
  await p.waitForFunction(()=>document.images[0].complete);return p.screenshot({omitBackground:true})};
fs.writeFileSync(W+'icono-192.png',await saca(192,.9,{radio:.18}));
fs.writeFileSync(W+'icono-512.png',await saca(512,.9,{radio:.18}));
// Android lo recorta a su gusto: todo lo importante cabe en el círculo del 80 %.
fs.writeFileSync(W+'icono-maskable-512.png',await saca(512,.63));
fs.writeFileSync(W+'apple-touch-icon.png',await saca(180,.88));
// favicon.ico: PNG dentro de un ICO.
const t=[16,32,48],f=[];for(const l of t)f.push(await saca(l,1,{radio:.18,solo:true}));
const c=Buffer.alloc(6+16*t.length);c.writeUInt16LE(1,2);c.writeUInt16LE(t.length,4);let o=c.length;
t.forEach((l,i)=>{const k=6+16*i;c[k]=c[k+1]=l;c.writeUInt16LE(1,k+4);c.writeUInt16LE(32,k+6);c.writeUInt32LE(f[i].length,k+8);c.writeUInt32LE(o,k+12);o+=f[i].length});
fs.writeFileSync(W+'favicon.ico',Buffer.concat([c,...f]));await b.close()})();
// ===== FIN DEL ARCHIVO herramientas/iconos.js =====
