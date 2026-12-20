// Uygulama genelinde tek kariyer durumu: ekranlar buradan okur, değişiklikleri buradan yapar.
import { loadCareer, saveCareer } from '../career/store.js';
import { loadProgress } from '../tour/store.js';
import { cityById, FINAL } from '../tour/cities.js';
import { itemById } from '../career/shop.js';

const venueOf = (cityId) => (cityId === FINAL.id ? FINAL.venue : cityById(cityId)?.venue);
let career = loadCareer(loadProgress().results, venueOf);
const listeners = new Set();

export const getCareer = () => career;
export function setCareer(c) {
  career = c;
  saveCareer(c);
  listeners.forEach((fn) => fn(c));
}
export function onCareer(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Oyun ekranına giden görünüm: kuşanılan piyano ve ışık */
export function equippedLook() {
  return {
    theme: itemById('skin', career.equipped.skin)?.theme ?? null,
    light: itemById('light', career.equipped.light)?.light ?? null,
  };
}
