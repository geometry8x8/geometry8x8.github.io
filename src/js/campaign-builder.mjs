// In-memory campaign draft; no registration, storage, upload or network submission.
export function createCampaignBuilder({dialog,tr,getLanguage,getSurfaces,getCreative,onMap,onStudio}){
 const q=s=>dialog.querySelector(s),all=s=>[...dialog.querySelectorAll(s)];
 const form=q('#form'),status=q('#form-status'),start=q('#campaign-start'),end=q('#campaign-end');
 let step=0,opener=null,returning=false;
 const val=id=>q('#'+id).value.trim();
 const node=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
 const valueOrBlank=x=>x||tr('Не указано');
 function creative(){const m=getCreative();return m?m.w+' × '+m.h+' px'+(m.kind==='video'?' · '+m.duration.toFixed(2)+' s':''):tr('Не загружен');}
 function summary(){return [[tr('Задача'),valueOrBlank(val('goal'))],[tr('Город'),valueOrBlank(val('city'))],[tr('Период'),valueOrBlank([val('campaign-start'),val('campaign-end')].filter(Boolean).join(' — ')||val('period'))],[tr('Ориентир по бюджету'),valueOrBlank(val('budget'))],[tr('Выбранные поверхности'),String(getSurfaces().length)],[tr('Креатив'),creative()]];}
 function refresh(){
  const surfaces=getSurfaces(),list=q('#campaign-surfaces');list.replaceChildren(...(surfaces.length?surfaces.map(x=>node('p',x.label)):[node('p',tr('Не выбрано — возможен подбор менеджером.'))]));
  q('#campaign-summary').replaceChildren(...summary().flatMap(([k,v])=>[node('dt',k),node('dd',v)]));
 }
 function valid(){end.min=start.value;end.setCustomValidity(start.value&&end.value&&end.value<start.value?tr('Дата окончания должна быть не раньше даты начала.'):'');return !end.validationMessage;}
 function show(i,focus=false){
  if(i===2&&!valid()){i=1;end.reportValidity();}
  step=i;all('[data-campaign-panel]').forEach(p=>p.hidden=+p.dataset.campaignPanel!==step);
  all('[data-campaign-step]').forEach(b=>{if(+b.dataset.campaignStep===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  q('#campaign-back').hidden=step===0;q('#campaign-next').hidden=step===2;q('[type=submit]').hidden=step!==2;status.textContent='';refresh();
  if(focus)q('[data-campaign-step="'+step+'"]').focus();
 }
 function open(button,{goal='',step:requested=0}={}){
  opener=button;returning=false;
  const field=q('#goal');if(goal&&!field.value.includes(goal))field.value=(field.value.trim()?field.value+'\n':'')+goal;field.value=field.value.slice(0,500);
  show(requested);if(!dialog.open)dialog.showModal();q('[data-campaign-step="'+step+'"]').focus();
 }
 all('[data-campaign-step]').forEach(b=>b.addEventListener('click',()=>show(+b.dataset.campaignStep,true)));
 q('#campaign-next').addEventListener('click',()=>show(Math.min(2,step+1),true));
 q('#campaign-back').addEventListener('click',()=>show(Math.max(0,step-1),true));
 start.addEventListener('input',valid);end.addEventListener('input',valid);
 q('.close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(!returning)opener?.focus();returning=false;});
 q('#campaign-map').addEventListener('click',()=>{returning=true;dialog.close();onMap();});
 q('#campaign-studio').addEventListener('click',()=>{returning=true;dialog.close();onStudio();});
 form.addEventListener('submit',e=>{e.preventDefault();if(step!==2){show(2,true);return;}if(!valid()){show(1);end.reportValidity();return;}
  const s=[tr('ГЕОМЕТРИЯ — демонстрационный черновик'),tr('Не отправлено. Не коммерческое предложение.'),...summary().map(([k,v])=>k+': '+v),...getSurfaces().map(x=>x.label),tr('Файл не прикладывается, только характеристики.'),tr('Выбор не является бронированием. Условия и доступность подтверждает менеджер.')].join('\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',s],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='geometry-brief-'+getLanguage()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=tr('Черновик подготовлен. Данные не отправлены.');
 });
 return {open,refresh};
}
