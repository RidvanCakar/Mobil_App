import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ConcertState, HYPE } from '../src/game/concert.js';

const noRandom = () => 0.99; // rastgele ek ayrılmayı kapatır

test('başlangıç durumu', () => {
  const c = new ConcertState({ crowdSize: 10 });
  assert.equal(c.hype, HYPE.start);
  assert.equal(c.present, 10);
  assert.equal(c.attendance, 1);
});

test('crowdSize zorunlu', () => {
  assert.throws(() => new ConcertState({}));
});

test('doğru vuruşlar coşkuyu artırır ve 100de durur', () => {
  const c = new ConcertState({ crowdSize: 10 });
  for (let i = 0; i < 200; i++) c.hit();
  assert.equal(c.hype, 100);
  assert.equal(c.combo, 200);
});

test('kombo eşiklerinde alkış olayı', () => {
  const c = new ConcertState({ crowdSize: 10 });
  const all = [];
  for (let i = 0; i < 26; i++) all.push(...c.hit());
  const cheers = all.filter((e) => e.type === 'cheer').map((e) => e.combo);
  assert.deepEqual(cheers, [10, 25]);
});

test('coşku yükselince seyirci ayağa kalkar, düşünce oturur', () => {
  const c = new ConcertState({ crowdSize: 10, rng: noRandom });
  let ev = [];
  for (let i = 0; i < 30; i++) ev.push(...c.hit());
  assert.ok(ev.some((e) => e.type === 'stand'));
  assert.equal(c.standing, true);
  ev = [...c.miss('tile'), ...c.miss('tile'), ...c.miss('tile')];
  assert.ok(ev.some((e) => e.type === 'sit'));
  assert.equal(c.standing, false);
});

test('hata komboyu sıfırlar, coşku yüksekken kimse gitmez', () => {
  const c = new ConcertState({ crowdSize: 10, startHype: 90, rng: noRandom });
  c.hit();
  const ev = c.miss('wrong');
  assert.equal(c.combo, 0);
  assert.equal(c.present, 10);
  assert.ok(!ev.some((e) => e.type === 'leave'));
});

test('coşku düşükken hata yapılınca seyirci gider', () => {
  const c = new ConcertState({ crowdSize: 10, startHype: 40, rng: noRandom });
  const ev = c.miss('tile');
  const leave = ev.find((e) => e.type === 'leave');
  assert.ok(leave && leave.count >= 1);
  assert.equal(c.present, 10 - leave.count);
});

test('coşku sıfıra inince konser biter', () => {
  const c = new ConcertState({ crowdSize: 50, startHype: 20, rng: noRandom });
  let ev = [];
  for (let i = 0; i < 3 && !c.failed; i++) ev = c.miss('tile');
  assert.equal(c.failed, true);
  assert.ok(ev.some((e) => e.type === 'walkout'));
  assert.deepEqual(c.hit(), []); // bittikten sonra olay yok
});

test('yıldızlar: hatasız 3, salonun çoğu kaldıysa 2, kaybedince 0', () => {
  const perfect = new ConcertState({ crowdSize: 20 });
  for (let i = 0; i < 50; i++) perfect.hit();
  assert.equal(perfect.summary(true).stars, 3);
  assert.equal(perfect.summary(true).standingOvation, true);

  const shaky = new ConcertState({ crowdSize: 20, startHype: 45, rng: noRandom });
  for (let i = 0; i < 3; i++) shaky.miss('tile');
  const s = shaky.summary(true);
  assert.ok(s.stars >= 1 && s.stars <= 2, `yıldız ${s.stars}`);
  assert.equal(new ConcertState({ crowdSize: 5 }).summary(false).stars, 0);
});

test('ayrılan seyirci sayısı salondakinden fazla olamaz', () => {
  const c = new ConcertState({ crowdSize: 1, startHype: 10, rng: () => 0 });
  c.miss('tile');
  assert.equal(c.present, 0);
  assert.equal(c.failed, true);
});

test('kolay durakta hata coşkuyu daha az düşürür, terk edişte salon boşalır', () => {
  const easy = new ConcertState({ crowdSize: 10, missScale: 0.7, rng: () => 0.99 });
  const hard = new ConcertState({ crowdSize: 10, rng: () => 0.99 });
  easy.miss('tile');
  hard.miss('tile');
  assert.ok(easy.hype > hard.hype);
  while (!hard.failed) hard.miss('tile');
  assert.equal(hard.present, 0);
  assert.equal(hard.summary(false).stars, 0);
});
