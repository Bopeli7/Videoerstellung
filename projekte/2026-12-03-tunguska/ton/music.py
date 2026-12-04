# Ballonpost: Musikbausteine aus der Brücken-Vorlage (Thema, Akkorde, Band, Helfer) + eigenes Arrangement unten.
# Original light comedic military march for the bridge short, composed and synthesized here (Bb major, 120 bpm:
# one quarter note = one footfall, the beat grid t = k * 0.5 s is the soldiers' step grid in every marching shot).
# Sections follow the picture: hook tutti + whistlers | story march (band) | whistler solo -> column chorus -> nervous
# falter | tension climb, dead stop on "Then," | (silence through the snap, the drop and the deadpan joke) |
# warm sway (84 bpm = the bridge's 0.7 Hz sway) | music-box waltz locked to the swing pushes | golden march + whistlers |
# rule stabs on the hammer blows | lazy swung tourist version ending on "tourists".
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I
import timeline as T

N = ns(T.DUR)
Q = 0.5  # quarter note (s)

# theme A: (bar, beat, length in quarters, midi)  - whistle / fife register
THEME = [
    (1, 0, 1, 82), (1, 1, .75, 82), (1, 1.75, .25, 84), (1, 2, 1, 86), (1, 3, 1, 82),
    (2, 0, 1, 77), (2, 1, .5, 79), (2, 1.5, .5, 81), (2, 2, 1, 82), (2, 3.5, .5, 77),
    (3, 0, .75, 79), (3, .75, .25, 81), (3, 1, .5, 82), (3, 1.5, .5, 79), (3, 2, 1, 87), (3, 3, .5, 86), (3, 3.5, .5, 84),
    (4, 0, 2, 84), (4, 3.5, .5, 77),
    (5, 0, 1, 82), (5, 1, .75, 82), (5, 1.75, .25, 84), (5, 2, 1, 86), (5, 3, 1, 89),
    (6, 0, .5, 87), (6, .5, .5, 86), (6, 1, .5, 84), (6, 1.5, .5, 82), (6, 2, 1, 81), (6, 3, .5, 82), (6, 3.5, .5, 84),
    (7, 0, .75, 86), (7, .75, .25, 84), (7, 1, .5, 82), (7, 1.5, .5, 81), (7, 2, 1, 79), (7, 3, 1, 84),
    (8, 0, 1, 82), (8, 1, .5, 77), (8, 1.5, .5, 74), (8, 2, 1, 70),
]
PICKUP3 = [(0, 2.5, .5, 74), (0, 3, .5, 75), (0, 3.5, .5, 77)]
CHB = {1: ["Bb"] * 4, 2: ["F", "F", "Bb", "Bb"], 3: ["Cm", "Cm", "Eb", "Eb"], 4: ["F7"] * 4, 5: ["Bb"] * 4,
       6: ["Eb", "Eb", "F", "F"], 7: ["Gm", "Gm", "Cm", "F7"], 8: ["Bb"] * 4}
CH = {
    "Bb": dict(oom=(34, 41), pah=[53, 58, 62], hi=[58, 62, 65]),
    "F": dict(oom=(41, 36), pah=[53, 57, 60], hi=[57, 60, 65]),
    "F7": dict(oom=(41, 36), pah=[51, 57, 60], hi=[57, 60, 63]),
    "Cm": dict(oom=(36, 43), pah=[55, 60, 63], hi=[60, 63, 67]),
    "Eb": dict(oom=(39, 46), pah=[55, 58, 63], hi=[58, 63, 67]),
    "Gm": dict(oom=(43, 38), pah=[55, 58, 62], hi=[58, 62, 67]),
    "F#o7": dict(oom=(42, 42), pah=[54, 57, 60, 63], hi=[57, 60, 63]),
    "G#o7": dict(oom=(44, 44), pah=[56, 59, 62, 65], hi=[59, 62, 65]),
}
F = I.m2f

# where each section of the music sits (used for the cue sheet and the level automation)
SECTIONS = [
    ("hook", 0.0, T.FLASH), ("town", T.FLASH, 9.0), ("march", 9.0, 15.0), ("bounce", 15.0, 21.0),
    ("whistle", 21.0, 27.43), ("tension", 27.43, 33.0), ("dropout", 33.0, 43.43), ("sway", 43.43, 47.24),
    ("swing", 47.24, 54.0), ("march2", 54.0, 57.83), ("rule", 57.83, 62.0), ("tourists", 62.0, T.DUR),
]


