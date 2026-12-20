// Ün ve bilet geliri formülleri (saf fonksiyonlar)
import { LEVELS, VENUE_FAME, FINAL_FAME, STAR_MULT, OVATION_BONUS, TIP_BONUS, REPEAT_DECAY, REPEAT_FLOOR } from './config.js';

export function levelIndex(fame) {
  let i = 0;
  while (i + 1 < LEVELS.length && fame >= LEVELS[i + 1].fame) i++;
  return i;
}
export const levelFor = (fame) => LEVELS[levelIndex(fame)];

/** Seviye içi ilerleme: { level, next, into, need, pct } */
export function levelProgress(fame) {
  const i = levelIndex(fame);
  const level = LEVELS[i];
  const next = LEVELS[i + 1] ?? null;
  if (!next) return { level, next: null, into: fame - level.fame, need: 0, pct: 1 };
  const span = next.fame - level.fame;
  return { level, next, into: fame - level.fame, need: next.fame - fame, pct: Math.min(1, (fame - level.fame) / span) };
}

/** Bir konser sonucunun ün değeri (rekor karşılaştırması career.js'te) */
export function concertFame({ venueId, isFinal = false, stars, attendance, ovation }) {
  if (!stars) return 0;
  const base = isFinal ? FINAL_FAME : VENUE_FAME[venueId] ?? 20;
  const v = base * STAR_MULT[stars] * attendance * (ovation ? 1 + OVATION_BONUS : 1);
  return Math.round(v);
}

/** Bilet geliri: seyirci × bilet fiyatı × kalan oranı, tekrar azalması, bahşiş, afiş */
export function concertIncome({ crowd, attendance, ticket, ovation, repeats = 0, boost = 0 }) {
  if (attendance <= 0) return { base: 0, tip: 0, boost: 0, decay: 1, total: 0 };
  const decay = Math.max(REPEAT_FLOOR, 1 - REPEAT_DECAY * repeats);
  const base = Math.round(crowd * ticket * attendance * decay);
  const tip = ovation ? Math.round(base * TIP_BONUS) : 0;
  const extra = Math.round(base * boost);
  return { base, tip, boost: extra, decay, total: base + tip + extra };
}
