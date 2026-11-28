# Remotion-Projekt

Produktionsumgebung für animierte Videos (Remotion 4 + three.js). Compositions werden in `src/Root.tsx` registriert,
jedes Video liegt unter `src/videos/<name>/`.

## Einrichten
```bash
cd werkzeuge/remotion && npm install
```

## Testbilder (Stills) rendern – Cloud-Umgebung ohne GPU
```bash
REMOTION_TMP=/tmp/remotion-tmp GL=swangle BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell \
  node scripts/bridge-stills.mjs out/bridge/x_ 100,450,800 0.5
```
- Lokal mit GPU: `GL` und `BROWSER_EXECUTABLE` weglassen bzw. den eigenen Chrome angeben.
- Tempo in der Cloud (Software-WebGL): ~8–25 s pro Still bei Faktor 0.5.

## Video rendern
```bash
npx remotion render src/index.ts BridgeShort out/bridge/video.mp4 --codec h264 --crf 16 --scale 1.3333 \
  --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell
```
In der Cloud ohne GPU ist ein vollständiger 2K-Render sehr langsam (Stunden). Für Endrenders besser
einen Rechner mit Grafikkarte verwenden oder zuerst mit `--scale 0.5` und `--frames=0-299` testen.

## Bekannte Punkte
- `public/bridge/kenney/*.glb` (Kenney-CC0-Modelle: Laternen, Stände, Bäume …) sind nicht enthalten; ohne sie
  fehlen nur Deko-Objekte. Quelle: kenney.nl (CC0).
- `npm run typecheck` meldet Typfehler in `Bridge.tsx` (bedingte `null`-Kinder im `EffectComposer`, neue Typen von
  @react-three/postprocessing 3). Rendern ist davon nicht betroffen.
