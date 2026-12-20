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
    return dict(bpm=bpm, tileBeat=tile_beat, meter=meter, tiles=tiles)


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


def lh_108(notes, s, root):
    """10/8 aksak: 2+3 + 2+3 sekizlik. Kök + boş beşli."""
    r = midi(root)
    for off, d, m, v in [(0, 1, r, 0.5), (1, 1.5, r + 7, 0.34), (2.5, 1, r + 12, 0.42), (3.5, 1.5, r + 7, 0.32)]:
        notes.append(dict(t=s + off, d=d, m=m, v=v))


# ---------------- Sarı Gelin ----------------
# Kaynak nota: 10/8 (2+3+2+3), Erzurum. Kısaltılmış form: 1-7, 8-11 + 2. bitiş, 14-19 + 2. bitiş.
SG = {
    1: 'R/1 B4/.5 C5/1 D5/1 D5/1.5',
    2: 'D5/1 D5/.5 C5/1 D5/.5 C5/.5 D5/.5 E5/1',
    3: 'R/1 C5/.5 D5/1 E5/1 E5/1.5',
    4: 'E5/1 F5/.5 E5/.5 D5/.5 D5/.5 C5/.5 D5/.5 E5/1',
    5: 'D5/1 E5/.5 D5/.5 C5/.5 C5/.5 B4/.5 C5/.5 D5/1',
    6: 'C5/1 D5/.5 C5/.5 B4/.5 B4/.5 A4/.5 B4/.5 C5/1',
    7: 'B4/1 C5/.5 A4/1 A4/2.5',
    8: 'R/1 G4/.5 A4/1 A4/1 E5/1.5',
    9: 'E5/1 E5/.5 D5/1 D5/.5 C5/.5 D5/.5 E5/1',
    13: 'B4/1 C5/.5 A4/1 A4/1 A4/.5 B4/.5 C5/.5',
    14: 'D5/1 B4/.5 C5/1 D5/1 D5/1.5',
}
SG_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 5, 6, 13, 14, 2, 3, 4, 5, 6, 7]
SG_ROOT = ['G2', 'D2', 'A2', 'D2', 'G2', 'A2', 'A2', 'A2', 'A2', 'G2', 'A2', 'A2', 'G2', 'D2', 'A2', 'D2', 'G2', 'A2', 'A2']

# ---------------- Odam Kireç Tutmuyor ----------------
# Kaynak nota: 10/8 (2+3+2+3), Fa majör donanım (si bemol), Eskişehir. Kısaltılmış form (tekrarsız).
OK = {
    1: 'R/1 F4/.5 G4/1 A4/1 A4/1.5',
    2: 'R/1 Bb4/.5 A4/.5 G4/.5 G4/2.5',
    3: 'R/1 A4/.5 A4/1 F4/1 G4/1.5',
    4: 'R/1 A4/.5 G4/.5 E4/.5 F4/2.5',
    5: 'R/1 G4/.5 G4/1 E4/1 F4/1.5',
    6: 'R/1 G4/.5 F4/.5 E4/.5 E4/.5 F4/.5 D4/1.5',
    7: 'R/1 F4/.5 F4/1 D4/1 E4/1.5',
    8: 'R/1 F4/.5 E4/.5 D4/.5 D4/2.5',
    12: 'R/1 A4/.5 G4/.5 E4/.5 F4/1 F4/.5 G4/.5 E4/.5',
    13: 'D4/1 F4/.5 G4/1 A4/1 A4/1.5',
    16: 'R/1 A4/.5 G4/.5 E4/.5 F4/1 D4/.5 E4/.5 F4/.5',
    17: 'G4/1 G4/.5 G4/1 E4/1 F4/1.5',
}
OK_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 12, 13, 2, 3, 16, 17, 6, 7, 8]
OK_ROOT = ['D2', 'G2', 'F2', 'D2', 'C2', 'A2', 'G2', 'D2', 'D2', 'G2', 'F2', 'A2', 'D2', 'G2', 'F2', 'A2', 'C2', 'A2', 'G2', 'D2']