def swingb(b):
    fl = np.floor(b)
    fr_ = b - fl
    return fl + (2 / 3 if fr_ in (0.5, 0.75) else (1 / 3 if fr_ == 0.25 else fr_))


def theme(t_bar1, bars=range(1, 9), transpose=0, pickup=False, swing=False, late=0.0):
    ev = []
    for (b, beat, d, m) in THEME + (PICKUP3 if pickup else []):
        if b == 0 and not pickup:
            continue
        if b != 0 and b not in bars:
            continue
        bb = swingb(beat) if swing else beat
        ev.append((t_bar1 + (b - 1) * 4 * Q + bb * Q + late, d * Q, m + transpose))
    return sorted(ev)


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(1831)


def _r():
    return rng(int(R.integers(1 << 30)))


def oompah(b, t_bar, chords, vel=0.6, every=True, pah_vel=0.4, bounce=False, pah=True):
    """tuba on the beats (root/fifth alternating) + after-beat horns on the &s; bounce = octave eighths"""
    for beat in range(4):
        c = CH[chords[beat]]
        t = t_bar + beat * Q
        if bounce:
            lo = c["oom"][0] if c["oom"][0] >= 36 else c["oom"][0] + 12
            b.add("tuba", I.brass(F(lo), 0.2, vel, _r(), "tuba", scoop=-30), t, -0.1)
            b.add("tuba", I.brass(F(lo + 12), 0.16, vel * 0.85, _r(), "tuba", scoop=-45), t + Q / 2, -0.1)
        elif every or beat in (0, 2):
            m = c["oom"][beat % 2] if every else c["oom"][0 if beat == 0 else 1]
            b.add("tuba", I.brass(F(m), 0.3, vel * (1.0 if beat in (0, 2) else 0.88), _r(), "tuba"), t, -0.1)
        if pah:
            if every:
                for k, m in enumerate(c["pah"]):
                    b.add("pah", I.brass(F(m), 0.15, pah_vel, _r(), "horn", scoop=-12), t + Q / 2 + 0.004 * k, 0.32 - 0.12 * k)
            elif beat in (1, 3):
                for k, m in enumerate(c["pah"]):
                    b.add("pah", I.brass(F(m), 0.17, pah_vel, _r(), "horn", scoop=-12), t + 0.004 * k, 0.32 - 0.12 * k)


SN = {
    "light": [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1],
    "march": [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0],
    "drive": [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1],
}


def snare_bar(b, t_bar, pat, vel, steps=range(16), cres=0.0):
    for s in steps:
        v = SN[pat][s]
        if not v:
            continue
        t = t_bar + s * Q / 4
        vv = vel * (1 + cres * s / 16) * {1: 0.5, 2: 0.9, 3: 0.95}[v] * R.uniform(0.93, 1.05)
        if v == 3:
            b.add("snare", I.snare(vv * 0.4, _r()), t - 0.026, 0.05)
        b.add("snare", I.snare(vv, _r()), t + R.normal(0, 0.002), 0.05)


def roll(b, t0, t1, v0, v1, accent=None, at=None):
    for t, v in I.snare_roll(t0, t1, v0, v1, _r()):
        b.add("snare", I.snare(v, _r(), dur=0.14, buzz=True), t, 0.05)
    if accent:
        at = t1 if at is None else at
        b.add("snare", I.snare(accent * 0.4, _r()), at - 0.026, 0.05)
        b.add("snare", I.snare(accent, _r()), at, 0.05)


