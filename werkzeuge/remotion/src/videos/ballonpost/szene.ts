// Szenensteuerung "Die Ballonpost von Paris": Szenen aus plan.ts, Kameras, Ballonbahnen, Schärfentiefe, Stösse.
// Gleiche Kamera-Grammatik wie die Brücken-Vorlage (story.ts): Gleitfahrten als symmetrische Smootherstep-Bewegung,
// grosse Wechsel als harte Schnitte, jede Einstellung schiebt langsam nach (pushK), Stösse wechseln jedes Frame das
// Vorzeichen. Boden y = 0. Paris-Grundriss (paris.ts): Gare du Nord mit Front bei z = -45 (Blick nach +z), Platz davor,
// Boulevard nach +z, Stadtmauer (Ring r = 270) mit Tor auf der Boulevard-Achse, preussische Lager ab r ~ 330.
import { SHOTS as PLAN, BEATS, XFADE as PLAN_XFADE, FLASH_AT as PLAN_FLASH, KICKS as PLAN_KICKS, TOTAL as PLAN_TOTAL, FPS as PLAN_FPS, Welt, Light } from "./plan";

export const FPS = PLAN_FPS;
export const TOTAL = PLAN_TOTAL;
export const FLASH_AT = PLAN_FLASH;
export type V3 = [number, number, number];
export type { Welt, Light };

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- Grundriss ----------------
export const GARE_Z = -45; // Bahnhofsfront
export const LAUNCH: V3 = [0, 0, -20]; // Startplatz der Ballone auf dem Platz
export const MAUER_R = 270; // Stadtmauer (enceinte de Thiers)
export const TOR: V3 = [0, 0, MAUER_R]; // Tor auf der Boulevard-Achse
export const KANONE: V3 = [6, 0, 338]; // Krupp-Ballonkanone im Lager vor dem Tor
export const LAGER_R = 335;

// ---------------- Szenen ----------------
export type ShotDef = { id: number; a: number; b: number; light: Light; welt: Welt; fogNear?: number; fogFar?: number; sunAz?: number; sunEl?: number };
// Karte (14) und Schnee (Norwegen) bei Tageslicht: im Abendlicht wurden Karte und Schnee orange
const SONNE: Record<number, { sunAz: number; sunEl: number }> = { 13: { sunAz: 115, sunEl: 15 }, 18: { sunAz: 120, sunEl: 15 }, 19: { sunAz: 110, sunEl: 13 } }; // Schnee seitlich statt im Gegenlicht
export const SHOTS: ShotDef[] = PLAN.map((s) => ({ id: s.id, a: s.a, b: s.b, light: s.id === 14 || s.welt === "norwegen" ? "day" as Light : s.light, welt: s.welt, ...SONNE[s.id], ...(s.id === 2 ? { fogNear: 650, fogFar: 2000 } : s.id === 17 ? { fogNear: 120, fogFar: 800 } : s.id === 14 ? { fogNear: 700, fogFar: 2400 } : {}) }));
export const XFADE = PLAN_XFADE;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** Frame eines Stichworts aus plan.ts (BEATS), damit Kamera-Keys nie von der Stimme abweichen */
const beat = (shot: number, wort: string) => {
  const b = BEATS.find((x) => x.shot === shot && x.wort.startsWith(wort));
  if (!b) throw new Error(`Beat "${wort}" in Szene ${shot} fehlt`);
  return b.f;
};

