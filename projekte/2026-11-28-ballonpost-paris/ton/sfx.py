# Alle Geräusche und Atmosphären der Ballonpost als Cue-Liste auf dem Bild-Zeitplan (timeline.py), gerendert in
# einen Stereo-SFX-Stem. Pegel nach der Standardmischung des Nutzers (aus der Brücken-Vorlage): jedes EREIGNIS hat
# einen "naiven" Pegel (LU relativ zur Stimme, gemessen als max. Momentanlautheit) und liegt SFX_DB = -6 dB darunter;
# Atmosphären (integrierte Lautheit) werden nicht abgesenkt. Alle Klänge sind eigene numpy-Synthese (sfx_gen.py).
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def place_mono(buf, x, t):
    i = ns(t)
    k = min(len(x), len(buf) - i)
    if k > 0:
        buf[i:i + k] += x[:k]


# ================================================================ eigene Klänge der Ballonpost
def kanone_boom(r, dur=2.2):
    """Kanonenschuss: harter Knall, tiefer Druckstoss, rollender Nachhall"""
    n, t = ns(dur), tt(dur)
    crack = hp(colored(n, r, 0.0), 900, 2) * np.exp(-t / 0.012) * 1.4
    body = lp(colored(n, r, 1.0), 900, 2) * np.exp(-t / 0.09) * 1.8
    thump = np.sin(2 * np.pi * (48 + 30 * np.exp(-t / 0.05)) * t) * np.exp(-t / 0.22) * 1.6
    roll = lp(colored(n, r, 1.5), 260, 2) * np.clip(t / 0.08, 0, 1) * np.exp(-t / 0.75) * 0.9
    return fades(crack + body + thump + roll, 0.0, 0.2)


def gewehr_salve(r, n_schuss=8):
    """Salve von Gewehren, leicht gestaffelt, mit Echo über das Feld"""
    out = np.zeros((2, ns(2.4)))
    for k in range(n_schuss):
        d = 0.35
        n, t = ns(d), tt(d)
        x = hp(colored(n, r, 0.3), 1200, 2) * np.exp(-t / 0.008) * 1.2 + lp(colored(n, r, 1.0), 1400, 2) * np.exp(-t / 0.05) * 0.7
        place(out, pan(x * r.uniform(0.6, 1.0), r.uniform(-0.7, 0.7)), abs(r.normal(0.0, 0.025)) + k * 0.006)
    echo = lp(out.mean(0), 2500, 1)
    place(out, st(echo * 0.35), 0.28)
    place(out, st(echo * 0.15), 0.62)
    return out


def zischen(dur, r, rise=True):
    """Leuchtgas strömt durch den Schlauch in die Hülle"""
    n, t = ns(dur), tt(dur)
    x = bp(colored(n, r, 0.4), 2500, 9000, 2) * (0.6 + 0.4 * smooth_noise(n, r, 3.0))
    env = np.clip(t / 0.4, 0, 1) * (np.linspace(0.6, 1.0, n) if rise else 1.0)
    return fades(x * env, 0.05, 0.4)


def stoff(dur, r, deflate=False):
    """Stoff, der sich entrollt / Hülle, die zusammenfällt: weiches Rascheln + Luft"""
    n, t = ns(dur), tt(dur)
    rust = bp(colored(n, r, 0.6), 600, 4000, 1) * np.abs(smooth_noise(n, r, 14.0)) ** 1.5
    air = lp(colored(n, r, 1.0), 700, 1) * (np.exp(-t / (dur * 0.6)) if deflate else np.clip(t / 0.2, 0, 1)) * 0.6
    return fades(rust * 1.2 + air, 0.03, 0.3)


def klopfen(r, n_k=3, gap=0.22):
    """Klopfen an ein Holztor"""
    y = np.zeros(ns(n_k * gap + 0.4))
    for k in range(n_k):
        x = modal(0.3, [(r.uniform(150, 190), 1.0, 0.05), (r.uniform(380, 460), 0.6, 0.03), (r.uniform(900, 1100), 0.25, 0.015)], r)
        x = x + hp(colored(ns(0.3), r, 0.5), 800, 1) * np.exp(-tt(0.3) / 0.006) * 0.4
        place_mono(y, x * (1.0 if k < n_k - 1 else 1.15), k * gap)
    return y


