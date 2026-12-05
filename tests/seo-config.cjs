// Isolated synthetic public URL configuration. Never modifies the review dist.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
(async()=>{
 const src=path.resolve(__dirname,'../src'),dist=fs.mkdtempSync(path.join(os.tmpdir(),'gmtr-seo-'));
 const content=JSON.parse(fs.readFileSync(path.join(src,'data/content.json'),'utf8'));
 const {parseInventory}=await import('../src/js/inventory.mjs'),rows=parseInventory(JSON.parse(fs.readFileSync(path.join(src,'data/inventory.geojson'),'utf8')));
 const {legalContent}=await import('../src/js/legal-content.mjs'),{geoLex}=await import('../src/js/map-content.mjs'),{updateMarkup}=await import('../src/js/updates.mjs');
 const {generate}=require('../scripts/localize.cjs'),params={src,dist,content,legalContent,rows,updateMarkup,geoLex};
 try{
  process.env.GMTR_ALLOW_INDEX='1';delete process.env.GMTR_PUBLIC_BASE_URL;assert.throws(()=>generate(params),/approved public HTTPS/);
  process.env.GMTR_PUBLIC_BASE_URL='http://example.invalid/';assert.throws(()=>generate(params),/HTTPS base URL/);
  const base='https://example.invalid/preview/';process.env.GMTR_PUBLIC_BASE_URL=base;generate(params);
  const routes=['ru/','ky/','en/','ru/legal/','ky/legal/','en/legal/'];
  for(const route of routes){
   const h=fs.readFileSync(path.join(dist,route,'index.html'),'utf8'),suffix=route.endsWith('legal/')?'legal/':'';
   assert(h.includes('name="robots" content="index, follow"'));assert(h.includes('rel="canonical" href="'+base+route+'"'));
   for(const lang of ['ru','ky','en'])assert(h.includes('hreflang="'+lang+'" href="'+base+lang+'/'+suffix+'"'));
   assert(h.includes('hreflang="x-default" href="'+base+'ru/'+suffix+'"'));
  }
  for(const r of ['index.html','legal/index.html'])assert(fs.readFileSync(path.join(dist,r),'utf8').includes('noindex, follow'));
  const xml=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');assert.equal((xml.match(/<loc>/g)||[]).length,6);for(const r of routes)assert(xml.includes('<loc>'+base+r+'</loc>'));
  assert(fs.readFileSync(path.join(dist,'robots.txt'),'utf8').includes('Sitemap: '+base+'sitemap.xml'));
  const real=path.resolve(__dirname,'../dist');assert(!fs.existsSync(path.join(real,'sitemap.xml')));assert(!fs.readFileSync(path.join(real,'index.html'),'utf8').includes('example.invalid'));
  console.log('SEO configuration test passed: six routes, canonicals, alternate links, sitemap, review isolation.');
 }finally{fs.rmSync(dist,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
