"""
Karadeniz turnesi türküleri -> src/turku/karadeniz.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_karadeniz.py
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






# ---------------- Bel Bağımın Tokası (Trabzon) ----------------
# TRT THM 184 · Kaynak kişi: Ömer Akpınar · Derleyen: Ahmet Yamacı · 2/4. Si 2 koma bemol -> si.
BT = {
    1: 'R/.5 A4/.25 C5/.25 B4/.5 A4/.5',
    2: 'G4/.25 A4/.25 F#4/.25 G4/.25 A4/.25 G4/.25 A4/.5',
    3: 'A4/.5 A4/.25 C5/.25 B4/.5 A4/.5',
    5: 'R/.5 C5/.25 D5/.25 D5/.5 D5/.5',
    6: 'C5/.25 D5/.25 C5/.5 D5/.5 E5/.5',
    7: 'D5/.25 C5/.25 D5/.25 E5/.25 D5/.5 C5/.5',
    8: 'B4/.25 A4/.25 B4/.5 C5/.5 C5/.25 B4/.25',
    9: 'A4/.5 A4/.25 C5/.25 B4/.5 A4/.25 B4/.25',
}
song('bel-bagimin', BT, ([1, 2, 3, 2] * 2 + [5, 6, 7, 8, 9, 2] * 2 + [1, 2, 3, 2] * 2) * 2,
     {1: 'A2', 2: 'D2', 3: 'A2', 5: 'G2', 6: 'C2', 7: 'G2', 8: 'G2', 9: 'A2'}, 100, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Bir Türkü Diyeceğim (Rize) ----------------
# TRT THM 387 · Kaynak kişi: Hasan Sözeri · Derleyen: Muzaffer Sarısözen · 7/8.
RZ = {
    1: 'G4/.5 D5/1 D5/1 D5/.5 R/.5',
    2: 'C5/.5 C5/.5 C5/.5 C5/.5 Bb4/.5 A4/.5 R/.5',
    3: 'Bb4/1 D5/.5 C5/1 C5/.5 R/.5',
    4: 'Bb4/.5 Bb4/.5 A4/.5 A4/1 A4/.5 R/.5',
    5: 'A4/1 A4/.5 A4/1 A4/.5 R/.5',
    6: 'Bb4/.5 Bb4/.5 R/.5 G4/.5 R/.5 G4/.5 R/.5',
    7: 'A4/1 Bb4/.5 C5/1 A4/1',
    8: 'Bb4/.5 Bb4/.5 A4/.5 A4/1 G4/.5 R/.5',
    9: 'A4/.5 A4/1 A4/.5 R/.5 A4/.5 R/.5',
    10: 'Bb4/.5 R/1 G4/.5 R/.5 G4/.5 R/.5',
    11: 'A4/.5 R/1 A4/.5 R/.5 A4/.5 R/.5',
}
RZ_N = [7, 8, 9, 10, 7, 8, 9, 11]
song('bir-turku', RZ, [1, 2, 3, 4, 5, 6] * 2 + RZ_N + [1, 2, 3, 4, 5, 6] + RZ_N,
     {1: 'G2', 2: 'F2', 3: 'G2', 4: 'D2', 5: 'D2', 6: 'G2', 7: 'D2', 8: 'G2', 9: 'D2', 10: 'G2', 11: 'D2'}, 120,
     ['D2', 'A2', 'D3', 'A3'])

# ---------------- Çift Candarma Geliyor (Artvin) ----------------
# TRT THM 2999 · Kaynak kişi: yöre ekibi · Derleyen: Muazzez Türing · Notaya alan: Salih Turhan · 10/8.
# Si 2 koma bemol -> si.
CJ = {
    1: 'E5/.5 D5/.5 D5/.5 D5/.5 E5/.5 D5/.25 E5/.25 D5/.25 E5/.25 C5/.5 B4/1',
    2: 'D5/1 C5/1 D5/.5 C5/.25 D5/.25 C5/.25 D5/.25 B4/.5 A4/1',
    3: 'C5/1 B4/1 C5/.5 B4/.25 C5/.25 B4/.25 C5/.25 A4/.5 G4/1',
    4: 'A4/1 A4/1.5 D5/1 D5/1.5',
    5: 'A4/1 A4/1.5 A4/1 A4/1.5',
    6: 'A4/1 A4/.5 E5/1 E5/.5 D5/.5 E5/1 D5/.5',
    7: 'C5/.5 D5/.5 E5/1 D5/.5 E5/.5 D5/.5 E5/1 D5/.5',
    8: 'C5/1 D5/.5 E5/.5 D5/.5 D5/1 D5/1.5',
    9: 'C5/1 D5/1 E5/.5 D5/.25 E5/.25 D5/.25 E5/.25 C5/.5 B4/1',
    10: 'A4/1 A4/.5 A4/.5 D5/.5 D5/1 R/1.5',
}
CJ_SOZ = [6, 7, 7, 8, 9, 2, 3, 10, 9, 2, 3, 5]
song('cift-candarma', CJ, [1, 2, 3, 4, 1, 2, 3, 5] + CJ_SOZ * 2,
     {1: 'G2', 2: 'G2', 3: 'C2', 4: 'D2', 5: 'A2', 6: 'A2', 7: 'C2', 8: 'G2', 9: 'C2', 10: 'D2'}, 140,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Atmacayı Vurdular (Giresun) ----------------
# TRT THM 3249 · Görele/Çavuşlu · Kaynak kişi: Gürsel Tahmaz · Derleyen: İbrahim Can · 4/4.
AV = {
    1: 'A4/.25 Bb4/.25 C#5/.25 D5/.25 C5/.25 Bb4/.25 C5/.25 C5/.25 Bb4/.5 Bb4/.25 A4/.25 Bb4/.25 A4/.25 G4/.5',
    2: 'D5/.25 C#5/.25 D5/.25 D5/.25 C5/.25 Bb4/.25 C5/.25 C5/.25 Bb4/.5 Bb4/.25 A4/.25 Bb4/.25 A4/.25 G4/.5',
    4: 'A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 R/.5 Bb4/.25 A4/.25 G4/.5',
    5: 'E5/.75 E5/.25 E5/.5 E5/.5 E5/.25 D5/.25 E5/.5 D5/.25 D5/.75',
    6: 'D5/.25 C#5/.25 D5/.25 D5/.25 D5/.25 C5/.25 D5/.5 C5/.25 E5/.25 D5/.5 D5/.25 C5/.25 Bb4/.5',
    7: 'C#5/.25 Bb4/.25 C5/.25 C5/.25 Bb4/.25 A4/.25 Bb4/.5 A4/.25 Bb4/.25 A4/.25 A4/.25 Bb4/.25 A4/.25 G4/.5',
    8: 'A4/.25 A4/.75 A4/.5 A4/.5 A4/.5 R/.5 Bb4/.25 A4/.25 G4/.5',
    9: 'D5/.25 C#5/.25 D5/.25 D5/.25 C5/.25 Bb4/.25 C5/.5 C5/.25 Bb4/.25 Bb4/.25 A4/.25 Bb4/.5 R/.5',
    10: 'D5/.25 D5/.75 C#5/.25 Bb4/.25 C5/.5 C5/.25 Bb4/.25 Bb4/.25 A4/.25 Bb4/.5 R/.5',
}
AV_SOZ = [5, 6, 7, 8] * 2 + [9, 10, 10, 9]
song('atmacayi', AV, [1, 2, 2, 4] + AV_SOZ * 2,
     {1: 'D2', 2: 'D2', 4: 'D2', 5: 'A2', 6: 'D2', 7: 'G2', 8: 'D2', 9: 'G2', 10: 'D2'}, 104,
     ['D2', 'A2', 'D3', 'A3'])

# ---------------- Çambaşı'nda Çarşılar (Ordu) ----------------
# TRT THM 4914 · Kaynak kişi: İhsan Gürdal, Cengiz Dilaver · Derleyen: Tuncer İnan · 4/4.
CB = {
    1: 'D5/1 C5/.5 D5/.5 D5/1 D5/1',
    2: 'D5/.5 C5/.25 D5/.25 C5/.5 B4/.5 B4/.75 A4/.25 B4/.25 C5/.25 D5/.5',
    3: 'R/1 D5/.5 C5/.125 B4/.125 C5/.25 B4/.5 A4/.125 G4/.125 A4/.25 G4/.5 B4/.25 A4/.25',
    4: 'B4/.5 A4/.125 G4/.125 A4/.25 G4/.5 G4/.5 G4/1 G4/.25 A4/.25 B4/.25 C5/.25',
    5: 'B4/.5 A4/.125 G4/.125 A4/.25 G4/.5 G4/.5 G4/1 D5/.25 E5/.25 F#5/.25 G5/.25',
    6: 'G5/1 F#5/.5 G5/.5 G5/1 G5/.5 F#5/.5',
    7: 'G5/.5 F#5/.25 G5/.25 F#5/.5 E5/.5 E5/2',
    8: 'R/1 E5/.5 F#5/.5 G5/.5 F#5/.25 G5/.25 E5/.5 D5/.125 C5/.125 D5/.25',
    9: 'D5/.5 C5/.25 D5/.25 C5/.5 E5/.25 D5/.25 D5/1 D5/.25 E5/.25 F#5/.25 G5/.25',
    10: 'D5/.5 C5/.25 D5/.25 C5/.5 E5/.25 D5/.25 D5/1 G4/.25 A4/.25 B4/.25 C5/.25',
}
CB_SOZ = [6, 7, 8, 9, 6, 7, 8, 10]
song('cambasinda', CB, [1, 2, 3, 4, 1, 2, 3, 5] + CB_SOZ + [1, 2, 3, 5] + CB_SOZ,
     {1: 'G2', 2: 'G2', 3: 'D2', 4: 'G2', 5: 'G2', 6: 'C2', 7: 'C2', 8: 'C2', 9: 'G2', 10: 'G2'}, 112,
     ['G2', 'D3', 'G3', 'D4'])

# ---------------- Cebinde Çakısı Var (Samsun) ----------------
# TRT THM 386 · Vezirköprü · Kaynak kişi: yöre ekibi · Derleyen: Muzaffer Sarısözen · 2/4.
CK = {
    1: 'D5/.5 D5/.5 D5/1',
    2: 'D5/2',
    3: 'D5/.5 D5/.25 D5/.25 D5/.5 D5/.25 Bb4/.25',
    4: 'C5/.25 Bb4/.25 Bb4/.25 A4/.25 A4/.5 Bb4/.25 A4/.25',
    5: 'R/.5 D5/.25 D5/.25 D5/.5 D5/.25 Bb4/.25',
    9: 'R/.5 C5/.25 D5/.25 E5/.25 D5/.25 D5/.25 Bb4/.25',
    10: 'C5/.25 Bb4/.25 Bb4/.25 A4/.25 A4/1',
    13: 'D5/.375 C5/.125 D5/.5 D5/.375 C5/.125 D5/.5',
}
CK_KITA = [1, 2, 3, 4, 5, 4, 5, 4, 9, 10, 1, 2] + [13] * 6 + [4, 9, 4, 9, 10]
song('cebinde-cakisi', CK, CK_KITA * 3,
     {1: 'G2', 2: 'G2', 3: 'G2', 4: 'D2', 5: 'G2', 9: 'C2', 10: 'D2', 13: 'G2'}, 120,
     ['D2', 'A2', 'D3', 'A3'])

# ---------------- Bük Dibinde Yatarım (Sinop) ----------------
# TRT THM 249 · Boyabat · Kaynak kişi: Rüştü Şardağ · Derleyen: Muzaffer Sarısözen · 4/4, ♩=63. Si 2 koma bemol -> si.
BD = {
    1: 'R/.5 C5/.25 D5/.25 E5/.25 E5/.75 G5/.25 E5/.25 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.25',
    2: 'R/.5 C5/.25 D5/.25 E5/.5 E5/.5 G5/.25 E5/.25 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.25',
    3: 'R/.5 E5/.25 F5/.25 G5/.375 E5/.125 D5/.5 D5/.25 E5/.125 F5/.125 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.25',
    4: 'R/.5 C5/.25 D5/.25 D5/.25 D5/.75 E5/.25 C5/.25 B4/.5 C5/.25 B4/.25 A4/.5',
    5: 'C5/.25 B4/.25 A4/.5 A4/1 B4/.25 C5/.25 D5/.25 E5/.25 E5/.5 D5/.25 C5/.25',
    6: 'C5/.375 B4/.125 B4/.25 C5/.25 B4/.25 A4/.25 A4/.5 A4/1.5 R/.5',
    7: 'R/.5 E5/.25 F5/.25 G5/.25 E5/.25 E5/.25 D5/.25 D5/.25 C5/.125 D5/.125 C5/.25 D5/.25 C5/.25 B4/.25 D5/.5',
    8: 'E5/.25 C5/.25 C5/.25 B4/.25 B4/.25 A4/.25 B4/.25 A4/.25 A4/1.5 R/.5',
}
song('buk-dibinde', BD, list(range(1, 9)) * 2,
     {1: 'C2', 2: 'C2', 3: 'C2', 4: 'A2', 5: 'A2', 6: 'A2', 7: 'C2', 8: 'A2'}, 66, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Armuttan Kayacağım (Tokat) ----------------
# TRT THM 362 · Kaynak kişi: Zileli Halil · Derleyen: Muzaffer Sarısözen · 2/4, ♩=76.
AK = {
    1: 'A4/.5 R/.25 D5/.25 D5/.25 C#5/.25 D5/.5',
    2: 'D5/.25 E5/.25 F5/.25 E5/.25 D5/.25 C#5/.25 D5/.5',
    3: 'E5/.25 F5/.25 E5/.5 D5/.375 E5/.125 C#5/.25 Bb4/.25',
    4: 'A4/.25 Bb4/.25 A4/.5 G4/.25 F#4/.25 G4/.5',
    5: 'A4/.5 D5/.25 C#5/.25 Bb4/.75 A4/.25',
    6: 'A4/.25 G4/.25 F#4/.25 G4/.25 A4/.5 A4/.5',
    7: 'A4/.5 D5/.5 D5/.75 C#5/.25',
    8: 'Bb4/.5 Bb4/.25 C#5/.25 C#5/.5 C#5/.25 E5/.25',
    9: 'E5/.25 D5/.25 D5/.5 D5/.375 E5/.125 D5/.25 C#5/.25',
    10: 'Bb4/.25 Bb4/.25 C#5/.5 D5/.25 C5/.25 Bb4/.25 A4/.25',
    11: 'A4/.5 Bb4/.25 A4/.25 Bb4/.125 C#5/.125 Bb4/.125 C#5/.125 Bb4/.25 A4/.25',
    13: 'R/.25 D5/.25 D5/.25 D5/.25 D5/.75 C#5/.25',
    14: 'Bb4/.25 C#5/.75 C#5/.5 C#5/.25 E5/.25',
    15: 'E5/.375 D5/.125 D5/.25 D5/.25 D5/.375 E5/.125 D5/.25 C#5/.25',
    16: 'Bb4/.25 A4/.25 Bb4/.25 C#5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25',
}
AK_SOZ = [7, 8, 9, 10, 11, 6, 11, 6, 13, 14, 15, 16, 11, 6, 11, 6]
song('armuttan', AK, ([1, 2, 1, 2, 3, 4, 3, 4, 5, 6, 5, 6] + AK_SOZ) * 2,
     {1: 'D2', 2: 'D2', 3: 'A2', 4: 'G2', 5: 'G2', 6: 'D2', 7: 'D2', 8: 'G2', 9: 'D2', 10: 'G2', 11: 'G2',
      13: 'D2', 14: 'A2', 15: 'D2', 16: 'G2'}, 92, ['D2', 'A2', 'D3', 'F#3', 'A3'])

# ---------------- Amasya'nın Dağları (Amasya) ----------------
# TRT THM 1898 · Kaynak kişi: Abdullah Çakırer, Muhlis Orçun · Derleyen: Ankara Devlet Konservatuvarı · 4/4.
AM = {
    1: 'R/.5 A4/.25 B4/.25 C5/.5 C5/.125 D5/.125 B4/.25 C5/.25 D5/.25 B4/.5 C5/.5 B4/.375 A4/.125',
    2: 'R/.5 A4/.25 B4/.25 C5/.5 C5/.125 D5/.125 B4/.25 C5/.25 D5/.25 B4/.5 C5/.5 C5/.375 B4/.125',
    3: 'R/.5 D5/.25 D5/.25 D5/.375 C5/.125 Bb4/.25 A4/.25 A4/.25 Bb4/.25 G4/.25 A4/.25 F#4/.25 G4/.25 A4/.25 A4/.25',
    5: 'R/.5 A4/.25 B4/.25 C5/.375 D5/.125 C5/.375 B4/.125 C5/.25 D5/.25 B4/.5 C5/.25 D5/.25 B4/.375 A4/.125',
    6: 'R/.5 A4/.25 B4/.25 C5/.375 D5/.125 C5/.375 B4/.125 C5/.25 D5/.25 B4/.5 C5/.25 D5/.25 C5/.375 B4/.125',
    9: 'R/.5 A4/.25 B4/.25 C5/.5 C5/.375 B4/.125 C5/.375 B4/.125 C5/.25 D5/.25 B4/.375 A4/.125 A4/.5',
}
song('amasyanin-daglari', AM, [1, 2, 3, 3, 5, 6, 3, 3, 9, 9, 3, 3] * 2,
     {1: 'A2', 2: 'A2', 3: 'D2', 5: 'A2', 6: 'A2', 9: 'A2'}, 96, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Gide Gide Kunduram (Bartın) ----------------
# TRT THM 1069 · Kaynak kişi: Muzaffer Özden · Derleyen: Muzaffer Sarısözen · 4/4.
GK = {
    1: 'R/1 D5/.5 E5/.5 F5/.5 G5/.5 F5/.5 E5/.5',
    2: 'F5/.5 G5/.5 F5/.5 E5/.5 F5/.5 G5/.5 F5/.5 E5/.5',
    3: 'G5/.25 G5/.75 G5/.5 G5/.5 G5/.5 G5/.5 G5/.25 F#5/.25 G5/.5',
    4: 'G5/.25 F#5/.25 Eb5/.5 Eb5/.75 D5/.25 Eb5/.75 D5/.25 C5/.25 B4/.25 Eb5/.5',
    5: 'Eb5/.75 Eb5/.25 Eb5/.5 Eb5/.5 D5/.375 F#5/.125 Eb5/.25 D5/.25 C5/.5 R/.5',
    6: 'Eb5/.75 D5/.25 Eb5/.25 D5/.25 Eb5/.5 D5/.375 F#5/.125 Eb5/.25 D5/.25 C5/.5 R/.5',
    7: 'Eb5/.75 Eb5/.25 Eb5/.25 D5/.25 Eb5/.5 D5/.5 Eb5/.25 D5/.25 C5/.5 R/.5',
    8: 'Eb5/.75 D5/.25 Eb5/.25 D5/.25 D5/.5 D5/.5 D5/.5 D5/1',
}
song('gide-gide', GK, list(range(1, 9)) * 3,
     {1: 'G2', 2: 'G2', 3: 'G2', 4: 'C2', 5: 'C2', 6: 'C2', 7: 'C2', 8: 'G2'}, 96, ['G2', 'D3', 'G3', 'D4'])

# ---------------- Bayburt Dağlarında (Bayburt) ----------------
# TRT THM 346 · Kaynak kişi: yöre ekibi · Derleyen: Muzaffer Sarısözen · 10/8. Si 2 koma bemol -> si.
BY = {
    1: 'A4/1.5 D5/1 D5/1 D5/1.5',
    2: 'C5/.25 E5/.25 D5/.25 E5/.25 C5/.5 D5/1 D5/1 C5/.25 D5/.25 B4/.25 C5/.25 A4/.5',
    3: 'C5/.5 D5/.5 B4/1 A4/.5 A4/1 A4/1.5',
    4: 'A4/1.5 D5/1 D5/1 C5/.25 B4/.25 C5/.5 R/.5',
    5: 'R/1 C5/.5 D5/1 D5/1 C5/.25 B4/.25 C5/.5 A4/.5',
}
BY_KITA = [1, 2, 3, 1, 2, 3, 4, 5, 3, 4, 5, 3]
song('bayburt-daglari', BY, BY_KITA * 2 + [1, 2, 3],
     {1: 'D2', 2: 'C2', 3: 'A2', 4: 'D2', 5: 'C2'}, 132, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Ada Yolu Kestane (Bolu) ----------------
# TRT THM 296 · Kaynak kişi: Emin Barın · Derleyen: Muzaffer Sarısözen · 4/4 (ikişer vuruşluk parçalara bölündü).
AY = {
    1: 'D4/.5 A4/.375 G4/.125 A4/.5 A4/.375 G4/.125',
    2: 'A4/.25 G4/.25 A4/.5 D4/.25 D4/.25 D4/.5',
    3: 'C#5/.25 D5/.25 Bb4/.25 C5/.25 A4/.25 A4/.25 A4/.5',
    4: 'E5/.25 F5/.25 D5/.25 E5/.25 C#5/.25 D5/.25 Bb4/.25 C5/.25',
    5: 'A4/.375 G4/.125 A4/.25 G4/.25 A4/.5 R/.5',
    11: 'R/1 C#5/.5 D5/.5',
    12: 'D5/1 D5/1',
    13: 'C#5/1 C5/1',
    14: 'D5/.25 C5/.25 Bb4/.5 A4/1',
    15: 'C#5/.25 D5/.25 D5/.25 D5/.25 D5/.5 D5/.5',
    16: 'C5/.25 D5/.25 C5/.25 D5/.25 D5/.25 C5/.25 Bb4/.5',
    17: 'A4/.5 A4/1.5',
    18: 'D5/.25 C#5/.25 Bb4/.25 A4/.25 Bb4/.5 A4/.5',
    19: 'A4/.5 A4/1 A4/.5',
    20: 'R/2',
    21: 'E5/.5 E5/1.5',
    22: 'E5/.25 F5/.25 G5/.25 F5/.25 E5/.25 F5/.25 D5/.25 E5/.25',
    23: 'C#5/.25 D5/.25 C5/.25 Bb4/.25 A4/1',
}
AY_SAZ = [1, 2, 3, 1, 2, 3, 4, 5, 2, 3, 4, 5, 2, 3]
AY_S1 = [11, 12, 13, 14, 15, 16, 17, 18, 15, 16, 19, 20]
AY_S2 = [11, 21, 22, 23] * 2 + [15, 16, 17, 18, 15, 16, 19, 20]
song('ada-yolu', AY, AY_SAZ + AY_S1 + AY_SAZ + AY_S2,
     {1: 'D2', 2: 'D2', 3: 'D2', 4: 'A2', 5: 'D2', 11: 'D2', 12: 'G2', 13: 'A2', 14: 'D2', 15: 'G2', 16: 'G2',
      17: 'D2', 18: 'G2', 19: 'D2', 20: 'D2', 21: 'C2', 22: 'C2', 23: 'D2'}, 112, ['D2', 'A2', 'D3', 'A3'])

# ---------------- Cevahir Taşına (Çorum) ----------------
# TRT THM 323 · Kaynak kişi: İfakat Yaykar, Saibe Taşkaya · Derleyen: Muzaffer Sarısözen · 2/4.
CT = {
    1: 'A5/.5 G5/.25 F5/.25 E5/.25 D5/.25 D5/.25 C#5/.25',
    2: 'D5/.5 A4/.5 D5/.5 E5/.5',
    3: 'A5/.25 G5/.25 F5/.25 E5/.25 F5/.25 E5/.25 D5/.25 C#5/.25',
    4: 'D5/1 R/1',
    8: 'D5/.375 G5/.125 F#5/.5 G5/.5 A5/.5',
    11: 'G5/.5 A5/1.5',
    12: 'A5/2',
    13: 'R/.5 F#5/.25 G5/.25 A5/.5 A5/.5',
    14: 'A5/.25 A5/.75 A5/.5 A5/.5',
    15: 'A5/.25 G5/.25 G5/.25 F#5/.25 A5/1',
    16: 'R/.5 E5/.25 F#5/.25 G5/.5 A5/.5',
    17: 'G5/.25 F5/.25 F5/.5 E5/.5 D5/.5',
    18: 'G5/.25 F5/.25 E5/.5 E5/.25 D5/.25 D5/.25 C#5/.25',
    19: 'D5/1 A4/.5 D5/.25 E5/.25',
    20: 'D5/.5 D5/.25 E5/.25 D5/.5 C5/.5',
    21: 'B4/1 E5/.5 D5/.5',
    22: 'E5/.25 D5/.25 R/.5 C5/.5 B4/.5',
}
CT_SAZ = [1, 2, 3, 4, 1, 2, 3, 8]
CT_A = [11, 12, 13, 14, 15, 16, 17, 18, 19]
CT_B = [11, 12, 13, 14, 15, 16, 17, 20, 21, 22]
song('cevahir-tasina', CT, (CT_SAZ + CT_A + [3, 8] + CT_B) * 2,
     {1: 'D2', 2: 'D2', 3: 'A2', 4: 'D2', 8: 'G2', 11: 'C2', 12: 'D2', 13: 'D2', 14: 'D2', 15: 'D2', 16: 'C2',
      17: 'C2', 18: 'A2', 19: 'D2', 20: 'G2', 21: 'E2', 22: 'E2'}, 104, ['E2', 'B2', 'E3', 'B3'])

# ---------------- Gel Çıkalım Tepelerden (Gümüşhane) ----------------
# TRT THM 1070 · Kaynak kişi: Cemal Alemdar, Mehmet Karaaslan · Derleyen: Muzaffer Sarısözen · 5/8.
GC = {
    1: 'D5/.5 D5/.5 D5/.5 D5/1',
    3: 'D5/.5 D5/.5 D5/.25 E5/.25 C#5/.25 D5/.25 Bb4/.5',
    4: 'Bb4/.5 A4/.5 Bb4/.5 A4/1',
    5: 'Bb4/.5 A4/.5 A4/.5 G4/.5 F#4/.5',
    6: 'G4/.5 A4/.5 A4/1 R/.5',
    10: 'Bb4/.5 G4/.5 Bb4/.5 G4/1',
    11: 'A4/.75 G4/.25 A4/.5 G4/.5 F#4/.5',
    13: 'Bb4/.5 A4/.5 Bb4/.5 A4/.5 G4/.5',
    14: 'A4/.5 G4/.5 A4/.5 G4/.5 F#4/.5',
}
song('gel-cikalim', GC, [1, 1, 3, 4, 5, 6, 1, 1, 3, 10, 11, 6, 13, 14, 6] * 3,
     {1: 'G2', 3: 'G2', 4: 'D2', 5: 'D2', 6: 'G2', 10: 'G2', 11: 'D2', 13: 'G2', 14: 'D2'}, 116,
     ['G2', 'D3', 'G3', 'Bb3', 'D4'])

# ---------------- Güvercin Uçuverdi (Karabük) ----------------
# TRT THM 3049 · Safranbolu · Kaynak kişi: Mistan Kürkçü · Derleyen: Ankara Devlet Konservatuvarı (1948) · 2/4.
# Si 2 koma bemol -> si.
GU = {
    1: 'E5/.25 E5/.25 F5/.25 E5/.25 E5/.5 F5/.25 E5/.25',
    2: 'E5/.375 A5/.125 G5/.25 F5/.25 E5/.25 F5/.25 D5/.25 C5/.25',
    3: 'D5/.5 D5/.5 D5/.25 D5/.25 D5/.5',
    4: 'E5/.5 F5/.25 G5/.25 E5/.25 E5/.125 F5/.125 D5/.5',
    5: 'C5/.25 B4/.125 A4/.125 B4/.25 G4/.25 A4/.5 B4/.25 D5/.25',
    6: 'C5/.25 B4/.25 B4/.25 A4/.25 A4/.75 G4/.25',
    7: 'A4/.25 R/.125 A4/.125 A4/.5 A4/.5 A4/.5',
    8: 'E5/.25 F5/.25 G5/.25 A5/.25 G5/.25 A5/.25 F5/.25 E5/.125 D5/.125',
    12: 'E5/.25 F5/.25 G5/.25 A5/.25 G5/.25 F5/.25 E5/.25 D5/.25',
    13: 'C5/.25 B4/.25 A4/.25 G4/.25 A4/.25 A4/.25 B4/.25 D5/.25',
    14: 'C5/.25 B4/.25 B4/.25 A4/.25 A4/.25 B4/.25 A4/.25 G4/.25',
}
song('guvercin-ucuverdi', GU, [1, 2, 3, 4, 5, 6, 7, 8, 5, 6, 7, 12, 13, 14, 7] * 3,
     {1: 'C2', 2: 'C2', 3: 'G2', 4: 'C2', 5: 'A2', 6: 'D2', 7: 'A2', 8: 'C2', 12: 'C2', 13: 'A2', 14: 'D2'}, 84,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Kiraz Aldım Dikmeden (Zonguldak) ----------------
# TRT THM 727 · Devrek · Kaynak kişi: Emin Barın · Derleyen: Muzaffer Sarısözen · 4/4.
KA = {
    1: 'D5/.25 D5/.25 F5/.5 F5/.5 F5/.5 F5/.5 F5/.5 F5/.25 E5/.75',
    2: 'E5/.25 E5/.25 E5/.5 E5/.5 E5/.5 E5/1 F5/.25 E5/.25 C#5/.25 D5/.25',
    3: 'E5/.25 F5/.75 E5/.25 D5/.125 C#5/.125 D5/.5 D5/.375 E5/.125 E5/.25 D5/.25 E5/1',
    4: 'E5/.25 F5/.25 F5/.5 F5/.5 F5/.5 F5/.125 G5/.125 F5/.125 G5/.125 F5/.5 E5/.25 F5/.25 E5/.25 D5/.25',
    5: 'E5/.25 F5/.75 E5/.25 D5/.125 E5/.125 D5/.25 C#5/.25 D5/1 R/1',
    8: 'E5/.25 F5/.75 E5/.25 D5/.125 C#5/.125 D5/.5 E5/.25 F5/.25 E5/.25 D5/.25 E5/1',
}
song('kiraz-aldim', KA, [1, 2, 3, 4, 5, 1, 2, 8, 4, 5] * 2 + [1, 2, 3, 4, 5],
     {1: 'D2', 2: 'C2', 3: 'A2', 4: 'D2', 5: 'D2', 8: 'A2'}, 92, ['D2', 'A2', 'D3', 'F3', 'A3'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'karadeniz.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_karadeniz.py. Elle düzenleme.\n')
        f.write('export const KARADENIZ_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
