// Rekor oyunlarının sahnesi: 4 şerit, 4 satır. Kurallar engine.js'de; burada yalnızca çizim ve ses var.
import Phaser from 'phaser';
import { playMidi } from '../audio.js';
import { buzz } from '../haptics.js';
import { gamePalette } from '../theme.js';
import { setting } from '../settings.js';
import { T, num } from '../i18n.js';
import { RecordRun, LANES, VISIBLE } from './engine.js';
import { createStream } from './stream.js';
import { lowerIsBetter } from './modes.js';
import { songById } from '../tour/concerts.js';

const W = 720;
const LANE_W = W / LANES;
const HUD_H = 176;
const RED = 0xd9534f;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const now = () => performance.now() / 1000;

export class RecordScene extends Phaser.Scene {
  constructor() {
    super('RecordScene');
  }

  init(data) {
    this.cfg = data; // { mode, best, onEnd, onExit }
  }

  create() {
    this.H = this.scale.height;
    this.rowH = this.H / VISIBLE;
    this.P = gamePalette();
    this.input.addPointer(3);
    this.run = new RecordRun(this.cfg.mode, { notes: createStream() });
    this.view = 0; // çizilen kaydırma (satır)
    this.hitAt = new Map(); // satır -> basıldığı an (sönme animasyonu)
    this.bad = null; // yanınca kırmızı yanıp sönen hücre
    this.lamp = 1; // Karanlık Sahne: karoların görünürlüğü
    this.beaten = false;

    const { P, H } = this;
    const bg = this.add.graphics();
    bg.fillGradientStyle(P.bg1, P.bg1, P.bg2, P.bg2, 1).fillRect(0, 0, W, H);
    bg.lineStyle(2, P.line, 1);
    for (let i = 1; i < LANES; i++) bg.lineBetween(i * LANE_W, 0, i * LANE_W, H);
    this.g = this.add.graphics().setDepth(2);
    this.createHud();

    const y = this.rowY(0);
    this.startLabel = this.add
      .text(this.run.row(0).lane * LANE_W + LANE_W / 2, y + this.rowH / 2, T('BAŞLA'), { fontFamily: SANS, fontSize: '32px', fontStyle: 'bold', color: P.accentCss })
      .setOrigin(0.5)
      .setDepth(3);

    this.input.on('pointerdown', (p, over) => {
      if (over.length) return;
      const lane = Phaser.Math.Clamp(Math.floor(p.x / LANE_W), 0, LANES - 1);
      this.tap(lane, this.rowAt(p.y));
    });
    const KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    this.onKey = (e) => {
      if (e.repeat) return;
      const lane = KEYS.indexOf(e.code);
      if (lane >= 0) this.tap(lane, null);
      else if (e.code === 'Escape') this.cfg.onExit();
    };
    window.addEventListener('keydown', this.onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', this.onKey));
  }

  // Satır 0'ın altı ekranın bir satır yukarısındadır; satırlar yukarı doğru dizilir
  rowY(i) {
    return this.H - (i + 2 - this.view) * this.rowH;
  }
  rowAt(y) {
    return Math.max(0, Math.floor((this.H - y) / this.rowH - 1 + this.view));
  }

  // ---------- Üst bilgi ----------
  createHud() {
    const { P } = this;
    const { mode, best } = this.cfg;
    this.add.rectangle(W / 2, HUD_H / 2, W, HUD_H, P.hud, 0.86).setDepth(5);
    const back = this.add.circle(58, 66, 34, P.btn).setStrokeStyle(2, P.btnLine).setDepth(6);
    this.add.text(58, 66, '✕', { fontFamily: SANS, fontSize: '30px', color: P.softCss }).setOrigin(0.5).setDepth(7);
    back.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cfg.onExit());

    const text = (x, y, size, color, ox, font = SANS, style = 'normal') =>
      this.add.text(x, y, '', { fontFamily: font, fontSize: `${size}px`, fontStyle: style, color }).setOrigin(ox, 0.5).setDepth(6);
    text(W / 2, 30, 24, P.softCss, 0.5, SERIF).setText(T(mode.name));
    this.main = text(W / 2, 88, 76, P.accentCss, 0.5, SERIF, 'bold');
    this.sub = text(W / 2, 146, 24, P.textCss, 0.5);
    this.side = text(W - 28, 58, 34, P.textCss, 1, SANS, 'bold');
    this.sideSub = text(W - 28, 94, 20, P.softCss, 1);
    this.bar = null;
    if (mode.limit) {
      this.add.rectangle(W / 2, 5, W, 10, P.line).setDepth(6);
      this.bar = this.add.rectangle(0, 5, W, 10, P.accent).setOrigin(0, 0.5).setDepth(7);
    }
    this.bestText = best == null ? '' : `${T('Rekor')} ${lowerIsBetter(mode) ? `${num(best, 2)} ${T('sn')}` : best}`;
    this.drawHud();
  }

