"use strict";
(async function(){
const host=$("geo-map"), note=$("map-notice"), locationPane=$("map-location"), list=$("map-list"), city=$("map-city"), type=$("map-format"), search=$("map-search");
let map=null,markerLayer=null,sectorLayer=null;
let locations=[],sectors=new Map(),loc=null,face=null;
function textNote(value){note.textContent=value;note.hidden=!value;}
function locLabel(item){return item.properties.city+" · "+item.properties.address+(item.properties.label?" · "+item.properties.label:"");}
function latLon(item){return [item.geometry.coordinates[1],item.geometry.coordinates[0]];}
function filtered(){
  const query=norm(search.value);
  return locations.filter(x=>(!city.value||x.properties.city===city.value)&&(!type.value||x.properties.surfaces.some(p=>p.format===type.value))&&(!query||norm([locLabel(x),...x.properties.surfaces.map(y=>y.name)].join(" ")).includes(query)));
}
function fit(){
  if(!map)return;
  const arr=filtered();
  if(arr.length)map.fitBounds(arr.map(latLon),{padding:[32,32],maxZoom:14,animate:false});
}
function surfaceToggles(){
  locationPane.querySelectorAll("button[data-pick]").forEach(b=>{
    const pressed=selected.has(b.dataset.pick);
    b.setAttribute("aria-pressed",String(pressed));b.textContent=pressed?"В подборе":"Добавить";
  });
}
function drawDetails(){
  locationPane.replaceChildren();
  if(!loc){locationPane.append(el("p","loc-hint","Выберите точку на карте или в списке, чтобы увидеть её поверхности."));return;}
  locationPane.append(el("h4","",locLabel(loc)));
  for(const p of loc.properties.surfaces){
    const row=el("div","map-surface");
    const info=el("div");
    const title=p.name===loc.properties.address?p.format:p.name+" · "+p.format;
    info.append(el("strong","",title),el("small","",p.direction||"Направление не указано"));
    const actions=el("div","map-surface-actions");
    const button=btn("button outline mini",face===p.id?"Сектор показан":"Показать сектор",()=>selectFace(p.id),{"aria-pressed":String(face===p.id),id:"show-"+p.id});
    button.disabled=!map||!sectors.has(p.id);
    if(!map)button.textContent="Карта недоступна";
    const choice=btn("button outline mini","Добавить",()=>toggle(p.id,"map"),{"data-pick":p.id,"aria-label":"Выбор: "+title+" · "+p.direction});
    actions.append(button,choice);row.append(info,actions);locationPane.append(row);
  }
  if(face&&sectors.get(face)?.properties.estimated)locationPane.append(el("p","sector-note","Пунктир: направление ориентировочное, точный азимут не подтверждён."));
  surfaceToggles();
}
function selectFace(id){
  if(!map||!loc||!sectors.has(id))return;
  face=id;
  const shape=sectors.get(id),approx=shape.properties.estimated;
  sectorLayer.clearLayers();
  const layer=L.geoJSON(shape,{style:{weight:2,color:approx?"#e98028":"#d42841",fillOpacity:.28,dashArray:approx?"6 5":null},interactive:false}).addTo(sectorLayer);
  map.fitBounds(layer.getBounds().extend(latLon(loc)),{padding:[65,65],maxZoom:18,animate:false});
  drawDetails();focusBy("show-"+id);
}
function choose(item,pan=true){
  loc=item;face=null;sectorLayer?.clearLayers();
  if(map&&pan)map.setView(latLon(item),Math.max(15,map.getZoom()),{animate:false});
  drawDetails();
  [...list.children].forEach(n=>n.setAttribute("aria-pressed",String(n.dataset.loc===item.id)));
  drawMarkers();
}
function markersWeight(n){return n>9?"large":"";}
function drawMarkers(){
  if(!map||!markerLayer)return;
  markerLayer.clearLayers();
  const inputs=filtered(), zoom=map.getZoom(),groups=[];
  for(const point of inputs){
    const pix=map.project(latLon(point),zoom), fixed=zoom>=16||loc?.id===point.id;
    const group=fixed?null:groups.find(g=>!g.fixed&&g.center.distanceTo(pix)<48);
    if(group){
      const n=group.items.length;
      group.center=group.center.multiplyBy(n).add(pix).divideBy(n+1);group.items.push(point);
    }else groups.push({items:[point],center:pix,fixed});
  }
  for(const {items:group} of groups){
    const first=group[0], clustered=group.length>1;
    const entries=group.map(latLon),pos=clustered?L.latLngBounds(entries).getCenter():latLon(first);
    const n=clustered?group.length:first.properties.surfaces.length;
    const icon=L.divIcon({className:"geometry-marker",html:'<span class="'+(clustered?"group ":"singular ") +(first.id===loc?.id?"selected ":"")+markersWeight(n)+'">'+(n>1?String(n):"")+'</span>',iconSize:[34,34],iconAnchor:[17,17]});
    const name=clustered?"Группа: "+n+" локаций":locLabel(first);
    const marker=L.marker(pos,{icon,title:name,alt:name,riseOnHover:true}).addTo(markerLayer);
    marker.getElement()?.setAttribute("aria-label",name);
    marker.on("click",()=>{
      if(!clustered){choose(first);return;}
      const target=L.latLngBounds(entries), next=Math.min(18,map.getZoom()+2);
      const maxFit=map.getBoundsZoom(target,false,L.point(90,90));
      map.setView(target.getCenter(), Math.min(18,Math.max(next,maxFit)),{animate:false});
    });
  }
}
function refresh(){
  const items=filtered();
  if(loc&&!items.some(x=>x.id===loc.id)){loc=null;face=null;sectorLayer?.clearLayers();}
  const total=items.reduce((n,x)=>n+x.properties.surfaces.length,0);
  const inflect=(n,forms)=>n+" "+forms[n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
  $("map-result").textContent=inflect(items.length,["локация","локации","локаций"])+" · "+inflect(total,["поверхность","поверхности","поверхностей"]);
  list.replaceChildren();
  if(!items.length)list.append(el("p","loc-hint","По этому запросу локаций нет."));
  for(const item of items){
    const count=item.properties.surfaces.length;
    const b=btn("loc-row",locLabel(item),()=>choose(item),{"data-loc":item.id,"aria-pressed":String(item.id===loc?.id)});
    if(count>1)b.append(el("span","loc-badge",String(count)));
    list.append(b);
  }
  drawDetails();fit();drawMarkers();
}
try{
  const response=await fetch("./network.geojson");
  if(!response.ok)throw Error("Network dataset unavailable");
  const features=(await response.json()).features;
  locations=features.filter(f=>f.geometry.type==="Point");
  sectors=new Map(features.filter(f=>f.geometry.type==="Polygon").map(f=>[f.id,f]));
  const cities=[...new Set(locations.map(f=>f.properties.city))].sort((a,b)=>a.localeCompare(b,"ru"));
  $("surface-total").textContent=locations.reduce((n,f)=>n+f.properties.surfaces.length,0);
  $("location-total").textContent=locations.length;
  $("city-total").textContent=cities.length;
  cities.forEach(c=>city.add(new Option(c,c)));
  const duplicateGroups=new Map();
  for(const f of locations){
    const label=locLabel(f);
    if(!duplicateGroups.has(label))duplicateGroups.set(label,[]);
    duplicateGroups.get(label).push(f);
  }
  for(const group of duplicateGroups.values())if(group.length>1)
    group.forEach((f,i)=>{f.properties.label="точка "+(i+1)+" из "+group.length;});
  for(const f of locations)for(const p of f.properties.surfaces)
    inventoryPoints.push({...p,name:locLabel(f),side:p.direction||"Направление не указано"});
  const valid=new Set(inventoryPoints.map(p=>p.id));
  for(const id of [...selected])if(id.startsWith("MAP-")&&!valid.has(id))selected.delete(id);
  render();
  if(window.L){
    map=L.map(host,{scrollWheelZoom:false,maxZoom:19,minZoom:5,zoomControl:true,zoomAnimation:false});
    map.fitBounds(locations.map(latLon),{padding:[32,32],maxZoom:14,animate:false});
    const background=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    background.on("tileerror",()=>textNote("Часть подложки не загрузилась. Точки и список продолжают работать."));
    background.on("tileload",()=>textNote(""));
    background.addTo(map);
    sectorLayer=L.layerGroup().addTo(map);
    markerLayer=L.layerGroup().addTo(map);
    map.on("zoomend",drawMarkers);
    textNote("");
  }else{
    textNote("Подложка карты недоступна. Локации можно выбрать в списке.");
    $("map-fit").disabled=true;
  }
  city.addEventListener("change",refresh);type.addEventListener("change",refresh);let searchTimer;
  search.addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(refresh,150);});
  $("map-fit").addEventListener("click",()=>{city.value="";type.value="";search.value="";loc=null;face=null;sectorLayer?.clearLayers();refresh();});
  document.addEventListener("geometry-selection",surfaceToggles);
  refresh();
}catch{
  textNote("Не удалось загрузить реестр. Попробуйте обновить страницу или используйте каталог ниже.");
}
})();
