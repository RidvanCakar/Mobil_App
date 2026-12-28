// Rekor kayıtları: her oyunun en iyi 5 sonucu ve kaç kez oynandığı
import { load, save } from '../storage.js';
import { MODES, modeById, isBetter, lowerIsBetter, medalFor } from './modes.js';

const KEY = 'record:v1';
const TOP = 5;

export function sanitizeRecords(raw) {
  const out = {};
  for (const m of MODES) {
    const r = raw?.[m.id];
    const top = Array.isArray(r?.top) ? r.top.filter((x) => Number.isFinite(x) && x > 0) : [];
    top.sort((a, b) => (lowerIsBetter(m) ? a - b : b - a));
    out[m.id] = { top: top.slice(0, TOP), plays: Number.isInteger(r?.plays) && r.plays > 0 ? r.plays : 0 };
  }
  return out;
}

/** Yeni sonucu ekler. Dönen `isNew`: önceki rekor geçildi mi? */
export function addResult(records, modeId, value) {
  const mode = modeById(modeId);
  const rec = records[modeId];
  const prev = rec.top[0] ?? null;
  const valid = value != null && value > 0;
  const next = sanitizeRecords({
    ...records,
    [modeId]: { top: valid ? [...rec.top, value] : rec.top, plays: rec.plays + 1 },
  });
  return { records: next, prev, isNew: valid && isBetter(mode, value, prev) };
}

export const medalCount = (records) => MODES.reduce((n, m) => n + medalFor(m, records[m.id].top[0]), 0);

export const loadRecords = () => sanitizeRecords(load(KEY, null));
export const saveRecords = (r) => save(KEY, r);
