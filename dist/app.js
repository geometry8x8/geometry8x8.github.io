"use strict";
const points = [
  {id:"KP03-1",name:"ул. Жайыл Баатыра, «Мурас Юнайтед»",side:"Северо-западная сторона, 1",format:"Стела «Лого Плюс»",pic:"zhaiyl-muras"},
  {id:"KP03-2",name:"ул. Жайыл Баатыра / ул. Чортекова",side:"Юго-западная сторона",format:"Стела «Лого Плюс»",pic:"zhaiyl-chortekova-sw"},
  {id:"KP03-3",name:"ул. Жайыл Баатыра / ул. Чортекова",side:"Юго-восточная сторона",format:"Стела «Лого Плюс»",pic:"zhaiyl-chortekova-se"},
  {id:"KP07-1",name:"ул. Байтик Баатыра / ул. Суёркулова",side:"Юго-восточная сторона",format:"Стела «Лого Плюс»",pic:"baitik-suier"},
  {id:"KP07-3",name:"пр. Чуй / ул. Ж. Турусбекова",side:"Юго-западная сторона",format:"Стела «Лого Плюс»",pic:"chui-turus"},
  {id:"KP09-1",name:"ул. Гагарина / ул. Асаналиева",side:"Северо-западная сторона",format:"Цифровая стела",pic:"gagarina-asan"},
  {id:"KP09-2",name:"ул. Гагарина / ул. Севастопольская",side:"Северо-восточная сторона",format:"Цифровая стела",pic:"gagarina-sevas"},
  {id:"KP09-3",name:"Рынок Орто-Сай",side:"Горизонтальный экран",format:"Экран на крыше",pic:"orto-sai"},
  {id:"KP10-1",name:"Рынок Дордой, «Оберон»",side:"Горизонтальный экран",format:"Экран на крыше",pic:"dordoi-oberon"}
];
const $ = id => document.getElementById(id);
const storage = "gmtr-kp-selection-v1";
let saved = [];
try { const value = JSON.parse(localStorage.getItem(storage)); if(Array.isArray(value)) saved=value; } catch {}
const inventoryPoints=[];
const allBriefPoints=()=>[...inventoryPoints,...points];
const countMap=()=>[...selected].filter(id=>id.startsWith("MAP-")).length;
const countExamples=()=>[...selected].filter(id=>id.startsWith("KP")).length;
const selectionSummary=()=>countMap()+" поверхностей · "+countExamples()+" пожеланий";
const selected = new Set(saved.filter(id=>(typeof id==="string"&&/^MAP-[0-9a-f]{16}$/.test(id))||points.some(p=>p.id===id)));

