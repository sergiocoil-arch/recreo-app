// Lo usa la puerta (index.html): baja la aplicación cifrada, la descifra con la clave y la deja guardada en el móvil.
// recreo.bin = sal (16) + número de un solo uso (12) + todo lo demás, cifrado con AES-GCM. Dentro: largo del índice (4), índice y archivos.
const VUELTAS=600000,GUIA='recreo-guia';
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
const limpia=c=>c.toLowerCase().replace(/[^a-z0-9]/g,'');
// la llave se queda en el móvil para poder abrir las versiones nuevas; el navegador no deja sacarla
const cajon=hace=>new Promise((si,no)=>{const a=indexedDB.open('recreo-llave',1);a.onupgradeneeded=()=>a.result.createObjectStore('l');a.onerror=()=>no(a.error);
 a.onsuccess=()=>{const t=a.result.transaction('l','readwrite'),r=hace(t.objectStore('l'));t.oncomplete=()=>{a.result.close();si(r.result)};t.onerror=()=>no(t.error)}});
const llaveGuardada=()=>cajon(s=>s.get('llave')).catch(()=>null);
const actual=async()=>{const r=await (await caches.open(GUIA)).match('version');return r?r.text():''};
async function haceLlave(clave,sal){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(limpia(clave)),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:VUELTAS},k,{name:'AES-GCM',length:256},false,['decrypt']);
}
async function baja(cuenta=()=>{}){
 const r=await fetch('recreo.bin',{cache:'no-store'});if(!r.ok)throw Error('red');
 const total=+r.headers.get('Content-Length')||0;
 if(!r.body||!r.body.getReader)return new Uint8Array(await r.arrayBuffer());
 const lee=r.body.getReader(),trozos=[];let n=0;
 for(;;){const{done,value}=await lee.read();if(done)break;trozos.push(value);n+=value.length;if(total)cuenta(Math.min(1,n/total))}
 const todo=new Uint8Array(n);let i=0;for(const t of trozos){todo.set(t,i);i+=t.length}
 return todo;
}
// durante un par de minutos sw.js abre lo guardado sin volver a mirar: así la puerta nunca se queda dando vueltas
const tregua=async()=>(await caches.open(GUIA)).put('tregua',new Response(String(Date.now())));
// si la clave no es la buena, decrypt falla y no se guarda nada
async function guarda(todo,llave){
 const version=hex(todo.subarray(16,28));
 const d=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:todo.subarray(16,28)},llave,todo.subarray(28)));
 const largo=new DataView(d.buffer).getUint32(0),indice=JSON.parse(new TextDecoder().decode(d.subarray(4,4+largo)));
 const antes=await actual(),c=await caches.open('recreo-'+version);let i=4+largo;
 for(const[ruta,tipo,n]of indice){await c.put(ruta,new Response(d.slice(i,i+n),{headers:{'Content-Type':tipo}}));i+=n}
 await cajon(s=>s.put(llave,'llave'));
 await (await caches.open(GUIA)).put('version',new Response(version)); // lo último: hasta aquí manda la versión de antes
 for(const k of await caches.keys())if(k.startsWith('recreo-')&&![GUIA,'recreo-'+version,'recreo-'+antes].includes(k))await caches.delete(k);
}
