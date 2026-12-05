// Leaflet 1.9.4 is vendored locally. Only the tile provider is remote.
// The sector is an indicative facing direction, NOT a surveyed visibility or audience area.
const TILE_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
export function createCityMap(host,{onSelect,onStatus,label}){
 let map,markers,sectors,tiles,rows=[],selected=null,picked=new Set(),status='loading',pendingFit=true,visible=false;
 let fitRows=null,focusRow=null,failed=0,loaded=0;
 const report=s=>{status=s;onStatus(status);};
 const at=x=>[x.lat,x.lon];
 const bounds=items=>L.latLngBounds(items.map(at));
 function paint(){
  if(!map)return;
  markers.clearLayers();sectors.clearLayers();
  const zoom=map.getZoom(), groups=[];
  for(const row of rows){
   const p=map.latLngToContainerPoint(at(row));
   if(!map.getBounds().pad(.15).contains(at(row)))continue;
   const radius=zoom>=17?18:39;
   let g=groups.find(v=>v.center.distanceTo(p)<radius);
   if(g){const n=g.items.length;g.center=g.center.multiplyBy(n).add(p).divideBy(n+1);g.items.push(row);}
   else groups.push({center:p,items:[row]});
  }
  for(const group of groups){
   const items=group.items,n=items.length,first=items[0],active=items.some(x=>x.id===selected),chosen=items.some(x=>picked.has(x.id));
   const cls='gmtr-map-marker'+(active?' is-active':'')+(chosen?' is-picked':'')+(n>1?' is-cluster':'');
   const angle=Number.isFinite(first.bearing)?first.bearing:0;
   const face=zoom>=17&&n===1;
   const markup=n>1?'<span class="'+cls+'">'+n+'</span>':face?'<span class="'+cls+' is-face"><span class="face-arrow" style="transform:rotate('+angle+'deg)"><i></i></span></span>':'<span class="'+cls+'"><i></i></span>';
   const pos=n>1?bounds(items).getCenter():at(first);
   const marker=L.marker(pos,{icon:L.divIcon({className:'gmtr-map-icon',html:markup,iconSize:[36,36],iconAnchor:[18,18]}),title:items.map(label).join(' / '),alt:items.map(label).join(' / '),keyboard:true,riseOnHover:true}).addTo(markers);
   marker.getElement()?.setAttribute('aria-label',items.map(label).join(' / '));
   marker.on('click',()=>{
    const distinct=new Set(items.map(x=>x.lat+','+x.lon)).size;
    if(n>1&&distinct>1&&map.getZoom()<18){map.fitBounds(bounds(items),{padding:[45,45],maxZoom:18,animate:false});if(map.getZoom()===zoom)map.setZoom(Math.min(19,zoom+1));return;}
    const i=items.findIndex(x=>x.id===selected);onSelect(items[(i+1)%n]);
   });
  }
  const active=rows.find(x=>x.id===selected);
  if(active&&Array.isArray(active.sector)&&active.sector.length>=4){
   L.polygon(active.sector.map(([lon,lat])=>[lat,lon]),{color:'#e93b48',weight:2,fillOpacity:.27,dashArray:active.estimated?'5 4':null,interactive:false}).addTo(sectors);
  }
 }
 function fitNow(items){if(!map||!items.length)return;map.stop();map.fitBounds(bounds(items),{padding:[36,36],maxZoom:15,animate:false});}
 function focusNow(row){if(!map)return;map.stop();map.setView(at(row),Math.max(18,map.getZoom()),{animate:false});}
 function init(){
  if(map)return;
  if(!window.L){report('mapLibraryError');return;}
  map=L.map(host,{zoomControl:false,scrollWheelZoom:true,zoomAnimation:false,minZoom:3,maxZoom:19,attributionControl:true,keyboard:true});
  map.attributionControl.setPrefix(false);
  map.setView([42.8746,74.5698],12);
  tiles=L.tileLayer(TILE_URL,{maxZoom:19,attribution:TILE_ATTR,referrerPolicy:'strict-origin-when-cross-origin',updateWhenIdle:true,keepBuffer:1});
  tiles.on('loading',()=>{failed=0;loaded=0;report('loading');});
  tiles.on('tileload',()=>{loaded++;if(!failed&&(status==='loading'||status==='mapError'))report('');});
  tiles.on('tileerror',()=>{failed++;if(!loaded)report('mapError');else report('mapPartial');});
  tiles.on('load',()=>report(failed?(loaded?'mapPartial':'mapError'):''));
  tiles.addTo(map);sectors=L.layerGroup().addTo(map);markers=L.layerGroup().addTo(map);
  map.on('moveend zoomend',paint);
  if(focusRow)focusNow(focusRow);else if(pendingFit)fitNow(fitRows||rows);
  pendingFit=false;focusRow=null;paint();
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(host);
 }
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){visible=true;observer.disconnect();init();}},{rootMargin:'160px'});observer.observe(host);}
 else {visible=true;queueMicrotask(init);}
 return {
  render(r,s,p){rows=r;selected=s;picked=new Set(p);if(visible&&!map)init();if(map)paint();},
  fit(r){fitRows=r;pendingFit=true;if(map){fitNow(r);pendingFit=false;}},
  focus(x){focusRow=x;if(map){focusNow(x);focusRow=null;}},
  zoom(delta){if(!map){visible=true;init();}if(map)map.setZoom(map.getZoom()+delta);},
  invalidate(){map?.invalidateSize({pan:false});},
  retry(){if(!map){visible=true;init();return;}failed=0;loaded=0;report('loading');tiles.redraw();},
  refreshStatus(){onStatus(status);}
 };
}
