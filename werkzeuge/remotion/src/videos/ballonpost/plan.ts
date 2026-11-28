// Zeitplan "Die Ballonpost von Paris" (Storyboard v1, freigegeben 2026-11-28).
// Alle Frames stammen aus der Stimme: projekte/2026-11-28-ballonpost-paris/stimme/szenen.json
// (erzeugt mit `node scripts/szenen.mjs 2026-11-28-ballonpost-paris`; ElevenLabs "Daniel", Tempo 1.25).
// Ändert sich die Stimme, szenen.mjs neu laufen lassen und die Frames hier nachziehen.
//
// Dieser Plan ist die Vorlage für story.ts: Szenen (SHOTS), Kamera-Takte (BEATS, je ein Kamera-Key),
// Überblendungen, Blitz und Stösse. Die Kamerapositionen selbst kommen, sobald die Welten gebaut sind.
export const FPS = 30;
export const TOTAL = 2170; // 72.33 s

/** Licht: "night" ist neu gegenüber der Brücken-Vorlage (lights.ts braucht dafür ein eigenes Preset). */
export type Light = "day" | "golden" | "night";
/** Welten (je eine Bühne in world.ts / build.ts). */
export type Welt =
  | "paris" // Dächer, Stadttor, Bahnhofsplatz, Stadtrand mit preussischen Linien (Tag und Nacht)
  | "bahnhof" // Halle der Gare du Nord innen, Glasdach, Wartesaal
  | "krupp" // Werkhalle in Essen
  | "norwegen" // verschneites Hochland (Lifjell) und Küste mit Fischerboot
  | "wiese" // Vergleich Pusteblume
  | "europa"; // Landschaft als Karte, Ballon mit Windpfeilen

export type ShotDef = { id: number; a: number; b: number; light: Light; welt: Welt; was: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 123, light: "day", welt: "paris", was: "Hook: Krupp-Kanone zielt steil nach oben, Gegenschuss Ballon mit Postsack" },
  { id: 2, a: 123, b: 320, light: "day", welt: "paris", was: "Luftbild Paris, Rückfahrt auf den Belagerungsring; Briefträger am Tor, Wache schüttelt den Kopf" },
  { id: 3, a: 320, b: 411, light: "day", welt: "bahnhof", was: "Bahnhofshalle: Stoffbahnen statt Züge, Schild «Fabrique de ballons»" },
  { id: 4, a: 411, b: 574, light: "day", welt: "bahnhof", was: "Matrosen flechten Seile, Gasschlauch bläht Hülle, nervöser Freiwilliger" },
  { id: 5, a: 574, b: 718, light: "day", welt: "paris", was: "Ballon steigt vom Bahnhofsplatz auf, zwei weitere folgen" },
  { id: 6, a: 718, b: 818, light: "day", welt: "paris", was: "Herr mit Zylinder lüftet den Hut über verdutzten Preussen" },
  { id: 7, a: 818, b: 924, light: "day", welt: "paris", was: "Preussische Gewehrsalve nach oben, Offizier schüttelt den Kopf" },
  { id: 8, a: 924, b: 1042, light: "day", welt: "krupp", was: "Offizier mit Schnauz zeigt auf Plan, Ballonkanone rollt ins Bild" },
  { id: 9, a: 1042, b: 1114, light: "night", welt: "paris", was: "Paris bei Nacht, Ballon löst sich leise vom Boden" },
  { id: 10, a: 1114, b: 1173, light: "night", welt: "paris", was: "Wachposten mit Fernrohr sieht nichts; Pilot zufrieden" },
  { id: 11, a: 1173, b: 1265, light: "night", welt: "paris", was: "Pilot ratlos, Karte verkehrt herum, ringsum Dunkel" },
  { id: 12, a: 1265, b: 1376, light: "night", welt: "paris", was: "«Ville d'Orléans» steigt an der Gare du Nord auf, vier Postsäcke, Wegweiser «Tours»" },
  { id: 13, a: 1376, b: 1482, light: "golden", welt: "norwegen", was: "Snap: Ballon schleift über Schnee und kippt; Elch schaut zu" },
  { id: 14, a: 1482, b: 1555, light: "golden", welt: "europa", was: "Landkarten-Landschaft, Windpfeile ziehen nach Norden" },
  { id: 15, a: 1555, b: 1726, light: "day", welt: "wiese", was: "Kind pustet Pusteblume, Wind dreht die Samen quer weg" },
  { id: 16, a: 1726, b: 1834, light: "day", welt: "wiese", was: "Ein Samen wird im Flug zum Ballon mit Postsäcken" },
  { id: 17, a: 1834, b: 1976, light: "golden", welt: "paris", was: "Viele Ballone steigen über den Dächern auf, ziehen in alle Richtungen" },
  { id: 18, a: 1976, b: 2066, light: "golden", welt: "norwegen", was: "Norwegischer Briefträger stapft mit Postsack durch den Schnee" },
  { id: 19, a: 2066, b: TOTAL, light: "golden", welt: "norwegen", was: "Callback: Fischer zieht tropfenden Postsack aus dem Meer" },
];

