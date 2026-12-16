"""
Türküleri nota yazısından oyun verisine çevirir -> src/turkuData.js
Ezgi: kaynak notadan elle aktarıldı. Sol el eşliği: basit akor/beşli eşlik (bizim düzenlememiz).
Süreler vuruş (dörtlük) cinsinden: 0.25 = onaltılık, 0.5 = sekizlik, 0.75 = noktalı sekizlik, 1 = dörtlük, 2 = ikilik.
Kullanım: python tools/turkuler.py
"""
import json, os

NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
FLAT = {'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#'}


def midi(n):
    p, o = n[:-1], int(n[-1])
    p = FLAT.get(p, p)
    return NAMES.index(p) + (o + 1) * 12


def bar(tokens):
    """'D5/.25 Eb5/.25 R/1' -> [(midi|None, dur)]"""
    out = []
    for t in tokens.split():
        n, d = t.split('/')
        out.append((None if n == 'R' else midi(n), float(d)))
    return out


def build(bars, chords, meter, lh, tile_beat, bpm, ending):
    notes, t = [], 0.0
    for b, ch in zip(bars, chords):
        start = t
        for m, d in b:
            if m is not None:
                notes.append(dict(t=t, d=d, m=m, v=0.78))
            t += d
        assert abs(t - start - meter) < 1e-6, f'ölçü süresi hatalı: {t - start} != {meter} ({b})'
        lh(notes, start, ch)
    for m in ending:  # son akor
        notes.append(dict(t=t, d=3, m=midi(m), v=0.6))
    end = t + 3
    notes.sort(key=lambda n: (n['t'], -n['m']))
    onsets = sorted({round(n['t'], 3) for n in notes})
    starts = []
    for o in onsets:
        if not starts or o >= starts[-1] + tile_beat - 1e-3:
            starts.append(o)
    tiles = []
    for i, s in enumerate(starts):
        nxt = starts[i + 1] if i + 1 < len(starts) else max(end, s + tile_beat)
        chunk = [n for n in notes if s - 1e-3 <= n['t'] < nxt - 1e-3]
        at = [n for n in chunk if abs(n['t'] - s) < 1e-3]
        downbeat = abs(s / meter - round(s / meter)) < 1e-3
        accent = 1 if downbeat and len(at) >= 2 else 0
        tiles.append([round(s, 3), round(nxt - s, 3), accent,
                      [[n['m'], round(n['t'] - s, 3), round(n['d'], 3), round(n['v'], 2)] for n in chunk]])
    return dict(bpm=bpm, tileBeat=tile_beat, tiles=tiles)


# ---------------- Üsküdar'a Gider İken (Kâtibim) ----------------
# Kaynak nota: 2/4, ♩=80, Sol minör (si♭, mi♭). Ara nağme: 1-2-3-4, 1-2-5-6 (1. ve 2. bitiş), sonra şarkı (7-38).
U = {
    1: 'D5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 Bb4/.25 C5/.25',
    2: 'D5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 G4/.5',
    4: 'D5/.75 D5/.25 D5/.5 D5/.5',
    5: 'A4/.25 C5/.25 Bb4/.25 A4/.25 A4/.25 G4/.25 G4/.25 F#4/.25',
    6: 'G4/.75 G4/.25 G4/.5 G4/.5',
    7: 'G4/.75 D5/.25 D5/.5 D5/.5',
    8: 'Eb5/.25 D5/.25 Eb5/.25 F5/.25 D5/.5 D5/.5',
    9: 'C5/.5 C5/.25 C5/.25 Bb4/.5 C5/.5',
    10: 'D5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 A4/.25 G4/.5',
    14: 'D5/.25 Eb5/.25 D5/.25 C5/.25 Bb4/.25 C5/.25 D5/.5',
    15: 'G4/.75 A4/.25 Bb4/.5 C5/.5',
    17: 'A4/.25 C5/.25 Bb4/.25 A4/.25 A4/.25 G4/.25 G4/.25 F#4/.25',
    18: 'A4/2',
    22: 'G4/.75 D5/.25 C#5/.5 D5/.5',
    33: 'A4/.25 C5/.25 Bb4/.25 A4/.25 A4/.25 G4/.25 F#4/.25 G4/.25',
}
U[3] = U[1]; U[16] = U[10]
U_ORDER = [1, 2, 3, 4, 1, 2, 5, 6,
           7, 8, 9, 10, 7, 8, 9, 14,
           15, 16, 17, 18, 15, 16, 17, 22,
           7, 8, 9, 10, 7, 8, 9, 14,
           15, 16, 33, 18, 15, 16, 17, 6]
