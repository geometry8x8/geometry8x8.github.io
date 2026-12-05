import {initSmartHeader} from './smart-header.mjs';
import {renderUpdateCards} from './updates.mjs';
import {createLocaleRoutes, collectTranslations, applyMetadata, assetUrl} from './locale-routes.mjs';
import {renderCreativeGuide} from './creative-guide.mjs';
import {createCompare} from './compare.mjs';
import {createSurfaceLinks, buildSurfaceUrl} from './surface-links.mjs';
import {createCampaignBuilder} from './campaign-builder.mjs';
import {createCreativeMedia, checkCreative} from './creative-media.mjs';
import {initShowcase} from './hero-showcase.mjs';
import {texts,modes,formats,photos,updates} from './content.mjs';
import {loadInventory} from './inventory.mjs';
import {initMobileMenu} from './mobile-menu.mjs';
let geoRows=[], inventoryError=false;
try{geoRows=await loadInventory();}catch(e){inventoryError=true;console.error(e);}
import {geoLex} from './map-content.mjs';
import {screenTypes,locations} from './studio-data.mjs';
import {createCityMap} from './city-map.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const mobileMenu=initMobileMenu($('.head'));
const smartHeader=initSmartHeader($('#header-shell'),$('#back-top'));
function renderStats(){$('#stats-surfaces').textContent=inventoryError?'—':geoRows.length;$('#stats-locations').textContent=inventoryError?'—':new Set(geoRows.map(x=>x.lat+','+x.lon)).size;$('#stats-cities').textContent=inventoryError?'—':new Set(geoRows.map(x=>x.city)).size;}
renderStats();



