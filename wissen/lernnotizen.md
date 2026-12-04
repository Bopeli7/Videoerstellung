# Lernnotizen

Erkenntnisse aus Feedback und abgeschlossenen Videos. Neueste oben.
Format: `- JJJJ-MM-TT – [Kategorie] Erkenntnis (Anlass)`
Kategorien: Stil, Inhalt, Technik, Ablauf

- 2026-12-03 – [Stil] Rückblick «Ballonpost» v3: Nutzer findet die Version «nicht schlecht», aber die Qualität in den Details reicht noch nicht an die Referenzvideos heran. Ursachen (eigene Einschätzung): alle Sets aus einfachen Boxen und Kacheltexturen gebaut, kaum modellierte Requisiten, wenig Material-Glanz, Figuren ohne Kleidungsdetails, 6 Welten für 72 s = zu wenig Zeit pro Welt. Für das nächste Video: weniger Schauplätze (2–3), dafür jeder detailreich; CC0-Modellsammlungen für Requisiten prüfen; pro Welt eine Detail-Runde mit Testbildern.
- 2026-12-02 – [Stil] Vergleich «Ballonpost» v2 mit einem Referenzvideo im selben Stil: Ton gleichwertig (−15 vs −14 LUFS), aber im Bild klar schwächer: Figuren zu klein und steif in leeren Flächen, Sets karg, Licht flach-pastellig, wenig Effekte, zu wenig Bildwechsel, keine Untertitel. Nutzer: alle Punkte als Regeln übernehmen → `wissen/stil.md` (Bildsprache, Untertitel, Rhythmus).
- 2026-12-02 – [Ablauf] Für das nächste Video schon im Storyboard pro Szene festlegen: Einstellungsgrösse (nah/halbnah bevorzugt), welche Figuren mit welcher Pose und welchem Requisit, welcher Schrift-Gag im Set. So werden leere Weitwinkel gar nicht erst geplant.
- 2026-12-02 – [Technik] Vollrender 2K: `--scale=1.3333333333333333` (exakt 4/3) verwenden. Mit `--scale 1.3333` aus der Vorlage bricht Remotion ab (Höhe 2559.94 ist keine ganze Zahl). Auf der Intel-Arc-GPU (`--gl=angle`) dauert der Vollrender von 2'170 Frames nur ~5 Minuten.
- 2026-12-02 – [Technik] Ton-Pipeline der Vorlage läuft lokal in `werkzeuge/ton/.venv` (numpy, scipy); Skripte pro Projekt in `projekte/<name>/ton/`, Mix ~2 Minuten.
- 2026-11-28 – [Technik] Stimme «Daniel» (ElevenLabs, eleven_v4) spricht Deutsch nur ~2.3 Wörter/s (90 s für 204 Wörter). Lösung: lokal per `stimme.mjs tempo … 1.25` (atempo, Tonhöhe bleibt) auf ~2.8 Wörter/s, vom Nutzer akzeptiert. Bei der Skriptlänge künftig mit ~2.8 Wörter/s rechnen oder Tempo einplanen.
- 2026-11-28 – [Technik] Lokale Produktion eingerichtet: Node, Python, FFmpeg per winget; Remotion-Stills laufen auf der Intel-Arc-GPU mit `GL=angle` und `REMOTION_TMP=%LOCALAPPDATA%/remotion-tmp` (~7 s pro Still bei 0.5, statt 8–25 s in der Cloud). Kenney-Modelle fehlen weiterhin (nur Deko).
- 2026-11-28 – [Inhalt] Bei grossen Themen (z. B. ein ganzer Krieg) eine einzelne überraschende Episode daraus erzählen, nicht den Überblick. Erstes Beispiel: Ballonpost aus dem belagerten Paris. (❓ vom Nutzer noch zu bestätigen)
- 2026-11-28 – [Technik] Remotion-Projekt eingerichtet; Brücken-Vorlage rendert in der Cloud mit Software-WebGL (`GL=swangle`), ~8–25 s pro Still bei Faktor 0.5. Vollrender in der Cloud sehr langsam → Endrender lokal mit GPU planen.
- 2026-11-28 – [Stil] Videos werden auf Deutsch produziert (Wunsch des Nutzers). Überschreibt "English only" aus `cartoon-3d-short`.
- 2026-11-28 – [Technik] Skill `cartoon-3d-short` übernommen (Upload vom Nutzer). Vorlage für animierte Story-Shorts; noch nicht in dieser Umgebung getestet.
