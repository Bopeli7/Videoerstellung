# Alle Geräusche und Atmosphären von «Tunguska 1908» (Bausteine aus der Ballonpost übernommen) als Cue-Liste auf dem Bild-Zeitplan (timeline.py), gerendert in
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


# ================================================================ Tunguska: zusätzliche Klänge
def feuerball_rumpeln(dur, r):
    """näherkommendes Grollen des Feuerballs: tiefes Rauschen, das anschwillt, mit Knistern"""
    n, t = ns(dur), tt(dur)
    tief = lp(colored(n, r, 1.6), 220, 2) * (0.6 + 0.4 * smooth_noise(n, r, 2.0))
    knister = hp(colored(n, r, 0.0), 2500, 1) * (np.abs(smooth_noise(n, r, 30.0)) ** 3) * 0.5
    env = (t / dur) ** 2.2
    return fades((tief * 1.4 + knister) * env, 0.3, 0.02)


def grosse_explosion(r):
    """Explosion von Tunguska: Knall, Druckstoss, langes Nachrollen über den Wald"""
    x = kanone_boom(r, 2.2) * 1.2
    d = 7.0
    n, t = ns(d), tt(d)
    roll = lp(colored(n, r, 1.8), 160, 2) * np.clip(t / 0.2, 0, 1) * np.exp(-t / 2.4) * 1.6
    y = roll.copy()
    y[: len(x)] += x
    return fades(y, 0.0, 0.8)


def baeume_brechen(dur, r, dichte=14):
    """viele brechende Stämme plus Wind der Druckwelle"""
    n, t = ns(dur), tt(dur)
    out = np.zeros(n)
    for k in range(int(dur * dichte)):
        c = np.asarray(G.wood_crack(r), float)
        c = c if c.ndim == 1 else c.mean(0)
        place_mono(out, c * r.uniform(0.2, 0.8), r.uniform(0, dur - 0.3))
    wind = bp(colored(n, r, 0.8), 150, 2500, 1) * np.interp(t, [0, 0.3, dur], [0, 1, 0.3]) * 0.8
    return fades(out + wind, 0.02, 0.4)


def muecken(dur, r, anzahl=5):
    """Mückenschwarm: mehrere Sirren mit schwankender Tonhöhe"""
    n, t = ns(dur), tt(dur)
    out = np.zeros(n)
    for k in range(anzahl):
        f0 = r.uniform(480, 640)
        ff = f0 * (1 + 0.03 * smooth_noise(n, r, 3.0))
        ph = 2 * np.pi * np.cumsum(ff) / SR
        y = np.sign(np.sin(ph)) * 0.3 + np.sin(2 * ph) * 0.3
        out += bp(y, 400, 3000, 1) * (0.4 + 0.6 * np.abs(smooth_noise(n, r, 0.8)))
    return fades(out / anzahl, 0.3, 0.3)


def foehn_summen(dur, r):
    """Föhn: Motorbrummen plus Luftstrom"""
    n, t = ns(dur), tt(dur)
    motor = sum(np.sin(2 * np.pi * f * t) / k for k, f in enumerate([180, 360, 540, 720], 1)) * 0.25
    luft = bp(colored(n, r, 0.3), 800, 7000, 1) * 0.8
    return fades(motor + luft, 0.15, 0.2)


def bellen(r, n_b=3):
    y = np.zeros(ns(n_b * 0.32 + 0.3))
    for k in range(n_b):
        d = 0.18
        n, t = ns(d), tt(d)
        f = 380 + 140 * np.exp(-t / 0.04)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.06) + bp(colored(n, r, 0.5), 500, 2500, 1) * np.exp(-t / 0.05) * 0.6
        place_mono(y, x * r.uniform(0.8, 1.0), k * 0.3 + r.uniform(0, 0.04))
    return y


def glas_splittern(r):
    y = np.zeros(ns(1.4))
    for k in range(26):
        c = G.clink(r, r.uniform(2400, 6000), r.uniform(0.06, 0.2), 1.0)
        place_mono(y, c * r.uniform(0.3, 1.0), r.uniform(0, 0.9) ** 1.5)
    return y


def papier(dur, r, rate=6.0):
    y = np.zeros(ns(dur))
    k = 0.0
    while k < dur - 0.15:
        d = 0.12
        x = bp(colored(ns(d), r, 0.2), 1500, 8000, 1) * np.exp(-tt(d) / 0.04)
        place_mono(y, x * r.uniform(0.5, 1.0), k)
        k += 1 / rate
    return y


