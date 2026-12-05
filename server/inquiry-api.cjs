// Reference integration-test receiver. No production mode; bind to loopback only.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const MAX=16384,WINDOW=60000,LIMIT=10;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const str=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&(!required||v.trim().length>0);
const date=v=>v===''||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const obj=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
function validate(x,ids){
 if(!obj(x,['schemaVersion','language','goal','city','start','end','period','budget','surfaceIds','creative','contact','testConsent','website']))return false;
 if(x.schemaVersion!==1||!['ru','ky','en'].includes(x.language)||!str(x.goal,500,true)||!str(x.city,80)||!str(x.period,80)||!str(x.budget,80)||!date(x.start)||!date(x.end)||(x.start&&x.end&&x.end<x.start)||x.testConsent!==true||x.website!=='')return false;
 if(!Array.isArray(x.surfaceIds)||x.surfaceIds.length>100||new Set(x.surfaceIds).size!==x.surfaceIds.length||!x.surfaceIds.every(id=>typeof id==='string'&&ids.has(id)))return false;
 const c=x.contact;if(!obj(c,['name','company','email','phone'])||!str(c.name,100,true)||!str(c.company,150)||!str(c.email,254)||!str(c.phone,32)||(!c.email&&!c.phone))return false;
 if(c.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))return false;
 if(c.phone&&(!/^\+?[0-9 ()-]{7,32}$/.test(c.phone)||c.phone.replace(/\D/g,'').length<7))return false;
 const m=x.creative;if(m!==null&&(!obj(m,['w','h','duration','kind'])||!['image','video'].includes(m.kind)||!Number.isInteger(m.w)||!Number.isInteger(m.h)||m.w<=0||m.h<=0||m.w*m.h>40000000||(m.kind==='image'?m.duration!==null:!Number.isFinite(m.duration)||m.duration<=0||m.duration>86400)))return false;
 return true;
}
async function readBody(req){
 let n=0,parts=[];for await(const chunk of req){n+=chunk.length;if(n>MAX)throw Error('too-large');parts.push(chunk);}
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
function createInquiryHandler({store,origin,ids}){
 if(!path.isAbsolute(store)||!origin||!(ids instanceof Set))throw Error('Invalid receiver configuration');
 const o=new URL(origin);if(o.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(o.hostname)||o.origin!==origin)throw Error('Integration test origin only');
 const rate=new Map();
 const reply=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
 return async(req,res)=>{
  if(req.url!=='/api/v1/inquiries'){reply(res,404,{error:'not-found'});return;}
  if(req.method!=='POST'){res.setHeader('Allow','POST');reply(res,405,{error:'method'});return;}
  if(req.headers.origin!==origin||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'){reply(res,403,{error:'origin'});return;}
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){reply(res,415,{error:'content-type'});return;}
  const key=req.headers['idempotency-key'];if(typeof key!=='string'||!uuid.test(key)){reply(res,400,{error:'key'});return;}
  if(Number(req.headers['content-length'])>MAX){reply(res,413,{error:'size'});req.resume();return;}
  const now=Date.now(),ip=req.socket.remoteAddress||'local';for(const [k,v] of rate)if(now-v.start>=WINDOW)rate.delete(k);
  let bucket=rate.get(ip);if(!bucket){bucket={start:now,count:0};rate.set(ip,bucket);}if(++bucket.count>LIMIT){res.setHeader('Retry-After','60');reply(res,429,{error:'rate'});return;}
  let body;try{body=await readBody(req);}catch{if(!res.destroyed)reply(res,400,{error:'body'});return;}
  if(!validate(body,ids)){reply(res,400,{error:'validation'});return;}
  const digest=crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex'),safeKey=key.toLowerCase();
  const id='GMTR-T-'+crypto.createHash('sha256').update(safeKey).digest('hex').slice(0,20).toUpperCase(),target=path.join(store,safeKey+'.json');
  let tmp;
  try{
   await fs.mkdir(store,{recursive:true,mode:0o700});
   tmp=path.join(store,crypto.randomUUID()+'.tmp');
   const record={id,digest,mode:'integration-test',receivedAt:new Date().toISOString(),payload:body};
   const handle=await fs.open(tmp,'wx',0o600);try{await handle.writeFile(JSON.stringify(record));await handle.sync();}finally{await handle.close();}
   try{await fs.link(tmp,target);}catch(e){if(e.code!=='EEXIST')throw e;const saved=JSON.parse(await fs.readFile(target,'utf8'));if(saved.digest!==digest){reply(res,409,{error:'idempotency-conflict'});return;}}
   reply(res,202,{status:'accepted',mode:'integration-test',id});
  }catch{reply(res,503,{error:'storage-unavailable'});}finally{if(tmp)await fs.unlink(tmp).catch(()=>{});}
 };
}
module.exports={createInquiryHandler,validate};
