// No network submission on the public review build. Test mode is loopback-only.
const root=new URL('../',import.meta.url);
export async function loadInquiryMode(){
 try{const r=await fetch(new URL('data/inquiry-config.json',root),{cache:'no-store'});
 const c=await r.json();return r.ok&&c.schemaVersion===1&&c.mode==='integration-test'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);}catch{return false;}
}
export function createInquiryClient(){
 let previous='',key='',accepted=false;
 return {async send(payload){
  const body=JSON.stringify(payload);
  if(body!==previous){previous=body;key=crypto.randomUUID();accepted=false;}
  if(accepted)return {already:true};
  const response=await fetch(new URL('api/v1/inquiries',root),{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json','Idempotency-Key':key},body,signal:AbortSignal.timeout(12000)});
  if(response.status===429)return {limited:true};
  if(response.status===400||response.status===409)return {invalid:true};
  if(!response.ok)throw Error('Unconfirmed');
  const result=await response.json();
  if(result.status!=='accepted'||result.mode!=='integration-test'||typeof result.id!=='string'||!/^GMTR-T-[A-F0-9]{20}$/.test(result.id))throw Error('Unconfirmed');
  accepted=true;return {id:result.id};
 }};
}
