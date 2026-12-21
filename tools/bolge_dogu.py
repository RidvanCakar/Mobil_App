"""
Doğu Anadolu turnesi türküleri -> src/turku/dogu.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_dogu.py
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


# ---------------- Bitlis'te Beş Minare (Bitlis) ----------------
# TRT THM 2226 · Kaynak kişi/derleyen: Nazmi Zülfikar · Notaya alan: Mehmet Özbek · Hicaz, 6/4.
# Donanım si bemol; do'lar diyez (hicaz). Nota 8 ölçü x 2 (iki dize); iki tur.
BB = {
    1: 'A4/1 A4/2 D5/.5 C#5/.5 D5/2',
    2: 'D5/.5 C#5/.5 D5/2 D5/.25 E5/.25 D5/.25 E5/.25 C#5/.125 D5/.125 C#5/1.75',
    3: 'D5/.5 E5/.5 D5/.25 E5/.25 D5/.5 E5/.5 D5/.5 D5/.5 A4/.5 C#5/.25 D5/.25 C#5/.5 D5/.5 C#5/.5',
    4: 'C#5/.5 Bb4/.5 Bb4/1.5 A4/.5 D5/.5 C#5/.25 E5/.25 D5/2',
    5: 'A4/1 A4/2 D5/.5 C#5/.25 E5/.25 D5/2',
    6: 'D5/.5 Bb4/.5 C#5/1 D5/.5 C#5/.5 C#5/.5 Bb4/.5 Bb4/1.5 A4/.5',
    7: 'Bb4/.5 D5/.5 C#5/1.5 D5/.25 C#5/.25 C#5/.5 Bb4/.5 Bb4/1 C#5/.5 Bb4/.5',
    8: 'C#5/.5 Bb4/.5 A4/2 A4/3',
}
song('bitlis-bes-minare', BB, list(range(1, 9)) * 3,
     {1: 'A2', 2: 'D2', 3: 'D2', 4: 'A2', 5: 'A2', 6: 'G2', 7: 'G2', 8: 'A2'}, 104,
     ['A2', 'E3', 'A3', 'C#4', 'E4'])

# ---------------- Çayda Çıra Yanıyor (Elazığ) ----------------
# TRT THM 470 · Kaynak kişi: Şükrü Tanaydın, Sıtkı Demirci · Derleyen/notaya alan: Muzaffer Sarısözen · 10/8.
# Saz girişi (1-6) bir kez, sonra nağme (11-18) üç kıta.
CC = {
    1: 'R/1 A4/.5 D5/1 D5/1 D5/1.5',
    2: 'E5/1 D5/.5 C5/1 B4/1 B4/1 G4/.5',
    3: 'D5/1 C5/.5 E5/1 C5/.5 D5/.5 B4/.5 C5/.5 A4/.5',
    4: 'A4/1 G4/.5 D5/.25 C5/.25 D5/.5 B4/1 B4/1.5',
    5: 'D5/1 C5/.5 D5/.5 E5/.5 C5/.5 D5/.5 B4/.5 C5/.5 A4/.5',
    11: 'R/1 A4/.5 D5/1 D5/1 D5/1.5',
    12: 'E5/1 D5/.5 E5/.5 C5/.5 D5/1 D5/1 R/.5',
    13: 'C5/.5 D5/.5 E5/1 D5/.5 G5/.25 F#5/.25 G5/.5 E5/1 D5/.5',
    14: 'D5/1 C5/.5 C5/.5 B4/.5 B4/1 B4/1 R/.5',
    15: 'D5/1 C5/.5 E5/1 C5/.5 D5/.5 B4/.5 C5/.5 A4/.5',
    16: 'A4/1 G4/.5 D5/.25 C5/.25 D5/.5 B4/1 B4/1 R/.5',
    17: 'D5/1 C5/.5 D5/1 C5/.5 D5/.5 B4/.5 C5/.5 A4/.5',
}
CC[6] = CC[4]
CC[18] = CC[16]
song('cayda-cira', CC, [1, 2, 3, 4, 5, 6] + list(range(11, 19)) * 3,
     {1: 'G2', 2: 'C2', 3: 'G2', 4: 'E2', 5: 'G2', 6: 'E2', 11: 'G2', 12: 'C2', 13: 'G2', 14: 'E2',
      15: 'G2', 16: 'E2', 17: 'G2', 18: 'E2'}, 132, ['E2', 'B2', 'E3', 'G3', 'B3'])

# ---------------- Havada Bulut Yok (Yemen Türküsü · Burası Muş'tur) (Muş) ----------------
# TRT THM 341 · Kaynak kişi: Düriye Keskin · Derleyen/notaya alan: Muzaffer Sarısözen · 10/8.
# Donanımdaki si (2 koma bemol) piyanoda si naturel. Kıta (1-4, 2-3) + bağlantı (g1-g5) iki kez.
HB = {
    1: 'R/1 C5/.5 D5/1 E5/1 E5/1.5',
    2: 'E5/1 E5/1.5 E5/.25 F5/.25 D5/.25 E5/.25 D5/.25 E5/.25 D5/.25 E5/.25 D5/.5',
    3: 'D5/.5 R/.5 G5/.5 G5/.5 D5/.5 D5/1 E5/.5 C5/.25 E5/.25 D5/.5',
    4: 'D5/1 C5/.5 D5/1 E5/1 E5/1.5',
    11: 'D5/.75 C5/.25 E5/.5 E5/.5 D5/.5 D5/1 E5/.5 C5/.25 E5/.25 D5/.5',
    12: 'D5/.75 C5/.25 D5/.5 D5/.5 C5/.5 C5/.5 B4/.5 D5/.5 B4/.25 D5/.25 C5/.5',
    13: 'C5/.75 B4/.25 C5/.5 C5/.5 B4/.5 C5/.5 B4/.5 C5/1 B4/.5',
    14: 'B4/.5 A4/.5 C5/.5 B4/.5 A4/.5 A4/1 B4/1 A4/.5',
    15: 'A4/1 A4/1.5 A4/1 A4/1.5',
}
HB_FORM = [1, 2, 3, 4, 2, 3] + [11, 12, 13, 14, 15] * 2
song('havada-bulut-yok', HB, HB_FORM * 2,
     {1: 'A2', 2: 'A2', 3: 'G2', 4: 'D2', 11: 'D2', 12: 'G2', 13: 'A2', 14: 'A2', 15: 'A2'}, 132,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Dersim Bir Dağ İçinde (Tunceli) ----------------
# TRT THM 1274 · Kaynak kişi/derleyen/notaya alan: Muzaffer Sarısözen · 10/8. Si (2 koma bemol) -> si.
DB = {
    1: 'F#5/.5 G5/.5 A5/.5 G5/.5 A5/.5 F#5/.5 G5/.5 E5/1 D5/.5',
    2: 'F#5/.5 G5/.5 A5/.5 G5/.5 A5/.5 G5/.5 B5/.5 A5/1.5',
    3: 'G5/1 B5/.5 A5/1 A5/.5 B5/.5 G5/1 A5/.5',
    4: 'F#5/1 A5/.5 G5/1 G5/.5 A5/.5 F#5/1 G5/.5',
    5: 'E5/1 G5/.5 F#5/1 F#5/.5 G5/.5 E5/1 F5/.5',
    6: 'D5/1 F5/.5 E5/1 E5/.5 F5/.5 D5/1 E5/.5',
    7: 'C5/1 E5/.5 D5/1 D5/.5 E5/.5 C5/1 D5/.5',
    8: 'B4/1 D5/.5 C5/1 C5/.5 D5/.5 B4/1 C5/.5',
    9: 'A4/1 C5/.5 B4/1 B4/.5 C5/.5 A4/1 G4/.5',
    10: 'A4/.5 B4/.5 C5/.5 D5/.5 B4/.5 B4/.5 A4/.5 A4/1.5',
}
song('dersim-bir-dag', DB, ([1, 2, 1, 2] + list(range(3, 11))) * 2,
     {1: 'D2', 2: 'D2', 3: 'G2', 4: 'D2', 5: 'E2', 6: 'D2', 7: 'C2', 8: 'G2', 9: 'A2', 10: 'A2'}, 132,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Iğdır'ın Al Alması (Iğdır) ----------------
# TRT THM 2168 · Kaynak kişi: Kamil Çiftçi, Nevruz Ergin, Yusuf Yıldırım · Derleyen/notaya alan: M. Sarısözen · 6/4.
IA = {
    1: 'F#5/1.5 A5/.5 G5/.5 A5/.5 G5/1 F#5/1 E5/1',
    2: 'E5/1.5 G5/.5 F#5/.5 G5/.5 F#5/1 E5/1 D5/1',
    3: 'D5/1.5 F#5/.5 E5/.5 F#5/.5 E5/1 D5/1 C5/1',
    4: 'D5/1 D5/1 E5/1 F#5/1 G5/1 A5/1',
    5: 'D5/2 A5/.5 Bb5/.5 A5/.5 G5/.5 F#5/.5 E5/.5 D5/1',
    11: 'F#5/1 E5/1 D5/1 E5/1 D5/1 C5/1',
    12: 'D5/1 R/1 G5/1 G5/1 E5/.25 F#5/.25 E5/.25 F#5/.25 E5/1',
    15: 'D5/1 A5/.5 A5/1.5 A5/.5 G5/.5 F#5/.5 E5/1.5',
    16: 'G5/1 F#5/1 E5/1 F#5/1 G5/2',
    18: 'D5/1 R/1 E5/1.5 F#5/.5 G5/1.5 R/.5',
    19: 'F#5/.25 G5/.25 F#5/.25 G5/.25 F#5/.5 A5/.5 G5/.25 A5/.25 G5/.25 A5/.25 G5/1 F#5/.5 E5/1.5',
    20: 'E5/.25 F#5/.25 E5/.25 F#5/.25 E5/.5 G5/.5 F#5/.25 G5/.25 F#5/.25 G5/.25 F#5/1 E5/.5 D5/1.5',
    21: 'F#5/.5 E5/1 F#5/.5 E5/.25 F#5/.25 E5/.25 F#5/.25 E5/1 D5/.5 C5/1.5',
}
IA[13] = IA[11]
IA[14] = IA[5]
IA[17] = IA[11]
song('igdir-al-almasi', IA, [1, 2, 3, 4, 1, 2, 3, 5] + [11, 12, 13, 14] * 2 + [15, 16, 17, 18, 19, 20, 21],
     {1: 'D2', 2: 'E2', 3: 'D2', 4: 'D2', 5: 'D2', 11: 'D2', 12: 'G2', 13: 'D2', 14: 'D2', 15: 'D2',
      16: 'G2', 17: 'D2', 18: 'C2', 19: 'D2', 20: 'E2', 21: 'C2'}, 120, ['C2', 'G2', 'C3', 'E3', 'G3'])

# ---------------- Büyük Cevizin Dibi (Erzincan) ----------------
# TRT THM 142 · Kaynak kişi: Nazım Can (Kuruçay) · Derleyen/notalayan: Ahmet Yamacı · 2/4. Si (2 koma bemol) -> si.
BC = {
    1: 'B4/.25 C5/.25 D5/.25 B4/.25 B4/.25 A4/.25 A4/.5',
    2: 'G4/.5 C5/.5 C5/.25 B4/.5 A4/.25',
    3: 'A4/.5 C5/.25 A4/.25 C5/.25 B4/.5 A4/.25',
    4: 'A4/.25 A4/.25 B4/.25 A4/.25 A4/.75 G4/.25',
    8: 'A4/.5 B4/.25 A4/.25 A4/1',
    11: 'A4/.5 G5/.25 F#5/.25 G5/.25 E5/.25 E5/.25 D5/.25',
    12: 'D5/.25 C5/.25 E5/.25 D5/.25 D5/.25 B4/.25 C5/.25 E5/.25',
    13: 'B4/.25 A4/.25 A4/.5 A4/1',
}
BC_KITA = [1, 2, 3, 4, 1, 2, 3, 8]
song('buyuk-cevizin-dibi', BC, BC_KITA + BC_KITA * 2 + [11, 12, 13] * 2 + BC_KITA * 2,
     {1: 'G2', 2: 'C2', 3: 'A2', 4: 'A2', 8: 'A2', 11: 'D2', 12: 'G2', 13: 'A2'}, 76,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Yar Zeynep (Bir Ay Doğdu Odadan) (Hakkari) ----------------
# TRT THM 2215 · Kaynak kişi: Mehmet Selvi · Derleyen: TRT Ankara Radyosu · Notaya alan: Nida Tüfekçi · 6/4, ♩=58.
# Ezgi "Yarı Zeynep" (2 vuruş) + dize (4 vuruş) kalıbının tekrarından oluşur.
YZ = {
    1: 'A4/.375 G4/.125 A4/.25 Bb4/.25 C5/.5 D5/.25 Bb4/.25 '
       'D5/.25 D5/.25 C5/.25 D5/.25 C5/.375 A4/.125 Bb4/.25 A4/.25 C5/.25 D5/.25 C5/.25 Bb4/.25 A4/.75 G4/.25',
}
YZ[2] = YZ[1]
song('yar-zeynep', YZ, [1, 2] * 6, {1: 'G2', 2: 'C2'}, 62, ['G2', 'D3', 'G3', 'Bb3', 'D4'])

# ---------------- Ceyranım Gel Gel (Kars) ----------------
# TRT THM 1270 · Kaynak kişi: Kars ekibi · Derleyen/notaya alan: Nida Tüfekçi · 6/8.
CG = {
    1: 'G5/.75 F#5/.25 G5/.5 F5/.5 E5/.5 D5/.5',
    2: 'F5/.75 E5/.25 F5/.5 E5/.5 D5/.5 C#5/.5',
    3: 'E5/.75 D5/.25 E5/.5 R/.5 C#5/.5 D5/.5',
    4: 'E5/.75 D5/.25 E5/.5 D5/.5 C#5/.5 Bb4/.5',
    5: 'C#5/.5 Bb4/.5 C#5/.5 Bb4/.5 Bb4/.5 A4/.5',
    6: 'A4/1.5 R/.5 E5/.5 F5/.5',
    7: 'A4/1.5 A4/1.5',
    11: 'R/1 A4/.5 A4/.5 D5/1',
    12: 'D5/.5 E5/.5 C#5/.5 D5/1.5',
    13: 'D5/.5 R/.5 A4/.5 A4/.5 D5/1',
    21: 'R/1 E5/.5 E5/.25 G5/.25 F5/.5 E5/.5',
    22: 'D5/.5 C#5/.5 D5/.5 E5/1 D5/.5',
    23: 'D5/.5 R/.5 D5/.5 D5/.25 E5/.25 D5/.5 C#5/.5',
    24: 'G4/1 A4/.5 A4/1.5',
    31: 'R/1 C#5/.5 D5/.5 E5/1',
    32: 'E5/.5 E5/1 E5/1.5',
    33: 'R/1 E5/.5 E5/.25 G5/.25 F5/.25 G5/.25 E5/.5',
    34: 'D5/.75 C#5/.25 D5/.5 E5/1.5',
    35: 'R/1 C#5/.5 D5/.5 E5/.75 A4/.25',
    36: 'E5/.75 A4/.25 E5/.25 D5/.25 E5/1.5',
    37: 'R/1 E5/.5 G5/.5 F5/.5 E5/.5',
    39: 'E5/.5 R/.5 E5/.5 E5/.25 G5/.25 F5/.25 G5/.25 E5/.5',
    41: 'E5/.5 F5/.5 F#5/.5 G5/1 G5/.5',
    42: 'G5/.5 G5/.5 F#5/.5 F5/.5 F5/.5 E5/.5',
    43: 'F5/.5 E5/.5 D5/.5 D5/1.5',
}
CG[14] = CG[12]
CG[38] = CG[34]
CG_FORM = ([1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 7] + [11, 12, 13, 14] + [21, 22, 23, 24] * 2
           + [31, 32, 33, 34, 35, 36, 37, 38, 31, 32, 39, 34, 41, 42, 43])
song('ceyranim-gel-gel', CG, CG_FORM,
     {1: 'G2', 2: 'A2', 3: 'A2', 4: 'A2', 5: 'A2', 6: 'D2', 7: 'D2', 11: 'D2', 12: 'A2', 13: 'D2', 14: 'D2',
      21: 'C2', 22: 'A2', 23: 'A2', 24: 'D2', 31: 'A2', 32: 'A2', 33: 'C2', 34: 'A2', 35: 'A2', 36: 'A2',
      37: 'C2', 38: 'A2', 39: 'C2', 41: 'G2', 42: 'G2', 43: 'D2'}, 132, ['D2', 'A2', 'D3', 'F3', 'A3'])

# ---------------- Al Almanın Dördünü (Malatya) ----------------
# TRT THM 2389 · Kaynak kişi: Malatyalı Necati Coşkun · Derleyen/notaya alan: Mehmet Özbek · 2/4, ♩=66.
AL = {
    1: 'R/.5 F#5/.25 G5/.25 G5/.25 F#5/.25 G5/.5',
    2: 'G5/.25 F#5/.25 G5/.5 G5/.25 F#5/.25 F#5/.25 E5/.25',
    3: 'F#5/.25 E5/.25 F#5/.25 G5/.25 G5/.25 F#5/.25 E5/.25 D5/.25',
    4: 'E5/.25 D5/.25 E5/.25 F5/.25 E5/.25 D5/.25 D5/.25 C5/.25',
    5: 'D5/.25 C5/.25 E5/.25 D5/.125 E5/.125 D5/1',
    11: 'R/.5 C5/.25 D5/.25 E5/.5 E5/.25 D5/.25',
    12: 'D5/.25 C5/.25 E5/.5 E5/.25 D5/.25 D5/.25 C5/.25',
    13: 'C5/.25 Bb4/.25 D5/.25 D5/.25 D5/.375 C5/.125 C5/.375 Bb4/.125',
    14: 'Bb4/.375 A4/.125 Bb4/.25 C5/.25 C5/.25 Bb4/.25 D5/.125 Bb4/.375',
    15: 'Bb4/.25 A4/.75 A4/1',
}
song('al-almanin-dordunu', AL, ([1, 2, 3, 4, 5] + [11, 12, 13, 14, 15] * 2) * 3,
     {1: 'D2', 2: 'D2', 3: 'D2', 4: 'C2', 5: 'G2', 11: 'A2', 12: 'A2', 13: 'G2', 14: 'G2', 15: 'A2'}, 72,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Ardahan'ın Yollarında (Ardahan) ----------------
# TRT THM 407 · Yöre: Kars (Ardahan) · Kaynak kişi: Musa Yılmaz · Derleyen/notaya alan: Muzaffer Sarısözen · 4/4.
AY = {
    1: 'E5/.75 D5/.25 D5/.75 C5/.25 C5/.5 D5/.5 E5/.75 D5/.25',
    2: 'E5/.75 D5/.25 D5/.75 C5/.25 C5/.5 D5/.5 D5/1',
    11: 'G5/.5 E5/.5 D5/.5 C5/.5 C5/.5 D5/.5 E5/.75 D5/.25',
    12: 'E5/.75 D5/.25 D5/.5 C5/.5 C5/.5 D5/.5 D5/1',
    13: 'E5/.75 D5/.25 C5/.5 C5/.5 C5/.5 D5/.5 E5/.75 D5/.25',
}
AY[14] = AY[12]
AY_KITA = [1, 2, 1, 2] * 2 + [11, 12, 13, 14] * 2
song('ardahanin-yollarinda', AY, [1, 2, 1, 2] + AY_KITA * 2, {1: 'C2', 2: 'G2', 11: 'C2', 12: 'G2', 13: 'A2', 14: 'G2'},
     120, ['G2', 'D3', 'G3', 'B3', 'D4'])

# ---------------- Tarama Yar Tarama (Hele Yar Yar Gülende) (Ağrı) ----------------
# TRT THM 2624 · Yöre: Ağrı-Eleşkirt · Kaynak kişi/derleyen: Burhan Çaçan · Notaya alan: Erkan Sürmen · 4/4, ♩=96.
TY = {
    1: 'A4/.5 A4/.25 D5/.25 D5/.25 Bb4/.25 C5/.25 A4/.25 A4/.25 A4/.25 C5/.5 Bb4/.5 Bb4/.25 A4/.25',
    3: 'A4/.5 A4/.25 D5/.25 D5/.25 Bb4/.25 C5/.25 A4/.25 A4/.5 C5/.5 Bb4/.5 Bb4/.25 A4/.25',
    4: 'A4/.5 Bb4/.25 C5/.25 D5/.25 Bb4/.25 C5/.25 Bb4/.25 Bb4/.25 A4/.25 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25',
    11: 'D5/.5 D5/.25 G5/.25 G5/.5 F#5/.5 G5/.25 E5/.25 E5/.5 E5/.25 D5/.25 D5/.5',
    12: 'D5/.5 A5/.25 G5/.25 G5/.5 F#5/.5 G5/.25 E5/.25 E5/.5 E5/.25 D5/.25 D5/.5',
    13: 'A4/.5 A4/.25 D5/.25 D5/.25 Bb4/.25 C5/.25 A4/.25 A4/.25 A4/.25 C5/.5 Bb4/.5 Bb4/.25 A4/.25',
    14: 'R/.5 E5/.25 D5/.25 D5/.25 Bb4/.25 C5/.25 A4/.25 A4/.25 A4/.25 C5/.5 Bb4/.5 Bb4/.25 A4/.25',
}
TY[2] = TY[1]
TY_GIRIS = [1, 2, 3, 4]
TY_KITA = [11, 11, 12, 13, 14, 14]
song('tarama-yar', TY, TY_GIRIS * 2 + TY_KITA + TY_GIRIS + TY_KITA,
     {1: 'D2', 2: 'D2', 3: 'D2', 4: 'A2', 11: 'G2', 12: 'G2', 13: 'D2', 14: 'A2'}, 96,
     ['A2', 'E3', 'A3', 'E4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'dogu.js')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_dogu.py. Elle düzenleme.\n')
        f.write('export const DOGU_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
