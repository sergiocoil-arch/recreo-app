// Sirve la aplicación ya descifrada, que está guardada en el móvil: funciona sin internet.
// Al abrirla mira si hay versión nueva. Si la hay, en vez de la guardada enseña la puerta (index.html), que la baja a la vista
// y la deja puesta. Antes se bajaba aquí, por detrás, y en el iPhone no llegaba a entrar.
const GUIA='recreo-guia',ESPERA=3000,TREGUA=120000,ESTE='2'; // ESTE: el mismo que apunta la puerta
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 // la primera vez que este archivo sustituye al de antes, la página abierta es la vieja: se vuelve a abrir y entra la nueva
 if(await apunte('sw')===ESTE)return;
 await (await caches.open(GUIA)).put('sw',new Response(ESTE));
 for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})().catch(()=>{})));
const apunte=async q=>{const r=await (await caches.open(GUIA)).match(q);return r?r.text():''};
async function hayNueva(){
 const v=await apunte('version');if(!v)return false;
 if(Date.now()-(+await apunte('tregua')||0)<TREGUA)return false; // la puerta acaba de intentarlo: ahora toca jugar
 const corta=new AbortController,reloj=setTimeout(()=>corta.abort(),ESPERA);
 try{const r=await fetch('version.txt',{cache:'no-store',signal:corta.signal});const t=r.ok?(await r.text()).trim():'';return/^[0-9a-f]{24}$/.test(t)&&t!==v}
 catch{return false}finally{clearTimeout(reloj)}
}
async function da(peticion){
 if(peticion.mode==='navigate'){
  const v=await apunte('version'),r=v&&await (await caches.open('recreo-'+v)).match('./');
  if(!r)return fetch(peticion);
  if(await hayNueva())try{const p=await fetch('./',{cache:'no-store'});if(p.ok)return p}catch{}
  return r;
 }
 return await caches.match(peticion,{ignoreSearch:true})||fetch(peticion);
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(da(e.request));
});
