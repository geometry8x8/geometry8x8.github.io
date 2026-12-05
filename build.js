const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const src=path.join(__dirname,'src'),dist=path.join(__dirname,'dist');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
(async()=>{
 const {parseInventory}=await import('./src/js/inventory.mjs');
 const geoRows=parseInventory(JSON.parse(fs.readFileSync(path.join(src,'data/inventory.geojson'),'utf8')));
 const ids=new Set();
 for(const r of geoRows){
  if(!r.id||ids.has(r.id)||!r.city||!r.address||!Number.isFinite(r.lat)||!Number.isFinite(r.lon)||Math.abs(r.lat)>90||Math.abs(r.lon)>180)throw Error('Invalid surface '+r.id);
  ids.add(r.id);
  if(typeof r.estimated!=='boolean'||!Number.isFinite(r.bearing)||r.bearing<0||r.bearing>=360)throw Error('Invalid orientation '+r.id);
  if(!Array.isArray(r.sector)||r.sector.length<4||!r.sector.every(p=>p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90)||JSON.stringify(r.sector[0])!==JSON.stringify(r.sector.at(-1)))throw Error('Invalid sector '+r.id);
  if(!Number.isFinite(r.w)||!Number.isFinite(r.h)||r.w<0||r.h<0||Boolean(r.w)!==Boolean(r.h))throw Error('Invalid resolution '+r.id);
 }
 if(!ids.size)throw Error('Empty inventory');
 for(const f of walk(src)){
  if(f.endsWith('.mjs'))execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
  if(f.endsWith('.html')){
   const h=fs.readFileSync(f,'utf8'),ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
   if(new Set(ids).size!==ids.length)throw Error('Duplicate HTML ID '+f);
   for(const [,p] of h.matchAll(/(?:src|href)="((?:\.\/|\.\.\/)[^"#?]+)"/g))if(!/^(?:\.\.\/|\.\/)(?:ru|ky|en)\//.test(p)&&!fs.existsSync(path.resolve(path.dirname(f),p)))throw Error('Missing asset '+p+' in '+f);
  }
 }
 const content=JSON.parse(fs.readFileSync(path.join(src,'data/content.json'),'utf8'));
 if(content.schemaVersion!==1||!content.texts.every(t=>Array.isArray(t)&&t.length===3&&t.every(s=>typeof s==='string'))||content.formats.length!==content.photos.length)throw Error('Invalid localized content');
 const {photos}=content,{locations}=await import('./src/js/studio-data.mjs');
 for(const p of [...photos,...locations.map(l=>l.src)])if(!fs.existsSync(path.resolve(src,p)))throw Error('Missing media '+p);
 fs.rmSync(dist,{recursive:true,force:true});fs.cpSync(src,dist,{recursive:true});
 const {legalContent}=await import('./src/js/legal-content.mjs');
 const {validateUpdates,updateMarkup}=await import('./src/js/updates.mjs');validateUpdates(content.updates);
 const {geoLex}=await import('./src/js/map-content.mjs');
 require('./scripts/localize.cjs').generate({src,dist,content,legalContent,rows:geoRows,updateMarkup,geoLex});
 for(const file of walk(dist).filter(p=>p.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');for(const [,p] of html.matchAll(/(?:src|href)="((?:\.\/|\.\.\/)[^"#?]+)"/g))if(!fs.existsSync(path.resolve(path.dirname(file),p)))throw Error('Missing generated link '+p+' in '+file);}
 console.log('Built dist: '+ids.size+' surfaces, '+new Set(geoRows.map(r=>r.lat+','+r.lon)).size+' locations. Review build; not production approval.');
})().catch(e=>{console.error(e);process.exitCode=1;});
