"""
Marmara turnesi türküleri -> src/turku/marmara.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_marmara.py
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












# ---------------- Arabam Taşa Geldi (Balıkesir) ----------------
# TRT THM 232 · Balya/Kayalar Köyü · Kaynak kişi: Hafize Kopuk · Derleyen: Nihat Kaya · 9/8.
AT = {
    1: 'R/1 B4/1 B4/.5 F#5/.5 F#5/.25 E5/.25 F#5/.25 G5/.25 F#5/.5',
    2: 'F#5/.25 G5/.25 E5/.5 E5/.25 F#5/.25 D5/.5 E5/.25 F#5/.25 D5/.5 D5/.5 G5/.5 E5/.5',
    3: 'F#5/1 E5/.25 F#5/.25 E5/.5 F#5/1 F#5/.5 G5/.5 E5/.5',
    4: 'F#5/.5 D5/.5 E5/.25 F#5/.25 E5/.5 D5/.5 C5/.5 B4/1.5',
    6: 'F#5/1 E5/.5 D5/.5 E5/.25 F#5/.25 F#5/.5 D5/.25 E5/.25 D5/.25 E5/.25 D5/.5',
    7: 'D5/1 E5/.25 D5/.25 E5/.5 F#5/1 F#5/.5 G5/.5 E5/.5',
    9: 'R/1 D5/.5 E5/.5 F#5/.25 G5/.25 F#5/.25 E5/.25 D5/1.5',
    10: 'R/1 D5/.5 G5/.5 F#5/1 F#5/.5 G5/.5 E5/.5',
    11: 'F#5/.5 D5/.5 D5/.5 C5/.25 B4/.25 C5/.5 B4/.5 B4/1.5',
}
song('arabam-tasa', AT, [1, 2, 3, 4, 1, 6, 7, 4, 9, 10, 11] * 2,
     {1: 'G2', 2: 'C2', 3: 'D2', 4: 'G2', 6: 'D2', 7: 'G2', 9: 'G2', 10: 'D2', 11: 'G2'}, 104,
     ['E2', 'B2', 'E3', 'B3'])

# ---------------- Altın Nalın Geymiş (Bilecik) ----------------
# TRT THM 2898 · Kaynak kişi: Süleyman Cengiz, Rıza Ulucan · Derleyen: Ankara Devlet Konservatuvarı · 4/4, ♩=60.
AN = {
    1: 'E5/.25 G5/.75 F#5/1 F#5/.375 G5/.125 F#5/.25 G5/.25 F#5/.5 G5/.25 E5/.25',
    2: 'E5/.5 F#5/.5 A5/.375 G5/.125 F#5/.5 F#5/.375 G5/.125 F#5/.5 G5/.25 E5/.25 E5/.5',
    3: 'E5/1 E5/1 E5/1 E5/.375 F5/.125 D5/.5',
    4: 'G5/1 F#5/.5 E5/.25 F#5/.25 D5/.75 C5/.25 B4/1',
    5: 'B4/.75 A4/.25 B4/.5 C5/.5 D5/.75 E5/.25 D5/.5 E5/.5',
    6: 'F#5/1 E5/.5 F#5/.5 D5/.75 C5/.25 B4/1',
    7: 'D5/1 C5/.5 B4/.5 A4/1 A4/.5 G4/.5',
    8: 'C5/.25 B4/.25 C5/.25 D5/.25 C5/.5 B4/.5 B4/1.5 R/.5',
    12: 'D5/.25 G5/.75 F#5/.5 E5/.25 F#5/.25 D5/1 D5/1',
    13: 'F#5/1 F#5/1 F#5/1.5 R/.5',
}
song('altin-nalin', AN, [1, 2, 3, 4, 5, 6, 7, 8, 5, 6, 7, 8, 1, 2, 3, 12, 13, 2, 3, 12],
     {1: 'E2', 2: 'D2', 3: 'C2', 4: 'G2', 5: 'G2', 6: 'D2', 7: 'A2', 8: 'G2', 12: 'G2', 13: 'D2'}, 72,
     ['G2', 'D3', 'G3', 'B3'])

# ---------------- Altını Bozdurayım (Bursa) ----------------
# TRT THM 1310 · Orhaneli · Kaynak kişi: Mehmet Ali Aydoğdu · Derleyen: Ankara Devlet Konservatuvarı (1978) · 4/4, ♩=100.
AB = {
    1: 'D4/.5 A4/1 A4/.5 Bb4/.25 A4/.125 G4/.125 F#4/.25 G4/.25 A4/.5 A4/.5',
    2: 'A4/.25 C#5/.25 Bb4/.25 A4/.25 G4/.25 F#4/.25 G4/.25 A4/.25 Bb4/.25 A4/.125 G4/.125 F#4/.25 G4/.25 A4/.5 A4/.5',
    3: 'G4/.5 A4/1 Bb4/.5 C#5/.25 D5/.25 C#5/.5 D5/1',
    4: 'C#5/.5 C#5/.25 D5/.25 D5/.25 D5/.25 C5/.25 D5/.25 E5/1 E5/.25 F5/.25 D5/.5',
    5: 'D5/.75 C#5/.25 D5/.5 D5/.25 C#5/.25 D5/.75 C5/.25 Bb4/.25 A4/.25 Bb4/.25 C5/.25',
    6: 'Bb4/.5 A4/1.5 A4/2',
    7: 'C#5/1 Bb4/.25 D5/.25 E5/.375 D5/.125 C5/.5 Bb4/.25 A4/.25 Bb4/.25 C5/.25 C5/.5',
    8: 'A4/1 A4/1 A4/.5 Bb4/.25 A4/.125 G4/.125 F#4/.25 G4/.25 A4/.5',
    9: 'G4/.5 A4/1 Bb4/.5 C#5/1 D5/1',
    10: 'C#5/.75 C#5/.25 C5/.5 D5/.5 E5/.5 E5/.25 F5/.25 D5/.5 D5/.5',
    11: 'D5/.375 D5/.125 E5/.5 C#5/.5 C5/.5 D5/.75 C5/.25 Bb4/.25 A4/.25 Bb4/.25 C5/.25',
}
song('altini-bozdurayim', AB, [1, 2, 1, 2] + [3, 4, 5, 6, 7, 6, 8] + [9, 10, 11, 6] * 2 + [1, 2] + [3, 4, 5, 6],
     {1: 'D2', 2: 'D2', 3: 'G2', 4: 'A2', 5: 'G2', 6: 'D2', 7: 'A2', 8: 'D2', 9: 'G2', 10: 'A2', 11: 'G2'}, 100,
     ['D2', 'A2', 'D3', 'F#3', 'A3'])

# ---------------- Dere Boyu Saz Olur (Çanakkale) ----------------
# TRT THM 4683 · Yenice · Kaynak kişi: Hüsnü Konuk · Derleyen: Ankara Devlet Konservatuvarı · 4/4, ♩=76.
# Si 2 koma bemol -> si; mi bemol.
DB = {
    1: 'Eb5/1 Eb5/1 F5/.25 Eb5/.25 D5/.25 C5/.25 C5/1',
    2: 'C5/1 C5/1 D5/.5 Eb5/.5 D5/.25 C5/.25 D5/.5',
    3: 'C5/1 C5/.5 C5/.5 D5/.5 Eb5/.5 D5/.5 C5/.5',
    4: 'D5/.25 C5/.25 B4/.25 C5/.25 B4/.25 C5/.25 A4/.5 A4/1 A4/1',
    5: 'C5/.5 C5/.5 D5/.5 Eb5/.5 D5/.25 C5/.25 D5/.5 C5/1',
    6: 'D5/.25 C5/.25 B4/.25 C5/.25 B4/1 C5/.5 B4/.25 C5/.25 B4/.5 A4/.5',
    7: 'A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25',
    11: 'R/1 A4/.5 B4/.5 C5/1 D5/.25 C5/.25 D5/.5',
    12: 'C5/.25 B4/.25 A4/.5 B4/1 C5/.5 D5/.25 Eb5/.25 D5/.5 C5/.25 B4/.25',
    13: 'C5/.5 C5/.25 C5/.25 C5/.5 C5/.25 C5/.25 C5/.5 C5/.25 C5/.25 C5/.5 C5/.25 C5/.25',
    14: 'Eb5/1 Eb5/.25 C5/.25 D5/.5 D5/.25 C5/.25 B4/.25 C5/.25 B4/.5 A4/.5',
    20: 'C5/1 C5/1 D5/.5 Eb5/.25 D5/.25 D5/.25 C5/.25 D5/.5',
    21: 'C5/1 C5/1 C5/.5 D5/.5 Eb5/.5 D5/.5',
    22: 'D5/.25 C5/.25 B4/.25 C5/.25 B4/.25 C5/.25 A4/.5 A4/.75 A4/.25 A4/.25 A4/.25 A4/.5',
}
song('dere-boyu', DB, [1, 2, 3, 4, 5, 6, 7] + [11, 12, 13, 14, 7, 11, 12, 13] + [1, 20, 21, 22] + [11, 12, 13, 14, 7],
     {1: 'C2', 2: 'C2', 3: 'C2', 4: 'A2', 5: 'C2', 6: 'G2', 7: 'A2', 11: 'A2', 12: 'G2', 13: 'C2', 14: 'G2',
      20: 'C2', 21: 'C2', 22: 'A2'}, 84, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Edirne'nin Ardı Bayler (Edirne) ----------------
# TRT THM 620 · Kaynak kişi: İhsan Köycü · Derleyen: Muzaffer Sarısözen · 9/8. Si 2 koma bemol -> si.
EA = {
    1: 'D5/1 E5/1 F5/.5 G5/.5 E5/1 D5/.5',
    2: 'D5/1 D5/.25 E5/.25 D5/.25 E5/.25 D5/1 A5/1.5',
    3: 'G5/.5 F5/.5 F5/.5 E5/.5 E5/.25 F5/.25 D5/.5 E5/.5 D5/.25 E5/.25 C5/.5',
    4: 'D5/1 E5/1 F5/1 E5/1 D5/.5',
    5: 'D5/.5 R/.5 D5/.5 C5/.5 B4/.75 A4/.25 G4/.5 G4/.5 R/.5',
    6: 'A4/1 B4/1 C5/1 D5/.5 B4/.5 A4/.5',
    7: 'A4/1 A4/1 A4/1 A4/1.5',
}
song('edirnenin-ardi', EA, ([1, 2, 3] * 2 + [4, 5, 6, 7] * 2) * 2,
     {1: 'D2', 2: 'D2', 3: 'C2', 4: 'D2', 5: 'G2', 6: 'A2', 7: 'A2'}, 112, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Ah Tren Kara Tren (Kırklareli) ----------------
# TRT THM 403 · Lüleburgaz · Kaynak kişi: Mustafa Sami Arı · Derleyen: Muzaffer Sarısözen · 9/8.
KT = {
    1: 'A4/.75 Bb4/.25 A4/.5 Bb4/.5 C#5/1 D5/.5 C5/.5 Bb4/.5',
    2: 'C#5/.75 Bb4/.25 D5/.75 C5/.25 Bb4/.5 A4/.5 A4/1.5',
    3: 'C#5/.5 D5/.5 C5/.5 E5/.5 D5/1 D5/.5 C5/.5 Bb4/.5',
    4: 'A4/1 Bb4/.25 A4/.25 Bb4/.5 G4/.5 A4/.5 A4/1.5',
    9: 'A4/.75 G4/.25 A4/.5 Bb4/.5 C#5/.5 D5/.5 D5/.5 C5/.5 Bb4/.5',
    12: 'A4/1 Bb4/1 G4/1 A4/1.5',
}
song('kara-tren', KT, [1, 2, 1, 2, 3, 4, 3, 4, 1, 2, 3, 4, 9, 2, 9, 2, 3, 12, 3, 12],
     {1: 'D2', 2: 'A2', 3: 'G2', 4: 'D2', 9: 'D2', 12: 'D2'}, 100, ['D2', 'A2', 'D3', 'A3'])

# ---------------- Üç Güzel Oturmuş (Kocaeli) ----------------
# TRT THM 1141 · Kandıra · Kaynak kişi: Kazım Taştekin · Derleyen: Muzaffer Sarısözen · 4/4.
UG = {
    1: 'D5/.5 R/.5 E5/.5 F#5/.5 G5/1 A5/1',
    2: 'G5/.25 F#5/.25 G5/.25 A5/.25 G5/.5 F5/.5 E5/.5 D5/.5 C5/.375 B4/.125 A4/.375 G4/.125',
    3: 'A4/.25 B4/.25 C5/.25 D5/.25 C5/.25 D5/.25 B4/.25 A4/.25 R/.25 D5/.25 C5/.25 B4/.25 A4/.25 G4/.25 F#4/.25 F4/.25',
    4: 'F#4/1.5 D5/.5 C#5/.25 D5/.25 E5/.25 C#5/.25 D5/1',
    11: 'R/1 F#5/.5 F#5/.5 F#5/1 F#5/1',
    12: 'G5/.5 F#5/.25 E5/.25 D5/.5 G5/.5 F#5/.25 G5/.25 F#5/.25 G5/.25 A5/1',
    13: 'G5/.75 B5/.25 A5/.5 G5/.5 F#5/.5 E5/.25 F#5/.25 E5/.5 A5/.5',
    14: 'G5/.25 F5/.25 F5/.25 E5/.25 D5/.5 E5/.25 D5/.25 G5/.25 F#5/.25 G5/.5 E5/.5 E5/.25 D5/.25',
    15: 'B4/1.5 D5/.5 C#5/.25 D5/.25 E5/.25 C#5/.25 D5/1',
}
UG_SOZ = [11, 12, 13, 14, 15]
song('uc-guzel', UG, [1, 2, 3, 4] + UG_SOZ * 2 + [1, 2, 3, 4] + UG_SOZ,
     {1: 'G2', 2: 'C2', 3: 'D2', 4: 'D2', 11: 'D2', 12: 'G2', 13: 'C2', 14: 'G2', 15: 'D2'}, 84,
     ['D2', 'A2', 'D3', 'F#3', 'A3'])

# ---------------- Elmayı Top Top Yapalım (Sakarya) ----------------
# TRT THM 1000 · Hendek · Kaynak kişi: Ziya Bulut · Derleyen: Muzaffer Sarısözen · 4/4.
ET = {
    1: 'A5/1 A5/.5 A5/.5 Bb5/1 A5/1',
    3: 'A5/1 A5/.5 A5/.5 A5/.5 G5/.5 F5/1',
    4: 'F5/1 F5/.25 G5/.25 F5/.25 E5/.25 E5/2',
    5: 'D5/.5 D5/.5 E5/.5 F#5/.5 G5/.5 A5/.5 A5/.5 A5/.5',
    6: 'G5/.75 F5/.25 E5/.5 G5/.5 F5/.25 E5/.25 F5/.25 G5/.25 F5/.375 E5/.125 D5/.5',
    7: 'E5/.5 F5/.25 E5/.25 D5/1 E5/.25 G5/.25 F5/.5 E5/.25 D5/.75',
    8: 'C#5/.75 Bb4/.25 Bb4/.5 Bb4/.25 A4/.25 A4/1 R/1',
}
song('elmayi-top', ET, [1, 1, 3, 4] * 2 + [5, 6, 7, 8] * 3 + [1, 1, 3, 4] * 2,
     {1: 'F2', 3: 'F2', 4: 'C2', 5: 'D2', 6: 'C2', 7: 'G2', 8: 'A2'}, 108, ['D2', 'A2', 'D3', 'F3', 'A3'])

# ---------------- Attım Şalımı Boynuma (Tekirdağ) ----------------
# TRT THM 347 · Hayrabolu · Kaynak kişi: Ahmet Keklikçi, Fehmi Altayoğulları · Derleyen: Muzaffer Sarısözen · 4/4.
AS = {
    1: 'R/1 G5/.5 G5/.5 G5/.5 F5/.5 E5/.5 D5/.25 C5/.25',
    2: 'C5/.25 B4/.25 C5/.5 D5/1 E5/.5 F5/.5 E5/.25 F5/.25 E5/.25 D5/.25',
    3: 'D5/.25 E5/.25 F5/.25 E5/.25 D5/1 C5/.25 D5/.25 E5/.25 D5/.25 C5/.5 B4/.25 C5/.25',
    4: 'R/1 D5/.5 D5/.5 C5/.5 B4/.25 A4/.25 D5/.5 C5/.25 B4/.25',
    5: 'C5/2 A4/.25 B4/.25 C5/.25 D5/.25 C5/.25 B4/.25 A4/.5',
    6: 'G4/1 D5/.5 D5/.25 E5/.25 F5/.25 E5/.25 D5/.25 C#5/.25 D5/1',
    7: 'Bb4/2 A4/.25 A4/.25 Bb4/.25 C#5/.25 Bb4/.5 A4/.25 Bb4/.25',
    8: 'G4/.25 A4/.25 G4/.25 A4/.25 E4/.25 F#4/.25 G4/.5 G4/2',
    10: 'C5/1 D5/1 E5/.5 F5/.25 G5/.25 E5/.5 D5/.5',
    11: 'D5/.25 C5/.25 B4/.25 C5/.25 C5/.25 B4/.25 C5/.25 D5/.25 C5/.5 B4/.5 C5/1',
    12: 'B4/1 C5/1 B4/1 D5/.5 C5/.5',
}
song('attim-salimi', AS, [1, 2, 3, 4, 5, 6, 7, 8, 1, 10, 11, 12, 5, 6, 7, 8, 1, 10, 11],
     {1: 'C2', 2: 'C2', 3: 'C2', 4: 'G2', 5: 'A2', 6: 'G2', 7: 'G2', 8: 'G2', 10: 'C2', 11: 'C2', 12: 'G2'}, 72,
     ['C2', 'G2', 'C3', 'E3', 'G3'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'marmara.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_marmara.py. Elle düzenleme.\n')
        f.write('export const MARMARA_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
