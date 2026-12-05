import {initSmartHeader} from './smart-header.mjs';
import {createLocaleRoutes, collectTranslations, applyMetadata} from './locale-routes.mjs';
import {initMobileMenu} from './mobile-menu.mjs';
import {texts} from './content.mjs';
import {legalContent} from './legal-content.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const mobileMenu=initMobileMenu($('.head'));
const smartHeader=initSmartHeader($('#header-shell'),$('#back-top'));
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const langs={ru:0,ky:1,en:2},dictionary=new Map(texts.map(x=>[x[0],x]));
const localeRoutes=createLocaleRoutes('legal');
let language=localeRoutes.language();if(!(language in langs))language='ru';
let theme=get('gmtr-theme');if(!['day','night'].includes(theme))theme=matchMedia('(prefers-color-scheme:dark)').matches?'night':'day';
const pick=a=>a[langs[language]],tr=x=>dictionary.has(x)?pick(dictionary.get(x)):x;
const {bindings:nodes,attrs}=collectTranslations(document.body,dictionary);
function render(){
 document.documentElement.lang=language;document.body.dataset.theme=theme;mobileMenu.localize(language);smartHeader.localize(tr);
 for(const [node,key] of nodes)node.nodeValue=tr(key);for(const [el,attr,key] of attrs)el.setAttribute(attr,tr(key));localeRoutes.links(language);applyMetadata('legal',language);
 const b=$('#language'),current=$('[data-lang="'+language+'"]');
 b.innerHTML=current.querySelector('svg').outerHTML+'<span>'+language.toUpperCase()+'</span><span class="chevron">⌄</span>';
 b.setAttribute('aria-label',tr('Язык')+': '+current.querySelector('span').textContent);
 $$('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.lang===language)));
 const toggle=$('#theme');toggle.innerHTML=theme==='night'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.5 15.5A9 9 0 0 1 8.5 3.5 9.1 9.1 0 1 0 20.5 15.5Z"/></svg>';
 toggle.setAttribute('aria-label',tr(theme==='night'?'Светлая тема':'Тёмная тема'));toggle.title=toggle.getAttribute('aria-label');
 const key=Object.hasOwn(legalContent,location.hash.slice(1))?location.hash.slice(1):'privacy';
 $('#legal-nav').replaceChildren(...Object.entries(legalContent).map(([k,v])=>{const a=document.createElement('a');a.href='#'+k;a.textContent=pick(v[0]);if(k===key)a.setAttribute('aria-current','page');return a;}));
 $('#legal-title').textContent=pick(legalContent[key][0]);$('#legal-body').textContent=pick(legalContent[key][1]);
 document.title='GEOMETRY — '+pick(legalContent[key][0]);put('gmtr-language',language);put('gmtr-theme',theme);
}
const btn=$('#language'),menu=$('#language-menu');
function close(){menu.hidden=true;btn.setAttribute('aria-expanded','false');}
btn.addEventListener('click',()=>{menu.hidden=!menu.hidden;btn.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)$('[data-lang="'+language+'"]').focus();});
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{language=b.dataset.lang;localeRoutes.navigate(language);render();close();btn.focus();}));
document.addEventListener('click',e=>{if(!e.target.closest('.language-wrap'))close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();btn.focus();}});
$('#theme').addEventListener('click',()=>{theme=theme==='night'?'day':'night';render();});
localeRoutes.normalize(language);window.addEventListener('hashchange',render);window.addEventListener('popstate',()=>{language=localeRoutes.language();render();});render();
