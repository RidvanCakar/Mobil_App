import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, modeById, medalFor, isBetter } from '../src/record/modes.js';
import { RecordRun, VISIBLE } from '../src/record/engine.js';
import { createStream, melodyOf } from '../src/record/stream.js';
import { sanitizeRecords, addResult, medalCount } from '../src/record/store.js';
import { ALL_TURKU } from '../src/turku/all.js';

const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const make = (id, seed = 1) => {
  const rng = seeded(seed);
  return new RecordRun(modeById(id), { rng, notes: createStream(rng) });
};
const lane = (run) => run.row(run.current).lane;
const types = (ev) => ev.map((e) => e.type);
/** Kusursuz oyuncu: saniyede `tps` karo basar, akan modlarda karo görününce basar */
function bot(run, seconds, tps = 5) {
  let now = 0;
  const log = [];
  let nextTap = 0;
  while (now < seconds && run.state !== 'over') {
    log.push(...run.tick(now));
    if (run.state === 'over') break;
    const ready = run.mode.move === 'step' ? now >= nextTap : run.state === 'ready' || run.current + 1 - run.pos < 2;
    if (ready) {
      log.push(...run.tap(lane(run), run.current, now));
      nextTap = now + 1 / tps;
    }
    now += 1 / 60;
  }
  return log;
}

test('Sprint: 50 karoda biter, süre ilk dokunuşla başlar', () => {
  const run = make('sprint');
  run.tick(0);
  run.tick(5); // başlamadan geçen süre sayılmaz
  let now = 5;
  for (let i = 0; i < 50; i++) run.tap(lane(run), run.current, (now += 0.2));
  assert.equal(run.reason, 'done');
  assert.ok(Math.abs(run.result().value - 49 * 0.2) < 0.011, String(run.result().value));
});

test('Sprint: yanlış basınca yanar ve rekor yazılmaz', () => {
  const run = make('sprint');
  run.tap(lane(run), 0, 0);
  const bad = [0, 1, 2, 3].find((l) => l !== lane(run) && l !== run.row(run.current + 1).lane);
  assert.deepEqual(types(run.tap(bad, run.current, 0.2)), ['over']);
  assert.equal(run.result().value, null);
});

test('başlamadan önce yanlış yere basmak yakmaz', () => {
  for (const m of MODES) {
    const run = make(m.id);
    run.tap((lane(run) + 1) % 4, 0, 0.1);
    assert.equal(run.state, 'ready', m.id);
  }
});

test('iki parmak ters sırayla değerse affedilir, tek başına yanlış basış affedilmez', () => {
  const run = make('sprint', 3);
  run.tap(lane(run), 0, 0);
  while (run.row(run.current + 1).lane === lane(run)) run.tap(lane(run), run.current, run.now + 0.2);
  const [a, b] = [lane(run), run.row(run.current + 1).lane];
  const at = run.now + 0.2;
  const before = run.current;
  assert.deepEqual(run.tap(b, before + 1, at), []);
  assert.deepEqual(types(run.tap(a, before, at + 0.04)), ['hit', 'hit']);
  assert.equal(run.current, before + 2);

  const run2 = make('sprint', 3);
  run2.tap(lane(run2), 0, 0);
  while (run2.row(run2.current + 1).lane === lane(run2)) run2.tap(lane(run2), run2.current, run2.now + 0.2);
  run2.tap(run2.row(run2.current + 1).lane, run2.current + 1, run2.now + 0.2);
  assert.deepEqual(types(run2.tick(run2.now + 0.1)), ['over']);
});

test('az önce basılan karoya yeniden değmek yakmaz', () => {
  const run = make('sprint', 6);
  while (run.current === 0 || run.row(run.current - 1).lane === lane(run)) run.tap(lane(run), run.current, run.now + 0.2);
  assert.deepEqual(run.tap(run.row(run.current - 1).lane, run.current - 1, run.now + 0.05), []);
  run.tick(run.now + 0.2);
  assert.equal(run.state, 'playing');
});

test('Zamana Karşı: 30 saniyede biter, ceza 2 saniye', () => {
  const run = make('zaman');
  bot(run, 60, 4);
  assert.equal(run.reason, 'time');
  assert.ok(Math.abs(run.elapsed - 30) < 0.05);
  assert.ok(run.result().value >= 115 && run.result().value <= 122, String(run.result().value));

  const p = make('zaman');
  p.tap(lane(p), 0, 0);
  const bad = [0, 1, 2, 3].find((l) => l !== lane(p) && l !== p.row(p.current + 1).lane);
  assert.deepEqual(types(p.tap(bad, p.current, 0)), ['penalty']);
  assert.equal(p.timeLeft, 28);
  assert.equal(p.state, 'playing');
});

test('Nefes Nefese: her 25 karoda süre yenilenir ve kısalır', () => {
  const run = make('nefes');
  const stages = bot(run, 300, 5).filter((e) => e.type === 'stage');
  assert.ok(stages.length >= 5);
  for (let i = 1; i < stages.length; i++) assert.ok(stages[i].limit <= stages[i - 1].limit);
  assert.equal(run.reason, 'time'); // saniyede 5 karo sonsuza dek yetmez
});