# ---------------- Çökertme ----------------
# Kaynak nota: 4/4, Sol majör donanım (fa diyez), Muğla (Bodrum-Milas). Fa naturel yerleri korunmuştur.
# Form: 1-4, 1-3+5, 6-9, 6-8+10, 11-14, 11-13+koda.
CK = {
    1: 'B4/.5 B4/.5 C5/.5 B4/.5 A4/1 E5/1',
    2: 'D5/.5 C5/.5 B4/.5 A4/.5 G4/.5 A4/.5 B4/1',
    3: 'G4/.5 A4/1 B4/.5 G4/.5 F4/.5 F4/.5 E4/.5',
    4: 'B4/1.5 B4/.5 B4/.5 A4/.5 B4/1',
    5: 'E4/1 R/.5 G5/.5 F#5/.5 A5/.5 G5/1',
    6: 'G5/.5 G5/1 F#5/.5 F#5/.5 E5/.5 E5/1',
    7: 'D5/.5 E5/.5 E5/.5 D5/.5 C5/.5 B4/.5 A4/1',
    8: 'C#5/.5 D5/.5 E5/.5 F#5/.5 D5/1 F#5/.5 E5/.5',
    9: 'E5/1.5 G5/.5 F#5/.25 G5/.25 A5/.25 F#5/.25 G5/1',
    10: 'E5/2 E5/.5 D5/.5 C5/.5 B4/.5',
    11: 'B4/.5 B4/1 C5/.5 A4/.5 A4/.5 E5/.5 E5/.5',
    13: 'G4/.5 A4/.5 A4/.5 B4/.5 G4/.5 F4/.5 F4/.5 E4/.5',
    14: 'B4/2 R/2',
    16: 'E4/2 R/2',
}
CK[12] = CK[2]
CK_ORDER = [1, 2, 3, 4, 1, 2, 3, 5, 6, 7, 8, 9, 6, 7, 8, 10, 11, 12, 13, 14, 11, 12, 13, 16]
CK_HARM = {1: ('Am', 'E'), 2: ('G', 'E'), 3: ('F', 'F'), 4: ('E', 'E'), 5: ('Em', 'Em'), 6: ('Em', 'Em'),
           7: ('D', 'Am'), 8: ('A', 'D'), 9: ('Em', 'Em'), 10: ('Em', 'Am'), 11: ('Am', 'Am'), 12: ('G', 'E'),
           13: ('F', 'F'), 14: ('E', 'E'), 16: ('E', 'E')}
CK_CHORDS = {'Am': ('A2', ['A3', 'C4', 'E4']), 'E': ('E2', ['G#3', 'B3', 'E4']), 'Em': ('E2', ['G3', 'B3', 'E4']),
             'G': ('G2', ['G3', 'B3', 'D4']), 'F': ('F2', ['F3', 'A3', 'C4']), 'D': ('D2', ['F#3', 'A3', 'D4']),
             'A': ('A2', ['A3', 'C#4', 'E4'])}


def lh_44_chords(notes, s, pair):
    """4/4: her yarım ölçüde bas (1. vuruş) + akor (2. vuruş)."""
    for half, name in enumerate(pair):
        root, tri = CK_CHORDS[name]
        t = s + half * 2
        notes.append(dict(t=t, d=1, m=midi(root), v=0.5))
        for x in tri:
            notes.append(dict(t=t + 1, d=0.9, m=midi(x), v=0.32))


def lh_root24(notes, s, root):
    """2/4: 1. vuruş kök, 2. vuruş boş beşli."""
    r = midi(root)
    notes.append(dict(t=s, d=1, m=r, v=0.5))
    notes.append(dict(t=s + 1, d=0.9, m=r + 7, v=0.34))
    notes.append(dict(t=s + 1, d=0.9, m=r + 12, v=0.3))


def lh_68(notes, s, root):
    """6/8: iki noktalı dörtlük; kök, sonra beşli + oktav."""
    r = midi(root)
    notes.append(dict(t=s, d=1.5, m=r, v=0.5))
    notes.append(dict(t=s + 1.5, d=1.4, m=r + 7, v=0.34))
    notes.append(dict(t=s + 1.5, d=1.4, m=r + 12, v=0.3))


