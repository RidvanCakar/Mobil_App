// Kariyerin kalıcı kaydı. Turne kaydına dokunmaz; ilk açılışta turneden okuyarak başlangıç ünü hesaplar.
import { load, save } from '../storage.js';
import { sanitizeCareer, careerFromTour } from './career.js';

const KEY = 'career:v1';

export function loadCareer(tourResults, venueOf) {
  const c = sanitizeCareer(load(KEY, null));
  if (c) return c;
  const fresh = careerFromTour(tourResults, venueOf);
  save(KEY, fresh);
  return fresh;
}
export const saveCareer = (c) => save(KEY, c);