def eule(r):
    """Waldkauz: hu ... hu-hu-huuu"""
    y = np.zeros(ns(2.4))
    for (t0, d, f) in [(0.0, 0.45, 440), (0.9, 0.12, 420), (1.08, 0.12, 430), (1.26, 0.7, 410)]:
        n, t = ns(d), tt(d)
        env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
        x = np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * 5.5 * t)) * env
        x = x + lp(colored(n, r, 0.8), 1200, 1) * env * 0.08
        place_mono(y, x, t0)
    return y


def rumpeln(dur, r):
    """schwerer Wagen auf Holzboden: Räderrollen mit Fugen-Klacken"""
    n, t = ns(dur), tt(dur)
    roll = lp(colored(n, r, 1.4), 300, 2) * (0.7 + 0.3 * smooth_noise(n, r, 6.0))
    clack = np.zeros(n)
    for k in range(int(dur / 0.21)):
        c = modal(0.12, [(r.uniform(160, 230), 1.0, 0.03), (r.uniform(500, 700), 0.4, 0.015)], r)
        place_mono(clack, c * r.uniform(0.5, 1.0), k * 0.21 + r.uniform(0, 0.03))
    env = np.interp(t, [0, 0.2, dur * 0.7, dur], [0, 1, 0.8, 0])
    return fades((roll + clack * 0.8) * env, 0.02, 0.2)


def ofen(dur, r):
    """Schmiedeofen + Werkhalle: tiefes Fauchen, fernes Klopfen"""
    n = ns(dur)
    x = lp(colored(n, r, 1.2), 380, 2) * (0.8 + 0.2 * smooth_noise(n, r, 1.5))
    for k in range(int(dur / 0.9)):
        place_mono(x, modal(0.4, [(r.uniform(900, 1300), 1.0, 0.08), (r.uniform(2400, 3200), 0.5, 0.05)], r) * 0.07, k * 0.9 + r.uniform(0, 0.3))
    return st(x)


def schnee_aufprall(r):
    """Korb schlägt in den Schnee: dumpfer Schlag, Schneestaub, Korbgeflecht kracht"""
    d = 1.6
    n, t = ns(d), tt(d)
    thump = np.sin(2 * np.pi * (70 + 40 * np.exp(-t / 0.04)) * t) * np.exp(-t / 0.15) * 1.4
    puff = lp(colored(n, r, 0.8), 2500, 1) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.35) * 0.8
    c = np.asarray(G.wood_crack(r), float)
    c = c if c.ndim == 1 else c.mean(0)
    y = thump + puff
    k = min(len(c), n)
    y[:k] += c[:k] * 0.5
    return fades(y, 0.0, 0.2)


def schleifen(dur, r):
    """Korb schleift über Schnee: Knirschen, Rascheln"""
    n, t = ns(dur), tt(dur)
    x = bp(colored(n, r, 0.5), 300, 3500, 1) * np.abs(smooth_noise(n, r, 22.0)) ** 2 * 1.5
    return fades(x * np.interp(t, [0, 0.15, dur], [0, 1, 1.3]), 0.05, 0.05)


def schritt_schnee(r):
    """ein Schritt im Pulverschnee"""
    d = 0.32
    n, t = ns(d), tt(d)
    x = bp(colored(n, r, 0.3), 700, 5000, 1) * (np.abs(smooth_noise(n, r, 60.0)) ** 2) * np.exp(-t / 0.09) * 2.0
    x = x + lp(colored(n, r, 1.0), 400, 1) * np.exp(-t / 0.05) * 0.5
    return fades(x, 0.004, 0.05)


