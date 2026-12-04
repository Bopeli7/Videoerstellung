// Szenensteuerung "Tunguska 1908": Kameras, Schärfentiefe, Stösse, Überblendungen und die Physik der Explosion
// (wann welcher Baum fällt). Grundriss der Taiga: Explosion senkrecht über dem Ursprung (Massstab ~1:60,
// 26 km Fallzone -> R_FALL m), Mitte bis R_MITTE bleiben die Stämme stehen, Fluss im Südwesten.
import { SHOTS as PLAN, XFADE as PX, FLASHES as PF, KICKS as PK, TOTAL as PT, FPS as PFPS, ShotDef } from "./plan";

export const FPS = PFPS;
export const TOTAL = PT;
export const FLASHES = PF;
export const XFADE = PX;
export const SHOTS: ShotDef[] = PLAN;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- Grundriss ----------------
export const R_MITTE = 34; // Masten-Zone
export const R_FALL = 430; // bis hier fällt der Wald
export const R_WALD = 640; // Waldrand der Szene
export const HOEHE = 115; // Explosionshöhe (5-10 km, skaliert)
export const FLUSS: V3 = [-150, 0, 235]; // Furt mit den Rentieren
export const WEGWEISER: V3 = [220, 0, 150];
export const STUMPF: V3 = [214, 0, 141];
export const LAGER: V3 = [110, 0, 70]; // Kuliks Weg durch die Stämme
export const MOOR: V3 = [40, 0, 30];
/** Feuerball: zieht von Nordwesten hoch über dem Wald zum Explosionspunkt (Frames 140 -> 392) */
export const FB_START: V3 = [-520, 640, -260];
export const FB0 = 140, FB1 = 392;
export const feuerballAt = (f: number): V3 => {
  const u = clamp01((f - FB0) / (FB1 - FB0)), e = 0.35 * u + 0.65 * u * u;
  return [FB_START[0] * (1 - e), FB_START[1] + (HOEHE - FB_START[1]) * e, FB_START[2] * (1 - e)];
};
/** Druckwelle: Geschwindigkeit in der Szene (m/s) */
const V_DRUCK = 260;

