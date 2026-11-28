# Werkzeuge

Welche Tools Claude für die Produktion zur Verfügung stehen. Bei neuen Anbindungen hier aktualisieren.

| Werkzeug | Zweck | Status |
|---|---|---|
| Texteditor / Repo | Briefing, Skript, Storyboard | ✅ verfügbar |
| FFmpeg | Schneiden, Zusammenfügen, Untertitel, Audio | ✅ lokal installiert (winget, 9.1) und in der Cloud vorhanden |
| Remotion (React) + three.js | Animierte Videos per Code | ✅ eingerichtet in `werkzeuge/remotion/`; lokal auf dem Rechner des Nutzers getestet 2026-11-28 (Intel Arc 140V, `GL=angle`, ~7 s pro Still bei 0.5) |
| Sprachausgabe (TTS) | Voice-over + Wort-Zeitstempel | ✅ ElevenLabs angebunden (2026-11-28): Schlüssel in `.env` (nicht im Repo), Skript `werkzeuge/remotion/scripts/stimme.mjs` (stimmen / proben / erzeugen), Modell `eleven_v4`, liefert `words.json` direkt (kein Whisper nötig) |
| Bild-/Videogenerierung | KI-generiertes Bildmaterial | ⏳ noch nicht angebunden |
| Node.js, Python | Remotion, Ton-Skripte, QA | ✅ lokal installiert (Node 26 LTS, Python 3.12, 2026-11-28) |

Solange ein Werkzeug fehlt: Planung (Briefing, Skript, Storyboard) trotzdem vollständig erstellen,
damit die Produktion später direkt starten kann.

## Stil-Skills

### `cartoon-3d-short` – animierte Story-Shorts
Ort: `.claude/skills/cartoon-3d-short/` (Quelle: "Claude Animated Shorts", MIT-Lizenz)

- 55–70 s, Hochformat 1080×1920, 30 fps, Export 1440×2560
- 2D-Figuren mit Bohnenkopf in einer farbigen 3D-Welt mit Tusche-Konturen, Tiefenunschärfe und gleitender Kamera
- Erzählstimme, synthetisch erzeugte Soundeffekte und Marschmusik
- Vorlage: "The Bridge That Fell for a Song" (`templates/bridge/`)
- Pipeline: Fakten → Skript → Stimme mit Wort-Timings → Shot-Plan (`story.ts`) → Welt → Figuren → Post → Ton → Stills prüfen → Render → QA

**Benötigt:** Node, Remotion mit `@remotion/three`, Python 3, FFmpeg (in der Cloud-Umgebung vorhanden), Chromium
(`BROWSER_EXECUTABLE=/opt/pw-browsers/chromium`), eine Sprachaufnahme oder TTS sowie Speech-to-Text für `words.json`.
Optional: Kenney-CC0-Modelle unter `public/bridge/kenney/`; ohne sie fehlen nur Deko-Objekte.

**Achtung:**
- Die Regeln unter "User rules" in der `SKILL.md` stammen vom ursprünglichen Autor (z. B. "English only", "No captions").
  Für dieses Projekt gelten unsere Regeln in `wissen/`. Bei Widerspruch haben sie Vorrang.
- `references/frames/` und `references/sheets/` sind Bilder eines fremden Kanals, nur zum privaten Stilstudium.
  Sie sind per `.gitignore` vom Repo ausgeschlossen und dürfen nicht veröffentlicht werden.
  Die Messberichte (`references/reports/`, `STYLE_BIBLE.md`) sind im Repo.
- Geschichte, Figuren und Stimme sind immer eigene. Die Referenzen dienen nur dem Look.

**Anpassung für Deutsch:**
- Tempo: ~3.0–3.3 Wörter/s statt 3.7. Das Timing ergibt sich ohnehin aus `words.json` der deutschen Aufnahme.
- Skript-Formel übertragen, nicht übersetzen: Hook als Paradox im ersten Satz; "You see," → z. B. "Der Grund:" / "Das Problem:";
  "Luckily … / Unluckily …" → "Zum Glück … / Zum Pech …"; Pointe im letzten Satz.
- Schilder, Plakate oder Texte in der 3D-Welt ebenfalls auf Deutsch.
- Die Spracherkennung für `words.json` muss Deutsch können (z. B. Whisper).
