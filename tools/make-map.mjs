// Türkiye haritasını SVG yoluna çevirir -> src/tour/turkeyMap.js
// Veri: Natural Earth (kamu malı) / world-atlas paketi. Kullanım: node tools/make-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoMercator, geoPath } from 'd3-geo';
import { CITY_COORDS } from '../src/tour/cityCoords.js';

const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)));
const countries = feature(topo, topo.objects.countries);
const turkey = countries.features.find((f) => f.id === '792');
if (!turkey) throw new Error('Türkiye bulunamadı');

const W = 1000, H = 470;
const projection = geoMercator().fitExtent([[24, 24], [W - 24, H - 24]], turkey);
const path = geoPath(projection);
const round = (s) => s.replace(/(\d+\.\d{1})\d+/g, '$1');
const d = round(path(turkey));

const cities = {};
for (const [id, [lat, lon]] of Object.entries(CITY_COORDS)) {
  const [x, y] = projection([lon, lat]);
  cities[id] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

const out = `// Otomatik üretildi: tools/make-map.mjs (Natural Earth 1:50m, kamu malı). Elle düzenleme.
export const MAP_W = ${W};
export const MAP_H = ${H};
export const TURKEY_PATH = ${JSON.stringify(d)};
export const CITY_XY = ${JSON.stringify(cities)};
`;
writeFileSync(new URL('../src/tour/turkeyMap.js', import.meta.url), out);
console.log('harita yolu', d.length, 'karakter; şehirler', cities);