// ---------------- Norwegen, Wiese, Europa: gemeinsame Grössen ----------------
/** Landeplatz der "Ville d'Orléans" in Norwegen (Welt norwegen) und die Küste */
export const LANDUNG: V3 = [-3, 0, 0];
export const KUESTE_Z = 40;
/** Pusteblume: Kopf in der Hand des Kindes (Welt wiese, Kind bei 0/0/0) */
export const BLUME: V3 = [0.32, 1.32, 0.12];
const T0_BLASEN = 1640 / 30, T0_WIND = 1697 / 30;
/** Flug eines Pusteblumen-Samens i: erst nach vorn oben gepustet, ab "wo sie landet" quer vom Wind weggetragen */
export const seedPos = (i: number, t: number): V3 => {
  const u = Math.max(0, t - T0_BLASEN - (i % 5) * 0.05);
  const a = (i * 2.39996) % (Math.PI * 2), sp = 0.35 + 0.25 * ((i * 7) % 5) / 5;
  const w = Math.max(0, t - T0_WIND), wind = 1.6 * w * w + 0.6 * w;
  return [BLUME[0] + Math.cos(a) * sp * u * 0.6 + wind * (0.8 + 0.1 * (i % 3)), BLUME[1] + 0.32 * u + 0.25 * Math.sin(a) * u + 0.6 * w, BLUME[2] + 0.45 * u + Math.sin(a) * 0.2 * u - 0.3 * w];
};
/** Europa-Karte: Grad -> Welt (Nord = -z), Massstab K Meter pro Breitengrad, Mitte 7.5 E / 52.5 N */
export const EU_K = 30;
export const geo = (lon: number, lat: number): [number, number] => [(lon - 7.5) * 0.616 * EU_K, -(lat - 52.5) * EU_K];
/** tatsächlicher Flug der "Ville d'Orléans": Paris -> Nordsee -> Telemark */
export const FLUG: [number, number][] = [[2.35, 48.85], [2.9, 50.6], [4.2, 53.0], [6.2, 56.0], [8.1, 58.3], [9.0, 59.5]];
export const flugAt = (u: number): [number, number] => {
  const x = Math.max(0, Math.min(0.999, u)) * (FLUG.length - 1), i = Math.floor(x), k = x - i;
  return [FLUG[i][0] + (FLUG[i + 1][0] - FLUG[i][0]) * k, FLUG[i][1] + (FLUG[i + 1][1] - FLUG[i][1]) * k];
};

