const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createInquiryHandler}=require('../server/inquiry-api.cjs');
(async()=>{
 const store=await fs.mkdtemp(path.join(os.tmpdir(),'gmtr-test-'));let handler;const s=http.createServer((q,r)=>handler(q,r));await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+s.address().port;handler=createInquiryHandler({store,origin,ids:new Set(['S1'])});
 const payload={schemaVersion:1,language:'ru',goal:'Synthetic test',city:'',start:'2026-12-12',end:'2026-12-19',period:'',budget:'',surfaceIds:['S1'],creative:null,contact:{name:'Test',company:'',email:'test@example.invalid',phone:''},testConsent:true,website:''};
 const key=crypto.randomUUID(),post=(p,k=crypto.randomUUID(),o=origin)=>fetch(origin+'/api/v1/inquiries',{method:'POST',headers:{Origin:o,'Content-Type':'application/json','Idempotency-Key':k},body:JSON.stringify(p)});
 try{
 let r=await post(payload,key);assert.equal(r.status,202);const first=await r.json();assert.equal(first.mode,'integration-test');
 r=await post(payload,key);assert.equal(r.status,202);assert.equal((await r.json()).id,first.id);
 r=await post({...payload,goal:'Changed'},key);assert.equal(r.status,409);
 r=await post({...payload,testConsent:false});assert.equal(r.status,400);
 r=await post({...payload,surfaceIds:['unknown']});assert.equal(r.status,400);
 r=await post({...payload,end:'2026-02-30'});assert.equal(r.status,400);
 r=await post({...payload,website:'bot'});assert.equal(r.status,400);
 r=await post(payload,crypto.randomUUID(),'https://example.invalid');assert.equal(r.status,403);
 assert.equal((await fs.readdir(store)).length,1);
 for(let i=0;i<4;i++)r=await post({...payload,goal:''});assert.equal(r.status,429);
 console.log('Inquiry API integration test passed: persistence, replay, conflict, validation, origin, anti-spam and rate limit.');
 }finally{await new Promise(r=>s.close(r));await fs.rm(store,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
