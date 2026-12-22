"""
Eksik 5 ilin türküleri -> src/turku/eksik.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_eksik.py
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from turkuler import midi, bar  # noqa: E402


def build_var(bars, roots, lh_for, tile_beat, bpm, ending):
    """Ölçü uzunluğu değişebilen sürüm: her ölçünün süresi kendi notalarının toplamıdır."""
    notes, t, starts = [], 0.0, []
    for b, root in zip(bars, roots):
        start = t
        starts.append(start)
        for m, d in b:
            if m is not None:
                notes.append(dict(t=t, d=d, m=m, v=0.78))
            t += d
        lh_for(t - start)(notes, start, root)
    for m in ending:
        notes.append(dict(t=t, d=3, m=midi(m), v=0.6))
    end = t + 3
    notes.sort(key=lambda n: (n['t'], -n['m']))
    onsets = sorted({round(n['t'], 3) for n in notes})
    tile_starts = []
    for o in onsets:
        if not tile_starts or o >= tile_starts[-1] + tile_beat - 1e-3:
            tile_starts.append(o)
    bar_starts = {round(s, 3) for s in starts}
    tiles = []
    for i, s in enumerate(tile_starts):
        nxt = tile_starts[i + 1] if i + 1 < len(tile_starts) else max(end, s + tile_beat)
        chunk = [n for n in notes if s - 1e-3 <= n['t'] < nxt - 1e-3]
        at = [n for n in chunk if abs(n['t'] - s) < 1e-3]
        accent = 1 if round(s, 3) in bar_starts and len(at) >= 2 else 0
        tiles.append([round(s, 3), round(nxt - s, 3), accent,
                      [[n['m'], round(n['t'] - s, 3), round(n['d'], 3), round(n['v'], 2)] for n in chunk]])
    meter = round(sum(d for _, d in bars[0]), 3)
    return dict(bpm=bpm, tileBeat=tile_beat, meter=meter, tiles=tiles)


def _add(notes, t, d, m, v):
    notes.append(dict(t=t, d=d, m=m, v=v))


def lh_generic(length):
    """Ölçü uzunluğuna göre kök + boş beşli eşlik (makam havasını bozmamak için üçlü yok)."""
    def f(notes, s, root):
        r = midi(root)
        if abs(length - 5) < 1e-6:  # 10/8 aksak: 2+3+2+3 sekizlik
            for off, d, m, v in [(0, 1, r, 0.5), (1, 1.5, r + 7, 0.34), (2.5, 1, r + 12, 0.42), (3.5, 1.5, r + 7, 0.32)]:
                _add(notes, s + off, d, m, v)
        elif abs(length - 6) < 1e-6:  # 6/4: 3+3 dörtlük
            _add(notes, s, 3, r, 0.5)
            _add(notes, s + 3, 2.9, r + 7, 0.34)
            _add(notes, s + 3, 2.9, r + 12, 0.3)
        elif abs(length - 4) < 1e-6:  # 4/4
            _add(notes, s, 2, r, 0.5)
            _add(notes, s, 2, r + 7, 0.36)
            _add(notes, s + 2, 2, r + 12, 0.36)
            _add(notes, s + 2, 2, r + 19, 0.3)
        elif abs(length - 3) < 1e-6:  # 6/8 veya 3/4
            _add(notes, s, 1.5, r, 0.5)
            _add(notes, s + 1.5, 1.4, r + 7, 0.34)
            _add(notes, s + 1.5, 1.4, r + 12, 0.3)
        elif abs(length - 3.5) < 1e-6:  # 7/8: 2+2+3 sekizlik
            for off, d, m, v in [(0, 1, r, 0.5), (1, 1, r + 7, 0.34), (2, 1.5, r + 12, 0.36)]:
                _add(notes, s + off, d, m, v)
        elif abs(length - 2.5) < 1e-6:  # 5/8: 2+3 sekizlik
            _add(notes, s, 1, r, 0.5)
            _add(notes, s + 1, 1.4, r + 7, 0.34)
            _add(notes, s + 1, 1.4, r + 12, 0.3)
        elif abs(length - 4.5) < 1e-6:  # 9/8: 2+2+2+3
            for off, d, m, v in [(0, 1, r, 0.5), (1, 1, r + 7, 0.34), (2, 1, r + 12, 0.36), (3, 1.5, r + 7, 0.32)]:
                _add(notes, s + off, d, m, v)
        elif abs(length - 2) < 1e-6:  # 2/4
            _add(notes, s, 1, r, 0.5)
            _add(notes, s + 1, 0.9, r + 7, 0.34)
            _add(notes, s + 1, 0.9, r + 12, 0.3)
        else:  # tek vuruşluk ara ölçüler vb.
            _add(notes, s, max(0.5, length - 0.1), r, 0.45)
    return f


SONGS = {}


def song(sid, bars, order, roots, bpm, ending, tile_beat=0.5):
    """bars: {no: 'nota/süre ...'}; order: ölçü sırası; roots: {no: kök}"""
    SONGS[sid] = build_var([bar(bars[i]) for i in order], [roots[i] for i in order], lh_generic,
                           tile_beat, bpm, ending)














# ---------------- Ela Kaşların (Batman) ----------------
# TRT THM 31 · Yöre: Siirt (Batman 1990'a kadar Siirt'e bağlıydı) · Kaynak kişi: yöre ekibi ·
# Derleyen: Muzaffer Sarısözen · 10/8. Si 2 koma bemol -> si.
EK = {
    1: 'A4/1 G4/.5 A4/1 G4/.25 F#4/.25 G4/.5 E5/.25 F5/.25 E5/.25 F5/.25 C5/.5',
    2: 'D5/1 B4/.5 C5/.5 A4/.5 C5/.5 D5/.5 B4/1 A4/.5',
    3: 'A4/1.5 A4/1 A4/1 A4/1 E5/.5',
    4: 'A4/1 G4/.5 C5/.5 D5/.5 B4/.5 D5/.5 C5/1 B4/.5',
    5: 'A4/.5 B4/.5 C5/.5 D5/1 D5/.5 G4/.5 D5/1 B4/.5',
    8: 'A4/1 E5/.5 E5/.5 A4/.5 D5/1 D5/1 B4/.5',
    9: 'A4/1 A4/.5 A4/1 A4/1 A4/1 E5/.5',
    10: 'A4/1 G4/.5 E5/.75 D5/.25 E5/.5 D5/.5 C5/1 B4/.5',
    13: 'A4/1 G4/.5 A4/1 G4/.5 D5/.5 C5/1 B4/.5',
}
song('ela-kaslarin', EK, [1, 2, 3, 4, 5, 3, 4, 8, 9, 10, 5, 3, 13, 4, 9] * 2,
     {1: 'A2', 2: 'G2', 3: 'A2', 4: 'G2', 5: 'G2', 8: 'D2', 9: 'A2', 10: 'C2', 13: 'G2'}, 130,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Şu Gelen Kimin Gülü / Sevko (Şırnak) ----------------
# TRT THM 4799 · Yöre: Mardin (Cizre, İdil, Silopi 1990'a kadar Mardin'e bağlıydı) · Kaynak kişi: yöre ekibi ·
# Derleyen: Ömer Önderoğlu · 10/8, ♩=166. Si 2 koma bemol -> si.
SV = {
    1: 'A4/1 G4/.5 A4/1 G4/1 A4/1 B4/.5',
    2: 'C5/1 C5/.5 D5/1 B4/1 A4/1.5',
    3: 'D5/1 C5/.5 D5/1 C5/1 D5/.5 C5/.5 B4/.5',
    4: 'A4/.5 B4/.5 C5/.5 D5/1 B4/1 A4/1.5',
    5: 'R/1 D5/.5 D5/1 D5/.5 B4/.5 D5/.5 C5/1',
    6: 'C5/.5 D5/.5 B4/.5 C5/1 C5/.5 B4/.5 B4/1 A4/.5',
    7: 'D5/1 C5/.5 D5/1 D5/.5 B4/.5 D5/.5 C5/1',
    9: 'C5/.5 B4/.5 A4/.5 B4/.5 A4/.5 C5/.5 D5/.5 C5/1 B4/.5',
    10: 'B4/1 A4/.5 C5/.5 B4/.5 B4/.5 A4/.5 A4/.5 B4/.5 C5/.5',
    11: 'D5/1 D5/1.5 D5/1 D5/1.5',
    12: 'D5/1 D5/.5 D5/1 D5/1 D5/1.5',
    13: 'R/1 C5/.5 D5/1 D5/1 D5/.5 C5/.25 D5/.25 C5/.5',
    14: 'C5/.25 D5/.25 C5/.25 D5/.25 B4/.5 D5/.5 C5/.5 C5/.5 B4/.5 B4/1.5',
}
song('sevko', SV, [1, 2, 1, 2, 3, 4, 3, 4, 5, 6, 5, 6, 7, 6, 9, 10, 7, 6, 9, 10] + [11, 12, 13, 14] * 3,
     {1: 'A2', 2: 'G2', 3: 'G2', 4: 'A2', 5: 'G2', 6: 'G2', 7: 'G2', 9: 'A2', 10: 'A2', 11: 'G2', 12: 'G2',
      13: 'C2', 14: 'G2'}, 166, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Bugün Hava Yağmurluk (Düzce) ----------------
# TRT THM 5053 · Yöre: Bolu (Düzce 1999'a kadar Bolu'ya bağlıydı) · Kaynak kişi: Ahmet Sevinç ·
# Derleyen: Durmuş Yazıcıoğlu · 4/4.
HY = {
    1: 'C5/.25 D5/.75 D5/.5 D5/.5 E5/.5 E5/.25 D5/.25 C5/.5 C5/.25 E5/.25',
    2: 'D5/.5 D5/.25 C5/.25 B4/.5 B4/.25 A4/.25 G4/.75 G4/.25 G4/.25 G4/.25 G4/.5',
    3: 'R/1 A4/.5 B4/.5 C5/.25 B4/.25 C5/.25 E5/.25 D5/.5 C5/.5',
    4: 'B4/.5 B4/.25 A4/.25 A4/.5 A4/.25 G4/.25 G4/.75 G4/.25 G4/.25 G4/.25 G4/.5',
    11: 'R/.5 C5/.25 D5/.25 D5/.25 D5/.75 D5/.25 E5/.25 E5/.25 D5/.25 C5/1',
    12: 'D5/.5 E5/.5 F5/.25 G5/.25 E5/.25 D5/.25 D5/1 D5/1',
    13: 'E5/.375 G5/.125 F5/.25 E5/.25 D5/.5 D5/.25 C#5/.25 D5/.75 D5/.25 D5/.25 D5/.25 D5/.5',
    14: 'C5/.5 D5/.375 D5/.125 D5/.5 D5/.5 E5/.5 E5/.25 D5/.25 C5/.75 E5/.25',
}
song('hava-yagmurluk', HY, [1, 2, 3, 4] + [11, 12, 13, 11, 12, 13, 14, 2, 3, 4] * 2,
     {1: 'C2', 2: 'G2', 3: 'A2', 4: 'G2', 11: 'G2', 12: 'D2', 13: 'D2', 14: 'C2'}, 90,
     ['G2', 'D3', 'G3', 'B3', 'D4'])

# ---------------- Sandalım Geliyor Varda (Yalova) ----------------
# TRT THM 4919 · Yöre: İstanbul (Yalova 1995'e kadar İstanbul'a bağlıydı) · Kaynak kişi: yöre ekibi · 4/4, Hicaz.
SG = {
    1: 'Bb4/.5 C#5/.5 Bb4/.5 C5/.5 Bb4/.5 C5/.5 Bb4/.5 A4/.5',
    2: 'A4/1 A4/.5 A4/.5 A4/1 Bb4/1',
    3: 'A4/.5 C#5/.5 Bb4/.5 C5/.5 Bb4/.5 C5/.5 Bb4/.5 A4/.5',
    4: 'D5/1 D5/.5 C#5/.5 Bb4/.5 Bb4/.25 A4/.25 A4/1',
    5: 'D5/1 D5/.5 C#5/.5 Bb4/.5 Bb4/.25 A4/.25 A4/.5 Bb4/.25 C5/.25',
    6: 'D5/1 C#5/.5 D5/.5 D5/1 D5/.5 C5/.5',
    7: 'E5/.75 D5/.25 D5/.75 C#5/.25 Bb4/.5 Bb4/.25 A4/.25 A4/1',
    8: 'R/1 Bb4/.5 C#5/.5 Bb4/1 C5/1',
    9: 'D5/1 D5/.5 C#5/.5 C5/.25 Bb4/.25 Bb4/.25 A4/.25 A4/1',
}
song('sandalim', SG, [1, 2, 3, 4, 1, 2, 3, 5] + [6, 7, 8, 5, 6, 7, 8, 9, 1, 2, 3, 4] * 2,
     {1: 'A2', 2: 'A2', 3: 'A2', 4: 'D2', 5: 'D2', 6: 'D2', 7: 'A2', 8: 'G2', 9: 'A2'}, 100,
     ['A2', 'E3', 'A3', 'C#4', 'E4'])

# ---------------- Bingöl Dört Dağ İçinde / Delile (Bingöl) ----------------
# TRT THM 3555 · Yöre: Bingöl · Kaynak kişi: yöre ekibi · Derleyen: TRT · Notaya alan: Mansur Kaymak · 4/4.
# Nota görseli bulunamadı; bilinen ezgiden yaklaşık olarak yazıldı.
DL = {
    1: 'A4/.5 B4/.5 C5/.5 D5/.5 E5/1 E5/1',
    2: 'F5/.5 E5/.5 D5/.5 C5/.5 D5/1 D5/1',
    3: 'E5/.5 D5/.5 C5/.5 B4/.5 C5/.5 B4/.5 A4/1',
    4: 'B4/.5 C5/.5 B4/.5 A4/.5 A4/2',
    5: 'E5/1 E5/.5 F5/.5 E5/.5 D5/.5 C5/1',
    6: 'D5/1 D5/.5 E5/.5 D5/.5 C5/.5 B4/1',
    7: 'C5/.5 C5/.5 B4/.5 A4/.5 B4/.5 C5/.5 B4/1',
    8: 'A4/.5 B4/.5 C5/.5 B4/.5 A4/2',
}
song('delile', DL, [1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7, 8, 5, 6, 7, 8] * 2,
     {1: 'A2', 2: 'D2', 3: 'A2', 4: 'E2', 5: 'A2', 6: 'G2', 7: 'F2', 8: 'A2'}, 96,
     ['A2', 'E3', 'A3', 'C4', 'E4'])

# ---------------- Fidayda / Hüdayda (Ankara) ----------------
# TRT THM 106 "Bulguru Kaynadırlar" · Yöre: Ankara · Kaynak kişi: Sadık Ergun, Bayram Aracı ·
# Derleyen/notaya alan: Nida Tüfekçi (1954) · 4/4. Si 2 koma bemol -> si, 4 koma bemol -> si bemol.
FD = {
    1: 'G4/.75 A4/.25 B4/.25 C5/.25 D5/.5 C5/1 Bb4/.25 A4/.25 G4/.5',
    2: 'A4/.75 B4/.25 C5/.5 D5/.5 C5/1 Bb4/.25 A4/.25 G4/.25 A4/.25',
    3: 'F4/1 Eb4/.375 D4/.125 Eb4/.5 F4/1 Eb4/.375 D4/.125 Eb4/.375 D4/.125',
    4: 'D4/1.5 D4/.5 R/.5 D4/.5 R/.5 D4/.5',
    5: 'A4/.5 A4/.25 B4/.25 C5/.5 D5/.5 C5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 G4/.25 A4/.25',
    6: 'R/.5 G4/.25 F4/.25 G4/.25 F4/.25 G4/.5 R/.5 F4/.5 R/.5 Eb4/.5',
    7: 'R/.5 F4/.5 R/.5 Eb4/.5 R/.5 D4/.5 R/.5 D4/.5',
    8: 'G4/.75 A4/.25 B4/.25 C5/.25 D5/.5 D5/1 D5/.5 D5/.5',
    11: 'C5/.25 C5/.25 D5/.5 D5/.5 D5/.5 D5/1 G5/1',
    12: 'G5/.25 F#5/.25 Eb5/.5 Eb5/.25 D5/.75 D5/1.5 R/.5',
    13: 'C5/.25 D5/.5 D5/.25 D5/.5 D5/.5 D5/1 G5/1',
    14: 'G5/.25 F#5/.25 Eb5/.5 Eb5/.25 D5/.75 D5/1 G4/.25 A4/.25 B4/.25 C5/.25',
    15: 'D5/1 C5/.5 D5/.5 D5/.5 D5/1 A4/.5',
    16: 'A4/.5 B4/.5 C5/.5 D5/.5 C5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 G4/.25 F4/.25',
    17: 'A4/.25 Bb4/.5 A4/.25 A4/.5 G4/.5 G4/.5 G4/.25 F4/.25 F4/.125 G4/.125 F4/.125 G4/.125 Eb4/.5',
    18: 'F4/.5 G4/.25 F4/.25 Eb4/.125 F4/.125 Eb4/.125 F4/.125 Eb4/.25 D4/.25 D4/1.5 R/.5',
    19: 'F4/.25 G4/.25 A4/.25 G4/.25 A4/.5 G4/.5 R/.5 F4/.5 R/.5 Eb4/.5',
}
_vocal = [8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 7]
song('fidayda', FD, [1, 2, 3, 4, 1, 5, 3, 4, 6, 6, 6, 7] + _vocal * 2,
     {k: r for k, r in zip(FD, ['G2', 'A2', 'F2', 'D2', 'A2', 'G2', 'D2', 'G2', 'G2', 'D2', 'G2', 'D2', 'D2', 'A2', 'A2', 'D2', 'F2'])},
     100, ['D2', 'A2', 'D3', 'A3', 'D4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'eksik.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_eksik.py. Elle düzenleme.\n')
        f.write('export const EKSIK_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
