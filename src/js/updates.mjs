// Public approved updates only. Drafts are maintained outside the public source tree.
const langs={ru:0,ky:1,en:2};
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const localized=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(s=>typeof s==='string'&&s.trim().length>0&&s.length<=max);
export function validateUpdates(rows){
 if(!Array.isArray(rows))throw Error('Invalid updates collection');
 const ids=new Set();
 for(const x of rows){
  if(!x||x.approved!==true||typeof x.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(x.id)||ids.has(x.id)||typeof x.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isFinite(Date.parse(x.date))||new Date(x.date).toISOString().slice(0,10)!==x.date||!localized(x.category,60)||!localized(x.title,140)||!localized(x.summary,600))throw Error('Invalid or unapproved update');
  ids.add(x.id);
 }
 return rows;
}
export function updateMarkup(rows,lang){
 const i=langs[lang]??0,locale={ru:'ru-RU',ky:'ky-KG',en:'en-GB'}[lang]||'ru-RU';
 return [...validateUpdates(rows)].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,3).map(x=>{
  const date=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(x.date+'T00:00:00Z'));
  return '<article class="update-card" id="update-'+escape(x.id)+'"><div class="update-meta"><span class="pill">'+escape(x.category[i])+'</span><time datetime="'+escape(x.date)+'">'+escape(date)+'</time></div><h3>'+escape(x.title[i])+'</h3><p>'+escape(x.summary[i])+'</p></article>';
 }).join('');
}
export function renderUpdateCards(section,rows,lang){
 section.querySelector('#updates-grid').innerHTML=updateMarkup(rows,lang);section.hidden=!rows.length;
}