  drawHud() {
    const { run } = this;
    const { mode, best } = this.cfg;
    if (mode.goal) {
      this.main.setText(num(run.elapsed, 2));
      this.side.setText(`${run.current}/${mode.goal}`);
      this.sub.setText(this.bestText);
      return;
    }
    this.main.setText(String(run.score));
    if (mode.limit) {
      this.side.setText(num(run.timeLeft, 1)).setColor(run.timeLeft < 3 ? '#d9534f' : this.P.textCss);
      this.sideSub.setText(T('saniye'));
      this.bar.width = (W * run.timeLeft) / run.timeMax;
      this.bar.fillColor = run.timeLeft < 3 ? RED : this.P.accent;
    } else {
      this.side.setText(num(run.speed, 1));
      this.sideSub.setText(T('karo/sn'));
    }
    const left = best == null ? null : best - run.score + 1;
    if (this.beaten) this.sub.setText(`🏆 ${T('Yeni rekor!')}`);
    else if (left !== null && left > 0 && left <= 15) this.sub.setText(T('Rekora {n}', { n: left }));
    else if (mode.stage && run.state === 'playing') this.sub.setText(T('Yenilenmeye {n}', { n: mode.stage - (run.current % mode.stage) }));
    else this.sub.setText(this.bestText);
  }