const dictionary=new Map(texts.map(x=>[x[0],x]));const langIndex={ru:0,ky:1,en:2};
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const localeRoutes=createLocaleRoutes('home');
let language=localeRoutes.language(),theme=read('gmtr-theme'),mode='a',format=0,pin=0;
if(!(language in langIndex))language='ru';if(!['night','day'].includes(theme))theme=matchMedia('(prefers-color-scheme: dark)').matches?'night':'day';
const pick=a=>a[langIndex[language]],tr=s=>dictionary.has(s)?pick(dictionary.get(s)):s;
const {bindings,attrs}=collectTranslations(document.body,dictionary);
const system=matchMedia('(prefers-color-scheme: dark)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function renderTheme(){document.body.dataset.theme=theme;const b=$('#theme');b.innerHTML=theme==='night'?"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4\"/></svg>":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20.5 15.5A9 9 0 0 1 8.5 3.5 9.1 9.1 0 1 0 20.5 15.5Z\"/></svg>";b.setAttribute('aria-label',tr(theme==='night'?'Светлая тема':'Тёмная тема'));b.title=b.getAttribute('aria-label');write('gmtr-theme',theme);}
function renderMotion(){const state=reduced.matches?'paused':'active';document.body.dataset.motion=state;document.documentElement.dataset.motion=state;}
function renderMode(){document.body.classList.remove('mode-a','mode-b','mode-c');document.body.classList.add('mode-a');$('#headline').innerHTML=pick(modes.a[0]);$('#subline').textContent=pick(modes.a[1]);showcase.localize(language);}
function renderFormat(){let f=formats[format];$$('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.format===format)));$('#format-title').textContent=pick(f[0]);$('#format-tag').textContent=pick(f[1]);$('#format-text').textContent=pick(f[2]);$('#format-img').src=photos[format];$('#format-img').alt=pick(f[0]);}
function renderPin(){renderGeo();}
function renderLanguage(){document.documentElement.lang=language;mobileMenu.localize(language);renderLangControl();for(const [n,key] of bindings)n.nodeValue=tr(key);for(const [e,a,key] of attrs)e.setAttribute(a,tr(key));applyMetadata('home',language);localeRoutes.links(language);renderMode();renderFormat();renderPin();renderUpdateCards($('#updates'),updates,language);smartHeader.localize(tr);renderMotion();renderTheme();renderPreview();campaign.refresh();compare.localize();surfaceLinks.localize();write('gmtr-language',language);}
const languageButton=$('#language'),languageMenu=$('#language-menu');
function renderLangControl(){const b=$('[data-lang="'+language+'"]');languageButton.innerHTML=b.querySelector('svg').outerHTML+'<span>'+language.toUpperCase()+'</span><span class="chevron">⌄</span>';languageButton.setAttribute('aria-label',tr('Язык')+': '+b.querySelector('span').textContent);$$('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.lang===language)));}
function closeLang(focus=false){languageMenu.hidden=true;languageButton.setAttribute('aria-expanded','false');if(focus)languageButton.focus()}
languageButton.addEventListener('click',()=>{if(languageMenu.hidden){languageMenu.hidden=false;languageButton.setAttribute('aria-expanded','true');$('[data-lang="'+language+'"]').focus()}else closeLang()});
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{language=b.dataset.lang;localeRoutes.navigate(language);renderLanguage();closeLang(true)}));document.addEventListener('click',e=>{if(!e.target.closest('.language-wrap'))closeLang()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!languageMenu.hidden)closeLang(true)});
$('#theme').addEventListener('click',()=>{theme=theme==='night'?'day':'night';renderTheme()});reduced.addEventListener('change',renderMotion);
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;renderMode()}));$$('[data-format]').forEach(b=>b.addEventListener('click',()=>{format=+b.dataset.format;renderFormat()}));$$('[data-pin]').forEach(b=>b.addEventListener('click',()=>{pin=+b.dataset.pin;renderPin()}));
const dlg=$('#brief');
const campaign=createCampaignBuilder({dialog:dlg,tr,getLanguage:()=>language,getSurfaces:()=>geoRows.filter(x=>geoPicked.has(x.id)).map(x=>({id:x.id,label:geoLine(x)})),getCreative:()=>{const m=media.metadata();return m?{w:m.w,h:m.h,duration:m.duration,kind:m.kind}:null;},onMap:()=>$('#network').scrollIntoView({block:'start'}),onStudio:()=>$('#preview').scrollIntoView({block:'start'})});
$$('[data-open]').forEach(b=>b.addEventListener('click',()=>{let v=b.dataset.open?tr(b.dataset.open):'';if(b.id==='format-cta')v=pick(formats[format][0]);if(b.id==='pin-cta')v=pick(formats[[1,0,2][pin]][0]);campaign.open(b,{goal:v});}));
const showcase=initShowcase($('#hero-showcase'),{formats,photos,onExplore:index=>{format=index;renderFormat();},motionAllowed:()=>!reduced.matches});
const file=$('#preview-file'),img=$('#preview-image'),device=$('#preview-device'),stage=$('#preview-stage'),sourceFrame=document.createElement("canvas");
let previewIndex=0,fullFallback=false,view='model',locationIndex=0;
const getText=(ru,ky,en)=>pick([ru,ky,en]);
const media=createCreativeMedia({input:file,image:img,video:$('#preview-video'),transport:$('#video-transport'),play:$('#video-play'),seek:$('#video-seek'),clock:$('#video-clock'),loop:$('#video-loop'),stage,onChange:()=>{renderArtwork();renderCheck();},onFrame:()=>renderArtwork(),onStatus:key=>{$('#preview-status').textContent=mediaText(key);}});
function drawFrame(){const f=screenTypes[previewIndex];if(sourceFrame.width!==f.w)sourceFrame.width=f.w;if(sourceFrame.height!==f.h)sourceFrame.height=f.h;const c=sourceFrame.getContext('2d');c.fillStyle='#101114';c.fillRect(0,0,f.w,f.h);const m=media.frame();if(m){const fit=$('#preview-fit').value,k=(fit==='cover'?Math.max:Math.min)(f.w/m.w,f.h/m.h),w=m.w*k,h=m.h*k;c.drawImage(m.element,(f.w-w)/2,(f.h-h)/2,w,h);}else{c.fillStyle='#f4f3ef';c.beginPath();c.moveTo(0,0);c.lineTo(f.w,0);c.lineTo(0,f.h*.68);c.fill();c.fillStyle='#ef3745';c.beginPath();c.moveTo(0,f.h*.68);c.lineTo(f.w,0);c.lineTo(f.w,f.h*.62);c.lineTo(0,f.h);c.fill();c.fillStyle='#fff';c.textAlign='center';c.font='bold '+Math.max(12,Math.floor(f.w*.105))+'px Arial';c.fillText('GEOMETRY',f.w/2,f.h*.83);if(f.dual){c.fillStyle='#141518';c.fillRect(0,0,f.w,Math.round(f.h*f.split));c.fillStyle='#fff';c.font='bold '+Math.floor(f.w*.15)+'px Arial';c.fillText('BRAND',f.w/2,f.h*f.split*.68);}}}
function sliceCanvas(canvas,start,height){if(canvas.width!==sourceFrame.width)canvas.width=sourceFrame.width;if(canvas.height!==height)canvas.height=height;canvas.getContext('2d').drawImage(sourceFrame,0,start,sourceFrame.width,height,0,0,canvas.width,height);}
// Projective transform mapping a canvas rectangle to four marked photo corners.
function homography(w,h,q){const src=[[0,0],[w,0],[w,h],[0,h]],a=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=q[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}for(let k=0;k<8;k++){let p=k;for(let j=k+1;j<8;j++)if(Math.abs(a[j][k])>Math.abs(a[p][k]))p=j;[a[k],a[p]]=[a[p],a[k]];let d=a[k][k];if(Math.abs(d)<1e-9)return null;for(let j=k;j<9;j++)a[k][j]/=d;for(let i=0;i<8;i++){if(i===k)continue;const t=a[i][k];for(let j=k;j<9;j++)a[i][j]-=t*a[k][j];}}const [A,B,C,D,E,F,G,H]=a.map(r=>r[8]);return `matrix3d(${A},${D},0,${G},${B},${E},0,${H},0,0,1,0,${C},${F},0,1)`;}
function drawPhoto(){if(view!=='real')return;const l=locations[locationIndex],frame=$('#photo-frame'),pic=$('#location-photo'),over=$('#photo-overlays');if(pic.src!==assetUrl(l.src))pic.src=assetUrl(l.src);pic.alt=pick(l.label);frame.style.aspectRatio=l.w+' / '+l.h;const stageWidth=stage.clientWidth,stageHeight=stage.clientHeight;frame.style.width=Math.max(1,Math.min(stageWidth-40,(stageHeight-150)*l.w/l.h))+'px';const scale=frame.clientWidth/l.w;while(over.children.length>l.quads.length)over.lastChild.remove();const f=screenTypes[previewIndex],split=f.dual?Math.round(f.h*f.split):0;for(let i=0;i<l.quads.length;i++){const c=over.children[i]||document.createElement('canvas'),start=f.dual&&i===1?split:0,height=f.dual&&i===0?split:f.h-start;sliceCanvas(c,start,height);c.style.width=c.width+'px';c.style.height=c.height+'px';const m=homography(c.width,c.height,l.quads[i].map(p=>p.map(x=>x*scale)));if(m){c.style.transform=m;if(!c.parentNode)over.append(c);}else if(c.parentNode)c.remove();}}
function renderArtwork(){drawFrame();const f=screenTypes[previewIndex],split=f.dual?Math.round(f.h*f.split):0;if(f.dual)sliceCanvas($('#model-top'),0,split);sliceCanvas($('#model-main'),split,f.h-split);drawPhoto();}
function renderPreview(){const f=screenTypes[previewIndex],select=$('#preview-format');select.replaceChildren(...screenTypes.map((x,i)=>new Option(pick(x.label)+' · '+x.w+' × '+x.h,i)));select.value=previewIndex;select.disabled=view==='real';device.style.setProperty('--ratio',f.w+' / '+f.h);device.style.setProperty('--ratio-number',f.w/f.h);device.style.setProperty('--split',(f.split||0)*100+'%');device.classList.toggle('landscape',f.w>f.h);device.classList.toggle('dual',!!f.dual);$('#logo-module').hidden=!f.dual;device.hidden=view==='real';$('#real-scene').hidden=view!=='real';$('#location-control').hidden=view!=='real';$$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));const ls=$('#location-select');ls.replaceChildren(...locations.map((l,i)=>new Option(pick(l.label),i)));ls.value=locationIndex;$('#stage-name').textContent=view==='real'?pick(locations[locationIndex].label):pick(f.label);$('#stage-spec').textContent=f.w+' × '+f.h+' px · '+(view==='real'?getText('фото из КП','КПдагы сүрөт','proposal photo'):getText('по КП','КП боюнча','per proposal'));$('#preview-position').textContent=view==='real'?(locationIndex+1)+' / '+locations.length:(previewIndex+1)+' / '+screenTypes.length;$('#preview-source').textContent=(view==='real'?getText('Фото: КП от 25.11.2026, стр. ','Сүрөт: 25.11.2026 күнкү КП, бет ','Photo: 25 Nov 2026 proposal, p. ')+locations[locationIndex].page+'. '+getText('Перспектива размечена вручную. Дата съёмки неизвестна. Визуализация предварительная.','Перспектива кол менен белгиленген. Тартылган күнү белгисиз. Алдын ала көрүнүш.','Perspective marked manually. Capture date unknown. Illustrative preview.'):getText('Условная модель · не фото локации.','Шарттуу модель · чыныгы сүрөт эмес.','Illustrative model · not a location photo.'))+(f.dual?' '+getText('Один кадр, физический промежуток; граница зон 14% условная, не техническая спецификация.','Бир кадр, физикалык аралык; 14% чеги шарттуу.','One frame, physical gap; 14% split illustrative, not a specification.'):'');const full=document.fullscreenElement===stage||fullFallback;const b=$('#preview-full');b.setAttribute('aria-label',tr(full?'Выйти из полноэкранного режима':'Во весь экран'));b.title=b.getAttribute('aria-label');b.classList.toggle('is-full',full);b.querySelector('path').setAttribute('d',full?'M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6':'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6');renderArtwork();renderCheck();media.localize(tr);}
function selectPreview(i){if(view==='real'){locationIndex=(i+locations.length)%locations.length;previewIndex=locations[locationIndex].type;}else previewIndex=(i+screenTypes.length)%screenTypes.length;renderPreview();}
function setView(v){if(v===view)return;view=v;if(v==='real'){let found=locations.findIndex(l=>l.type===previewIndex);if(found>=0)locationIndex=found;previewIndex=locations[locationIndex].type;}renderPreview();}
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));$('#stage-view').addEventListener('click',()=>setView(view==='model'?'real':'model'));$('#location-select').addEventListener('change',e=>selectPreview(+e.target.value));$('#preview-format').addEventListener('change',e=>selectPreview(+e.target.value));$('#preview-prev').addEventListener('click',()=>selectPreview((view==='real'?locationIndex:previewIndex)-1));$('#preview-next').addEventListener('click',()=>selectPreview((view==='real'?locationIndex:previewIndex)+1));
const mediaMessages={
 loading:['Открываем файл…','Файл ачылууда…','Opening file…'],
 ready:['Креатив открыт локально.','Макет жергиликтүү ачылды.','Creative opened locally.'],
 type:['Выберите JPG, PNG, WebP, MP4 или WebM.','JPG, PNG, WebP, MP4 же WebM тандаңыз.','Choose JPG, PNG, WebP, MP4 or WebM.'],
 size:['Файл превышает лимит предварительного просмотра.','Файл алдын ала көрүү чегинен чоң.','File exceeds the preview size limit.'],
 decode:['Не удалось открыть файл. Возможно, кодек не поддерживается браузером.','Файл ачылган жок. Браузер кодекти колдобошу мүмкүн.','Unable to open the file. The browser may not support its codec.'],
 play:['Не удалось начать воспроизведение.','Видеону ойнотуу мүмкүн болгон жок.','Unable to start playback.'],
 empty:['','','']
};
function mediaText(key){return pick(mediaMessages[key]||mediaMessages.empty);}
function renderCheck(){
 const m=media.metadata(),panel=$('#creative-check'),facts=$('#check-facts'),result=$('#check-result');
 panel.hidden=!m;if(!m)return;
 const f=screenTypes[previewIndex],c=checkCreative(m,f,$('#preview-fit').value);
 const labels=[
  [getText('Файл','Файл','File'),m.name],
  [getText('Разрешение файла','Файлдын чечилиши','File resolution'),m.w+' × '+m.h+' px'],
  [getText('Целевой кадр','Максаттуу кадр','Target frame'),f.w+' × '+f.h+' px'],
  [getText('Продолжительность','Узактыгы','Duration'),m.kind==='video'?m.duration.toFixed(2)+' s':'—'],
  [getText('Размер файла','Файлдын көлөмү','File size'),(m.size/1048576).toFixed(2)+' MB']
 ];
 facts.replaceChildren(...labels.flatMap(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;return [dt,dd];}));
 const messages=[];
 if(c.exact)messages.push(getText('Размер кадра совпадает.','Кадр өлчөмү дал келет.','Frame dimensions match.'));
 else if(c.sameAspect)messages.push(getText('Пропорции совпадают; требуется масштабирование.','Пропорциялар дал келет; масштаб өзгөртүү керек.','Aspect ratio matches; scaling is needed.'));
 else messages.push($('#preview-fit').value==='cover'?getText('Пропорции различаются: часть кадра будет обрезана.','Пропорциялар башка: кадрдын бөлүгү кесилет.','Aspect ratios differ: part of the frame will be cropped.'):getText('Пропорции различаются: появятся поля.','Пропорциялар башка: бош тилкелер пайда болот.','Aspect ratios differ: padding will appear.'));
 if(c.upscale)messages.push(getText('Увеличение может снизить резкость.','Чоңойтуу тактыкты азайтышы мүмкүн.','Upscaling may reduce sharpness.'));
 if(m.kind==='video')messages.push(getText('Длительность измерена; допустимые значения не утверждены.','Узактыгы өлчөндү; уруксат берилген чектер бекитиле элек.','Duration measured; permitted limits are not approved.'));
 result.textContent=messages.join(' ');result.dataset.state=c.exact?'match':'review';
}
$('#preview-fit').addEventListener('change',()=>{renderArtwork();renderCheck();});
$('#preview-reset').addEventListener('click',()=>{$('#preview-fit').value='contain';media.reset();});
new ResizeObserver(()=>drawPhoto()).observe(stage);
$('#preview-request').addEventListener('click',()=>{const f=screenTypes[previewIndex],x=geoRows.find(x=>x.id===geoModelId);if(view==='model'&&x&&f.id==='kml-'+x.w+'x'+x.h+'-'+x.type){geoPicked.add(x.id);geoBasket();geoList();geoPlot();geoDetail();}const val=view==='real'?pick(locations[locationIndex].label):pick(f.label);campaign.open($('#preview-request'),{goal:val,step:1});});
function exitFallback(){fullFallback=false;stage.classList.remove('full-fallback');document.body.classList.remove('preview-locked');renderPreview();$('#preview-full').focus()}
$('#preview-full').addEventListener('click',async()=>{if(document.fullscreenElement){await document.exitFullscreen();return}if(fullFallback){exitFallback();return}try{if(!stage.requestFullscreen)throw Error('unsupported');await stage.requestFullscreen()}catch{fullFallback=true;stage.classList.add('full-fallback');document.body.classList.add('preview-locked');renderPreview()}});document.addEventListener('fullscreenchange',renderPreview);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fullFallback)exitFallback();if((document.fullscreenElement===stage||fullFallback)&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selectPreview((view==='real'?locationIndex:previewIndex)+(e.key==='ArrowRight'?1:-1))}});
// Public projection of active surfaces only; no internal diagnostics, booking flags or source rows.
const geoT=k=>pick(geoLex[k]);
const geoType=x=>geoT(x.type==='Кровля'?'roof':'pylon');
const geoPicked=new Set();let geoSel=null;
const gcity=$('#geo-city'),gtype=$('#geo-type'),gsearch=$('#geo-search');
const groupFor=x=>geoRows.filter(y=>y.city===x.city&&y.address===x.address);
const geoLabel=x=>{const g=groupFor(x);return x.address+(g.length>1?' · '+geoT('surface')+' '+(g.findIndex(y=>y.id===x.id)+1):'');};
const cityMap=createCityMap($('#geo-map'),{
 onSelect:x=>geoSelect(x,true,true),
 onStatus:status=>{const e=$('#geo-map-status');e.textContent=status?geoT(status):'';$('#geo-map-notice').hidden=!status;$('#geo-map-retry').hidden=!['mapError','mapPartial'].includes(status);},
 label:geoLabel
});

