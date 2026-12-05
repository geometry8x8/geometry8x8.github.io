// Local comparison of public inventory. The same decoded still is used for every surface.
// No media is uploaded, persisted, or included in a network request.
import {checkCreative} from './creative-media.mjs';
const PAGE_SIZE=4;
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function drawFit(ctx,frame,x,y,w,h,fit){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#101114';ctx.fillRect(x,y,w,h);
 const k=(fit==='cover'?Math.max:Math.min)(w/frame.w,h/frame.h),dw=frame.w*k,dh=frame.h*k;
 ctx.drawImage(frame.element,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
}
function snapshot(frame){
 if(!frame)return null;
 const k=Math.min(1,1600/Math.max(frame.w,frame.h));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(frame.w*k));canvas.height=Math.max(1,Math.round(frame.h*k));canvas.getContext('2d').drawImage(frame.element,0,0,canvas.width,canvas.height);
 return {element:canvas,w:frame.w,h:frame.h};
}
export function createCompare({dialog,buttons,tr,getSurfaces,getFrame,getMetadata,getFit,pauseVideo,onStudio,onCampaign}){
 const q=s=>dialog.querySelector(s),grid=q('#compare-grid'),fit=q('#compare-fit'),status=q('#compare-status');
 let page=0,still=null,meta=null,opener=null,leaving=false;
 const dimensions=s=>Number.isFinite(s.w)&&Number.isFinite(s.h)&&s.w>0&&s.h>0;
 const message=s=>tr(s);
 function preview(s){
  const c=element('canvas','compare-screen');const ratio=s.w/s.h,scale=Math.min(1,560/Math.max(s.w,s.h));c.width=Math.max(1,Math.round(s.w*scale));c.height=Math.max(1,Math.round(s.h*scale));c.style.aspectRatio=ratio;
  const ctx=c.getContext('2d');ctx.fillStyle='#101114';ctx.fillRect(0,0,c.width,c.height);
  if(still)drawFit(ctx,still,0,0,c.width,c.height,fit.value);
  else{ctx.fillStyle='#ef3745';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(c.width,0);ctx.lineTo(0,c.height);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold '+Math.max(8,Math.min(c.width/7,24))+'px Arial';ctx.fillText('GEOMETRY',c.width/2,c.height*.72);}
  c.setAttribute('role','img');c.setAttribute('aria-label',message('Условная модель кадра')+' · '+s.w+' × '+s.h+' px');return c;
 }
 function exportCard(s){
  if(!still||!dimensions(s))return;
  const c=document.createElement('canvas');c.width=1200;c.height=1000;
  const ctx=c.getContext('2d');ctx.fillStyle='#f4f3ef';ctx.fillRect(0,0,1200,1000);
  ctx.fillStyle='#101114';ctx.font='bold 30px Arial';ctx.fillText('GEOMETRY / CREATIVE STUDIO',56,60);ctx.fillStyle='#e83c45';ctx.fillRect(56,80,80,6);
  ctx.fillStyle='#101114';ctx.font='bold 31px Arial';ctx.fillText(s.label,56,133,1088);ctx.font='22px Arial';ctx.fillText(s.city+' · '+s.format+' · '+s.w+' × '+s.h+' px',56,171,1088);
  ctx.fillStyle='#202127';ctx.fillRect(56,200,1088,650);
  const k=Math.min(1000/s.w,590/s.h),w=s.w*k,h=s.h*k;
  drawFit(ctx,still,600-w/2,525-h/2,w,h,fit.value);
  ctx.fillStyle='#101114';ctx.font='bold 24px Arial';ctx.fillText(message('Предварительная визуализация. Не фото локации.'),56,902,1088);
  ctx.font='19px Arial';ctx.fillText(message('Условная модель кадра')+' · '+message(fit.value==='cover'?'Заполнить экран':'Вписать целиком'),56,939,1088);
  c.toBlob(blob=>{if(!blob){status.textContent=message('Не удалось сохранить изображение.');return;}const url=URL.createObjectURL(blob);const link=element('a');link.href=url;link.download='geometry-preview-'+s.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=message('Визуализация сохранена.');},'image/png');
 }
 function render(){
  const rows=getSurfaces(),pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));page=Math.min(page,pages-1);
  q('#compare-count').textContent=message('Выбранные поверхности')+' · '+rows.length;
  q('#compare-page').textContent=(page+1)+' / '+pages;
  q('#compare-prev').disabled=page===0;q('#compare-next').disabled=page>=pages-1;
  q('#compare-media').textContent=still?message(meta?.kind==='video'?'Используется один кадр видеоролика.':'Используется загруженное изображение.')+' · '+still.w+' × '+still.h+' px':message('Креатив не загружен. Показан условный образец; для экспорта загрузите свой файл в Creative Studio.');
  grid.replaceChildren();
  for(const s of rows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
   const card=element('article','compare-card'),visual=element('div','compare-visual');
   card.dataset.compareId=s.id;card.append(element('span','pill',s.city+' · '+s.format),element('h3','',s.label));
   if(dimensions(s)){visual.append(preview(s));}else visual.append(element('span','note',message('Разрешение уточняется.')));
   card.append(visual,element('strong','compare-resolution',dimensions(s)?s.w+' × '+s.h+' px':message('Разрешение уточняется.')));
   if(still&&dimensions(s)){
    const c=checkCreative(still,s,fit.value);
    card.append(element('p','note',message(c.exact?'Размер кадра совпадает.':c.sameAspect?'Пропорции совпадают; требуется масштабирование.':fit.value==='cover'?'Пропорции различаются: часть кадра будет обрезана.':'Пропорции различаются: появятся поля.')+(c.upscale?' '+message('Увеличение может снизить резкость.') : '')));
   }
   card.append(element('p','note',message('Данные о трафике уточняются.')));
   const save=element('button','btn compare-save',message('Сохранить PNG'));save.type='button';save.disabled=!still||!dimensions(s);save.addEventListener('click',()=>exportCard(s));card.append(save);grid.append(card);
  }
 }
 function refresh(){const disabled=getSurfaces().length<2;buttons.forEach(b=>b.disabled=disabled);if(dialog.open)render();}
 function open(b){
  if(getSurfaces().length<2)return;
  opener=b;leaving=false;page=0;meta=getMetadata();still=snapshot(getFrame());pauseVideo();fit.value=getFit();status.textContent='';render();dialog.showModal();q('.close').focus();
 }
 buttons.forEach(b=>b.addEventListener('click',()=>open(b)));
 q('.close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{still=null;meta=null;grid.replaceChildren();if(!leaving)opener?.focus({preventScroll:true});leaving=false;});
 q('#compare-prev').addEventListener('click',()=>{page--;render();});
 q('#compare-next').addEventListener('click',()=>{page++;render();});
 fit.addEventListener('change',render);
 q('#compare-studio').addEventListener('click',()=>{leaving=true;dialog.close();onStudio();});
 q('#compare-campaign').addEventListener('click',()=>{leaving=true;dialog.close();onCampaign();});
 return {refresh,localize(){if(dialog.open)render();}};
}
