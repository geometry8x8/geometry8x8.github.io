// Public inventory gateway; the UI uses the normalized surface model, not storage-specific fields.
// Replace the URL/provider when the corporate inventory API is available.
const endpoint=new URL('../data/inventory.geojson',import.meta.url);
const coord=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
export function parseInventory(doc){
 if(doc?.type!=='FeatureCollection'||doc.schemaVersion!==1||!Array.isArray(doc.features))throw Error('Unsupported public inventory');
 const rows=new Map(),sectors=new Map(),ids=new Set();
 for(const f of doc.features){
  const p=f.properties,g=f.geometry;
  if(f.type!=='Feature'||typeof f.id!=='string'||!f.id||ids.has(f.id)||!p||!g)throw Error('Invalid inventory feature');
  ids.add(f.id);
  if(p.kind==='surface'&&g.type==='Point'){
   if(!coord(g.coordinates)||typeof p.city!=='string'||!p.city.trim()||typeof p.address!=='string'||!p.address.trim()||typeof p.temporary!=='boolean'||!/^[A-Za-z0-9_-]{1,128}$/.test(f.id)||typeof p.landmark!=='string'||!['Стела','Кровля'].includes(p.type)||!Number.isFinite(p.bearing)||p.bearing<0||p.bearing>=360||typeof p.estimated!=='boolean'||!Number.isInteger(p.w)||!Number.isInteger(p.h)||p.w<0||p.h<0||Boolean(p.w)!==Boolean(p.h))throw Error('Invalid surface '+f.id);
   rows.set(f.id,{id:f.id,temporary:p.temporary===true,city:p.city,address:p.address,landmark:p.landmark||'',type:p.type,bearing:p.bearing,estimated:p.estimated,w:p.w,h:p.h,lon:g.coordinates[0],lat:g.coordinates[1]});
  }else if(p.kind==='sector'&&g.type==='Polygon'){
   const ring=g.coordinates?.[0];if(typeof p.surface_id!=='string'||sectors.has(p.surface_id)||g.coordinates.length!==1||!Array.isArray(ring)||ring.length<4||!ring.every(coord)||JSON.stringify(ring[0])!==JSON.stringify(ring.at(-1)))throw Error('Invalid sector '+f.id);
   sectors.set(p.surface_id,ring);
  }else throw Error('Unsupported feature '+f.id);
 }
 for(const id of sectors.keys())if(!rows.has(id))throw Error('Orphan sector '+id);
 if(!rows.size||rows.size!==sectors.size)throw Error('Incomplete inventory');
 return [...rows.values()].map(row=>({...row,sector:sectors.get(row.id)}));
}
export async function loadInventory(){
 const response=await fetch(endpoint,{cache:'no-cache',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Inventory unavailable: '+response.status);
 return parseInventory(await response.json());
}
