// Immutable file-level checksum manifest for the exact tested review checkout.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'..');
function inventory(dir){
 const out=[];
 function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){
  const full=path.join(p,e.name);if(e.isDirectory())walk(full);else{
   assert(e.isFile(),'Non-regular artifact entry: '+full);
   const buf=fs.readFileSync(full);out.push({path:path.relative(dir,full).split(path.sep).join('/'),bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex')});
  }
 }}
 walk(dir);return out.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
const args=process.argv.slice(2);
if(args[0]==='verify'){
 assert(args.length===3,'Usage: verify DIST MANIFEST');const m=JSON.parse(fs.readFileSync(args[2],'utf8'));
 assert.equal(m.schemaVersion,1);assert.equal(m.publicationAuthorized,false);
 assert.deepEqual(inventory(path.resolve(args[1])),m.files,'Artifact checksum or file list mismatch');console.log('Manifest verified: '+m.files.length+' files; '+m.commit);
}else{
 const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim();assert(/^[a-f0-9]{40}$/.test(commit));
 const files=inventory(path.join(repo,'dist'));assert(files.length>0);
 const m={schemaVersion:1,release:'2.0-RC5',commit,ciRunId:process.env.GITHUB_RUN_ID||null,publicationAuthorized:false,files};
 const out=path.join(repo,'reports');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'release-manifest.json'),JSON.stringify(m,null,2)+'\n');console.log('Manifest generated for '+files.length+' files');
}
