// Seviye atlama kutlaması: yeni bilet fiyatı, açılan duraklar ve mağaza ürünleri.
import { CITY_FAME_REQ, LEVELS } from '../career/config.js';
import { CATALOG } from '../career/shop.js';
import { CITIES } from '../tour/cities.js';
import { tl, esc } from './format.js';

const $ = (id) => document.getElementById(id);
let onDone = null;
$('luClose')?.addEventListener('click', () => {
  $('levelUp').classList.add('hidden');
  const cb = onDone;
  onDone = null;
  cb?.();
});

export function showLevelUp(level, done) {
  const i = LEVELS.findIndex((l) => l.id === level.id);
  const prevFame = LEVELS[i - 1]?.fame ?? -1;
  const cities = CITIES.filter((c) => CITY_FAME_REQ[c.id] > prevFame && CITY_FAME_REQ[c.id] <= level.fame).map((c) => c.name);
  const items = Object.values(CATALOG)
    .flat()
    .filter((it) => it.minLevel === level.id)
    .map((it) => it.name);
  const perks = [`Bilet fiyatın artık <b>${tl(level.ticket)}</b>`];
  if (cities.length) perks.push(`Ün şartı karşılanan duraklar: <b>${cities.map(esc).join(', ')}</b>`);
  if (items.length) perks.push(`Mağazada açıldı: <b>${items.map(esc).join(', ')}</b>`);
  if (level.fame <= CITY_FAME_REQ.final && LEVELS[i + 1]?.fame > CITY_FAME_REQ.final) perks.push('Büyük Final için ün şartı karşılandı');
  $('luIcon').textContent = level.icon;
  $('luName').textContent = level.name;
  $('luPerks').innerHTML = perks.map((p) => `<li>${p}</li>`).join('');
  onDone = done;
  $('levelUp').classList.remove('hidden');
}