// ---------------- Ballone ----------------
/** tilt = Kippen um die Blickachse (rad), squash = Hülle fällt zusammen (0..1), scale = Grösse (Morph Samen -> Ballon) */
export type Ballon = { pos: V3; name?: string; sway: number; sacks: number; seed: number; tilt?: number; squash?: number; scale?: number };
const BUOY = (t: number, t0: number, rate = 2.2, ease = 1.6) => { const x = Math.max(0, t - t0); return x < ease ? (rate * x * x) / (2 * ease) : rate * (x - ease / 2); };
/** Position der Ballone in Szene id zur Zeit t (Sekunden, Videozeit) */
export const ballonsAt = (id: number, t: number): Ballon[] => {
  const T = (f: number) => f / FPS;
  switch (id) {
    case 1: // Hook: ein Ballon hoch über dem Lager, die Kanone zielt auf ihn
      return [{ pos: [-30 + 2.2 * t, 150, 250 + 3 * t], sway: 0.6, sacks: 2, seed: 1 }];
    case 2: // Luftbild: einzelne Ballone über der Stadt (Hinweis auf das, was kommt)
      return [{ pos: [60 + 1.5 * t, 120, 40 + 2 * t], sway: 0.5, sacks: 2, seed: 2 }];
    case 5: { // drei Starts vom Platz: der zweite und dritte steigen auf "noch einer" ins Bild
      const t1 = T(beat(5, "Der erste")) - 0.3, t2 = T(beat(5, "noch einer")) - 1.4, t3 = t2 + (699 - 668) / FPS;
      return [
        { pos: [LAUNCH[0], 7.5 + BUOY(t, t1, 3.2), LAUNCH[2]], sway: 0.4, sacks: 4, seed: 5 },
        { pos: [-26, 7.5 + BUOY(t, t2, 3.6, 0.8), -8], sway: 0.4, sacks: 3, seed: 6 },
        { pos: [28, 7.5 + BUOY(t, t3, 3.6, 0.8), -14], sway: 0.4, sacks: 3, seed: 7 },
      ];
    }
    case 6: // der Minister fliegt über die Linien: Ballon zieht über das Lager nach Süden (+z)
      return [{ pos: [4, 95, LAGER_R - 30 + 5.5 * (t - T(718))], sway: 0.3, sacks: 2, seed: 8 }];
    case 7: // Salve: Ballon hoch und weit, ausser Reichweite
      return [{ pos: [-12 + 2 * (t - T(818)), 175, LAGER_R + 45], sway: 0.3, sacks: 2, seed: 9 }];
    case 9: // nachts: ein Ballon löst sich leise vom Platz
      return [{ pos: [LAUNCH[0], 7.5 + BUOY(t, T(1042) + 0.5, 1.4, 2.0), LAUNCH[2]], sway: 0.3, sacks: 3, seed: 10 }];
    case 10: case 11: // Pilot im Dunkeln (Nahaufnahme am Korb, Ballon hoch über der Stadt)
      return [{ pos: [20 + 1.6 * (t - T(1114)), 140, 60 + 2.4 * (t - T(1114))], sway: 0.35, sacks: 3, seed: 11 }];
    case 12: // die "Ville d'Orléans" steigt vor der Gare du Nord auf
      return [{ pos: [LAUNCH[0], 7.5 + BUOY(t, T(1265) + 0.4, 1.8, 1.8), LAUNCH[2] - 4], name: "VILLE D'ORLÉANS", sway: 0.35, sacks: 4, seed: 12 }];
    case 17: { // Folge: viele Ballone über den Dächern, in alle Richtungen
      const out: Ballon[] = [];
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39996 + 0.4, d = 40 + 22 * (i % 5), t0 = T(1834) - 1.5 - (i % 4) * 0.9;
        const u = Math.max(0, t - t0), h = 30 + 9 * (i % 6) + 2.6 * u;
        out.push({ pos: [Math.cos(a) * (d + 3.2 * u), h, -10 + Math.sin(a) * (d + 3.2 * u)], sway: 0.4, sacks: 2 + (i % 3), seed: 20 + i });
      }
      return out;
    }
    case 13: { // Norwegen: der Ballon schleift heran, setzt auf "landet" auf, kippt und fällt zusammen
      const t0 = T(1376), tl = T(1415) - 0.03, u = clamp01((t - t0) / (tl - t0));
      const x = LANDUNG[0] - 46 * (1 - u) ** 1.3, y = 7.5 + 26 * (1 - u) ** 2 + (t < tl ? 0.6 * Math.sin(t * 9) * (1 - u) : 0);
      const k = Math.max(0, t - tl);
      return [{ pos: [x + 2.2 * easeOut(k / 0.8), y, LANDUNG[2]], name: "VILLE D'ORLÉANS", sway: 0.8, sacks: 3, seed: 12, tilt: -1.25 * easeOut(k / 0.7), squash: 0.65 * easeOut(k / 2.2) }];
    }
    case 14: { // Europa-Karte: der Ballon zieht von Paris über die Nordsee nach Norwegen
      const [lo, la] = flugAt((t - T(1482)) / ((1555 - 1482) / FPS));
      const [x, z] = geo(lo, la);
      return [{ pos: [x, 40, z], sway: 0.2, sacks: 2, seed: 12, scale: 5 }];
    }
    case 16: { // der vorderste Samen wird zum Ballon: wächst um seinen Hüllenmittelpunkt
      const P = seedPos(0, t), s = 0.025 + 0.975 * smooth((t - T(1726)) / 1.6);
      const drift = Math.max(0, t - T(1726) - 1.2);
      return [{ pos: [P[0] + 1.5 * drift, P[1] + 7.5 + 2.6 * s + 2.2 * drift, P[2]], sway: 0.4, sacks: 4, seed: 1, scale: s }]; // Hüllenmitte = Samen, solange klein
    }
    case 18: case 19: // der zusammengefallene Ballon liegt im Schnee
      return id === 18 ? [{ pos: [LANDUNG[0] + 2.2, 7.5, LANDUNG[2]], name: "VILLE D'ORLÉANS", sway: 0, sacks: 0, seed: 12, tilt: -1.25, squash: 0.65 }] : [];
    default:
      return [];
  }
};

// ---------------- Kamera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const B = (id: number, f: number, i = 0) => ballonsAt(id, T(f))[i].pos;
/** Korb eines Ballons (Hülle 7.5 m über dem Korbboden) */
const korb = (p: V3): V3 => [p[0], p[1] - 7.5, p[2]];

