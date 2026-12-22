import test from 'node:test';
import assert from 'node:assert/strict';
import { retile } from '../src/game/retile.js';
import { SONGS, DIFFICULTIES } from '../src/songs.js';
import { ALL_TURKU } from '../src/turku/all.js';

const V = 0.78;
const cut = (notes, opt = {}) => {
  // notes: [vuruş, süre, midi?]
  const tiles = notes.map(([t, d, m = 69]) => ({ t, d, accent: t === 0 ? 1 : 0, notes: [[m, 0, d, V]] }));
  return retile(tiles, { bpm: 60, minGap: 0.3, melodyOnly: true, ...opt });
};

test('yavaş notalar tek tek karo olur, hızlılar vuruş başına uzun karoda toplanır', () => {
  assert.deepEqual(cut([[0, 1], [1, 1], [2, 1]]).map((x) => x.run), [false, false, false]);
  const fast = cut([[0, 0.25], [0.25, 0.25], [0.5, 0.25], [0.75, 0.25], [1, 1]]);
  assert.deepEqual(fast.map((x) => [x.t, x.run, x.notes.length]), [[0, true, 4], [1, false, 1]]);
});

test('noktalı ritimdeki kısa nota kendinden öncekine bağlanır', () => {
  const r = cut([[0, 0.75], [0.75, 0.25], [1, 1]]);
  assert.deepEqual(r.map((x) => [x.t, x.notes.length]), [[0, 2], [1, 1]]);
});

test('sus karonun boyuna katılmaz', () => {
  const r = cut([[0, 1], [2, 1]]);
  assert.equal(r[0].d, 2);
  assert.equal(r[0].len, 1);
});

test('bütün eserler, bütün zorluklar: dokunmadan ses yok, dokunuşlar yetişilebilir', () => {
  for (const song of SONGS.filter((s) => !s.endless)) {
    for (const diff of DIFFICULTIES) {
      const run = song.create(diff);
      const sec = 60 / song.bpm / diff.mult;
      for (let i = 0; i < run.total; i++) {
        const tile = run.next(i);
        const where = `${song.id}/${diff.id} #${i}`;
        assert.ok(tile.d * sec >= diff.minGap - 0.01, `${where}: ${(tile.d * sec).toFixed(2)} sn`);
        assert.ok(tile.len > 0 && tile.len <= tile.d + 1e-6, where);
        if (!tile.run) assert.ok(tile.notes.every((n) => n[1] < 0.002), `${where}: kendiliğinden ses`);
        if (i) assert.ok(Math.abs(run.next(i - 1).t + run.next(i - 1).d - tile.t) < 1e-6, where);
      }
    }
  }
});

test('türkülerde ezginin hiçbir notası kaybolmaz, eşlik kalmaz', () => {
  for (const song of SONGS.filter((s) => s.category === 'turku')) {
    const melody = ALL_TURKU[song.id].tiles.flatMap((t) => t[3].filter((n) => n[3] >= 0.7).map((n) => n[0]));
    const run = song.create(DIFFICULTIES[2]);
    const got = Array.from({ length: run.total }, (_, i) => run.next(i).notes.map((n) => n[0])).flat();
    assert.deepEqual(got.slice(0, melody.length), melody, song.id);
    assert.ok(got.length - melody.length <= 1, `${song.id}: fazladan ses`);
  }
});

test('sonsuz mod: her ses dokunuş anında', () => {
  const run = SONGS.find((s) => s.endless).create({});
  for (let i = 0; i < 200; i++) assert.ok(run.next(i).notes.every((n) => n[1] === 0));
});
