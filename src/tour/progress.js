// Turne ilerlemesi: saf fonksiyonlar (Node'da test edilir). Kayıt/yükleme tourStore.js'de.
import { CITIES, FINAL } from './cities.js';

export const PROGRESS_VERSION = 1;

export function emptyProgress() {
  return { v: PROGRESS_VERSION, results: {}, seenUnlocked: 1, seenPostcards: [], seenFinal: false };
}

const key = (cityId, songId) => `${cityId}/${songId}`;

export function songResult(p, cityId, songId) {
  return p.results[key(cityId, songId)] ?? null;
}

export function songStars(p, cityId, songId) {
  return songResult(p, cityId, songId)?.stars ?? 0;
}

/** Durakta en az bir konser tamamlandı mı? (bir sonraki durağın kilidini açar) */
export function cityCleared(p, city) {
  return city.songs.some((s) => songStars(p, city.id, s) > 0);
}

/** Duraktaki bütün konserler tamamlandı mı? (kartpostal kazanılır) */
export function cityComplete(p, city) {
  return city.songs.every((s) => songStars(p, city.id, s) > 0);
}

export function unlockedCount(p) {
  let n = 1;
  while (n < CITIES.length && cityCleared(p, CITIES[n - 1])) n++;
  return n;
}

export function isCityUnlocked(p, index) {
  return index < unlockedCount(p);
}

export function finalUnlocked(p) {
  return CITIES.every((c) => cityCleared(p, c));
}

export function totals(p) {
  let stars = 0;
  let maxStars = 0;
  for (const c of CITIES) {
    for (const s of c.songs) {
      stars += songStars(p, c.id, s);
      maxStars += 3;
    }
  }
  stars += songStars(p, FINAL.id, FINAL.id); // final, "final/final" anahtarıyla kaydedilir
  maxStars += 3;
  return {
    stars,
    maxStars,
    citiesCleared: CITIES.filter((c) => cityCleared(p, c)).length,
    cities: CITIES.length,
    postcards: CITIES.filter((c) => cityComplete(p, c)).length,
  };
}

/**
 * Konser sonucunu kaydeder (en iyisi saklanır). Yeni nesneyi ve
 * oyuncuya gösterilecek değişiklikleri döndürür.
 */
export function recordResult(p, cityId, songId, { stars, attendancePct, score }) {
  const before = { unlocked: unlockedCount(p), final: finalUnlocked(p) };
  const city = CITIES.find((c) => c.id === cityId);
  const wasComplete = city ? cityComplete(p, city) : false;

  const prev = songResult(p, cityId, songId);
  const next = {
    stars: Math.max(prev?.stars ?? 0, stars),
    attendancePct: Math.max(prev?.attendancePct ?? 0, attendancePct ?? 0),
    score: Math.max(prev?.score ?? 0, score ?? 0),
  };
  const progress = { ...p, results: { ...p.results, [key(cityId, songId)]: next } };

  const after = { unlocked: unlockedCount(progress), final: finalUnlocked(progress) };
  const changes = {
    improvedStars: next.stars > (prev?.stars ?? 0),
    newCity: after.unlocked > before.unlocked ? CITIES[after.unlocked - 1] : null,
    postcard: city && !wasComplete && cityComplete(progress, city) ? city : null,
    finalUnlocked: !before.final && after.final,
  };
  return { progress, changes };
}

/** Eski/bozuk kayıtları güvenle onar */
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== PROGRESS_VERSION || typeof raw.results !== 'object') {
    return emptyProgress();
  }
  return { ...emptyProgress(), ...raw };
}