/** Kamera-Takte: jeder Eintrag wird ein Key in CAMS (story.ts). cut = harter Schnitt, sonst Gleitfahrt (dur Frames,
 *  zentriert auf das Wort). Reaktionen im Bild landen 0-3 Frames vor ihrem Wort. */
export type Beat = { f: number; shot: number; cut?: boolean; dur?: number; wort: string; bild: string };
export const BEATS: Beat[] = [
  { f: 0, shot: 1, wort: "Die erste", bild: "Nah: Kanone auf Rädern, Kanonier mit Pickelhaube, Push-in" },
  { f: 44, shot: 1, cut: true, wort: "Welt", bild: "Gegenschuss: Ballon am Himmel, Briefe flattern aus dem Sack" },
  { f: 92, shot: 1, cut: true, wort: "abzuschiessen", bild: "Zurück auf die Kanone: Schuss, Stoss (KICK)" },
  { f: 123, shot: 2, cut: true, wort: "Herbst", bild: "Weisser Blitz, Luftbild über die Dächer (kein Eiffelturm)" },
  { f: 186, shot: 2, dur: 36, wort: "Preussen", bild: "Rückfahrt bis der Ring aus Zelten und Kanonen sichtbar ist" },
  { f: 246, shot: 2, cut: true, wort: "kein einziger Brief", bild: "Briefträger vor geschlossenem Tor, Wache schüttelt den Kopf" },
  { f: 320, shot: 3, cut: true, wort: "Also", bild: "Bahnhofshalle weit, Stoffbahnen statt Züge" },
  { f: 362, shot: 3, dur: 28, wort: "Ballonfabriken", bild: "Push auf Arbeiter, der das Schild über «Gare du Nord» zieht" },
  { f: 411, shot: 4, cut: true, wort: "Matrosen", bild: "Wartesaal: Matrosen flechten Seile" },
  { f: 461, shot: 4, cut: true, wort: "Gaswerke", bild: "Gasschlauch, Hülle bläht sich" },
  { f: 518, shot: 4, cut: true, wort: "wer sich traut", bild: "Nervöser Freiwilliger, Punch-Push auf «Pilot» (549)" },
  { f: 574, shot: 5, cut: true, wort: "Der erste Ballon", bild: "Bahnhofsplatz, erster Ballon hebt ab, Kamera steigt mit" },
  { f: 662, shot: 5, wort: "noch einer", bild: "Zweiter Ballon steigt ins Bild" },
  { f: 691, shot: 5, wort: "noch einer", bild: "Dritter Ballon steigt ins Bild" },
  { f: 718, shot: 6, cut: true, wort: "Sogar", bild: "Herr mit Zylinder im Korb" },
  { f: 783, shot: 6, dur: 28, wort: "Linien davon", bild: "Neigung nach unten auf verdutzte Preussen, Hutlüften auf «davon» (797)" },
  { f: 818, shot: 7, cut: true, wort: "Die Preussen", bild: "Reihe Soldaten, Gewehre nach oben, Salve auf «schiessen» (835, KICK)" },
  { f: 881, shot: 7, cut: true, wort: "aber", bild: "Offizier schüttelt den Kopf" },
  { f: 924, shot: 8, cut: true, wort: "Also lässt Moltke", bild: "Werkhalle Krupp, Offizier zeigt auf Plan" },
  { f: 983, shot: 8, cut: true, wort: "bauen", bild: "Amboss/Hammerschlag (KICK)" },
  { f: 1004, shot: 8, dur: 24, wort: "Nur für Ballone", bild: "Kanone rollt ins Bild, Punch-Push" },
  { f: 1042, shot: 9, wort: "Ab jetzt", bild: "Überblendung zur Nacht, Ballon löst sich leise" },
  { f: 1114, shot: 10, cut: true, wort: "Zum Glück", bild: "Wachposten mit Fernrohr" },
  { f: 1150, shot: 10, cut: true, wort: "keine Ballone", bild: "Zufriedener Pilot im Dunkeln" },
  { f: 1173, shot: 11, cut: true, wort: "Zum Pech", bild: "Gleicher Pilot, Gesicht kippt zu ratlos, Karte verkehrt" },
  { f: 1265, shot: 12, cut: true, wort: "Die Ville d'Orléans", bild: "Gare du Nord nachts, Ballon mit Aufschrift steigt" },
  { f: 1336, shot: 12, dur: 30, wort: "vier Säcken", bild: "Schwenk über die vier Postsäcke, Wegweiser «Tours»" },
  { f: 1376, shot: 13, cut: true, wort: "Fünfzehn Stunden", bild: "Hartes Schneeland, Ballon schleift heran" },
  { f: 1413, shot: 13, cut: true, wort: "landet", bild: "Aufprall im Schnee (KICK)" },
  { f: 1450, shot: 13, dur: 24, wort: "In Norwegen", bild: "Schwenk auf den zuschauenden Elch, Schild «Lifjell»" },
  { f: 1482, shot: 14, cut: true, wort: "Der Grund", bild: "Europa-Landschaft von oben, Windpfeile nach Norden" },
  { f: 1555, shot: 15, wort: "Stell dir", bild: "Überblendung: Wiese, Kind mit Pusteblume" },
  { f: 1630, shot: 15, cut: true, wort: "wann sie losfliegt", bild: "Kind pustet, Samen fliegen los" },
  { f: 1697, shot: 15, dur: 30, wort: "wo sie landet", bild: "Wind dreht die Samen quer weg, Kamera folgt einem Samen" },
  { f: 1726, shot: 16, wort: "Ein Ballon", bild: "Ohne Schnitt: der Samen wird zum Ballon" },
  { f: 1791, shot: 16, dur: 28, wort: "nur mit Postsäcken", bild: "Push auf die Postsäcke am Korb" },
  { f: 1834, shot: 17, wort: "Am Ende", bild: "Überblendung: Paris golden, viele Ballone steigen auf" },
  { f: 1860, shot: 17, dur: 40, wort: "sechsundsechzig", bild: "Kran nach oben, Ballone ziehen in alle Richtungen" },
  { f: 1976, shot: 18, wort: "Und die Post", bild: "Überblendung: Briefträger mit Pelzmütze im Schnee" },
  { f: 2039, shot: 18, dur: 24, wort: "zugestellt", bild: "Push auf den Postsack" },
  { f: 2066, shot: 19, cut: true, wort: "Sogar der Sack", bild: "Küste, Fischer zieht tropfenden Sack aus dem Meer" },
  { f: 2123, shot: 19, dur: 30, wort: "Meer", bild: "Fischer reicht Sack dem Briefträger, Ende auf dem letzten Wort" },
];

/** Überblendungen (Frames) beim Wechsel in die Szene: Ort/Zeit-Wechsel ohne Schnitt. */
export const XFADE: Record<number, number> = { 9: 8, 15: 8, 17: 8, 18: 8 };
/** weisser 4-Frame-Blitz nach dem Hook */
export const FLASH_AT = 123;
/** Stösse [Sekunden, Stärke]: Kanonenschuss, Salve, Hammerschlag, Aufprall im Schnee */
export const KICKS: [number, number][] = [[94 / FPS, 1.2], [835 / FPS, 0.6], [985 / FPS, 0.7], [1415 / FPS, 1.4]];
/** Musik: setzt ein, wird nachts reduziert, bricht beim Aufprall ab, kommt in Szene 17 voll zurück (für audio/timeline.py). */
export const MUSIK = { ein: 576, leise: 1042, stopp: 1415, voll: 1834, schluss: 2150 };
