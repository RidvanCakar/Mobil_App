// Titreşim: Android'de çalışır; desteklemeyen cihazlarda (iPhone tarayıcısı) sessizce atlanır.
import { setting } from './settings.js';

const PATTERNS = { tap: 8, miss: 40, fail: [50, 40, 90], win: [20, 40, 20, 40, 60] };
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export function buzz(kind) {
  if (!setting('vibrate') || !canVibrate()) return;
  try {
    navigator.vibrate(PATTERNS[kind]);
  } catch {
    /* yoksay */
  }
}
