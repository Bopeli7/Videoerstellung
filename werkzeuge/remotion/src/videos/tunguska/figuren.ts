// Figuren und Effekte "Tunguska 1908": der Herr mit Zeitung und Katze (Irland), Rentiere an der Furt, Semjonow mit Frau
// und Hund am Handelsposten, Kulik mit zwei Trägern (1927). Effekte: Feuerball mit Rauchspur, Glut der Explosion,
// Druckring, Glassplitter, Rauch vom Hemd, Mücken, Kalenderblätter, leuchtende Staubbänder am Nachthimmel, Motten.
import * as THREE from "three";
import { Pen, bodyFront, fxPuff, fxContact, fxShadow, rentier, hund, katze, Outfit, Expr, FrontOpts, INK, SKINS } from "../ballonpost/toon";
import type { Place, Stage, CamInfo } from "../ballonpost/cast";
import type { LightKey } from "../ballonpost/lights";
import { FPS, SHOTS, blastT, HOEHE, FLUSS, LAGER, MOOR, STUMPF, V3, feuerballAt, FB0, FB1 } from "./szene";

// ---------------- Kostüme ----------------
const HERR: Outfit = { jacket: "#3c4a3a", pants: "#2e2a30", boots: INK, hat: "melone", moustache: "#5a3a26", buttons: "#c9a24e", skin: SKINS[0] };
const SEMJONOW: Outfit = { jacket: "#7a5a3a", pants: "#3a3430", boots: "#2a201a", hat: "cap", cap: "#4a4040", bart: "#8a6a4a", skin: SKINS[1], build: "stout", buttons: "#d9c9a0" };
const SEMJONOW_OHNE: Outfit = { ...SEMJONOW, hat: "hair", hair: "#7a5a3a" };
const FRAU: Outfit = { jacket: "#5a6a8a", pants: "#3a3430", boots: "#2a201a", dress: "#8a3a3a", hat: "kopftuch", cap: "#c8a23a", skin: SKINS[0] };
const KULIK: Outfit = { jacket: "#b8a878", pants: "#6a6048", boots: "#3a2a20", hat: "tropenhelm", brille: true, moustache: "#5a4030", skin: SKINS[0], bag: "#7a5236", buttons: "#5a4a30" };
const TRAEGER1: Outfit = { jacket: "#5a6a4a", pants: "#3a3a40", boots: INK, hat: "cap", cap: "#5a4636", skin: SKINS[2], bart: "#3a2a20" };
const TRAEGER2: Outfit = { jacket: "#6a4a3a", pants: "#2e3036", boots: INK, hat: "cap", cap: "#3a4a5a", skin: SKINS[3] };