def pusten(r):
    """Kind pustet die Pusteblume: weiches "fff" mit Atemstoss"""
    d = 0.8
    n, t = ns(d), tt(d)
    x = bp(colored(n, r, 0.2), 1200, 7000, 1) * np.interp(t, [0, 0.06, 0.45, 0.8], [0, 1, 0.6, 0])
    return fades(x, 0.01, 0.1)


def tropfen(dur, r, rate=5.0):
    y = np.zeros(ns(dur))
    k = 0.0
    while k < dur - 0.1:
        f = r.uniform(1300, 2600)
        d = 0.06
        x = np.sin(2 * np.pi * (f + 900 * tt(d) / d) * tt(d)) * np.exp(-tt(d) / 0.012) * r.uniform(0.3, 1.0)
        place_mono(y, x, k)
        k += r.exponential(1 / rate)
    return y


def wellen(dur, r):
    """Meer an der Felsküste: Brandung, Rauschen, Zurücklaufen"""
    n, t = ns(dur), tt(dur)
    surf = lp(colored(n, r, 1.0), 1800, 1)
    swell = 0.5 + 0.5 * np.sin(2 * np.pi * t / 4.2 - 1.2) ** 2
    hiss = bp(colored(n, r, 0.2), 2500, 8000, 1) * np.clip(np.sin(2 * np.pi * t / 4.2), 0, 1) ** 3 * 0.5
    return widen(surf * swell + hiss, r, 9, 0.8)


def funkeln(r):
    """kleines Glitzern beim Morph (Samen wird Ballon)"""
    y = np.zeros(ns(1.4))
    for k, f in enumerate([1568, 2093, 2637, 3136]):
        d = 1.0
        x = np.sin(2 * np.pi * f * tt(d)) * np.exp(-tt(d) / 0.35) * 0.5
        place_mono(y, x, k * 0.07)
    return y


def _halle(dur, r):
    n = ns(dur)
    x = _murmur(dur, r, 10) * 0.6
    for k in range(int(dur / 1.3)):
        h = modal(0.5, [(r.uniform(700, 1100), 1.0, 0.09), (r.uniform(1800, 2600), 0.5, 0.05)], r) * 0.12
        place(x, pan(h, r.uniform(-0.8, 0.8)), k * 1.3 + r.uniform(0, 0.5))
    x += st(lp(colored(n, r, 1.2), 300, 1) * 0.15)
    return x


