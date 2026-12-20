import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, CITY_FAME_REQ } from '../src/career/config.js';
import { levelIndex, levelProgress, concertFame, concertIncome } from '../src/career/fame.js';
import { emptyCareer, applyConcert, buy, canBuy, equip, hasFameFor, sanitizeCareer, careerFromTour } from '../src/career/career.js';
import { CITIES } from '../src/tour/cities.js';

const R = (o = {}) => ({ cityId: 'mugla', songId: 'cokertme', venueId: 'kahvehane', crowd: 8, stars: 2, attendance: 1, ovation: false, ...o });

test('seviyeler artan sırada, eşikte seviye atlanır', () => {
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].fame > LEVELS[i - 1].fame && LEVELS[i].ticket > LEVELS[i - 1].ticket);
  assert.equal(levelIndex(0), 0);
  assert.equal(levelIndex(49), 0);
  assert.equal(levelIndex(50), 1);
  assert.equal(levelIndex(99999), LEVELS.length - 1);
  assert.equal(levelProgress(100).pct, 0.5);
});

test('ün: yıldız ve kalan seyirciyle artar, kaybedilen konser ün vermez', () => {
  const a = concertFame(R({ stars: 1 }));
  const b = concertFame(R({ stars: 3 }));
  const c = concertFame(R({ stars: 3, ovation: true }));
  assert.ok(a < b && b < c);
  assert.equal(concertFame(R({ stars: 0 })), 0);
  assert.ok(concertFame(R({ attendance: 0.5 })) < concertFame(R()));
});

test('aynı konseri tekrar oynamak ün kasmaya yaramaz: sadece rekoru geçen kısım', () => {
  let c = emptyCareer();
  c = applyConcert(c, R()).career;
  const f1 = c.fame;
  for (let i = 0; i < 10; i++) c = applyConcert(c, R()).career;
  assert.equal(c.fame, f1);
  const out = applyConcert(c, R({ stars: 3, ovation: true }));
  assert.ok(out.changes.fame > 0 && out.career.fame > f1);
});

test('gelir: tekrarda azalır ama tabanın altına düşmez, bahşiş ve afiş eklenir', () => {
  const first = concertIncome({ crowd: 10, attendance: 1, ticket: 10, ovation: false, repeats: 0 });
  const many = concertIncome({ crowd: 10, attendance: 1, ticket: 10, ovation: false, repeats: 20 });
  assert.equal(first.total, 100);
  assert.equal(many.total, 40);
  const tip = concertIncome({ crowd: 10, attendance: 1, ticket: 10, ovation: true, repeats: 0, boost: 0.5 });
  assert.equal(tip.total, 100 + 30 + 50);
});

test('kaybedilen konser para da vermez, afiş harcanmaz', () => {
  let c = { ...emptyCareer(), money: 500 };
  c = buy(c, 'poster', 'mahalle').career;
  const out = applyConcert(c, R({ stars: 0, attendance: 0.2 }));
  assert.equal(out.changes.income.total, 0);
  assert.equal(out.career.poster, 'mahalle');
  const win = applyConcert(out.career, R());
  assert.equal(win.career.poster, null);
  assert.ok(win.changes.income.boost > 0);
});

test('seviye atlama bildirilir', () => {
  let c = { ...emptyCareer(), fame: 45 };
  const out = applyConcert(c, R({ stars: 3, ovation: true }));
  assert.ok(out.changes.levelUp);
  assert.equal(out.changes.newLevel.id, 'yerel');
});

test('mağaza: para, sahiplik ve seviye şartı', () => {
  let c = emptyCareer();
  assert.equal(canBuy(c, 'skin', 'fildisi').ok, false); // 100 ₺ var, 300 lazım
  c = { ...c, money: 10000 };
  const r = buy(c, 'skin', 'fildisi');
  assert.ok(r.ok);
  assert.equal(r.career.money, 9700);
  assert.equal(r.career.equipped.skin, 'fildisi');
  assert.equal(buy(r.career, 'skin', 'fildisi').ok, false);
  assert.equal(canBuy(r.career, 'skin', 'altin').ok, false); // efsane şartı
  const back = equip(r.career, 'skin', 'gece');
  assert.equal(back.equipped.skin, 'gece');
  assert.equal(equip(back, 'skin', 'yakut').equipped.skin, 'gece'); // sahip olmadığını kuşanamaz
});

test('her turne durağının ün şartı var ve rota boyunca azalmıyor', () => {
  let prev = -1;
  for (const city of CITIES) {
    assert.ok(city.id in CITY_FAME_REQ, city.id);
    assert.ok(CITY_FAME_REQ[city.id] >= prev);
    prev = CITY_FAME_REQ[city.id];
  }
  assert.ok(CITY_FAME_REQ.final >= prev);
});

test('denge: ortalama 2 yıldızlık oyuncu her durağa yetişebilir', () => {
  // Her durakta ilk şarkıyı 2 yıldız, %85 seyirciyle bitiren oyuncu
  let c = emptyCareer();
  for (const city of CITIES) {
    assert.ok(hasFameFor(c, city.id), `${city.id}: ${c.fame} < ${CITY_FAME_REQ[city.id]}`);
    for (const s of city.songs)
      c = applyConcert(c, { cityId: city.id, songId: s, venueId: city.venue, crowd: 20, stars: 2, attendance: 0.85, ovation: false }).career;
  }
});

test('denge: sadece 1 yıldızla geçen oyuncu bir noktada geri dönüp daha iyi çalmak zorunda', () => {
  let c = emptyCareer();
  let blocked = false;
  for (const city of CITIES) {
    if (!hasFameFor(c, city.id)) { blocked = true; break; }
    c = applyConcert(c, { cityId: city.id, songId: city.songs[0], venueId: city.venue, crowd: 20, stars: 1, attendance: 0.7, ovation: false }).career;
  }
  assert.ok(blocked);
});

test('kayıt doğrulama ve eski oyuncuya geçiş', () => {
  assert.equal(sanitizeCareer(null), null);
  assert.equal(sanitizeCareer({ v: 2 }), null);
  const s = sanitizeCareer({ v: 1, fame: -5, money: 'x', owned: { skin: ['yok'] }, equipped: { skin: 'yok' } });
  assert.equal(s.fame, 0);
  assert.equal(s.equipped.skin, 'gece');
  const old = careerFromTour({ 'mugla/cokertme': { stars: 3, attendancePct: 100 } }, () => 'kahvehane');
  assert.ok(old.fame > 0);
  assert.equal(old.best['mugla/cokertme'], old.fame);
});
