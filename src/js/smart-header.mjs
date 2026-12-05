// Sticky navigation with scroll-direction hysteresis; no layout jump or hover-only dependency.
export function initSmartHeader(shell,top){
 const header=shell.querySelector('.head'),brand=header.querySelector('.brand'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),mouse=matchMedia('(hover:hover) and (pointer:fine)');
 let anchor=Math.max(0,scrollY),scheduled=false;
 const blocked=()=>Boolean(document.fullscreenElement||document.body.classList.contains('map-locked')||document.body.classList.contains('preview-locked')||document.querySelector('dialog[open]'));
 const engaged=()=>header.dataset.menuOpen==='true'||header.querySelector('#language')?.getAttribute('aria-expanded')==='true'||header.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
 function show(){shell.dataset.hidden='false';}
 function hide(){if(!engaged())shell.dataset.hidden='true';}
 function measure(){document.documentElement.style.setProperty('--header-height',Math.ceil(shell.getBoundingClientRect().height)+'px');}
 function update(){
  scheduled=false;const y=Math.max(0,scrollY),threshold=Math.max(420,innerHeight*.8);
  if(y<shell.offsetHeight+20||engaged())show();
  else if(y-anchor>=16){hide();anchor=y;}
  else if(anchor-y>=12){show();anchor=y;}
  if(y<shell.offsetHeight+20||engaged())anchor=y;
  top.hidden=y<threshold||blocked();
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 shell.dataset.smart='true';show();measure();
 new ResizeObserver(()=>{measure();schedule();}).observe(shell);
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('pointermove',e=>{if(mouse.matches&&e.pointerType==='mouse'&&e.clientY<=18&&!blocked()){show();anchor=Math.max(0,scrollY);}}, {passive:true});
 header.addEventListener('focusin',()=>{show();anchor=Math.max(0,scrollY);});
 header.addEventListener('focusout',schedule);
 document.addEventListener('fullscreenchange',schedule);
 const observer=new MutationObserver(schedule);observer.observe(document.body,{attributes:true,attributeFilter:['class']});observer.observe(header,{attributes:true,attributeFilter:['data-menu-open']});for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 top.addEventListener('click',()=>{show();brand.focus({preventScroll:true});window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});});
 update();
 return {localize(tr){top.setAttribute('aria-label',tr('Наверх'));top.title=tr('Наверх');}};
}
