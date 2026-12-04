// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightKey = "day" | "golden" | "night" | "hellnacht";
export const LIGHTS: Record<LightKey, LightPreset> = {
  day: {
    az: 75, el: 48, // v3: tiefere Schatten (shade, lift), mehr Kontrast
    lit: [1.62, 1.52, 1.32], shade: [0.2, 0.19, 0.3], lift: [0.03, 0.035, 0.08], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // Ballonpost: Mondnacht über Paris. Kühles, gedämpftes Mondlicht von schräg oben, tiefe blau-violette Schatten
  // (nie schwarz), Nebel = dunkles Horizontblau. Warme Lichtquellen (Laternen, Fenster) sind emissiv und blühen.
  night: {
    az: 110, el: 38,
    lit: [0.3, 0.36, 0.6], shade: [0.1, 0.11, 0.21], lift: [0.03, 0.04, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.55, 0.62, 0.86], charShade: 0.8, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.84, 1.0],
    blob: [0.55, 0.58, 0.7], actorShadow: false,
    top: "#0c1430", hor: "#2a3a66", skyCurve: [0.0, 0.5, 0.6], fog: "#24325c", fogNear: 30, fogFar: 340, sunDisc: "#000000",
    sunCol: "#b8c8ff", sunI: 1.2, sky: "#3a4a80", ground: "#1a1a2a", hemiI: 0.3,
    bias: -0.00025, normalBias: 0.015,
  },
  // Tunguska: die "helle Nacht" 1908 in Irland. Kein Mond, keine Lampe, und trotzdem lesbar hell: kühles, weiches Licht
  // von einem leuchtenden Himmel, tiefer Himmel dunkelblau, am Horizont ein blasses Gelbgrün.
  hellnacht: {
    az: 160, el: 22,
    lit: [0.4, 0.45, 0.6], shade: [0.13, 0.14, 0.24], lift: [0.04, 0.05, 0.1], lambert: 0.3, sideK: 0.86, term: 0.25,
    charTint: [0.78, 0.84, 0.95], charShade: 0.85, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.85, 0.88, 1.0],
    blob: [0.55, 0.58, 0.72], actorShadow: false,
    top: "#1c2a55", hor: "#e0e2bc", skyCurve: [0.0, 0.5, 0.6], fog: "#9aa6b6", fogNear: 40, fogFar: 420, sunDisc: "#000000",
    sunCol: "#d8e0ff", sunI: 1.4, sky: "#9fb0d0", ground: "#2a2a3a", hemiI: 0.35,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightKey, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#a9c6ea", "#86b2e8", "#548fdc", "#3a76d0", "#2257b8"], e: [0, 3, 8, 16, 40] }, // v3: satteres Blau
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.2, // v3: sattere Akzentfarben
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  night: {
    sky: { c: ["#2a3a66", "#22305a", "#18234a", "#111a3a", "#0a1028"], e: [0, 3, 8, 16, 40] },
    water: { near: "#16264a", mid: "#122040", far: "#1c2c54", crest: "#4a6aa0", trough: "#0a1430", glint: "#c8d8ff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#5a6a9a", mid: "#3e4c7a", shade: "#2a3560" },
    bounce: [0, 0, 0],
    sat: 0.72, // Mondlicht entsättigt: sonst leuchtet beschienenes Gras grell grün neben den Schattenfassaden
  },
  hellnacht: {
    sky: { c: ["#e6e4bc", "#c6d2c4", "#8aa0bc", "#41598c", "#1a2652"], e: [0, 4, 12, 26, 55] },
    water: { near: "#22304e", mid: "#2a3a5c", far: "#8a98a8", crest: "#c8d0d8", trough: "#141e36", glint: "#f0f0e0", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#d8dcc8", mid: "#9aa6b8", shade: "#5a6688" },
    bounce: [0, 0, 0],
    sat: 0.9,
  },
};
