// Konser mantığı: coşku metresi ve salondaki seyirci.
// Phaser'dan bağımsızdır; Node'da birim testleriyle doğrulanır (tests/concert.test.js).
//
// - Coşku (0–100): anlık enerji. İyi çaldıkça dolar, hata yaptıkça boşalır. Sıfıra inerse konser biter.
// - Salonda kalanlar: hata yapıldığında ve coşku düşükken seyircinin bir kısmı kalkıp gider, geri gelmez.
//   Şarkı sonunda salonda kalanların oranı yıldızları belirler.

export const HYPE = {
  start: 55,
  hit: 2,
  hitHot: 3, // 20+ komboda
  holdComplete: 4,
  missTile: 14,
  missWrong: 9,
  standUp: 85, // bu değerin üstünde seyirci ayağa kalkar
  sitDown: 70, // ayaktayken bunun altına inerse oturur
  lights: 75, // telefon flaşları
};

export const COMBO_MILESTONES = [10, 25, 50, 100, 150, 200];

export class ConcertState {
  constructor({ crowdSize, startHype = HYPE.start, missScale = 1, rng = Math.random } = {}) {
    if (!(crowdSize > 0)) throw new Error('crowdSize gerekli');
    this.crowdSize = crowdSize;
    this.missScale = missScale; // kolay duraklarda hatalar coşkuyu daha az düşürür
    this.present = crowdSize;
    this.hype = startHype;
    this.combo = 0;
    this.misses = 0;
    this.standing = false;
    this.lights = false;
    this.failed = false;
    this.rng = rng;
  }

  get attendance() {
    return this.present / this.crowdSize;
  }

  get mood() {
    if (this.hype >= HYPE.standUp) return 'ecstatic';
    if (this.hype >= 60) return 'happy';
    if (this.hype >= 30) return 'calm';
    return 'bored';
  }

  _clamp() {
    this.hype = Math.max(0, Math.min(100, this.hype));
  }

  _levelEvents(events) {
    if (!this.standing && this.hype >= HYPE.standUp) {
      this.standing = true;
      events.push({ type: 'stand' });
    } else if (this.standing && this.hype < HYPE.sitDown) {
      this.standing = false;
      events.push({ type: 'sit' });
    }
    const lightsNow = this.hype >= HYPE.lights && this.combo >= 25;
    if (lightsNow !== this.lights) {
      this.lights = lightsNow;
      events.push({ type: lightsNow ? 'lightsOn' : 'lightsOff' });
    }
  }

  /** Doğru karo. Dönen olaylar seyirci çizimine ve seslere iletilir. */
  hit() {
    if (this.failed) return [];
    const events = [];
    this.combo++;
    this.hype += this.combo >= 20 ? HYPE.hitHot : HYPE.hit;
    this._clamp();
    if (COMBO_MILESTONES.includes(this.combo)) {
      events.push({ type: 'cheer', level: COMBO_MILESTONES.indexOf(this.combo) + 1, combo: this.combo });
    }
    this._levelEvents(events);
    return events;
  }

  holdComplete() {
    if (this.failed) return [];
    const events = [{ type: 'applause', size: 'small' }];
    this.hype += HYPE.holdComplete;
    this._clamp();
    this._levelEvents(events);
    return events;
  }

  /** kind: 'tile' (karo kaçtı) | 'wrong' (boş şeride dokunuldu) */
  miss(kind = 'tile') {
    if (this.failed) return [];
    const events = [{ type: 'murmur' }];
    this.misses++;
    this.combo = 0;
    this.hype -= (kind === 'tile' ? HYPE.missTile : HYPE.missWrong) * this.missScale;
    this._clamp();

    // Coşku düşükken hata yapılırsa seyirci kalkıp gitmeye başlar
    let leave = 0;
    if (this.hype < 50) leave += 1;
    if (this.hype < 25) leave += 1;
    if (this.hype < 50 && this.rng() < 0.35) leave += 1;
    leave = Math.min(leave, this.present);
    if (leave > 0) {
      this.present -= leave;
      events.push({ type: 'leave', count: leave });
    }

    if (this.hype <= 0 || this.present === 0) {
      this.failed = true;
      this.present = 0; // herkes salonu terk eder
      events.push({ type: 'walkout' });
    }
    this._levelEvents(events);
    return events;
  }

  /** Şarkı bittiğinde: yıldızlar ve özet */
  summary(won) {
    const attendance = this.attendance;
    let stars = 0;
    if (won && !this.failed) {
      stars = attendance >= 0.95 && this.misses <= 2 ? 3 : attendance >= 0.75 ? 2 : 1;
    }
    return {
      stars,
      attendance,
      attendancePct: Math.round(attendance * 100),
      present: this.present,
      crowdSize: this.crowdSize,
      hype: Math.round(this.hype),
      standingOvation: stars === 3,
    };
  }
}
