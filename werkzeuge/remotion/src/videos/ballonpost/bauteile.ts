// Gemeinsame Bauteile der Ballonpost-Welten: gemalte Texturen (Gare du Nord, Schilder, Ballonhülle, Korb, Säcke,
// Fahnen, Mond), Boden-Helfer und die Kanonen. Genutzt von paris.ts und welten.ts.
import * as THREE from "three";
import { Batch, boxGeo, quad, V } from "./build";
import { ctex } from "./paint";

export const TAU = Math.PI * 2;
export type Mats = Record<string, THREE.Material>;
// ---------------- gemalte Texturen ----------------
/** Mittelpavillon der Gare du Nord: Steinfront, grosses Bogenfenster, Pilaster, Fries mit Schrift */
export const gareTex = () => ctex("gareFront", 1400, 1400, (g, r) => {
  const W = 1400, H = 1400;
  g.fillStyle = "#e4d6bd"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 46) { g.fillStyle = "rgba(120,100,80,0.18)"; g.fillRect(0, y, W, 2); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "110,90,70"},0.05)`; g.beginPath(); g.arc(r() * W, r() * H, 20 + r() * 60, 0, TAU); g.fill(); }
  // Bogenfenster (Glas in Sprossen)
  const cx = W / 2, top = 330, bot = 1180, rw = 300;
  g.fillStyle = "#5d7aa0"; g.beginPath(); g.moveTo(cx - rw, bot); g.lineTo(cx - rw, top + rw); g.arc(cx, top + rw, rw, Math.PI, 0); g.lineTo(cx + rw, bot); g.closePath(); g.fill();
  g.save(); g.clip();
  const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, "rgba(210,230,255,0.45)"); gr.addColorStop(1, "rgba(30,50,90,0.25)");
  g.fillStyle = gr; g.fillRect(cx - rw, top, rw * 2, bot - top);
  g.strokeStyle = "#3a3a46"; g.lineWidth = 8;
  for (let x = cx - rw; x <= cx + rw; x += 75) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); }
  for (let y = top + 40; y <= bot; y += 95) { g.beginPath(); g.moveTo(cx - rw, y); g.lineTo(cx + rw, y); g.stroke(); }
  g.restore();
  g.strokeStyle = "#7a6a58"; g.lineWidth = 22; g.beginPath(); g.moveTo(cx - rw, bot); g.lineTo(cx - rw, top + rw); g.arc(cx, top + rw, rw, Math.PI, 0); g.lineTo(cx + rw, bot); g.stroke();
  // Pilaster
  for (const x of [80, 260, W - 260 - 60, W - 80 - 60]) {
    g.fillStyle = "#efe4cf"; g.fillRect(x, 300, 60, 1000);
    g.fillStyle = "rgba(90,70,50,0.25)"; g.fillRect(x + 50, 300, 10, 1000);
  }
  // Fries mit Schrift
  g.fillStyle = "#cdbb9b"; g.fillRect(0, 160, W, 120);
  g.fillStyle = "#3a2f2a"; g.font = "bold 92px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GARE  DU  NORD", cx, 222);
  g.fillStyle = "rgba(60,45,35,0.4)"; g.fillRect(0, 280, W, 6); g.fillRect(0, 156, W, 6);
  // Portale unten
  for (const x of [170, W - 170]) { g.fillStyle = "#3b3433"; g.beginPath(); g.moveTo(x - 70, H - 20); g.lineTo(x - 70, H - 230); g.arc(x, H - 230, 70, Math.PI, 0); g.lineTo(x + 70, H - 20); g.fill(); }
});
/** Seitenflügel der Gare du Nord: Arkaden unten, Fenster oben */
export const gareWingTex = () => ctex("gareWing", 1024, 512, (g) => {
  g.fillStyle = "#e2d3b9"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 30) { g.fillStyle = "rgba(120,100,80,0.16)"; g.fillRect(0, y, 1024, 2); }
  for (let i = 0; i < 6; i++) {
    const x = 85 + i * 170;
    g.fillStyle = "#4a4448"; g.beginPath(); g.moveTo(x - 50, 500); g.lineTo(x - 50, 330); g.arc(x, 330, 50, Math.PI, 0); g.lineTo(x + 50, 500); g.fill();
    g.fillStyle = "#56709a"; g.fillRect(x - 35, 90, 70, 150);
    g.strokeStyle = "#3a3a46"; g.lineWidth = 5; g.strokeRect(x - 35, 90, 70, 150); g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 240); g.stroke();
  }
  g.fillStyle = "#cdbb9b"; g.fillRect(0, 0, 1024, 40);
});
/** Glasdach der Bahnhofshalle: Eisensprossen über bläulichem Glas (eine Kachel = 4 x 6 m) */
export const glassRoofTex = () => ctex("glassRoof", 256, 256, (g) => {
  g.fillStyle = "#7f93ab"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(220,235,255,0.25)"; g.fillRect(8, 8, 110, 240); g.fillRect(136, 8, 110, 240);
  g.fillStyle = "#3d434e"; g.fillRect(0, 0, 256, 8); g.fillRect(0, 0, 8, 256); g.fillRect(124, 0, 8, 256);
});
export const signTex = (key: string, text: string, w = 1024, h = 220, bg = "#efe6cf", fg = "#2a2422") => ctex("sign_" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
  let size = Math.round(h * 0.42);
  g.font = `bold ${size}px Georgia, serif`;
  while (size > 10 && g.measureText(text).width > w - 70) { size -= 2; g.font = `bold ${size}px Georgia, serif`; } // passt die Schrift ein
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 4);
});
/** Ballonhülle: senkrechte Bahnen (abwechselnd zwei Töne), Netz als Rauten, Name auf einem Band */
export const envTex = (seed: number, name?: string) => ctex(`env_${seed % 4}_${name ?? ""}`, 1024, 1024, (g) => {
  const W = 1024, H = 1024, pal = [["#efd9a6", "#e0c487"], ["#ead6b0", "#c9563f"], ["#f0e0b8", "#4f6f9a"], ["#e8d0a0", "#d9b46a"]][seed % 4];
  const n = 16;
  for (let i = 0; i < n; i++) { g.fillStyle = pal[i % 2]; g.fillRect((i * W) / n, 0, W / n + 1, H); }
  for (let i = 0; i < n; i++) { g.fillStyle = "rgba(70,50,30,0.25)"; g.fillRect((i * W) / n, 0, 3, H); }
  // Netz: Rauten über der oberen Hälfte bis zum Äquator
  g.strokeStyle = "rgba(60,45,30,0.55)"; g.lineWidth = 3;
  for (let k = -24; k <= 24; k++) {
    g.beginPath(); for (let y = 0; y <= H * 0.62; y += 8) g.lineTo((k * W) / 24 + y * 0.9, y); g.stroke();
    g.beginPath(); for (let y = 0; y <= H * 0.62; y += 8) g.lineTo((k * W) / 24 - y * 0.9, y); g.stroke();
  }
  if (name) {
    g.fillStyle = "#f6ecd2"; g.fillRect(0, H * 0.5, W, 110);
    g.fillStyle = "#3b2a26"; g.fillRect(0, H * 0.5, W, 6); g.fillRect(0, H * 0.5 + 104, W, 6);
    g.fillStyle = "#2b2020"; g.font = "bold 70px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (const cx of [W * 0.25, W * 0.75]) g.fillText(name, cx, H * 0.5 + 58);
  }
});
/** Korbgeflecht: waagrechte Ruten, die abwechselnd über und unter den senkrechten Staken laufen */
export const wickerTex = () => ctex("wicker2", 512, 512, (g, r) => {
  g.fillStyle = "#8a5f33"; g.fillRect(0, 0, 512, 512);
  const rowH = 22, stake = 46;
  for (let y = 30, row = 0; y < 512; y += rowH, row++) for (let x = -stake; x < 512; x += stake) {
    const xo = x + (row % 2) * (stake / 2);
    const gr = g.createLinearGradient(0, y, 0, y + rowH - 4);
    gr.addColorStop(0, "#d9ad6c"); gr.addColorStop(0.5, "#c29355"); gr.addColorStop(1, "#946634");
    g.fillStyle = gr; g.beginPath(); g.ellipse(xo + stake / 2, y + rowH / 2 - 2, stake / 2 + 2, rowH / 2 - 2, 0, 0, TAU); g.fill();
    g.fillStyle = `rgba(80,45,20,${0.1 + 0.15 * r()})`; g.fillRect(xo + stake / 2 - 1, y, 2, rowH - 4);
  }
  g.fillStyle = "#6b4a2a"; g.fillRect(0, 0, 512, 28); g.fillStyle = "rgba(255,220,170,0.25)"; g.fillRect(0, 4, 512, 5);
});
export const sackTex = () => ctex("sack", 256, 256, (g) => {
  g.fillStyle = "#d9c49a"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) { g.fillStyle = "rgba(120,95,60,0.12)"; g.fillRect(0, y, 256, 2); }
  g.fillStyle = "#3a2e28"; g.font = "bold 44px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POSTES", 128, 140);
});
export const flagPreussen = () => ctex("flagPreussen", 256, 160, (g) => { g.fillStyle = "#1c1c22"; g.fillRect(0, 0, 256, 80); g.fillStyle = "#f2efe6"; g.fillRect(0, 80, 256, 80); });
export const flagFrance = () => ctex("flagFrance", 240, 160, (g) => { g.fillStyle = "#2f4f9a"; g.fillRect(0, 0, 80, 160); g.fillStyle = "#f4f1e8"; g.fillRect(80, 0, 80, 160); g.fillStyle = "#c8323a"; g.fillRect(160, 0, 80, 160); });
export const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 56, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
export const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- Geometrie-Helfer ----------------
/** waagrechtes Rechteck (Boden), Textur alle `tile` Meter */
export const ground = (x0: number, x1: number, z0: number, z1: number, tile: number, y = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile);
/** Ring (Boden) zwischen r0 und r1 */
export const ringGeo = (r0: number, r1: number, y = 0, seg = 96) => { const g = new THREE.RingGeometry(r0, r1, seg, 1); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
export const M4 = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);

// ---------------- Krupp-Kanone ----------------
export const kanone = (b: Batch, M: Mats, x: number, z: number, yaw: number, elev: number, krupp = false) => {
  const m = M4(x, 0, z, yaw);
  if (krupp) { // Ballonkanone: Lafette auf einem Wagen mit vier Rädern, Lauf steil nach oben
    b.add(boxGeo(V(-1.0, 0.75, -1.6), V(1.0, 1.05, 1.6)), M.wagon, m);
    for (const [sx, sz] of [[-1, -1.1], [1, -1.1], [-1, 1.1], [1, 1.1]]) {
      const w = new THREE.CylinderGeometry(0.62, 0.62, 0.12, 18).rotateZ(Math.PI / 2).translate(sx * 1.08, 0.62, sz);
      b.add(w, M.wheel, m);
      b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10).rotateZ(Math.PI / 2).translate(sx * 1.08, 0.62, sz), M.iron, m);
    }
    b.add(new THREE.CylinderGeometry(0.28, 0.36, 0.9, 12).translate(0, 1.5, 0), M.iron, m); // Drehzapfen
    const barrel = new THREE.CylinderGeometry(0.11, 0.17, 3.2, 14).translate(0, 1.6, 0).rotateX(-elev).translate(0, 1.95, 0.0);
    b.add(barrel, M.barrel, m);
    b.add(new THREE.SphereGeometry(0.3, 14, 10).translate(0, 1.95, 0), M.barrel, m);
    return;
  }
  // Feldkanone auf Lafette
  b.add(new THREE.CylinderGeometry(0.1, 0.15, 2.4, 12).rotateX(-(Math.PI / 2 - elev)).translate(0, 1.15, -0.6), M.barrel, m);
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.65, 0.65, 0.1, 16).rotateZ(Math.PI / 2).translate(sx * 0.65, 0.65, 0), M.wheel, m);
  b.add(boxGeo(V(-0.25, 0.4, 0), V(0.25, 0.7, 2.2)), M.wagon, m);
};


// ---------------- v3: Kleinkram und Schrift-Gags ----------------
/** Tafel/Schild mit mehreren Zeilen (Kreide auf Grün oder Farbe auf Holz), Schrift passt sich der Breite an */
export const tafelTex = (key: string, lines: string[], w = 1024, h = 640, bg = "#2f4a3a", fg = "#f2efe4", rahmen = "#7a5232") => ctex("tafel_" + key, w, h, (g) => {
  g.fillStyle = rahmen; g.fillRect(0, 0, w, h);
  g.fillStyle = bg; g.fillRect(26, 26, w - 52, h - 52);
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(40 + ((i * 97) % (w - 80)), 40 + ((i * 53) % (h - 80)), 120, 6); }
  const lh = (h - 120) / lines.length;
  lines.forEach((t, i) => {
    let size = Math.round(lh * 0.62);
    g.font = `bold ${size}px Georgia, serif`;
    while (size > 12 && g.measureText(t).width > w - 110) { size -= 2; g.font = `bold ${size}px Georgia, serif`; }
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(t, w / 2, 60 + lh * (i + 0.5));
  });
});
/** Schild auf zwei Pfosten, Front zeigt nach yaw (0 = +z), Unterkante auf y0 */
export const tafel = (b: Batch, mat: THREE.Material, wood: THREE.Material, x: number, z: number, yaw: number, w: number, h: number, y0 = 1.0) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  b.add(quad(V(-w / 2, y0, 0.06), V(w / 2, y0, 0.06), V(w / 2, y0 + h, 0.06), V(-w / 2, y0, 0.06).setY(y0 + h)), mat, m);
  b.add(boxGeo(V(-w / 2 - 0.05, y0 - 0.05, -0.04), V(w / 2 + 0.05, y0 + h + 0.05, 0.05)), wood, m);
  for (const sx of [-1, 1]) b.add(boxGeo(V(sx * (w / 2 - 0.15) - 0.05, 0, -0.1), V(sx * (w / 2 - 0.15) + 0.05, y0 + 0.1, 0)), wood, m);
};
/** Haufen aus Kisten, Fässern und Postsäcken um (cx, cz) */
export const kram = (b: Batch, M: Mats, cx: number, cz: number, n: number, seed: number, spread = 2.2) => {
  let s = seed * 9301 + 49297;
  const r = () => { s = (s * 16807) % 2147483647; return (s % 10000) / 10000; };
  for (let i = 0; i < n; i++) {
    const x = cx + (r() - 0.5) * spread * 2, z = cz + (r() - 0.5) * spread * 2, k = r(), yaw = r() * 3;
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    if (k < 0.4) { const a = 0.45 + r() * 0.35; b.add(boxGeo(V(-a, 0, -a * 0.8), V(a, a * 1.3, a * 0.8)), M.kiste, m); b.add(boxGeo(V(-a - 0.02, a * 0.6, -a * 0.8 - 0.02), V(a + 0.02, a * 0.7, a * 0.8 + 0.02)), M.band, m); }
    else if (k < 0.7) { b.add(new THREE.CylinderGeometry(0.32, 0.28, 0.9, 14).translate(0, 0.45, 0), M.fass, m); b.add(new THREE.TorusGeometry(0.31, 0.025, 6, 18).rotateX(Math.PI / 2).translate(0, 0.65, 0), M.band, m); }
    else b.add(new THREE.SphereGeometry(0.32, 12, 8).scale(1, 1.25, 0.8).translate(0, 0.36, 0), M.sackK, m);
  }
};