const geoLine=x=>[x.id,x.city,geoLabel(x),geoType(x)].join(' · ');
function geoFiltered(){const q=gsearch.value.trim().toLocaleLowerCase();return geoRows.filter(x=>(!gcity.value||x.city===gcity.value)&&(!gtype.value||x.type===gtype.value)&&(!q||[x.city,x.address,x.landmark,geoType(x)].join(' ').toLocaleLowerCase().includes(q)));}
function gel(tag,cls,str){const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;return e;}
function gbutton(txt,fn,cls='btn'){const b=gel('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;}
function geoFit(items=geoFiltered()){cityMap.fit(items);}
function geoPlot(){cityMap.render(geoFiltered(),geoSel,geoPicked);}
function geoDetail(){
 const pane=$('#geo-detail');pane.replaceChildren();
 const x=geoFiltered().find(x=>x.id===geoSel);
 if(!x){pane.append(gel('h3','',geoT('choose')));return;}
 pane.append(gel('span','pill',x.city+' · '+geoType(x)),gel('h3','',geoLabel(x)));
 if(x.landmark)pane.append(gel('p','geo-landmark',x.landmark));
 const dl=gel('dl','geo-facts');
 if(x.w&&x.h){dl.append(gel('dt','',geoT('resolution')),gel('dd','',x.w+' × '+x.h+' px'));pane.append(dl);}
 const actions=gel('div','geo-actions');
 actions.append(gbutton(geoT(geoPicked.has(x.id)?'remove':'add'),()=>geoToggle(x),'btn primary'));
 const model=gbutton(geoT('model'),()=>geoModel(x));model.disabled=!x.w;actions.append(model);
 pane.append(actions);
 if(!x.temporary){
  const share=gbutton(tr('Поделиться поверхностью'),()=>surfaceLinks.reveal(x),'btn surface-share');
  share.id='surface-share';share.setAttribute('aria-expanded','false');share.setAttribute('aria-controls','surface-share-panel');pane.append(share);
  const panel=gel('div','surface-share-panel');panel.id='surface-share-panel';panel.hidden=true;
  const label=gel('label','',tr('Ссылка на поверхность'));
  const input=gel('input','');input.id='surface-share-url';input.type='url';input.readOnly=true;input.value=buildSurfaceUrl(location.href,x.id);label.htmlFor=input.id;
  const copy=gbutton(tr('Копировать ссылку'),()=>surfaceLinks.copy(input),'btn');copy.id='surface-copy';
  const status=gel('p','note');status.id='surface-copy-status';status.setAttribute('role','status');
  panel.append(label,input,copy,status);pane.append(panel);
 }else pane.append(gel('p','note',tr('Постоянная ссылка появится после проверки идентификатора.')));
 pane.append(gel('p','note',geoT('nophoto')),gel('p','note',tr('Данные о трафике уточняются.')));
 if(!x.w)pane.append(gel('p','note',geoT('nomodel')));
}
function geoList(){
 const rows=geoFiltered(),list=$('#geo-list'),previousScroll=list.scrollTop,focusedId=list.contains(document.activeElement)?document.activeElement.dataset.surfaceId:null;list.replaceChildren();
 for(const x of rows){const b=gbutton('',()=>geoSelect(x,true),'geo-row');
 b.append(gel('b','',geoLabel(x)),gel('small','',x.city+' · '+geoType(x)));
 if(x.landmark)b.append(gel('span','geo-landmark',x.landmark));
 if(geoPicked.has(x.id))b.append(gel('span','geo-check','✓'));
 b.dataset.surfaceId=x.id;b.setAttribute('aria-pressed',String(x.id===geoSel));list.append(b);}
 list.scrollTop=previousScroll;if(focusedId){const previous=[...list.querySelectorAll('[data-surface-id]')].find(b=>b.dataset.surfaceId===focusedId);previous?.focus({preventScroll:true});}
 if(!rows.length)list.append(gel('p','note',geoT('empty')));
 $('#geo-count').textContent=rows.length+' · '+geoT('surfaces')+' / '+new Set(rows.map(x=>x.lat+','+x.lon)).size+' · '+geoT('locations');
}
function geoBasket(){campaign.refresh();compare.refresh();renderCreativeGuide($('#guide-groups'),geoRows.filter(x=>geoPicked.has(x.id)),tr);$('#geo-picked').textContent=geoT('selected')+' · '+geoPicked.size;$('#geo-clear').disabled=!geoPicked.size;$('#geo-brief').disabled=!geoPicked.size;const panel=$('#geo-selection'),list=$('#geo-selection-list');panel.hidden=!geoPicked.size;list.replaceChildren();for(const x of geoRows.filter(r=>geoPicked.has(r.id))){const row=gel('div','geo-selected-row');row.append(gel('span','',[x.city,geoLabel(x),geoType(x)].join(' · ')),gbutton('×',()=>geoToggle(x),'icon-button'));row.lastChild.setAttribute('aria-label',geoT('remove')+' '+geoLabel(x));list.append(row);}}
function geoSelect(x,zoom,reveal=false){geoSel=x.id;geoPlot();if(zoom)cityMap.focus(x);geoDetail();geoList();if(reveal){const list=$('#geo-list'),row=list.querySelector('[aria-pressed=true]');if(row){const a=row.getBoundingClientRect(),b=list.getBoundingClientRect();if(a.top<b.top)list.scrollTop+=a.top-b.top;else if(a.bottom>b.bottom)list.scrollTop+=a.bottom-b.bottom;}}}
function geoToggle(x){const restore=$('#geo-detail .primary')===document.activeElement;geoPicked.has(x.id)?geoPicked.delete(x.id):geoPicked.add(x.id);geoDetail();geoList();geoBasket();geoPlot();if(restore)$('#geo-detail .primary')?.focus({preventScroll:true});}
let geoModelId=null;
function geoModel(x){if(!x.w)return;let i=screenTypes.findIndex(f=>f.id==='kml-'+x.w+'x'+x.h+'-'+x.type);if(i<0){screenTypes.push({id:'kml-'+x.w+'x'+x.h+'-'+x.type,label:[x.type==='Кровля'?'Крышный':'Стела',x.type==='Кровля'?'Чатырдагы':'Стела',x.type==='Кровля'?'Rooftop':'Pylon'],w:x.w,h:x.h});i=screenTypes.length-1;}geoModelId=x.id;view='model';previewIndex=i;renderPreview();$('#preview').scrollIntoView({block:'start'});}
const oldPreview=renderPreview;renderPreview=function(){oldPreview();const f=screenTypes[previewIndex];if(view==='model'&&f.id.startsWith('kml-')){const x=geoRows.find(x=>x.id===geoModelId&&x.w===f.w&&x.h===f.h&&f.id.endsWith('-'+x.type));$('#stage-spec').textContent=f.w+' × '+f.h+' px';$('#preview-source').textContent=geoT('exactnote')+(x?' '+x.city+' · '+x.address:'');}};

const compare=createCompare({dialog:$('#compare'),buttons:[$('#geo-compare'),$('#studio-compare')],tr,getSurfaces:()=>geoRows.filter(x=>geoPicked.has(x.id)).map(x=>({...x,label:geoLabel(x),format:geoType(x)})),getFrame:()=>media.frame(),getMetadata:()=>media.metadata(),getFit:()=>$('#preview-fit').value,pauseVideo:()=>$('#preview-video').pause(),onStudio:()=>$('#preview').scrollIntoView({block:'start'}),onCampaign:()=>campaign.open($('#geo-brief'),{step:1})});
function renderGeo(){
 const dataStatus=$('#geo-data-status');$('#geo-recovery').hidden=!inventoryError;dataStatus.textContent=geoT('dataError');
 for(const e of $$('[data-g]'))e.textContent=geoT(e.dataset.g);
 const a=gcity.value,b=gtype.value;
 gcity.replaceChildren(new Option(geoT('all'),''),...Array.from(new Set(geoRows.map(x=>x.city))).sort().map(x=>new Option(x,x)));
 gtype.replaceChildren(new Option(geoT('all'),''),new Option(geoT('pylon'),'Стела'),new Option(geoT('roof'),'Кровля'));
 gcity.value=a;gtype.value=b;gsearch.placeholder=geoT('search');
 for(const el of [gcity,gtype,gsearch,$('#geo-reset')])el.disabled=inventoryError;
 $('#geo-map').setAttribute('aria-label',geoT('mapLabel'));
 for(const [id,key] of [['geo-plus','zoomIn'],['geo-minus','zoomOut'],['geo-fit','fit'],['geo-full',mapExpanded()?'exit':'full']]){const b=$('#'+id);b.setAttribute('aria-label',geoT(key));b.title=geoT(key);}
 geoPlot();geoDetail();geoList();geoBasket();cityMap.refreshStatus();
}
function geoRefresh(){if(!geoFiltered().some(x=>x.id===geoSel))geoSel=null;geoPlot();geoFit();geoDetail();geoList();}
const surfaceLinks=createSurfaceLinks({tr,rows:()=>geoRows,select:x=>{gcity.value=x.city;gtype.value='';gsearch.value='';geoRefresh();geoSelect(x,true,true);},clear:()=>{geoSel=null;geoPlot();geoDetail();geoList();},scroll:()=>$('#network').scrollIntoView({block:'start',behavior:'instant'}),status:$('#geo-link-status'),detail:$('#geo-detail')});
const mapShell=$('.city-shell');
const mapExpanded=()=>document.fullscreenElement===mapShell||mapShell.classList.contains('map-expanded');
function mapResize(){requestAnimationFrame(()=>cityMap.invalidate());const b=$('#geo-full');b.setAttribute('aria-pressed',String(mapExpanded()));b.setAttribute('aria-label',geoT(mapExpanded()?'exit':'full'));b.title=b.getAttribute('aria-label');}
$('#geo-full').addEventListener('click',async()=>{if(document.fullscreenElement===mapShell){await document.exitFullscreen();return;}if(mapShell.classList.contains('map-expanded')){mapShell.classList.remove('map-expanded');document.body.classList.remove('map-locked');mapResize();return;}try{if(!mapShell.requestFullscreen)throw Error('unsupported');await mapShell.requestFullscreen();}catch{mapShell.classList.add('map-expanded');document.body.classList.add('map-locked');mapResize();}});
document.addEventListener('fullscreenchange',mapResize);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mapShell.classList.contains('map-expanded')){mapShell.classList.remove('map-expanded');document.body.classList.remove('map-locked');mapResize();$('#geo-full').focus();}});
for(const e of [gcity,gtype])e.addEventListener('change',geoRefresh);
gsearch.addEventListener('input',geoRefresh);
$('#geo-reset').addEventListener('click',()=>{gcity.value='';gtype.value='';gsearch.value='';geoRefresh();});
$('#geo-map-retry').addEventListener('click',()=>cityMap.retry());
$('#geo-data-retry').addEventListener('click',async()=>{const b=$('#geo-data-retry');b.disabled=true;$('#geo-data-status').textContent=geoT('dataLoading');try{geoRows=await loadInventory();inventoryError=false;renderStats();renderGeo();geoFit();surfaceLinks.openFromHash();if(!location.hash.startsWith('#surface='))gcity.focus({preventScroll:true});}catch{inventoryError=true;$('#geo-data-status').textContent=geoT('dataError');}finally{b.disabled=false;}});
$('#geo-plus').addEventListener('click',()=>cityMap.zoom(1));
$('#geo-minus').addEventListener('click',()=>cityMap.zoom(-1));
$('#geo-fit').addEventListener('click',()=>geoFit());
$('#geo-clear').addEventListener('click',()=>{geoPicked.clear();geoDetail();geoList();geoBasket();geoPlot();});
$('#geo-brief').addEventListener('click',()=>{campaign.open($('#geo-brief'),{step:1});});
const scrollList=$('#geo-list');
scrollList.addEventListener('wheel',e=>{if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||scrollList.scrollHeight<=scrollList.clientHeight)return;const scale=e.deltaMode===1?16:e.deltaMode===2?scrollList.clientHeight:1;e.preventDefault();scrollList.scrollTop+=e.deltaY*scale;},{passive:false});
localeRoutes.normalize(language);renderTheme();renderLanguage();
window.addEventListener('popstate',()=>{language=localeRoutes.language();renderLanguage();surfaceLinks.openFromHash();});
surfaceLinks.openFromHash();window.addEventListener('hashchange',()=>surfaceLinks.openFromHash());
