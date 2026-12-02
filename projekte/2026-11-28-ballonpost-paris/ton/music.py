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




# ================================================================ Ballonpost: eigene Abschnitte und Arrangement
# Eigene, leichte Marschmusik (Bb-Dur, 120 bpm, Thema A aus der Vorlage-Werkstatt neu arrangiert). Abschnitte folgen
# dem Bild: Spannung beim Hook (Pauken, Akkordschlag auf den Schuss), gedämpfte Belagerung, tüftelnde Werkstatt,
# fröhlicher Marsch beim Start, schwerer Krupp-Teil, Spieluhr in der Nacht mit "Oh-oh" auf "Pech", Wirbel bis zum
# Aufprall und Stille, Pastorale auf der Wiese, Tutti-Finale, ruhiger Schluss auf dem letzten Wort.
SECTIONS = [
    ("hook", 0.0, T.FLASH), ("siege", T.FLASH, 10.67), ("werk", 10.67, 19.13), ("start", 19.13, 30.8), ("krupp", 30.8, 34.73),
    ("nacht", 34.73, T.AUFPRALL), ("dropout", T.AUFPRALL, 51.83), ("wiese", 51.83, 61.13), ("finale", 61.13, 65.87), ("coda", 65.87, T.DUR),
]


def pad_chord(b, t, dur, notes, vel=0.45, att=0.5, rel=0.8):
    b.add("pad", I.pad([F(m) for m in notes], dur, vel, _r(), att=att, rel=rel), t, 0.0)


