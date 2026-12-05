const fs=require('node:fs'),path=require('node:path');
const langs=['ru','ky','en'];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const decode=s=>s.replace(/&(amp|lt|gt|quot|apos|#39|#160|nbsp);/g,(_,x)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'",'#160':'\u00a0',nbsp:'\u00a0'})[x]);
const marker=s=>encodeURIComponent(s).replaceAll('-','%2D');
const meta=(name,value,property=false)=>'<meta '+(property?'property':'name')+'="'+name+'" content="'+escape(value)+'">';
function config(){
 const raw=process.env.GMTR_PUBLIC_BASE_URL||'',index=process.env.GMTR_ALLOW_INDEX==='1';let base=null;
 if(raw){base=new URL(raw);if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/'))throw Error('GMTR_PUBLIC_BASE_URL must be an HTTPS base URL ending in /');}
 if(index&&!base)throw Error('Indexing requires an approved public HTTPS base URL');
 return {base,index};
}
function localizeBody(body,dictionary,i){
 let skip=null;
 return body.replace(/<!--[\s\S]*?-->|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g,part=>{
  if(part.startsWith('<!--'))return part;
  if(part.startsWith('<')){
   if(/^<(script|style|svg)\b/i.test(part)){if(!skip)skip=part.match(/^<(\w+)/i)[1].toLowerCase();return part;}
   if(skip){if(new RegExp('^</'+skip+'\\s*>','i').test(part))skip=null;return part;}
   return part.replace(/\b(placeholder|aria-label|alt|title)="([^"]*)"/g,(all,attr,raw)=>{
    const key=decode(raw),v=dictionary.get(key);return v?attr+'="'+escape(v[i])+'" data-i18n-'+attr+'="'+marker(key)+'"':all;
   });
  }
  if(skip)return part;
  const key=decode(part.trim()),v=dictionary.get(key);
  if(!v)return part;
  return '<!--i18n:'+marker(key)+'-->'+escape(v[i]);
 });
}
function render(template,kind,lang,relativeRoot,data,legalContent,stats,cfg,legacy=false,updateMarkup,geoLex){
 const i=langs.indexOf(lang),dictionary=new Map(data.texts.map(x=>[x[0],x])),m=data.seo[kind];
 let h=template.replace(/<html lang="ru">/i,'<html lang="'+lang+'">');
 let head=meta('robots',cfg.index&&!legacy?'index, follow':'noindex, follow')+meta('description',m.description[i])+meta('og:type','website',true)+meta('og:site_name','GEOMETRY',true)+meta('og:title',m.title[i],true)+meta('og:description',m.description[i],true)+meta('og:locale',{ru:'ru_KG',ky:'ky_KG',en:'en_US'}[lang],true)+meta('twitter:card','summary')+meta('twitter:title',m.title[i])+meta('twitter:description',m.description[i]);
 const route=(l)=>l+'/'+(kind==='legal'?'legal/':'');
 if(cfg.base){
  const url=l=>new URL(route(l),cfg.base).href,canonical=url(lang);
  head+='<link rel="canonical" href="'+escape(canonical)+'" data-site-base="'+escape(cfg.base.href)+'">'+meta('og:url',canonical,true);
  for(const l of langs)head+='<link rel="alternate" hreflang="'+l+'" href="'+escape(url(l))+'">';
  head+='<link rel="alternate" hreflang="x-default" href="'+escape(url('ru'))+'">';
  if(kind==='home'&&!legacy){
   const json=JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'ОсОО «Геометрия»',alternateName:'GEOMETRY',url:cfg.base.href}).replaceAll('<','\\u003c');
   head+='<script type="application/ld+json">'+json+'</script>';
  }
 }
 h=h.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(m.title[i])+'</title>'+head);
 const split=h.indexOf('<body');let prefix=h.slice(0,split),body=h.slice(split);
 body=localizeBody(body,dictionary,i);
 if(kind==='home'){
  body=body.replace(/(<(?:h2|p|span|button|div|summary)\b[^>]*\bdata-g="([a-zA-Z]+)"[^>]*>)(<\/[^>]+>)/g,(all,open,key,close)=>geoLex[key]?open+escape(geoLex[key][i])+close:all);
  if(data.updates.length){body=body.replace('id="updates" hidden','id="updates"').replace('id="updates-grid" class="updates-grid"></div>','id="updates-grid" class="updates-grid">'+updateMarkup(data.updates,lang)+'</div>');}
  body=body.replace(/(<h1 id="headline">)[\s\S]*?<\/h1>/,(_,p)=>p+data.modes.a[0][i]+'</h1>');
  for(const [key,value] of Object.entries(stats))body=body.replace('id="stats-'+key+'">—','id="stats-'+key+'">'+value);
 }else{
  body=body.replace('id="legal-nav"></nav>','id="legal-nav">'+Object.entries(legalContent).map(([k,v])=>'<a href="#'+k+'">'+escape(v[0][i])+'</a>').join('')+'</nav>');
  body=body.replace('id="legal-title"></h2>','id="legal-title">'+escape(legalContent.privacy[0][i])+'</h2>').replace('id="legal-body"></p>','id="legal-body">'+escape(legalContent.privacy[1][i])+'</p>');
 }
 h=prefix+body;
 // All emitted assets reference one root, even after language switching changes history.
 h=h.replace(/\b(src|href)="((?:\.\.\/|\.\/)(?:assets\/|css\/|js\/|vendor\/|favicon\.svg)[^"]*)"/g,(_,a,p)=>a+'="'+relativeRoot+p.replace(/^\.\.\/|^\.\//,'')+'"');
 if(kind==='home')h=h.replace('href="./legal/" id="legal-link"','href="'+relativeRoot+lang+'/legal/" data-locale-target="legal" id="legal-link"');
 else h=h.replace(/href="\.\.\/(#[^"]*)"/g,(_,hash)=>'href="'+relativeRoot+lang+'/'+hash+'" data-locale-target="home" data-locale-hash="'+hash+'"');
 h=h.replace(/data-locale-link="(ru|ky|en)" href="[^"]*"/g,(_,l)=>'data-locale-link="'+l+'" href="'+relativeRoot+route(l)+'"');
 return h;
}
function generate({src,dist,content,legalContent,rows,updateMarkup,geoLex}){
 const cfg=config(),stats={surfaces:rows.length,locations:new Set(rows.map(r=>r.lat+','+r.lon)).size,cities:new Set(rows.map(r=>r.city)).size};
 const templates={home:fs.readFileSync(path.join(src,'index.html'),'utf8'),legal:fs.readFileSync(path.join(src,'legal/index.html'),'utf8')};
 function write(file,h){const p=path.join(dist,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,h);}
 for(const l of langs)for(const kind of ['home','legal'])write(l+'/'+(kind==='legal'?'legal/':'')+'index.html',render(templates[kind],kind,l,kind==='legal'?'../../':'../',content,legalContent,stats,cfg,false,updateMarkup,geoLex));
 for(const kind of ['home','legal'])write(kind==='legal'?'legal/index.html':'index.html',render(templates[kind],kind,'ru',kind==='legal'?'../':'./',content,legalContent,stats,cfg,true,updateMarkup,geoLex));
 // In review mode the crawler can see the noindex directive. robots.txt is not access control.
 write('robots.txt','User-agent: *\nAllow: /\n'+(cfg.index?'Sitemap: '+new URL('sitemap.xml',cfg.base).href+'\n':''));
 if(cfg.index){
  const urls=langs.flatMap(l=>[l+'/',l+'/legal/']);
  write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(p=>'<url><loc>'+escape(new URL(p,cfg.base).href)+'</loc></url>').join('')+'</urlset>\n');
 }
 console.log('Localized HTML: 6 routes + 2 legacy entries; indexing '+(cfg.index?'enabled':'disabled'));
}
module.exports={generate};
