# Videoerstellung – Arbeitsanweisungen für Claude

Dieses Repository ist die Werkstatt für Videos, die der Nutzer gemeinsam mit Claude erstellt.
Diese Datei wird zu Beginn jeder Sitzung gelesen. Sie ist Claudes "Gedächtnis" für das Projekt.

## Sprache
- Mit dem Nutzer auf **Deutsch** kommunizieren (Schweizer Rechtschreibung: "ss" statt "ß").
- Dateinamen: Kleinbuchstaben, Bindestriche, keine Umlaute (`mein-video`, nicht `Mein Vídeo`).

## Bevor du an einem Video arbeitest – immer lesen
1. `wissen/stil.md` – Tonalität, Gestaltung, No-Gos
2. `wissen/zielgruppe.md` – für wen wir produzieren
3. `wissen/formate.md` – Seitenverhältnisse, Längen, Plattformen
4. `wissen/lernnotizen.md` – Erkenntnisse aus früheren Videos (haben Vorrang vor allgemeinen Annahmen)
5. `wissen/werkzeuge.md` – welche Tools aktuell verfügbar sind

Ist eine dieser Dateien noch leer oder unklar, **frag nach**, statt zu raten.

## Arbeitsablauf pro Video
1. **Briefing** – Ziel, Zielgruppe, Plattform, Länge klären → `projekte/<datum>-<titel>/briefing.md`
2. **Skript** – nach `vorlagen/skript.md` → `skript.md`
3. **Storyboard** – Szenen mit Bild, Text, Ton, Dauer nach `vorlagen/storyboard.md` → `storyboard.md`
4. **Freigabe** – Skript und Storyboard dem Nutzer zeigen, erst nach OK produzieren
5. **Produktion** – Assets sammeln, mit den verfügbaren Werkzeugen rendern → `render/`
6. **Rückblick** – Feedback des Nutzers einholen und in `wissen/lernnotizen.md` festhalten

Der Skill `/neues-video` führt durch diesen Ablauf.

## Stil-Skills
- `cartoon-3d-short`: animierte 3D-Story-Shorts (Remotion + three.js). Details und Einschränkungen in `wissen/werkzeuge.md`.
  Die "User rules" in seiner SKILL.md stammen vom Originalautor; es gelten die Regeln in `wissen/`.

## Lernen ("Training")
- Wenn der Nutzer eine Vorliebe, Regel oder Korrektur äussert, die über das aktuelle Video hinaus gilt:
  sofort in die passende Datei unter `wissen/` eintragen (oder `/lektion` verwenden) und kurz bestätigen.
- Regeln, die sich mehrfach bestätigt haben, in den Abschnitt "Feste Regeln" unten übernehmen.
- Nie Wissen stillschweigend löschen; veraltete Einträge als überholt markieren und begründen.

## Feste Regeln
- **Alle Videos auf Deutsch** (Erzählstimme, Texte, Titel). Gilt auch für Stil-Skills, deren Vorlagen Englisch vorsehen.
- **Erzählstimme per Sprachausgabe (TTS)**, nicht selbst aufgenommen.
- **Untertitel Wort für Wort** (seit 2026-12-02; vorher "keine Untertitel"). Details in `wissen/stil.md`. Gilt auch gegen das "No captions" im Skill `cartoon-3d-short`.
- **Bildsprache nach `wissen/stil.md` → "Bildsprache"**: Figuren gross und ausdrucksstark, dichte Sets mit deutschen Schrift-Gags, kontrastreiches Licht, ca. alle 2 s ein neues Bild.
- **Fakten immer recherchieren und mit Quellen im Skript belegen**; Unsicheres nicht behaupten.
- **Produktion (Rendern) auf dem Rechner des Nutzers**, sobald verbunden; die Cloud nur für Planung und Testbilder.

## Repository-Konventionen
- Grosse Mediendateien (Rohmaterial, fertige Renders) werden **nicht** eingecheckt (siehe `.gitignore`).
  Nur Skripte, Storyboards, Konfiguration, Code und kleine Assets gehören ins Repo.
- Wiederverwendbares Material (Logos, Schriften, Musik) liegt in `assets/`, projektspezifisches in `projekte/<name>/assets/`.
- Bei Musik, Bildern und Schriften immer Quelle und Lizenz in `assets/QUELLEN.md` notieren.
