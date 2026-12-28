// Rekor oyunlarının notaları: her dokunuş, karışık sırayla gelen türkülerin bir sonraki ezgi notasıdır.
import { toOnsets } from '../game/retile.js';
import { ALL_TURKU } from '../turku/all.js';

const EXCERPT = 50; // her türküden en çok bu kadar nota, sonra sıradaki türkü

export function melodyOf(song) {
  const tiles = song.tiles.map(([t, d, accent, notes]) => ({ t, d, accent, notes }));
  return toOnsets(tiles, true).map(({ notes: [[midi, dur, v]] }) => ({
    midi,
    v,
    sec: Math.min(1.2, Math.max(0.3, (dur * 60) / song.bpm)),
  }));
}

export function createStream(rng = Math.random, data = ALL_TURKU) {
  const ids = Object.keys(data);
  let queue = [];
  let last = null;
  const notes = [];
  const addSong = () => {
    if (!queue.length) {
      queue = [...ids];
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      if (queue[0] === last && queue.length > 1) queue.push(queue.shift());
    }
    last = queue.shift();
    melodyOf(data[last]).slice(0, EXCERPT).forEach((n, i) => notes.push(i ? n : { ...n, song: last }));
  };
  return (i) => {
    while (notes.length <= i) addSong();
    return notes[i];
  };
}