def melody(b, name, notes, vel, transpose=0, fn="glock", p=0.0, gate=0.9):
    for (t, d, m) in notes:
        m = m + transpose
        if fn == "glock":
            x = I.glock(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "fife":
            x = I.fife(F(m), d * gate, vel * R.uniform(0.94, 1.04), _r())
        elif fn == "vibes":
            x = I.vibes(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(1.2, d + 0.8), damp=d + 0.35)
        elif fn == "musicbox":
            x = I.musicbox(F(m), vel * R.uniform(0.92, 1.05), _r())
        b.add(name, x, t, p)


def chorus(b, name, notes, voices, seed, joins=None, falters=None, spread=0.75, vel=1.0, solo_gain=1.0):
    """several soldiers whistling the same tune: own detune, timing, vibrato, breath and place in the column"""
    rr = rng(seed)
    for v in range(voices):
        rv = rng(seed * 101 + v)
        nv = [(t, d, m, vel * rv.uniform(0.85, 1.0)) for (t, d, m) in notes if joins is None or t >= joins[v] - 1e-6]
        if not nv:
            continue
        fal = (falters[v], -rv.uniform(1.2, 3.2)) if falters else None
        t0, y = I.whistle(nv, rv, detune=rv.uniform(-11, 11) if v else 0.0, jit=0.010, lag=rv.uniform(0, 0.022) if v else 0.0,
                          vib_rate=rv.uniform(5.0, 6.6), vib_depth=rv.uniform(10, 22), breath=rv.uniform(0.04, 0.07), falter=fal)
        g = (solo_gain if v == 0 else rv.uniform(0.45, 0.8))
        p = 0.0 if v == 0 else spread * rr.uniform(-1, 1)
        if v:  # the rest of the column is further away: a little duller
            y = lp(y, rv.uniform(5000, 9000), 1)
        b.add(name, y, t0, p, g)






# ================================================================ Tunguska: eigene Abschnitte und Arrangement
# Ruhig-mystische Musik in d-Moll: Spieluhr-Motiv als Erkennungszeichen (Hook und Schluss), anschwellende Flächen und
# Pauken beim Anflug, Stille ab der Explosion, Balalaika-artiges Pizzicato am Handelsposten, Stille ab der Druckwelle,
# einsame Spieluhr ("Ende der Welt"), Expeditions-Pizzicato mit Glockenspiel für Kulik, verspielte Erklärung, glitzernde
# Flächen für die helle Nacht, Schlussakkord nach dem letzten Wort.
SECTIONS = [
    ("hook", 0.0, T.FLASH), ("anflug", T.FLASH, T.KNALL), ("dropout", T.KNALL, 17.27), ("posten", 17.27, T.DRUCK),
    ("dropout2", T.DRUCK, 28.87), ("ende", 28.87, 35.13), ("kulik", 35.13, 46.83), ("erklaerung", 46.83, 56.13),
    ("nacht", 56.13, 61.07), ("schluss", 61.07, T.DUR),
]
MOTIV = [74, 77, 81, 79, 77, 76, 74]
AK = {"Dm": [62, 65, 69], "Bb": [58, 62, 65], "Gm": [55, 58, 62], "A": [57, 61, 64], "F": [57, 60, 65], "C": [55, 60, 64]}
BASS = {"Dm": 38, "Bb": 34, "Gm": 43, "A": 45, "F": 41, "C": 36}


def flaeche(b, t, dur, ak, vel=0.35, att=0.6, rel=0.8, oct=0):
    b.add("pad", I.pad([F(m + oct) for m in AK[ak]], dur, vel, _r(), att=att, rel=rel), t, 0.0)


def schnitt(b, a, z, bis=None):
    """alles ab a (Rampe bis z) stumm, optional bis 'bis'"""
    cut = np.ones(N)
    i0, i1 = ns(a), ns(z)
    cut[i0:i1] = np.linspace(1, 0, i1 - i0)
    cut[i1:ns(bis) if bis else N] = 0
    for k in b.tr:
        b.tr[k] *= cut[None, :]


def build():
    b = Band()
    for name, send in [("glock", 0.22), ("tuba", 0.10), ("snare", 0.13), ("cymbal", 0.16), ("stab", 0.16), ("timpani", 0.2), ("pad", 0.3),
                       ("vibes", 0.3), ("musicbox", 0.3), ("pluck", 0.2), ("brush", 0.12), ("triangle", 0.25)]:
        b.track(name, send)

    # ============ HOOK 0 - 4.5: Spieluhr-Motiv über einer leisen d-Moll-Fläche
    flaeche(b, 0.0, 4.6, "Dm", 0.25, att=1.0, oct=-12)
    for k, m in enumerate(MOTIV):
        b.add("musicbox", I.musicbox(F(m), 0.55, _r()), 0.3 + k * 0.55, 0.2)
    b.cues.append((0.0, "Hook: Spieluhr-Motiv D-F-A-G-F-E-D über leiser d-Moll-Fläche"))

    # ============ ANFLUG 4.5 - 13.1: Flächen steigen, Pauken wie Herzschlag, Vibraphon-Tremolo, Wirbel bis zur Explosion
    for k, ak in enumerate(["Dm", "Bb", "Gm", "A"]):
        flaeche(b, T.FLASH + k * 2.1, 2.3, ak, 0.3 + 0.06 * k, att=0.5, oct=-12)
    tm = T.FLASH + 0.2
    gap = 1.0
    while tm < T.KNALL - 0.3:
        b.add("timpani", I.timpani(F(38), 0.35 + 0.5 * (tm - T.FLASH) / (T.KNALL - T.FLASH), _r()), tm, -0.1)
        tm += gap
        gap = max(0.35, gap * 0.9)
    for k in range(12):
        b.add("vibes", I.vibes(F([81, 82, 81, 85][k % 4]), 0.18 + 0.02 * k, _r(), dur=1.0, damp=0.6, trem_depth=0.35), T.FLASH + 1.0 + k * 0.6, 0.3)
    roll(b, 10.4, T.KNALL - 0.02, 0.12, 0.7)
    schnitt(b, T.KNALL - 0.02, T.KNALL + 0.02, 17.2)
    b.cues.append((T.FLASH, "Anflug: Flächen Dm-Bb-Gm-A, Pauken immer schneller, Wirbel; Stille ab der Explosion (13.07 s)"))

    # ============ POSTEN 17.3 - 25.3: Pizzicato-Tremolo wie eine Balalaika, Bass, leises Glockenspiel
    t0 = 17.35
    for k, ak in enumerate(["Dm", "Gm", "A", "Dm"]):
        tb = t0 + k * 2.0
        b.add("pluck", I.pluck(F(BASS[ak]), 0.8, _r(), dur=1.0), tb, -0.1)
        b.add("pluck", I.pluck(F(BASS[ak] + 7), 0.6, _r(), dur=0.8), tb + 1.0, -0.1)
        for j in range(16):
            m = AK[ak][(j // 2) % 3] + 12
            b.add("pluck", I.pluck(F(m), 0.32 + 0.12 * (j % 2 == 0), _r(), dur=0.25, bright=0.7), tb + j * 0.125, 0.25)
    for k, m in enumerate([74, 76, 77, 81, 79, 77, 76, 74]):
        b.add("glock", I.glock(F(m + 12), 0.28, _r()), t0 + 0.5 + k * 0.95, -0.3)
    schnitt(b, T.DRUCK - 0.02, T.DRUCK + 0.02, 28.8)
    b.cues.append((t0, "Handelsposten: Balalaika-Pizzicato Dm-Gm-A-Dm mit Glockenspiel; Stille ab der Druckwelle (25.33 s)"))

    # ============ ENDE 28.9 - 35.1: einsame Spieluhr, "Oh-oh" auf "Pech"
    flaeche(b, 28.9, 6.2, "Dm", 0.2, att=1.0, oct=-12)
    for k, m in enumerate([81, 77, 74]):
        b.add("musicbox", I.musicbox(F(m), 0.5, _r()), 29.1 + k * 0.9, 0.2)
    for k, m in enumerate([71, 65]):
        b.add("vibes", I.vibes(F(m), 0.5, _r(), dur=1.2, damp=0.6), 31.45 + k * 0.45, 0.25)
    b.cues.append((28.9, "Ende der Welt: einsame Spieluhr, Vibraphon-Tritonus auf 'Pech'"))

    # ============ KULIK 35.1 - 46.8: Expeditions-Pizzicato, Glockenspiel-Motiv, Besen
    t0 = 35.15
    folge = ["Dm", "Dm", "Bb", "A", "Dm", "Gm"]
    for k, ak in enumerate(folge):
        tb = t0 + k * 2.0
        for j, m in enumerate([BASS[ak], BASS[ak] + 7, BASS[ak] + 12, BASS[ak] + 7]):
            b.add("pluck", I.pluck(F(m), 0.7, _r(), dur=0.6), tb + j * Q, -0.05)
        b.add("brush", I.brush(0.35, _r(), dur=0.4, swish=True), tb + Q, 0.1)
        b.add("brush", I.brush(0.3, _r()), tb + 3 * Q, 0.1)
    for k, m in enumerate(MOTIV + [77, 81, 79, 76]):
        b.add("glock", I.glock(F(m), 0.32, _r()), t0 + 2.0 + k * 0.5, -0.3)
    b.add("vibes", I.vibes(F(50), 0.6, _r(), dur=1.4, damp=0.8), T.KEINEN - 0.03, 0.0)  # trockenes "Plonk" auf "keinen"
    b.cues.append((t0, "Kulik: Expeditions-Pizzicato Dm-Bb-A-Gm, Besen, Glockenspiel-Motiv; tiefes Plonk auf 'keinen'"))

    # ============ ERKLÄRUNG 46.8 - 56.1: Paukenschlag in der Rückblende, dann verspieltes Pizzicato zum Föhn
    b.add("timpani", I.timpani(F(38), 0.9, _r()), T.RUECK, -0.1)
    flaeche(b, 46.9, 3.3, "Bb", 0.3, att=0.8, oct=-12)
    for k in range(20):
        ak = ["F", "C", "Dm", "Bb"][(k // 5) % 4]
        b.add("pluck", I.pluck(F(AK[ak][k % 3] + 12), 0.45, _r(), dur=0.3, bright=0.6), 50.3 + k * 0.28, 0.2 if k % 2 else -0.2)
    for k, m in enumerate([74, 77, 81, 86, 89]):
        b.add("glock", I.glock(F(m), 0.35 + 0.04 * k, _r()), 54.6 + k * 0.09, -0.3 + 0.12 * k)
    b.cues.append((46.9, "Erklärung: Pauke in der Rückblende, verspieltes Pizzicato ab dem Föhn, Glockenspiel-Glitzern"))

    # ============ NACHT 56.1 - 61.1: glitzernde hohe Flächen, langsame Vibraphon-Arpeggien
    for k, ak in enumerate(["Dm", "Bb"]):
        flaeche(b, 56.2 + k * 2.4, 2.6, ak, 0.3, att=0.8, oct=12)
    for k, m in enumerate([74, 77, 81, 84, 81, 77, 74, 70]):
        b.add("vibes", I.vibes(F(m + 12), 0.3, _r(), dur=1.4, damp=None, trem_depth=0.3), 56.4 + k * 0.55, 0.3)
    b.cues.append((56.2, "helle Nacht: hohe Flächen, Vibraphon-Arpeggien"))

    # ============ SCHLUSS 61.1 - Ende: Kulik-Bass leise, Spieluhr-Motiv als Callback, Schlussakkord nach "warum"
    for k, ak in enumerate(["Dm", "Gm"]):
        b.add("pluck", I.pluck(F(BASS[ak]), 0.6, _r(), dur=1.0), 61.2 + k * 1.2, -0.05)
    for k, m in enumerate(MOTIV):
        b.add("musicbox", I.musicbox(F(m), 0.5, _r()), 63.6 + k * 0.45, 0.2)
    end = 66.75
    for m in [62, 65, 69, 74]:
        b.add("vibes", I.vibes(F(m), 0.4, _r(), dur=1.2, damp=None, trem_depth=0.2), end, 0.2)
    b.add("pluck", I.pluck(F(38), 0.8, _r(), dur=0.8), end, -0.05)
    b.add("triangle", I.triangle(0.3, _r(), dur=0.6), end, 0.3)
    b.cues.append((end, "Schlussakkord d-Moll (Vibraphon, Pizzicato-Bass, Triangel) nach dem letzten Wort"))
    return b


TARGET = {  # relative balance inside the band (LU, measured on each track's own active span)
    "whistle": 0.0, "fife": -3.0, "glock": -6.0, "tuba": -2.5, "pah": -7.5, "snare": -5.5, "cymbal": -11.0,
    "stab": -3.0, "timpani": -5.0, "pad": -3.5, "vibes": -2.0, "musicbox": -1.5, "pluck": -4.0, "brush": -13.0, "triangle": -15.0,
}


def render(b, ref=-20.0):
    hall = make_ir(1.5, 7, pre=0.018, hf=1.4)
    yard = make_ir(0.9, 8, pre=0.008, hf=1.8, early=[(0.11, 0.5, -0.4), (0.19, 0.35, 0.5)])
    dry = np.zeros((2, N))
    wet_hall = np.zeros((2, N))
    wet_yard = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        if k == "whistle":
            wet_yard += 0.16 * x
        else:
            wet_hall += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet_hall.mean(0), hall) + 0.8 * convolve_st(wet_yard.mean(0), yard)
    out = hp(out, 30, 2)
    return out, levels
