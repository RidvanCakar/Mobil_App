// Dil desteği. Anahtar, metnin Türkçesidir: T('Başla') -> 'Başla' ya da 'Start'.
// Çevirisi olmayan metin Türkçe kalır; tests/i18n.test.js eksikleri yakalar.
import { EN } from './i18n/en.js';
import { setting } from './settings.js';

export const LANGS = [
  { id: 'tr', name: 'Türkçe' },
  { id: 'en', name: 'English' },
];
const DICT = { en: EN };

export const lang = () => setting('lang');

export function T(text, vars) {
  const out = DICT[lang()]?.[text] ?? text;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : out;
}

export const upper = (s) => s.toLocaleUpperCase(lang());
/** "Anonim · Erzurum" gibi künyelerde yalnızca ilk kısım çevrilir */
export const credit = (s) => s.split(' · ').map((p) => T(p)).join(' · ');
export const num = (n, digits = 1) => n.toLocaleString(lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** index.html içindeki data-t işaretli metinleri seçili dile çevirir */
export function translatePage(root = document) {
  document.documentElement.lang = lang();
  root.querySelectorAll('[data-t]').forEach((el) => (el.textContent = T(el.textContent.trim())));
  root.querySelectorAll('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', T(el.getAttribute('aria-label'))));
}
