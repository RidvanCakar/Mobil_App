// Canlı seyirci: mekânı ve kişileri çizer, konser olaylarına tepki verir.
// Sadece görüntü ve sesten sorumludur; kararları ConcertState (concert.js) verir.
import Phaser from 'phaser';
import * as sfx from '../crowdAudio.js';

const SKIN = [0xf1c9a5, 0xe0ac7e, 0xc68a5c, 0x8d5a3b];
const HAIR = [0x1d140f, 0x3b2516, 0x6b4a2b, 0x9a9a9a, 0x2a1c14];
const CLOTH = [0x2f4a6d, 0x7a2e2e, 0x2f5d44, 0x5b4a7a, 0x8a6d2f, 0x3d3d46, 0x9c4f2a, 0x2b6670];
const SCARF = [0x9b3d5a, 0x3e6a8a, 0x6d5a2b, 0x5d7a3e];
const BEANIE = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xffffff];
const POSES = ['sit', 'clap', 'cheer', 'halay'];

const CHEERS = ['Bravo!', 'Yaşa!', 'Helal olsun!', 'Maşallah!', 'Bir daha!', 'Süpersin!', 'Oley!', 'Çok güzel!'];
const MURMURS = ['Hıh…', 'Ooo…', 'Tüh!', 'Hay aksi!', 'Ne oldu?'];
const LEAVES = ['Ben kaçtım', 'Gidiyorum…', 'Sıkıldım'];

const TEX_W = 80;
const TEX_H = 120;

function pick(arr, rnd = Math.random) {
  return arr[Math.floor(rnd() * arr.length)];
}

