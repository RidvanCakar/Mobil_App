"""
Güneydoğu Anadolu turnesi türküleri -> src/turku/guneydogu.js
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



# ---------------- Urfalıyam Ezelden (Şanlıurfa) ----------------
# TRT THM 1137 · Kaynak kişi: yöre ekibi · Derleyen/notaya alan: Muzaffer Sarısözen (1945) · 4/4.
UE = {
    1: 'R/.5 D5/.25 D5/.25 D5/.5 D5/.5 D5/.25 E5/.25 C5/.25 E5/.25 D5/.25 E5/.25 C5/.25 Bb4/.25',
    2: 'Bb4/.5 C5/.25 D5/.25 Bb4/.5 D5/.5 D5/.75 R/.25 D5/.25 E5/.25 C5/.25 Bb4/.25',
    3: 'Bb4/.5 C5/.25 D5/.25 Bb4/.5 D5/.5 D5/.25 Bb4/.25 D5/.25 C5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25',
    4: 'A4/.5 Bb4/.25 C5/.25 A4/.5 C5/.5 D5/.25 E5/.25 D5/.25 C5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25',
    5: 'A4/1 A4/1 A4/1 R/1',
    6: 'R/.5 E5/.25 E5/.25 E5/.5 D5/.5 D5/.25 E5/.25 C5/.25 E5/.25 D5/.25 E5/.25 C5/.25 Bb4/.25',
}
song('urfaliyam-ezelden', UE, ([1, 2, 3, 4, 5] + [6, 2, 3, 4, 5]) * 2,
     {1: 'D2', 2: 'G2', 3: 'G2', 4: 'A2', 5: 'A2', 6: 'C2'}, 84, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Mardin Kapı Şen Olur (Mardin) ----------------
# TRT THM 2200 · Yöre: Diyarbakır · Kaynak kişi: Celal Güzelses · Plaktan yazıldı, notaya alan: Mehmet Özbek · 4/4, ♩=100.
MK = {
    1: 'C5/.5 D5/.5 E5/.5 E5/.5 E5/.5 E5/.5 E5/1',
    2: 'E5/.5 E5/.5 D5/.375 F5/.125 E5/.5 E5/.5 E5/.5 D5/.375 F5/.125 E5/.5',
    3: 'E5/.5 E5/.5 C5/.5 D5/.5 D5/.25 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.5',
    4: 'D5/.25 E5/.25 E5/.5 C5/.5 D5/.5 C5/.25 D5/.25 D5/.25 E5/.25 C5/.25 D5/.25 C5/.5',
    5: 'C5/.5 C5/.25 A4/.25 A4/.5 B4/.5 C5/.5 C5/.25 B4/.25 B4/.75 A4/.25',
    6: 'R/.5 E5/.25 E5/.25 C5/.5 D5/.5 D5/.25 E5/.25 D5/.25 E5/.25 C5/.25 D5/.25 C5/.5',
    8: 'R/.5 D5/.25 B4/.25 C5/1 R/.5 C5/.125 D5/.125 B4/.25 B4/1',
    9: 'R/.5 B4/.25 C5/.125 A4/.125 A4/.5 A4/.5 A4/.5 A4/.5 A4/1',
}
MK[7] = MK[5]
song('mardin-kapi', MK, list(range(1, 10)) * 3,
     {1: 'A2', 2: 'C2', 3: 'A2', 4: 'C2', 5: 'D2', 6: 'C2', 7: 'D2', 8: 'G2', 9: 'A2'}, 100,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Kırklar Dağının Düzü (Suzan Suzi) (Diyarbakır) ----------------
# TRT THM 2374 · Kaynak kişi: Hafız Celal Sevimli · Derleyen: Bedri Ayseli · Notaya alan: Emin Aldemir · 10/8.
# Donanım fa diyez + si (2 koma bemol) -> si.
KD = {
    1: 'R/1 F#5/.5 G5/1 G5/.5 F#5/.5 G5/1.5',
    2: 'G5/.5 F#5/.5 E5/1.5 F#5/.5 E5/.5 G5/.5 F#5/.5 E5/.5',
    3: 'D5/1 G5/.5 G5/.25 F#5/.25 G5/.25 F#5/.25 G5/.5 E5/.5 E5/1 D5/.5',
    4: 'D5/.25 E5/.25 D5/.5 C5/.25 D5/.25 C5/.25 D5/.25 C5/.5 D5/.25 E5/.25 C5/.5 E5/.5 D5/1',
    5: 'R/1 E5/.5 E5/1 F#5/.5 E5/.5 D5/1 C5/.5',
    6: 'D5/.25 E5/.25 D5/.5 C5/1.5 D5/.25 E5/.25 D5/.5 E5/1.5',
    7: 'D5/.5 C5/.5 B4/.25 A4/.25 B4/.5 R/.5 C5/1.5 D5/.25 E5/.25 D5/.5',
    8: 'C5/.5 B4/.5 A4/1.5 B4/1 C5/.5 B4/.5 A4/.5',
    9: 'G4/1 C5/.5 C5/.5 B4/.5 C5/.5 D5/.5 B4/.25 C5/.25 B4/.5 C5/.5',
    10: 'B4/.5 A4/.5 A4/1.5 A4/1 A4/1.5',
}
song('kirklar-dagi', KD, [1, 2, 3, 4] * 2 + [5, 6, 7, 8, 9, 10] * 3,
     {1: 'G2', 2: 'E2', 3: 'G2', 4: 'D2', 5: 'A2', 6: 'A2', 7: 'G2', 8: 'A2', 9: 'C2', 10: 'A2'}, 120,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Altın Yüzüğüm Kırıldı (Adıyaman) ----------------
# TRT THM 2460 · Kaynak kişi: Ragıp Binzat · Derleyen/notaya alan: Emin Aldemir · 2/4.
AY2 = {
    1: 'R/.5 C5/.25 D5/.25 E5/.25 E5/.75',
    2: 'E5/.5 E5/.25 D5/.25 D5/.375 E5/.125 E5/.25 D5/.25',
    3: 'D5/.75 D5/.25 D5/.25 D5/.25 D5/.5',
    4: 'R/.5 C5/.25 D5/.25 E5/.5 E5/.5',
    5: 'E5/.25 E5/.5 D5/.25 D5/.375 E5/.125 E5/.25 D5/.25',
    8: 'E5/.5 E5/.5 E5/.25 C5/.75',
    9: 'D5/.5 D5/.25 C5/.25 D5/.5 E5/.5',
    10: 'E5/.25 C5/.25 D5/.5 D5/.25 B4/.25 C5/.5',
    11: 'B4/.25 C5/.25 D5/.5 D5/.25 B4/.25 C5/.5',
    12: 'D5/.25 B4/.25 C5/.25 B4/.25 D5/.25 B4/.25 B4/.25 A4/.25',
    13: 'R/.5 C5/.25 D5/.25 C5/.25 B4/.25 C5/.5',
    14: 'C5/.25 B4/.25 B4/.25 A4/.25 C5/.25 B4/.25 A4/.5',
    15: 'A4/.75 A4/.25 A4/.25 A4/.25 A4/.5',
}
AY2[6] = AY2[3]
AY2[7] = AY2[4]
AY2_KITA = [1, 2, 3, 4, 5, 6] + list(range(7, 16)) * 2
song('altin-yuzugum', AY2, AY2_KITA * 2,
     {1: 'C2', 2: 'G2', 3: 'G2', 4: 'C2', 5: 'G2', 6: 'G2', 7: 'C2', 8: 'C2', 9: 'G2', 10: 'C2', 11: 'G2',
      12: 'G2', 13: 'A2', 14: 'E2', 15: 'A2'}, 100, ['A2', 'E3', 'A3', 'C4', 'E4'])

# ---------------- Allı Yemenim (Gaziantep) ----------------
# TRT THM 94 · Kaynak kişi: yöre ekibi · Derleyen: Nida Tüfekçi · 4/4. Si 2 koma bemol -> si.
AL = {
    1: 'D5/.5 E5/.5 E5/.5 E5/.5 E5/.5 E5/.5 E5/.5 D5/.5',
    2: 'D5/.5 E5/.5 E5/.5 D5/.5 D5/.25 E5/.25 C5/.25 D5/.25 C5/1',
    3: 'E5/.75 D5/.25 D5/.5 C5/.5 B4/.5 A4/.5 B4/1',
    4: 'C5/.5 D5/.5 B4/.5 A4/.5 A4/1.5 R/.5',
    5: 'D5/.5 E5/.5 E5/1 E5/1 E5/.5 D5/.5',
    7: 'E5/.75 D5/.25 D5/.5 C5/.5 B4/.5 A4/.5 A4/.5 B4/.5',
    8: 'C5/.5 D5/.5 C5/.25 D5/.25 B4/.5 A4/1.5 R/.5',
}
song('alli-yemenim', AL, [1, 2, 3, 4] * 2 + [5, 2, 7, 8] * 2 + [1, 2, 3, 4] * 2,
     {1: 'A2', 2: 'C2', 3: 'G2', 4: 'A2', 5: 'A2', 7: 'G2', 8: 'A2'}, 96, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Zeytin Yaprağı Yeşil (Kilis) ----------------
# TRT THM 2618 · Kaynak kişi / derleyen: Nevin Akol · 4/4. Süslemeler sadeleştirildi.
ZY = {
    1: 'D5/.5 D5/.25 C5/.25 Bb4/.25 A4/.25 C5/.5 D5/.25 C5/.25 Bb4/.25 A4/.25 A4/1',
    2: 'D5/.5 D5/.25 C5/.25 Bb4/.5 C5/.5 D5/.25 C5/.25 Bb4/.25 A4/.25 A4/1',
    3: 'R/.5 E5/.25 F5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F5/.5 F5/.25 E5/.25 F5/.25 E5/.25 F5/.25 E5/.25',
    4: 'E5/.5 F5/.25 F#5/.25 G5/.25 E5/.25 E5/.25 D5/.25 D5/.25 E5/.25 E5/.5 E5/.25 D5/.25 D5/.25 C5/.25',
    5: 'R/.5 E5/.25 F5/.25 F5/.25 E5/.25 G5/.25 E5/.25 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.25 E5/.5',
    6: 'C5/.25 D5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 C5/.5 D5/.25 C5/.25 Bb4/.25 A4/.25 A4/1',
}
song('zeytin-yapragi', ZY, [1, 2, 1, 2, 3, 4, 5, 6, 2, 2, 3, 4, 5, 6, 2] * 2,
     {1: 'D2', 2: 'D2', 3: 'C2', 4: 'C2', 5: 'C2', 6: 'D2'}, 84, ['A2', 'E3', 'A3', 'C4', 'E4'])

# ---------------- Sıra Sıra Siniler (Siirt) ----------------
# TRT THM 1665 · Kaynak kişi: yöre ekibi · Derleyen: Nida Tüfekçi · 4/4, ♩=96. Si 3 koma bemol -> si bemol.
SS = {
    1: 'G4/.25 G4/.75 C5/.5 C5/.5 C5/.5 Bb4/.5 C5/1',
    2: 'Bb4/.5 C5/.5 D5/.25 Bb4/.25 C5/.5 Bb4/.5 Bb4/.5 C5/1',
    3: 'Bb4/.5 C5/.5 D5/.25 Bb4/.25 C5/.5 Bb4/.25 C5/.25 Bb4/.25 C5/.25 A4/1',
    5: 'A4/.25 C5/.75 C5/.5 Bb4/.5 Bb4/.25 C5/.25 Bb4/.25 C5/.25 Bb4/.5 A4/.5',
    6: 'A4/3 R/1',
    7: 'G4/.5 G4/.5 C5/.25 Bb4/.25 C5/.5 C5/.5 Bb4/.5 C5/1',
    8: 'Bb4/.5 C5/.5 D5/.25 Bb4/.25 C5/.5 Bb4/.25 C5/.25 Bb4/.5 C5/1',
    11: 'Bb4/.5 C5/.5 D5/.25 Bb4/.25 C5/.5 Bb4/.25 C5/.25 Bb4/.5 A4/1',
    12: 'A4/.5 C5/.5 C5/.5 Bb4/.5 Bb4/.25 A4/.25 Bb4/.25 C5/.25 Bb4/.5 A4/.5',
}
SS[9] = SS[8]
SS_KITA = [1, 2, 3, 5, 6] + [7, 8, 9, 11, 12, 6] * 2
song('sira-sira-siniler', SS, SS_KITA * 2,
     {1: 'C2', 2: 'C2', 3: 'D2', 5: 'G2', 6: 'A2', 7: 'C2', 8: 'G2', 9: 'C2', 11: 'D2', 12: 'G2'}, 96,
     ['A2', 'E3', 'A3', 'C4', 'E4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'guneydogu.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_guneydogu.py. Elle düzenleme.\n')
        f.write('export const GUNEYDOGU_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