def schaufel(r):
    d = 0.5
    n, t = ns(d), tt(d)
    scrape = bp(colored(n, r, 0.4), 600, 4000, 1) * np.abs(smooth_noise(n, r, 25.0)) ** 2 * np.interp(t, [0, 0.1, 0.35, 0.5], [0, 1, 0.7, 0])
    plop = lp(colored(n, r, 1.0), 400, 1) * np.exp(-np.maximum(t - 0.35, 0) / 0.05) * (t > 0.35) * 0.8
    return fades(scrape + plop, 0.005, 0.05)


# ================================================================ Cue-Liste
def cues():
    C = []
    R = rng(1908)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    s = T.shot_t

    def nacht(dur, seed):
        return lambda: (fades(G.breeze(dur, rng(seed), 0.5, 0.08, 600) + widen(G.crickets(dur, rng(seed + 1), 3) * 0.012, rng(seed + 2), 9, 1.0), 0.3, 0.4), 0.0)

    def wald(dur, seed, voegel=0.35, fluss=0.0):
        def g():
            r = rng(seed)
            x = G.breeze(dur, r, 0.9, 0.12, 800)
            if voegel:
                x = x + pan(G.bird_chirps(dur, r, voegel, "blackbird") * 0.06, -0.5) + pan(G.bird_chirps(dur, r, voegel * 0.6, "sparrow") * 0.05, 0.6)
            if fluss:
                x = x + G.water_bed(dur, r, fluss, 0.6) * 0.5
            return fades(x, 0.3, 0.4), 0.0
        return g

    # ---------------- Atmosphären
    add(Cue(0.0, "amb_irland", "Hof der Sternwarte: Grillen, leiser Wind", nacht(T.FLASH, 1), -30, "bed", send=0.0))
    a, b = s(2)[0], s(4)[1]
    add(Cue(a, "amb_taiga_morgen", "Taiga im Morgengrauen: Vögel, Wind, Fluss an der Furt", wald(b - a, 2, 0.3, 0.6), -30, "bed", send=0.0))
    a, b = s(5)[0], s(7)[1]
    add(Cue(a, "amb_posten", "Handelsposten am Morgen: Vögel, Wind, Samowar brodelt", lambda a=a, b=b: (fades(wald(b - a, 5, 0.4)()[0] + pan(bp(colored(ns(b - a), rng(55), 0.5), 200, 900, 1) * np.abs(smooth_noise(ns(b - a), rng(56), 12.0)) ** 3 * 0.15, -0.3), 0.3, 0.3), 0.0), -29, "bed", send=0.0))
    a, b = s(8)[0], s(9)[1]
    add(Cue(a, "amb_wald_leer", "Wind über dem umgestürzten Wald", wald(b - a, 8, 0.0), -28, "bed", send=0.0))
    a, b = s(10)[0], s(14)[1]
    add(Cue(a, "amb_1927", "Taiga 1927: Wind, wenige Vögel", wald(b - a, 10, 0.15), -30, "bed", send=0.0))
    a, b = s(16)[0], s(17)[1]
    add(Cue(a, "amb_wiese", "Wiese: Wind, Vögel", wald(b - a, 16, 0.35), -31, "bed", send=0.0))
    a, b = s(18)[0], s(18)[1]
    add(Cue(a, "amb_nacht2", "helle Nacht: Grillen", nacht(b - a, 18), -30, "bed", send=0.0))
    a, b = s(19)[0], s(19)[1]
    add(Cue(a, "amb_moor", "Moor 1927: Wind, Mücken", wald(b - a, 19, 0.1), -30, "bed", send=0.0))
    a = s(20)[0]
    add(Cue(a, "amb_irland2", "Hof der Sternwarte: Grillen", nacht(T.DUR - a, 20), -30, "bed", send=0.0))

    # ---------------- Szene 1-4: Laterne, Feuerball, Explosion, Druckring
    add(Cue(0.6, "zeitung", "Zeitung raschelt", lambda: (papier(0.5, rng(101), 8) * 0.6, 0.0), -16, p=-0.1, send=0.1))
    add(Cue(T.LAMPE, "motten", "Motten an der dunklen Laterne", lambda: (muecken(1.0, rng(106), 2) * 0.5, 0.0), -20, p=0.3, send=0.1))
    add(Cue(T.FLASH, "blitz", "Rück-Swell in den weissen Blitz", lambda: _flash(rng(136)), -8, send=0.2))
    add(Cue(T.FB0, "feuerball", "Feuerball grollt heran (wird lauter bis zur Explosion)", lambda: (feuerball_rumpeln(T.FB1 - T.FB0, rng(140)), 0.0), -6, send=0.3, cut=T.KNALL))
    add(Cue(T.KNALL, "explosion", "Explosion über der Taiga ('zerreisst', Frame 392)", lambda: (grosse_explosion(rng(392)), 0.0), 0, send=0.4))
    add(Cue(T.RING, "druckring", "Druckwelle fegt über den Wald: Stämme brechen", lambda: (baeume_brechen(2.8, rng(430), 18), 0.0), -6, send=0.3))
    # ---------------- Szene 5-7: Handelsposten
    add(Cue(s(5)[0] + 0.4, "tasse", "Teelöffel klirrt in der Tasse", lambda: (G.clink(rng(520), 3200, 0.15) * 0.6, 0.0), -16, p=-0.2, send=0.1))
    add(Cue(T.HEISS, "hitze", "Hitzewelle: Zischen, das Hemd raucht", lambda: (zischen(T.DRUCK - T.HEISS, rng(643)) * 0.7, 0.0), -12, p=-0.2, send=0.15, cut=T.DRUCK))
    add(Cue(T.DRUCK, "druckwelle", "Druckwelle trifft den Posten", lambda: (kanone_boom(rng(760), 1.8), 0.0), -2, send=0.3))
    add(Cue(T.DRUCK + 0.05, "glas", "Fensterscheiben zersplittern", lambda: (glas_splittern(rng(761)), 0.0), -6, p=0.1, send=0.25))
    add(Cue(T.DRUCK + 0.15, "uff", "Semjonow: 'Uff!'", lambda: (G.oof(rng(762), "oof"), 0.0), -8, p=-0.3, send=0.15))
    add(Cue(T.DRUCK + 0.3, "hund", "der Hund bellt erschrocken", lambda: (bellen(rng(763)), 0.0), -10, p=0.4, send=0.2))
    add(Cue(T.DRUCK + 0.5, "aufprall_planken", "Semjonow landet auf den Planken", lambda: (G.hammer_hit(rng(764), 0.5) * 0.6, 0.0), -10, p=-0.4, send=0.15))
    # ---------------- Szene 8-10
    add(Cue(T.WALD, "wald_faellt", "der Wald fällt in Wellen um", lambda: (baeume_brechen(1.8, rng(812), 22), 0.0), -5, send=0.3))
    add(Cue(T.KALENDER, "kalender", "Kalenderblätter flattern", lambda: (papier(3.4, rng(950), 6), 0.0), -14, p=0.2, send=0.15))
    # ---------------- Szene 11-14: Kulik
    k = T.KULIK + 0.3
    while k < T.NOTIZ - 0.2:
        add(Cue(k, "schritt", "Schritte über Äste und Moos", (lambda r=rr(): (G.stroll_step(r, 0.9) * 0.7, 0.0)), -14, p=-0.1, send=0.1, group="schritte"))
        k += 0.55
    add(Cue(T.KULIK, "muecken", "Mückenschwarm um Kulik und die Träger", lambda: (muecken(T.MASTEN - T.KULIK, rng(1054), 6), 0.0), -18, p=0.2, send=0.05))
    add(Cue(T.NOTIZ, "bleistift", "Kulik notiert", lambda: (papier(0.6, rng(1119), 10) * 0.5, 0.0), -16, send=0.1))
    k = T.MASTEN + 0.2
    while k < s(14)[1] - 0.2:
        add(Cue(k, "klopfen", "Kulik klopft an einen kahlen Stamm", (lambda r=rr(): (klopfen(r, 1), 0.0)), -12, p=0.2, send=0.25, group="klopfen"))
        k += 0.9
    # ---------------- Szene 15-17: Rückblende, Föhn
    add(Cue(T.RUECK, "explosion2", "Rückblende: die Explosion von oben", lambda: (grosse_explosion(rng(1440)) * 0.7, 0.0), -4, send=0.4))
    add(Cue(T.FOEHN, "foehn", "Föhn läuft", lambda: (foehn_summen(s(17)[1] - T.FOEHN, rng(1509)), 0.0), -13, send=0.05, cut=s(17)[1] + 0.1))
    # ---------------- Szene 19-20
    k = T.GRABEN + 0.3
    while k < s(19)[1] - 0.3:
        add(Cue(k, "graben", "Kulik gräbt im Moor", (lambda r=rr(): (schaufel(r), 0.0)), -12, p=-0.2, send=0.1, group="graben"))
        k += 0.72
    add(Cue(T.SCHLUSS + 0.2, "umblaettern", "der Herr blättert um", lambda: (papier(0.4, rng(1906), 6), 0.0), -14, p=-0.1, send=0.1))
    for sid in (10, 18, 20):
        add(Cue(s(sid)[0], "whoosh_xfade", f"Überblendung in Szene {sid}", (lambda r=rr(): (G.whoosh(0.8, r, 0.32, 300, 1600, 0.9, 0.22, 0.1), 0.32)), -15, send=0.15))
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
