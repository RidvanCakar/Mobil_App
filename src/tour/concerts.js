// Turne konseri parametrelerini üretir: şarkı, zorluk, mekân, potpuri etiketleri.
import { SONGS } from '../songs.js';
import { VENUES } from '../game/venues.js';
import { TOURS, cityById } from './cities.js';
import { createMedleySong } from './medley.js';

export const songById = (id) => SONGS.find((s) => s.id === id);

/** Turne durağının seviyesinden oyun zorluğu: canlar yerine coşku metresi */
export function tourDifficulty(level) {
  return {
    id: 'tour',
    name: level.label,
    mult: level.mult,
    tag: 'Turne',
    hint: '',
    chords: level.chords,
    wide: level.wide,
    minGap: level.wide ? 0.28 : 0.22, // iki dokunuş arası en az saniye
    noFail: false,
    lives: Infinity,
  };
}

export function concertParams(cityId, songId, tour = TOURS[0]) {
  const FINAL = tour.final;
  if (cityId === FINAL.id) {
    const song = createMedleySong({ id: FINAL.id, title: FINAL.title, ids: FINAL.songs });
    const labels = Object.fromEntries(FINAL.songs.map((id) => [id, songById(id)?.title ?? id]));
    return { song, diff: tourDifficulty(FINAL.level), concert: { venue: VENUES[FINAL.venue], cityId, songId: FINAL.id, missScale: 1 }, labels };
  }
  const city = cityById(cityId, tour);
  const song = songById(songId);
  if (!city || !song) throw new Error(`Konser bulunamadı: ${cityId}/${songId}`);
  return { song, diff: tourDifficulty(city.level), concert: { venue: VENUES[city.venue], cityId, songId, missScale: city.level.wide ? 0.7 : 1 } };
}
