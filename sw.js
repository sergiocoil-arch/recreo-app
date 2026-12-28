// Sirve la aplicación ya descifrada, que está guardada en el móvil: funciona sin internet.
// Al abrirla mira si hay versión nueva, la baja por detrás y entra la próxima vez.
importScripts('abre.js');
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
let mirando=null;
async function mira(){
 const r=await fetch('version.txt',{cache:'no-store'});if(!r.ok)return;
 const hay=await actual();if(!hay||(await r.text()).trim()===hay)return;
 const llave=await llaveGuardada();if(llave)await guarda(await baja(),llave);
}
async function da(peticion){
 if(peticion.mode==='navigate'){
  const v=await actual(),r=v&&await (await caches.open('recreo-'+v)).match('./');
  return r||fetch(peticion);
 }
 return await caches.match(peticion,{ignoreSearch:true})||fetch(peticion);
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(da(e.request));
 if(e.request.mode==='navigate')e.waitUntil(mirando=mirando||mira().catch(()=>{}).finally(()=>{mirando=null}));
});
