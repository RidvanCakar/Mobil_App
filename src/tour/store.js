// Turne ilerlemesinin kalıcı kaydı (localStorage). Her turnenin kendi kaydı vardır.
import { load, save } from '../storage.js';
import { sanitize } from './progress.js';

// İlk turne eski anahtarı korur ki mevcut oyuncuların ilerlemesi kaybolmasın
const key = (tourId = 'turkiye') => (tourId === 'turkiye' || tourId === 'anadolu' ? 'tour:v1' : `tour:${tourId}:v1`);
export const loadProgress = (tourId) => sanitize(load(key(tourId), null));
export const saveProgress = (p, tourId) => save(key(tourId), p);