# ================================================================ Cue-Liste
def cues():
    C = []
    R = rng(1870)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    s = T.shot_t

    # ------------------------------------------------ Atmosphären (Betten, nicht abgesenkt)
    def amb_land(dur, seed, birds=0.4, level=1.0, bright=850):
        def g():
            r = rng(seed)
            x = G.breeze(dur, r, level, 0.15, bright)
            if birds:
                x = x + pan(G.bird_chirps(dur, r, birds, "sparrow") * 0.07, 0.5)
                x = x + pan(G.bird_chirps(dur, r, birds * 0.7, "sparrow") * 0.05, -0.6)
            return fades(x, 0.3, 0.4), 0.0
        return g
    a, b = 0.0, s(2)[1]
    add(Cue(a, "amb_lager", "Lager und Stadtrand: Wind, Spatzen (Szenen 1-2)", amb_land(b - a, 1), -30, "bed", send=0.0))
    a2, b2 = s(2)[0] + 1.0, s(2)[1]
    add(Cue(a2, "amb_stadt", "Paris hinter der Mauer: fernes Stimmengewirr", lambda: (_murmur(b2 - a2, rng(2), 14), 0.0), -34, "bed", lpf=2400, send=0.3))
    a3, b3 = s(3)[0], s(4)[1]
    add(Cue(a3, "amb_halle", "Bahnhofshalle als Werkstatt: Stimmen, fernes Hämmern", lambda: (_halle(b3 - a3, rng(3)), 0.0), -30, "bed", send=0.25))
    a5, b5 = s(5)[0], s(7)[1]
    add(Cue(a5, "amb_platz", "Platz und Himmel: Wind, Spatzen (Szenen 5-7)", amb_land(b5 - a5, 5, 0.3, 1.1), -30, "bed", send=0.0))
    a8, b8 = s(8)
    add(Cue(a8, "amb_krupp", "Werkhalle Krupp: Ofen faucht, fernes Klopfen", lambda: (fades(ofen(b8 - a8, rng(8)), 0.2, 0.2), 0.0), -27, "bed", send=0.2))
    a9, b9 = s(9)[0], s(12)[1]
    add(Cue(a9, "amb_nacht", "Paris bei Nacht: Grillen, leiser Wind (Szenen 9-12)",
            lambda: (fades(G.breeze(b9 - a9, rng(9), 0.5, 0.08, 600) + widen(G.crickets(b9 - a9, rng(19), 3) * 0.01, rng(29), 9, 1.0), 0.4, 0.5), 0.0), -30, "bed", send=0.0))
    a13, b13 = s(13)[0], s(14)[1]
    add(Cue(a13, "amb_hoch", "Wind in der Höhe, dann über der Karte (Szenen 13-14)", amb_land(b13 - a13, 13, 0.0, 1.4, 1200), -28, "bed", send=0.0))
    a15, b15 = s(15)[0], s(16)[1]
    add(Cue(a15, "amb_wiese", "Wiese: Wind, Amseln, Grillen", lambda: (fades(_golden(b15 - a15, rng(15)), 0.4, 0.4), 0.0), -29, "bed", send=0.0))
    a17, b17 = s(17)
    add(Cue(a17, "amb_finale", "über den Dächern: Wind, fernes Stimmengewirr",
            lambda: (fades(G.breeze(b17 - a17, rng(17), 1.0, 0.15, 900) + _murmur(b17 - a17, rng(27), 12) * 0.5, 0.4, 0.4), 0.0), -30, "bed", lpf=4000, send=0.2))
    a18 = s(18)[0]
    add(Cue(a18, "amb_norden", "Norwegen: kalter Wind (Szenen 18-19)", amb_land(T.DUR - a18, 18, 0.0, 1.1, 700), -30, "bed", send=0.0))
    a19 = s(19)[0]
    add(Cue(a19, "amb_meer", "Felsküste: Brandung", lambda: (fades(wellen(T.DUR - a19, rng(119)), 0.3, 0.4), 0.0), -26, "bed", send=0.0))

    # ------------------------------------------------ Szene 1: Kanone
    add(Cue(0.3, "kanone_knarren", "Lafette knarrt, Lauf wird gerichtet", lambda: (G.creak(1.1, rng(101), 90, 150, G.TIMBER, rough=0.15), 0.0), -14, p=-0.2, send=0.1))
    add(Cue(T.SCHUSS, "kanone_schuss", "Krupp-Kanone feuert ('abzuschiessen', Frame 94)", lambda: (kanone_boom(rng(102)), 0.0), -1, send=0.35))
    add(Cue(T.FLASH, "blitz", "Rück-Swell in den weissen Blitz (Frame 123)", lambda: _flash(rng(123)), -8, send=0.2))
    # ------------------------------------------------ Szene 2: am Tor
    add(Cue(T.TOR + 0.6, "klopfen", "Briefträger klopft ans geschlossene Tor", lambda: (klopfen(rng(246)), 0.0), -10, p=0.2, send=0.25))
    # ------------------------------------------------ Szenen 3-4: Bahnhofshalle
    add(Cue(T.BANNER, "banner", "Banner rollt sich über das Schild ab", lambda: (stoff(1.2, rng(360)), 0.0), -12, p=-0.3, send=0.25))
    add(Cue(s(4)[0], "seile", "Matrosen flechten Seile: Knarzen und Reiben", lambda: (G.creak(1.6, rng(411), 60, 90, G.WOOD, rough=0.3) * 0.7, 0.0), -16, p=0.3, send=0.2))
    add(Cue(T.GAS, "gas", "Leuchtgas zischt in die Hülle", lambda: (zischen(T.PILOT - T.GAS + 0.6, rng(455)), 0.0), -14, p=-0.2, send=0.2))
    add(Cue(T.PILOT - 0.05, "schreck", "der Freiwillige erschrickt ('Pilot')", lambda: (G.oof(rng(549), "oh"), 0.0), -12, p=0.15, send=0.15))
    # ------------------------------------------------ Szene 5: Start, Jubel
    for tm, nm in [(T.START1, "erster Ballon"), (T.NOCH1, "zweiter Ballon"), (T.NOCH2, "dritter Ballon")]:
        add(Cue(tm, "abheben", f"{nm} hebt ab: Leinen knarren, Korb ächzt", (lambda r=rr(): (G.creak(0.9, r, 70, 120, G.WOOD, rough=0.18), 0.0)), -14, send=0.2))
    add(Cue(s(5)[0] + 0.3, "menge", "Zuschauer auf dem Platz: Gemurmel", lambda: (_murmur(T.JUBEL - s(5)[0], rng(574), 16), 0.0), -14, lpf=3600, send=0.3))
    add(Cue(T.JUBEL, "jubel", "Jubel auf 'noch einer'", lambda: (_cheer(3.4, rng(660)), 0.0), -7, lpf=5000, send=0.3))
    # ------------------------------------------------ Szenen 6-7: über den Linien, Salve
    add(Cue(s(6)[0], "wind_hoch", "Wind am Korb in der Höhe", lambda: (G.whoosh(2.5, rng(718), 0.5, 300, 1500, 0.9, 0.6, 0.3), 0.5), -16, send=0.1))
    add(Cue(T.SALVE, "salve", "preussische Gewehrsalve nach oben ('schiessen')", lambda: (gewehr_salve(rng(835)), 0.0), -3, send=0.35))
    # ------------------------------------------------ Szene 8: Krupp
    add(Cue(T.AMBOSS, "amboss", "Hammer auf den Amboss ('bauen')", lambda: (G.hammer_hit(rng(985), 1.2), 0.0), -4, p=-0.3, send=0.3))
    add(Cue(T.ROLLEN, "rollen", "Ballonkanone rollt auf dem Wagen herein ('Nur für Ballone')", lambda: (rumpeln(1.4, rng(1000)), 0.0), -10, p=0.3, send=0.25))
    # ------------------------------------------------ Szenen 9-12: Nacht
    add(Cue(T.NACHT + 0.5, "leinen_nacht", "Ballon löst sich leise: Leinen knarren", lambda: (G.creak(1.2, rng(1042), 60, 100, G.WOOD, rough=0.15) * 0.6, 0.0), -18, send=0.25))
    add(Cue(T.EULE, "eule", "ein Waldkauz ruft (der Wachposten sieht nichts)", lambda: (eule(rng(1120)), 0.0), -15, p=0.5, lpf=3000, send=0.4))
    add(Cue(T.START_VO, "abheben_vo", "'Ville d'Orléans' hebt ab", lambda: (G.creak(1.0, rng(1270), 70, 120, G.WOOD, rough=0.18), 0.0), -15, send=0.25))
    # ------------------------------------------------ Szene 13: Landung im Schnee
    add(Cue(T.AUFPRALL - 0.9, "schleifen", "Korb schleift über den Schnee", lambda: (schleifen(0.95, rng(1388)), 0.0), -10, p=-0.3, send=0.15))
    add(Cue(T.AUFPRALL, "aufprall", "Aufprall im Schnee ('landet')", lambda: (schnee_aufprall(rng(1415)), 0.0), -2, send=0.3))
    add(Cue(T.AUFPRALL + 0.15, "uff", "ein Pilot: 'Uff!'", lambda: (G.oof(rng(1416), "oof"), 0.0), -9, p=0.2, send=0.2))
    add(Cue(T.AUFPRALL + 0.3, "huelle_zusammen", "die Hülle fällt seufzend zusammen", lambda: (stoff(2.2, rng(1418), deflate=True), 0.0), -13, p=-0.2, send=0.25))
    # ------------------------------------------------ Szene 14: Karte
    add(Cue(T.KARTE, "wind_karte", "Wind zieht nach Norden über die Karte", lambda: (G.whoosh(2.4, rng(1482), 0.9, 250, 1800, 0.9, 0.8, 0.4), 0.9), -12, send=0.15))
    # ------------------------------------------------ Szenen 15-16: Pusteblume, Morph
    add(Cue(T.PUSTEN, "pusten", "das Kind pustet ('losfliegt')", lambda: (pusten(rng(1632)), 0.0), -9, p=0.1, send=0.1))
    add(Cue(T.WIND, "boe", "Windböe trägt die Samen quer weg ('wo sie landet')", lambda: (G.whoosh(1.4, rng(1697), 0.45, 300, 2200, 0.9, 0.35, 0.3), 0.45), -10, send=0.15))
    add(Cue(T.MORPH + 0.2, "funkeln", "der Samen wird zum Ballon", lambda: (funkeln(rng(1726)), 0.0), -14, p=0.2, send=0.4))
    # ------------------------------------------------ Szenen 17-19: Finale, Schnee, Küste
    add(Cue(T.FINALE, "jubel_finale", "ferner Jubel über Paris", lambda: (_cheer(3.4, rng(1834)), 0.0), -14, lpf=3500, send=0.4))
    k = T.SCHNEE + 0.2
    while k < s(18)[1] - 0.2:
        add(Cue(k, "schritt", "Briefträger stapft durch den Schnee", (lambda r=rr(): (schritt_schnee(r), 0.0)), -14, p=-0.1, send=0.1, group="schritte"))
        k += 0.56
    add(Cue(a19 + 0.1, "sack_wasser", "nasser Sack aus dem Meer gezogen", lambda: (G.bubbles(0.8, rng(2066), 60, 300, 1800, (0.006, 0.025)) * 0.8, 0.0), -12, p=0.2, send=0.15))
    add(Cue(a19 + 0.3, "tropfen", "es tropft vom Sack", lambda: (tropfen(T.DUR - a19 - 0.5, rng(2067)), 0.0), -18, p=0.15, send=0.1))
    # ------------------------------------------------ Überblendungen
    for sid in (9, 15, 17, 18):
        add(Cue(s(sid)[0], "whoosh_xfade", f"Überblendung in Szene {sid}", (lambda r=rr(): (G.whoosh(0.8, r, 0.32, 300, 1600, 0.9, 0.22, 0.1), 0.32)), -14, send=0.15))
    return C


