const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const registry=JSON.parse(fs.readFileSync(path.join(root,'docs/release-status.json'),'utf8'));
function validate(){
 assert.equal(registry.schemaVersion,1);assert.equal(typeof registry.publicationAuthorized,'boolean');
 const states=new Set(['verified-review','partial','blocked','deferred']);
 for(const [rows,prefix,count] of [[registry.tasks,'W',33],[registry.gates,'R',12]]){
  assert.equal(rows.length,count);const ids=new Set(rows.map(x=>x.id));assert.equal(ids.size,count);
  for(let i=1;i<=count;i++)assert(ids.has(prefix+String(i).padStart(2,'0')));
  for(const x of rows)assert(states.has(x.status)&&x.title&&x.next);
 }
 return registry.gates.filter(x=>x.status!=='verified-review');
}
const remaining=validate();
if(process.argv.includes('--publish-review')){
 const p=registry.publicReview;assert.equal(p?.authorized,true);assert.equal(p.baseUrl,'https://geometry8x8.github.io/');assert.equal(registry.publicationAuthorized,false);assert(/^[a-f0-9]{40}$/.test(p.validatedCommit));assert(Number.isInteger(p.validatedRunId));console.log('Authorized static review publication only');
}else if(process.argv.includes('--publish')){
 console.error('PUBLICATION BLOCKED: RC5 is a review release. Production workflow and explicit owner approval are required.');
 console.error(remaining.map(x=>x.id+' '+x.title).join('\n'));process.exitCode=1;
}else{
 assert.equal(registry.publicationAuthorized,false,'Review must not authorize publication');
 const counts=Object.fromEntries(['verified-review','partial','blocked','deferred'].map(s=>[s,registry.tasks.filter(x=>x.status===s).length]));
 console.log(JSON.stringify({release:registry.release,publicationAuthorized:false,counts,remainingGates:remaining.length}));
}
