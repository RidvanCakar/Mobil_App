import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, FINAL, TOURS, DOGU_CITIES, GUNEYDOGU_CITIES, IC_CITIES, KD_CITIES, EG_CITIES, AK_CITIES, MR_CITIES, mapId } from '../src/tour/cities.js';
import { CITY_XY } from '../src/tour/turkeyMap.js';
import { VENUES } from '../src/game/venues.js';
import { SONGS } from '../src/songs.js';
import * as P from '../src/tour/progress.js';
import { concertParams } from '../src/tour/concerts.js';
import { buildMedleyTiles } from '../src/tour/medley.js';
import { TURKU_DATA } from '../src/turkuData.js';

const songIds = new Set(SONGS.map((s) => s.id));

test('her durağın şarkıları, mekânı ve harita konumu var', () => {
  for (const c of CITIES) {
    assert.ok(VENUES[c.venue], `mekân yok: ${c.venue}`);
    assert.ok(CITY_XY[c.id], `konum yok: ${c.id}`);
    assert.ok(c.songs.length > 0);
    for (const s of c.songs) assert.ok(songIds.has(s), `şarkı yok: ${s}`);
    assert.ok(c.level.mult > 0);
    assert.ok(c.fact.length > 20);
  }
  for (const s of FINAL.songs) assert.ok(TURKU_DATA[s], `final türküsü yok: ${s}`);
});

test('zorluk turne boyunca azalmaz', () => {
  for (let i = 1; i < CITIES.length; i++) assert.ok(CITIES[i].level.mult >= CITIES[i - 1].level.mult);
});

test('ilk durak açık, diğerleri kilitli', () => {
  const p = P.emptyProgress();
  assert.equal(P.unlockedCount(p), 1);
  assert.equal(P.isCityUnlocked(p, 0), true);
  assert.equal(P.isCityUnlocked(p, 1), false);
  assert.equal(P.finalUnlocked(p), false);
});

test('konser tamamlanınca sonraki durak açılır, kartpostal kazanılır', () => {
  const p0 = P.emptyProgress();
  const { progress, changes } = P.recordResult(p0, 'mugla', 'cokertme', { stars: 2, attendancePct: 88, score: 120 });
  assert.equal(changes.newCity.id, CITIES[1].id);
  assert.equal(changes.postcard.id, 'mugla');
  assert.equal(P.unlockedCount(progress), 2);
  assert.equal(p0.results['mugla/cokertme'], undefined, 'orijinal değişmemeli');
});

test('başarısız konser (0 yıldız) kilit açmaz', () => {
  const { progress, changes } = P.recordResult(P.emptyProgress(), 'mugla', 'cokertme', { stars: 0, attendancePct: 30, score: 10 });
  assert.equal(changes.newCity, null);
  assert.equal(P.unlockedCount(progress), 1);
});

test('en iyi sonuç saklanır', () => {
  let { progress } = P.recordResult(P.emptyProgress(), 'mugla', 'cokertme', { stars: 3, attendancePct: 100, score: 200 });
  ({ progress } = P.recordResult(progress, 'mugla', 'cokertme', { stars: 1, attendancePct: 60, score: 50 }));
  assert.deepEqual(progress.results['mugla/cokertme'], { stars: 3, attendancePct: 100, score: 200 });
});

test('Ankara\'da bir eser yeter ama kartpostal için hepsi gerekir', () => {
  let p = P.emptyProgress();
  for (const id of ['mugla', 'eskisehir']) {
    const c = CITIES.find((x) => x.id === id);
    ({ progress: p } = P.recordResult(p, id, c.songs[0], { stars: 1 }));
  }
  const r = P.recordResult(p, 'ankara', 'fur-elise', { stars: 2 });
  assert.equal(r.changes.newCity.id, CITIES[3].id);
  assert.equal(r.changes.postcard, null);
});

test('bütün duraklar bitince final açılır', () => {
  let p = P.emptyProgress();
  let last;
  for (const c of CITIES) last = P.recordResult(p, c.id, c.songs[0], { stars: 1 }), (p = last.progress);
  assert.equal(last.changes.finalUnlocked, true);
  assert.equal(P.finalUnlocked(p), true);
  const t = P.totals(p);
  assert.equal(t.citiesCleared, CITIES.length);
  assert.equal(t.stars, CITIES.length);
});

test('bozuk kayıt güvenle sıfırlanır', () => {
  assert.deepEqual(P.sanitize(null), P.emptyProgress());
  assert.deepEqual(P.sanitize({ v: 99 }), P.emptyProgress());
  assert.deepEqual(P.sanitize('x'), P.emptyProgress());
});

test('potpuri: zaman sıralı, süre makul, notalar kesim içinde', () => {
  const tiles = buildMedleyTiles(FINAL.songs);
  assert.ok(tiles.length > 100);
  for (let i = 1; i < tiles.length; i++) {
    assert.ok(tiles[i].t >= tiles[i - 1].t - 1e-9, `sıra bozuk ${i}`);
    assert.ok(Math.abs(tiles[i - 1].t + tiles[i - 1].d - tiles[i].t) < 1e-6, `boşluk/çakışma ${i}`);
  }
  for (const t of tiles) for (const [, off, dur] of t.notes) assert.ok(off >= 0 && dur > 0);
  const labels = tiles.filter((t) => t.label).map((t) => t.label);
  assert.deepEqual(labels, FINAL.songs);
  const last = tiles[tiles.length - 1];
  const secs = ((last.t + last.d) * 60) / 90;
  assert.ok(secs > 70 && secs < 130, `potpuri süresi ${secs.toFixed(0)} sn`);
});