# ================================================================ helpers for composite cues
def _cut(gen, dur, fin, fout):
    def g():
        x, a = gen()
        return fades(x, fin, fout), a
    return g


def _env(gen, dur, fin, fout):
    return _cut(gen, dur, fin, fout)


def _golden(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.7, 0.1, 650)
    x += st(lp(bp(colored(n, r, 0.8), 150, 1400, 1), 1200) * 0.35)
    x += pan(G.bird_chirps(dur, r, 0.35, "blackbird") * 0.06, -0.5)
    x += pan(G.bird_chirps(dur, r, 0.25, "blackbird") * 0.04, 0.6)
    x += widen(G.crickets(dur, r, 3) * 0.008, r, 9, 1.0)
    return x


def _flash(r):
    dur = 0.75
    y = G.whoosh(dur, r, 0.33, 500, 4200, 0.9, 0.09, 0.4)
    t = tt(dur)
    boom = np.where(t > 0.33, np.exp(-(t - 0.33) / 0.12) * np.sin(2 * np.pi * 62 * (t - 0.33)), 0) * 0.8
    return widen(y + boom, r, 12, 0.9), 0.33


def _murmur(dur, r, voices, early=False):
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        kind = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if kind < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if kind < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
        y = lp(y, r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    if early:
        for k in range(4):
            h = G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18))
            place(out, pan(lp(h, 3000, 1) * 0.5, r.uniform(-0.8, 0.8)), r.uniform(0.2, 1.6))
    return fades(out, 0.25, 0.8)


