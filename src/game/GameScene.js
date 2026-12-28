import Phaser from 'phaser';
import { playChunk, playMidi } from '../audio.js';
import { ConcertState } from './concert.js';
import { Crowd } from './Crowd.js';
import { gamePalette } from '../theme.js';
import { setting } from '../settings.js';
import { buzz } from '../haptics.js';
import { T, upper, lang } from '../i18n.js';

const W = 720;
let H = 1280; // gerçek yükseklik ekran oranına göre create() içinde ayarlanır
const LANES = 4;
const LANE_W = W / LANES;
const SLOT = 240; // bir "karo birimi"nin yüksekliği
const CROWD_H = 340; // konser modunda üstteki seyirci şeridinin yüksekliği
const RED = 0xd9534f;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const fmtMult = (m) => m.toLocaleString(lang(), { minimumFractionDigits: 1 });
let P = gamePalette(); // temanın renkleri, her oyun başında yenilenir

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    // { song, diff, onEnd, onExit, concert?: { venue }, labels?: { [şarkıId]: başlık } }
    this.cfg = data;
    this.track = data.song.create({ mult: data.diff.mult, minGap: data.diff.minGap });
    this.diff = data.diff;
  }

  create() {
    H = this.scale.height;
    P = gamePalette();
    this.input.addPointer(3); // çift karolar için çoklu dokunma

    this.state = 'ready'; // ready | playing | over
    this.tiles = [];
    this.groups = new Map();
    this.nextEvent = 0;
    this.current = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.misses = 0;
    this.lastDouble = -10;
    this.lastLanes = [];
    this.holds = []; // basılı tutulan uzun karolar
    this.lives = this.diff.lives;
    this.invulnUntil = 0;
    this.setMult(this.diff.mult);

    // Arka plan ve şerit çizgileri
    const bg = this.add.graphics();
    bg.fillGradientStyle(P.bg1, P.bg1, P.bg2, P.bg2, 1);
    bg.fillRect(0, 0, W, H);
    bg.lineStyle(2, P.line, 1);
    for (let i = 1; i < LANES; i++) bg.lineBetween(i * LANE_W, 0, i * LANE_W, H);

    this.laneFlash = Array.from({ length: LANES }, (_, i) =>
      this.add.rectangle(i * LANE_W + LANE_W / 2, H / 2, LANE_W, H, P.accent, 0).setDepth(1)
    );

    if (this.cfg.concert) {
      // Konser modu: canlar yerine coşku metresi, üstte canlı seyirci
      const venue = this.cfg.concert.venue;
      this.concert = new ConcertState({ crowdSize: venue.crowd, missScale: this.cfg.concert.missScale ?? 1 });
      this.crowd = new Crowd(this, venue, { width: W, height: CROWD_H, depth: 4 });
      this.crowd.setMood(this.concert.mood);
      this.createConcertHud();
    } else {
      this.concert = null;
      this.crowd = null;
      this.createHud();
    }
    this.updateHud();

    // İlk karo: alt kenarı ekranın alt kısmında, dokununca oyun başlar
    this.spawnY = H - 320;
    this.fillTiles();
    const firstGroup = this.groups.get(0);
    if (firstGroup) {
      this.startLabels = firstGroup.tiles.map((t) =>
        this.add
          .text(t.x, t.y, T('BAŞLA'), { fontFamily: SANS, fontSize: '30px', fontStyle: 'bold', color: P.accentCss })
          .setOrigin(0.5)
          .setDepth(3)
      );
      this.startPulse = this.tweens.add({ targets: firstGroup.tiles, alpha: 0.6, yoyo: true, repeat: -1, duration: 600 });
    }

    this.input.on('pointerdown', (p, over) => {
      if (over.length) return; // geri düğmesine basıldı
      const lane = Phaser.Math.Clamp(Math.floor(p.x / LANE_W), 0, LANES - 1);
      this.tap(lane, p.y, `p${p.id}`);
    });
    this.input.on('pointerup', (p) => this.releaseHold(`p${p.id}`));
    this.input.on('pointerupoutside', (p) => this.releaseHold(`p${p.id}`));

    // Bilgisayarda test: D F J K (Esc = menü). Tarayıcının kendi klavye olayını kullanıyoruz,
    // sahne yeniden başladığında dinleyici iki kez eklenmesin diye kapanışta kaldırıyoruz.
    const KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    this.onKey = (e) => {
      if (e.repeat) return;
      const lane = KEYS.indexOf(e.code);
      if (lane >= 0) this.tap(lane, H - SLOT, `k${e.code}`);
      else if (e.code === 'Escape') this.cfg.onExit();
    };
    this.onKeyUp = (e) => this.releaseHold(`k${e.code}`);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', this.onKey);
      window.removeEventListener('keyup', this.onKeyUp);
    });
  }

  // Tempo: bir vuruş kaç saniye, karolar saniyede kaç piksel insin
  setMult(mult) {
    this.mult = mult;
    this.secPerBeat = 60 / this.cfg.song.bpm / mult;
    this.speed = SLOT / (this.track.tileBeat * this.secPerBeat);
  }

  shake(ms, amount) {
    if (!setting('calm')) this.cameras.main.shake(ms, amount);
  }

  // ---------- HUD ----------
  createHud() {
    this.add.rectangle(W / 2, 100, W, 200, P.hud, 0.8).setDepth(4);

    const back = this.add.circle(62, 70, 34, P.btn).setStrokeStyle(2, P.btnLine).setDepth(6);
    this.add.text(62, 70, '✕', { fontFamily: SANS, fontSize: '30px', color: P.softCss }).setOrigin(0.5).setDepth(7);
    back.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cfg.onExit());

    this.add
      .text(W / 2, 40, this.cfg.song.title, { fontFamily: SERIF, fontSize: '26px', color: P.softCss })
      .setOrigin(0.5)
      .setDepth(6);

    this.add
      .text(W - 30, 70, `${T(this.diff.name)} · ${fmtMult(this.diff.mult)}x`, {
        fontFamily: SANS,
        fontSize: '22px',
        color: P.accentCss,
      })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.livesText = this.add
      .text(W - 30, 112, '', { fontFamily: SANS, fontSize: '30px', color: P.accentCss })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.scoreText = this.add
      .text(W / 2, 108, '0', { fontFamily: SERIF, fontSize: '78px', fontStyle: 'bold', color: P.accentCss })
      .setOrigin(0.5)
      .setDepth(6);

    this.comboText = this.add
      .text(W / 2, 172, '', { fontFamily: SANS, fontSize: '24px', color: P.textCss })
      .setOrigin(0.5)
      .setDepth(6);

    this.add.rectangle(W / 2, 4, W, 8, P.line).setDepth(6);
    this.progressBar = this.add.rectangle(0, 4, 0, 8, P.accent).setOrigin(0, 0.5).setDepth(7);
  }

  createConcertHud() {
    const venue = this.cfg.concert.venue;
    const back = this.add.circle(52, 46, 30, 0x151821, 0.9).setStrokeStyle(2, 0x2c3140).setDepth(8);
    this.add.text(52, 46, '✕', { fontFamily: SANS, fontSize: '26px', color: '#c9cbd6' }).setOrigin(0.5).setDepth(9);
    back.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cfg.onExit());

    const stroke = { stroke: '#000000', strokeThickness: 6 };
    this.add.text(W / 2, 32, T(this.cfg.song.title), { fontFamily: SERIF, fontSize: '26px', color: '#f3e3b5', ...stroke }).setOrigin(0.5).setDepth(8);
    this.add.text(W / 2, 62, upper(T(venue.name)), { fontFamily: SANS, fontSize: '17px', fontStyle: 'bold', color: '#e8c26a', ...stroke }).setOrigin(0.5).setDepth(8);

    // coşku metresi
    const bx = 110, bw = W - 150, by = 98;
    this.add.text(bx - 14, by, T('COŞKU'), { fontFamily: SANS, fontSize: '16px', fontStyle: 'bold', color: '#ffffff', ...stroke }).setOrigin(1, 0.5).setDepth(8);
    this.add.rectangle(bx, by, bw, 16, 0x000000, 0.55).setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff, 0.35).setDepth(8);
    this.hypeFill = this.add.rectangle(bx + 2, by, 0, 12, 0xe8c26a).setOrigin(0, 0.5).setDepth(8);
    this.hypeMax = bw - 4;
    this.hypeIcon = this.add.text(bx + bw + 6, by, '🔥', { fontSize: '24px' }).setOrigin(0, 0.5).setDepth(8);

    this.scoreText = this.add
      .text(W / 2, CROWD_H + 56, '0', { fontFamily: SERIF, fontSize: '72px', fontStyle: 'bold', color: '#e8c26a', stroke: '#000000', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(6);
    this.comboText = this.add
      .text(W / 2, CROWD_H + 112, '', { fontFamily: SANS, fontSize: '24px', color: '#f4f1ea', stroke: '#000000', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(6);
    this.livesText = null;
    this.add.rectangle(W / 2, 4, W, 8, 0x1c1f29).setDepth(9);
    this.progressBar = this.add.rectangle(0, 4, 0, 8, P.accent).setOrigin(0, 0.5).setDepth(9);
  }

  hypeColor(h) {
    if (h >= 85) return 0xff5a36;
    if (h >= 60) return 0xffb13b;
    if (h >= 30) return 0xe8c26a;
    return 0x7f8ba3;
  }

  handleConcert(events) {
    if (!this.concert) return;
    for (const e of events) this.crowd.react(e);
    this.crowd.setMood(this.concert.mood);
  }

  concertMiss({ lane, y, tile }) {
    if (this.time.now < this.invulnUntil) {
      if (tile) this.missGroup(tile.group);
      return;
    }
    this.invulnUntil = this.time.now + 400;
    this.handleConcert(this.concert.miss(tile ? 'tile' : 'wrong'));
    if (this.concert.failed) {
      this.fail({ lane, y, tile });
      return;
    }
    this.shake(100, 0.003);
    buzz('miss');
    playMidi(40, 0.6, 0.3);
    if (tile) {
      this.missGroup(tile.group);
    } else {
      this.misses++;
      this.combo = 0;
      const wrong = this.add
        .rectangle(lane * LANE_W + LANE_W / 2, Math.max(CROWD_H + SLOT / 2, y), LANE_W - 10, SLOT - 8, RED, 0.85)
        .setDepth(3);
      this.tweens.add({ targets: wrong, alpha: 0, duration: 450, onComplete: () => wrong.destroy() });
      this.updateHud();
    }
  }

  showLabel(id) {
    const title = this.cfg.labels?.[id];
    if (!title) return;
    const y = (this.concert ? CROWD_H : 200) + 190;
    const t = this.add
      .text(W / 2, y, title, { fontFamily: SERIF, fontSize: '44px', fontStyle: 'bold', color: '#ffe8a8', stroke: '#000000', strokeThickness: 8, align: 'center', wordWrap: { width: W - 60 } })
      .setOrigin(0.5)
      .setDepth(9)
      .setAlpha(0)
      .setScale(0.8);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, y: y - 40, delay: 1600, duration: 500, onComplete: () => t.destroy() });
  }

  updateHud() {
    this.scoreText.setText(String(this.score));
    if (this.concert) {
      const h = this.concert.hype;
      this.hypeFill.width = (this.hypeMax * h) / 100;
      this.hypeFill.fillColor = this.hypeColor(h);
      this.hypeIcon.setAlpha(h >= 60 ? 1 : 0.35);
    }
    if (this.livesText && Number.isFinite(this.diff.lives)) {
      const full = '♥'.repeat(Math.max(0, this.lives));
      const empty = '♡'.repeat(Math.max(0, this.diff.lives - this.lives));
      this.livesText.setText(full + empty);
    }
    this.comboText.setText(this.combo >= 5 ? `${this.combo} ${T('kombo')} 🔥` : '');
    this.progressBar.width = W * Math.min(1, this.current / this.track.total);
  }

  // ---------- Karolar ----------
  fillTiles() {
    while (this.spawnY > -SLOT * 2) {
      const ev = this.track.next(this.nextEvent);
      if (!ev) break;
      this.spawnEvent(ev);
    }
  }

  spawnEvent(ev) {
    // Karolar arası mesafe müziğin süresiyle orantılı: ritim doğru kalsın
    const spacing = (ev.d / this.track.tileBeat) * SLOT;
    // Karonun boyu sesin süresidir; sus varsa ardında boşluk kalır
    const body = ((ev.len ?? ev.d) / this.track.tileBeat) * SLOT;
    const h = ev.run ? body : Math.min(body, SLOT * 2);
    const long = ev.run || body > SLOT * 1.2;
    const isDouble = this.diff.chords && !long && ev.accent && this.nextEvent - this.lastDouble >= 4 && this.nextEvent > 0;
    if (isDouble) this.lastDouble = this.nextEvent;
    const count = isDouble ? 2 : 1;
    const lanes = this.pickLanes(count);
    const group = { idx: this.nextEvent, tiles: [], remaining: count, notes: ev.notes, played: false, label: ev.label, run: ev.run };
    const y = this.spawnY - h / 2;

    lanes.forEach((lane) => {
      const tile = this.add.rectangle(lane * LANE_W + LANE_W / 2, y, LANE_W - 10, h - 8, P.tile).setDepth(2);
      tile.setStrokeStyle(3, P.accent, 0.9);
      tile.lane = lane;
      tile.h = h;
      tile.group = group;
      tile.hit = false;
      tile.long = long;
      if (tile.long) {
        // Uzun karo: ortada ince çizgi, altta "basılı tut" noktası
        tile.mark = this.add.rectangle(tile.x, y, 6, h - 60, P.accent, 0.35).setDepth(2);
        tile.dot = this.add.circle(tile.x, y + h / 2 - 40, 14, P.accent, 0.8).setDepth(2);
        if (ev.run) {
          // Hızlı geçit: her nota karonun üstünde kendi yerinde küçük bir nokta
          const offs = [...new Set(ev.notes.map((n) => n[1]))].filter((o) => o > 0);
          tile.lastOnset = (Math.max(...offs) / this.track.tileBeat) * SLOT;
          tile.beads = offs.map((o) =>
            this.add.circle(tile.x, y + h / 2 - Math.max(40, (o / this.track.tileBeat) * SLOT), 8, P.accent, 0.9).setDepth(2)
          );
        }
      }
      group.tiles.push(tile);
      this.tiles.push(tile);
    });

    this.groups.set(group.idx, group);
    this.nextEvent++;
    this.spawnY -= spacing;
  }

  pickLanes(count) {
    let pool = [0, 1, 2, 3].filter((l) => !this.lastLanes.includes(l));
    if (pool.length < count) pool = [0, 1, 2, 3];
    Phaser.Utils.Array.Shuffle(pool);
    const lanes = pool.slice(0, count);
    this.lastLanes = lanes;
    return lanes;
  }

  moveTile(t, dy) {
    t.y += dy;
    if (t.mark) t.mark.y += dy;
    if (t.dot) t.dot.y += dy;
    t.beads?.forEach((b) => (b.y += dy));
  }

  removeTile(t) {
    this.tiles = this.tiles.filter((x) => x !== t);
    if (t.mark) t.mark.destroy();
    if (t.dot) t.dot.destroy();
    t.beads?.forEach((b) => b.destroy());
    t.mark = t.dot = t.beads = null;
  }

  // ---------- Oynanış ----------
  tap(lane, y, key) {
    this.flashLane(lane);
    if (this.state === 'over') return;

    const group = this.groups.get(this.current);
    if (!group) return;
    const tile = group.tiles.find((t) => t.lane === lane && !t.hit);

    if (this.state === 'ready') {
      if (tile) {
        this.state = 'playing';
        this.startPulse?.stop();
        group.tiles.forEach((t) => t.setAlpha(1));
        this.startLabels?.forEach((l) => l.destroy());
        this.hitTile(tile, key);
      }
      return;
    }

    if (tile) {
      const bottom = tile.y + tile.h / 2;
      // karo yeterince aşağı inmiş mi? (konserde seyircinin arkasındaki karolara dokunulamaz)
      const windowTop = this.diff.wide ? (this.concert ? CROWD_H - 60 : 0) : H * 0.28;
      if (bottom >= windowTop) this.hitTile(tile, key);
      return;
    }

    // Uzun karoyu tutarken aynı şeride tekrar dokunmak hata sayılmaz
    if (this.holds.some((hd) => hd.tile.lane === lane && !hd.ended)) return;

    // Boş şeride dokunuldu
    if (this.diff.wide || this.diff.noFail) {
      this.combo = 0;
      if (this.concert) this.concert.combo = 0;
      this.updateHud();
      return;
    }
    if (this.concert) this.concertMiss({ lane, y });
    else this.loseLife({ lane, y });
  }

  hitTile(t, key) {
    t.hit = true;
    const g = t.group;
    if (!g.played) {
      // Tek nota ya da (uzun karoda) basılı tutuldukça çalan hızlı geçit
      g.sound = playChunk(g.notes, this.secPerBeat);
      g.played = true;
      if (g.label) this.showLabel(g.label);
      if (this.concert) this.handleConcert(this.concert.hit());
    }
    this.score += 1;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    this.removeTile(t);
    if (t.long) {
      this.startHold(t, key);
    } else {
      t.setFillStyle(P.accent, 1);
      this.tweens.add({ targets: t, alpha: 0, scaleX: 1.08, duration: 200, onComplete: () => t.destroy() });
    }

    g.remaining--;
    if (g.remaining === 0) this.advance();
    this.updateHud();
  }

  // ---------- Uzun karolar ----------
  startHold(t, key) {
    const bottom = t.y + t.h / 2;
    t.setFillStyle(P.hold, 1);
    const fill = this.add
      .rectangle(t.x, bottom - 4, LANE_W - 16, t.h - 14, P.accent, 0.9)
      .setOrigin(0.5, 1)
      .setDepth(3);
    fill.scaleY = 0.15;
    this.holds.push({ tile: t, fill, key, b0: bottom, progress: 0, ended: false });
  }

  releaseHold(key) {
    for (const hd of this.holds) {
      if (hd.key !== key || hd.ended) continue;
      hd.ended = true;
      if (hd.tile.group.run) hd.tile.group.sound?.release(); // parmak kalktı: kalan notalar çalmaz
      if (hd.progress >= 0.5) {
        this.score += 1;
        this.popText(hd.tile.x, hd.tile.y + hd.tile.h / 2 - 60, '+1', P.textCss);
      }
      hd.fill.setAlpha(0.45);
      this.updateHud();
    }
  }

  completeHold(hd) {
    hd.ended = true;
    this.score += 2;
    this.popText(hd.tile.x, hd.tile.y + hd.tile.h / 2 - 60, T('+2 Tam!'), P.accentCss);
    // Coşku artar ama alkış çalınmaz: uzun karolar sık, alkış ezginin üstüne binmesin
    if (this.concert) this.handleConcert(this.concert.holdComplete().filter((e) => e.type !== 'applause'));
    hd.tile.setFillStyle(P.accent, 1);
    this.tweens.add({ targets: [hd.tile, hd.fill], alpha: 0, duration: 250 });
    this.updateHud();
  }

  updateHolds(dy) {
    for (const hd of this.holds) {
      const t = hd.tile;
      t.y += dy;
      hd.fill.y += dy;
      if (!hd.ended) {
        // Karo aşağı indikçe dolar; tamamen dolunca bonus
        const moved = t.y + t.h / 2 - hd.b0;
        // Hızlı geçitte son nota da çalınca tamamlanır; tek uzun notada biraz erken bırakmak serbest
        hd.progress = Phaser.Math.Clamp(t.group.run ? moved / (t.lastOnset + 12) : (moved + SLOT * 0.35) / t.h, 0.15, 1);
        hd.fill.scaleY = hd.progress;
        if (hd.progress >= 1) this.completeHold(hd);
      }
    }
    // Ekrandan çıkanları temizle
    this.holds = this.holds.filter((hd) => {
      if (hd.tile.y - hd.tile.h / 2 > H && (hd.ended || !hd.tile.group.run)) {
        hd.tile.destroy();
        hd.fill.destroy();
        return false;
      }
      return true;
    });
  }

  popText(x, y, msg, color) {
    const txt = this.add
      .text(x, y, msg, { fontFamily: SANS, fontSize: '30px', fontStyle: 'bold', color })
      .setOrigin(0.5)
      .setDepth(8);
    this.tweens.add({ targets: txt, y: y - 70, alpha: 0, duration: 650, onComplete: () => txt.destroy() });
  }

  // ---------- Can sistemi ----------
  loseLife({ lane, y, tile }) {
    if (this.time.now < this.invulnUntil) {
      // Az önce can gitti: aynı anda ikinci can gitmesin, kaçan karo yine de temizlensin
      if (tile) this.missGroup(tile.group);
      return;
    }
    this.lives--;
    this.updateHud();
    if (this.lives <= 0) {
      this.fail({ lane, y, tile });
      return;
    }
    this.invulnUntil = this.time.now + 500;
    this.shake(120, 0.004);
    buzz('miss');
    playMidi(40, 0.7, 0.35);
    this.tweens.add({ targets: this.livesText, scale: 1.35, yoyo: true, duration: 120 });
    if (tile) {
      this.missGroup(tile.group);
    } else {
      this.misses++;
      this.combo = 0;
      const wrong = this.add
        .rectangle(lane * LANE_W + LANE_W / 2, Math.max(SLOT / 2, y), LANE_W - 10, SLOT - 8, RED, 0.85)
        .setDepth(3);
      this.tweens.add({ targets: wrong, alpha: 0, duration: 450, onComplete: () => wrong.destroy() });
      this.updateHud();
    }
  }

  advance() {
    this.groups.delete(this.current);
    this.current++;
    if (this.current >= this.track.total) {
      this.state = 'over';
      this.updateHud();
      this.time.delayedCall(1600, () => this.finish(true)); // son akor tınlasın
      if (this.crowd) this.time.delayedCall(900, () => this.crowd.finale(this.concert.summary(true)));
    }
  }

  missGroup(group) {
    // Yumuşak mod: kaçırılan karolar kırmızı olup kaybolur, oyun devam eder
    this.misses++;
    this.combo = 0;
    for (const t of group.tiles) {
      if (t.hit) continue;
      t.hit = true;
      this.removeTile(t);
      t.setFillStyle(RED, 0.8);
      this.tweens.add({ targets: t, alpha: 0, duration: 300, onComplete: () => t.destroy() });
    }
    this.advance();
    this.updateHud();
  }

  fail({ lane, y, tile }) {
    this.state = 'over';
    this.shake(180, 0.006);
    buzz('fail');
    playMidi(40, 0.9, 0.6);
    playMidi(41, 0.9, 0.6);

    if (tile) {
      // Kaçırılan karoyu görünür yere geri kaydır
      const shift = tile.y + tile.h / 2 - (H - 30);
      if (shift > 0) {
        for (const t of this.tiles) {
          this.tweens.add({ targets: [t, t.mark, t.dot, ...(t.beads ?? [])].filter(Boolean), y: `-=${shift}`, duration: 250 });
        }
      }
      tile.setFillStyle(RED, 1);
      this.tweens.add({ targets: tile, alpha: 0.3, yoyo: true, repeat: 3, duration: 140 });
    } else {
      const wrong = this.add
        .rectangle(lane * LANE_W + LANE_W / 2, Math.max(SLOT / 2, y), LANE_W - 10, SLOT - 8, RED, 1)
        .setDepth(3);
      this.tweens.add({ targets: wrong, alpha: 0.3, yoyo: true, repeat: 3, duration: 140 });
    }
    this.time.delayedCall(this.concert ? 1900 : 1100, () => this.finish(false));
  }

  finish(won) {
    if (won && this.concert) {
      // Seyirci alkışını izlemek için sonucu biraz geciktir
      this.time.delayedCall(1800, () => this.emitEnd(won));
      return;
    }
    this.emitEnd(won);
  }

  emitEnd(won) {
    const total = this.track.total;
    this.cfg.onEnd({
      won,
      score: this.score,
      maxCombo: this.maxCombo,
      misses: this.misses,
      livesLeft: this.lives,
      concert: this.concert ? this.concert.summary(won) : null,
      progress: Math.round((Math.min(this.current, total) / total) * 100),
    });
  }

  flashLane(lane) {
    const r = this.laneFlash[lane];
    this.tweens.killTweensOf(r);
    r.setAlpha(0.12);
    this.tweens.add({ targets: r, alpha: 0, duration: 220 });
  }

  update(_time, delta) {
    if (this.crowd) this.crowd.update(delta);
    if (this.state !== 'playing') return;
    const dy = (this.speed * delta) / 1000;
    for (const t of this.tiles) this.moveTile(t, dy);
    this.updateHolds(dy);
    this.spawnY += dy;
    this.fillTiles();

    const group = this.groups.get(this.current);
    if (!group) return;
    const missed = group.tiles.find((t) => !t.hit && t.y - t.h / 2 > H - SLOT * 0.35);
    if (!missed) return;
    if (this.diff.noFail) this.missGroup(group);
    else if (this.concert) this.concertMiss({ lane: missed.lane, tile: missed });
    else this.loseLife({ lane: missed.lane, tile: missed });
  }
}
