const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { execFileSync } = require('node:child_process');
const dist = resolve(__dirname, 'dist');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');
const network = JSON.parse(readFileSync(resolve(dist, 'network.geojson'), 'utf8'));
const fail = msg => { throw new Error(msg); };
if (network.type !== 'FeatureCollection' || !Array.isArray(network.features) || !network.features.length) fail('Expected a non-empty network map.');
const ids = new Set(), surfaces = new Set(), polygons = new Set();
const coord = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
for (const f of network.features) {
  if (f.type !== 'Feature' || typeof f.id !== 'string' || !f.id || ids.has(f.id)) fail('Invalid or duplicate feature ID: ' + f.id);
  ids.add(f.id);
  const p = f.properties, g = f.geometry;
  if (!p || !g) fail('Missing feature geometry/properties: ' + f.id);
  if (g.type === 'Point') {
    if (!coord(g.coordinates) || !p.city || !p.address || !Array.isArray(p.surfaces) || !p.surfaces.length) fail('Invalid location: ' + f.id);
    for (const s of p.surfaces) {
      if (!s.id || !s.name || !s.format || !s.direction || surfaces.has(s.id)) fail('Invalid or duplicate surface: ' + s.id);
      surfaces.add(s.id);
    }
  } else if (g.type === 'Polygon') {
    if (!Array.isArray(g.coordinates) || !g.coordinates.length || !g.coordinates.every(r => Array.isArray(r) && r.length >= 4 && r.every(coord) && JSON.stringify(r[0]) === JSON.stringify(r[r.length-1])) || typeof p.estimated !== 'boolean') fail('Invalid sector: ' + f.id);
    polygons.add(f.id);
  } else fail('Unsupported geometry: ' + f.id);
}
for (const id of polygons) if (!surfaces.has(id)) fail('Sector has no surface: ' + id);
for (const id of surfaces) if (!polygons.has(id)) fail('Surface has no sector: ' + id);
if (/geometry-brand-concept|brand-review/i.test(html) || existsSync(resolve(dist, 'geometry-brand-concept.png'))) fail('Release contains review-only content.');
for (const [, href] of html.matchAll(/(?:src|href)="(\.\/[^"#?]+)"/g)) if (!existsSync(resolve(dist, href))) fail('Missing site file: ' + href);
const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
if (new Set(htmlIds).size !== htmlIds.length) fail('Duplicate HTML IDs');
for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!htmlIds.includes(id)) fail('Missing anchor: ' + id);
for (const name of ['app.js','network-map.js']) execFileSync(process.execPath,['--check',resolve(dist,name)],{stdio:'inherit'});
const app = readFileSync(resolve(dist,'app.js'),'utf8');
for (const [, pic] of app.matchAll(/pic:"([^"]+)"/g)) if(!existsSync(resolve(dist,'photos',pic+'.webp'))) fail('Missing catalog photo: '+pic);
console.log('Static site ready in dist. Validated '+surfaces.size+' surfaces and '+polygons.size+' sectors.');