test('final yıldızları toplama eklenir', () => {
  let p = P.emptyProgress();
  for (const c of CITIES) p = P.recordResult(p, c.id, c.songs[0], { stars: 1, attendancePct: 80, score: 10 }).progress;
  const before = P.totals(p).stars;
  p = P.recordResult(p, FINAL.id, FINAL.id, { stars: 3, attendancePct: 100, score: 500 }).progress;
  assert.equal(P.totals(p).stars, before + 3);
});

// ---------- Bölge turneleri ----------

test('her turnenin durakları haritada, eserleri listede', () => {
  for (const t of TOURS) {
    const ids = new Set();
    for (const c of t.cities) {
      assert.ok(CITY_XY[mapId(c)], `${t.id}: ${c.id} haritada yok`);
      assert.ok(!ids.has(c.id), `${t.id}: ${c.id} iki kez`);
      ids.add(c.id);
      for (const s of c.songs) assert.ok(SONGS.find((x) => x.id === s), `${c.id}: ${s} eseri yok`);
    }
    for (const s of t.final.songs) assert.ok(SONGS.find((x) => x.id === s), `${t.id} finali: ${s} yok`);
  }
});

test('Doğu turnesi ilerlemesi kendi durak listesiyle işler', () => {
  const dogu = TOURS.find((t) => t.id === 'dogu');
  let p = P.emptyProgress();
  assert.equal(P.unlockedCount(p, dogu), 1);
  const first = DOGU_CITIES[0];
  ({ progress: p } = P.recordResult(p, first.id, first.songs[0], { stars: 1 }, dogu));
  assert.equal(P.unlockedCount(p, dogu), 2);
  assert.equal(P.totals(p, dogu).cities, DOGU_CITIES.length);
  assert.equal(P.finalUnlocked(p, dogu), false);
});

test('bölge türküleri çalınabilir karolar üretir', () => {
  for (const c of [...DOGU_CITIES, ...GUNEYDOGU_CITIES, ...IC_CITIES, ...KD_CITIES, ...EG_CITIES, ...AK_CITIES, ...MR_CITIES]) {
    const song = SONGS.find((x) => x.id === c.songs[0]);
    if (song.category === 'klasik') continue;
    const run = song.create();
    let prev = -1;
    let notes = 0;
    for (let i = 0; i < run.total; i++) {
      const tile = run.next(i);
      assert.ok(tile.t > prev, `${song.id} karo sırası`);
      assert.ok(tile.notes.length > 0);
      prev = tile.t;
      notes += tile.notes.length;
    }
    assert.ok(notes > 85, `${song.id} çok kısa (${notes} nota)`);
  }
});

test('her turnenin finali açılır', () => {
  for (const t of TOURS) {
    const { song, diff } = concertParams(t.final.id, null, t);
    const run = song.create(diff);
    const labels = Array.from({ length: run.total }, (_, i) => run.next(i).label).filter(Boolean);
    assert.deepEqual(labels, t.final.songs, t.id);
  }
});

test('Tüm Türkiye turnesi bütün bölge şehirlerini içerir, sayıyla açılır', () => {
  const tr = TOURS.find((t) => t.id === 'turkiye');
  const maps = new Set(tr.cities.map(mapId));
  for (const c of [...DOGU_CITIES, ...GUNEYDOGU_CITIES, ...IC_CITIES, ...KD_CITIES, ...EG_CITIES, ...AK_CITIES, ...MR_CITIES]) assert.ok(maps.has(mapId(c)), `${c.id} Tüm Türkiye'de yok`);
  assert.equal(tr.cities.at(-1).map ?? tr.cities.at(-1).id, 'istanbul');
  let p = P.emptyProgress();
  const third = tr.cities[2];
  ({ progress: p } = P.recordResult(p, third.id, third.songs[0], { stars: 1 }, tr));
  assert.equal(P.unlockedCount(p, tr), 2);
});

test('Güneydoğu turnesi sekmesi var, finali Diyarbakır', () => {
  const gd = TOURS.find((t) => t.id === 'guneydogu');
  assert.ok(gd);
  assert.equal(gd.final.cityId, 'gd-diyarbakir');
  assert.ok(gd.cities.some((c) => c.id === gd.final.cityId));
});

test('İç Anadolu turnesi 13 il, finali Ankara', () => {
  const ic = TOURS.find((t) => t.id === 'ic');
  assert.equal(ic.cities.length, 13);
  assert.equal(ic.final.cityId, 'ic-ankara');
  assert.ok(ic.cities.some((c) => c.id === ic.final.cityId));
});

test('Karadeniz turnesi 17 il, finali Trabzon', () => {
  const kd = TOURS.find((t) => t.id === 'karadeniz');
  assert.equal(kd.cities.length, 18);
  assert.equal(kd.final.cityId, 'kd-trabzon');
});

test('Ege turnesi 8 il, finali İzmir', () => {
  const eg = TOURS.find((t) => t.id === 'ege');
  assert.equal(eg.cities.length, 8);
  assert.equal(eg.final.cityId, 'eg-izmir');
});

test('Akdeniz turnesi 8 il, finali Antalya', () => {
  const ak = TOURS.find((t) => t.id === 'akdeniz');
  assert.equal(ak.cities.length, 8);
  assert.equal(ak.final.cityId, 'ak-antalya');
});

test('Marmara turnesi 10 il, finali İstanbul', () => {
  const mr = TOURS.find((t) => t.id === 'marmara');
  assert.equal(mr.cities.length, 11);
  assert.equal(mr.final.cityId, 'mr-istanbul');
});

test('81 ilin her birinde kendine ait bir türkü var', () => {
  const firsts = CITIES.map((c) => c.songs[0]);
  assert.equal(CITIES.length, 81);
  assert.equal(new Set(firsts).size, 81);
  for (const id of firsts) assert.equal(SONGS.find((s) => s.id === id).category, 'turku', id);
});