const norm = v => v.toLocaleLowerCase("ru").replace(/ё/g,"е").trim();
function filtered() {
  const q=norm($("search").value);
  return points.filter(p=>(!$("format").value||p.format===$("format").value)&&(!q||norm([p.id,p.name,p.side,p.format].join(" ")).includes(q)));
}
function el(tag, cls, value) { const e=document.createElement(tag); if(cls)e.className=cls; if(value!==undefined)e.textContent=value; return e; }
function btn(cls,value,action,attrs={}) { const b=el("button",cls,value); b.type="button"; for(const [k,v] of Object.entries(attrs)) b.setAttribute(k,v); b.addEventListener("click",action); return b; }
function focusBy(id) { const n=$(id); if(n)n.focus({preventScroll:true}); }
function toggle(id,source) {
  selected.has(id)?selected.delete(id):selected.add(id);
  try{localStorage.setItem(storage,JSON.stringify([...selected]));}catch{}
  render();
  if(source==="toggle")focusBy("toggle-"+id);
  if(source==="remove")($("brief-selection").querySelector("button")||$("company")).focus();
  document.dispatchEvent(new Event("geometry-selection"));
}
function render() {
  const items=filtered(), list=$("listing");
  list.replaceChildren();
  $("result").textContent="Показано: "+items.length+" из "+points.length+" поверхностей в выборке";
  if(!items.length) list.append(el("p","empty","Ничего не найдено. Измените запрос или фильтр."),btn("button outline","Сбросить фильтры",()=>{["search","format"].forEach(k=>$(k).value="");render();focusBy("search");}));
  for(const p of items){
    const chosen=selected.has(p.id),row=el("article","entry live-entry");
    const img=el("img","address-photo");img.src="./photos/"+p.pic+".webp";img.alt="";img.loading="lazy";img.decoding="async";img.width=400;img.height=270;
    const desc=el("div","address-desc");desc.append(el("small","format-tag",p.format),el("h3","entry-title",p.name),el("small","",p.side));
    row.append(img,desc,btn("button outline toggle",chosen?"Отмечено":"Хочу такой вариант",()=>toggle(p.id,"toggle"),{"aria-label":(chosen?"Убрать пожелание: ":"Отметить пожелание: ")+p.name+" · "+p.side,"aria-pressed":String(chosen),id:"toggle-"+p.id}));list.append(row);
  }
  document.querySelectorAll(".pick-count").forEach(n=>n.textContent=selected.size);
  $("selection-text").textContent=selected.size?selectionSummary():"У вас пока нет выбранных поверхностей";
  const box=$("brief-selection");box.replaceChildren();
  box.append(el("strong","",selected.size?selectionSummary():"Поверхности не выбраны. Описание можно подготовить без адресов."));
  if(selected.size){
    const ul=el("ul");
    for(const p of allBriefPoints().filter(p=>selected.has(p.id))){
      const li=el("li");li.append(el("span","",(p.id.startsWith("KP")?"Пожелание: ":"Поверхность: ")+p.name+" · "+p.side),btn("","Убрать",()=>toggle(p.id,"remove"),{"aria-label":"Убрать: "+p.name}));ul.append(li);
    }
    box.append(ul);
  }
}
["search","format"].forEach(id=>$(id).addEventListener(id==="search"?"input":"change",render));
document.querySelectorAll(".format-link").forEach(b=>b.addEventListener("click",()=>{
  $("search").value="";$("format").value=b.dataset.format;render();
  $("network").scrollIntoView();focusBy("format");
}));
let opener;
document.querySelectorAll(".brief-open").forEach(b=>b.addEventListener("click",()=>{
  opener=b;$("feedback").textContent="";$("brief").showModal();focusBy("close");
}));
document.querySelectorAll(".goal-open").forEach(b=>b.addEventListener("click",()=>{opener=b;const n=$("notes");if(!n.value.trim())n.value=b.dataset.goal;else if(!n.value.includes(b.dataset.goal)){const v=n.value+"\n"+b.dataset.goal;if(v.length<=600)n.value=v;}$("feedback").textContent="";$("brief").showModal();focusBy("close");}));
$("close").addEventListener("click",()=>$("brief").close());
$("brief").addEventListener("close",()=>opener?.focus({preventScroll:true}));
const form=$("brief-form");
function validateDates(){const a=$("start").value,b=$("end").value;$("end").min=a;$("end").setCustomValidity(a&&b&&b<a?"Окончание не может быть раньше начала.":"");}
["start","end"].forEach(id=>$(id).addEventListener("input",validateDates));
function briefText(){
  validateDates();if(!form.reportValidity())return null;
  const date=id=>$(id).value?$(id).value.split("-").reverse().join("."):"не указано";
  const describe=p=>p.name+" · "+p.side+" · "+p.format+" · "+p.id;
  const selection=inventoryPoints.filter(p=>selected.has(p.id)).map(describe).join("\n");
  const examples=points.filter(p=>selected.has(p.id)).map(describe).join("\n");
  return ["ГЕОМЕТРИЯ | Черновик заявки на размещение","Демонстрационная версия. Поверхности по данным реестра или КП; доступность и стоимость не подтверждены. Заявка не отправлена.","","Компания или проект: "+($("company").value.trim()||"не указано"),"Город: "+($("city").value.trim()||"не указан"),"Начало: "+date("start"),"Окончание: "+date("end"),"","Бюджет: "+($("budget").value.trim()||"не указан"),"","Поверхности из реестра:",selection||"Без выбранных поверхностей","","Пожелания из фотогалереи (не суммируются с поверхностями):",examples||"Нет","","Цель и пожелания:",$("notes").value.trim()||"не указано"].join("\n");
}
form.addEventListener("submit",e=>{
  e.preventDefault();const v=briefText();if(v===null)return;
  const url=URL.createObjectURL(new Blob(["\ufeff",v],{type:"text/plain;charset=utf-8"}));const a=el("a");a.href=url;a.download="geometry-brief.txt";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);$("feedback").textContent="Файл с описанием подготовлен.";
});
$("copy").addEventListener("click",async ()=>{
  const v=briefText();if(v===null)return;
  try{await navigator.clipboard.writeText(v);$("feedback").textContent="Описание скопировано.";}
  catch{$("feedback").textContent="Браузер запретил копирование. Скачайте описание файлом.";}
});
render();

