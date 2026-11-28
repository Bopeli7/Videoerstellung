# Shot-Plan: Die Ballonpost von Paris – v1 (2026-11-28)

Grundlage sind das freigegebene Storyboard und die fertige Stimme (ElevenLabs «Daniel», Tempo 1.25).
Die Zeiten sind exakt aus den Wort-Zeitstempeln berechnet: 2'170 Frames bei 30 fps = **72.3 s**.

- Daten für den Code: `werkzeuge/remotion/src/videos/ballonpost/plan.ts`
- Szenen-Zeiten neu berechnen (z. B. nach neuer Stimme): `node scripts/szenen.mjs 2026-11-28-ballonpost-paris` → `stimme/szenen.json`

## Szenen

| # | Frames | Zeit | Welt | Licht | Kamera-Takte (Wort → Bild) |
|---|---|---|---|---|---|
| 1 | 0–123 | 0:00.0–0:04.1 | Paris | Tag | Kanone nah · «Welt» Schnitt auf Ballon · «abzuschiessen» Schuss + Stoss |
| 2 | 123–320 | 0:04.1–0:10.7 | Paris | Tag | **Blitz** · Luftbild · «Preussen» Rückfahrt auf den Ring · «kein einziger Brief» Tor |
| 3 | 320–411 | 0:10.7–0:13.7 | Bahnhof | Tag | Halle weit · «Ballonfabriken» Push auf das Schild |
| 4 | 411–574 | 0:13.7–0:19.1 | Bahnhof | Tag | «Matrosen» Seile · «Gaswerke» Hülle · «wer sich traut» Freiwilliger, Punch auf «Pilot» |
| 5 | 574–718 | 0:19.1–0:23.9 | Paris | Tag | Ballon hebt ab · «noch einer» (664) · «noch einer» (693) |
| 6 | 718–818 | 0:23.9–0:27.3 | Paris | Tag | Herr mit Zylinder · «davon» Hutlüften über den Preussen |
| 7 | 818–924 | 0:27.3–0:30.8 | Paris | Tag | Salve auf «schiessen» + Stoss · «aber» Offizier schüttelt den Kopf |
| 8 | 924–1042 | 0:30.8–0:34.7 | Krupp | Tag | Plan · «bauen» Hammerschlag + Stoss · «Nur für Ballone» Kanone rollt ins Bild |
| 9 | 1042–1114 | 0:34.7–0:37.1 | Paris | **Nacht** | Überblendung · Ballon löst sich leise |
| 10 | 1114–1173 | 0:37.1–0:39.1 | Paris | Nacht | Wachposten mit Fernrohr · zufriedener Pilot |
| 11 | 1173–1265 | 0:39.1–0:42.2 | Paris | Nacht | Pilot ratlos, Karte verkehrt herum |
| 12 | 1265–1376 | 0:42.2–0:45.9 | Paris | Nacht | «Ville d'Orléans» steigt · «vier Säcken» Schwenk, Wegweiser «Tours» |
| 13 | 1376–1482 | 0:45.9–0:49.4 | Norwegen | Golden | Schneeland · «landet» Aufprall + Stoss · «In Norwegen» Elch |
| 14 | 1482–1555 | 0:49.4–0:51.8 | Europa | Golden | Karten-Landschaft, Windpfeile nach Norden |
| 15 | 1555–1726 | 0:51.8–0:57.5 | Wiese | Tag | Überblendung · «losfliegt» Kind pustet · «wo sie landet» Samen driftet weg |
| 16 | 1726–1834 | 0:57.5–1:01.1 | Wiese | Tag | Samen wird zum Ballon · «Postsäcken» Push |
| 17 | 1834–1976 | 1:01.1–1:05.9 | Paris | Golden | Überblendung · «sechsundsechzig» Kran hoch, viele Ballone |
| 18 | 1976–2066 | 1:05.9–1:08.9 | Norwegen | Golden | Überblendung · Briefträger im Schnee · «zugestellt» Push |
| 19 | 2066–2170 | 1:08.9–1:12.3 | Norwegen (Küste) | Golden | Fischer mit nassem Sack · «Meer» Übergabe, Ende |

**Überblendungen** bei den Szenen 9, 15, 17 und 18 (je 8 Frames), sonst harte Schnitte oder Gleitfahrten.
**Stösse** bei Kanonenschuss (Frame 94), Salve (835), Hammerschlag (985) und Aufprall im Schnee (1415).
**Musik** setzt bei Frame 576 ein, wird nachts leiser (1042), bricht beim Aufprall ab (1415) und kommt ab Szene 17 (1834) voll zurück.

## Was für die Produktion noch gebaut werden muss
Composition `BallonpostShort` (`src/videos/ballonpost/Ballonpost.tsx`), Szenensteuerung `szene.ts`, Zeitplan `plan.ts`.
Testbilder: `COMP=BallonpostShort node scripts/bridge-stills.mjs out/ballonpost/p_ <frames> 0.5` → Übersicht `paris-testbilder-v1.jpg`.

1. ✅ **Licht** «Nacht» in `lights.ts` und `grade.ts` (2026-11-28)
2. **Welten**: ✅ Paris (`paris.ts`: Gare du Nord, Platz, Haussmann-Häuser, Boulevard, Stadtmauer mit Porte de la Chapelle, preussische Lager, Laternen/Fenster nachts); offen: Bahnhofshalle, Krupp-Halle, Norwegen (Schnee + Küste), Wiese, Europa-Landschaft (zeigen vorerst Paris als Platzhalter)
3. ✅ **Ballon** (Hülle mit Bahnen und Netz, Leinen, Korb, Postsäcke «POSTES», Name «VILLE D'ORLÉANS») und **Krupp-Kanone** auf Wagen
4. **Figuren** in `toon.ts`/`cast.ts`: Pariser, Matrosen, Pilot, Herr mit Zylinder, Preussen mit Pickelhaube, Offizier, Briefträger, Fischer, Kind, Elch
5. **Kamera** (`story.ts`): die Takte oben als Kamera-Keys mit Positionen in den neuen Welten
6. Ton (Soundeffekte, Musik), Stills prüfen, Render, QA