def build():
    b = Band()
    for name, send in [("fife", 0.16), ("glock", 0.22), ("tuba", 0.10), ("pah", 0.18), ("snare", 0.13), ("cymbal", 0.16),
                       ("stab", 0.16), ("timpani", 0.18), ("pad", 0.25), ("vibes", 0.26), ("musicbox", 0.26), ("pluck", 0.18),
                       ("brush", 0.12), ("triangle", 0.25)]:
        b.track(name, send)

    # ============ HOOK 0 - 4.1: Pauken wie Herzschlag, Wirbel, Akkordschlag + Becken auf den Schuss, Schnitt am Blitz
    for k, tm in enumerate([0.3, 1.3, 2.05, 2.55]):
        b.add("timpani", I.timpani(F(34 if k % 2 == 0 else 41), 0.35 + 0.12 * k, _r()), tm, -0.1)
    roll(b, 2.6, T.SCHUSS - 0.02, 0.15, 0.55)
    for m in [46, 53, 58, 61, 65]:  # Bb-Moll-Schlag: bedrohlich
        b.add("stab", I.brass(F(m), 0.35, 0.85, _r(), "stab", scoop=-15), T.SCHUSS, (m - 56) / 20)
    b.add("timpani", I.timpani(F(34), 1.0, _r()), T.SCHUSS, -0.1)
    b.add("cymbal", I.cymbal(0.7, _r()), T.SCHUSS, 0.1)
    cut = np.ones(N)
    a0, z0 = ns(T.FLASH - 0.05), ns(T.FLASH + 0.01)
    cut[a0:z0] = np.linspace(1, 0, z0 - a0); cut[z0:] = 0
    for k in b.tr:
        b.tr[k] *= cut[None, :]
    b.add("glock", I.glock(F(94), 0.55, _r()), T.FLASH, -0.3)
    b.cues.append((0.0, "Hook: Pauken-Herzschlag, Wirbel, Bb-Moll-Schlag + Becken auf den Schuss (Frame 94), Schnitt am Blitz"))

    # ============ SIEGE 4.1 - 10.67: gedämpft, Moll, leise Trommel, lange Tuba, Flächen
    for k, chords in enumerate([["Gm"] * 4, ["Cm", "Cm", "F7", "F7"], ["Gm", "Gm", "Gm", "Gm"]]):
        tb = T.FLASH + 0.3 + k * 2.0
        oompah(b, tb, chords, 0.42, every=False, pah=False)
        snare_bar(b, tb, "light", 0.28)
        pad_chord(b, tb, 2.1, {0: [55, 58, 62], 1: [55, 60, 63], 2: [55, 58, 62]}[k], 0.32)
    b.cues.append((T.FLASH, "Belagerung: Gm - Cm/F7 - Gm, leise Trommel, Tuba auf 1 und 3, Flächen"))

    # ============ WERK 10.67 - 19.13: Pizzicato-Ostinato, Glockenspiel-Thema, Trommel wächst
    t0 = 10.67
    bass = {0: ["Bb", "Bb", "F", "F"], 1: ["Eb", "Eb", "F7", "F7"], 2: ["Bb", "Bb", "Gm", "Gm"], 3: ["Cm", "Cm", "F7", "F7"]}
    for k in range(4):
        tb = t0 + k * 2.0
        for j in range(8):
            c = CH[bass[k][j // 2]]
            m = c["hi"][j % 3] - 12
            b.add("pluck", I.pluck(F(m), 0.55 + 0.1 * (j % 2 == 0), _r(), dur=0.5, bright=0.55), tb + j * Q / 2, 0.25 if j % 2 else -0.15)
        b.add("pluck", I.pluck(F(CH[bass[k][0]]["oom"][0]), 0.85, _r(), dur=1.0), tb, -0.05)
        if k >= 2:
            snare_bar(b, tb, "light", 0.25 + 0.1 * (k - 2), cres=0.4)
    melody(b, "glock", theme(t0 + 2.0, bars=[1, 2, 3]), 0.42, 12, "glock", -0.3)
    b.add("triangle", I.triangle(0.4, _r()), T.BANNER + 0.4, 0.35)
    b.add("cymbal", I.cymbal(0.3, _r(), dur=1.4, bright=0.6), T.PILOT, 0.2)
    b.cues.append((t0, "Werkstatt: Pizzicato-Ostinato, Glockenspiel-Thema ab 12.7 s, Triangel aufs Banner, leises Becken auf 'Pilot'"))

    # ============ START 19.13 - 30.8: der Marsch, Thema A auf Querflöte + Glockenspiel, Tuba/Nachschlag, Marschtrommel
    t0 = 19.13
    tm = theme(t0, bars=[1, 2, 3, 4, 5, 6])
    melody(b, "fife", tm, 0.7, 0, "fife", 0.1)
    melody(b, "glock", tm, 0.45, 12, "glock", -0.35)
    for bar in range(1, 7):
        tb = t0 + (bar - 1) * 2.0
        if tb > 30.6:
            break
        oompah(b, tb, CHB[bar], 0.62, True, 0.4)
        snare_bar(b, tb, "march", 0.5)
    b.add("cymbal", I.cymbal(0.55, _r()), t0, 0.0)
    b.add("cymbal", I.cymbal(0.5, _r(), dur=1.8), T.NOCH1 - 0.03, -0.2)
    b.add("cymbal", I.cymbal(0.5, _r(), dur=1.8), T.NOCH2 - 0.03, 0.2)
    b.add("glock", I.glock(F(89), 0.6, _r()), T.HUT, 0.3)  # Hutlüften: kleines Pling
    b.add("cymbal", I.cymbal(0.65, _r()), T.SALVE, 0.1)
    b.cues.append((t0, "Marsch: Thema A1-A6 auf Querflöte + Glockenspiel, Tuba/Nachschlag, Marschtrommel; Becken auf die Starts und die Salve"))

    # ============ KRUPP 30.8 - 34.73: schwer, Moll, Pauke auf den Amboss, Blechschlag auf "Nur für Ballone"
    t0 = 30.8
    for k, chords in enumerate([["Gm", "Gm", "Cm", "Cm"], ["Gm", "Gm", "F7", "F7"]]):
        tb = t0 + k * 2.0
        oompah(b, tb, chords, 0.75, every=True, pah_vel=0.35)
        snare_bar(b, tb, "drive", 0.42)
    b.add("timpani", I.timpani(F(43), 1.0, _r()), T.AMBOSS, -0.1)
    for m in [43, 50, 55, 58, 62]:
        b.add("stab", I.brass(F(m), 0.5, 0.9, _r(), "stab", scoop=-15), T.ROLLEN + 0.2, (m - 52) / 20)
    b.add("timpani", I.timpani(F(43), 0.9, _r()), T.ROLLEN + 0.2, -0.1)
    b.cues.append((t0, "Krupp: Gm/Cm/F7 schwer, treibende Trommel, Pauke auf den Amboss, Gm-Blechschlag auf 'Nur für Ballone'"))

    # ============ NACHT 34.73 - 47.17: Spieluhr-Thema, weiche Flächen, "Oh-oh" auf "Pech", Wirbel bis zum Aufprall
    t0 = 35.0
    melody(b, "musicbox", theme(t0, bars=[1, 2]), 0.5, 12, "musicbox", 0.15)
    for k, notes in enumerate([[58, 62, 65], [55, 58, 62], [51, 55, 58], [53, 57, 60]]):
        pad_chord(b, t0 + k * 1.1, 1.3, notes, 0.28, att=0.4, rel=0.6)
    for k, m in enumerate([77, 74, 72]):
        b.add("vibes", I.vibes(F(m), 0.5, _r(), dur=1.4, damp=0.7), T.EULE + 0.9 + k * 0.33, -0.2)
    for k, m in enumerate([71, 65]):  # "Oh-oh": Tritonus abwärts auf "Pech"
        b.add("vibes", I.vibes(F(m), 0.6, _r(), dur=1.2, damp=0.6), T.PECH - 0.03 + k * 0.45, 0.25)
    melody(b, "musicbox", theme(T.START_VO, bars=[1, 2]), 0.48, 12, "musicbox", 0.15)
    pad_chord(b, T.START_VO, 4.5, [58, 62, 65, 70], 0.3, att=1.5, rel=0.5)
    roll(b, 43.4, T.AUFPRALL - 0.01, 0.12, 0.7)
    cut = np.ones(N)
    a1, z1 = ns(T.AUFPRALL - 0.02), ns(T.AUFPRALL + 0.02)
    cut[a1:z1] = np.linspace(1, 0, z1 - a1); cut[z1:ns(51.8)] = 0
    for k in b.tr:
        b.tr[k] *= cut[None, :]
    b.cues.append((t0, "Nacht: Spieluhr-Thema, Flächen Bb-Gm-Eb-F, Vibraphon-Tritonus 'Oh-oh' auf 'Pech', Wirbel ab 43.4 s, Stopp auf dem Aufprall"))

    # ============ WIESE 51.83 - 61.13: leichte Pastorale, Pizzicato + Glockenspiel, Triangel aufs Pusten, Arpeggio beim Morph
    t0 = 51.83
    for k in range(5):
        tb = t0 + k * 2.0
        c = ["Bb", "Eb", "Bb", "F", "Bb"][k]
        for j in range(4):
            b.add("pluck", I.pluck(F(CH[c]["hi"][j % 3] - 12), 0.45, _r(), dur=0.6), tb + j * Q, 0.2 if j % 2 else -0.2)
        pad_chord(b, tb, 2.1, [m + 0 for m in CH[c]["pah"]], 0.22, att=0.6, rel=0.6)
    melody(b, "glock", theme(t0 + 0.5, bars=[1, 2]), 0.32, 12, "glock", -0.3)
    b.add("triangle", I.triangle(0.45, _r()), T.PUSTEN, 0.3)
    for k, m in enumerate([70, 74, 77, 82, 86, 89, 94]):
        b.add("glock", I.glock(F(m), 0.38 + 0.04 * k, _r()), T.MORPH + 0.1 + k * 0.08, -0.3 + 0.1 * k)
    roll(b, 59.6, 61.1, 0.1, 0.5)
    b.cues.append((t0, "Wiese: Pizzicato + Glockenspiel leicht, Triangel aufs Pusten, Glockenspiel-Arpeggio beim Morph, Wirbel ins Finale"))

    # ============ FINALE 61.13 - 65.87: Tutti, Thema A5-A7 auf Querflöte, Becken
    t0 = 61.13
    tf = theme(t0 - 8.0, bars=[5, 6, 7])
    melody(b, "fife", tf, 0.75, 0, "fife", 0.1)
    melody(b, "glock", tf, 0.5, 12, "glock", -0.35)
    for bar in (5, 6, 7):
        tb = t0 + (bar - 5) * 2.0
        if tb > 65.6:
            break
        oompah(b, tb, CHB[bar], 0.7, True, 0.45)
        snare_bar(b, tb, "march", 0.55)
    b.add("cymbal", I.cymbal(0.7, _r()), t0, 0.0)
    b.cues.append((t0, "Finale: Tutti, Thema A5-A7, Becken auf den Einsatz"))

    # ============ CODA 65.87 - Ende: ruhig, Vibraphon-Thema A7-A8, Pizzicato, Schlussakkord nach dem letzten Wort
    t0 = 65.87
    melody(b, "vibes", theme(t0 - 12.0, bars=[7, 8]), 0.5, 0, "vibes", -0.25)
    for k in range(3):
        c = ["Gm", "Cm", "F7"][k]
        b.add("pluck", I.pluck(F(CH[c]["oom"][0]), 0.75, _r(), dur=1.0), t0 + k * 2.0, -0.05)
        pad_chord(b, t0 + k * 2.0, 2.1, CH[c]["pah"], 0.2, att=0.5, rel=0.6)
    end = 71.85
    for m in [58, 62, 65, 70]:
        b.add("vibes", I.vibes(F(m), 0.4, _r(), dur=1.2, damp=None, trem_depth=0.2), end, 0.2)
    b.add("pluck", I.pluck(F(34), 0.8, _r(), dur=0.8), end, -0.05)
    b.add("triangle", I.triangle(0.3, _r(), dur=0.6), end, 0.3)
    b.cues.append((end, "Schlussakkord Bb (Vibraphon, Pizzicato-Bass, Triangel) nach dem letzten Wort"))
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
