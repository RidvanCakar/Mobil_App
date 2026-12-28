// "Bir dokunuş, bir ses": ham nota verisini oynanabilir karolara böler.
// Phaser'dan bağımsızdır; tests/retile.test.js ile doğrulanır.
//
// - Türkülerde yalnızca ezgi kalır (sol el eşliği atılır).
// - Her nota kendi karosudur. İki dokunuşun arası parmağın yetişemeyeceği kadar kısaysa (minGap),
//   o hızlı geçit tek bir uzun karoda toplanır ve basılı tutuldukça çalar (karo.run = true).
// - Klasik eserlerde sol el ezginin parçası olduğu için korunur, ama o da yalnızca dokunuşla duyulur.

const EPS = 1e-3;
const MELODY_MIN = 0.7; // veri üreticileri ezgiyi 0,78; eşliği en çok 0,6 şiddetinde yazar
const MAX_ATTACH = 2; // uzun bir notanın ucuna hızlı nota eklenirken karonun en uzun hâli (vuruş)
const DEFAULT_GAP = 0.22; // saniye

const isMelody = (n) => n[3] >= MELODY_MIN;
const near = (a, b) => Math.abs(a - b) < EPS;

/** Karoları aynı anda başlayan notalara (tık) ayırır. */
export function toOnsets(tiles, melodyOnly) {
  const list = [];
  let bar = 0;
  let label;
  for (const tile of tiles) {
    if (tile.accent) bar = tile.t;
    label = tile.label ?? label; // karo susla başlıyorsa etiket ilk notaya kalır
    const notes = tile.notes.filter((n) => !melodyOnly || isMelody(n)).sort((a, b) => a[1] - b[1]);
    for (const [m, off, dur, v] of notes) {
      const t = tile.t + off;
      const last = list.at(-1);
      if (last && near(last.t, t)) {
        last.notes.push([m, dur, v]);
        continue;
      }
      const beat = (t - bar) / (tile.beat ?? 1);
      list.push({ t, notes: [[m, dur, v]], onBeat: near(beat, Math.round(beat)), accent: near(off, 0) ? tile.accent : 0, label });
      label = undefined;
    }
  }
  return list;
}

/** Kapanış akorunun yerine tek bir karar sesi: ezgi zaten kararda bitiyorsa hiçbir şey eklenmez. */
function closingNote(tiles, onsets) {
  const last = tiles.at(-1);
  const chord = last.notes.filter((n) => !isMelody(n));
  const mel = onsets.at(-1);
  if (!chord.length || !mel) return null;
  const t = last.t + chord[0][1];
  if (t <= mel.t + EPS) return null;
  const root = Math.min(...chord.map((n) => n[0]));
  const from = mel.notes[0][0];
  if ((from - root) % 12 === 0) return null;
  const down = (((from - root) % 12) + 12) % 12;
  const midi = down <= 6 ? from - down : from + 12 - down;
  return { t, notes: [[midi, chord[0][2], 0.7]], onBeat: true, accent: 0 };
}

export function retile(tiles, { bpm, mult = 1, minGap = DEFAULT_GAP, melodyOnly = false }) {
  const on = toOnsets(tiles, melodyOnly);
  if (melodyOnly) {
    const close = closingNote(tiles, on);
    if (close) on.push(close);
  }
  const gap = (minGap * bpm * mult) / 60; // saniye -> vuruş
  const lastTile = tiles.at(-1);
  const end = Math.max(lastTile.t + lastTile.d, on.at(-1).t + 1);
  const at = (i) => (i < on.length ? on[i].t : end);
  const noteEnd = (o) => o.t + Math.max(...o.notes.map((n) => n[1]));

  const out = [];
  let i = 0;
  while (i < on.length) {
    const start = on[i].t;
    let j = i + 1;
    while (j < on.length && !on[j].label) {
      const total = on[j].t - start;
      const step = on[j].t - on[j - 1].t;
      if (total >= gap - EPS) {
        if (on[j].onBeat) break;
        if (step >= gap - EPS) {
          // Vuruş dışındaki hızlı nota kendinden öncekine bağlanır (arada sus yoksa)
          const quick = at(j + 1) - on[j].t < gap - EPS;
          const tied = noteEnd(on[j - 1]) >= on[j].t - EPS;
          if (!quick || !tied || at(j + 1) - start > MAX_ATTACH + EPS) break;
        }
      }
      j++;
    }
    const group = on.slice(i, j);
    const d = at(j) - start;
    const notes = group.flatMap((o) => o.notes.map(([m, dur, v]) => [m, o.t - start, dur, v]));
    out.push({
      t: start,
      d,
      len: Math.min(d, Math.max(...group.map(noteEnd)) - start), // sesin süresi; kalanı sustur
      accent: on[i].accent,
      run: group.length > 1,
      notes,
      label: on[i].label,
    });
    i = j;
  }
  return out;
}
