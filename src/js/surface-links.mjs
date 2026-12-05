// Durable navigation contract for approved public surface IDs. No tracking or third-party QR service.
export function buildSurfaceUrl(base,id){
 const url=new URL(base);url.search='';url.hash='surface='+encodeURIComponent(id);return url.href;
}
export function readSurfaceId(hash){
 if(!hash.startsWith('#surface='))return null;
 try{const value=decodeURIComponent(hash.slice(9));return /^[A-Za-z0-9_-]{1,128}$/.test(value)?value:'';}catch{return '';}
}
export function createSurfaceLinks({tr,rows,select,clear,scroll,status,detail}){
 let message='';
 function localize(){status.textContent=message?tr(message):'';status.hidden=!message;}
 function openFromHash(){
  const id=readSurfaceId(location.hash);message='';
  if(id===null){localize();return false;}
  const surface=rows().find(x=>x.id===id&&!x.temporary);
  if(surface)select(surface);else{clear();message='Поверхность по ссылке недоступна. Выберите другую в каталоге.';}
  localize();requestAnimationFrame(scroll);return Boolean(surface);
 }
 function reveal(surface){
  if(surface.temporary)return;
  const panel=detail.querySelector('#surface-share-panel'),button=detail.querySelector('#surface-share');
  if(!panel||!button)return;
  panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden){const input=panel.querySelector('input');input.focus({preventScroll:true});input.select();}
 }
 async function copy(input){
  const result=detail.querySelector('#surface-copy-status');if(!result)return;
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(input.value);result.textContent=tr('Ссылка скопирована.');}
  catch{input.focus({preventScroll:true});input.select();result.textContent=tr('Ссылка выделена. Скопируйте её вручную.');}
 }
 return {openFromHash,reveal,copy,localize};
}
