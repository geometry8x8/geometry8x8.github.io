// Local-only media. One decoded frame feeds every physical zone and photo overlay.
export function checkCreative(m,target,fit){
 const exact=m.w===target.w&&m.h===target.h;
 const sameAspect=Math.abs((m.w/m.h)/(target.w/target.h)-1)<.005;
 const scale=(fit==='cover'?Math.max:Math.min)(target.w/m.w,target.h/m.h);
 return {exact,sameAspect,upscale:scale>1.001,scale};
}
export function createCreativeMedia({input,image,video,transport,play,seek,clock,loop,stage,onChange,onFrame,onStatus}){
 let url=null,info=null,kind=null,generation=0,status='empty',raf=0,last=-Infinity,visible=false,translator=x=>x;
 video.muted=true;video.loop=true;
 const message=s=>{status=s;onStatus(s);};
 const time=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
 function controls(){
  transport.hidden=kind!=='video'||!info;
  play.textContent=video.paused?'▶':'Ⅱ';play.setAttribute('aria-label',translator(video.paused?'Воспроизвести':'Приостановить'));play.title=play.getAttribute('aria-label');
  seek.setAttribute('aria-label',translator('Позиция видео'));loop.setAttribute('aria-label',translator('Повтор видео'));loop.title=loop.getAttribute('aria-label');loop.setAttribute('aria-pressed',String(video.loop));
  seek.max=String(Number.isFinite(video.duration)&&video.duration>0?video.duration:1);seek.value=String(video.currentTime||0);clock.textContent=time(video.currentTime)+' / '+time(video.duration);
 }
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;}
 function tick(t){raf=0;if(kind!=='video'||video.paused||document.hidden||!visible)return;if(t-last>=1000/24){last=t;if(video.readyState>=2)onFrame();controls();}raf=requestAnimationFrame(tick);}
 function schedule(){if(!raf&&kind==='video'&&!video.paused&&!document.hidden&&visible)raf=requestAnimationFrame(tick);}
 function clear(){
  generation++;stop();info=null;kind=null;image.onload=null;image.onerror=null;video.onloadeddata=null;video.onloadedmetadata=null;video.onerror=null;video.pause();video.removeAttribute('src');video.load();image.removeAttribute('src');if(url)URL.revokeObjectURL(url);url=null;controls();
 }
 function reset(){clear();input.value='';message('empty');onChange();}
 function fail(key){clear();input.value='';message(key);onChange();}
 input.addEventListener('change',()=>{
  const file=input.files[0];if(!file)return;
  clear();onChange();
  const ext=file.name.toLowerCase().split('.').pop();
  const isImage=['image/jpeg','image/png','image/webp'].includes(file.type)||(!file.type&&['jpg','jpeg','png','webp'].includes(ext));
  const isVideo=['video/mp4','video/webm'].includes(file.type)||(!file.type&&['mp4','webm'].includes(ext));
  if(!isImage&&!isVideo){fail('type');return;}
  if(file.size>(isVideo?100:10)*1048576){fail('size');return;}
  kind=isVideo?'video':'image';url=URL.createObjectURL(file);const g=generation;message('loading');
  const ready=(w,h,duration)=>{
   if(g!==generation)return;
   if(!w||!h||w*h>40_000_000||(isVideo&&(!Number.isFinite(duration)||duration<=0))){fail('decode');return;}
   info={kind,name:file.name,size:file.size,w,h,duration};message('ready');controls();onChange();
  };
  if(isVideo){video.preload='auto';video.onloadedmetadata=()=>{if(g===generation&&!info)ready(video.videoWidth,video.videoHeight,video.duration);};video.onloadeddata=()=>{if(g===generation){if(!info)ready(video.videoWidth,video.videoHeight,video.duration);else onFrame();}};video.onerror=()=>{if(g===generation)fail('decode');};video.src=url;video.load();}
  else{image.onload=()=>ready(image.naturalWidth,image.naturalHeight,null);image.onerror=()=>{if(g===generation)fail('decode');};image.src=url;}
 });
 play.addEventListener('click',async()=>{if(kind!=='video'||!info)return;if(video.paused){try{await video.play();}catch{message('play');}}else video.pause();});
 seek.addEventListener('input',()=>{if(kind==='video'&&info)video.currentTime=Number(seek.value);});
 loop.addEventListener('click',()=>{video.loop=!video.loop;controls();});
 video.addEventListener('play',()=>{controls();schedule();});
 video.addEventListener('pause',()=>{stop();controls();if(info&&kind==='video')onFrame();});
 video.addEventListener('ended',()=>{stop();controls();if(info&&kind==='video')onFrame();});
 video.addEventListener('seeked',()=>{controls();if(info&&kind==='video')onFrame();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&kind==='video')video.pause();else schedule();});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible&&kind==='video')video.pause();else schedule();},{threshold:.05}).observe(stage);else visible=true;
 return {reset,metadata:()=>info,frame(){if(!info)return null;if(kind==='video'&&video.readyState>=2)return {element:video,w:info.w,h:info.h};if(kind==='image'&&image.complete)return {element:image,w:info.w,h:info.h};return null;},localize(tr){translator=tr;controls();onStatus(status);}};
}
