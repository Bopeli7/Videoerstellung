// Die übrigen Welten der Ballonpost: Bahnhofshalle der Gare du Nord (Szenen 3-4), Werkhalle Krupp (8), Norwegen mit
// Schnee-Hochland und Küste (13, 18, 19), Wiese mit Pusteblume (15-16) und die Europa-Karte (14). Jede Welt ist eine
// eigene Gruppe um den Ursprung; paris.ts schaltet pro Szene die passende sichtbar. Bewegliche Teile (Banner, Hülle,
// rollende Kanone) stellt update() pro Frame.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam, prop, Kit } from "./build";
import { ctex, rep, rng, stoneHD, grassHD, brick } from "./paint";
import { twoTone } from "./shade";
import { TAU, Mats, gareTex, gareWingTex, glassRoofTex, signTex, envTex, sackTex, ground, M4, kanone, tafel, tafelTex, kram } from "./bauteile";
import { Welt, smooth, clamp01, LANDUNG, KUESTE_Z, geo, FLUG, EU_K } from "./szene";

// ---------------- Texturen ----------------
const clothTex = (col: string) => ctex("cloth" + col, 512, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) { g.fillStyle = "rgba(90,60,30,0.28)"; g.fillRect(x, 0, 4, 512); g.fillStyle = "rgba(255,250,230,0.18)"; g.fillRect(x + 6, 0, 3, 512); }
  for (let y = 0; y < 512; y += 8) { g.fillStyle = "rgba(120,90,50,0.05)"; g.fillRect(0, y, 512, 2); }
});
const snowTex = () => ctex("snowHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#f2f5fb"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 40; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 60 + r() * 200, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(200,215,240,0.35)" : "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(170,190,225,0.25)"; g.fillRect(r() * 1024, r() * 1024, 3, 2); }
});
const planTex = () => ctex("kruppPlan", 1024, 700, (g) => {
  g.fillStyle = "#e9dfc4"; g.fillRect(0, 0, 1024, 700);
  g.strokeStyle = "#2f4f8a"; g.lineWidth = 6;
  g.beginPath(); g.arc(300, 220, 120, 0, TAU); g.stroke(); // Ballon-Skizze
  g.beginPath(); g.moveTo(230, 320); g.lineTo(285, 420); g.moveTo(370, 320); g.lineTo(315, 420); g.stroke();
  g.strokeRect(270, 420, 60, 45);
  g.beginPath(); g.moveTo(560, 600); g.lineTo(700, 330); g.stroke(); // Lauf
  g.strokeRect(520, 590, 260, 40); g.beginPath(); g.arc(560, 650, 34, 0, TAU); g.arc(740, 650, 34, 0, TAU); g.stroke(); // Wagen
  g.setLineDash([14, 12]); g.beginPath(); g.moveTo(700, 330); g.lineTo(420, 210); g.stroke(); g.setLineDash([]); // Schusslinie
  g.fillStyle = "#2f4f8a"; g.font = "bold 46px Georgia, serif"; g.fillText("BALLON-GESCHÜTZ", 520, 110);
  g.font = "32px Georgia, serif"; g.fillText("Essen, 1870", 640, 160);
  for (let y = 0; y < 700; y += 50) { g.fillStyle = "rgba(47,79,138,0.08)"; g.fillRect(0, y, 1024, 2); }
});
/** stilisierte Europa-Karte 1870 (Land, Meere, Städte, geplanter und tatsächlicher Weg); 1 px = W/2048 */
const LON0 = -10, LON1 = 25, LAT0 = 41, LAT1 = 64;
export const EU_W = (LON1 - LON0) * 0.616 * EU_K, EU_H = (LAT1 - LAT0) * EU_K;
const europaTex = () => ctex("europa", 2048, 2048, (g) => {
  const S = 2048, px = (lon: number, lat: number): [number, number] => [((lon - LON0) / (LON1 - LON0)) * S, ((LAT1 - lat) / (LAT1 - LAT0)) * S];
  const poly = (pts: [number, number][], fill: string, ink = true) => {
    g.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = px(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = "#3b2f3a"; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(); }
  };
  g.fillStyle = "#d9c48e"; g.fillRect(0, 0, S, S); // Land
  for (let i = 0; i < 70; i++) { const x = (i * 739) % S, y = (i * 1171) % S; g.fillStyle = i % 2 ? "rgba(140,170,90,0.18)" : "rgba(255,240,200,0.18)"; g.beginPath(); g.arc(x, y, 80 + (i % 5) * 30, 0, TAU); g.fill(); }
  const SEA = "#6f9cc8";
  poly([[-10, 41], [-9, 43.2], [-1.8, 43.4], [-1.2, 46], [-2.5, 47.3], [-4.7, 48.4], [-1.6, 48.7], [-1.4, 49.7], [0.2, 49.7], [1.6, 50.9], [3.2, 51.4], [4.7, 53],
    [6.8, 53.5], [8.6, 53.9], [8.6, 55], [8.1, 56.8], [10.5, 57.7], [11.2, 58.4], [10.6, 59.4], [8, 58.1], [6.5, 58.1], [5.5, 59], [5, 60.5], [5, 62], [7, 63], [9, 64], [-10, 64]], SEA);
  poly([[11.2, 58.4], [10.5, 57.7], [10.2, 56.5], [10.6, 55.4], [10.9, 54.4], [14, 54], [18, 54.8], [21, 55.2], [21.5, 57], [24, 57.5], [24, 59.5], [25, 60.2], [22.5, 60.4],
    [21.4, 61.5], [21.3, 63.5], [25, 64], [25, 64], [19, 64], [17.3, 62.5], [18.5, 59.6], [16.5, 58.5], [16, 56.5], [14.2, 55.4], [13, 55.4], [12.6, 56.2]], SEA);
  poly([[3, 41], [3.1, 43], [4.8, 43.4], [7.5, 43.8], [8.8, 44.4], [10.2, 43.8], [11, 42.4], [12.3, 41.4], [12.5, 41]], SEA);
  poly([[12.3, 44.5], [12.4, 45.4], [13.7, 45.7], [14.5, 45.2], [16, 43.5], [17.8, 42.8], [19.4, 41.8], [19.4, 41], [16.5, 41], [16, 41.8], [14, 42.6]], SEA);
  const LAND = "#cdb77f";
  poly([[-5.7, 50], [1.4, 51.2], [1.7, 52.6], [0.2, 53.4], [-0.4, 54.5], [-1.6, 55.6], [-2, 57], [-1.8, 57.6], [-3.3, 58.6], [-5, 58.6], [-5.6, 57], [-6.2, 56.3], [-5, 55], [-3, 54.8], [-3.4, 53.4], [-4.6, 53.3], [-4.2, 52.3], [-5.2, 51.7], [-3, 51.4]], LAND);
  poly([[-6, 52.2], [-6.2, 53.3], [-5.9, 54.6], [-7.4, 55.3], [-10, 54.2], [-9.8, 53.4], [-10.4, 51.8], [-8.4, 51.6]], LAND);
  poly([[8.6, 41.4], [9.5, 41.4], [9.5, 43], [8.6, 42.5]], LAND);
  // Wellenstriche im Meer
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 4;
  for (const [lo, la] of [[-6, 46], [-4, 45], [2, 55], [4, 57], [0, 60], [-3, 62], [6, 54.5], [-7, 49]] as [number, number][]) { const [x, y] = px(lo, la); g.beginPath(); g.moveTo(x - 40, y); g.quadraticCurveTo(x - 20, y - 14, x, y); g.quadraticCurveTo(x + 20, y + 14, x + 40, y); g.stroke(); }
  // geplanter Weg Paris -> Tours (gestrichelt) und der tatsächliche Flug (gepunktet)
  const P = px(2.35, 48.85), To = px(0.69, 47.39);
  g.setLineDash([26, 18]); g.strokeStyle = "#3b2f3a"; g.lineWidth = 9; g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(To[0], To[1]); g.stroke();
  g.setLineDash([4, 22]); g.lineCap = "round"; g.strokeStyle = "#c8323a"; g.lineWidth = 12; g.beginPath();
  FLUG.forEach(([lo, la], i) => { const [x, y] = px(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
  const city = (lo: number, la: number, name: string, dx = 24, dy = -20) => {
    const [x, y] = px(lo, la); g.fillStyle = "#3b2f3a"; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.fillStyle = "#f4ead0"; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
    g.fillStyle = "#3b2f3a"; g.font = "bold 64px Georgia, serif"; g.fillText(name, x + dx, y + dy);
  };
  city(2.35, 48.85, "Paris"); city(0.69, 47.39, "Tours", -190, 60); city(9.0, 59.5, "Lifjell", 26, 10);
  g.fillStyle = "rgba(40,60,100,0.7)"; g.font = "italic 72px Georgia, serif";
  const [nx, ny] = px(1.5, 56); g.fillText("Nordsee", nx, ny);
  g.font = "bold 80px Georgia, serif"; g.fillStyle = "rgba(60,45,40,0.8)"; const [ox, oy] = px(7.2, 61.6); g.fillText("Norwegen", ox, oy);
  g.strokeStyle = "#3b2f3a"; g.lineWidth = 14; g.strokeRect(7, 7, S - 14, S - 14);
});

// ---------------- Bauteile ----------------
const snowTree = (b: Batch, M: Mats, x: number, z: number, h: number) => {
  b.add(new THREE.CylinderGeometry(0.12 * h / 6, 0.2 * h / 6, 0.25 * h, 6).translate(x, 0.125 * h, z), M.bark);
  for (const [y, r, hh] of [[0.22, 0.3, 0.4], [0.45, 0.24, 0.35], [0.66, 0.16, 0.3]] as const) {
    b.add(new THREE.ConeGeometry(r * h, hh * h, 9).translate(x, (y + hh / 2) * h, z), M.pine);
    b.add(new THREE.ConeGeometry(r * h * 0.72, hh * h * 0.45, 9).translate(x, (y + hh * 0.78) * h, z), M.snow); // Schneekappe
  }
};

export type WeltenDyn = { banner: THREE.Mesh; huelle: THREE.Mesh; kanone: THREE.Group };
const dyn = {} as WeltenDyn;
export const buildWelten = (kit: Kit) => {
  const M: Mats = {}, r = rng(1871);
  M.floorHall = lam("hallFloor", () => ({ map: rep(stoneHD("hallFloor", ["#cfc6b6", "#c6bcab", "#d6cebf", "#bdb3a2"], "#9a8f80"), 1, 1) }));
  M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3b4552", specular: "#7a8090", shininess: 40 }), 0.15);
  M.glass = lam("hallGlass", () => ({ map: rep(glassRoofTex(), 14, 8), side: THREE.DoubleSide }));
  M.wing = lam("gareWingIn", () => ({ map: gareWingTex() }));
  M.gare = lam("gareFront", () => ({ map: gareTex() }));
  M.trim = lam("trimStone", () => ({ color: "#efe3c8" }));
  M.wood = lam("benchWood", () => ({ color: "#8a5a34" }));
  M.rope = lam("rope", () => ({ color: "#8a6b46" }));
  M.cloth1 = lam("clothA", () => ({ map: clothTex("#ead6a6") }));
  M.cloth2 = lam("clothB", () => ({ map: clothTex("#e3c48a") }));
  M.hose = lam("hose", () => ({ color: "#2c2a30" }));
  M.brick = lam("kruppBrick", () => ({ map: rep(brick(), 6, 3) }));
  M.floorK = lam("kruppFloor", () => ({ color: "#6e6258" }));
  M.dark = lam("kruppDark", () => ({ color: "#3a3436" }));
  M.wagon = lam("wagonWood", () => ({ color: "#7a5a3c" }));
  M.wheel = lam("wheelWood", () => ({ color: "#6b4a30" }));
  M.barrel = twoTone(new THREE.MeshPhongMaterial({ color: "#5a5e68", specular: "#b8b8c0", shininess: 70 }), 0.15);
  M.snow = lam("snowFlat", () => ({ color: "#f4f6fb" }));
  M.snowG = lam("snowHD", () => ({ map: rep(snowTex(), 1, 1) }));
  M.pine = lam("pine", () => ({ color: "#2f5a46" }));
  M.bark = lam("barkHD", () => ({ color: "#8f5d3b" }));
  M.rock = lam("rock", () => ({ color: "#7d7a80" }));
  M.boat = lam("boat", () => ({ color: "#8c4a32" }));
  M.grass = lam("grassHD", () => ({ map: grassHD() }));
  M.map = lam("europaMap", () => ({ map: europaTex() }));
  M.kiste = lam("kiste", () => ({ color: "#a87a4a" })); M.band = lam("eisenband", () => ({ color: "#3d3a40" }));
  M.fass = lam("fass", () => ({ color: "#8a5a34" })); M.sackK = lam("sackKram", () => ({ map: sackTex() }));

  const groups: Partial<Record<Welt, THREE.Group>> = {};
  const grp = (w: Welt) => { const g = new THREE.Group(); g.visible = false; groups[w] = g; return g; };

  // ---- Bahnhofshalle: Front bei z = 0, Halle nach -z, Wartesaal-Nische rechts ----
  {
    const G = grp("bahnhof"), b = new Batch(), roof = new Batch();
    b.add(ground(-30, 30, -92, 4, 3), M.floorHall);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(s < 0 ? -26 : 20, 0, -92), V(s < 0 ? -20 : 26, 0.9, -4)), M.trim); // Bahnsteige
      b.add(s < 0 ? quad(V(-30, 0, 4), V(-30, 0, -92), V(-30, 14, -92), V(-30, 14, 4), 6, 1) : quad(V(30, 0, -92), V(30, 0, 4), V(30, 14, 4), V(30, 14, -92), 6, 1), M.wing); // Innenseiten
      for (let z = -86; z <= -6; z += 10) {
        b.add(new THREE.CylinderGeometry(0.28, 0.34, 14, 10).translate(s * 19, 7, z), M.iron);
        b.add(boxGeo(V(s * 19 - 0.2, 13.6, z - 0.2), V(s * 30, 14.2, z + 0.2)), M.iron);
      }
      roof.add(quad(V(s * 30, 14, -92), V(s * 30, 14, 4), V(0, 26, 4), V(0, 26, -92), 4, 2).scale(1, 1, 1), M.glass);
    }
    // Innenseite der Front mit dem grossen Bogenfenster (Schrift von innen lesbar: u läuft von +x nach -x)
    b.add(quad(V(16, 0, 4), V(-16, 0, 4), V(-16, 30, 4), V(16, 30, 4)), M.gare);
    // Schild GARE DU NORD über dem Mittelgang, davor das Banner (beweglich)
    b.add(boxGeo(V(-6.4, 7.6, -12.25), V(-1.6, 9.2, -12.05)), M.wood); // schmal genug fürs Hochformat
    b.add(quad(V(-6.2, 7.75, -12.04), V(-1.8, 7.75, -12.04), V(-1.8, 9.05, -12.04), V(-6.2, 9.05, -12.04)), lam("signGare", () => ({ map: signTex("gare", "GARE DU NORD", 1024, 210) })));
    for (const x of [-5.8, -2.2]) b.add(boxGeo(V(x - 0.03, 9.2, -12.18), V(x + 0.03, 13.8, -12.12)), M.iron);
    // Leiter am Schild
    for (const x of [-1.45, -0.75]) b.add(boxGeo(V(x - 0.05, 0, -11.6), V(x + 0.05, 8.6, -11.5)), M.wood);
    for (let y = 0.4; y < 8.4; y += 0.4) b.add(boxGeo(V(-1.45, y, -11.58), V(-0.75, y + 0.05, -11.52)), M.wood);
    // Stoffbahnen auf dem Boden, über Böcke gelegt
    for (let i = 0; i < 6; i++) {
      const x = -14 + i * 5.2 + (r() - 0.5), z = -58 + (r() - 0.5) * 8, yaw = (r() - 0.5) * 0.4;
      b.add(boxGeo(V(-1.6, 0.01, -11), V(1.6, 0.05, 11)), i % 2 ? M.cloth1 : M.cloth2, M4(x, 0, z, yaw));
    }
    for (const [x, z] of [[-10, -28], [-4, -30], [3, -26]]) {
      for (const dz of [-1.4, 1.4]) b.add(boxGeo(V(-0.8, 0, dz - 0.06), V(0.8, 1.1, dz + 0.06)), M.wood, M4(x, 0, z));
      b.add(boxGeo(V(-1.4, 1.1, -2.2), V(1.4, 1.16, 2.2)), M.cloth1, M4(x, 0, z));
      for (const s of [-1, 1]) b.add(boxGeo(V(s * 1.4 - 0.03, 0.3, -2.2), V(s * 1.4 + 0.03, 1.12, 2.2)), M.cloth1, M4(x, 0, z));
    }
    // v3: Kreidetafel bei den Näherinnen, Kleinkram
    tafel(b, lam("gagHalle", () => ({ map: tafelTex("halle", ["ABFAHRT: HEUTE", "ZIEL: WOHIN", "DER WIND WILL"]) })), M.wood, -4.6, -55.6, 0, 1.5, 1.0, 0.6);
    kram(b, M, -13.5, -49, 6, 11); kram(b, M, 2, -48, 5, 12); kram(b, M, 15, -36, 5, 13); kram(b, M, 23, -15.5, 4, 14, 1.0);
    // Wartesaal-Nische (rechts hinten): Schild, Bänke, Seile, Gasleitung zur Hülle
    b.add(quad(V(29.9, 4.4, -27), V(29.9, 4.4, -19), V(29.9, 5.6, -19), V(29.9, 5.6, -27)), lam("signAttente", () => ({ map: signTex("attente", "SALLE D'ATTENTE", 1024, 160) })));
    for (const x of [27.6, 24]) { // Bänke: Sitzbrett, Lehne, Füsse (statt Klotz, der die Matrosen verdeckte)
      b.add(boxGeo(V(x - 0.4, 1.3, -28), V(x + 0.4, 1.4, -17)), M.wood);
      b.add(boxGeo(V(x + 0.32, 1.4, -28), V(x + 0.4, 2.0, -17)), M.wood);
      for (const z of [-27.6, -22.5, -17.4]) b.add(boxGeo(V(x - 0.35, 0.9, z - 0.06), V(x + 0.35, 1.3, z + 0.06)), M.wood);
    }
    for (let k = 0; k < 3; k++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 11, 6).rotateX(Math.PI / 2).translate(25.8 - k * 0.3, 1.0 + 0.02 * k, -22.5), M.rope);
    for (const [x, z] of [[22.5, -19], [22.4, -26.5]]) b.add(new THREE.TorusGeometry(0.55, 0.12, 6, 16).rotateX(Math.PI / 2).translate(x, 1.0, z), M.rope);
    b.add(new THREE.CylinderGeometry(0.18, 0.18, 26, 8).rotateZ(Math.PI / 2).translate(16.5, 0.3, -40), M.hose);
    b.add(new THREE.CylinderGeometry(0.25, 0.25, 6, 8).translate(29.6, 3, -40), M.iron);
    b.build(G); roof.build(G, false);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.5).translate(0, -0.75, 0), lam("bannerFabrique", () => ({ map: signTex("fabrique", "FABRIQUE DE BALLONS", 1024, 230, "#f1e6c8", "#7a2a22"), side: THREE.DoubleSide })));
    banner.position.set(-4, 9.15, -11.95); banner.castShadow = true; G.add(banner);
    const huelle = new THREE.Mesh(new THREE.SphereGeometry(6.2, 36, 20), lam("env1", () => ({ map: envTex(1) })));
    huelle.position.set(6, 0, -40); huelle.castShadow = true; huelle.receiveShadow = true; G.add(huelle);
    dyn.banner = banner; dyn.huelle = huelle;
  }

  // ---- Werkhalle Krupp ----
  {
    const G = grp("krupp"), b = new Batch();
    b.add(ground(-22, 22, -30, 12, 4), M.floorK);
    b.add(quad(V(-22, 0, -30), V(22, 0, -30), V(22, 13, -30), V(-22, 13, -30), 1, 1), M.brick);
    for (const s of [-1, 1]) b.add(quad(s < 0 ? V(-22, 0, 12) : V(22, 0, -30), s < 0 ? V(-22, 0, -30) : V(22, 0, 12), s < 0 ? V(-22, 13, -30) : V(22, 13, 12), s < 0 ? V(-22, 13, 12) : V(22, 13, -30), 1, 1), M.brick);
    for (let z = -28; z <= 10; z += 6) { b.add(boxGeo(V(-22, 12.4, z - 0.2), V(22, 12.9, z + 0.2)), M.dark); b.add(boxGeo(V(-0.2, 12.9, z - 0.2), V(0.2, 16, z + 0.2)), M.dark); }
    for (const s of [-1, 1]) b.add(quad(V(s * 22.5, 12.9, s < 0 ? 12 : -30), V(s * 22.5, 12.9, s < 0 ? -30 : 12), V(0, 17, s < 0 ? -30 : 12), V(0, 17, s < 0 ? 12 : -30), 4, 2), lam("kruppRoof", () => ({ color: "#4a4448", side: THREE.DoubleSide })));
    b.add(quad(V(-9, 8.2, -29.9), V(9, 8.2, -29.9), V(9, 11.4, -29.9), V(-9, 11.4, -29.9)), lam("signKrupp", () => ({ map: signTex("krupp", "FRIED. KRUPP", 1024, 200, "#2e2a2c", "#e8c45a") })));
    // v3: Ziel-Schild hinter dem Tisch, Kleinkram
    tafel(b, lam("gagKrupp", () => ({ map: tafelTex("krupp", ["ZIEL:", "BALLONE"], 1024, 600, "#efe2c2", "#a8231e", "#3a3436") })), M.wood, 0.5, -9.8, 0, 1.5, 0.9, 1.2);
    kram(b, M, -4.6, -10.6, 4, 21, 1.1); kram(b, M, 4.5, -13, 6, 22); kram(b, M, -9, -15, 4, 23);
    // Schmiedeofen mit Glut
    b.add(boxGeo(V(-17, 0, -29.5), V(-9, 6, -24)), M.brick);
    b.add(boxGeo(V(-14.5, 4, -24.2), V(-11.5, 5.5, -23.9)), M.dark);
    // Tisch mit Plan, Amboss, Werkbank
    b.add(boxGeo(V(-1.4, 0.95, -7.6), V(1.4, 1.05, -5.8)), M.wood);
    for (const [x, z] of [[-1.3, -7.5], [1.3, -7.5], [-1.3, -5.9], [1.3, -5.9]]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.95, z + 0.05)), M.wood);
    b.add(quad(V(-1.2, 1.052, -5.95), V(1.2, 1.052, -5.95), V(1.2, 1.052, -7.45), V(-1.2, 1.052, -7.45)), lam("kruppPlan", () => ({ map: planTex() })));
    b.add(boxGeo(V(-6.8, 0, -12.6), V(-6.0, 0.55, -12.0)), M.dark);
    b.add(boxGeo(V(-7.0, 0.55, -12.55), V(-5.7, 0.85, -12.05)), M.barrel);
    b.add(boxGeo(V(14, 0, -28), V(21, 1.0, -20)), M.wood);
    for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.16, 0.2, 2.6, 12).rotateZ(Math.PI / 2).translate(17.5, 1.2 + i * 0.32, -24 + (i % 2) * 0.4), M.barrel); // Rohlinge
    b.build(G);
    const glut = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 1.6, 0.4) }));
    glut.position.set(-13, 4.75, -23.85); G.add(glut);
    const kb = new Batch(), kg = new THREE.Group();
    kanone(kb, M, 0, 0, Math.PI / 2, 0.45, true); kb.build(kg);
    kg.position.set(16, 0, -10); G.add(kg); dyn.kanone = kg;
  }

  // ---- Norwegen: Schnee-Hochland, Elch-Lichtung, Küste ab z = KUESTE_Z ----
  {
    const G = grp("norwegen"), b = new Batch();
    b.add(ground(-300, 300, -400, KUESTE_Z + 1, 12), M.snowG);
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2);
    for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.1 + 0.08 * i), d = 140 + (i % 3) * 60; b.add(hill, M.snow, new THREE.Matrix4().compose(V(Math.cos(a) * d * 1.6, -2, Math.sin(a) * d), new THREE.Quaternion(), V(90 + (i % 4) * 30, 24 + (i % 3) * 10, 60))); }
    for (let i = 0; i < 70; i++) {
      const x = (r() - 0.5) * 220, z = -20 - r() * 160;
      if (Math.abs(x - LANDUNG[0]) < 30 && z > -40) continue;
      snowTree(b, M, x, z, 6 + r() * 5);
    }
    for (const [x, z, h] of [[22, -6, 7], [27, 2, 9], [-24, 8, 8], [-30, -2, 6], [18, 14, 6.5]] as const) snowTree(b, M, x, z, h);
    // Wegweiser LIFJELL neben dem Elch
    b.add(boxGeo(V(15.4, 0, -2.6), V(15.6, 2.4, -2.4)), M.wood);
    b.add(quad(V(13.9, 1.7, -2.38), V(16.9, 1.7, -2.38), V(16.9, 2.3, -2.38), V(13.9, 2.3, -2.38)), lam("signLifjell", () => ({ map: signTex("lifjell", "LIFJELL", 512, 110, "#d9b886", "#3a2a20") })));
    // v3: zweites Schild unter LIFJELL
    b.add(quad(V(13.9, 1.0, -2.38), V(16.9, 1.0, -2.38), V(16.9, 1.55, -2.38), V(13.9, 1.55, -2.38)), lam("gagTours", () => ({ map: tafelTex("tours", ["TOURS? FALSCHE RICHTUNG."], 1024, 190, "#d9b886", "#3a2a20", "#8a5a34") })));
    kram(b, M, -5, KUESTE_Z - 1, 4, 31, 1.2);
    // Küste: Felsen, Meer, Fischerboot
    for (let i = 0; i < 26; i++) { const x = -40 + i * 3.4 + (r() - 0.5) * 2, s = 0.5 + r() * 0.8; b.add(new THREE.DodecahedronGeometry(s, 0), M.rock, new THREE.Matrix4().compose(V(x, 0.2, KUESTE_Z + 1.2 + r() * 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r(), r())), V(1.3, 0.6, 1))); }
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 600).rotateX(-Math.PI / 2).translate(0, -0.35, KUESTE_Z + 300), twoTone(new THREE.MeshLambertMaterial({ color: "#2f5f8a" })));
    sea.receiveShadow = true; G.add(sea);
    b.add(boxGeo(V(-2.2, -0.4, -0.9), V(2.2, 0.5, 0.9)), M.boat, M4(9, 0, KUESTE_Z + 9, 0.4));
    b.add(boxGeo(V(-0.06, 0.5, -0.06), V(0.06, 4.5, 0.06)), M.wood, M4(9, 0, KUESTE_Z + 9, 0.4));
    b.build(G);
  }

  // ---- Wiese ----
  {
    const G = grp("wiese"), b = new Batch();
    b.add(ground(-200, 200, -300, 60, 4), M.grass);
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2);
    const hm = lam("hillWiese", () => ({ color: "#86bb5e" }));
    for (let i = 0; i < 6; i++) b.add(hill, hm, new THREE.Matrix4().compose(V(-160 + i * 70, -2, -180 - (i % 2) * 40), new THREE.Quaternion(), V(80, 22 + (i % 3) * 8, 50)));
    for (const [x, z, h] of [[-14, -22, 9], [12, -30, 10], [26, -16, 8], [-30, -40, 11], [40, -55, 12]] as const) prop(b, kit, "tree_oak", x, 0, z, h, x);
    const flower = (x: number, z: number, col: string) => {
      b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4).translate(x, 0.14, z), lam("stem", () => ({ color: "#4f8a3c" })));
      b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(x, 0.3, z), lam("flower" + col, () => ({ color: col })));
    };
    for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 30, z = -r() * 26 + 3; if (Math.hypot(x, z) < 1.2) continue; flower(x, z, ["#f2d34a", "#f4f1e8", "#d96aa0", "#f2d34a"][i % 4]); }
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 18, z = -r() * 16 + 2; if (Math.hypot(x, z) < 1.5) continue; // weitere Pusteblumen
      b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 4).translate(x, 0.175, z), lam("stem", () => ({ color: "#4f8a3c" })));
      b.add(new THREE.SphereGeometry(0.07, 10, 8).translate(x, 0.38, z), lam("puffball", () => ({ color: "#f6f4ee" }))); }
    b.build(G);
  }

  // ---- Europa-Karte ----
  {
    const G = grp("europa"), b = new Batch();
    const [cx, cz] = geo((LON0 + LON1) / 2, (LAT0 + LAT1) / 2);
    b.add(quad(V(cx - EU_W / 2, 0, cz + EU_H / 2), V(cx + EU_W / 2, 0, cz + EU_H / 2), V(cx + EU_W / 2, 0, cz - EU_H / 2), V(cx - EU_W / 2, 0, cz - EU_H / 2)), M.map);
    b.add(ground(-3000, 3000, -3000, 3000, 50, -0.5), lam("mapSea", () => ({ color: "#6f9cc8" }))); // ausserhalb der Karte Meer statt Tisch
    b.build(G, false);
  }
  return { groups, dyn };
};
/** bewegliche Teile pro Frame */
export const updateWelten = (d: WeltenDyn, id: number, f: number) => {
  if (id === 3) { // Banner rollt sich über das Schild ab ("Ballonfabriken", 376)
    const u = smooth((f - 360) / 30);
    d.banner.scale.set(1, 0.04 + 0.96 * u, 1);
  } else if (id === 4) d.banner.scale.set(1, 1, 1);
  if (id === 3 || id === 4) { // Hülle bläht sich ab "Gaswerke" (463) auf
    const u = id === 3 ? 0 : smooth((f - 455) / 110);
    const sy = 0.16 + 0.84 * u, sx = 1.25 - 0.25 * u;
    d.huelle.scale.set(sx, sy, sx); d.huelle.position.y = 6.2 * sy;
  }
  if (id === 8) { // die Kanone rollt auf "Nur für Ballone" (1006) ins Bild
    const u = clamp01((f - 1000) / 34), e = 1 - (1 - u) ** 3;
    d.kanone.position.set(16 - 12 * e, 0, -10);
    d.kanone.rotation.z = 0;
  }
};
