"""
Ege turnesi türküleri -> src/turku/ege.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_ege.py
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








# ---------------- Aydın İçinde Kapalı Çarşı / Yeni Cafer (Aydın) ----------------
# TRT THM 3450 · Söke/Bağarası · Kaynak kişi: Murtaza Erdihan · Derleyen: Ahmet Günday · 4/4.
# Si 2 koma bemol -> si; mi bemol. Süslemeler sadeleştirildi.
YC = {
    1: 'F#5/.25 G5/.25 A5/1 G5/.5 A5/.25 G5/.25 F#5/.25 G5/.25 F#5/.25 Eb5/.25 Eb5/.25 D5/.25',
    2: 'D5/1.5 Eb5/.25 D5/.25 F#5/.25 G5/.25 F#5/.25 Eb5/.25 D5/.75 D5/.25',
    3: 'A5/.75 G5/.25 A5/.25 Bb5/.25 A5/.25 G5/.25 G5/.25 F#5/.25 Eb5/.25 G5/.25 F#5/.375 Eb5/.125 D5/.5',
    4: 'D5/.75 D5/.25 D5/.25 D5/.25 D5/.5 D5/.25 D5/.25 D5/.5 D5/1',
    5: 'F#5/.25 G5/.25 G5/.25 A5/.25 G5/.75 F#5/.25 Eb5/.25 F#5/.25 Eb5/.25 D5/.25 C5/1',
    6: 'D5/.5 Eb5/.25 D5/.25 Eb5/.25 D5/.25 C5/.25 B4/.25 Eb5/.25 D5/.25 C5/.25 B4/.25 C5/1',
    7: 'B4/.25 C5/.25 D5/.5 Eb5/.25 D5/.25 C5/.25 B4/.25 C5/.25 B4/.75 B4/.25 A4/.25 B4/.25 A4/.25',
    8: 'A4/.5 A4/.25 A4/.25 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/1',
    9: 'R/1 F5/.5 G5/.5 A5/.5 A5/.5 A5/1',
    10: 'A5/.5 Bb5/.25 C6/.25 Bb5/.25 A5/.25 G5/.25 A5/.25 F#5/.25 Eb5/.25 D5/.25 Eb5/.25 D5/1',
    11: 'A5/.25 A5/.25 Bb5/.25 A5/.25 G5/.25 A5/.25 Bb5/.25 A5/.25 G5/.25 F#5/.25 Eb5/.25 G5/.25 F#5/.25 Eb5/.25 D5/.5',
    12: 'D5/.75 D5/.25 D5/.25 D5/.25 D5/.25 D5/.25 D5/.5 D5/.5 D5/1',
}
song('yeni-cafer', YC, [1, 2, 3, 4] + [5, 6, 7, 8] * 2 + [9, 10, 11, 12] * 2,
     {1: 'D2', 2: 'G2', 3: 'D2', 4: 'D2', 5: 'C2', 6: 'G2', 7: 'G2', 8: 'A2', 9: 'D2', 10: 'D2', 11: 'C2', 12: 'D2'},
     76, ['D2', 'A2', 'D3', 'A3'])

# ---------------- Ak Entari Geyme Dedim (Denizli) ----------------
# TRT THM 3811 · Acıpayam/Gümüş Köyü · Kaynak kişi: Süleyman Uğur · Derleyen: Nihat Kaya · 9/8 (sekizlik=184).
# Si 2 koma bemol -> si.
AE = {
    1: 'D5/.5 D5/.25 D5/.25 E5/1 E5/1 E5/.5 E5/1',
    2: 'D5/.5 D5/.25 D5/.25 Eb5/.5 D5/.5 B4/.5 C5/.5 D5/.5 B4/.5 A4/.5',
    3: 'B4/.5 A4/.25 B4/.25 A4/.5 G4/.5 A4/1 A4/.5 G4/1',
    4: 'B4/.25 C5/.25 B4/.5 C5/1 D5/1 D5/.5 D5/1',
    6: 'B4/.5 A4/.25 B4/.25 A4/.5 G4/.5 A4/1 A4/.5 A4/1',
    11: 'G5/.5 G5/.25 F#5/.25 G5/.75 F#5/.25 G5/1 G5/.5 F5/.5 G5/.5',
    12: 'F#5/.5 F#5/.5 F#5/1 F#5/1 D5/.5 E5/.5 D5/.5',
    13: 'D5/.5 D5/.5 E5/1 E5/1 E5/1.5',
    14: 'E5/.5 E5/.25 E5/.25 F5/.5 D5/.5 E5/1 A4/.5 A4/1',
}
AE_SOZ = [11, 12, 13, 14]
song('ak-entari', AE, [1, 2, 3, 4, 2, 6] + AE_SOZ * 2 + [2, 6] + AE_SOZ,
     {1: 'A2', 2: 'G2', 3: 'D2', 4: 'G2', 6: 'D2', 11: 'C2', 12: 'D2', 13: 'G2', 14: 'A2'}, 92,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Abacılar İnişi (İzmir) ----------------
# TRT THM 917 · Bergama · Kaynak kişi: İsmail Aloğlu, Hüseyin Ayalp · Derleyen: Muzaffer Sarısözen · 9/8 (zeybek).
AB = {
    1: 'R/1 F#5/.5 G5/.5 A5/.75 G5/.25 A5/1.5',
    2: 'A5/.75 G5/.25 A5/.5 Bb5/.5 A5/.5 G5/.5 F#5/.5 Eb5/.5 D5/.5',
    3: 'Eb5/.5 F#5/.5 G5/.5 A5/.5 F#5/1 G5/.5 Eb5/.5 D5/.5',
    4: 'D5/1.5 D5/.5 F#5/.5 G5/.5 A5/.75 Bb5/.25 A5/.25 G5/.25',
    5: 'A5/1 F#5/.5 G5/.5 A5/.75 G5/.25 A5/1.5',
    8: 'D5/.75 Eb5/.25 D5/.5 C5/.5 Bb4/.5 C5/.5 D5/.5 Eb5/.5 F#5/.5',
    11: 'G5/.5 F#5/.25 G5/.25 Eb5/.5 D5/.5 Eb5/.5 D5/.5 C5/.5 Bb4/.5 A4/.5',
    12: 'A4/2 F#5/.5 G5/.5 A5/.5 A5/.5 A5/.5',
    14: 'A4/3 R/1.5',
}
song('abacilar', AB, [1, 2, 3, 4, 5, 2, 3, 8] + [11, 12, 11, 14] * 2,
     {1: 'G2', 2: 'C2', 3: 'C2', 4: 'G2', 5: 'D2', 8: 'G2', 11: 'C2', 12: 'D2', 14: 'D2'}, 72,
     ['D2', 'A2', 'D3', 'F#3', 'A3'])

# ---------------- Ahmet Bey'in Bir Küheylan Atı Var (Kütahya) ----------------
# TRT THM 222 · Kaynak kişi: Ali Çavuş · Derleyen: Muzaffer Sarısözen · 9/8 (zeybek). Si 2 koma bemol -> si.
KH = {
    1: 'D5/.25 C5/.25 D5/.5 D5/.25 C5/.25 D5/.5 C5/.5 C5/.5 B4/.5 B4/.5 A4/.5',
    2: 'D5/.25 C5/.25 D5/.5 D5/.25 C5/.25 D5/.5 C5/.5 C5/.5 B4/.5 A4/.5 D5/.5',
    3: 'C5/.25 B4/.25 A4/.5 B4/.25 A4/.25 G4/.5 A4/1 A4/.5 A4/.5 G4/.5',
    4: 'C5/.25 B4/.25 A4/.5 B4/.25 A4/.25 G4/.5 A4/.375 A4/.125 A4/.5 A4/.5 A4/.5 G5/.5',
    11: 'F#5/.25 G5/.25 G5/.5 G5/.5 G5/.5 G5/.5 G5/.5 G5/.25 F#5/.25 G5/.25 F#5/.25 G5/.5',
    12: 'D5/.5 C5/.25 B4/.25 C5/.5 Eb5/.25 D5/.25 C5/.5 B4/.75 A4/.25 A4/1',
    13: 'A4/1 G4/.5 R/.5 G5/.5 G5/.5 G5/.5 G5/.25 F#5/.25 G5/.25 A5/.25',
    14: 'F#5/.375 Eb5/.125 Eb5/.5 Eb5/.25 D5/.25 D5/.5 D5/.375 C5/.125 D5/.25 Eb5/.25 F#5/.5 G5/1',
    15: 'D5/.375 C5/.125 B4/.25 C5/.25 D5/.25 Eb5/.25 D5/.25 C5/.25 D5/.5 Eb5/.5 F#5/.5 G5/1',
    18: 'F#5/.375 Eb5/.125 Eb5/.5 Eb5/.25 D5/.25 D5/.5 D5/.5 C5/.5 R/1.5',
}
KH_SOZ = [11, 12, 13, 14, 15, 12, 13, 18]
song('ahmet-bey', KH, [1, 2, 3, 4] + KH_SOZ + [1, 2, 3, 4] + KH_SOZ,
     {1: 'G2', 2: 'G2', 3: 'D2', 4: 'D2', 11: 'G2', 12: 'D2', 13: 'G2', 14: 'C2', 15: 'G2', 18: 'D2'}, 96,
     ['D2', 'A2', 'D3', 'A3'])

# ---------------- Aman Aman Nalbandım (Manisa) ----------------
# TRT THM 204 · Kaynak kişi: Haydar Bayçin · Derleyen: Muzaffer Sarısözen · 9/8. Si 2 koma bemol -> si.
NB = {
    1: 'G5/1 A5/.5 G5/.125 F5/.125 E5/.125 D5/.125 C5/.5 D5/.375 B4/.125 B4/.75 R/.75',
    3: 'D5/.25 C5/.25 B4/.5 G4/.25 A4/.25 A4/.25 A4/.25 A4/.25 B4/.25 B4/.25 B4/.25 A4/.75 R/.75',
}
song('nalbandim', NB, [1, 1, 3, 3] * 6, {1: 'C2', 3: 'A2'}, 100, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Ay Bulutta Bulutta (Uşak) ----------------
# TRT THM 103 · Kaynak kişi: yöre ekibi · Derleyen: Nurten İnnap · 4/4, ♩=64. Si 2 koma bemol -> si.
AU = {
    1: 'R/.5 G5/.25 G5/.25 G5/.25 G5/.25 G5/.25 F#5/.25 G5/.25 A5/.25 F#5/.25 G5/.25 E5/.25 F5/.25 D5/.5',
    2: 'D5/.375 G5/.125 F#5/.25 G5/.25 E5/.5 D5/.25 E5/.25 D5/.5 C5/.25 B4/.25 A4/1',
    3: 'R/.5 E5/.25 E5/.25 E5/.5 D5/.5 C5/.75 B4/.25 B4/.75 A4/.25',
    4: 'A4/2 A4/1 R/1',
    11: 'R/.5 G5/.25 G5/.25 G5/.5 G5/.25 F#5/.25 G5/.375 A5/.125 F#5/.25 G5/.25 E5/.25 F5/.25 D5/.5',
    12: 'G5/.375 G5/.125 G5/.25 G5/.25 G5/.25 F#5/.25 F#5/.375 G5/.125 E5/.5 E5/.25 D5/.25 D5/1',
    13: 'D5/2 D5/1 R/1',
}
song('ay-bulutta', AU, [1, 2, 3, 4] + [11, 12, 13, 11, 2, 3, 4] * 2,
     {1: 'C2', 2: 'G2', 3: 'D2', 4: 'A2', 11: 'C2', 12: 'C2', 13: 'G2'}, 64, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Afyon'un Ortasında Kalesi (Afyonkarahisar) ----------------
# TRT THM 570 · Kaynak kişi: Abdullah Uluçelik · Derleyen: Muzaffer Sarısözen · 9/8.
AO = {
    1: 'R/.5 F#5/.25 G5/.25 G5/.5 G5/.5 F#5/.25 G5/.25 Bb5/.5 A5/.25 G5/.25 G5/.75 F#5/.25',
    2: 'F#5/.25 Eb5/.25 Eb5/.25 D5/.25 D5/1 E5/.25 D5/.25 C5/.25 D5/.25 C5/.25 D5/.25 C5/.25 B4/.25 C5/.5',
    3: 'F#5/.25 G5/.5 G5/.25 G5/.25 F#5/.25 G5/.25 A5/.25 F#5/.5 Eb5/.5 D5/.5 D5/1',
    4: 'C6/.25 C6/.125 Bb5/.125 A5/.5 A5/.25 G5/.25 F#5/.25 A5/.25 G5/1 G5/.5 R/1',
    5: 'R/.5 F#5/.25 G5/.25 G5/.5 G5/.5 Bb5/.25 A5/.25 G5/.25 F#5/.25 F#5/.25 Eb5/.25 D5/.5 E5/.5',
    6: 'Eb5/.5 Eb5/.25 D5/.25 D5/1 E5/.25 D5/.25 C5/.25 D5/.25 C5/.25 D5/.25 B4/.5 C5/.5',
    7: 'Eb5/.25 Eb5/.25 D5/.5 D5/1 E5/.25 D5/.25 C5/.5 B4/.25 C5/.25 C#5/.5 B4/.5',
    8: 'Ab4/.25 G4/.75 G4/1 G4/1.5 G4/.5 R/.5',
}
song('afyonun-ortasinda', AO, [1, 2, 3, 4] * 2 + [5, 6, 7, 8] * 2 + [1, 2, 3, 4],
     {1: 'G2', 2: 'G2', 3: 'C2', 4: 'D2', 5: 'G2', 6: 'C2', 7: 'G2', 8: 'G2'}, 88, ['G2', 'D3', 'G3', 'D4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'ege.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_ege.py. Elle düzenleme.\n')
        f.write('export const EGE_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