// ---------------- Helfer (wie ballonpost/figuren.ts) ----------------
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(15 + 54 * hh(i * 31 + n, 13)); }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tier = (d: number): [number, number, number] => d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const tmp = new THREE.Vector3();
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: LightKey = "day";
const light2D = (cam: CamInfo) => Math.round(Math.atan2(-SUN.y, SUN.dot(cam.right)) / (Math.PI / 4)) * (Math.PI / 4);
const person = (cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale, [w, h, k] = tier(d);
  const f2: FrontOpts = { mode: "stand", ...fo, light: light2D(cam), seed: ((i * 5 + 3) % 7) + 1 };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, draw: (p: Pen) => bodyFront(p, o, f2), size: [w, h, k] };
};
const tierKarte = (cam: CamInfo, key: string, x: number, y: number, z: number, scale: number, draw: (p: Pen) => void): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1, z)) / scale, [w, h, k] = tier(d);
  return { key, x, y, z, scale, draw, size: [w, h, k] };
};
const CONTACT: Record<LightKey, string> = { day: "#5a5c78", golden: "#6a5a78", night: "#3a3e5a", hellnacht: "#4a4e6a" };
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y))), len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    out.fx.push({ key: "blob|shadow|#8a90b0", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#8a90b0"), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = CONTACT[LNAME];
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- Effekt-Zeichnungen ----------------
const weich = (p: Pen, stops: [number, string][]) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
};
const fxFeuerball = (p: Pen) => weich(p, [[0, "rgba(255,255,245,1)"], [0.18, "rgba(255,240,180,1)"], [0.4, "rgba(255,170,60,0.85)"], [0.7, "rgba(255,90,30,0.3)"], [1, "rgba(255,60,20,0)"]]);
const fxGlut = (p: Pen) => weich(p, [[0, "rgba(255,255,250,1)"], [0.25, "rgba(255,245,200,0.95)"], [0.55, "rgba(255,200,120,0.55)"], [1, "rgba(255,160,80,0)"]]);
const fxRauch = (p: Pen) => weich(p, [[0, "rgba(90,80,78,0.75)"], [0.6, "rgba(110,100,96,0.4)"], [1, "rgba(120,110,105,0)"]]);
const fxDruckring = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0, "rgba(220,200,170,0)"); gr.addColorStop(0.78, "rgba(220,200,170,0)"); gr.addColorStop(0.9, "rgba(235,220,190,0.85)"); gr.addColorStop(0.96, "rgba(160,130,100,0.6)"); gr.addColorStop(1, "rgba(160,130,100,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
};
const fxSplitter = (p: Pen) => p.poly([[10, 60], [80, 10], [60, 90]], "#cfe6ff", 5);
const fxMuecke = (p: Pen) => { p.ell(50, 55, 9, 12, "#1a1a1a", 0); p.ell(36, 40, 14, 7, "rgba(220,230,240,0.8)", 2); p.ell(64, 40, 14, 7, "rgba(220,230,240,0.8)", 2); };
const fxMotte = (p: Pen) => { p.ell(35, 50, 22, 14, "#e8e0c8", 2); p.ell(65, 50, 22, 14, "#e8e0c8", 2); p.ell(50, 52, 6, 14, "#8a7a60", 0); };
const fxKalender = (jahr: number) => (p: Pen) => {
  p.poly([[8, 8], [240, 8], [240, 300], [8, 300]], "#f4efe2", 6);
  p.poly([[8, 8], [240, 8], [240, 70], [8, 70]], "#c8323a", 6);
  p.g.save(); p.g.fillStyle = "#2a2422"; p.g.font = "bold 64px Georgia, serif"; p.g.textAlign = "center"; p.g.fillText(String(jahr), 124, 200); p.g.restore();
};
const fxStaubband = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,250,220,0)"); gr.addColorStop(0.42, "rgba(250,245,205,0.85)"); gr.addColorStop(0.58, "rgba(225,245,225,0.8)"); gr.addColorStop(1, "rgba(200,220,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  const h = g.createLinearGradient(0, 0, 1024, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.15, "rgba(0,0,0,0)"); h.addColorStop(0.85, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = h; g.fillRect(0, 0, 1024, 256); g.globalCompositeOperation = "source-over";
};
const fxMuetze = (p: Pen) => { p.ell(100, 120, 80, 44, "#4a4040", 8, 180, 360); p.ell(100, 120, 90, 14, "#2e2828", 6); };

// ---------------- Feuerball und Explosion ----------------
const feuerball = (out: Stage, t: number, cam: CamInfo) => {
  const f = t * FPS;
  if (f < FB0 || f > FB1) return;
  const u = (f - FB0) / (FB1 - FB0), P = feuerballAt(f);
  const g = Math.max(1, (0.11 * cam.pos.distanceTo(tmp.set(P[0], P[1], P[2]))) / (40 + 40 * u)); // aus der Ferne grösser, damit er im Bild zählt
  out.fx.push({ key: "glow_feuerball", cw: 512, ch: 512, draw: fxFeuerball, x: P[0], y: P[1], z: P[2], w: (40 + 40 * u) * g, h: (40 + 40 * u) * g, soft: true });
  for (let k = 1; k < 24; k++) { // Rauchspur
    const Q = feuerballAt(f - k * 4), s = (18 + k * 4) * Math.sqrt(g);
    if (f - k * 4 < FB0) break;
    out.fx.push({ key: "rauch", cw: 512, ch: 512, draw: fxRauch, x: Q[0], y: Q[1] + k * 0.8, z: Q[2], w: s, h: s, soft: true });
  }
};
const explosion = (out: Stage, t: number, tb: number) => {
  const u = t - tb;
  if (u < 0 || u > 6) return;
  const g = Math.min(1, u / 0.25) * Math.max(0, 1 - Math.max(0, u - 1.2) / 3);
  if (g > 0.02) out.fx.push({ key: "glow_glut", cw: 512, ch: 512, draw: fxGlut, x: 0, y: HOEHE, z: 0, w: 300 * (0.4 + 0.6 * Math.min(1, u)) , h: 300 * (0.4 + 0.6 * Math.min(1, u)), soft: true });
  for (let k = 0; k < 7; k++) { // Rauchpilz steigt
    const a = (k / 7) * Math.PI * 2, rr = 25 + 40 * Math.min(1, u / 2);
    if (u > 0.6) out.fx.push({ key: "rauch", cw: 512, ch: 512, draw: fxRauch, x: Math.cos(a) * rr, y: HOEHE + 30 * u + 10 * Math.sin(a * 2), z: Math.sin(a) * rr, w: 120 + 40 * u, h: 120 + 40 * u, soft: true }); // Rauch erst, wenn die Glut abklingt
  }
  const R = 260 * Math.max(0, u - Math.hypot(0, HOEHE) / 260);
  if (R > 5 && R < 700) out.fx.push({ key: "druckring", cw: 512, ch: 512, draw: fxDruckring, x: 0, y: 1.5, z: 0, w: 2 * R, h: 2 * R, flat: true, soft: true });
};

// ---------------- Szenen ----------------
export const figurenTunguska = (id: number, t: number, cam: CamInfo, sun: THREE.Vector3): Stage => {
  const out: Stage = { places: [], fx: [] };
  SUN = sun.clone().normalize(); LNAME = SHOTS[id - 1].light;
  const f = Math.round(t * FPS), F = (x: number) => x / FPS;
  const zeitungsLeser = (idx: number, expr: Expr, look = 0) => {
    out.places.push(person(cam, 1, HERR, "herr", -0.25, 0.24, 3.62, { mode: "sit", expr, look, prop: ["zeitung", idx], blink: lidAt(t, 1) }));
    out.places.push(tierKarte(cam, `katze|${lidAt(t, 2)}|${q(Math.sin(t * 2), 10)}|${q(light2D(cam))}`, 0.62, 0.43, 3.58, 0.32, (p) => katze(p, light2D(cam), lidAt(t, 2), Math.sin(t * 2))));
  };
  switch (id) {
    case 1:
      zeitungsLeser(0, "neutral");
      if (f >= 100) for (let i = 0; i < 6; i++) { const a = t * (3 + i) + i; out.fx.push({ key: "motte", cw: 100, ch: 100, draw: fxMotte, x: 1.7 + 0.35 * Math.cos(a), y: 3.75 + 0.25 * Math.sin(a * 1.3), z: 4.4 + 0.3 * Math.sin(a), w: 0.07, h: 0.07 }); }
      break;
    case 2: feuerball(out, t, cam); break;
    case 3: {
      const hoch = t > F(380) ? 1 : 0;
      out.places.push(tierKarte(cam, `ren1|${lidAt(t, 3)}|${q(Math.max(0, Math.sin(t * 4)), 5)}|${hoch}|${q(light2D(cam))}`, FLUSS[0] - 1, 0, FLUSS[2] - 0.5, 0.75, (p) => rentier(p, light2D(cam), lidAt(t, 3), Math.max(0, Math.sin(t * 4)), hoch)));
      out.places.push(tierKarte(cam, `ren2|${lidAt(t, 4)}|${hoch}|${q(light2D(cam))}`, FLUSS[0] + 1.8, 0, FLUSS[2] + 1.2, 0.68, (p) => rentier(p, light2D(cam), lidAt(t, 4), 0, hoch)));
      blob(out, FLUSS[0] - 1, 0, FLUSS[2] - 0.5, 1.6); blob(out, FLUSS[0] + 1.8, 0, FLUSS[2] + 1.2, 1.5);
      feuerball(out, t, cam); explosion(out, t, blastT(3)!);
      break;
    }
    case 4: explosion(out, t, blastT(4)!); break;
    case 8: explosion(out, t, blastT(8)!); break;
    case 15: explosion(out, t, blastT(15)!); break;
    case 5: case 6: case 7: {
      const knall = F(760), u = t - knall;
      // Semjonow: sitzt, schwitzt, fliegt vom Stuhl, sitzt benommen auf den Planken
      if (u < 0) {
        const expr: Expr = id === 5 ? "smile_closed" : t > F(670) ? "shock" : "nervous";
        out.places.push(person(cam, 10, SEMJONOW, "sem", -1.3, 0.74, 4.3, { mode: "sit", expr, prop: "tasse", blink: expr === "shock" ? 0 : lidAt(t, 10) }));
        if (id === 6) for (let k = 0; k < 3; k++) { const v = ((t * 0.8 + k * 0.33) % 1); out.fx.push({ key: `puff${q(v, 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(v, 30)), x: -1.3 + (k - 1) * 0.28, y: 1.05 + v * 0.35, z: 4.55, w: 0.18 + v * 0.18, h: 0.18 + v * 0.18, soft: true }); } // Rauch vom Hemd, unter dem Gesicht
      } else {
        const k = Math.min(1, u / 0.6), x = -1.3 - 1.3 * k, y = u < 0.6 ? 0.74 + 0.9 * Math.sin(Math.PI * k) - 0.29 * k : 0.23;
        out.places.push(person(cam, 10, u < 0.6 ? SEMJONOW_OHNE : SEMJONOW_OHNE, "sem2", x, y, 4.4, { mode: u < 0.6 ? "fall" : "sit", expr: u < 0.6 ? "shock" : "dazed", tilt: u < 0.6 ? -60 * k : 0, blink: 0 }));
        if (u < 1.2) out.fx.push({ key: "muetze", cw: 200, ch: 160, draw: fxMuetze, x: -1.3 - 3.2 * u, y: 1.9 + 2.2 * u - 3 * u * u, z: 4.5, w: 0.32, h: 0.26, rot: u * 9 });
        for (const wx of [-2.4, 2.9]) for (let i = 0; i < 9; i++) { // Glassplitter
          if (u > 1.0) break;
          out.fx.push({ key: "splitter", cw: 100, ch: 100, draw: fxSplitter, x: wx + (hh(i, wx) - 0.5) * 1.6 * u, y: 1.6 + (1.5 * hh(i, 7)) * u - 4.9 * u * u, z: 3.3 + (2 + 3 * hh(i, 8)) * u, w: 0.09, h: 0.09, rot: u * 12 + i });
        }
        if (u < 1.5) for (let i = 0; i < 4; i++) out.fx.push({ key: `puff${q(Math.min(0.99, u / 1.5), 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(Math.min(0.99, u / 1.5), 30)), x: -3.4 + i * 2.2, y: 0.7, z: 3.5, w: 0.8 + 0.6 * u, h: 0.8 + 0.6 * u, soft: true }); // Staub an der Wand, nicht vor der Kamera
      }
      out.places.push(person(cam, 11, FRAU, "frau", 0.9, 0.45, 3.45, { expr: u < 0 ? "neutral" : "shock", wave: u > 0 ? q(Math.sin(t * 10), 20) : undefined, blink: u > 0 ? 0 : lidAt(t, 11) }, 0.95));
      blob(out, 0.9, 0.45, 3.45);
      out.places.push(tierKarte(cam, `hund|${lidAt(t, 12)}|${u > 0 ? q(Math.max(0, Math.sin(t * 14)), 4) : 0}|${u > 0 ? 1 : 0}|${q(light2D(cam))}`, 2.3, 0, 6.6, 0.4, (p) => hund(p, light2D(cam), lidAt(t, 12), u > 0 ? Math.max(0, Math.sin(t * 14)) : 0, u > 0 ? 1 : 0)));
      blob(out, 2.3, 0, 6.6, 0.8);
      break;
    }
    case 10: { // Kalenderblätter fliegen vom Stumpf: 1908 ... 1927
      const u = Math.max(0, t - F(950)), jahr = Math.min(1927, 1908 + Math.floor(u / 0.17));
      out.fx.push({ key: `kal${jahr}`, cw: 256, ch: 320, draw: fxKalender(jahr), x: STUMPF[0], y: 0.95, z: STUMPF[2] + 0.05, w: 0.32, h: 0.4 });
      for (let k = 1; k <= 5; k++) {
        const j = jahr - k, v = (u / 0.17) - (j - 1908);
        if (j < 1908 || v > 2.5) continue;
        out.fx.push({ key: `kal${j}`, cw: 256, ch: 320, draw: fxKalender(j), x: STUMPF[0] + 0.5 * v, y: 0.95 + 0.6 * v, z: STUMPF[2] + 0.2 * v, w: 0.32, h: 0.4, rot: v * 2 });
      }
      break;
    }
    case 11: case 12: case 14: case 19: {
      let kx = LAGER[0] + 3 - 2.4 * Math.min(1, (t - F(1054)) / 2.2), kz = LAGER[2] + 3 - 2.6 * Math.min(1, (t - F(1054)) / 2.2), fo: FrontOpts = { mode: "stroll", phase: q((t * 0.9) % 1, 40), expr: "stern", blink: lidAt(t, 20) };
      if (id === 11 && f >= 1119) fo = { expr: "stern", prop: ["notiz", 0], blink: lidAt(t, 20) };
      if (id === 12) { kx = MOOR[0] + 0.5; kz = MOOR[2] + 0.6; fo = { expr: t > F(1215) ? "nervous" : "neutral", prop: "fernglas", blink: 0 }; }
      if (id === 14) { kx = 20.5; kz = 21.5; fo = { expr: "neutral", prop: ["hammer", q(0.5 + 0.5 * Math.sin(t * 7), 20)], blink: lidAt(t, 20) }; }
      if (id === 19) { kx = MOOR[0] + 1.2; kz = MOOR[2] + 1.0; fo = { expr: "stern", prop: "schaufel", tilt: 8 * Math.sin(t * 5), blink: lidAt(t, 20) }; }
      out.places.push(person(cam, 20, KULIK, "kulik", kx, 0, kz, fo));
      blob(out, kx, 0, kz);
      if (id === 11 || id === 19) {
        const tr: [Outfit, string, number, number][] = id === 11 ? [[TRAEGER1, "tr1", -1.8, -2.4], [TRAEGER2, "tr2", 1.4, -3.4]] : [[TRAEGER1, "tr1", -1.6, 2.0]]; // Träger hinter Kulik
        tr.forEach(([o, k, dx, dzRoh], i) => {
          const dz = id === 11 && f >= 1119 ? -3.5 - i : dzRoh; // in Kuliks Nahaufnahme hinter ihm
          out.places.push(person(cam, 21 + i, o, k, kx + dx, 0, kz + dz, id === 11 ? { mode: "stroll", phase: q((t * 0.9 + 0.3 * (i + 1)) % 1, 40), expr: "nervous", prop: "kiste", blink: lidAt(t, 21 + i) } : { expr: "nervous", look: q(Math.sin(t * 3), 2), blink: lidAt(t, 21 + i) }));
          blob(out, kx + dx, 0, kz + dz);
        });
      }
      for (let i = 0; i < (id === 12 ? 10 : 22); i++) { // Mückenschwarm um die Köpfe
        const a = t * (2.5 + hh(i) * 3) + i * 2.1, rr = 0.4 + 0.5 * hh(i, 3);
        out.fx.push({ key: "muecke", cw: 100, ch: 100, draw: fxMuecke, x: kx + Math.cos(a) * rr + (i % 3 ? 0 : 1.2), y: 1.9 + 0.35 * Math.sin(a * 1.7), z: kz + Math.sin(a) * rr, w: 0.045, h: 0.045 });
      }
      if (id === 19) for (let k = 0; k < 3; k++) { const v = ((t * 1.4 + k * 0.33) % 1); out.fx.push({ key: `puff${q(v, 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(v, 30)), x: kx - 0.9 + v * 0.6, y: 0.3 + v * 0.5, z: kz + 0.2, w: 0.5, h: 0.5, soft: true }); }
      break;
    }
    case 18: // leuchtende Staubbänder am Nachthimmel
      for (let i = 0; i < 9; i++) out.fx.push({ key: "glow_staubband", cw: 1024, ch: 256, draw: fxStaubband, x: -90 + i * 22 + 5 * Math.sin(t * 0.2 + i), y: 34 + i * 9, z: -125 - i * 8, w: 280, h: 52, rot: -0.14 + 0.035 * i, soft: true });
      break;
    case 20:
      zeitungsLeser(1, t > F(1965) ? "nervous" : "smile_closed", t > F(1965) ? 1 : 0);
      break;
  }
  return out;
};
