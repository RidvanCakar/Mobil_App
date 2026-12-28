import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EN } from '../src/i18n/en.js';
import { T, upper, credit } from '../src/i18n.js';
import { setSetting, sanitizeSettings, cleanName, resetProgress, DEFAULTS } from '../src/settings.js';
import { THEMES } from '../src/theme.js';
import { MODES } from '../src/record/modes.js';
import { SONGS, DIFFICULTIES, CATEGORIES } from '../src/songs.js';
import { TOURS } from '../src/tour/cities.js';
import { VENUES } from '../src/game/venues.js';

const files = fs.readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js') && !/turku\/|Data\.js$|i18n/.test(f.replaceAll('\\', '/')));
const vars = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();

function usedStrings() {
  const out = new Set();
  for (const f of files) {
    const s = fs.readFileSync(`src/${f}`, 'utf8');
    // T('…') ve T(koşul ? '…' : '…')
    for (const m of s.matchAll(/\bT\(((?:[^()'"]|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")*)/g))
      for (const q of m[1].matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)) out.add((q[1] ?? q[2]).replaceAll("\\'", "'"));
    const consts = s.matchAll(/const (?:CHEERS|MURMURS|LEAVES|POLITE|MEDAL_NAMES|REASONS|FOOT) = ([[{][\s\S]*?[\]}]);/g);
    for (const m of consts) for (const q of m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) out.add(q[1]);
  }
  const html = fs.readFileSync('index.html', 'utf8');
  for (const m of html.matchAll(/<[^>]*\bdata-t(?=[\s>])[^>]*>([^<]+)</g)) out.add(m[1].trim().replaceAll('&amp;', '&'));
  for (const m of html.matchAll(/aria-label="([^"]+)" data-t-aria/g)) out.add(m[1]);
  for (const m of MODES) [m.name, m.short, m.unit ?? 'karo', ...m.rules].forEach((x) => out.add(x));
  for (const d of DIFFICULTIES) [d.name, d.tag, d.hint].forEach((x) => out.add(x));
  Object.values(CATEGORIES).forEach((x) => out.add(x));
  SONGS.forEach((s) => out.add(s.badge));
  Object.values(VENUES).forEach((v) => out.add(v.name));
  THEMES.forEach((t) => out.add(t.name));
  for (const t of TOURS) {
    [t.title, t.short, t.final.title, t.final.level.label].forEach((x) => out.add(x));
    t.cities.forEach((c) => [c.region, c.level.label, c.fact].forEach((x) => out.add(x)));
  }
  return out;
}

test('arayüzde kullanılan her metnin İngilizcesi var', () => {
  const used = usedStrings();
  assert.ok(used.size > 250, String(used.size));
  const missing = [...used].filter((s) => /\p{L}/u.test(s) && !(s in EN) && !['bronze', 'silver', 'gold'].includes(s));
  assert.deepEqual(missing, []);
});

test('sözlükte kullanılmayan metin kalmadı, yer tutucular eşleşiyor', () => {
  const used = usedStrings();
  assert.deepEqual(Object.keys(EN).filter((k) => !used.has(k) && k !== 'Anonim'), []);
  for (const [k, v] of Object.entries(EN)) assert.equal(vars(k), vars(v), k);
});

test('dil değişince çeviri ve büyük harf kuralı değişir', () => {
  assert.equal(T('Rekora {n}', { n: 3 }), 'Rekora 3');
  assert.equal(upper('istiklal'), 'İSTİKLAL');
  setSetting('lang', 'en');
  assert.equal(T('Rekora {n}', { n: 3 }), '3 to your record');
  assert.equal(credit('Anonim · Muğla'), 'Traditional · Muğla');
  assert.equal(upper('finale'), 'FINALE');
  setSetting('lang', 'tr');
});

test('ayarlar: bozuk kayıt varsayılana döner, ad temizlenir', () => {
  assert.deepEqual(sanitizeSettings(null), DEFAULTS);
  const s = sanitizeSettings({ piano: 900, crowd: 'x', calm: 1, lang: 'en', name: '  Çok   uzun bir sahne adı  ' });
  assert.equal(s.piano, 100);
  assert.equal(s.crowd, 100);
  assert.equal(s.calm, false);
  assert.equal(s.lang, 'en');
  assert.equal(cleanName(s.name), s.name);
  assert.ok(s.name.length <= 16);
});

test('ilerlemeyi sıfırlamak ayarlara dokunmaz', () => {
  const m = new Map([['tour:v1', 1], ['tour:ege:v1', 1], ['best:x:normal', 1], ['record:v1', 1], ['settings:v1', 1], ['mode', 1], ['muted', 1]]);
  const n = resetProgress({ get length() { return m.size; }, key: (i) => [...m.keys()][i], removeItem: (k) => m.delete(k) });
  assert.equal(n, 4);
  assert.deepEqual([...m.keys()], ['settings:v1', 'mode', 'muted']);
});