/** Explosionszeit (s) in Szene id; -999 = längst passiert; undefined = noch nicht */
export const blastT = (id: number) => { const b = SHOTS[id - 1].blast; return b === undefined ? undefined : b === -999 ? -999 : b / FPS; };
/** Fallwinkel eines Baums (0 = steht, 1 = liegt) im Abstand r zur Mitte, Szene id, Zeit t */
export const fallAt = (id: number, r: number, t: number) => {
  const s = SHOTS[id - 1];
  if (s.taiga === "1927") return r < R_MITTE || r > R_FALL ? 0 : 1;
  const tb = blastT(id);
  if (tb === undefined || r < R_MITTE || r > R_FALL) return 0;
  if (tb === -999) return 1;
  const arrive = tb + Math.hypot(r, HOEHE) / V_DRUCK;
  const u = clamp01((t - arrive) / 0.55);
  return u * u * (3 - 2 * u);
};
/** Äste ab? (Mitte: die Druckwelle von oben reisst die Krone weg) */
export const kahlAt = (id: number, r: number, t: number) => {
  const s = SHOTS[id - 1];
  if (r >= R_MITTE) return false;
  if (s.taiga === "1927") return true;
  const tb = blastT(id);
  return tb !== undefined && (tb === -999 || t > tb + HOEHE / V_DRUCK);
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
const at = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

// Irland (Bank bei z = 4, Sternwarte dahinter)
const A1 = (f: number) => dolly([1.3, 1.35, 9.6], [0, 1.35, 4], pushK(f, 0, 0.0022), { fov: 38 });
const A1b = (f: number) => dolly([2.4, 1.1, 7.6], [1.7, 3.7, 4.5], pushK(f, 106, 0.003), { fov: 40, roll: 0.03 });
const A18 = (f: number) => dolly([0, 1.6, 15], [0, 14, -40], pushK(f, 1684, 0.0012), { fov: 50 });
const A18b = (f: number) => dolly([0, 1.4, 15], [0, 30, -60], pushK(f, 1746, 0.001), { fov: 54 });
const A20 = (f: number) => dolly([-1.1, 1.3, 8.9], [0, 1.4, 4], pushK(f, 1906, 0.002, 0.005, 30), { fov: 38, roll: -0.02 });
// Taiga 1908
// Szene 2a: vom Fluss steil nach oben, Wipfel unten im Bild, der Feuerball zieht oben durch die Wolken
const B2a = (f: number): Shot => {
  const c = at(FLUSS, [8 - 0.03 * (f - 136), 10, 26]), P = feuerballAt(f + 6);
  const dx = P[0] - c[0], dz = P[2] - c[2], h = Math.hypot(dx, dz), el = Math.atan2(P[1] - c[1], h) - 0.3;
  return { pos: c, look: [c[0] + (dx / h) * 100, c[1] + Math.tan(Math.max(0.32, el)) * 100, c[2] + (dz / h) * 100], fov: 62, roll: 0.03 };
};
// Szene 2b: Begleitflug unter dem Feuerball, Blick nach oben, Wolken rasen vorbei
const FB_D: V3 = [-FB_START[0], HOEHE - FB_START[1], -FB_START[2]];
const FB_H = Math.hypot(FB_D[0], FB_D[2]);
const B2b = (f: number): Shot => {
  const P = feuerballAt(f), u = f - 198, hx = FB_D[0] / FB_H, hz = FB_D[2] / FB_H, sd = [-hz, 0, hx];
  const back = 90 - 0.9 * u, side = -45, below = 190 - 0.8 * u; // unter dem Feuerball, schaut nach oben durch die Wolken
  return { pos: [P[0] - hx * back + sd[0] * side, P[1] - below, P[2] - hz * back + sd[2] * side],
    look: [P[0] + hx * 4, P[1] + 2, P[2] + hz * 4], fov: 56, roll: -0.06 };
};
const B3 = (f: number) => dolly(at(FLUSS, [8, 1.4, 10]), at(FLUSS, [0, 1.3, 0]), pushK(f, 261, 0.002), { fov: 40 });
const B3b = (f: number) => ({ pos: at(FLUSS, [10, 16, 18]), look: feuerballAt(Math.min(f + 4, FB1)), fov: 46, roll: -0.02 }); // folgt dem Feuerball bis zur Explosion
const B4 = (f: number) => dolly([0, 980, 560], [0, 0, 0], pushK(f, 426, 0.0012), { fov: 52 });
const B8 = (f: number) => dolly([215, 30, 150], [70, 6, 45], pushK(f, 800, 0.002), { fov: 48, roll: 0.03 }); // über den Wipfeln
const B9 = (f: number) => dolly(at(WEGWEISER, [5, 1.6, 8]), at(WEGWEISER, [0, 1.5, 0]), pushK(f, 866, 0.0022), { fov: 40 });
const B15 = (f: number) => dolly([0, 620, 720], [0, HOEHE * 0.6, 0], pushK(f, 1405, 0.0012), { fov: 50 });
// Taiga 1927
const B10 = (f: number) => dolly(at(STUMPF, [1.4, 1.1, 2.4]), at(STUMPF, [0, 0.65, 0]), pushK(f, 937, 0.0022), { fov: 36 });
const B11 = (f: number) => dolly(at(LAGER, [8, 1.7, 10]), at(LAGER, [-2, 1.4, -2]), pushK(f, 1054, 0.0018), { fov: 44 });
const B11b = (f: number) => dolly(at(LAGER, [3.2, 1.65, 4.2]), at(LAGER, [-0.4, 1.55, -0.2]), pushK(f, 1121, 0.0025), { fov: 38 });
const B12 = (f: number) => dolly(at(MOOR, [5.5, 1.6, 6]), at(MOOR, [0, 1.6, 0]), pushK(f, 1204, 0.003), { fov: 36, roll: 0.03 });
const B13 = (f: number) => dolly([0, 540, 280], [0, 0, 0], pushK(f, 1236, 0.0012), { fov: 50 });
const B14 = (f: number) => dolly([27.5, 1.9, 29], [14, 4.5, 14], pushK(f, 1332, 0.002), { fov: 46 }); // Kulik vorne, Masten dahinter
const B19 = (f: number) => dolly(at(MOOR, [4.5, 1.5, 6.5]), at(MOOR, [0, 1.0, 0]), pushK(f, 1832, 0.0022), { fov: 40 });
// Handelsposten (Blockhaus, Front nach +z, Veranda z 3..5)
const C5 = (f: number) => dolly([5.2, 1.8, 13], [-0.2, 1.7, 3.6], pushK(f, 518, 0.0018), { fov: 42 });
const C6 = (f: number) => dolly([0.2, 1.95, 7.3], [-1.3, 1.95, 4.3], pushK(f, 641, 0.003, 0.006, 30), { fov: 34 });
const C7 = (f: number) => dolly([4.2, 1.7, 10.5], [-1, 1.6, 4], pushK(f, 731, 0.0022), { fov: 44, roll: 0.03 });
// Wiese (Föhn über der Mitte)
const W16 = (f: number) => dolly([1.3, 0.95, 1.7], [0, 0.55, 0], pushK(f, 1494, 0.0025), { fov: 42 });
const W17 = (f: number) => dolly([0.25, 3.4, 0.7], [0, 0, 0], pushK(f, 1563, 0.0018), { fov: 50 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: A1 }, { f: 106, cut: true, s: A1b }],
  2: [{ f: 136, s: B2a }, { f: 198, cut: true, s: B2b }],
  3: [{ f: 261, s: B3 }, { f: 330, cut: true, s: B3b }],
  4: [{ f: 426, s: B4 }],
  5: [{ f: 518, s: C5 }],
  6: [{ f: 641, s: C6 }],
  7: [{ f: 731, s: C7 }],
  8: [{ f: 800, s: B8 }],
  9: [{ f: 866, s: B9 }],
  10: [{ f: 937, s: B10 }],
  11: [{ f: 1054, s: B11 }, { f: 1119, cut: true, s: B11b }],
  12: [{ f: 1204, s: B12 }],
  13: [{ f: 1236, s: B13 }],
  14: [{ f: 1332, s: B14 }],
  15: [{ f: 1405, s: B15 }],
  16: [{ f: 1494, s: W16 }],
  17: [{ f: 1563, s: W17 }],
  18: [{ f: 1684, s: A18 }, { f: 1746, dur: 50, s: A18b }],
  19: [{ f: 1832, s: B19 }],
  20: [{ f: 1906, s: A20 }],
};

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of PK) {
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
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- Schärfentiefe (cInf in px bei 1080 Breite) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: () => [0, 1.4, 4] },
  { f: 106, cInf: 8 },
  { f: 136, cInf: 0 },
  { f: 261, cInf: 11, focus: () => [FLUSS[0], 1.3, FLUSS[2]] },
  { f: 330, cInf: 0 },
  { f: 518, cInf: 9, focus: () => [-1.2, 1.7, 4] },
  { f: 641, cInf: 13, focus: () => [-1.3, 1.95, 4.2] },
  { f: 731, cInf: 9, focus: () => [-1.2, 1.6, 4] },
  { f: 800, cInf: 0 },
  { f: 866, cInf: 10 },
  { f: 937, cInf: 13 },
  { f: 1054, cInf: 9, focus: () => [LAGER[0] - 1, 1.5, LAGER[2] - 1] },
  { f: 1204, cInf: 11, focus: () => [MOOR[0], 1.6, MOOR[2]] },
  { f: 1236, cInf: 0 },
  { f: 1494, cInf: 12 },
  { f: 1563, cInf: 0 },
  { f: 1832, cInf: 10, focus: () => [MOOR[0], 1.2, MOOR[2]] },
  { f: 1906, cInf: 12, focus: () => [0, 1.4, 4] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
