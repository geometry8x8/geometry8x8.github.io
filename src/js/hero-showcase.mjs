// Three actual format photographs; cyclic horizontal movement, without external libraries.
export function initShowcase(root,{formats,photos,onExplore,motionAllowed}){
 const track=root.querySelector('.showcase-track'), originals=[...track.children], dots=[...root.querySelectorAll('[data-slide]')], prev=root.querySelector('#showcase-prev'),next=root.querySelector('#showcase-next'),play=root.querySelector('#showcase-play'),link=root.querySelector('.showcase-link');
 const n=originals.length;
 originals.forEach((slide,i)=>{if(photos[i])slide.querySelector('img').src=photos[i];});
 const clone=(el)=>{const c=el.cloneNode(true);c.setAttribute('aria-hidden','true');return c;};
 track.prepend(clone(originals[n-1]));track.append(clone(originals[0]));
 let current=0,pos=1,busy=false,manualPause=false,hover=false,focused=false,inView=false,lang=0,settle=null;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const labels=[['Предыдущий формат','Мурунку формат','Previous format'],['Следующий формат','Кийинки формат','Next format'],['Остановить показ','Көрсөтүүнү токтотуу','Pause slideshow'],['Продолжить показ','Көрсөтүүнү улантуу','Resume slideshow'],['Изучить формат ↗','Форматты көрүү ↗','Explore format ↗'],['Рекламные форматы','Жарнама форматтары','Advertising formats']];
 function place(animate){track.classList.toggle('no-transition',!animate);track.style.transform='translateX('+(-100*pos)+'%)';if(!animate)void track.offsetWidth;}
 function update(){dots.forEach((d,i)=>d.setAttribute('aria-current',String(i===current)));originals.forEach((el,i)=>el.setAttribute('aria-hidden',String(i!==current)));root.dataset.activeSlide=String(current);}
 function finish(){clearTimeout(settle);if(pos===0){pos=n;place(false);}else if(pos===n+1){pos=1;place(false);}busy=false;}
 function step(delta){if(busy)return;current=(current+delta+n)%n;pos+=delta;busy=!reduce.matches&&motionAllowed();place(busy);update();if(busy)settle=setTimeout(finish,900);else finish();}
 function go(i){if(i===current||busy)return;current=i;pos=i+1;busy=!reduce.matches&&motionAllowed();place(busy);update();if(busy)settle=setTimeout(finish,900);else finish();}
 track.addEventListener('transitionend',e=>{if(e.target===track&&e.propertyName==='transform')finish();});
 prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));dots.forEach((d,i)=>d.addEventListener('click',()=>go(i)));
 root.addEventListener('pointerenter',()=>hover=true);root.addEventListener('pointerleave',()=>hover=false);root.addEventListener('focusin',()=>focused=true);root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))focused=false;});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}});
 let touch=null;const viewport=root.querySelector('.showcase-viewport');viewport.addEventListener('touchstart',e=>{touch=e.touches[0]&&[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});viewport.addEventListener('touchend',e=>{if(!touch)return;const p=e.changedTouches[0];if(p&&Math.abs(p.clientX-touch[0])>45&&Math.abs(p.clientX-touch[0])>Math.abs(p.clientY-touch[1]))step(p.clientX<touch[0]?1:-1);touch=null;},{passive:true});
 function playLabel(){play.textContent=manualPause?'▶':'Ⅱ';play.setAttribute('aria-label',labels[manualPause?3:2][lang]);play.setAttribute('aria-pressed',String(manualPause));}
 play.addEventListener('click',()=>{manualPause=!manualPause;playLabel();});
 link.addEventListener('click',()=>onExplore(current));
 if('IntersectionObserver'in window)new IntersectionObserver(e=>{inView=e.some(x=>x.isIntersecting);},{threshold:.25}).observe(root);else inView=true;
 setInterval(()=>{if(inView&&!document.hidden&&!manualPause&&!hover&&!focused&&motionAllowed()&&!reduce.matches)step(1);},5500);
 place(false);update();
 return {localize(language){lang={ru:0,ky:1,en:2}[language]??0;[...track.children].forEach((el,j)=>{const i=(j+n-1)%n;el.querySelector('strong').textContent=formats[i][0][lang];el.querySelector('img').alt=formats[i][0][lang];});dots.forEach((d,i)=>d.setAttribute('aria-label',formats[i][0][lang]));prev.setAttribute('aria-label',labels[0][lang]);next.setAttribute('aria-label',labels[1][lang]);link.textContent=labels[4][lang];root.setAttribute('aria-label',labels[5][lang]);playLabel();}};
}
