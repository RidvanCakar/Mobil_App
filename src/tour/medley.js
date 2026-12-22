// Büyük Final için türkülerden potpuri oluşturur.
// Her türkünün ilk ~18 saniyesi (ölçü sınırında kesilerek) art arda çalınır.
// Farklı tempolar korunur: vuruşlar ortak bir tempoya ölçeklenir, böylece saniye cinsinden süreler aynı kalır.
import { ALL_TURKU } from '../turku/all.js';
import { retile } from '../game/retile.js';

export function buildMedleyTiles(ids, { targetBpm = 90, excerptSec = 18, gapBeats = 1.5, data = ALL_TURKU } = {}) {
  const tiles = [];
  let start = 0;
  ids.forEach((id, idx) => {
    const song = data[id];
    if (!song) throw new Error(`Türkü bulunamadı: ${id}`);
    if (song.tileBeat !== 0.5) throw new Error(`Beklenmeyen karo birimi: ${id}`);
    const f = targetBpm / song.bpm;
    const maxBeats = (excerptSec * song.bpm) / 60;
    const cut = Math.max(song.meter * 2, Math.floor(maxBeats / song.meter) * song.meter);
    const seg = song.tiles.filter(([t]) => t < cut - 1e-6);
    const isLast = idx === ids.length - 1;

    seg.forEach(([t, d, accent, notes], i) => {
      const end = Math.min(t + d, cut);
      tiles.push({
        t: start + t * f,
        d: (end - t) * f + (i === seg.length - 1 && !isLast ? gapBeats : 0),
        accent: i === 0 ? 1 : accent,
        beat: f, // türkünün kendi vuruşu, ortak tempoda
        notes: notes
          .filter(([, off]) => t + off < cut - 1e-6)
          .map(([m, off, dur, v]) => [m, off * f, Math.min(dur, cut - t - off) * f, v]),
        label: i === 0 ? id : undefined,
      });
    });
    start += cut * f + (isLast ? 0 : gapBeats);

    if (isLast) {
      // Son türkünün kapanış akoru
      const [, d, , notes] = song.tiles[song.tiles.length - 1];
      tiles.push({ t: start, d: d * f, accent: 1, beat: f, notes: notes.map(([m, off, dur, v]) => [m, off * f, dur * f, v]) });
    }
  });
  return tiles;
}

export function createMedleySong({ id = 'final', title, ids, targetBpm = 90 }) {
  const tiles = buildMedleyTiles(ids, { targetBpm });
  return {
    id,
    title,
    composer: 'Anonim · Türkiye turnesi',
    badge: 'Final',
    bpm: targetBpm,
    create({ mult, minGap } = {}) {
      const out = retile(tiles, { bpm: targetBpm, mult, minGap, melodyOnly: true });
      return { total: out.length, tileBeat: 0.5, next: (i) => out[i] ?? null };
    },
  };
}