const track=$("format-track"),cards=[...track.children],prev=$("format-prev"),next=$("format-next");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
let position=1,frame=0,pointer=null;
const ideal=card=>card.offsetLeft+card.offsetWidth/2-track.clientWidth/2;
function settle(index,immediate=false){
  const card=cards[Math.max(0,Math.min(index,cards.length-1))];
  track.scrollTo({left:ideal(card),behavior:immediate||motion.matches?"instant":"smooth"});
}
function paint(){
  frame=0;
  const view=track.scrollLeft+track.clientWidth/2;
  let smallest=Infinity,pos=0;
  cards.forEach((card,i)=>{
    const distance=(card.offsetLeft+card.offsetWidth/2-view)/card.offsetWidth;
    if(Math.abs(distance)<smallest){smallest=Math.abs(distance);pos=i;}
    const angle=Math.max(-1,Math.min(1,distance));
    card.style.setProperty("--yaw",motion.matches?"0deg":(-angle*25).toFixed(2)+"deg");
    card.style.setProperty("--size",motion.matches?"1":(1-Math.abs(angle)*.075).toFixed(3));
  });
  position=pos;
  prev.setAttribute("aria-disabled",String(position===0));
  next.setAttribute("aria-disabled",String(position===cards.length-1));
  const label=(position+1)+" / "+cards.length;
  if($("format-position").textContent!==label)$("format-position").textContent=label;
}
function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
function step(delta){const target=position+delta;if(target>=0&&target<cards.length)settle(target);}
prev.addEventListener("click",()=>step(-1));next.addEventListener("click",()=>step(1));
track.addEventListener("scroll",schedule,{passive:true});
track.addEventListener("keydown",e=>{
  if(e.target!==track)return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowLeft"?-1:1);}
});
track.addEventListener("pointerdown",e=>{
  if(e.pointerType!=="mouse"||e.button!==0||e.target.closest("button,a,input,select"))return;
  pointer={id:e.pointerId,x:e.clientX,scroll:track.scrollLeft,moved:false,position};
  track.setPointerCapture(e.pointerId);
});
track.addEventListener("pointermove",e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  const distance=e.clientX-pointer.x;
  if(!pointer.moved&&Math.abs(distance)<6)return;
  pointer.moved=true;track.classList.add("dragging");
  track.scrollLeft=pointer.scroll-distance;
});
function endDrag(e){
  if(!pointer||e.pointerId!==pointer.id)return;
  const drag=pointer;pointer=null;track.classList.remove("dragging");
  if(!drag.moved)return;
  const distance=e.clientX-drag.x;
  paint();
  if(e.type==="pointerup"&&position===drag.position&&Math.abs(distance)>30)settle(drag.position+(distance<0?1:-1));
  else settle(position);
}
for(const event of ["pointerup","pointercancel","lostpointercapture"])track.addEventListener(event,endDrag);
let oldWidth=0;
function layoutFormats(){
  const width=track.clientWidth;
  if(!width||width===oldWidth||pointer)return;
  oldWidth=width;
  const cardWidth=width<700?Math.round(width*.79):Math.min(470,Math.round(width*.44));
  track.style.setProperty("--card-width",cardWidth+"px");
  track.style.setProperty("--inset",Math.round((width-cardWidth)/2)+"px");
  settle(position,true);schedule();
}
new ResizeObserver(layoutFormats).observe(track);
motion.addEventListener("change",schedule);
layoutFormats();
