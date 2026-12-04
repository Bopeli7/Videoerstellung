// Figuren der Ballonpost in den Paris-Szenen: Kanonier, Wache und Briefträger am Tor, Schaulustige und Matrosen auf
// dem Platz, Piloten und der Herr mit Zylinder im Korb, preussische Schützen und ihr Offizier, der Wachposten mit
// Fernrohr. Gleiche Technik wie cast.ts der Brücke: flache, von der Szene beleuchtete Karten (toon.ts), Zeichnungen im
// Canvas-Pool, Kontaktschatten am Boden, Reaktionen 0-3 Frames vor ihrem Wort.
import * as THREE from "three";
import { Pen, bodyFront, soldier, townsfolk, fxBurst, fxPuff, fxContact, fxShadow, elch, KID, Outfit, Expr, FrontOpts, INK, SKINS } from "./toon";
import type { Place, FxPlace, Stage, CamInfo } from "./cast";
import { FPS, SHOTS, ballonsAt, KANONE, TOR, LAUNCH, LAGER_R, V3, seedPos, LANDUNG, KUESTE_Z, geo } from "./szene";
import type { LightKey } from "./lights";

// ---------------- Kostüme ----------------
const PREUSSE = (v: number, extra: Partial<Outfit> = {}): Outfit => soldier(v, {
  jacket: "#2b3a5c", pants: "#2a2c33", boots: INK, hat: "pickelhaube", belt: "#2a2522", buttons: "#d9b24c", ...extra,
});
const OFFIZIER: Outfit = { ...PREUSSE(1), rifle: false, belt: null, sash: "#c9ccd2", sword: true, moustache: "#5a3a26", build: "stout" };
const KANONIER: Outfit = { ...PREUSSE(2), rifle: false, belt: null, moustache: "#3a2a1e" };
const GARDE: Outfit = { jacket: "#2c3a66", pants: "#b8343a", boots: INK, hat: "kepi", cap: "#b8343a", band: "#2c3a66", belt: "#f1efe6", buttons: "#d9b24c", rifle: true, skin: SKINS[1], moustache: "#3a2a1e" };
const FACTEUR: Outfit = { jacket: "#2f4a7a", pants: "#2a2f3a", boots: "#3a2a20", hat: "kepi", cap: "#2f4a7a", band: "#c8323a", bag: "#7a5236", buttons: "#d9b24c", skin: SKINS[0] };
const MATROSE = (v: number): Outfit => ({ jacket: "#f4f1e8", stripes: "#2f4a8a", pants: "#2a3550", boots: INK, hat: "matelot", skin: SKINS[v % 4], ...(v % 2 ? { moustache: "#4a3426" } : {}) });
const PILOT: Outfit = { jacket: "#6b5a48", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#5b5f6a", scarf: "#c8323a", skin: SKINS[2] };
const PILOT2: Outfit = { ...PILOT, jacket: "#4f5a6e", cap: "#7a5a3c", scarf: "#e0b040", skin: SKINS[0], moustache: "#5a3a26" };
const MINISTER: Outfit = { jacket: "#26222c", pants: "#3a3640", boots: INK, hat: "tophat", buttons: "#8a8a96", moustache: "#2a201a", build: "stout", skin: SKINS[1] };
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));
const ARBEITER: Outfit = { jacket: "#3f5f8a", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#4a4f5c", skin: SKINS[1], moustache: "#4a3426" };
const FREIWILLIG: Outfit = { jacket: "#8c6a3b", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#6b3f2a", skin: SKINS[0] };
const SCHMIED: Outfit = { jacket: "#6b4a30", pants: "#2e2a2c", boots: INK, hat: "cap", cap: "#2e2a2c", skin: SKINS[3], moustache: "#2a201a", build: "stout" };
const STRATEGE: Outfit = { ...PREUSSE(0), rifle: false, belt: null, sash: "#c9ccd2", sword: true, moustache: undefined, skin: SKINS[2] }; // glattrasiert
const INDUSTRIELLER: Outfit = { jacket: "#2a2a30", pants: "#3a3640", boots: INK, hat: "tophat", buttons: "#8a8a96", skin: SKINS[0], moustache: "#d8d2c8" };
const POSTBOTE_NO: Outfit = { jacket: "#3a4a6a", pants: "#2e3442", boots: "#3a2a20", hat: "fur", cap: "#7a5a3c", buttons: "#d9b24c", scarf: "#c8323a", skin: SKINS[0], moustache: "#c9a46a" };
const FISCHER: Outfit = { jacket: "#e8b830", pants: "#3b4a5a", boots: "#2e2a2c", hat: "suedwester", skin: SKINS[2], moustache: "#8a6a4a" };

// ---------------- Helfer (wie cast.ts) ----------------
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const tmp = new THREE.Vector3();
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: LightKey = "day";
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const smooth01 = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

/** eine Figur (Vorderansicht, dreht sich zur Kamera), Zeichnung nach Entfernung aufgelöst */
const person = (cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { mode: "stand", ...fo, light: light2D(cam), seed: seedOf(i) };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, draw: (p: Pen) => bodyFront(p, o, f2), size: [w, h, k] };
};
const CONTACT: Record<LightKey, string> = { day: "#5a5c78", golden: "#6a5a78", night: "#3a3e5a", hellnacht: "#4a4e6a" };
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    out.fx.push({ key: "blob|shadow|#8a90b0", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#8a90b0"), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = CONTACT[LNAME];
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
/** Kopfschütteln: Blick und Neigung pendeln (ca. 2.5 Schwünge pro Sekunde) */
const shake = (t: number, t0: number) => { const u = t - t0; if (u < 0 || u > 1.6) return { look: 0, headTilt: 0 }; const s = Math.sin(u * 16); return { look: Math.round(s), headTilt: 7 * s }; };
const puff = (out: Stage, x: number, y: number, z: number, u: number, size = 1.4) => {
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `puff${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 30)), x, y: y + 0.4 * u, z, w: size * (1 + u), h: size * (1 + u), soft: true });
};
const flash = (out: Stage, x: number, y: number, z: number, u: number, size = 1.6) => {
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x, y, z, w: size, h: size });
};

// ---------------- Korb-Besatzung ----------------
type Crew = { o: Outfit; okey: string; expr: Expr; prop?: FrontOpts["prop"]; wave?: number };
/** Leute im Korb: stehen auf dem Korbboden, der Korbrand (1.1 m) verdeckt die Beine */
const korb = (out: Stage, cam: CamInfo, t: number, base: V3, crew: Crew[], seed: number) => {
  if (cam.pos.distanceTo(tmp.set(base[0], base[1] + 1.5, base[2])) > 90) return;
  crew.forEach((c, k) => {
    const off = crew.length > 1 ? (k - (crew.length - 1) / 2) * 0.62 : 0;
    const x = base[0] + cam.right.x * off, z = base[2] + cam.right.z * off;
    out.places.push(person(cam, 500 + seed * 3 + k, c.o, c.okey, x, base[1] + (c.prop && Array.isArray(c.prop) ? 0.62 : 0.32), z, { expr: c.expr, prop: c.prop ?? null, wave: c.wave, blink: lidAt(t, 500 + seed * 3 + k) }, 0.95));
  });
};
const basketOf = (b: { pos: V3 }): V3 => [b.pos[0], b.pos[1] - 7.5, b.pos[2]];

// ---------------- Effekte der neuen Welten ----------------
/** Pusteblumen-Samen: Stiel mit Schirmchen (Karte 160 x 200) */
const fxSeed = (p: Pen) => {
  p.stroke([[80, 190], [80, 70]], 4, "#8f8a7a");
  p.dot(80, 192, 7, "#6b5a3a");
  for (let i = 0; i < 11; i++) { const a = Math.PI * (1.05 + (i / 10) * 0.9); p.stroke([[80, 70], [80 + 70 * Math.cos(a), 70 + 55 * Math.sin(a)]], 2.2, "#ffffff"); p.dot(80 + 70 * Math.cos(a), 70 + 55 * Math.sin(a), 3, "#ffffff"); }
};
/** Windpfeil auf der Karte (flach), zeigt in Kartenrichtung Norden */
const fxPfeil = (p: Pen) => {
  p.poly([[100, 20], [170, 110], [125, 110], [125, 280], [75, 280], [75, 110], [30, 110]], "#f4f1e8", 10);
};
const fxTropfen = (p: Pen) => p.poly([[50, 10], [78, 70], [50, 96], [22, 70]], "#9fd4ff", 6);
/** Elch als Karte (Hufe auf dem Boden), Blinzeln und Kauen */
const moose = (out: Stage, cam: CamInfo, t: number, x: number, z: number) => {
  const d = cam.pos.distanceTo(tmp.set(x, 1.5, z)), [w, h, k] = tier(d / 1.5), lid = lidAt(t, 77), chew = q(Math.max(0, Math.sin(t * 6)), 10);
  out.places.push({ key: `elch|${lid}|${chew}|${q(light2D(cam))}`, x, y: 0, z, scale: 1.55, draw: (p: Pen) => elch(p, light2D(cam), lid, chew), size: [w, h, k] });
  blob(out, x, 0, z, 2.2);
};

// ---------------- v3: Partikel ----------------
const fxFlocke = (p: Pen) => p.ell(50, 50, 40, 40, "#ffffff", 0);
const fxFunke = (p: Pen) => { p.ell(50, 50, 30, 30, "#ffd25a", 0); p.ell(50, 50, 14, 14, "#fff6d0", 0); };
const fxNebel = (p: Pen, u: number) => fxPuff(p, u);
/** Schneefall in Norwegen, Schneewolke beim Aufprall, Gasnebel in der Halle, Funken am Amboss */
const partikel = (out: Stage, cam: CamInfo, id: number, t: number) => {
  const f = Math.round(t * FPS);
  if (id === 13 || id === 18 || id === 19) { // Flocken in einem Kasten vor der Kamera, fallen schräg
    const fw = tmp.set(0, 0, 0); void fw;
    for (let i = 0; i < 70; i++) {
      const d = 2 + hh(i, 21) * 14, side = (hh(i, 22) - 0.5) * d * 0.9, fall = ((t * (0.5 + 0.4 * hh(i, 23)) + hh(i, 24) * 6) % 6);
      const x = cam.pos.x + cam.right.x * side + (cam.right.z) * d, z = cam.pos.z + cam.right.z * side - cam.right.x * d;
      const y = cam.pos.y + 3.2 - fall + 0.15 * Math.sin(t * 1.3 + i);
      out.fx.push({ key: "flocke", cw: 100, ch: 100, draw: fxFlocke, x: x + 0.3 * Math.sin(t * 0.7 + i), y, z, w: 0.035 + 0.02 * hh(i, 25), h: 0.035 + 0.02 * hh(i, 25), soft: true });
    }
  }
  if (id === 13) { // Schneewolke beim Aufprall (1415)
    for (let k = 0; k < 6; k++) {
      const u = (t - 1415 / FPS - k * 0.04) / 1.6;
      if (u < 0 || u >= 1) continue;
      const a = k * 1.05;
      out.fx.push({ key: `nebel${q(u, 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fxNebel(p, q(u, 30)), x: LANDUNG[0] + 1.5 * Math.cos(a) * (0.6 + u * 2.5), y: 0.6 + u * 1.2, z: LANDUNG[2] + 1.5 * Math.sin(a) * (0.6 + u * 2.5), w: 3 + 3 * u, h: 3 + 3 * u, soft: true });
    }
  }
  if (id === 4 && f >= 455) { // Gasnebel an Schlauch und Hülle
    for (let k = 0; k < 5; k++) {
      const u = ((t * 0.35 + k * 0.2) % 1);
      out.fx.push({ key: `nebel${q(u, 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fxNebel(p, q(u, 30)), x: 9 + k * 1.2 + u * 1.5, y: 0.5 + u * 1.8, z: -40 + (k % 2 ? 1.5 : -1.2), w: 1.6 + u * 1.5, h: 1.6 + u * 1.5, soft: true });
    }
  }
  if (id === 8) { // Funken am Amboss (985)
    for (let i = 0; i < 16; i++) {
      const u = t - 985 / FPS - 0.01 * (i % 3);
      if (u < 0 || u > 0.6) continue;
      const a = hh(i, 31) * Math.PI * 2, sp = 1.5 + 2.5 * hh(i, 32);
      out.fx.push({ key: "funke", cw: 100, ch: 100, draw: fxFunke, x: -6.35 + Math.cos(a) * sp * u, y: 0.95 + (2.5 * hh(i, 33) + 0.5) * u - 4.9 * u * u, z: -12.0 + Math.sin(a) * sp * u * 0.6, w: 0.07 * (1 - u), h: 0.07 * (1 - u) });
    }
  }
};

// ---------------- Szenen ----------------
const F = (f: number) => f / FPS;
const crowdSquare = (out: Stage, cam: CamInfo, t: number, cheer: number, n = 16, night = false) => {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.05 + 0.9 * (i / (n - 1))) + (hh(i) - 0.5) * 0.15, r = 13 + 5 * hh(i, 2);
    const x = LAUNCH[0] + Math.cos(a) * r * 1.35, z = LAUNCH[2] + 6 + Math.sin(a) * r * 0.55 + (i % 2) * 2.5; // vorne, zur Kamera hin
    const o = FOLK[i % 6], on = t >= cheer;
    const expr: Expr = night ? (["neutral", "smile", "nervous"] as Expr[])[i % 3] : on ? (["grin", "laugh", "grin", "smile"] as Expr[])[i % 4] : (["smile", "neutral", "smile_closed"] as Expr[])[i % 3];
    const wave = !night && on && i % 3 !== 1 ? q(Math.sin(t * 9 + i * 1.3), 30) : undefined;
    out.places.push(person(cam, 200 + i, o, `f${i % 6}`, x, 0, z, { expr, wave, blink: lidAt(t, 200 + i) }));
    blob(out, x, 0, z);
  }
};
/** v3: vier Pariser vorne auf dem Platz, gross im Bild, jubeln und winken (ab t0) */
const jubelGruppe = (out: Stage, cam: CamInfo, t: number, t0: number) => {
  ([[6.5, 16], [8, 17.2], [9.6, 16.4], [11, 17.6]] as const).forEach(([x, z], i) => {
    const on = t >= t0, o = FOLK[(i * 2 + 1) % 6];
    out.places.push(person(cam, 260 + i, o, `f${(i * 2 + 1) % 6}`, x, 0, z, {
      expr: on ? (["laugh", "grin", "laugh", "grin"] as Expr[])[i] : "smile", wave: on && i !== 1 ? q(Math.sin(t * 9 + i * 1.7), 30) : undefined,
      prop: i === 1 ? "letter" : null, blink: lidAt(t, 260 + i) }));
    blob(out, x, 0, z);
  });
};
const sailors = (out: Stage, cam: CamInfo, t: number, spots: [number, number][], expr: Expr, wave = false) =>
  spots.forEach(([x, z], i) => {
    out.places.push(person(cam, 300 + i, MATROSE(i), `m${i % 4}`, x, 0, z, { expr, wave: wave ? q(Math.sin(t * 8 + i), 30) : undefined, blink: lidAt(t, 300 + i) }));
    blob(out, x, 0, z);
  });

export const figurenParis = (id: number, t: number, cam: CamInfo, sun: THREE.Vector3): Stage => {
  const out: Stage = { places: [], fx: [] };
  SUN = sun.clone().normalize(); LNAME = SHOTS[id - 1].light;
  const f = Math.round(t * FPS), bl = ballonsAt(id, t);
  switch (id) {
    case 1: { // Kanonier an der Ballonkanone; Schuss auf "abzuschiessen" (94)
      const x = KANONE[0] + 1.9, z = KANONE[2] + 0.3, shot = F(94);
      out.places.push(person(cam, 1, KANONIER, "kan", x, 0, z, { expr: t < shot - LEAD ? "stern" : t < shot + 0.5 ? "shock" : "grin", blink: lidAt(t, 1), facing: -1 }));
      blob(out, x, 0, z);
      const tip: V3 = [KANONE[0], 1.95 + 3.2 * Math.cos(0.45), KANONE[2] - 3.2 * Math.sin(0.45)];
      flash(out, tip[0], tip[1], tip[2], (t - shot) / (6 / FPS), 2.2);
      puff(out, tip[0], tip[1] + 0.3, tip[2], (t - shot) / 1.0, 1.8);
      if (bl[0]) korb(out, cam, t, basketOf(bl[0]), [{ o: PILOT, okey: "pil", expr: "nervous" }], 1);
      break;
    }
    case 2: { // am Tor: Briefträger mit Brief, die Wache schüttelt den Kopf
      if (f < 240) break;
      const bx = 5.6, bz = TOR[2] - 26, gx = 4.0, gz = TOR[2] - 24.8; // v3: halbnah nebeneinander
      out.places.push(person(cam, 2, FACTEUR, "fac", bx, 0, bz, { expr: "nervous", prop: "letter", blink: lidAt(t, 2) }));
      blob(out, bx, 0, bz);
      const s = shake(t, F(262));
      out.places.push(person(cam, 3, GARDE, "gar", gx, 0, gz, { expr: "stern", look: s.look, headTilt: s.headTilt, blink: lidAt(t, 3) }));
      blob(out, gx, 0, gz);
      break;
    }
    case 5: { // Start vom Platz: Schaulustige jubeln ab "noch einer", Matrosen lassen los
      crowdSquare(out, cam, t, F(662) - LEAD);
      jubelGruppe(out, cam, t, F(622));
      sailors(out, cam, t, [[-3.2, -16.5], [3.4, -17.5], [-24, -4.5], [25.5, -10.5]], t > F(600) ? "grin" : "neutral", t > F(600));
      bl.forEach((b, k) => korb(out, cam, t, basketOf(b), [{ o: k ? PILOT2 : PILOT, okey: k ? "pil2" : "pil", expr: "grin", wave: k === 0 ? q(Math.sin(t * 7), 30) : undefined }], 5 + k));
      break;
    }
    case 6: { // der Minister lüftet über den Linien den Zylinder ("davon", 797)
      if (!bl[0]) break;
      const up = t >= F(797) - LEAD - 0.1;
      korb(out, cam, t, basketOf(bl[0]), [
        { o: up ? { ...MINISTER, hat: null } : MINISTER, okey: up ? "minB" : "min", expr: up ? "grin" : "smile", prop: up ? "hatup" : null },
        { o: PILOT, okey: "pil", expr: "smile_closed" },
      ], 6);
      break;
    }
    case 7: { // preussische Schützen feuern nach oben (Salve 835), der Offizier schüttelt den Kopf ("aber", 883)
      const salve = F(835);
      for (let i = 0; i < 8; i++) {
        const x = -7 + i * 2.2 + (hh(i, 3) - 0.5) * 0.4, z = LAGER_R + 32 + (hh(i, 4) - 0.5) * 0.8;
        out.places.push(person(cam, 10 + i, PREUSSE(i % 4), `pr${i % 4}a`, x, 0, z, { expr: t < salve - LEAD ? "stern" : t < salve + 0.6 ? "shock" : "nervous", prop: "aim", blink: lidAt(t, 10 + i) }));
        blob(out, x, 0, z);
        const mx = x - cam.right.x * 0.75, mz = z - cam.right.z * 0.75;
        flash(out, mx, 2.45, mz, (t - salve - i * 0.02) / (5 / FPS), 0.9);
        puff(out, mx, 2.5, mz, (t - salve - i * 0.02) / 1.4, 1.2);
      }
      const ox = -3, oz = LAGER_R + 24, s = shake(t, F(883) - LEAD);
      out.places.push(person(cam, 20, OFFIZIER, "off", ox, 0, oz, { expr: t < F(881) ? "stern" : "stern", look: s.look, headTilt: s.headTilt, blink: lidAt(t, 20) }));
      blob(out, ox, 0, oz, 1.1);
      break;
    }
    case 9: { // nachts: Matrosen halten die Leinen, ein paar Leute schauen zu
      sailors(out, cam, t, [[-2.6, -17], [2.8, -17.5], [0.2, -15.6]], "neutral");
      crowdSquare(out, cam, t, 999, 6, true);
      if (bl[0]) korb(out, cam, t, basketOf(bl[0]), [{ o: PILOT, okey: "pil", expr: "smile_closed" }], 9);
      break;
    }
    case 10: { // Wachposten mit Fernrohr sieht nichts; dann der zufriedene Pilot
      if (f < 1150) {
        const x = 2.6, z = LAGER_R + 2;
        out.places.push(person(cam, 30, PREUSSE(3, { rifle: false }), "wach", x, 0, z, { expr: "stern", prop: "telescope", blink: 0 }));
        blob(out, x, 0, z);
      } else if (bl[0]) korb(out, cam, t, basketOf(bl[0]), [{ o: PILOT, okey: "pil", expr: "smile_closed" }], 10);
      break;
    }
    case 11: // derselbe Pilot, jetzt ratlos mit der Karte verkehrt herum
      if (bl[0]) korb(out, cam, t, basketOf(bl[0]), [{ o: PILOT, okey: "pil", expr: t < F(1181) - LEAD ? "smile_closed" : "nervous", prop: ["map", 1] }], 10);
      break;
    case 12: { // "Ville d'Orléans": zwei Piloten, Matrosen und ein paar Zuschauer in der Nacht
      sailors(out, cam, t, [[-3, -21], [3.2, -22], [-6.5, -14]], "neutral");
      crowdSquare(out, cam, t, 999, 5, true);
      if (bl[0]) korb(out, cam, t, basketOf(bl[0]), [{ o: PILOT, okey: "pil", expr: "smile" }, { o: PILOT2, okey: "pil2", expr: "neutral" }], 12);
      break;
    }
    case 17:
      jubelGruppe(out, cam, t, 0);
      bl.forEach((b, k) => korb(out, cam, t, basketOf(b), [{ o: k % 2 ? PILOT2 : PILOT, okey: k % 2 ? "pil2" : "pil", expr: "grin" }], 17 + k));
      break;
    case 3: { // Bahnhofshalle: Arbeiter auf der Leiter zieht das Banner herunter, Näherinnen auf den Stoffbahnen
      const up = f < 376 - 2;
      out.places.push(person(cam, 40, ARBEITER, "arb", -1.1, 5.6, -11.2, { expr: up ? "neutral" : "grin", wave: up ? 1 : q(0.6 + 0.4 * Math.sin(t * 5), 20), blink: lidAt(t, 40) }));
      for (let i = 0; i < 5; i++) {
        const x = i < 3 ? -7.9 + i * 0.9 : -14 + i * 6, z = i < 3 ? -52.2 - (i % 2) * 1.0 : -58; // v3: drei Näherinnen nah beieinander
        out.places.push(person(cam, 41 + i, FOLK[(i * 3 + 1) % 6], `f${(i * 3 + 1) % 6}`, x, 0.05, z, { mode: "sit", expr: "neutral", blink: lidAt(t, 41 + i) }));
      }
      break;
    }
    case 4: { // Matrosen flechten im Wartesaal Seile, ein Gasarbeiter, der nervöse Freiwillige
      const zs = [-18.6, -21.0, -23.4, -25.8];
      zs.forEach((z, i) => out.places.push(person(cam, 50 + i, MATROSE(i), `m${i % 4}`, 27.35, 1.18, z, { mode: "sit", expr: i === 2 ? "whistle" : i % 2 ? "stern" : "neutral", blink: i === 2 ? 0 : lidAt(t, 50 + i) })));
      out.places.push(person(cam, 55, ARBEITER, "arb", 19.5, 0, -42.5, { expr: "smile", blink: lidAt(t, 55) }));
      blob(out, 19.5, 0, -42.5);
      const pil = F(549) - LEAD;
      out.places.push(person(cam, 56, FREIWILLIG, "frei", 14.2, 0, -31.6, { expr: t < pil ? "nervous" : "shock", blink: lidAt(t, 56) }));
      blob(out, 14.2, 0, -31.6);
      break;
    }
    case 8: { // Werkhalle: der Stratege zeigt auf den Plan, der Schmied schlägt auf "bauen", die Kanone rollt herein
      const ok = t >= F(1006) - LEAD;
      out.places.push(person(cam, 60, STRATEGE, "strat", 0.9, 0, -8.2, { expr: ok ? "smile" : "stern", prop: ok ? null : "point", blink: lidAt(t, 60) }));
      out.places.push(person(cam, 61, INDUSTRIELLER, "ind", -0.6, 0, -8.0, { expr: ok ? "grin" : "neutral", blink: lidAt(t, 61) }));
      blob(out, 0.9, 0, -8.2); blob(out, -0.6, 0, -8.0);
      const hit = F(985), n = (t - hit) * FPS, kk = n >= -11 && n < -7 ? 1 - smooth01((n + 11) / 4) : n >= -7 && n < 0 ? 0 : 1;
      out.places.push(person(cam, 62, SCHMIED, "schm", -7.35, 0, -12.1, { expr: n > 0 && n < 12 ? "grin" : "stern", prop: ["hammer", q(kk, 30)], blink: lidAt(t, 62) }));
      blob(out, -7.35, 0, -12.1, 1.1);
      flash(out, -6.35, 1.05, -12.0, (t - hit) / (5 / FPS), 1.0);
      break;
    }
    case 13: { // Norwegen: nach der Landung sitzen die Piloten benommen im Schnee; der Elch schaut zu
      if (t > F(1418)) for (const [k, dx, dz] of [[0, 2.6, 3.2], [1, 4.2, 1.6]] as const) {
        const x = LANDUNG[0] + dx, z = LANDUNG[2] + dz;
        out.places.push(person(cam, 70 + k, k ? PILOT2 : PILOT, k ? "pil2" : "pil", x, 0, z, { mode: "sit", expr: "dazed", blink: lidAt(t, 70 + k) }));
        blob(out, x, 0, z);
      }
      moose(out, cam, t, 13, -1);
      break;
    }
    case 14: { // Europa-Karte: Windpfeile ziehen nach Norden
      for (let i = 0; i < 12; i++) {
        const lon = -2 + (i % 4) * 3.2 + (i > 7 ? 1 : 0), lat0 = 47 + Math.floor(i / 4) * 3.4, lat = lat0 + ((t * 1.8 + i * 0.37) % 3.4);
        const [x, z] = geo(lon, lat), a = ((t * 1.8 + i * 0.37) % 3.4) / 3.4, k = Math.min(1, a * 4, (1 - a) * 4);
        if (k <= 0.05) continue;
        out.fx.push({ key: "pfeil", cw: 200, ch: 300, draw: fxPfeil, x, y: 1.2, z, w: 22 * k, h: 33 * k, flat: true, rot: 0.25 });
      }
      break;
    }
    case 15: case 16: { // Wiese: das Kind pustet ("losfliegt"), die Samen fliegen, der Wind trägt sie quer weg
      const blow = F(1632) - LEAD, rest = t < blow ? 1 : Math.max(0.12, 1 - (t - blow) / 0.5);
      if (id === 15) {
        const expr: Expr = t < blow ? "smile" : t < blow + 0.9 ? "whistle" : "grin";
        out.places.push(person(cam, 80, KID, "kid", 0, 0, 0, { expr, prop: ["dandelion", q(rest, 20)], blink: expr === "whistle" ? 0 : lidAt(t, 80) }, 0.72));
        blob(out, 0, 0, 0, 0.72);
      }
      if (t >= blow) for (let i = 0; i < 18; i++) {
        if (id === 16 && i === 0 && (bl[0]?.scale ?? 1) > 0.06) continue; // der vorderste Samen ist jetzt der Ballon
        const [x, y, z] = seedPos(i, t);
        out.fx.push({ key: "seed", cw: 160, ch: 200, draw: fxSeed, x, y, z, w: 0.075, h: 0.094, rot: 0.3 * Math.sin(t * 3 + i) });
      }
      if (id === 16) bl.forEach((b) => { if ((b.scale ?? 1) > 0.5) korb(out, cam, t, basketOf(b), [{ o: PILOT, okey: "pil", expr: "grin" }], 16); });
      break;
    }
    case 18: { // Briefträger stapft mit dem Sack durch den Schnee auf die Kamera zu
      const u = t - F(1976), x = -2.2 + 0.35 * u, z = 13 + 1.1 * u;
      out.places.push(person(cam, 90, POSTBOTE_NO, "post", x, 0, z, { mode: "stroll", phase: q((u * 0.9) % 1, 40), expr: t < F(2039) - LEAD ? "smile" : "grin", prop: "sack", blink: lidAt(t, 90) }));
      blob(out, x, 0, z);
      break;
    }
    case 19: { // Fischer zieht den nassen Sack aus dem Meer und gibt ihn dem Briefträger ("Meer", 2125)
      const give = t >= F(2125) - LEAD;
      out.places.push(person(cam, 91, FISCHER, "fisch", 1.4, 0, KUESTE_Z - 0.4, { expr: "grin", prop: give ? null : "sack", wave: give ? q(Math.sin(t * 7), 20) : undefined, blink: lidAt(t, 91) }));
      out.places.push(person(cam, 90, POSTBOTE_NO, "post", -0.3, 0, KUESTE_Z - 1.4, { expr: give ? "relief_open" : "smile", prop: give ? "sack" : null, blink: lidAt(t, 90) }));
      blob(out, 1.4, 0, KUESTE_Z - 0.4); blob(out, -0.3, 0, KUESTE_Z - 1.4);
      const sx = give ? -0.3 : 1.4, sz = give ? KUESTE_Z - 1.4 : KUESTE_Z - 0.4;
      for (let i = 0; i < 4; i++) { // Tropfen vom nassen Sack
        const u = ((t * 1.6 + i * 0.27) % 1);
        out.fx.push({ key: "tropfen", cw: 100, ch: 100, draw: fxTropfen, x: sx + cam.right.x * (0.35 + 0.12 * (i % 2)), y: 1.45 - 1.3 * u * u, z: sz + cam.right.z * (0.35 + 0.12 * (i % 2)), w: 0.07, h: 0.07 });
      }
      break;
    }
  }
  partikel(out, cam, id, t);
  return out;
};
export type { FxPlace };
