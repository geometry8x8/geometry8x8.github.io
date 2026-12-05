const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path'),os=require('node:os');
const {createInquiryHandler}=require('../server/inquiry-api.cjs');
(async()=>{
 const root=path.resolve(__dirname,'../dist'),store=await fs.mkdtemp(path.join(os.tmpdir(),'gmtr-browser-'));
 const inventory=JSON.parse(await fs.readFile(path.join(root,'data/inventory.geojson'),'utf8'));
 const ids=new Set(inventory.features.filter(x=>x.geometry.type==='Point').map(x=>x.id));
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.geojson':'application/geo+json'};
 let handler,browser;
 const s=http.createServer(async(req,res)=>{
  if(req.url==='/api/v1/inquiries')return handler(req,res);
  if(req.url==='/data/inquiry-config.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({mode:'integration-test',schemaVersion:1}));return;}
  try{
   let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
   if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
   const data=await fs.readFile(p);res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(data);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+s.address().port;handler=createInquiryHandler({store,origin,ids});
 try{
  browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://tile.openstreetmap.org/**',r=>r.abort());
  await page.goto(origin+'/ru/');await page.waitForFunction(()=>document.querySelectorAll('.geo-row').length===38);
  await page.locator('#geo-city').selectOption('Балыкчы');await page.locator('.geo-row').first().click();await page.locator('#geo-detail .primary').click();
  await page.locator('#geo-brief').click();await page.locator('[data-campaign-step="0"]').click();
  await page.locator('#goal').fill('Синтетическая тестовая кампания');await page.locator('[data-campaign-step="2"]').click();
  await page.locator('#inquiry-send').waitFor({state:'visible'});
  await page.locator('#inquiry-send').click();assert((await page.locator('#form-status').innerText()).includes('Укажите имя'));
  await page.locator('#inquiry-name').fill('Тест');await page.locator('#inquiry-email').fill('test@example.invalid');await page.locator('#inquiry-send').click();
  assert((await page.locator('#form-status').innerText()).includes('Подтвердите'));
  await page.locator('#inquiry-consent').check();await page.locator('#inquiry-send').click();
  await page.waitForFunction(()=>/GMTR-T-[A-F0-9]{20}/.test(document.querySelector('#form-status').textContent));
  const files=await fs.readdir(store);assert.equal(files.length,1);
  const record=JSON.parse(await fs.readFile(path.join(store,files[0]),'utf8'));assert.equal(record.payload.contact.email,'test@example.invalid');assert.equal(record.payload.surfaceIds.length,1);
  await page.locator('#inquiry-send').click();await page.waitForFunction(()=>document.querySelector('#form-status').textContent.includes('уже принята'));
  assert.equal((await fs.readdir(store)).length,1);assert.deepEqual(errors,[]);
  console.log('Browser-to-API test passed with synthetic contact, selected surface, explicit test consent, receipt and duplicate protection.');
 }finally{await browser?.close();await new Promise(r=>s.close(r));await fs.rm(store,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
