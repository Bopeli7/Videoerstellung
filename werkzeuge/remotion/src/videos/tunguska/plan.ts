// Zeitplan "Tunguska 1908" (Storyboard v1, freigegeben 2026-12-03). Frames aus der Stimme:
// projekte/2026-12-03-tunguska/stimme/szenen.json (ElevenLabs "Daniel", Tempo 1.25; `node scripts/szenen.mjs 2026-12-03-tunguska`).
import type { LightKey } from "../ballonpost/lights";

export const FPS = 30;
export const TOTAL = 2020; // 67.33 s

/** irland = Sternwarte Armagh bei Nacht · taiga = Wald am Fluss (1908 / 1927) · posten = Handelsposten Vanavara · wiese = Föhn-Vergleich */
export type Welt = "irland" | "taiga" | "posten" | "wiese";
/** Zustand der Taiga: 1908 vor/während der Explosion, 1927 umgestürzt und verwittert */
export type Taiga = "1908" | "1927";
export type ShotDef = { id: number; a: number; b: number; light: LightKey; welt: Welt; taiga?: Taiga; blast?: number; was: string };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 136, light: "hellnacht", welt: "irland", was: "Herr liest um Mitternacht Zeitung, die Laterne ist aus" },
  { id: 2, a: 136, b: 261, light: "golden", welt: "taiga", taiga: "1908", was: "Feuerball zieht über die Taiga" },
  { id: 3, a: 261, b: 426, light: "golden", welt: "taiga", taiga: "1908", blast: 392, was: "Rentiere im Morgennebel, Lichtblitz auf 'zerreisst'" },
  { id: 4, a: 426, b: 518, light: "golden", welt: "taiga", taiga: "1908", blast: 430, was: "Druckring rast über den Wald, Bäume kippen" },
  { id: 5, a: 518, b: 641, light: "day", welt: "posten", was: "Semjonow auf der Veranda" },
  { id: 6, a: 641, b: 731, light: "day", welt: "posten", was: "Hitze, das Hemd raucht" },
  { id: 7, a: 731, b: 800, light: "day", welt: "posten", was: "Druckwelle wirft ihn vom Stuhl" },
  { id: 8, a: 800, b: 866, light: "golden", welt: "taiga", taiga: "1908", blast: 812, was: "der Wald fällt in Wellen um" },
  { id: 9, a: 866, b: 937, light: "golden", welt: "taiga", taiga: "1908", blast: -999, was: "Wegweiser im leeren Wald: am Ende der Welt" },
  { id: 10, a: 937, b: 1054, light: "day", welt: "taiga", taiga: "1927", was: "Kalenderblätter auf einem Stumpf: 1908 -> 1927" },
  { id: 11, a: 1054, b: 1204, light: "day", welt: "taiga", taiga: "1927", was: "Kulik kämpft sich mit Trägern durch" },
  { id: 12, a: 1204, b: 1236, light: "day", welt: "taiga", taiga: "1927", was: "Kulik findet keinen Krater" },
  { id: 13, a: 1236, b: 1332, light: "day", welt: "taiga", taiga: "1927", was: "von oben: Stämme strahlenförmig nach aussen" },
  { id: 14, a: 1332, b: 1405, light: "day", welt: "taiga", taiga: "1927", was: "in der Mitte kahle Stämme wie Masten" },
  { id: 15, a: 1405, b: 1494, light: "golden", welt: "taiga", taiga: "1908", blast: 1440, was: "Rückblende: Explosion hoch über dem Wald" },
  { id: 16, a: 1494, b: 1563, light: "day", welt: "wiese", was: "Föhn von oben über der Wiese" },
  { id: 17, a: 1563, b: 1684, light: "day", welt: "wiese", was: "Halme: Mitte steht, aussen flach" },
  { id: 18, a: 1684, b: 1832, light: "hellnacht", welt: "irland", was: "leuchtender Himmel über Irland" },
  { id: 19, a: 1832, b: 1906, light: "day", welt: "taiga", taiga: "1927", was: "Kulik gräbt im Moor" },
  { id: 20, a: 1906, b: TOTAL, light: "hellnacht", welt: "irland", was: "Callback: der Herr liest weiter" },
];
/** Überblendungen beim Wechsel in die Szene (Frames) */
export const XFADE: Record<number, number> = { 10: 8, 18: 8, 20: 8 };
/** weisse Blitze: Übergang nach dem Hook und der Lichtblitz der Explosion */
export const FLASHES = [136, 392];
/** Stösse [Sekunden, Stärke]: Explosion, Druckwelle am Posten, fallender Wald, Rückblende */
export const KICKS: [number, number][] = [[392 / FPS, 1.0], [762 / FPS, 1.4], [838 / FPS, 0.6], [1442 / FPS, 0.7]];
