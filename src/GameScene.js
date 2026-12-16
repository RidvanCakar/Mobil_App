import Phaser from 'phaser';
import { playChunk, playMidi } from './audio.js';

const W = 720;
let H = 1280; // gerçek yükseklik ekran oranına göre create() içinde ayarlanır
const LANES = 4;
const LANE_W = W / LANES;
const SLOT = 240; // bir "karo birimi"nin yüksekliği
const GOLD = 0xe8c26a;
const RED = 0xd9534f;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const fmtMult = (m) => (Number.isInteger(m) ? m.toFixed(1) : String(m)).replace('.', ',');

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.cfg = data; // { song, diff, onEnd, onExit }
    this.track = data.song.create();
    this.diff = data.diff;
  }

  create() {
    H = this.scale.height;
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
    this.setMult(this.diff.mult);

    // Arka plan ve şerit çizgileri
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x10121a, 0x10121a, 0x07080c, 0x07080c, 1);
    bg.fillRect(0, 0, W, H);
    bg.lineStyle(2, 0x222633, 1);
    for (let i = 1; i < LANES; i++) bg.lineBetween(i * LANE_W, 0, i * LANE_W, H);

    this.laneFlash = Array.from({ length: LANES }, (_, i) =>
      this.add.rectangle(i * LANE_W + LANE_W / 2, H / 2, LANE_W, H, GOLD, 0).setDepth(1)
    );

    this.createHud();

    // İlk karo: alt kenarı ekranın alt kısmında, dokununca oyun başlar
    this.spawnY = H - 320;
    this.fillTiles();
    const firstGroup = this.groups.get(0);
    if (firstGroup) {
      this.startLabels = firstGroup.tiles.map((t) =>
        this.add
          .text(t.x, t.y, 'BAŞLA', { fontFamily: SANS, fontSize: '30px', fontStyle: 'bold', color: '#e8c26a' })
          .setOrigin(0.5)
          .setDepth(3)
      );
      this.startPulse = this.tweens.add({ targets: firstGroup.tiles, alpha: 0.6, yoyo: true, repeat: -1, duration: 600 });
    }

    this.input.on('pointerdown', (p, over) => {
      if (over.length) return; // geri düğmesine basıldı
      const lane = Phaser.Math.Clamp(Math.floor(p.x / LANE_W), 0, LANES - 1);
      this.tap(lane, p.y);
    });

    // Bilgisayarda test: D F J K (Esc = menü). Tarayıcının kendi klavye olayını kullanıyoruz,
    // sahne yeniden başladığında dinleyici iki kez eklenmesin diye kapanışta kaldırıyoruz.
    const KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    this.onKey = (e) => {
      if (e.repeat) return;
      const lane = KEYS.indexOf(e.code);
      if (lane >= 0) this.tap(lane, H - SLOT);
      else if (e.code === 'Escape') this.cfg.onExit();
    };
    window.addEventListener('keydown', this.onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', this.onKey));
  }

  // Tempo: bir vuruş kaç saniye, karolar saniyede kaç piksel insin
  setMult(mult) {
    this.mult = mult;
    this.secPerBeat = 60 / this.cfg.song.bpm / mult;
    this.speed = SLOT / (this.track.tileBeat * this.secPerBeat);
  }

  // ---------- HUD ----------
  createHud() {
    this.add.rectangle(W / 2, 100, W, 200, 0x07080c, 0.72).setDepth(4);

    const back = this.add.circle(62, 70, 34, 0x151821).setStrokeStyle(2, 0x2c3140).setDepth(6);
    this.add.text(62, 70, '✕', { fontFamily: SANS, fontSize: '30px', color: '#c9cbd6' }).setOrigin(0.5).setDepth(7);
    back.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cfg.onExit());

    this.add
      .text(W / 2, 40, this.cfg.song.title, { fontFamily: SERIF, fontSize: '26px', color: '#9a9fb2' })
      .setOrigin(0.5)
      .setDepth(6);

    this.add
      .text(W - 30, 70, `${this.diff.name} · ${fmtMult(this.diff.mult)}x`, {
        fontFamily: SANS,
        fontSize: '22px',
        color: '#e8c26a',
      })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.scoreText = this.add
      .text(W / 2, 108, '0', { fontFamily: SERIF, fontSize: '78px', fontStyle: 'bold', color: '#e8c26a' })
      .setOrigin(0.5)
      .setDepth(6);

    this.comboText = this.add
      .text(W / 2, 172, '', { fontFamily: SANS, fontSize: '24px', color: '#f4f1ea' })
      .setOrigin(0.5)
      .setDepth(6);

    this.add.rectangle(W / 2, 4, W, 8, 0x1c1f29).setDepth(6);
    this.progressBar = this.add.rectangle(0, 4, 0, 8, GOLD).setOrigin(0, 0.5).setDepth(7);
    if (this.track.total === Infinity) this.progressBar.setVisible(false);
  }

  updateHud() {
    this.scoreText.setText(String(this.score));
    this.comboText.setText(this.combo >= 5 ? `${this.combo} kombo 🔥` : '');
    if (this.track.total !== Infinity) {
      this.progressBar.width = W * Math.min(1, this.current / this.track.total);
    }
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
    const h = Math.min(spacing, SLOT * 2);
    const isDouble = this.diff.chords && ev.accent && this.nextEvent - this.lastDouble >= 4 && this.nextEvent > 0;
    if (isDouble) this.lastDouble = this.nextEvent;
    const count = isDouble ? 2 : 1;
    const lanes = this.pickLanes(count);
    const group = { idx: this.nextEvent, tiles: [], remaining: count, notes: ev.notes, played: false };
    const y = this.spawnY - h / 2;

    lanes.forEach((lane) => {
      const tile = this.add.rectangle(lane * LANE_W + LANE_W / 2, y, LANE_W - 10, h - 8, 0x1d2230).setDepth(2);
      tile.setStrokeStyle(3, GOLD, 0.9);
      tile.lane = lane;
      tile.h = h;
      tile.group = group;
      tile.hit = false;
      tile.long = spacing > SLOT * 1.2;
      if (tile.long) tile.mark = this.add.rectangle(tile.x, y, 6, h - 60, GOLD, 0.35).setDepth(2);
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
  }

  removeTile(t) {
    this.tiles = this.tiles.filter((x) => x !== t);
    if (t.mark) t.mark.destroy();
  }

  // ---------- Oynanış ----------
  tap(lane, y) {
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
        this.hitTile(tile);
      }
      return;
    }

    if (tile) {
      const bottom = tile.y + tile.h / 2;
      const windowTop = this.diff.wide ? 0 : H * 0.28; // karo yeterince aşağı inmiş mi?
      if (bottom >= windowTop) this.hitTile(tile);
      return;
    }

    // Boş şeride dokunuldu
    if (this.diff.wide || this.diff.noFail) {
      this.combo = 0;
      this.updateHud();
      return;
    }
    this.fail({ lane, y });
  }

  hitTile(t) {
    t.hit = true;
    const g = t.group;
    if (!g.played) {
      // Karonun müzik parçası: ezgi + eşlik, gerçek ritmiyle
      playChunk(g.notes, this.secPerBeat);
      g.played = true;
    }
    this.score += t.long ? 2 : 1;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    this.removeTile(t);
    t.setFillStyle(GOLD, 1);
    this.tweens.add({ targets: t, alpha: 0, scaleX: 1.08, duration: 200, onComplete: () => t.destroy() });

    g.remaining--;
    if (g.remaining === 0) this.advance();
    this.updateHud();
  }

  advance() {
    this.groups.delete(this.current);
    this.current++;
    // Sonsuz modda giderek hızlanır
    if (this.track.total === Infinity && this.current % 16 === 0) {
      this.setMult(Math.min(this.diff.mult * 2, this.mult + 0.04));
    }
    if (this.current >= this.track.total) {
      this.state = 'over';
      this.updateHud();
      this.time.delayedCall(1600, () => this.finish(true)); // son akor tınlasın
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
    this.cameras.main.shake(180, 0.006);
    playMidi(40, 0.9, 0.6);
    playMidi(41, 0.9, 0.6);

    if (tile) {
      // Kaçırılan karoyu görünür yere geri kaydır
      const shift = tile.y + tile.h / 2 - (H - 30);
      if (shift > 0) {
        for (const t of this.tiles) {
          this.tweens.add({ targets: t.mark ? [t, t.mark] : t, y: `-=${shift}`, duration: 250 });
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
    this.time.delayedCall(1100, () => this.finish(false));
  }

  finish(won) {
    const total = this.track.total;
    this.cfg.onEnd({
      won,
      endless: total === Infinity,
      score: this.score,
      maxCombo: this.maxCombo,
      misses: this.misses,
      progress: total === Infinity ? null : Math.round((Math.min(this.current, total) / total) * 100),
    });
  }

  flashLane(lane) {
    const r = this.laneFlash[lane];
    this.tweens.killTweensOf(r);
    r.setAlpha(0.12);
    this.tweens.add({ targets: r, alpha: 0, duration: 220 });
  }

  update(_time, delta) {
    if (this.state !== 'playing') return;
    const dy = (this.speed * delta) / 1000;
    for (const t of this.tiles) this.moveTile(t, dy);
    this.spawnY += dy;
    this.fillTiles();

    const group = this.groups.get(this.current);
    if (!group) return;
    const missed = group.tiles.find((t) => !t.hit && t.y - t.h / 2 > H - SLOT * 0.35);
    if (!missed) return;
    if (this.diff.noFail) this.missGroup(group);
    else this.fail({ lane: missed.lane, tile: missed });
  }
}
