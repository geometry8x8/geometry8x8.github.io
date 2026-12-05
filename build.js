const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');

const dist = resolve(__dirname, 'dist');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');
const network = JSON.parse(readFileSync(resolve(dist, 'network.geojson'), 'utf8'));
if (network.type !== 'FeatureCollection' || !network.features.length) {
  throw new Error('Expected a non-empty network map.');
}
if (/geometry-brand-concept|brand-review|noindex/i.test(html) ||
    existsSync(resolve(dist, 'geometry-brand-concept.png'))) {
  throw new Error('Public release contains review-only content.');
}
for (const [, href] of html.matchAll(/(?:src|href)="(\.\/[^"#?]+)"/g)) {
  if (!existsSync(resolve(dist, href))) throw new Error('Missing site file: ' + href);
}
console.log('Static site ready in dist.');
