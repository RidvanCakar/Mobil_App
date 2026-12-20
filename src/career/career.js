// Kariyer durumu ve kuralları (saf, değişmez nesneler). Ekran kodu içermez.
import { LEVELS, CITY_FAME_REQ, START_MONEY } from './config.js';
import { levelIndex, levelFor, concertFame, concertIncome } from './fame.js';
import { itemById, DEFAULT_SKIN, DEFAULT_LIGHT } from './shop.js';

export function emptyCareer() {
  return {
    v: 1,
    fame: 0,
    money: START_MONEY,
    earned: START_MONEY, // toplam kazanılan (istatistik)
    concerts: 0,
    best: {}, // 'şehir/şarkı' -> en yüksek ün değeri
    plays: {}, // 'şehir/şarkı' -> kazanılan konser sayısı (gelir azalması için)
    owned: { skin: [DEFAULT_SKIN], light: [DEFAULT_LIGHT] },
    equipped: { skin: DEFAULT_SKIN, light: DEFAULT_LIGHT },
    poster: null, // bir sonraki konser için aktif afiş id'si
    seenLevel: 0, // seviye kutlaması gösterildi mi
  };
}

const key = (cityId, songId) => `${cityId}/${songId}`;

/**
 * Bir turne konserinin sonucunu kariyere işler.
 * @param c kariyer
 * @param r { cityId, songId, venueId, isFinal, crowd, stars, attendance, ovation }
 * @returns { career, changes: { fame, fameBefore, income, levelUp, newLevel } }
 */
export function applyConcert(c, r) {
  const k = key(r.cityId, r.songId);
  const value = concertFame(r);
  const prevBest = c.best[k] ?? 0;
  const fameGain = Math.max(0, value - prevBest); // sadece rekoru geçtiğin kadar
  const fameBefore = c.fame;
  const fame = c.fame + fameGain;

  const won = r.stars > 0;
  const repeats = c.plays[k] ?? 0;
  const ticket = levelFor(fameBefore).ticket;
  const poster = c.poster ? itemById('poster', c.poster) : null;
  const income = won
    ? concertIncome({ crowd: r.crowd, attendance: r.attendance, ticket, ovation: r.ovation, repeats, boost: poster?.boost ?? 0 })
    : { base: 0, tip: 0, boost: 0, decay: 1, total: 0 };

  const career = {
    ...c,
    fame,
    money: c.money + income.total,
    earned: c.earned + income.total,
    concerts: c.concerts + 1,
    best: { ...c.best, [k]: Math.max(prevBest, value) },
    plays: won ? { ...c.plays, [k]: repeats + 1 } : c.plays,
    poster: won ? null : c.poster, // afiş sadece kazanılan konserde harcanır
  };
  const before = levelIndex(fameBefore);
  const after = levelIndex(fame);
  return {
    career,
    changes: {
      fame: fameGain,
      fameValue: value,
      prevBest,
      fameBefore,
      ticket,
      income,
      posterUsed: won && poster ? poster : null,
      levelUp: after > before,
      newLevel: after > before ? LEVELS[after] : null,
    },
  };
}

// ---------- Kilitler ----------
export const fameRequirement = (cityId) => CITY_FAME_REQ[cityId] ?? 0;
export const hasFameFor = (c, cityId) => c.fame >= fameRequirement(cityId);

export function meetsLevel(c, levelId) {
  if (!levelId) return true;
  const need = LEVELS.findIndex((l) => l.id === levelId);
  return levelIndex(c.fame) >= need;
}

// ---------- Mağaza ----------
export function canBuy(c, kind, id) {
  const item = itemById(kind, id);
  if (!item) return { ok: false, reason: 'Ürün bulunamadı' };
  if (kind !== 'poster' && c.owned[kind]?.includes(id)) return { ok: false, reason: 'Zaten sende' };
  if (kind === 'poster' && c.poster) return { ok: false, reason: 'Zaten bir afişin var' };
  if (!meetsLevel(c, item.minLevel)) {
    const l = LEVELS.find((x) => x.id === item.minLevel);
    return { ok: false, reason: `${l.name} olmalısın` };
  }
  if (c.money < item.price) return { ok: false, reason: `${item.price - c.money} ₺ eksik` };
  return { ok: true };
}

export function buy(c, kind, id) {
  const chk = canBuy(c, kind, id);
  if (!chk.ok) return { career: c, ok: false, reason: chk.reason };
  const item = itemById(kind, id);
  const next = { ...c, money: c.money - item.price };
  if (kind === 'poster') next.poster = id;
  else {
    next.owned = { ...c.owned, [kind]: [...c.owned[kind], id] };
    next.equipped = { ...c.equipped, [kind]: id }; // alınca hemen kuşan
  }
  return { career: next, ok: true };
}

export function equip(c, kind, id) {
  if (!c.owned[kind]?.includes(id)) return c;
  return { ...c, equipped: { ...c.equipped, [kind]: id } };
}

// ---------- Kayıt doğrulama ve eski oyunculara geçiş ----------
export function sanitizeCareer(raw) {
  const base = emptyCareer();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const num = (x, d) => (Number.isFinite(x) && x >= 0 ? x : d);
  const ownedOk = (kind, def) => {
    const list = Array.isArray(raw.owned?.[kind]) ? raw.owned[kind].filter((id) => itemById(kind, id)) : [];
    return list.includes(def) ? list : [def, ...list];
  };
  const c = {
    ...base,
    fame: num(raw.fame, 0),
    money: num(raw.money, 0),
    earned: num(raw.earned, 0),
    concerts: num(raw.concerts, 0),
    best: raw.best && typeof raw.best === 'object' ? raw.best : {},
    plays: raw.plays && typeof raw.plays === 'object' ? raw.plays : {},
    owned: { skin: ownedOk('skin', DEFAULT_SKIN), light: ownedOk('light', DEFAULT_LIGHT) },
    poster: itemById('poster', raw.poster) ? raw.poster : null,
    seenLevel: num(raw.seenLevel, 0),
  };
  c.equipped = {
    skin: c.owned.skin.includes(raw.equipped?.skin) ? raw.equipped.skin : DEFAULT_SKIN,
    light: c.owned.light.includes(raw.equipped?.light) ? raw.equipped.light : DEFAULT_LIGHT,
  };
  return c;
}

/**
 * Kariyer sistemi gelmeden önce turne oynamış oyuncular ilerlemelerini kaybetmesin:
 * turnedeki en iyi sonuçlardan başlangıç ünü hesaplanır.
 * @param results turne ilerlemesindeki results ({ 'şehir/şarkı': {stars, attendancePct} })
 * @param venueOf (cityId) => venueId
 */
export function careerFromTour(results, venueOf) {
  const c = emptyCareer();
  for (const [k, r] of Object.entries(results ?? {})) {
    const [cityId] = k.split('/');
    const isFinal = cityId === 'final';
    const v = concertFame({ venueId: venueOf(cityId), isFinal, stars: r.stars, attendance: (r.attendancePct ?? 0) / 100, ovation: false });
    c.best[k] = v;
    c.fame += v;
  }
  c.seenLevel = levelIndex(c.fame); // eski oyuncuya geçmiş seviyeler için kutlama gösterme
  return c;
}