test('akan modlar hızlanır; dokunulmazsa karo kaçar', () => {
  for (const id of ['hizlanan', 'tuzak', 'karanlik']) {
    const m = modeById(id);
    assert.ok(m.speed(0) < m.speed(50) && m.speed(50) < m.speed(200), id);
    assert.ok(m.speed(1e4) < 8, id);
    const run = make(id);
    run.tick(0);
    run.tap(lane(run), 0, 0);
    for (let t = 0; t < 10 && run.state !== 'over'; t += 1 / 60) run.tick(t);
    assert.equal(run.reason, 'missed', id);
  }
});

test('kusursuz oyuncu akan modlarda altına ulaşabilir', () => {
  for (const id of ['hizlanan', 'tuzak', 'karanlik']) {
    for (let seed = 1; seed <= 5; seed++) {
      const run = make(id, seed);
      bot(run, 120);
      assert.notEqual(run.state, 'over', `${id}/${seed}: ${run.reason}`);
      assert.equal(medalFor(run.mode, run.score), 3, `${id}: ${run.score}`);
    }
  }
});

test('Tuzaklı: tuzak doğru karoyla ya da bir önceki karonun şeridiyle çakışmaz', () => {
  const run = make('tuzak', 9);
  let traps = 0;
  let gold = 0;
  for (let i = 0; i < 600; i++) {
    const r = run.row(i);
    if (i < 8) assert.ok(r.trap === null && !r.gold);
    if (r.trap !== null) {
      traps++;
      assert.ok(r.trap !== r.lane && r.trap !== run.row(i - 1).lane);
    }
    if (r.gold) gold++;
  }
  assert.ok(traps > 200 && gold > 40, `${traps} ${gold}`);
});

test('Tuzaklı: tuzağa basınca yanar, altın karo 2 puan', () => {
  const run = make('tuzak', 2);
  let now = 0;
  const step = () => {
    while (run.state === 'playing' && run.current + 1 - run.pos >= 2) run.tick((now += 1 / 60));
    return run.tap(lane(run), run.current, now);
  };
  let sawGold = false;
  while (run.row(run.current).trap === null || !sawGold) {
    const g = run.row(run.current).gold;
    const before = run.score;
    step();
    assert.equal(run.score - before, g ? 2 : 1);
    sawGold ||= g;
  }
  while (run.current + 1 - run.pos >= 2) run.tick((now += 1 / 60));
  run.tap(run.row(run.current).trap, run.current, now);
  assert.equal(run.reason, 'trap');
});

test('Karanlık Sahne: karanlıkta akan satırların hepsi önceden görülmüştür', () => {
  const run = make('karanlik', 4);
  let now = 0;
  let darkFrom = null;
  let count = 0;
  while (run.current < 400) {
    run.tick(now);
    assert.notEqual(run.state, 'over');
    if (run.state === 'ready' || run.current + 1 - run.pos < 2) run.tap(lane(run), run.current, now);
    if (run.light === 'dark') darkFrom ??= run.pos;
    else if (darkFrom !== null) {
      count++;
      assert.ok(run.pos - darkFrom <= VISIBLE - 1, `${run.pos - darkFrom} satır`);
      darkFrom = null;
    }
    now += 1 / 60;
  }
  assert.ok(count > 10);
});

test('nota akışı: türküler tekrar etmeden karışık gelir, her nota ezgidendir', () => {
  const at = createStream(seeded(5));
  const seen = [];
  for (let i = 0; seen.length < 81; i++) if (at(i).song) seen.push(at(i).song);
  assert.equal(new Set(seen).size, 81);
  for (const s of Object.values(ALL_TURKU)) for (const n of melodyOf(s)) assert.ok(n.midi > 40 && n.sec >= 0.3 && n.sec <= 1.2);
});

test('rekor kaydı: sıralar, ilk 5i tutar, bozuk veriden etkilenmez', () => {
  let r = sanitizeRecords({ sprint: { top: [12, 'x', -3, 9.5], plays: 'a' }, yok: 1 });
  assert.deepEqual(r.sprint, { top: [9.5, 12], plays: 0 });
  let out = addResult(r, 'sprint', 8);
  assert.ok(out.isNew && out.prev === 9.5);
  out = addResult(out.records, 'sprint', null); // yarım kalan deneme
  assert.ok(!out.isNew);
  assert.deepEqual(out.records.sprint, { top: [8, 9.5, 12], plays: 2 });
  r = out.records;
  for (const v of [10, 30, 20, 60, 50, 40]) r = addResult(r, 'zaman', v).records;
  assert.deepEqual(r.zaman.top, [60, 50, 40, 30, 20]);
  assert.equal(medalCount(r), 3 + 1);
  assert.ok(isBetter(modeById('sprint'), 8, 9) && isBetter(modeById('zaman'), 9, 8));
});
