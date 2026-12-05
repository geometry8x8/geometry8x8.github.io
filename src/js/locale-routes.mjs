import {seo} from './content.mjs';
const langs=['ru','ky','en'],root=new URL('../',import.meta.url);
export const assetUrl=p=>new URL(p.replace(/^\.\//,''),root).href;
export function createLocaleRoutes(kind){
 const suffix=kind==='legal'?'legal/':'';
 const urlFor=(lang,hash='',search='')=>{const u=new URL(lang+'/'+suffix,root);u.hash=hash;u.search=search;return u;};
 function language(){
  const p=location.pathname.slice(root.pathname.length).split('/')[0];if(langs.includes(p))return p;
  try{const v=localStorage.getItem('gmtr-language');if(langs.includes(v))return v;}catch{}
  return 'ru';
 }
 function update(lang,replace){
  const u=urlFor(lang,location.hash,location.search);
  if(u.href!==location.href)history[replace?'replaceState':'pushState'](null,'',u);
 }
 function links(lang){
  for(const el of document.querySelectorAll('[data-locale-target]')){const target=el.dataset.localeTarget,u=new URL(lang+'/'+(target==='legal'?'legal/':''),root);u.hash=el.dataset.localeHash||'';el.href=u.href;}
  for(const el of document.querySelectorAll('[data-locale-link]')){el.href=urlFor(el.dataset.localeLink,location.hash,location.search).href;if(el.dataset.localeLink===lang)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
 }
 return {language,normalize:lang=>update(lang,true),navigate:lang=>update(lang,false),links};
}
export function collectTranslations(body,dictionary){
 const bindings=[],attrs=[],walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);let n;
 while(n=walker.nextNode()){
  if(n.parentElement.closest('script,style,svg'))continue;
  let key=n.nodeValue.trim();const marker=n.previousSibling;
  if(marker?.nodeType===8&&marker.data.startsWith('i18n:'))try{key=decodeURIComponent(marker.data.slice(5));}catch{}
  if(dictionary.has(key))bindings.push([n,key]);
 }
 for(const el of body.querySelectorAll('[placeholder],[aria-label],[alt],[title]'))for(const attr of ['placeholder','aria-label','alt','title']){
  let key=el.getAttribute(attr);const marker=el.getAttribute('data-i18n-'+attr);
  if(marker)try{key=decodeURIComponent(marker);}catch{}
  if(dictionary.has(key))attrs.push([el,attr,key]);
 }
 return {bindings,attrs};
}
export function applyMetadata(kind,lang){
 const i=langs.indexOf(lang),m=seo[kind];document.title=m.title[i];
 const set=(selector,value)=>{const el=document.querySelector(selector);if(el)el.setAttribute('content',value);};
 set('meta[name="description"]',m.description[i]);set('meta[property="og:title"]',m.title[i]);set('meta[property="og:description"]',m.description[i]);set('meta[property="og:locale"]',{ru:'ru_KG',ky:'ky_KG',en:'en_US'}[lang]);
 set('meta[name="twitter:title"]',m.title[i]);set('meta[name="twitter:description"]',m.description[i]);
 const canonical=document.querySelector('link[rel="canonical"]');if(canonical){const target=new URL(lang+'/'+(kind==='legal'?'legal/':''),canonical.dataset.siteBase);canonical.href=target.href;set('meta[property="og:url"]',target.href);}
}