  pop(x, y, msg, color, size = 38) {
    const t = this.add
      .text(x, y, msg, { fontFamily: SANS, fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#000000', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(8);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, delay: 250, duration: 550, onComplete: () => t.destroy() });
  }

  showSong(id) {
    this.songText?.destroy();
    const t = (this.songText = this.add
      .text(W / 2, HUD_H + 30, `♪ ${songById(id)?.title ?? ''}`, { fontFamily: SERIF, fontSize: '26px', color: '#ffe8a8', stroke: '#000000', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(6));
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 500 });
  }

  // ---------- Oynanış ----------
  tap(lane, row) {
    if (this.run.state === 'over') return;
    this.handle(this.run.tap(lane, row, now()));
  }

  handle(events) {
    for (const e of events) {
      if (e.type === 'start') this.startLabel.destroy();
      else if (e.type === 'hit') {
        playMidi(e.note.midi, 0.82, e.note.sec);
        buzz('tap');
        this.hitAt.set(e.row, this.time.now);
        if (e.note.song) this.showSong(e.note.song);
        if (e.gain > 1) this.pop(e.lane * LANE_W + LANE_W / 2, this.rowY(e.row) + 40, '+2', '#ffd75e');
        const { best, mode } = this.cfg;
        if (!this.beaten && best != null && !lowerIsBetter(mode) && this.run.score > best) {
          this.beaten = true;
          this.pop(W / 2, this.H * 0.36, T('Yeni rekor!'), '#ffd75e', 60);
        }
      } else if (e.type === 'stage') {
        this.pop(W / 2, this.H * 0.36, T('+{n} saniye', { n: num(e.limit, 1) }), '#7ee0b8', 50);
      } else if (e.type === 'penalty') {
        buzz('miss');
        playMidi(40, 0.6, 0.25);
        this.flashCell(e.lane, e.row);
        this.pop(e.lane * LANE_W + LANE_W / 2, this.cellY(e.row) + this.rowH / 2, `−${e.seconds} ${T('sn')}`, '#ff8a80');
      } else if (e.type === 'over') this.over(e);
    }
  }

  cellY(row) {
    return Phaser.Math.Clamp(this.rowY(row ?? this.run.current), HUD_H, this.H - this.rowH);
  }

  flashCell(lane, row) {
    const r = this.add.rectangle(lane * LANE_W + LANE_W / 2, this.cellY(row) + this.rowH / 2, LANE_W - 8, this.rowH - 8, RED, 0.85).setDepth(3);
    this.tweens.add({ targets: r, alpha: 0, duration: 380, onComplete: () => r.destroy() });
  }

  over(e) {
    const won = e.reason === 'done';
    if (won) buzz('win');
    else if (e.reason !== 'time') {
      buzz('fail');
      playMidi(40, 0.9, 0.6);
      playMidi(41, 0.9, 0.6);
      if (!setting('calm')) this.cameras.main.shake(180, 0.006);
      this.bad = { row: e.row, lane: e.lane };
      if (e.reason === 'missed') this.view -= 1; // kaçan karoyu görünür yere geri getir
    }
    this.drawHud();
    this.time.delayedCall(won || e.reason === 'time' ? 650 : 950, () => this.cfg.onEnd(this.run.result()));
  }

  update(_t, delta) {
    const { run } = this;
    this.handle(run.tick(now()));
    if (run.state !== 'over') {
      if (run.mode.move === 'flow') this.view = run.pos;
      else this.view += (run.current - this.view) * (1 - Math.exp(-delta / 38)); // yumuşak ama hızlı kayma
    }
    const lampTo = run.light === 'dark' ? 0 : run.light === 'warn' ? 0.45 : 1;
    this.lamp += (lampTo - this.lamp) * (1 - Math.exp(-delta / (run.light === 'warn' ? 160 : 60)));
    if (run.state === 'playing') this.drawHud();
    this.draw();
  }

  // ---------- Çizim ----------
  draw() {
    const { g, run, P, rowH } = this;
    g.clear();
    const first = Math.max(0, Math.floor(this.view) - 2);
    const pulse = 0.5 + 0.5 * Math.sin(this.time.now / 180);
    for (let i = first; i <= this.view + VISIBLE; i++) {
      if (run.mode.goal && i >= run.mode.goal) break;
      const y = this.rowY(i);
      if (y > this.H || y + rowH < 0) continue;
      const row = run.row(i);
      const x = row.lane * LANE_W;
      const hit = this.hitAt.get(i);
      if (hit !== undefined) {
        // Basılan karo parlayıp söner
        const k = Math.min(1, (this.time.now - hit) / 260);
        const grow = setting('calm') ? 0 : 6 * (1 - k);
        g.fillStyle(row.gold ? 0xffd75e : P.accent, 0.95 - 0.75 * k).fillRoundedRect(x + 5 - grow, y + 5 - grow, LANE_W - 10 + 2 * grow, rowH - 10 + 2 * grow, 14);
      } else {
        const next = i === run.current && run.state !== 'over';
        const a = this.lamp;
        g.fillStyle(row.gold ? 0xffd75e : P.tile, a).fillRoundedRect(x + 5, y + 5, LANE_W - 10, rowH - 10, 14);
        g.lineStyle(next ? 5 : 3, P.accent, a * (next && run.state === 'ready' ? 0.4 + 0.6 * pulse : next ? 1 : 0.55)).strokeRoundedRect(x + 5, y + 5, LANE_W - 10, rowH - 10, 14);
        if (row.gold) this.star(x + LANE_W / 2, y + rowH / 2, 34, a);
      }
      if (row.trap !== null && i >= run.current - 1) this.trap(row.trap * LANE_W, y);
    }
    if (this.bad) {
      const y = this.cellY(this.bad.row);
      g.fillStyle(RED, 0.45 + 0.45 * pulse).fillRoundedRect(this.bad.lane * LANE_W + 5, y + 5, LANE_W - 10, rowH - 10, 14);
      g.lineStyle(5, 0xffffff, 0.9).strokeRoundedRect(this.bad.lane * LANE_W + 5, y + 5, LANE_W - 10, rowH - 10, 14);
    }
  }

  trap(x, y) {
    const { g, rowH } = this;
    g.fillStyle(0x8f2430, 1).fillRoundedRect(x + 5, y + 5, LANE_W - 10, rowH - 10, 14);
    g.lineStyle(3, 0xff8a80, 0.9).strokeRoundedRect(x + 5, y + 5, LANE_W - 10, rowH - 10, 14);
    const cx = x + LANE_W / 2;
    const cy = y + rowH / 2;
    g.lineStyle(12, 0xffd9d5, 1).lineBetween(cx - 26, cy - 26, cx + 26, cy + 26).lineBetween(cx + 26, cy - 26, cx - 26, cy + 26);
  }

  star(cx, cy, r, alpha) {
    const pts = Array.from({ length: 10 }, (_, k) => {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const q = k % 2 ? r * 0.45 : r;
      return { x: cx + q * Math.cos(a), y: cy + q * Math.sin(a) };
    });
    this.g.fillStyle(0x5a3d00, alpha).fillPoints(pts, true);
  }
}
