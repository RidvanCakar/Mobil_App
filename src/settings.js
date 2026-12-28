// Ayarlar: tek yerden okunur, değişince dinleyenlere haber verilir.
import { load, save } from './storage.js';

const KEY = 'settings:v1';
const prefersCalm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

export const DEFAULTS = {
  lang: 'tr',
  theme: 'gece',
  piano: 100, // piyano sesi (0-100)
  crowd: 100, // seyirci sesi (0-100)
  vibrate: true,
  calm: false, // ekran sarsıntısı ve parlamaları azalt
  name: '',
  avatar: '🎹',
};

/** Bozuk ya da eski kayıtları güvenli değerlere çevirir */
export function sanitizeSettings(raw) {
  const s = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return s;
  for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === typeof DEFAULTS[k]) s[k] = raw[k];
  for (const k of ['piano', 'crowd']) s[k] = Number.isFinite(s[k]) ? Math.min(100, Math.max(0, Math.round(s[k]))) : DEFAULTS[k];
  s.name = cleanName(s.name);
  return s;
}

export const cleanName = (v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 16);

const stored = load(KEY, null);
let state = sanitizeSettings(stored ?? { ...DEFAULTS, calm: prefersCalm() });
const listeners = new Set();

export const setting = (key) => state[key];
export function setSetting(key, value) {
  state = sanitizeSettings({ ...state, [key]: value });
  save(KEY, state);
  listeners.forEach((fn) => fn(key, state[key]));
}
export const onSetting = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** Oyuncunun ilerlemesi olan kayıtlar (ayarlar ve profil hariç) */
export const isProgressKey = (k) => /^(tour:|best:|record:)/.test(k);
export function resetProgress(storage = globalThis.localStorage) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(isProgressKey);
  keys.forEach((k) => storage.removeItem(k));
  return keys.length;
}
