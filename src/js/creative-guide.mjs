// Groups are geometry only; codec, display zones and playback rules remain unverified.
export function groupFrameSizes(rows){
 const groups=new Map();let unknown=0;
 for(const r of rows){
  if(!Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<=0||r.h<=0){unknown++;continue;}
  const key=r.w+' × '+r.h;
  if(!groups.has(key))groups.set(key,{w:r.w,h:r.h,count:0});
  groups.get(key).count++;
 }
 return {groups:[...groups.values()].sort((a,b)=>b.count-a.count||a.w-b.w||a.h-b.h),unknown};
}
export function renderCreativeGuide(host,rows,tr){
 const make=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 host.replaceChildren();
 if(!rows.length){host.append(make('p',tr('Выберите поверхности на карте, чтобы увидеть размеры кадров.'),'note'));return;}
 const {groups,unknown}=groupFrameSizes(rows),list=make('dl','','guide-dimensions');
 for(const g of groups)list.append(make('dt',g.w+' × '+g.h+' px'),make('dd',tr('Поверхности')+' · '+g.count));
 if(unknown)list.append(make('dt',tr('Поверхности с уточняемым разрешением')),make('dd',String(unknown)));
 host.append(list);
}
