// Initial axe baseline. Findings are recorded, not treated as a conformance certificate.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),reportDir=path.resolve(__dirname,'../reports');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.geojson':'application/geo+json'};
const server=http.createServer((req,res)=>{try{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
(async()=>{
 let browser;const reports=[];await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{browser=await chromium.launch({headless:true});
  for(const lang of ['ru','ky','en'])for(const theme of ['light','dark']){
   // CSP bypass only for injecting the audit script in this isolated browser.
   const page=await browser.newPage({viewport:{width:lang==='ky'?390:1440,height:900},colorScheme:theme,bypassCSP:true,reducedMotion:'reduce'});
   await page.route('https://tile.openstreetmap.org/**',r=>r.abort());
   await page.goto(base+'/'+lang+'/');await page.waitForFunction(()=>document.querySelectorAll('.geo-row').length>0);
   await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const audit=async label=>{const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));reports.push({lang,theme,label,violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:result.incomplete.map(v=>({id:v.id,nodes:v.nodes.length,targets:v.nodes.map(n=>({target:n.target,summary:n.failureSummary||null}))})),passed:result.passes.length});};
   await audit('homepage');
   if(lang==='ru'){
    await page.locator('#geo-city').selectOption('Балыкчы');await page.locator('.geo-row').first().click();await page.locator('#geo-detail .primary').click();
    await page.locator('.geo-row').nth(1).click();await page.locator('#geo-detail .primary').click();await page.locator('#geo-compare').click();await audit('compare-dialog');await page.locator('#compare .close').click();
   }
   if(lang==='ru'){await page.locator('[data-open]').filter({visible:true}).first().click();await page.waitForSelector('#brief[open]');await audit('campaign-dialog');await page.locator('#brief .close').click();}
   await page.goto(base+'/'+lang+'/legal/');await page.waitForSelector('#legal-nav a');await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});await audit('legal');
   await page.close();
  }
  assert.equal(reports.length,16);
  fs.mkdirSync(reportDir,{recursive:true});fs.writeFileSync(path.join(reportDir,'accessibility.json'),JSON.stringify(reports,null,2));
  console.log(JSON.stringify(reports.map(r=>({lang:r.lang,theme:r.theme,label:r.label,violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length})),manual:r.incomplete.length,passed:r.passed})),null,2));
  const violations=reports.flatMap(r=>r.violations);assert.equal(violations.length,0,'Confirmed axe violations; inspect reports/accessibility.json');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