def _cheer(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for v in range(26):
        kid = v % 6 == 5
        base = r.uniform(270, 340) if kid else (r.uniform(105, 160) if v % 2 else r.uniform(180, 250))
        scale = 1.3 if kid else (1.0 if v % 2 else 1.15)
        for rep in range(1 + int(r.uniform() < 0.4)):
            h = G.hurrah(r, base * r.uniform(0.97, 1.05), scale, kid)
            tm = r.uniform(0.25, 1.1) + rep * r.uniform(0.75, 1.0)
            place(out, pan(lp(h, 4000, 1) * r.uniform(0.35, 1.0), r.uniform(-0.9, 0.9)), tm)
    env = np.interp(t, [0, 0.4, 1.0, 1.9, 3.4], [0.0, 0.5, 1.0, 0.75, 0.0])
    out += G.applause(dur, r, 40, env) * 0.9
    return fades(out, 0.05, 0.5)


def _bounces(r):
    y = np.zeros(ns(0.6))
    for k, (tm, a) in enumerate([(0.0, 1.0), (0.11, 0.45), (0.19, 0.25), (0.24, 0.12)]):
        c = G.clink(r, r.uniform(2600, 3400), 0.12) * a
        y[ns(tm): ns(tm) + len(c)] += c[: len(y) - ns(tm)]
    return y


def _scuffle(r):
    y = np.zeros((2, ns(0.6)))
    for k in range(18):
        s = G.stroll_step(r, r.uniform(0.6, 1.2)) * r.uniform(0.3, 1.0)
        place(y, pan(s, r.uniform(-0.6, 0.6)), r.uniform(0, 0.3))
    return y


def _whoas(r):
    out = np.zeros((2, ns(0.75)))
    for v in range(9):
        w = G.whoa(r, dur=r.uniform(0.35, 0.5))
        place(out, pan(w * r.uniform(0.4, 1.0), r.uniform(-0.8, 0.8)), r.uniform(0.0, 0.18))
    return out


def _splashes(r):
    out = np.zeros((2, ns(2.8)))
    for k, (p, g, dt) in enumerate([(0.0, 1.0, 0.0), (-0.55, 0.75, 0.025), (0.5, 0.7, 0.04), (-0.3, 0.55, 0.06), (0.35, 0.5, 0.075), (0.75, 0.35, 0.09)]):
        s = G.splash_big(r)
        if k:
            s = lp(s, 9000, 1)
        place(out, pan(s * g, p), dt)
    return out


def _oofs(r):
    out = np.zeros((2, ns(0.9)))
    kinds = ["oof", "oof", "ugh", "oh", "oof", "ow", "ugh", "oof", "oh", "oof", "ugh", "ow"]
    for v, k in enumerate(kinds):
        o = G.oof(r, k)
        tm = abs(r.normal(0.06, 0.08)) + (0.0 if v < 5 else 0.1)
        place(out, pan(o * r.uniform(0.45, 1.0), r.uniform(-0.85, 0.85)), min(tm, 0.45))
    return out


def _groans(r, parts):
    out = np.zeros((2, ns(0.9)))
    for tm, kd, g in parts:
        o = G.oof(r, kd, base=r.uniform(90, 125), scale=r.uniform(0.95, 1.05))
        place(out, pan(o * g, r.uniform(-0.6, 0.6)), tm)
    return out


def _debris(r):
    out = np.zeros((2, ns(1.2)))
    for k in range(7):
        knock = modal(0.3, [(r.uniform(180, 320), 1.0, 0.04), (r.uniform(450, 900), 0.6, 0.02), (r.uniform(1200, 2400), 0.3, 0.01)], r)
        sp = G.bubbles(0.3, r, 120, 400, 2200, (0.005, 0.02), np.exp(-tt(0.3) / 0.08)) * 0.5
        place(out, pan((knock + sp) * r.uniform(0.3, 1.0), r.uniform(-0.8, 0.8)), r.uniform(0, 0.8))
    return out


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels).
    on_event(cue, x, t0) is called with every placed (dry) event, for analysis."""
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    valley = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, valley)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