# ---------------- O Yâr Gelir ----------------
# Kaynak nota: 2/4, Van yöresi (notaya alan: Serhat Yıldız). İlk fa diyez yazılmış. Sadece ezgi alındı.
# Yapı: 1-4 iki kez, 5-9 iki kez; tamamı iki tur.
OY = {
    1: 'F#5/.125 G5/.125 C5/.125 B4/.125 B4/.125 A4/.125 A4/.25 A4/.5 C5/.125 D5/.125 B4/.125 C5/.125',
    2: 'B4/.25 A4/.25 A4/.25 D5/.25 A4/.5 E5/.5',
    3: 'D5/.125 E5/.125 C5/.125 B4/.125 B4/.125 A4/.125 A4/.25 A4/.5 C5/.125 D5/.125 B4/.125 C5/.125',
    4: 'B4/.25 A4/.25 A4/.25 D5/.25 A4/.5 A4/.25 A4/.25',
    5: 'A4/.5 C5/.25 D5/.25 D5/.25 A4/.5 A4/.25',
    6: 'C5/.25 D5/.5 D5/.25 D5/.25 A4/.5 A4/.25',
    7: 'D5/.25 C5/.5 B4/.25 D5/.5 E5/.125 D5/.125 D5/.125 B4/.125',
    8: 'C5/.25 B4/.5 A4/.25 C5/.5 D5/.125 B4/.125 C5/.125 B4/.125',
    9: 'B4/.25 A4/.5 A4/.25 A4/.5 A4/.25 A4/.25',
}
OY_ORDER = ([1, 2, 3, 4] * 2 + [5, 6, 7, 8, 9] * 2) * 2
OY_ROOT = {1: 'A2', 2: 'A2', 3: 'A2', 4: 'A2', 5: 'D2', 6: 'D2', 7: 'G2', 8: 'A2', 9: 'A2'}

# ---------------- Akşam Olur Karanlığa Kalırsın ----------------
# Kaynak nota: 6/8, Sivas (Divriği), notasyon: Musa Çetiner. Yapı: 1-10 iki kez, 11-13 iki kez, 14-23 iki kez.
AK = {
    1: 'C5/1 D5/.5 E5/.5 E5/1',
    2: 'E5/1 E5/.5 E5/.5 E5/1',
    3: 'E5/1 D5/.5 D5/1 C5/.5',
    4: 'E5/2.5 R/.5',
    5: 'E5/.5 D5/.5 E5/.5 D5/1 B4/.5',
    6: 'C5/1 B4/.5 D5/1.5',
    7: 'D5/.5 C5/.5 D5/.5 C5/1 B4/.5',
    8: 'B4/1 A4/.5 C5/1.5',
    9: 'C5/.5 B4/.5 C5/.5 B4/.5 A4/1',
    10: 'A4/2.5 R/.5',
    11: 'F#4/1 G4/.5 A4/.5 A4/1',
    12: 'A4/.5 A4/1 A4/.5 G4/1',
    13: 'C5/.5 B4/.5 C5/.5 A4/1.5',
    16: 'E5/.5 E5/.5 D5/.5 D5/1 C5/.5',
    18: 'E5/.5 D5/.5 E5/.5 D5/.5 D5/.5 B4/.5',
    20: 'D5/.5 C5/.5 D5/.5 C5/.5 C5/.5 B4/.5',
}
AK[14] = AK[1]; AK[15] = AK[2]; AK[17] = AK[4]; AK[19] = AK[6]; AK[21] = AK[8]; AK[22] = AK[9]; AK[23] = AK[10]
AK_ORDER = list(range(1, 11)) * 2 + [11, 12, 13] * 2 + list(range(14, 24)) * 2
AK_ROOT = {1: 'A2', 2: 'A2', 3: 'A2', 4: 'E2', 5: 'E2', 6: 'G2', 7: 'G2', 8: 'A2', 9: 'E2', 10: 'A2',
           11: 'D2', 12: 'D2', 13: 'A2', 14: 'A2', 15: 'A2', 16: 'A2', 17: 'E2', 18: 'E2', 19: 'G2',
           20: 'G2', 21: 'A2', 22: 'E2', 23: 'A2'}

