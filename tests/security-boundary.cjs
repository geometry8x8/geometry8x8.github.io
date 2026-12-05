const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../src'),report=path.resolve(__dirname,'../reports');
const files=fs.readdirSync(path.join(root,'js')).filter(p=>p.endsWith('.mjs'));
for(const p of files){const s=fs.readFileSync(path.join(root,'js',p),'utf8');assert(!/\b(?:bindPopup|bindTooltip|setPopupContent|setTooltipContent)\s*\(/.test(s),'Unreviewed HTML popup/tooltip: '+p);}
const vendored=path.join(root,'vendor','leaflet.js');const license=path.join(root,'vendor','LICENSE-leaflet.txt');assert(fs.existsSync(license));assert(fs.readFileSync(vendored,'utf8').includes('1.9.4'));
const digest=crypto.createHash('sha256').update(fs.readFileSync(vendored)).digest('hex');
fs.mkdirSync(report,{recursive:true});fs.writeFileSync(path.join(report,'security-boundary.json'),JSON.stringify({leafletVersion:'1.9.4',sha256:digest,licensePresent:true,checkedModules:files.length,scope:'No popup/tooltip calls in application modules; not a full vulnerability scan',advisory:'CVE-2025-69993'},null,2));console.log('Security boundary check passed.');
