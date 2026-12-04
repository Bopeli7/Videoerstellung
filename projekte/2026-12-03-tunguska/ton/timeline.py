# Bild-Zeitplan "Tunguska 1908" für den Ton (gespiegelt aus src/videos/tunguska/plan.ts, szene.ts, figuren.ts).
import json
import os

FPS = 30
TOTAL = 2020
DUR = TOTAL / FPS            # 67.333 s
fr = lambda f: f / FPS

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

_sz = json.load(open(os.path.join(ROOT, "stimme", "szenen.json"), encoding="utf-8"))
SHOTS = {s["id"]: (s["a"], s["b"]) for s in _sz["scenes"]}
FLASH = fr(136)              # weisser Blitz nach dem Hook
XFADE = {10: 8, 18: 8, 20: 8}

LAMPE = fr(106)              # Schnitt auf die erloschene Laterne
FB0, FB1 = fr(140), fr(392)  # Feuerball zieht heran
KNALL = fr(392)              # Explosion ("zerreisst")
RING = fr(430)               # Druckring aus der Luft (Szene 4)
HEISS = fr(643)              # "Plötzlich wird es so heiss"
DRUCK = fr(760)              # Druckwelle am Handelsposten
WALD = fr(812)               # Wald fällt (Szene 8)
KALENDER = fr(950)
KULIK = fr(1054)
NOTIZ = fr(1119)
KEINEN = fr(1217)
MASTEN = fr(1332)
RUECK = fr(1440)             # Rückblende-Explosion
FOEHN = fr(1509)
NACHT = fr(1684)
GRABEN = fr(1832)
SCHLUSS = fr(1906)


def shot_t(i):
    a, b = SHOTS[i]
    return fr(a), fr(b)


def words(path):
    return json.load(open(path, encoding="utf-8"))