# ---------------- Çeşmi Siyahım (İşte Gidiyorum Çeşmi Siyahım) ----------------
# Kaynak nota: Kahramanmaraş (notaya alan: Serhat Yıldız), donanımda si bemol; bir yerde fa diyez yazılı.
# Ölçüler 8'lik susla başlar. Yapı: 1-2, 3-8 iki kez, 9-14 iki kez.
CS = {
    1: 'R/.5 Bb4/.25 C5/.25 C5/.25 Bb4/.25 Bb4/.25 A4/.25 A4/.5 Bb4/.25 C5/.25 C5/.25 Bb4/.25 A4/.5',
    2: 'R/.5 A4/.25 Bb4/.25 A4/.25 Bb4/.25 G4/.5 Bb4/.25 A4/.5 A4/.25 A4/.25 A4/.25 A4/.5',
    3: 'R/.5 G5/.25 G5/.25 F#5/.25 F#5/.25 E5/.25 F#5/.25 G5/.5 A4/.25 A4/.25 A4/.25 A4/.25 A4/.5',
    4: 'R/.5 C5/.25 D5/.25 E5/.25 E5/.25 D5/.5 D5/.25 E5/.5 F5/.25 F5/.25 E5/.25 D5/.5',
    5: 'R/.5 C5/.25 D5/.25 D5/.25 D5/.25 C5/.5 C5/.25 D5/.5 E5/.25 E5/.25 D5/.25 C5/.5',
    6: 'R/.5 Bb4/.25 C5/.25 C5/.25 Bb4/.25 C5/.5 Bb4/.25 C5/.5 D5/.25 D5/.25 C5/.25 Bb4/.5',
    7: 'R/.5 A4/.25 Bb4/.25 Bb4/.25 Bb4/.25 A4/.5 A4/.25 Bb4/.5 C5/.25 C5/.25 Bb4/.25 A4/.5',
    10: 'R/.5 C5/.25 D5/.25 D5/.5 D5/.25 C5/.25 D5/.25 E5/.25 E5/.5 D5/.5 C5/.5',
}
CS[8] = CS[2]; CS[9] = CS[3]; CS[11] = CS[6]; CS[12] = CS[7]; CS[13] = CS[2]; CS[14] = CS[3]
CS_ORDER = [1, 2] + [3, 4, 5, 6, 7, 8] * 2 + [9, 10, 11, 12, 13, 14] * 2
CS_ROOT = {1: 'A2', 2: 'A2', 3: 'G2', 4: 'C2', 5: 'D2', 6: 'G2', 7: 'A2', 8: 'A2', 9: 'G2', 10: 'C2',
           11: 'G2', 12: 'A2', 13: 'A2', 14: 'A2'}


if __name__ == '__main__':
    data = {
        'uskudar': build([bar(U[i]) for i in U_ORDER], [U_CHORD[i] for i in U_ORDER], 2, lh_24, 0.5, 80,
                         ['G2', 'G3', 'Bb3', 'D4', 'G4']),
        'canakkale': build([bar(C[i]) for i in C_ORDER], [C_ROOT[i] for i in C_ORDER], 4, lh_44, 0.5, 76,
                           ['A2', 'E3', 'A3', 'E4', 'A4']),
        'sari-gelin': build([bar(SG[i]) for i in SG_ORDER], SG_ROOT, 5, lh_108, 0.5, 84,
                            ['A2', 'E3', 'A3', 'C4', 'E4']),
        'odam-kirec': build([bar(OK[i]) for i in OK_ORDER], OK_ROOT, 5, lh_108, 0.5, 92,
                            ['D2', 'A2', 'D3', 'F3', 'A3', 'D4']),
        'cokertme': build([bar(CK[i]) for i in CK_ORDER], [CK_HARM[i] for i in CK_ORDER], 4, lh_44_chords, 0.5, 88,
                          ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4']),
        'o-yar-gelir': build([bar(OY[i]) for i in OY_ORDER], [OY_ROOT[i] for i in OY_ORDER], 2, lh_root24, 0.5, 76,
                             ['A2', 'E3', 'A3', 'C4', 'E4']),
        'aksam-olur': build([bar(AK[i]) for i in AK_ORDER], [AK_ROOT[i] for i in AK_ORDER], 3, lh_68, 0.5, 104,
                            ['A2', 'E3', 'A3', 'C4', 'E4']),
        'cesmi-siyahim': build([bar(CS[i]) for i in CS_ORDER], [CS_ROOT[i] for i in CS_ORDER], 4, lh_44, 0.5, 96,
                               ['A2', 'E3', 'A3', 'C4', 'E4']),
    }
    for k, d in data.items():
        last = d['tiles'][-1]
        print(k, len(d['tiles']), 'karo, %.0f sn' % ((last[0] + last[1]) * 60 / d['bpm']))
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'turkuData.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/turkuler.py. Elle düzenleme.\n')
        f.write('export const TURKU_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
