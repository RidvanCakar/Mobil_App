"""
İç Anadolu turnesi türküleri -> src/turku/ic.js
Kaynak: TRT THM repertuvar notaları (anonim; künyeler aşağıda). Ezgi notadan elle aktarıldı,
sol el eşliği bizim basit düzenlememiz. Koma'lı perdeler piyanoda en yakın sese yuvarlandı.
Kullanım: python tools/bolge_ic.py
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




# ---------------- Güvercinim Süt Beyaz (Aksaray) ----------------
# TRT THM 2889 · Ortaköy · Kaynak kişi: Emel Demiryürek · Derleyen: Belkıs Akkale · 4/4.
GV = {
    1: 'D5/.5 E5/.5 E5/.25 F5/.25 E5/.25 F5/.25 C5/.25 D5/.25 C5/.5 D5/.25 D5/.25 E5/.5',
    2: 'D5/.25 D5/.25 D5/.5 C5/.25 D5/.25 C5/.5 Bb4/.25 A4/.25 Bb4/.5 C5/.5 Bb4/.25 A4/.25',
    3: 'Bb4/.5 A4/.25 A4/.25 A4/.25 A4/.25 A4/.5 A4/.5 A4/.25 A4/.25 A4/.25 A4/.25 A4/.5',
    4: 'C5/.25 D5/.25 C5/.25 D5/.25 E5/.5 E5/.5 E5/.5 E5/.5 F5/.25 E5/.25 D5/.5',
    5: 'D5/.5 E5/.5 E5/.25 F5/.25 E5/.25 F5/.25 D5/.5 D5/.5 D5/.5 D5/.25 D5/.25',
    6: 'D5/.25 E5/.25 D5/.5 E5/.25 E5/.25 D5/.5 C5/.25 D5/.25 C5/.5 D5/.5 E5/.5',
    7: 'D5/.25 D5/.25 D5/.5 C5/.5 C5/.5 Bb4/.25 Bb4/.75 C5/.5 Bb4/.25 A4/.25',
}
song('guvercinim', GV, ([1, 2, 3] + [4, 5] * 2 + [6, 7, 3] * 2) * 2,
     {1: 'D2', 2: 'G2', 3: 'A2', 4: 'C2', 5: 'D2', 6: 'C2', 7: 'G2'}, 92, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Çıra Çattım Yanmadı (Çankırı) ----------------
# TRT THM 546 · Çerkeş · Kaynak kişi: yöre ekibi · Derleyen: Muzaffer Sarısözen · 2/4.
CC = {
    1: 'D5/.5 E5/.5 E5/.5 E5/.5',
    2: 'D5/.5 D5/.25 E5/.25 E5/.5 E5/.5',
    3: 'D5/.5 D5/.25 E5/.25 E5/.5 D5/.5',
    4: 'D5/.25 C5/.25 D5/.25 E5/.25 D5/.25 E5/.25 C5/.5',
    5: 'B4/.5 R/.5 B4/.5 C5/.5',
    6: 'D5/.5 D5/.25 E5/.25 D5/.25 E5/.25 C5/.5',
    9: 'B4/.5 R/.5 R/1',
}
CC_KITA = [1, 2, 3, 4, 5, 6, 5, 6, 9, 1, 2, 3, 4, 5, 6, 5, 6, 5, 6, 9]
song('cira-cattim', CC, CC_KITA * 3,
     {1: 'G2', 2: 'G2', 3: 'G2', 4: 'G2', 5: 'G2', 6: 'A2', 9: 'G2'}, 116, ['G2', 'D3', 'G3', 'D4'])

# ---------------- Avdan Dağı Karlı Buzlu (Karaman) ----------------
# TRT THM 1176 · Taşkale · Kaynak kişi: Meryem Tekin · Derleyen: Ahmet Tekin, Mehmet Uğuz · 4/4, Hicaz.
AD = {
    1: 'G4/.5 G4/.25 G4/.25 A4/.5 Bb4/.25 Bb4/.25 C#5/.5 C#5/.25 C#5/.25 Bb4/.5 Bb4/.25 A4/.25',
    2: 'G4/.5 G4/.25 G4/.25 Bb4/.5 Bb4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25',
    5: 'C#5/.5 D5/.5 E5/.5 E5/.25 E5/.25 E5/.5 E5/.25 E5/.25 E5/.5 E5/.5',
    6: 'E5/.5 F5/.5 F5/.5 E5/.25 D5/.25 D5/.5 D5/.5 D5/.25 C#5/.25 D5/.5',
    7: 'C#5/.5 D5/.5 D5/1 E5/.5 F5/.5 E5/.5 D5/.5',
    8: 'D5/.5 C#5/.5 Bb4/.5 A4/.5 Bb4/.5 C#5/.5 Bb4/.25 A4/.25 Bb4/.5',
    9: 'A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25',
}
song('avdan-dagi', AD, ([1, 2, 1, 2] + [5, 6, 7, 8, 9, 7, 8, 9] * 2) * 2,
     {1: 'G2', 2: 'A2', 5: 'A2', 6: 'D2', 7: 'D2', 8: 'G2', 9: 'A2'}, 112, ['A2', 'E3', 'A3', 'C#4', 'E4'])

# ---------------- Erkilet Güzeli (Kayseri) ----------------
# TRT THM 3170 · Kaynak kişi: yöre ekibi · Derleyen: TRT Ankara Radyosu · Notaya alan: Saadettin Gürhan · 2/4.
EK = {
    1: 'D5/.375 C#5/.125 D5/.25 E5/.25 D5/.25 C#5/.25 Bb4/.5',
    2: 'C#5/.75 D5/.25 C#5/.25 Bb4/.25 A4/.5',
    7: 'E5/.5 E5/.25 D5/.25 E5/.25 C#5/.25 D5/.25 Bb4/.25',
    8: 'C#5/.25 D5/.25 C#5/.25 D5/.25 Bb4/.25 A4/.25 A4/.5',
    9: 'R/.5 F#5/.25 G5/.25 A5/.5 A5/.5',
    10: 'A5/.25 A5/.75 A5/.5 A5/.25 F#5/.25',
    11: 'G5/.25 G5/.75 F5/.25 E5/.25 D5/.5',
    12: 'G5/.5 F5/.25 E5/.25 E5/.25 D5/.25 D5/.25 C#5/.25',
    13: 'D5/.5 E5/.5 F#5/.5 A5/.5',
    15: 'D5/.75 G5/.25 F#5/.25 G5/.25 A5/.5',
    17: 'A5/.5 A5/.5 A5/.5 A5/.25 F#5/.25',
    19: 'R/.5 E5/.25 F5/.25 E5/.25 D5/.25 C#5/.25 Bb4/.25',
    20: 'A4/.25 G4/.25 A4/.25 Bb4/.25 C#5/.25 D5/.25 Bb4/.25 A4/.25',
}
EK_SAZ = [1, 2, 1, 2, 1, 2, 7, 8]
EK_SOZ = [9, 10, 11, 12, 13, 12, 15, 9, 17, 11, 19, 20]
song('erkilet-guzeli', EK, (EK_SAZ + EK_SOZ) * 2 + [1, 2, 7, 8],
     {1: 'D2', 2: 'A2', 7: 'G2', 8: 'A2', 9: 'D2', 10: 'D2', 11: 'G2', 12: 'A2', 13: 'D2', 15: 'G2',
      17: 'D2', 19: 'A2', 20: 'A2'}, 84, ['A2', 'E3', 'A3', 'C#4', 'E4'])

# ---------------- Allı Turnam (Kırıkkale) ----------------
# TRT THM 944 · Keskin · Kaynak kişi: Salman Çoker, Hacı Taşan · Derleyen: Muzaffer Sarısözen · 2/4.
# Si 3 koma bemol -> si bemol.
AT = {
    1: 'R/.5 F#5/.25 G5/.25 A5/.5 C6/.125 Bb5/.125 A5/.25',
    2: 'A5/.25 A5/.25 Bb5/.375 A5/.125 A5/.5 A5/.5',
    3: 'A5/.25 A5/.25 C6/.25 Bb5/.25 A5/.5 R/.5',
    4: 'A5/.5 G5/.25 F#5/.25 G5/.25 F#5/.25 G5/.5',
    6: 'A5/.375 G5/.125 A5/.25 F#5/.25 G5/.25 E5/.25 E5/.25 D5/.25',
    7: 'C5/.25 D5/.25 F5/.25 E5/.25 D5/1',
    8: 'D5/.5 D5/.25 C5/.25 D5/.375 C5/.125 Bb4/.5',
    9: 'C5/.25 Bb4/.25 C5/.25 D5/.25 D5/.375 Bb4/.125 A4/.5',
    10: 'A4/.5 C5/.25 Bb4/.25 A4/.25 Bb4/.25 C5/.375 Bb4/.125',
    11: 'Bb4/.375 A4/.125 A4/.25 A4/.25 A4/1',
    12: 'A4/.5 A4/.25 A4/.25 A4/.5 A4/.5',
    13: 'C5/.25 Bb4/.25 C5/.25 D5/.25 D5/.375 C5/.125 Bb4/.5',
}
AT[5] = AT[1]
AT_KITA = [1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7, 5, 6, 7, 8, 9, 10, 11, 12, 13, 9, 10, 11, 12]
song('alli-turnam', AT, AT_KITA * 2,
     {1: 'D2', 2: 'D2', 3: 'D2', 4: 'G2', 5: 'D2', 6: 'G2', 7: 'G2', 8: 'G2', 9: 'A2', 10: 'A2',
      11: 'A2', 12: 'A2', 13: 'G2'}, 88, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Kırşehir'in Gülleri (Kırşehir) ----------------
# TRT THM 630 · Kaynak kişi: Şemsi Yastıman · Derleyen: Muzaffer Sarısözen · 2/4 (güzelleme).
# Serbest (ölçüsüz) bölüm piyanoya alınmadı; ölçülü saz ve söz bölümleri çalınır. Si 2 koma bemol -> si.
KG = {
    1: 'C5/.25 C5/.125 C5/.125 C5/.25 D5/.25 B4/.5 B4/.25 A4/.25',
    2: 'G4/.5 A4/.25 A4/.25 A4/.5 A4/.25 A4/.25',
    3: 'A4/.25 D5/.25 C5/.25 D5/.25 C5/.75 A4/.25',
    4: 'G4/.5 A4/.25 A4/.25 A4/.5 D5/.5',
    6: 'G4/.5 A4/.25 A4/.25 A4/.5 A4/.5',
    7: 'C5/.25 D5/.25 E5/.25 D5/.25 E5/.5 D5/.25 D5/.25',
    8: 'D5/.5 F#5/.125 G5/.125 F#5/.25 E5/.5 D5/.25 D5/.25',
    10: 'F#5/.25 G5/.25 A5/.5 E5/.5 R/.5',
    11: 'E5/.25 G5/.25 F#5/.25 G5/.25 A5/.5 A5/.5',
    12: 'A5/.5 A5/.5 G5/.25 F#5/.25 E5/.25 D5/.25',
    13: 'D5/.25 E5/.25 D5/.25 C5/.25 D5/.5 C5/.5',
    14: 'R/.5 B4/.25 C5/.25 D5/.5 D5/.5',
    15: 'D5/.5 C5/.25 B4/.25 C5/.25 B4/.25 C5/.25 A4/.25',
    17: 'D5/.5 D5/.25 B4/.25 C5/.25 B4/.25 C5/.25 A4/.25',
    18: 'C5/.5 C5/.25 B4/.25 B4/.25 A4/.75',
    19: 'A4/1.5 R/.5',
}
KG_KITA = [1, 2, 1, 2, 3, 4, 1, 6] + [7, 8, 7, 8, 7, 10] + [11, 12, 13, 14, 15, 14, 17, 18, 19]
song('kirsehirin-gulleri', KG, KG_KITA * 2,
     {1: 'A2', 2: 'A2', 3: 'D2', 4: 'A2', 6: 'A2', 7: 'C2', 8: 'D2', 10: 'D2', 11: 'C2', 12: 'D2', 13: 'G2',
      14: 'G2', 15: 'A2', 17: 'G2', 18: 'A2', 19: 'A2'}, 96, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Çek Deveci (Konya) ----------------
# TRT THM 4447 · Karapınar · Kaynak kişi: İbrahim Çetin, Rıfat Börekçi · Derleyen: Ankara Devlet Konservatuvarı · 2/4, ♩=66.
# Si koma bemol -> si; yazılı bemol si bemol.
CD = {
    1: 'C5/.375 B4/.125 C5/.25 D5/.25 E5/.25 F#5/.25 E5/.25 D5/.25',
    2: 'D5/.25 F#5/.125 F#5/.125 F#5/.25 F#5/.25 F#5/.25 G5/.25 E5/.25 D5/.25',
    3: 'D5/.25 A5/.125 A5/.125 A5/.25 G5/.25 F#5/.25 E5/.25 D5/.25 C5/.25',
    4: 'D5/.375 E5/.125 F#5/.25 G5/.25 F#5/.25 E5/.25 D5/.5',
    8: 'D5/.25 E5/.25 F#5/.25 G5/.25 A5/.25 G5/.25 A5/.5',
    9: 'A5/.25 A5/.125 A5/.125 A5/.25 A5/.25 A5/.25 G5/.25 A5/.5',
    11: 'F#5/.25 G5/.25 A5/.5 A5/1',
    12: 'A5/.375 C6/.125 Bb5/.125 C6/.125 A5/.25 A5/1',
    13: 'F#5/.25 G5/.25 A5/.5 G5/.5 G5/.25 F#5/.25',
    14: 'E5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F#5/.25 E5/.25 D5/.25',
    15: 'R/.5 C6/.25 C6/.25 C6/.25 D6/.125 Bb5/.125 A5/.25 G5/.25',
    16: 'F#5/.375 E5/.125 D5/.375 E5/.125 E5/.25 D5/.25 C5/.5',
}
CD_KITA = [1, 2, 3, 4, 1, 2, 3, 8, 9] + [11, 12, 13, 14, 15, 16] * 2
song('cek-deveci', CD, CD_KITA * 2,
     {1: 'A2', 2: 'D2', 3: 'D2', 4: 'D2', 8: 'D2', 9: 'D2', 11: 'D2', 12: 'D2', 13: 'C2', 14: 'C2', 15: 'C2',
      16: 'A2'}, 72, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Bahçaya Biber Ektim (Nevşehir) ----------------
# TRT THM 155 · Hacıbektaş/İlicek · Kaynak kişi: Selvet Aslan · Derleyen: Mine Yalçın · Notaya alan: Yücel Paşmakçı · 4/4.
BB = {
    1: 'R/.5 E5/.25 E5/.25 E5/.25 E5/.75 E5/.25 E5/.75 E5/.5 E5/.5',
    2: 'E5/.5 F5/.25 G5/.25 G5/.25 F5/.25 E5/.25 D5/.25 E5/.25 D5/.25 C5/.25 D5/.25 C5/.5 R/.5',
    3: 'E5/.5 E5/.25 D5/.25 E5/.25 D5/.25 E5/.25 D5/.25 D5/.25 C5/.25 D5/.25 C5/.25 C5/.5 C5/.25 Bb4/.25',
    4: 'Bb4/.25 Bb4/.25 C5/.25 D5/.25 C5/.25 Bb4/.25 Bb4/.25 Bb4/.25 A4/.25 A4/.75 A4/1',
    5: 'C5/.5 C5/.25 D5/.25 D5/.5 D5/.5 D5/.25 C5/.25 D5/.25 C5/.25 C5/.5 C5/.25 Bb4/.25',
    7: 'R/.5 F#5/.25 G5/.25 G5/.5 G5/.5 F#5/.25 G5/.25 G5/.5 E5/.5 E5/.5',
}
song('bahcaya-biber', BB, [1, 2, 3, 4, 5, 4, 7, 2, 3, 4, 5, 4] * 2,
     {1: 'C2', 2: 'C2', 3: 'C2', 4: 'D2', 5: 'F2', 7: 'C2'}, 100, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Dama Bulgur Sererler (Niğde) ----------------
# TRT THM 201 · Kaynak kişi: Remzi Göksel · Derleyen: Nida Tüfekçi · 4/4. Si 2 koma bemol -> si.
DB = {
    1: 'R/1 F#4/.5 G4/.5 A4/.5 A4/.5 A4/.5 G4/.5',
    2: 'C5/.5 C5/.25 D5/.25 B4/.5 A4/.5 A4/1.5 R/.5',
    3: 'F#4/.5 G4/.5 F#4/.5 G4/.5 A4/1 A4/.5 G4/.5',
    4: 'B4/.5 C5/.25 D5/.25 B4/.5 A4/.5 A4/2',
    5: 'D5/.5 E5/.5 E5/.5 E5/.5 E5/1 E5/.5 D5/.5',
    6: 'D5/.5 D5/.25 C5/.25 E5/.5 D5/.5 D5/2',
    7: 'R/1 D5/.75 E5/.25 E5/.5 E5/1 D5/.5',
    8: 'G5/.25 F5/.25 G5/.25 F5/.25 G5/1 E5/.5 D5/.5 D5/.375 E5/.125 D5/.25 E5/.25',
    9: 'C5/.25 B4/.25 C5/.5 D5/.25 E5/.25 D5/.5 E5/.25 E5/.25 D5/.5 B4/.5 B4/.5',
    10: 'D5/.25 C5/.25 C5/.25 C5/.25 C5/.25 D5/.25 C5/.25 D5/.25 C5/.5 B4/.5 A4/1',
    11: 'E5/1 E5/.5 D5/.5 D5/.75 B4/.25 C5/.75 B4/.25',
    12: 'B4/.75 A4/.25 A4/1 A4/1.5 R/.5',
    13: 'R/1 D5/.5 E5/.5 E5/1 E5/.5 D5/.5',
}
DB_A = [1, 2, 3, 4]
song('dama-bulgur', DB, DB_A + [5, 6] + DB_A + [7, 8, 9, 10, 11, 12] + DB_A + [13, 6] + DB_A,
     {1: 'D2', 2: 'A2', 3: 'D2', 4: 'A2', 5: 'C2', 6: 'G2', 7: 'G2', 8: 'C2', 9: 'G2', 10: 'A2', 11: 'C2',
      12: 'A2', 13: 'C2'}, 104, ['A2', 'E3', 'A3', 'E4'])

# ---------------- Yozgat Pınarında Yudum Elimi (Yozgat) ----------------
# TRT THM 136 · Kaynak kişi: Hediye Hanım · Notaya alan: Murat Akyol · 4/4. Si 2 koma bemol -> si.
YP = {
    1: 'C5/.5 D5/.125 D5/.125 D5/.125 D5/.125 C5/.375 D5/.125 B4/.125 A4/.125 B4/.25 C5/.375 D5/.125 B4/.125 A4/.125 G4/.25 A4/.5 A4/.5',
    3: 'E5/.125 F5/.125 G5/.25 F5/.125 E5/.125 D5/.25 C5/.375 D5/.125 B4/.125 A4/.125 B4/.25 C5/.375 D5/.125 B4/.125 A4/.125 G4/.25 A4/1',
    4: 'D5/1 D5/1 G5/.5 F#5/.5 G5/.5 E5/.5',
    5: 'E5/.25 D5/.125 E5/.125 D5/.25 C5/.25 D5/.25 C5/.25 D5/.5 D5/.25 C5/.25 C5/.25 B4/.25 C5/.25 B4/.25 B4/.25 A4/.25',
    6: 'A4/1 A4/1 G5/.5 A5/.5 G5/.5 F5/.25 E5/.25',
    7: 'D5/.25 C5/.25 D5/.5 D5/1 D5/.375 C5/.125 D5/.5 C5/.25 B4/.25 B4/.25 A4/.25',
    8: 'A4/1 D5/.25 D5/.25 C5/.25 B4/.125 A4/.125 B4/.5 C5/.25 D5/.25 C5/.25 B4/.25 B4/.25 A4/.25',
    9: 'A4/4',
}
song('yozgat-pinari', YP, [1, 1, 3, 4, 5, 6, 7, 8, 9] * 3,
     {1: 'A2', 3: 'A2', 4: 'G2', 5: 'C2', 6: 'A2', 7: 'G2', 8: 'A2', 9: 'A2'}, 84, ['A2', 'E3', 'A3', 'E4'])


if __name__ == '__main__':
    for k, d in SONGS.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turku', 'ic.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/bolge_ic.py. Elle düzenleme.\n')
        f.write('export const IC_DATA = ' + json.dumps(SONGS, separators=(',', ':')) + ';\n')
