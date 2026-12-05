// Deterministic checks: budget and structural quality. This is not a live performance audit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),reportDir=path.resolve(__dirname,'../reports');
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?files(path.join(dir,x.name)):[path.join(dir,x.name)]);
(async()=>{
 const {parseInventory}=await import('../src/js/inventory.mjs');
 const source=JSON.parse(fs.readFileSync(path.join(root,'data/inventory.geojson'),'utf8')),rows=parseInventory(source);
 const byCity={};for(const r of rows)byCity[r.city]=(byCity[r.city]||0)+1;
 const locations=new Set(rows.map(r=>r.lat+','+r.lon)).size;
 const quality={sourceDate:source.sourceDate,surfaces:rows.length,locations,byCity,temporaryIds:rows.filter(r=>r.temporary).length,unknownResolution:rows.filter(r=>!r.w||!r.h).length,estimatedOrientation:rows.filter(r=>r.estimated).length,notes:['Structural check only; physical inventory, photos, audience and specifications require owner verification.']};
 const gaps=rows.map(r=>({surfaceId:r.id,temporaryId:r.temporary,city:r.city,address:r.address,resolution:r.w&&r.h?r.w+' × '+r.h:null,estimatedOrientation:r.estimated,photoMatch:'unverified',audience:'unverified',missing:[...(r.temporary?['permanent_id']:[]),...(!r.w||!r.h?['resolution']:[]),...(r.estimated?['orientation']:[])]}));
 const all=files(root),size=p=>fs.statSync(p).size,sum=a=>a.reduce((s,p)=>s+size(p),0);
 const totals={dist:sum(all),media:sum(files(path.join(root,'assets'))),scripts:sum(all.filter(p=>/\.(mjs|js)$/.test(p))),maxHtml:Math.max(...all.filter(p=>p.endsWith('.html')).map(size))};
 const limits={dist:1800000,media:500000,scripts:400000,maxHtml:120000};
 for(const k of Object.keys(limits))assert(totals[k]<=limits[k],k+' budget exceeded: '+totals[k]);
 const routes=['','legal/','ru/','ky/','en/','ru/legal/','ky/legal/','en/legal/'];
 for(const route of routes){
  const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
  assert(/<main\b/.test(html)&&/<\/main>/.test(html),'Missing main: '+route);
  assert(/class="skip-link"/.test(html),'Missing skip link: '+route);
  assert(/name="robots" content="noindex, follow"/.test(html),'Unexpected indexing: '+route);
  assert(/object-src 'none'/.test(html)&&/form-action 'none'/.test(html),'CSP changed: '+route);
  assert(!/<script\b[^>]*src="https?:/i.test(html),'Unexpected remote JS: '+route);
  assert(!/<iframe\b/i.test(html),'Unexpected iframe: '+route);
 }
 assert(!all.some(p=>/\/(server|tests|docs|reports)\//.test(p.slice(root.length))),'Private build artifacts in dist');
 assert.equal(JSON.parse(fs.readFileSync(path.join(root,'data/inquiry-config.json'),'utf8')).mode,'review');
 fs.mkdirSync(reportDir,{recursive:true});
 fs.writeFileSync(path.join(reportDir,'inventory-verification.json'),JSON.stringify({sourceDate:source.sourceDate,rows:gaps},null,2));
 const csv=s=>'"'+String(s??'').replaceAll('"','""').replace(/^[=+@-]/,"'$&")+'"';
 fs.writeFileSync(path.join(reportDir,'inventory-verification.csv'),'\ufeff'+[['surface_id','city','address','resolution','missing','photo_match','audience'],...gaps.map(x=>[x.surfaceId,x.city,x.address,x.resolution,x.missing.join('; '),x.photoMatch,x.audience])].map(r=>r.map(csv).join(',')).join('\r\n'));
 fs.writeFileSync(path.join(reportDir,'release-quality.json'),JSON.stringify({quality,totals,limits,routes:routes.length},null,2));
 console.log(JSON.stringify({quality,totals,limits,routes:routes.length},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