// Szene 1: Kanone nah (tief, Lauf zeigt in den Himmel) -> Ballon am Himmel -> Kanone, Schuss
const S1a = (f: number) => dolly([KANONE[0] + 4.2, 1.1, KANONE[2] + 3.6], [KANONE[0], 2.2, KANONE[2] - 1.5], pushK(f, 0, 0.0028), { fov: 42, roll: -0.03 });
const S1b = (f: number) => { const b = B(1, f); return dolly(add(b, [14, -26, 22]), add(b, [0, -3, 0]), pushK(f, 44, 0.0025), { fov: 36, roll: 0.04 }); };
const S1c = (f: number) => dolly([KANONE[0] - 3.4, 1.6, KANONE[2] + 4.2], [KANONE[0] + 0.6, 3.4, KANONE[2] - 2.5], pushK(f, 92, 0.003, 0.007, 20), { fov: 40, roll: 0.035 });
// Szene 2: Luftbild über die Dächer -> Rückfahrt bis zum Belagerungsring -> am Tor
const S2a = (f: number) => zoom([-38, 62, -10], [6, 6, 150], 44, pushK(f, 123, 0.0015));
const S2b = (f: number) => zoom([-60, 600, -60], [0, 0, 220], 46, pushK(f, 186, 0.001)); // steil von oben: das Hallendach bleibt hinter der Kamera
const S2c = (f: number) => dolly([4.8, 1.65, TOR[2] - 31.5], [4.8, 1.5, TOR[2] - 25], pushK(f, 246, 0.0022), { fov: 40 }); // v3: halbnah, Briefträger + Wache
// Szene 5: Platz vor der Gare du Nord, Kamera steigt mit dem ersten Ballon; die anderen steigen ins Bild
const S5a = (f: number) => { const y = B(5, f)[1]; return dolly([16, 2.2 + 0.55 * (y - 7.5), 30], [0, 4 + 0.85 * (y - 7.5), -18], pushK(f, 574, 0.0018), { fov: 46 }); };
// v3: jubelnde Gruppe im Vordergrund, der Ballon steigt dahinter
const S5g = (f: number) => dolly([14, 1.55, 25], [6, 2.4, 10], pushK(f, 624, 0.0025), { fov: 46, roll: 0.03 });
// Szene 6: neben dem Korb in der Luft, dann Neigung hinunter auf die Linien ("davon")
const S6a = (f: number) => { const k = korb(B(6, f)); return dolly(add(k, [5.5, 1.2, -4.5]), add(k, [0, 1.3, 0]), pushK(f, 718, 0.0025), { fov: 38 }); };
const S6b = (f: number) => { const k = korb(B(6, f)); return { pos: add(k, [5.5, 4.0, -9.5]), look: add(k, [-3, -8, 8]), fov: 50, roll: -0.04 }; }; // Korb oben im Bild, darunter die Linien
// Szene 7: im Lager, Blick schräg nach oben (Salve), Ballon klein am Himmel
const S7a = (f: number) => dolly([5, 1.45, LAGER_R + 40.5], [1, 2.3, LAGER_R + 32], pushK(f, 818, 0.002), { fov: 44, roll: 0.03 }); // v3: nah an den Schützen
const S7b = (f: number) => dolly([-1, 1.6, LAGER_R + 13], [-3, 1.9, LAGER_R + 24], pushK(f, 881, 0.0025), { fov: 38 });
// Szene 9: Platz bei Nacht, Ballon löst sich
const S9a = (f: number) => { const y = B(9, f)[1]; return dolly([12, 2.0, 16], [0, 6.5 + 0.6 * (y - 7.5), -20], pushK(f, 1042, 0.0016), { fov: 44, roll: -0.02 }); };
// v3: Matrosen an den Leinen, nah
const S9s = (f: number) => dolly([1.6, 1.6, -10.5], [0.2, 2.4, -17], pushK(f, 1042, 0.0025), { fov: 46 });
// Szene 10: Wachposten blickt in den Nachthimmel (Gegenschuss auf das Lager) -> Pilot am Korb
const S10a = (f: number) => dolly([4.2, 1.5, LAGER_R + 8.5], [0.4, 3.4, LAGER_R - 8], pushK(f, 1114, 0.0025), { fov: 42 });
const S10b = (f: number) => { const k = korb(B(10, f)); return dolly(add(k, [3.6, 1.6, 3.0]), add(k, [0, 1.6, 0]), pushK(f, 1150, 0.003), { fov: 36 }); };
const S11a = (f: number) => { const k = korb(B(11, f)); return dolly(add(k, [2.8, 1.7, 2.4]), add(k, [0, 1.6, 0]), pushK(f, 1173, 0.0022), { fov: 34, roll: 0.04 }); };
const S11m = (f: number) => { const k = korb(B(11, f)); return dolly(add(k, [1.3, 1.55, 1.5]), add(k, [0, 1.35, 0]), pushK(f, 1215, 0.003), { fov: 30, roll: -0.04 }); }; // v3: Einschub auf die verkehrte Karte
// Szene 12: Gare du Nord bei Nacht, "Ville d'Orléans" steigt; Schwenk über die Säcke zum Wegweiser
const S12a = (f: number) => { const y = B(12, f)[1]; return dolly([20, 3.5, 22], [0, 9 + 0.4 * (y - 7.5), -26], pushK(f, 1265, 0.0016), { fov: 46 }); };
const S12p = (f: number) => { const k = korb(B(12, f)); return dolly(add(k, [2.4, 1.8, 3.0]), add(k, [0, 1.6, 0]), pushK(f, 1304, 0.003), { fov: 36 }); }; // v3: die zwei Piloten
const S12b = (f: number) => { const k = korb(B(12, f)); return dolly(add(k, [5, 0.6, 7]), add(k, [0, -0.4, 0]), pushK(f, 1336, 0.0025), { fov: 36, roll: -0.03 }); };
// Szene 17: golden, Kran über die Dächer, viele Ballone
const S17a = (f: number) => dolly([-30, 22, 70], [0, 40, -20], pushK(f, 1834, 0.0015), { fov: 46 });
const S17b = (f: number) => dolly([-55, 120, 150], [0, 50, -20], pushK(f, 1860, 0.001), { fov: 48 });
const S17g = (f: number) => dolly([14, 1.55, 25], [4, 4.5, -10], pushK(f, 1900, 0.0025), { fov: 48, roll: -0.03 }); // v3: Jubel auf dem Platz
// Szene 3-4: Bahnhofshalle (Welt bahnhof, Front bei z = 0, Halle nach -z)
const S3a = (f: number) => dolly([-6.5, 1.4, -46], [-7, 0.8, -53], pushK(f, 320, 0.0022), { fov: 46 }); // v3: Näherinnen nah, die Halle dahinter
const S3b = (f: number) => dolly([0.6, 6.2, -1.0], [-3.7, 7.8, -12], pushK(f, 362, 0.0025, 0.006, 30), { fov: 46, roll: -0.03 }); // Banner + Arbeiter auf der Leiter
const S4a = (f: number) => dolly([23.2, 2.25, -17.6], [27.3, 1.75, -22.6], pushK(f, 411, 0.0025), { fov: 42 }); // v3: nah an den Matrosen
const S4b = (f: number) => dolly([17, 3.2, -26], [6, 4.5, -40], pushK(f, 461, 0.002), { fov: 48, roll: 0.03 });
const S4c = (f: number) => dolly([17.4, 1.75, -27.6], [14.2, 1.6, -31.6], pushK(f, 518, 0.0022, 0.007, 30), { fov: 36, roll: -0.03 });
// Szene 8: Werkhalle Krupp (Welt krupp)
const S8a = (f: number) => dolly([2.2, 1.85, -3.0], [0.2, 1.45, -8.0], pushK(f, 924, 0.0025), { fov: 42 }); // v3: nah an Tisch und Plan
const S8b = (f: number) => dolly([-5.6, 1.4, -10.0], [-7.0, 1.25, -12.2], pushK(f, 983, 0.003), { fov: 40, roll: 0.03 });
const S8c = (f: number) => dolly([-2.5, 1.7, 4.5], [5, 1.6, -10], pushK(f, 1004, 0.002, 0.007, 30), { fov: 44 });
// Szene 13: Norwegen, Landung im Schnee, dann der Elch
const S13a = (f: number) => dolly([16, 2.6, 22], [-12, 7, 0], pushK(f, 1376, 0.0018), { fov: 48 });
const S13b = (f: number) => dolly([9, 1.9, 12], [-1.5, 2.6, 0], pushK(f, 1413, 0.0025), { fov: 46, roll: 0.04 });
const S13p = (f: number) => dolly([3.5, 1.2, 8], [0.4, 0.8, 2.4], pushK(f, 1425, 0.003), { fov: 42, roll: -0.03 }); // v3: benommene Piloten im Schnee
const S13c = (f: number) => dolly([9, 1.8, 12], [13, 1.7, -1], pushK(f, 1450, 0.002), { fov: 42, roll: -0.02 });
// Szene 14: Europa-Karte von Süden, hoch über Frankreich
const S14a = (f: number) => dolly([-70, 430, 380], [-30, 0, -60], pushK(f, 1482, 0.0012), { fov: 50 });
// Szene 15-16: Wiese, Kind mit Pusteblume; dann einem Samen nach, der zum Ballon wird
const S15a = (f: number) => dolly([2.3, 1.25, 4.4], [0, 1.0, 0], pushK(f, 1555, 0.0022), { fov: 40 });
const S15b = (f: number) => dolly([1.15, 1.15, 2.3], [0.15, 1.15, 0], pushK(f, 1630, 0.003), { fov: 34 });
const S15c = (f: number) => { const P = seedPos(0, T(f)); return { pos: add(P, [-1.2, -0.15, 2.2]), look: P, fov: 38, roll: 0.03 }; };
const S16a = (f: number) => {
  const P = seedPos(0, T(f)), u = smooth((f - 1726) / 50), b = ballonsAt(16, T(f))[0], s = b.scale ?? 1;
  const C: V3 = [b.pos[0], b.pos[1] - 7.5 + 15.4 * s, b.pos[2]]; // Hüllenmitte (Korbboden + 15.4 m x Grösse)
  const look: V3 = [P[0] + (C[0] - P[0]) * u, P[1] + (C[1] - P[1]) * u, P[2] + (C[2] - P[2]) * u];
  return { pos: add(look, [-1.2 - 22 * u, -0.15 - 6 * u, 2.2 + 30 * u]), look, fov: 38 + 6 * u, roll: 0.03 * (1 - u) };
};
const S16b = (f: number) => { const b = ballonsAt(16, T(f))[0]; const k = korb(b.pos); return dolly(add(k, [6, 1.5, 9]), add(k, [0, 0.4, 0]), pushK(f, 1791, 0.0025), { fov: 40 }); };
// Szene 18-19: Briefträger im Schnee, Fischer an der Küste
const S18a = (f: number) => dolly([2.0, 1.6, 22], [-1.2, 1.3, 13.5], pushK(f, 1976, 0.0022), { fov: 40 });
const S18b = (f: number) => dolly([1.2, 1.45, 19.5], [-0.8, 1.2, 15.5], pushK(f, 2039, 0.003), { fov: 36 });
const S19a = (f: number) => dolly([5.2, 1.8, 30.8], [0.5, 1.2, 39.4], pushK(f, 2066, 0.0022), { fov: 46 });
const S19b = (f: number) => dolly([4.0, 1.6, 33.6], [0.5, 1.3, 39.0], pushK(f, 2123, 0.0025), { fov: 42, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: beat(1, "Welt"), cut: true, s: S1b }, { f: beat(1, "abzuschiessen"), cut: true, s: S1c }],
  2: [{ f: 123, s: S2a }, { f: beat(2, "Preussen"), dur: 60, s: S2b }, { f: beat(2, "kein einziger"), cut: true, s: S2c }],
  5: [{ f: 574, s: S5a }, { f: 622, cut: true, s: S5g }, { f: beat(5, "noch einer"), cut: true, s: S5a }],
  6: [{ f: 718, s: S6a }, { f: beat(6, "Linien"), dur: 28, s: S6b }],
  7: [{ f: 818, s: S7a }, { f: beat(7, "aber"), cut: true, s: S7b }],
  9: [{ f: 1042, s: S9s }, { f: 1081, cut: true, s: S9a }],
  10: [{ f: 1114, s: S10a }, { f: beat(10, "keine Ballone"), cut: true, s: S10b }],
  11: [{ f: 1173, s: S11a }, { f: 1215, cut: true, s: S11m }],
  12: [{ f: 1265, s: S12a }, { f: 1304, cut: true, s: S12p }, { f: beat(12, "vier"), dur: 30, s: S12b }],
  17: [{ f: 1834, s: S17a }, { f: beat(17, "sechsundsechzig"), dur: 40, s: S17b }, { f: 1912, cut: true, s: S17g }],
  3: [{ f: 320, s: S3a }, { f: beat(3, "Ballonfabriken"), dur: 28, s: S3b }],
  4: [{ f: 411, s: S4a }, { f: beat(4, "Gaswerke"), cut: true, s: S4b }, { f: beat(4, "wer sich traut"), cut: true, s: S4c }],
  8: [{ f: 924, s: S8a }, { f: beat(8, "bauen"), cut: true, s: S8b }, { f: beat(8, "Nur"), cut: true, s: S8c }],
  13: [{ f: 1376, s: S13a }, { f: beat(13, "landet"), cut: true, s: S13b }, { f: 1425, cut: true, s: S13p }, { f: beat(13, "In Norwegen"), cut: true, s: S13c }],
  14: [{ f: 1482, s: S14a }],
  15: [{ f: 1555, s: S15a }, { f: beat(15, "wann sie"), cut: true, s: S15b }, { f: beat(15, "wo sie"), dur: 30, s: S15c }],
  16: [{ f: 1726, s: S16a }, { f: beat(16, "nur mit"), dur: 28, s: S16b }],
  18: [{ f: 1976, s: S18a }, { f: beat(18, "zugestellt"), dur: 24, s: S18b }],
  19: [{ f: 2066, s: S19a }, { f: beat(19, "Meer"), dur: 30, s: S19b }],
};

