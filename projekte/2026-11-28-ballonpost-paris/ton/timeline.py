# Bild-Zeitplan der Ballonpost für den Ton (nur lesend gespiegelt aus src/videos/ballonpost/plan.ts und szene.ts):
# Szenen, Blitz, Stösse und die Frames der Ereignisse, auf die Geräusche und Musik fallen.
import json
import os

FPS = 30
TOTAL = 2170
DUR = TOTAL / FPS            # 72.333 s
fr = lambda f: f / FPS

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # Projektordner (stimme/ liegt dort)

_sz = json.load(open(os.path.join(ROOT, "stimme", "szenen.json"), encoding="utf-8"))
SHOTS = {s["id"]: (s["a"], s["b"]) for s in _sz["scenes"]}
FLASH = fr(123)
XFADE = {9: 8, 15: 8, 17: 8, 18: 8}

# Ereignisse (Frames aus plan.ts / szene.ts / figuren.ts)
SCHUSS = fr(94)            # Kanonenschuss "abzuschiessen"
TOR = fr(246)              # Schnitt ans Tor
BANNER = fr(360)           # Banner rollt sich ab
GAS = fr(455)              # Hülle bläht sich auf
PILOT = fr(549)            # "Pilot"
START1 = fr(574)           # erster Ballon hebt ab
NOCH1, NOCH2 = fr(662), fr(691)
JUBEL = fr(660)
HUT = fr(795)              # Hutlüften "davon"
SALVE = fr(835)
AMBOSS = fr(985)
ROLLEN = fr(1000)          # Kanone rollt herein
NACHT = fr(1042)
EULE = fr(1120)
PECH = fr(1181)
START_VO = fr(1270)        # "Ville d'Orléans" hebt ab
AUFPRALL = fr(1415)
KARTE = fr(1482)
PUSTEN = fr(1632)
WIND = fr(1697)
MORPH = fr(1726)
FINALE = fr(1834)
SCHNEE = fr(1976)
KUESTE = fr(2066)
UEBERGABE = fr(2125)


def shot_t(i):
    a, b = SHOTS[i]
    return fr(a), fr(b)


def words(path):
    return json.load(open(path, encoding="utf-8"))
