// Disclosure navigation, shared between the homepage and legal center.
export function initMobileMenu(header){
 const button=header.querySelector('#menu-toggle'),nav=header.querySelector('#site-nav'),motion=header.querySelector('#motion'),prefs=header.querySelector('.preferences');
 const mobile=matchMedia('(max-width:1100px)');
 let language='ru',opened=false;
 const labels={ru:['Открыть меню','Закрыть меню','Навигация'],ky:['Менюну ачуу','Менюну жабуу','Багыттоо'],en:['Open menu','Close menu','Navigation']};
 function label(){const l=labels[language]||labels.ru;button.setAttribute('aria-label',l[opened?1:0]);button.title=l[opened?1:0];nav.setAttribute('aria-label',l[2]);}
 function set(next,restore=false){opened=mobile.matches&&next;header.dataset.menuOpen=String(opened);button.setAttribute('aria-expanded',String(opened));nav.inert=mobile.matches&&!opened;label();if(restore)button.focus();}
 function sync(){if(motion){if(mobile.matches)nav.append(motion);else prefs.append(motion);}set(false);}
 button.addEventListener('click',()=>{set(!opened);if(opened)nav.querySelector('a')?.focus();});
 nav.addEventListener('click',e=>{if(e.target.closest('a')&&mobile.matches)set(false,true);});
 document.addEventListener('pointerdown',e=>{if(opened&&!header.contains(e.target))set(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();set(false,true);}});
 header.addEventListener('focusout',e=>{if(opened&&e.relatedTarget&&!header.contains(e.relatedTarget))set(false);});
 mobile.addEventListener('change',sync);sync();
 return {localize(lang){language=lang;label();}};
}