U_CHORD = {1: 'Gm', 2: 'Gm', 3: 'Gm', 4: 'D', 5: 'D', 6: 'Gm', 7: 'Gm', 8: 'Bb', 9: 'F', 10: 'Gm', 14: 'Gm',
           15: 'Gm', 16: 'Gm', 17: 'D', 18: 'D', 22: 'D', 33: 'D'}
U_CHORDS = {'Gm': ('G2', ['G3', 'Bb3', 'D4']), 'D': ('D2', ['F#3', 'A3', 'D4']),
            'Bb': ('Bb1', ['F3', 'Bb3', 'D4']), 'F': ('F2', ['F3', 'A3', 'C4'])}


def lh_24(notes, s, ch):
    root, tri = U_CHORDS[ch]
    notes.append(dict(t=s, d=1, m=midi(root), v=0.5))
    for x in tri:
        notes.append(dict(t=s + 1, d=0.9, m=midi(x), v=0.34))


# ---------------- Çanakkale İçinde ----------------
# Kaynak nota: 4/4, Kastamonu, Hüseyni. Si (2 koma bemol) ve Fa (3 koma diyez) piyanoda en yakın sese yuvarlandı: Si, Fa#.
# Yapı: 1-4 iki kez, 5-10 iki kez.
C = {
    1: 'R/1 G4/.5 A4/.5 A4/1 A4/1',
    2: 'G5/1 F#5/.5 G5/.5 E5/1 E5/.5 D5/.5',
    3: 'E5/1 E5/.5 F#5/.5 G5/.5 E5/.5 E5/.5 D5/.5',
    4: 'D5/1 D5/.5 D5/.5 D5/.5 D5/.5 D5/1',
    5: 'R/1 E5/.5 E5/.5 E5/1 E5/.5 D5/.5',
    6: 'D5/1 Eb5/.5 D5/.5 C5/.5 B4/.5 C5/1',
    7: 'B4/.5 C5/.5 D5/1 Eb5/.5 D5/.5 C5/.5 B4/.5',
    8: 'A4/1 A4/.5 G4/.5 B4/.5 C5/.5 D5/.5 E5/.5',
    9: 'C5/1 C5/.5 B4/.5 B4/.5 A4/.5 A4/1',
    10: 'A4/1 A4/.5 A4/.5 A4/.5 A4/.5 A4/1',
}
C_ORDER = [1, 2, 3, 4, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 5, 6, 7, 8, 9, 10]
C_ROOT = {1: 'A2', 2: 'E2', 3: 'E2', 4: 'D2', 5: 'A2', 6: 'C2', 7: 'G2', 8: 'A2', 9: 'A2', 10: 'A2'}


def lh_44(notes, s, root):
    r = midi(root)
    # Makam havasını bozmamak için üçlü yok: kök + beşli (boş beşli)
    notes.append(dict(t=s, d=2, m=r, v=0.5))
    notes.append(dict(t=s, d=2, m=r + 7, v=0.36))
    notes.append(dict(t=s + 2, d=2, m=r + 12, v=0.36))
    notes.append(dict(t=s + 2, d=2, m=r + 19, v=0.3))


if __name__ == '__main__':
    data = {
        'uskudar': build([bar(U[i]) for i in U_ORDER], [U_CHORD[i] for i in U_ORDER], 2, lh_24, 0.5, 80,
                         ['G2', 'G3', 'Bb3', 'D4', 'G4']),
        'canakkale': build([bar(C[i]) for i in C_ORDER], [C_ROOT[i] for i in C_ORDER], 4, lh_44, 0.5, 76,
                           ['A2', 'E3', 'A3', 'E4', 'A4']),
    }
    for k, d in data.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turkuData.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/turkuler.py. Elle düzenleme.\n')
        f.write('export const TURKU_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
