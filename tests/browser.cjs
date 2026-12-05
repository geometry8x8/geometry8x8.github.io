const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 if(!fs.existsSync(p)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
});
const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=','base64');
(async()=>{
 let browser;
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/png',body:tile}));
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelectorAll('.geo-row').length===38);
  assert.equal(await page.locator('#stats-surfaces').innerText(),'38');
  assert.equal(await page.locator('#stats-locations').innerText(),'31');
  assert.equal(await page.locator('#stats-cities').innerText(),'3');
  assert(!(await page.locator('.mobile-campaign').isVisible()));
  await page.locator('#showcase-next').click();
  await page.waitForFunction(()=>document.querySelector('#hero-showcase').dataset.activeSlide==='1');
  await page.waitForTimeout(950);
  await page.locator('[data-slide="2"]').click();
  await page.waitForFunction(()=>document.querySelector('#hero-showcase').dataset.activeSlide==='2');
  await page.waitForTimeout(950);
  await page.locator('#showcase-next').click();
  await page.waitForFunction(()=>document.querySelector('#hero-showcase').dataset.activeSlide==='0');
  await page.locator('#geo-map').scrollIntoViewIfNeeded();
  await page.waitForSelector('.gmtr-map-marker');
  assert(await page.locator('.leaflet-container').count()===1);
  await page.locator('#geo-list').hover();await page.mouse.wheel(0,320);
  await page.waitForFunction(()=>document.querySelector('#geo-list').scrollTop>0);
  await page.locator('#geo-map').hover({position:{x:180,y:180}});
  const before=await page.locator('#geo-map .leaflet-tile').first().getAttribute('src');
  const beforeZoom=Number(new URL(before).pathname.split('/')[1]);
  await page.mouse.wheel(0,-480);
  await page.waitForFunction(z=>[...document.querySelectorAll('#geo-map .leaflet-tile')].some(t=>Number(new URL(t.src).pathname.split('/')[1])>z),beforeZoom);

  await page.locator('#geo-city').selectOption('Бишкек');
  assert.equal(await page.locator('.geo-row').count(),24);
  await page.locator('#geo-city').selectOption('Балыкчы');
  assert.equal(await page.locator('.geo-row').count(),2);
  await page.locator('.geo-row').first().click();
  await page.waitForSelector('.leaflet-overlay-pane path');
  assert(!/Азимут|Направление \(реестр\)/.test(await page.locator('#geo-detail').innerText()));
  await page.locator('#geo-detail .primary').click();
  assert((await page.locator('#geo-picked').innerText()).includes('1'));
  await page.locator('#geo-brief').click();assert(await page.locator('#brief').isVisible());
  const download=page.waitForEvent('download');
  await page.locator('#form button[type=submit]').click();
  const d=await download, file=await d.path();
  assert((await fs.promises.readFile(file,'utf8')).includes('Балыкчы'));
  await page.locator('#brief .close').click();
  await page.locator('#preview-file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:tile});
  await page.waitForFunction(()=>document.querySelector('#preview-status').textContent.length>0);
  await page.locator('[data-view=real]').click();
  assert.equal(await page.locator('#photo-overlays canvas').count(),2);
  await page.locator('#theme').click();const theme=await page.locator('body').getAttribute('data-theme');
  await page.locator('#language').click();await page.locator('[data-lang=ky]').click();
  assert.equal(await page.locator('html').getAttribute('lang'),'ky');
  await page.locator('#language').click();await page.locator('[data-lang=en]').click();
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.lang==='en');
  assert.equal(await page.locator('body').getAttribute('data-theme'),theme);
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:850});
   await page.waitForTimeout(80);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);
  }
  await page.setViewportSize({width:390,height:850});
  await page.locator('#menu-toggle').click();
  assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'true');
  await page.locator('#site-nav a[href="#formats"]').click();
  assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
  await page.locator('#menu-toggle').click();await page.keyboard.press('Escape');
  assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
  for(const lang of ['ru','ky','en']){
   await page.locator('#language').click();await page.locator('[data-lang='+lang+']').click();
   await page.setViewportSize({width:1440,height:900});
   assert(await page.evaluate(()=>[...document.querySelectorAll('.section-title h2')].every(h=>h.scrollWidth<=h.clientWidth+1)));
   await page.setViewportSize({width:320,height:850});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow '+lang);
  }
  await page.locator('#legal-link').click();
  await page.waitForURL('**/legal/');await page.waitForSelector('#legal-nav a');
  await page.locator('#menu-toggle').click();assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'true');await page.keyboard.press('Escape');
  assert.equal(await page.locator('#legal-nav a').count(),6);
  await page.locator('#legal-nav a[href="#terms"]').click();
  await page.waitForFunction(()=>document.querySelector('#legal-title').textContent==='Terms of use');
  await page.locator('#legal-back').click();await page.waitForURL('**/#top');
  assert.deepEqual(errors,[]);
  console.log('Browser smoke test passed: catalog, filter, sector, shortlist, download, creative, locales, theme, layout, legal pages. Tiles are mocked, not a live provider test.');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