const KICKS = PLAN_KICKS;
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- Schärfentiefe ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 12 }, // Kanone nah
  { f: 44, cInf: 0 }, // Ballon am Himmel
  { f: 92, cInf: 12 },
  { f: 123, cInf: 0 }, // Luftbild
  { f: 246, cInf: 11, focus: () => [4.8, 1.6, TOR[2] - 25.5] }, // am Tor: Schärfe auf Briefträger und Wache
  { f: 320, cInf: 0 },
  { f: 718, cInf: 10, focus: (f) => korb(B(6, f)) }, // neben dem Korb
  { f: 783, dur: 28, cInf: 0 },
  { f: 881, cInf: 10 },
  { f: 924, cInf: 0 },
  { f: 1150, cInf: 12, focus: (f) => add(korb(B(10, f)), [0, 1.6, 0]) },
  { f: 1173, cInf: 13, focus: (f) => add(korb(B(11, f)), [0, 1.6, 0]) },
  { f: 1265, cInf: 0 },
  { f: 1336, dur: 30, cInf: 10, focus: (f) => korb(B(12, f)) },
  { f: 1376, cInf: 0 },
  { f: 1450, dur: 24, cInf: 7, focus: () => [13, 1.7, -1] }, // Elch
  { f: 1482, cInf: 0 },
  { f: 1555, cInf: 9, focus: () => [0, 1.2, 0] }, // Kind
  { f: 1630, cInf: 13, focus: () => [0.15, 1.2, 0] },
  { f: 1697, cInf: 10, focus: (f) => seedPos(0, T(f)) },
  { f: 1726, cInf: 10, focus: (f) => seedPos(0, T(f)) },
  { f: 1760, dur: 20, cInf: 0 },
  { f: 1976, cInf: 9, focus: (f) => [-2.2 + 0.35 * (T(f) - T(1976)), 1.5, 13 + 1.1 * (T(f) - T(1976))] }, // Briefträger
  { f: 2066, cInf: 9, focus: () => [1.2, 1.4, 39.8] }, // Fischer
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
