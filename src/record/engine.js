// Rekor oyunlarının kuralları (ekrandan bağımsız). Zaman hep saniye cinsinden dışarıdan verilir,
// böylece süreler kare hızından etkilenmez ve Node'da test edilebilir.
export const LANES = 4;
export const VISIBLE = 4; // ekranda görünen satır
const SWAP = 0.09; // iki parmak neredeyse aynı anda, ters sırayla değerse affedilen süre
const MAX_GAP = 0.25; // uygulama arka plandan dönünce süre birden atlamasın
const DARK_ROWS = 2.6; // karanlıkta en çok bu kadar satır akar: hepsi önceden ekranda görünmüştür

export class RecordRun {
  constructor(mode, { rng = Math.random, notes }) {
    Object.assign(this, { mode, rng, notes });
    this.rows = [];
    this.state = 'ready'; // ready | playing | over
    this.current = 0; // sıradaki satır
    this.score = 0;
    this.elapsed = 0;
    this.pos = 0; // akan modlarda kaç satır kaydı
    this.stage = 0;
    this.timeLeft = mode.limit ?? null;
    this.timeMax = this.timeLeft;
    this.light = 'lit'; // lit | warn | dark
    this.lightEnd = null;
    this.pending = null;
    this.reason = null;
    this.now = 0;
  }

  // ---------- Satırlar ----------
  row(i) {
    while (this.rows.length <= i) this.rows.push(this.makeRow(this.rows.length));
    return this.rows[i];
  }

  makeRow(i) {
    const { mode, rng } = this;
    const prev = this.rows[i - 1];
    const prev2 = this.rows[i - 2];
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const all = [0, 1, 2, 3];
    // Aynı şerit en çok iki kez üst üste gelir; akan modlarda hiç tekrarlanmaz
    const banned = mode.move === 'flow' || prev?.lane === prev2?.lane ? prev?.lane : null;
    const lane = pick(all.filter((l) => l !== banned));
    const row = { lane, trap: null, gold: false, note: this.notes(i) };
    if (mode.traps && i >= 8) {
      // Tuzak, bir önceki doğru karonun şeridine konmaz: basılı parmak yanlışlıkla değmesin
      if (rng() < mode.traps(i)) row.trap = pick(all.filter((l) => l !== lane && l !== prev.lane));
      row.gold = rng() < mode.gold;
    }
    return row;
  }

  get speed() {
    return this.mode.speed ? this.mode.speed(this.current) : 0;
  }

  // ---------- Zaman ----------
  tick(now) {
    const dt = Math.min(MAX_GAP, Math.max(0, now - this.now));
    this.now = now;
    if (this.state !== 'playing') return [];
    const out = [];
    this.elapsed += dt;
    if (this.pending && now - this.pending.at > SWAP) {
      const p = this.pending;
      this.pending = null;
      out.push(...this.wrong(p.lane, p.row));
      if (this.state === 'over') return out;
    }
    if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft === 0) return out.concat(this.end('time'));
    }
    if (this.mode.move === 'flow') {
      this.pos += this.speed * dt;
      if (this.pos > this.current + 2) return out.concat(this.end('missed', { row: this.current, lane: this.row(this.current).lane }));
    }
    if (this.mode.dark) this.updateLight();
    return out;
  }

  updateLight() {
    if (this.lightEnd === null) {
      if (this.current < 8) return;
      this.lightEnd = this.elapsed; // ilk karolar ışıkta oynanır
    }
    if (this.elapsed < this.lightEnd) return;
    const n = this.current;
    if (this.light === 'lit') [this.light, this.lightEnd] = ['warn', this.elapsed + 0.5];
    else if (this.light === 'warn') [this.light, this.lightEnd] = ['dark', this.elapsed + Math.min(0.5 + n * 0.01, DARK_ROWS / this.speed)];
    else [this.light, this.lightEnd] = ['lit', this.elapsed + Math.max(1.4, 2.8 - n * 0.01)];
  }

  // ---------- Dokunuş ----------
  /** @param rowIdx parmağın altındaki satır (klavyede null) */
  tap(lane, rowIdx, now) {
    const out = this.tick(now);
    if (this.state === 'over') return out;
    const cur = this.row(this.current);
    if (this.state === 'ready') {
      if (lane !== cur.lane) return out;
      this.state = 'playing';
      return out.concat({ type: 'start' }, this.hit());
    }
    // Karo henüz ekrana girmediyse dokunuş sayılmaz
    if (this.mode.move === 'flow' && this.current + 1 - this.pos > VISIBLE - 0.6) return out;

    if (lane === cur.lane) {
      out.push(...this.hit());
      if (this.pending && this.state === 'playing' && this.row(this.current).lane === this.pending.lane) {
        this.pending = null;
        out.push(...this.hit());
      }
      return out;
    }
    const at = rowIdx ?? this.current;
    // Zaten basılmış karoya yeniden değmek hata değildir
    if (at < this.current && this.row(at).lane === lane) return out;
    if (at >= this.current && this.row(at).trap === lane) return out.concat(this.end('trap', { row: at, lane }));
    if (!this.pending && this.row(this.current + 1).lane === lane) {
      this.pending = { lane, row: at, at: now };
      return out;
    }
    return out.concat(this.wrong(lane, at));
  }

  hit() {
    const { mode } = this;
    const i = this.current;
    const row = this.row(i);
    const gain = row.gold ? 2 : 1;
    this.score += gain;
    this.current++;
    const out = [{ type: 'hit', row: i, lane: row.lane, note: row.note, gain }];
    if (mode.goal && this.current >= mode.goal) return out.concat(this.end('done'));
    if (mode.stage && this.current % mode.stage === 0) {
      this.stage++;
      this.timeMax = this.timeLeft = mode.stageLimit(this.stage);
      out.push({ type: 'stage', stage: this.stage, limit: this.timeMax });
    }
    return out;
  }

  wrong(lane, row) {
    const { penalty } = this.mode;
    if (!penalty) return [this.end('wrong', { lane, row })];
    this.timeLeft = Math.max(0, this.timeLeft - penalty);
    const out = [{ type: 'penalty', lane, row, seconds: penalty }];
    return this.timeLeft === 0 ? out.concat(this.end('time')) : out;
  }

  end(reason, extra = {}) {
    this.state = 'over';
    this.reason = reason;
    this.pending = null;
    this.light = 'lit';
    return { type: 'over', reason, ...extra };
  }

  /** value: rekora girecek değer; Sprint yarım kaldıysa null */
  result() {
    const time = this.mode.metric === 'time';
    return {
      mode: this.mode.id,
      reason: this.reason,
      value: time ? (this.reason === 'done' ? Math.round(this.elapsed * 100) / 100 : null) : this.score,
      tiles: this.current,
      time: this.elapsed,
      pace: this.elapsed > 0.5 ? this.current / this.elapsed : 0,
    };
  }
}
