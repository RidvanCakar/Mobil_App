"""
Akdeniz turnesi türküleri -> src/turku/akdeniz.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_akdeniz.py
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










# ---------------- Ben de Gittim Bir Geyiğin Avına (Adana) ----------------
# TRT THM 866 · Kaynak kişi: Aziz Şenses · Derleyen: Ahmet Yamacı · 2/4. Si 3 koma bemol -> si bemol.
GA = {
    1: 'R/.5 F#5/.25 G5/.25 A5/.5 A5/.5',
    2: 'A5/.5 A5/.5 A5/.5 G5/.5',
    3: 'A5/.25 C6/.25 Bb5/.25 A5/.25 G5/.25 F#5/.25 E5/.25 G5/.25',
    4: 'F#5/.25 E5/.25 F#5/.25 G5/.25 F#5/.25 E5/.25 D5/.5',
    5: 'R/.5 A5/.375 G5/.125 G5/.25 F#5/.25 F#5/.25 E5/.25',
    6: 'E5/.5 E5/.25 D5/.25 Eb5/.25 D5/.25 C5/.5',
    7: 'D5/1 G5/.25 F#5/.25 E5/.25 D5/.25',
    8: 'C5/.25 Bb4/.25 C5/.25 D5/.25 Bb4/.5 A4/.5',
    9: 'C5/.375 Bb4/.125 D5/.25 Bb4/.25 A4/1',
    10: 'A4/2',
    11: 'R/.5 D5/.25 E5/.25 E5/.5 E5/.5',
}
GA_SOZ = [5, 6, 7, 8, 9, 10, 11, 6, 7, 8, 9, 10]
song('geyigin-avina', GA, [1, 2, 3, 4] * 2 + GA_SOZ * 2 + [1, 2, 3, 4],
     {1: 'D2', 2: 'D2', 3: 'C2', 4: 'D2', 5: 'C2', 6: 'C2', 7: 'G2', 8: 'G2', 9: 'D2', 10: 'A2', 11: 'C2'}, 72,
     ['A2', 'E3', 'A3', 'E4'])

# ---------------- Antalya'nın Mor Üzümü (Antalya) ----------------
# TRT THM 1396 · Akseki · Kaynak kişi: Hüseyin ve Nimet Balkan · Derleyen: Neriman Altındağ Tüfekçi · 9/8 (sekizlik=220).
MU = {
    1: 'G5/1 G5/1 G5/.5 F#5/.5 G5/1 G5/.5',
    2: 'G5/1 G5/.5 F#5/.5 G5/.5 F#5/.5 G5/1 F#5/.5',
    3: 'G5/.5 G5/1.5 G5/.5 F#5/.5 G5/1 F#5/.5',
    4: 'G5/.5 F#5/.5 G5/.5 F#5/.5 G5/.5 E5/.5 E5/1 D5/.5',
    5: 'G5/.5 F5/.5 G5/.5 E5/.5 E5/1 E5/1.5',
    6: 'E5/1 E5/1 E5/1 E5/1.5',
    7: 'D5/.5 E5/1.5 E5/1 E5/1.5',
    8: 'E5/1 E5/1 E5/1 E5/1 D5/.5',
    9: 'E5/.5 D5/.5 D5/1 D5/.5 C5/.5 D5/.5 E5/.5 C5/.5',
    10: 'D5/1 D5/.5 C5/.5 C5/.5 Bb4/.5 C5/.5 D5/.5 Bb4/.5',
    11: 'Bb4/.5 A4/1.5 A4/1 A4/1.5',
    12: 'E5/1 E5/.5 D5/.5 D5/.5 C5/.5 D5/.5 E5/.5 C5/.5',
}
song('mor-uzumu', MU, list(range(1, 13)) * 2 + [10, 11],
     {1: 'C2', 2: 'C2', 3: 'C2', 4: 'C2', 5: 'C2', 6: 'A2', 7: 'A2', 8: 'A2', 9: 'G2', 10: 'G2', 11: 'D2', 12: 'A2'},
     110, ['D2', 'A2', 'D3', 'A3'])

# ---------------- Armut Dalda Esniyor (Burdur) ----------------
# TRT THM 434 · Tefenni · Kaynak kişi: Ahmet Yamacı · Derleyen: Muzaffer Sarısözen · 9/8. Si 2 koma bemol -> si.
AD = {
    1: 'A4/1 D5/.5 C5/.5 D5/1 C5/1 B4/.5',
    2: 'B4/1 A4/1 G4/1 D5/1.5',
    3: 'D5/1 D5/.5 C5/.5 D5/1 C5/1 B4/.5',
    4: 'B4/1 A4/1 A4/1 A4/1 R/.5',
}
song('armut-dalda', AD, [1, 2, 3, 4] * 6, {1: 'D2', 2: 'G2', 3: 'D2', 4: 'A2'}, 92, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Al Mendili (Hatay) ----------------
# TRT THM 475 · Antakya/Şenköy · Kaynak kişi: yöre ekibi · Derleyen: Muzaffer Sarısözen · 4/4 (halay).
# Si 2 koma bemol -> si; süsleme notaları alınmadı.
AM = {
    1: 'D5/.5 D5/.25 B4/.25 C5/.5 C5/.25 B4/.25 D5/.5 D5/.25 B4/.25 C5/.75 B4/.25',
    2: 'D5/.5 D5/.25 B4/.25 C5/.25 B4/.25 B4/.5 B4/.25 A4/.25 A4/.5 A4/1',
}
song('al-mendili', AM, [1, 2] * 10, {1: 'G2', 2: 'A2'}, 84, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Ayva Dibi Serin Olur (Isparta) ----------------
# TRT THM 508 · Eğirdir · Kaynak kişi: yöre ekibi · Derleyen: Muzaffer Sarısözen · 9/8.
AYV = {
    1: 'E5/.5 D5/.5 C#5/.5 Bb4/.5 A4/1 E5/.5 D5/.5 E5/.5',
    2: 'C#5/.5 Bb4/.5 Bb4/.5 A4/.5 A4/1 A4/.5 A4/.5 A4/.5',
    3: 'C#5/.5 D5/.5 E5/.5 E5/.5 E5/1 E5/1 R/.5',
    4: 'E5/1.5 E5/.5 E5/1 G5/.5 F5/.5 E5/.5',
    5: 'F5/.75 E5/.25 D5/.5 C#5/.5 D5/1 D5/.5 D5/.5 D5/.5',
    6: 'E5/1.5 E5/.5 E5/1 F5/.5 E5/.5 D5/.5',
    7: 'C#5/.5 D5/.5 E5/1 E5/1 E5/1 R/.5',
    8: 'E5/1 E5/1 E5/1 F5/.5 E5/.5 D5/.5',
    10: 'F5/.75 E5/.25 D5/.5 C#5/.5 D5/.5 E5/.5 F#5/.5 G5/.5 F5/.5',
    11: 'F5/.75 E5/.25 D5/.25 C#5/.25 Bb4/.5 A4/.5 E5/1 D5/1',
    12: 'D5/.25 C#5/.25 Bb4/.25 C5/.25 Bb4/.25 A4/.75 A4/1 A4/1 R/.5',
}
song('ayva-dibi', AYV, [1, 2, 1, 2] + [3, 4, 5, 3, 6, 5, 7, 8, 5, 7, 8, 10, 11, 12] + [1, 2] + [7, 8, 10, 11, 12],
     {1: 'A2', 2: 'A2', 3: 'A2', 4: 'C2', 5: 'D2', 6: 'C2', 7: 'A2', 8: 'C2', 10: 'D2', 11: 'G2', 12: 'A2'}, 104,
     ['D2', 'A2', 'D3', 'A3'])

# ---------------- Ak Devem Düzden Gelir (Mersin) ----------------
# TRT THM 910 · Silifke/Anamur · Kaynak kişi: Cevdet Türkay · Derleyen: Ahmet Yamacı · 4/4.
DV = {
    1: 'R/1 G4/.5 C5/.5 C5/1 C5/1',
    2: 'F5/.25 E5/.25 F5/.25 G5/.25 F5/.5 E5/.5 D5/1 A5/1',
    3: 'F5/.25 E5/.25 F5/.25 A5/.25 G5/.5 F5/.5 E5/1 G5/1',
    4: 'F5/.25 E5/.25 F5/.25 G5/.25 F5/.5 E5/.5 D5/1 E5/1',
    5: 'C5/.5 D5/.5 D5/.5 C5/.5 E5/1 D5/.25 E5/.25 D5/.25 C5/.25',
    6: 'C5/4',
}
song('ak-devem', DV, [1, 2, 3, 4, 5, 6] * 4,
     {1: 'C2', 2: 'D2', 3: 'C2', 4: 'D2', 5: 'G2', 6: 'C2'}, 88, ['C2', 'G2', 'C3', 'E3', 'G3'])

# ---------------- Maraş Üç Ayağı (Osmaniye) ----------------
# TRT THM 580 · Kaynak kişi: Metin Küpeli (zurna), Dörtyollu Ali (davul) · Notaya alan: Semih Esin · 4/4, ♩=82.
# Zurna süslemeleri (otuzikilikler) on altılık ana seslere indirildi. Si 2 koma bemol -> si.
UA = {
    1: 'G4/.25 C5/.25 B4/.25 A4/.25 B4/.25 A4/.25 G4/.25 A4/.25 B4/.25 C5/.25 C5/.25 B4/.25 B4/.25 A4/.25 A4/.5',
    2: 'B4/.25 C5/.25 B4/.25 A4/.25 B4/.25 C5/.25 D5/.25 E5/.25 C5/.25 D5/.25 B4/.25 A4/.25 B4/.25 C5/.25 B4/.25 A4/.25',
    3: 'B4/.25 C5/.25 D5/.25 E5/.25 D5/.25 F5/.25 E5/.25 D5/.25 E5/.25 C5/.25 B4/.25 A4/.25 B4/.25 C5/.25 B4/.25 A4/.25',
    4: 'G4/.25 C5/.25 C5/.25 B4/.25 A4/.5 B4/.25 A4/.25 G4/.25 A4/.25 B4/.25 C5/.25 B4/.25 A4/.25 A4/.5',
    5: 'E5/.25 F#5/.25 G5/.25 G5/.25 F5/.25 E5/.25 D5/.25 E5/.25 E5/.25 D5/.25 F5/.25 G5/.25 A5/.25 Bb5/.25 A5/.25 A5/.25',
    6: 'E5/.25 F#5/.25 G5/.25 A5/.25 G5/.25 F5/.25 E5/.25 D5/.25 E5/.25 C5/.25 D5/.25 B4/.25 C5/.25 B4/.25 A4/.5',
}
song('maras-uc-ayagi', UA, [1, 2, 3, 4] * 2 + [5, 6, 5, 6] + [1, 2, 3, 4] + [5, 6],
     {1: 'A2', 2: 'A2', 3: 'D2', 4: 'A2', 5: 'C2', 6: 'A2'}, 72, ['A2', 'E3', 'A3', 'E4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'akdeniz.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_akdeniz.py. Elle düzenleme.\n')
        f.write('export const AKDENIZ_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