/** Kişi dokusu: kıyafet, ten, saç/eşarp/bere ve poz kombinasyonu */
function ensureTexture(scene, look, pose) {
  const key = `cp_${look.id}_${pose}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const cx = TEX_W / 2;

  // kollar (gövdenin arkasında kalanlar)
  g.fillStyle(look.cloth, 1);
  if (pose === 'cheer') {
    g.fillRoundedRect(8, 22, 12, 52, 6);
    g.fillRoundedRect(TEX_W - 20, 22, 12, 52, 6);
  } else if (pose === 'halay') {
    g.fillRoundedRect(-2, 66, 30, 12, 6);
    g.fillRoundedRect(TEX_W - 28, 66, 30, 12, 6);
  }
  // gövde
  g.fillStyle(look.cloth, 1);
  g.fillRoundedRect(12, 62, TEX_W - 24, TEX_H - 62, { tl: 22, tr: 22, bl: 4, br: 4 });
  // yaka
  g.fillStyle(0x000000, 0.18);
  g.fillTriangle(cx - 9, 62, cx + 9, 62, cx, 74);
  // ellerin konumu
  g.fillStyle(look.skin, 1);
  if (pose === 'clap') {
    g.fillCircle(cx - 6, 78, 7);
    g.fillCircle(cx + 6, 76, 7);
  } else if (pose === 'cheer') {
    g.fillCircle(14, 20, 8);
    g.fillCircle(TEX_W - 14, 20, 8);
  } else if (pose === 'halay') {
    g.fillCircle(2, 72, 7);
    g.fillCircle(TEX_W - 2, 72, 7);
  }
  // baş
  if (look.hair === 'scarf') {
    g.fillStyle(look.scarf, 1);
    g.fillRoundedRect(cx - 24, 16, 48, 56, 22);
    g.fillStyle(look.skin, 1);
    g.fillEllipse(cx, 42, 30, 34);
  } else {
    if (look.hair === 'long') {
      g.fillStyle(look.hairColor, 1);
      g.fillRoundedRect(cx - 23, 22, 46, 46, 14);
    }
    g.fillStyle(look.skin, 1);
    g.fillCircle(cx, 40, 20);
    if (look.hair === 'beanie') {
      g.fillStyle(look.beanie, 1);
      g.fillRoundedRect(cx - 21, 14, 42, 22, { tl: 20, tr: 20, bl: 4, br: 4 });
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(cx, 13, 5);
    } else if (look.hair !== 'bald') {
      g.fillStyle(look.hairColor, 1);
      g.beginPath();
      g.slice(cx, 40, 21, Phaser.Math.DegToRad(180), Phaser.Math.DegToRad(360), false);
      g.fillPath();
    }
    if (look.mustache) {
      g.fillStyle(look.hairColor, 0.9);
      g.fillRoundedRect(cx - 8, 48, 16, 4, 2);
    }
  }
  g.generateTexture(key, TEX_W, TEX_H);
  g.destroy();
  return key;
}

function makeLook(i, venue, rnd) {
  const r = rnd();
  const hair = venue.decor === 'festival' && r < 0.45 ? 'beanie' : r < 0.18 ? 'scarf' : r < 0.38 ? 'long' : r < 0.46 ? 'bald' : 'short';
  return {
    id: `${venue.id}_${i}`,
    skin: pick(SKIN, rnd),
    hairColor: pick(HAIR, rnd),
    cloth: pick(CLOTH, rnd),
    scarf: pick(SCARF, rnd),
    beanie: pick(BEANIE, rnd),
    hair,
    mustache: hair === 'short' && rnd() < 0.35,
  };
}

export class Crowd {
  /**
   * @param scene Phaser sahnesi
   * @param venue VENUES içinden bir mekân
   * @param opts { width, height, depth }
   */
  constructor(scene, venue, { width, height, depth = 5, light = null }) {
    this.scene = scene;
    this.venue = venue;
    this.W = width;
    this.H = height;
    this.depth = depth;
    this.time = 0;
    this.mood = 'calm';
    this.standing = false;
    this.people = [];
    this.lights = [];
    this.bubbles = [];
    this.snow = [];
    this.rnd = Phaser.Math.RND.frac.bind(Phaser.Math.RND);

    this.lightCfg = light ?? { colors: [0xffe2a0], sweep: 0 };
    this.colorIdx = 0;

    this.drawBackground();
    this.placePeople();
    this.drawForeground();
    this.drawBeams();
  }

  // ---------- Sahne ışıkları (mağazadan seçilir) ----------
  drawBeams() {
    const { W, H, scene } = this;
    const xs = [W * 0.18, W * 0.5, W * 0.82];
    this.beams = xs.map((x, i) => {
      const g = scene.add.graphics().setDepth(this.depth + 0.66).setBlendMode(Phaser.BlendModes.ADD);
      g.x = x;
      g.y = -20;
      g.base = (i - 1) * -0.28;
      g.phase = i * 1.7;
      return g;
    });
    this.paintBeams();
  }

  paintBeams() {
    const colors = this.lightCfg.colors;
    this.beams.forEach((g, i) => {
      const col = colors[(this.colorIdx + i) % colors.length];
      g.clear();
      // Yumuşak kenarlı ışık hüzmesi: iç içe üç koni
      for (const [w, a] of [[110, 0.05], [70, 0.06], [34, 0.07]]) {
        g.fillStyle(col, a);
        g.fillTriangle(0, 0, -w, this.H - 24, w, this.H - 24);
      }
    });
  }

  fireworks() {
    const { scene, W } = this;
    const cols = [0xffd86b, 0xff6b7a, 0x6bd5ff, 0xffffff];
    for (let b = 0; b < 4; b++) {
      scene.time.delayedCall(b * 320, () => {
        const cx = W * (0.2 + Math.random() * 0.6);
        const cy = 60 + Math.random() * 120;
        const col = pick(cols);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const d = scene.add.circle(cx, cy, 4, col, 1).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
          scene.tweens.add({
            targets: d,
            x: cx + Math.cos(a) * 90,
            y: cy + Math.sin(a) * 90 + 30,
            alpha: 0,
            scale: 0.3,
            duration: 900,
            ease: 'Quad.Out',
            onComplete: () => d.destroy(),
          });
        }
      });
    }
  }

  // ---------- Çizim ----------
  drawBackground() {
    const { scene, W, H, venue } = this;
    const g = scene.add.graphics().setDepth(this.depth);
    g.fillGradientStyle(venue.bgTop, venue.bgTop, venue.bgBottom, venue.bgBottom, 1);
    g.fillRect(0, 0, W, H);
    this.bg = g;
    const fn = {
      kahvehane: () => this.decorKahvehane(g),
      dugun: () => this.decorDugun(g),
      konservatuvar: () => this.decorKonservatuvar(g),
      meydan: () => this.decorMeydan(g),
      festival: () => this.decorFestival(g),
      konser: () => this.decorKonser(g),
    }[venue.decor];
    fn?.();
  }

  drawForeground() {
    const { scene, W, H, venue } = this;
    const g = scene.add.graphics().setDepth(this.depth + 0.6);
    if (venue.decor === 'kahvehane') {
      // ön sıradaki masalar ve çay bardakları
      const front = this.people.filter((p) => p.row === this.rows - 1);
      for (const p of front) {
        g.fillStyle(0x4a2e1a, 1);
        g.fillRoundedRect(p.x - 34 * p.scale, p.baseY + 18 * p.scale, 68 * p.scale, 14 * p.scale, 4);
        g.fillStyle(0xb8432c, 0.9);
        g.fillRect(p.x + 12 * p.scale, p.baseY + 6 * p.scale, 8 * p.scale, 12 * p.scale);
        g.fillStyle(0xffffff, 0.5);
        g.fillRect(p.x + 12 * p.scale, p.baseY + 6 * p.scale, 8 * p.scale, 3 * p.scale);
      }
    }
    // sahne kenarı: alt kısmı karolara yumuşak geçiş
    const fade = scene.add.graphics().setDepth(this.depth + 0.7);
    fade.fillGradientStyle(venue.bgBottom, venue.bgBottom, venue.bgBottom, venue.bgBottom, 0, 0, 1, 1);
    fade.fillRect(0, H - 70, W, 50);
    fade.fillStyle(venue.bgBottom, 1);
    fade.fillRect(0, H - 22, W, 22);
    fade.fillStyle(venue.accent, 0.5);
    fade.fillRect(0, H - 4, W, 4);
    this.fg = [g, fade];
  }

  decorKahvehane(g) {
    const { W, H } = this;
    g.lineStyle(2, 0x000000, 0.18);
    for (let y = 18; y < H - 60; y += 26) g.lineBetween(0, y, W, y); // ahşap duvar
    for (const x of [120, 360, 600]) {
      g.lineStyle(2, 0x1a100a, 1);
      g.lineBetween(x, 0, x, 70);
      g.fillStyle(0xffc77a, 0.18);
      g.fillCircle(x, 84, 46);
      g.fillStyle(0xffe1a8, 1);
      g.fillCircle(x, 80, 12);
    }
    // duvarda çerçeve
    g.fillStyle(0x1a100a, 1);
    g.fillRect(250, 110, 80, 56);
    g.fillStyle(0x6b8f9e, 0.7);
    g.fillRect(256, 116, 68, 44);
  }

  decorDugun(g) {
    const { W } = this;
    const colors = [0xffd27a, 0xff7aa2, 0x7ad7ff, 0xa6ff7a, 0xffffff];
    this.bulbs = [];
    for (let k = 0; k < 2; k++) {
      const y0 = 26 + k * 46;
      g.lineStyle(2, 0x000000, 0.5);
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const x = (i / 24) * W;
        const y = y0 + Math.sin((i / 24) * Math.PI) * 26;
        pts.push([x, y]);
      }
      for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      pts.forEach(([x, y], i) => {
        if (i % 2) return;
        const b = this.scene.add.circle(x, y + 6, 6, colors[(i / 2 + k) % colors.length], 1).setDepth(this.depth + 0.1);
        this.bulbs.push(b);
      });
    }
  }

  decorKonservatuvar(g) {
    const { W, H } = this;
    for (const side of [0, 1]) {
      const x0 = side ? W - 70 : 0;
      g.fillStyle(0x6e1420, 1);
      g.fillRect(x0, 0, 70, H);
      g.lineStyle(3, 0x4a0d15, 1);
      for (let x = x0 + 12; x < x0 + 70; x += 14) g.lineBetween(x, 0, x, H);
    }
    g.fillStyle(0x6e1420, 1);
    g.fillRect(0, 0, W, 26);
    g.fillStyle(0xe8c26a, 0.8);
    g.fillRect(0, 26, W, 4);
  }

  decorMeydan(g) {
    const { W } = this;
    for (let i = 0; i < 40; i++) {
      g.fillStyle(0xffffff, 0.3 + Math.random() * 0.6);
      g.fillCircle(Math.random() * W, Math.random() * 110, Math.random() * 1.6 + 0.5);
    }
    // uzaktaki binalar
    let x = 0;
    while (x < W) {
      const w = 50 + Math.random() * 60;
      const h = 60 + Math.random() * 70;
      g.fillStyle(0x0b1224, 1);
      g.fillRect(x, 190 - h, w, h + 40);
      for (let wy = 200 - h; wy < 180; wy += 16) {
        for (let wx = x + 8; wx < x + w - 8; wx += 14) {
          if (Math.random() < 0.35) {
            g.fillStyle(0xffd98a, 0.75);
            g.fillRect(wx, wy, 6, 8);
          }
        }
      }
      x += w + 4;
    }
    for (const lx of [40, W - 40]) {
      g.fillStyle(0x1b2235, 1);
      g.fillRect(lx - 3, 60, 6, 220);
      g.fillStyle(0xffe29a, 0.18);
      g.fillCircle(lx, 60, 50);
      g.fillStyle(0xfff1c2, 1);
      g.fillCircle(lx, 60, 10);
    }
  }

  decorFestival(g) {
    const { W, H } = this;
    for (let i = 0; i < 30; i++) {
      g.fillStyle(0xffffff, 0.3 + Math.random() * 0.5);
      g.fillCircle(Math.random() * W, Math.random() * 100, Math.random() * 1.5 + 0.5);
    }
    // karlı dağlar
    g.fillStyle(0x16233a, 1);
    g.fillTriangle(-40, 200, 160, 60, 360, 200);
    g.fillTriangle(260, 200, 480, 40, 720, 200);
    g.fillTriangle(560, 200, 740, 90, 900, 200);
    g.fillStyle(0xdfeeff, 0.9);
    g.fillTriangle(130, 82, 160, 60, 190, 82);
    g.fillTriangle(445, 66, 480, 40, 515, 66);
    g.fillTriangle(716, 108, 740, 90, 764, 108);
    g.fillStyle(0xe8f2ff, 0.12);
    g.fillRect(0, 200, W, H - 200);
    // kar taneleri
    for (let i = 0; i < 46; i++) {
      const s = this.scene.add
        .circle(Math.random() * W, Math.random() * H, Math.random() * 2.5 + 1, 0xffffff, 0.85)
        .setDepth(this.depth + 0.65);
      s.vy = 20 + Math.random() * 30;
      s.vx = (Math.random() - 0.5) * 12;
      this.snow.push(s);
    }
  }

  decorKonser(g) {
    const { W, H } = this;
    // kademeli koltuk sıraları ve balkon
    for (let i = 0; i < 6; i++) {
      g.fillStyle(0x000000, 0.12 + i * 0.03);
      g.fillRect(0, 60 + i * 44, W, 44);
    }
    g.fillStyle(0xe8c26a, 0.7);
    g.fillRect(0, 56, W, 4);
    for (let x = 30; x < W; x += 60) {
      g.fillStyle(0xe8c26a, 0.35);
      g.fillRect(x, 30, 10, 26);
    }
    // avize
    g.fillStyle(0xffe7a8, 0.14);
    g.fillCircle(W / 2, 20, 90);
    g.fillStyle(0xffe7a8, 0.9);
    for (let i = -3; i <= 3; i++) g.fillCircle(W / 2 + i * 14, 18 + Math.abs(i) * 3, 4);
    g.fillStyle(0x6e1420, 1);
    g.fillRect(0, 0, 40, H);
    g.fillRect(W - 40, 0, 40, H);
  }

  placePeople() {
    const { venue, W, H, scene } = this;
    const rows = venue.rows;
    this.rows = rows;
    const perRow = Math.ceil(venue.crowd / rows);
    const margin = venue.decor === 'konservatuvar' ? 84 : venue.decor === 'konser' ? 52 : 26;
    const span = W - margin * 2;
    // Ön sıra büyük, arka sıralar küçük (derinlik). Az kişilik mekânda insanlar daha iri görünür.
    const sF = Phaser.Math.Clamp((1.25 * span) / perRow / TEX_W, 0.95, 1.45);
    const sB = sF * 0.62;
    const headTop = 122; // üstteki başlık ve coşku metresinin altı
    const frontY = H - TEX_H * 0.38 * sF - 6;
    const backY = headTop + TEX_H * 0.62 * sB;
    let made = 0;

    for (let r = 0; r < rows && made < venue.crowd; r++) {
      const t = rows === 1 ? 1 : r / (rows - 1);
      const scale = sB + (sF - sB) * t;
      const y = rows === 1 ? frontY : backY + (frontY - backY) * t;
      const n = Math.min(perRow, venue.crowd - made);
      for (let i = 0; i < n; i++) {
        const x = margin + span * ((i + 0.5 + (r % 2 ? 0.22 : -0.08)) / n) + (this.rnd() - 0.5) * 10;
        const look = makeLook(made, venue, this.rnd);
        if (venue.seat) {
          // koltuk sırtı: kişi gitse de yerinde kalır
          const seat = scene.add
            .rectangle(x, y + 8 * scale, 62 * scale, 70 * scale, venue.seat, 1)
            .setDepth(this.depth + 0.2 + r * 0.01);
          seat.setStrokeStyle(2, 0x000000, 0.25);
        }
        const img = scene.add
          .image(x, y, ensureTexture(scene, look, 'sit'))
          .setOrigin(0.5, 0.62)
          .setScale(scale)
          .setDepth(this.depth + 0.3 + r * 0.01);
        // arka sıralar biraz karanlık
        const shade = Math.round(150 + 105 * t);
        img.setTint(Phaser.Display.Color.GetColor(shade, shade, shade));
        this.people.push({ img, look, x, baseY: y, scale, row: r, present: true, pose: 'sit', poseUntil: 0, jumpOff: 0, phase: this.rnd() * Math.PI * 2 });
        made++;
      }
    }
  }

  // ---------- Davranış ----------
  setPose(p, pose, ms = 0) {
    if (!p.present) return;
    p.pose = pose;
    p.img.setTexture(ensureTexture(this.scene, p.look, pose));
    p.poseUntil = ms ? this.time + ms : 0;
  }

  present() {
    return this.people.filter((p) => p.present);
  }

  sample(list, k) {
    const arr = [...list];
    Phaser.Utils.Array.Shuffle(arr);
    return arr.slice(0, Math.max(0, Math.min(k, arr.length)));
  }

  bubble(p, text, color = 0x1a1a1a, bg = 0xffffff) {
    if (this.bubbles.length >= 3 || !p) return;
    // Konuşma balonu üstteki göstergelerin üstüne binmesin: arka sıradakiler yerine ön sıradan biri konuşsun
    if (p.row < this.rows - 2) {
      const front = this.present().filter((q) => q.row >= this.rows - 2);
      if (front.length) p = pick(front);
    }
    const { scene } = this;
    const y = p.baseY - 95 * p.scale;
    const t = scene.add
      .text(0, 0, text, { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', fontSize: '24px', fontStyle: 'bold', color: Phaser.Display.Color.IntegerToColor(color).rgba })
      .setOrigin(0.5);
    const w = t.width + 24;
    const h = t.height + 12;
    const box = scene.add.graphics();
    box.fillStyle(bg, 0.95);
    box.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    box.fillTriangle(-6, h / 2 - 1, 6, h / 2 - 1, 0, h / 2 + 9);
    const x = Phaser.Math.Clamp(p.x, w / 2 + 6, this.W - w / 2 - 6);
    const c = scene.add.container(x, Math.max(h / 2 + 124, y), [box, t]).setDepth(this.depth + 0.9).setScale(0.6);
    this.bubbles.push(c);
    scene.tweens.add({ targets: c, scale: 1, duration: 140, ease: 'Back.Out' });
    scene.tweens.add({
      targets: c,
      y: c.y - 26,
      alpha: 0,
      delay: 750,
      duration: 450,
      onComplete: () => {
        c.destroy();
        this.bubbles = this.bubbles.filter((b) => b !== c);
      },
    });
  }

  jump(p, height = 14) {
    this.scene.tweens.add({ targets: p, jumpOff: height * p.scale, yoyo: true, duration: 160, ease: 'Quad.Out' });
  }

  react(ev) {
    const present = this.present();
    switch (ev.type) {
      case 'cheer': {
        if (this.lightCfg.colors.length > 1) {
          this.colorIdx++;
          this.paintBeams();
        }
        const k = Math.ceil(present.length * Math.min(0.9, 0.3 + ev.level * 0.15));
        this.sample(present, k).forEach((p, i) => {
          this.setPose(p, i % 3 ? 'cheer' : 'clap', 900);
          this.jump(p);
        });
        this.sample(present, Math.min(3, ev.level)).forEach((p) => this.bubble(p, pick(CHEERS)));
        sfx.cheer(ev.level);
        break;
      }
      case 'applause': {
        this.sample(present, Math.ceil(present.length * 0.35)).forEach((p) => this.setPose(p, 'clap', 700));
        sfx.applause(0.3, 0.8, Math.min(8, present.length));
        break;
      }
      case 'murmur': {
        const who = this.sample(present, 3);
        who.forEach((p) => this.scene.tweens.add({ targets: p.img, angle: { from: -8, to: 8 }, yoyo: true, repeat: 1, duration: 120, onComplete: () => p.img.setAngle(0) }));
        if (who[0]) this.bubble(who[0], pick(MURMURS), 0x1a1a1a, 0xffd9d0);
        sfx.murmur(0.8);
        break;
      }
      case 'leave': {
        this.sample(present, ev.count).forEach((p, i) => this.leave(p, i * 180, i === 0));
        break;
      }
      case 'stand':
        this.standing = true;
        sfx.applause(0.6, 1.2, present.length);
        break;
      case 'sit':
        this.standing = false;
        break;
      case 'lightsOn':
        this.lightsOn();
        break;
      case 'lightsOff':
        this.lightsOff();
        break;
      case 'walkout':
        this.standing = false;
        this.lightsOff();
        this.present().forEach((p, i) => this.leave(p, 120 + i * 60, i === 0));
        sfx.walkout();
        break;
      default:
    }
  }

  leave(p, delay = 0, talk = false) {
    if (!p.present) return;
    p.present = false;
    this.setPoseRaw(p, 'sit');
    if (talk) this.bubble(p, pick(LEAVES), 0x1a1a1a, 0xe6e6e6);
    const dir = p.x < this.W / 2 ? -1 : 1;
    this.scene.tweens.add({
      targets: p.img,
      x: p.x + dir * (this.W / 2 + 80),
      alpha: 0,
      delay,
      duration: 1300,
      ease: 'Sine.In',
      onUpdate: () => (p.img.y = p.baseY + Math.sin(p.img.x * 0.12) * 3 * p.scale),
    });
  }

  setPoseRaw(p, pose) {
    p.pose = pose;
    p.img.setTexture(ensureTexture(this.scene, p.look, pose));
  }

  lightsOn() {
    if (this.lights.length) return;
    const front = this.present().filter((p) => p.row >= this.rows - 2); // üstteki göstergelere binmesin
    const who = this.sample(front, Math.ceil(front.length * 0.45));
    for (const p of who) {
      const glow = this.scene.add.circle(0, 0, 18 * p.scale, 0xfff6d8, 0.22).setDepth(this.depth + 0.5);
      const dot = this.scene.add.rectangle(0, 0, 9 * p.scale, 15 * p.scale, 0x101010, 1).setStrokeStyle(2, 0xfff6d8, 1).setDepth(this.depth + 0.5);
      this.lights.push({ p, glow, dot, phase: Math.random() * 6 });
    }
  }

  lightsOff() {
    for (const l of this.lights) {
      l.glow.destroy();
      l.dot.destroy();
    }
    this.lights = [];
  }

  /** Şarkı başarıyla bitti */
  finale(summary) {
    if (summary.standingOvation && this.lightCfg.fireworks) this.fireworks();
    const present = this.present();
    if (summary.standingOvation) {
      this.standing = true;
      present.forEach((p, i) => {
        this.setPose(p, i % 2 ? 'cheer' : 'clap', 0);
        this.jump(p, 18);
      });
      this.sample(present, 3).forEach((p, i) => this.scene.time.delayedCall(i * 250, () => this.bubble(p, pick(CHEERS))));
      this.confetti();
    } else {
      present.forEach((p) => this.setPose(p, 'clap', 2500));
      if (present[0]) this.bubble(this.sample(present, 1)[0], summary.stars >= 2 ? 'Bravo!' : 'Fena değil');
    }
    sfx.finale(summary.attendance, this.people.length, summary.standingOvation);
  }

  confetti() {
    const colors = [0xe8c26a, 0xff6b6b, 0x6bd5ff, 0xffffff, 0x9bff7a];
    for (let i = 0; i < 60; i++) {
      const c = this.scene.add
        .rectangle(Math.random() * this.W, -20 - Math.random() * 200, 8, 14, pick(colors), 1)
        .setDepth(9)
        .setAngle(Math.random() * 360);
      this.scene.tweens.add({
        targets: c,
        y: this.scene.scale.height + 40,
        angle: c.angle + 360 + Math.random() * 360,
        x: c.x + (Math.random() - 0.5) * 200,
        duration: 2200 + Math.random() * 1500,
        onComplete: () => c.destroy(),
      });
    }
  }

  setMood(mood) {
    this.mood = mood;
  }

  update(dtMs) {
    this.time += dtMs;
    const t = this.time / 1000;
    if (this.beams) {
      const sweep = this.lightCfg.sweep ?? 0;
      const glow = { bored: 0.45, calm: 0.7, happy: 0.9, ecstatic: 1 }[this.mood] ?? 0.7;
      for (const g of this.beams) {
        g.rotation = g.base + Math.sin(t * (0.5 + sweep) + g.phase) * (0.06 + 0.3 * sweep);
        g.alpha = glow * (this.standing ? 1.15 : 1);
      }
    }
    const amp = { bored: 0, calm: 1.2, happy: 3, ecstatic: 5 }[this.mood] ?? 1;
    const halay = this.venue.decor === 'dugun' && (this.mood === 'happy' || this.mood === 'ecstatic');

    for (const p of this.people) {
      if (!p.present) continue;
      if (p.poseUntil && this.time > p.poseUntil) {
        p.poseUntil = 0;
        this.setPoseRaw(p, this.standing ? (p.phase > Math.PI ? 'clap' : 'cheer') : 'sit');
      }
      const front = p.row === this.rows - 1;
      let x = p.x;
      if (halay && front) {
        // ön sıra halay çekiyor
        if (p.pose !== 'halay' && !p.poseUntil) this.setPoseRaw(p, 'halay');
        x += Math.sin(t * 2.4) * 16;
      } else if (!halay && p.pose === 'halay') {
        this.setPoseRaw(p, 'sit');
      }
      if (this.standing && !p.poseUntil && p.pose === 'sit') this.setPoseRaw(p, 'clap');
      if (!this.standing && !p.poseUntil && (p.pose === 'clap' || p.pose === 'cheer') && !(halay && front)) this.setPoseRaw(p, 'sit');

      const stand = this.standing ? 16 * p.scale : 0;
      const bob = Math.sin(t * (this.standing ? 7 : 3) + p.phase) * amp * p.scale;
      p.img.x = x;
      p.img.y = p.baseY - stand - (p.jumpOff ?? 0) + bob;
    }
    for (const l of this.lights) {
      // Telefon fenerleri: başın üstünde, müziğe göre sağa sola sallanır
      const x = l.p.img.x + 22 * l.p.scale + Math.sin(t * 2 + l.phase) * 12 * l.p.scale;
      const y = l.p.img.y - 104 * l.p.scale;
      l.glow.setPosition(x, y);
      l.dot.setPosition(x, y);
      if (!l.p.present) {
        l.glow.setVisible(false);
        l.dot.setVisible(false);
      }
    }
    if (this.bulbs) {
      this.bulbs.forEach((b, i) => b.setAlpha(0.55 + 0.45 * Math.abs(Math.sin(t * 2 + i))));
    }
    for (const s of this.snow) {
      s.y += (s.vy * dtMs) / 1000;
      s.x += (s.vx * dtMs) / 1000;
      if (s.y > this.H) {
        s.y = -4;
        s.x = Math.random() * this.W;
      }
    }
  }
}
