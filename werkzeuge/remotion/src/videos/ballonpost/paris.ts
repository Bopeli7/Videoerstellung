// Welt "Paris 1870" für die Ballonpost: Gare du Nord mit Platz, Haussmann-Häuser mit Mansarddächern, Boulevard mit
// Platanen und Gaslaternen, Stadtmauer mit der Porte de la Chapelle, preussische Lager mit Zelten und Kanonen,
// die Krupp-Ballonkanone, und die Ballone (Hülle mit Bahnen und Netz, Korb, Postsäcke). Tag, Nacht und Abendlicht.
// Gleiche Bausteine und Licht-Logik wie die Brücken-Welt (world.ts): Zwei-Ton-Materialien, untone() für Himmel und
// Nebel, Sonne kamerabezogen und pro Einstellung eingefroren. Noch ohne Figuren (kommen in cast.ts).
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, V, lam, prop, Kit } from "./build";
import { ctex, rep, rng, facadeHD, roofHD, cobbleHD, grassHD, stoneHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightKey, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { TAU, Mats, gareTex, gareWingTex, glassRoofTex, signTex, envTex, wickerTex, sackTex, flagPreussen, flagFrance, discTex, haloTex, ground, ringGeo, M4, kanone, tafel, tafelTex, kram } from "./bauteile";
import { Pool, Actor, Fx } from "./cast";
import { figurenParis } from "./figuren";
import { buildWelten, updateWelten, WeltenDyn } from "./welten";
import { FPS, SHOTS, ShotDef, V3, camAt, ballonsAt, Ballon, GARE_Z, LAUNCH, MAUER_R, TOR, KANONE, LAGER_R } from "./szene";



const STONE = ["#e8dcc2", "#e2d2b4", "#eadfca", "#dccaa8"];
const ZINC = "#7f8b9b";
/** Haussmann-Wohnhaus: Front (lokal +z) w breit, d tief, `floors` Geschosse à 2.8 m, Mansarddach aus Zink mit
 *  Gauben und Kaminen, Balkongitter im 2. und 5. Geschoss. detail = false für die Stadt im Hintergrund. */
const immeuble = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, floors: number, si: number, detail = true) => {
  const h = floors * 2.8, m = M4(x, 0, z, yaw), hw = w / 2, hd = d / 2, wall = STONE[si % 4];
  const front = detail ? lam(`imF${si % 4}_${w}_${floors}`, () => ({ map: facadeHD(`imF${si % 4}_${w}_${floors}`, w, h, { wall, shutter: "#6b7480", door: true }) }))
    : lam(`imFar${si % 4}`, () => ({ map: rep(facadeHD(`imFar${si % 4}`, 11, 14, { wall, shutter: "#6b7480" }), 2, 1) }));
  const side = detail ? lam(`imS${si % 4}_${floors}`, () => ({ map: facadeHD(`imS${si % 4}_${floors}`, 8, h, { wall, shutter: "#6b7480" }) })) : front;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), side, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side, m);
  // Mansarde: steiler unterer Teil (3.2 m, 1.1 m eingezogen), flaches Oberdach
  const zinc = lam("zinc", () => ({ map: roofHD(ZINC, true), side: THREE.DoubleSide })), top = lam("zincTop", () => ({ color: "#6d7888" }));
  const mh = 3.2, ins = 1.1, H2 = h + mh, ru = w / 3, rv = 1.2;
  b.add(quad(V(-hw, h, hd), V(hw, h, hd), V(hw - ins, H2, hd - ins), V(-hw + ins, H2, hd - ins), ru, rv), zinc, m);
  b.add(quad(V(hw, h, -hd), V(-hw, h, -hd), V(-hw + ins, H2, -hd + ins), V(hw - ins, H2, -hd + ins), ru, rv), zinc, m);
  b.add(quad(V(-hw, h, -hd), V(-hw, h, hd), V(-hw + ins, H2, hd - ins), V(-hw + ins, H2, -hd + ins), d / 3, rv), zinc, m);
  b.add(quad(V(hw, h, hd), V(hw, h, -hd), V(hw - ins, H2, -hd + ins), V(hw - ins, H2, hd - ins), d / 3, rv), zinc, m);
  b.add(quad(V(-hw + ins, H2, hd - ins), V(hw - ins, H2, hd - ins), V(hw - ins, H2, -hd + ins), V(-hw + ins, H2, -hd + ins)), top, m);
  // Kamine: eine Reihe auf der Brandmauer
  const chim = lam("chimStone", () => ({ color: "#c9a588" })), pot = lam("chimPot", () => ({ color: "#b8684a" }));
  for (const sx of [-1, 1]) {
    b.add(boxGeo(V(sx * (hw - ins - 0.6) - 0.5, H2 - 0.2, -1.2), V(sx * (hw - ins - 0.6) + 0.5, H2 + 1.6, 1.2)), chim, m);
    for (const zz of [-0.7, 0, 0.7]) b.add(new THREE.CylinderGeometry(0.12, 0.15, 0.5, 8).translate(sx * (hw - ins - 0.6), H2 + 1.85, zz), pot, m);
  }
  if (!detail) return;
  const trim = lam("trimStone", () => ({ color: "#efe3c8" })), iron = lam("ironBalcony", () => ({ color: "#2c3038" }));
  // Gesims unter der Mansarde und über dem Erdgeschoss
  b.add(boxGeo(V(-hw - 0.1, h - 0.35, hd), V(hw + 0.1, h, hd + 0.35)), trim, m);
  b.add(boxGeo(V(-hw, 3.0, hd), V(hw, 3.25, hd + 0.18)), trim, m);
  // Balkone (Platte + Handlauf) im 2. und 5. Geschoss über die ganze Breite
  for (const fl of [2, 4]) {
    const y = fl * 2.8 + 0.8;
    b.add(boxGeo(V(-hw + 0.2, y, hd), V(hw - 0.2, y + 0.12, hd + 0.55)), trim, m);
    b.add(boxGeo(V(-hw + 0.2, y + 0.95, hd + 0.48), V(hw - 0.2, y + 1.02, hd + 0.55)), iron, m);
    for (let px = -hw + 0.3; px <= hw - 0.3; px += 0.9) b.add(boxGeo(V(px - 0.02, y + 0.12, hd + 0.5), V(px + 0.02, y + 0.95, hd + 0.53)), iron, m);
  }
  // Gauben in der Mansarde
  const nWin = Math.max(1, Math.floor(w / 2.2)), dorm = lam("dormer", () => ({ color: "#e9dfca" })), dglass = lam("dormerGlass", () => ({ color: "#4f6688" }));
  for (let i = 0; i < nWin; i++) {
    const px = -hw + ((i + 0.5) / nWin) * w;
    if (Math.abs(px) > hw - ins - 0.4) continue;
    b.add(boxGeo(V(px - 0.55, h + 0.5, hd - 0.9), V(px + 0.55, h + 2.2, hd - 0.15)), dorm, m);
    b.add(quad(V(px - 0.35, h + 0.75, hd - 0.14), V(px + 0.35, h + 0.75, hd - 0.14), V(px + 0.35, h + 1.9, hd - 0.14), V(px - 0.35, h + 1.9, hd - 0.14)), dglass, m);
    b.add(tri(V(px - 0.7, h + 2.2, hd - 0.1), V(px + 0.7, h + 2.2, hd - 0.1), V(px, h + 2.75, hd - 0.5)), zinc, m);
  }
};
/** Fensterpositionen einer Front (für die nachts beleuchteten Fenster), Welt-Koordinaten + Blickrichtung */
const windowsOf = (x: number, z: number, yaw: number, w: number, d: number, floors: number) => {
  const out: { p: THREE.Vector3; yaw: number }[] = [];
  const nWin = Math.max(1, Math.floor(w / 2.2)), m = M4(x, 0, z, yaw);
  for (let fl = 1; fl < floors; fl++) for (let i = 0; i < nWin; i++) {
    const lx = -w / 2 + ((i + 0.5) / nWin) * w, ly = fl * 2.8 + 0.9 + 0.66;
    out.push({ p: V(lx, ly, d / 2 + 0.03).applyMatrix4(m), yaw });
  }
  return out;
};

// ---------------- Ballon ----------------
const ENV_R = 6.2; // Hüllenradius
/** birnenförmige Hülle (Lathe), Pol oben, Füllansatz unten */
const envGeo = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI; // 0 = oben .. pi = unten
    const r = Math.sin(a) * ENV_R * (a > Math.PI * 0.55 ? 1 - 0.55 * ((a - Math.PI * 0.55) / (Math.PI * 0.45)) ** 1.6 : 1);
    pts.push(new THREE.Vector2(Math.max(0.35, r), Math.cos(a) * ENV_R * 1.08));
  }
  pts.reverse();
  return new THREE.LatheGeometry(pts, 40);
})();
class BallonMesh {
  g = new THREE.Group();
  private env: THREE.Mesh; private ropes: THREE.InstancedMesh; private sacks: THREE.Mesh[] = [];
  private key = "";
  constructor(parent: THREE.Object3D, M: Mats) {
    this.env = new THREE.Mesh(envGeo, M.env0);
    this.env.position.y = 7.5 + 1.2 + ENV_R * 1.08; // Korbboden = 0
    this.env.castShadow = true; this.env.receiveShadow = true;
    this.g.add(this.env);
    // Ring, Leinen, Korb
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 24).rotateX(Math.PI / 2), M.rope); ring.position.y = 4.2; this.g.add(ring);
    this.ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4).translate(0, 0.5, 0), M.rope, 16);
    const q = new THREE.Quaternion(), mtx = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) { // Netz-Leinen von der Hülle zum Ring
      const a = (i / 8) * TAU, top = V(Math.cos(a) * ENV_R * 0.62, this.env.position.y - ENV_R * 0.65, Math.sin(a) * ENV_R * 0.62), bot = V(Math.cos(a) * 0.75, 4.2, Math.sin(a) * 0.75);
      const dir = top.clone().sub(bot); q.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
      this.ropes.setMatrixAt(i, mtx.compose(bot, q, V(1, dir.length(), 1)));
    }
    for (let i = 0; i < 4; i++) { // Korbleinen vom Ring zum Korbrand
      const a = (i / 4) * TAU + Math.PI / 4, top = V(Math.cos(a) * 0.7, 4.2, Math.sin(a) * 0.7), bot = V(Math.cos(a) * 0.85, 1.1, Math.sin(a) * 0.85);
      const dir = top.clone().sub(bot); q.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
      this.ropes.setMatrixAt(8 + i, mtx.compose(bot, q, V(1, dir.length(), 1)));
    }
    for (let i = 12; i < 16; i++) this.ropes.setMatrixAt(i, mtx.makeScale(0, 0, 0));
    this.ropes.castShadow = true; this.g.add(this.ropes);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.1, 1.55).translate(0, 0.55, 0), M.wicker); basket.castShadow = true; basket.receiveShadow = true; this.g.add(basket);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 1.65).translate(0, 1.12, 0), M.rope); this.g.add(rim);
    // Postsäcke an der Aussenseite des Korbs
    const sg = new THREE.CapsuleGeometry(0.28, 0.45, 4, 10);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(sg, M.sack), a = (i / 4) * TAU + 0.3;
      s.position.set(Math.cos(a) * 1.02, 0.25, Math.sin(a) * 1.02); s.rotation.set(0.15 * Math.sin(a), a, 0.15 * Math.cos(a));
      s.castShadow = true; this.sacks.push(s); this.g.add(s);
    }
    this.g.visible = false;
    parent.add(this.g);
  }
  set(b: Ballon, t: number, M: Mats) {
    const key = `${b.seed % 4}_${b.name ?? ""}`;
    if (key !== this.key) {
      this.key = key;
      this.env.material = b.name ? lam("envName" + b.name, () => ({ map: envTex(b.seed, b.name) })) : M["env" + (b.seed % 4)];
    }
    this.g.visible = true;
    this.g.position.set(b.pos[0], b.pos[1] - 7.5, b.pos[2]);
    this.g.rotation.set(0.035 * b.sway * Math.sin(t * 1.1 + b.seed), b.seed * 0.7 + 0.05 * Math.sin(t * 0.4 + b.seed), 0.035 * b.sway * Math.cos(t * 0.9 + b.seed * 2) + (b.tilt ?? 0));
    this.g.scale.setScalar(b.scale ?? 1);
    const sq = b.squash ?? 0; // zusammenfallende Hülle: flacher, breiter, sinkt zum Korb
    this.env.scale.set(1 + 0.25 * sq, 1 - 0.7 * sq, 1 + 0.25 * sq);
    this.env.position.y = 7.5 + 1.2 + ENV_R * 1.08 * (1 - 0.55 * sq);
    this.sacks.forEach((s, i) => (s.visible = i < b.sacks));
  }
}

// ---------------- Welt ----------------
export class Paris {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private disc: THREE.Sprite; private halo: THREE.Sprite; private stars: THREE.Points;
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private lampMat: THREE.MeshBasicMaterial; private winLit: THREE.InstancedMesh;
  private ballons: BallonMesh[] = [];
  private flags: THREE.Mesh[] = [];
  private M: Mats = {};
  private welten: Partial<Record<string, THREE.Group>> = {}; private wdyn!: WeltenDyn;
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  constructor(kit: Kit) {
    const R = this.root, M = this.M;
    // ---- Himmel, Licht ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    // Sterne (nur nachts)
    const sp: number[] = [], sr = rng(77);
    for (let i = 0; i < 900; i++) { const a = sr() * TAU, el = Math.asin(0.08 + 0.92 * sr()); sp.push(Math.cos(a) * Math.cos(el) * 1300, Math.sin(el) * 1300, Math.sin(a) * Math.cos(el) * 1300); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 1.6, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.stars.renderOrder = -0.8; this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false }));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.disc.renderOrder = -0.5; this.halo.renderOrder = 5;
    for (const s of [this.disc, this.halo]) { s.frustumCulled = false; s.layers.set(NOINK); R.add(s); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), hellnacht: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.hellnacht.cloud)) };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3, d = 750 + (i % 3) * 80;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 170 + (i % 4) * 40;
      m.position.set(Math.cos(a) * d, 150 + (i % 4) * 45, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const shared = new Set(R.children); // Himmel, Licht, Wolken: in allen Welten

    // ---- Materialien ----
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.road = lam("roadP", () => ({ color: "#b9a58a" }));
    M.walk = lam("walkP", () => ({ color: "#d6c7ad" }));
    M.field = lam("fieldP", () => ({ color: "#8fb35e" }));
    M.wall = lam("enceinteHD", () => ({ map: stoneHD("enceinteHD", ["#c9bca4", "#bfb19a", "#d1c5ae", "#b8aa92"], "#958776") }));
    M.gare = lam("gareFront", () => ({ map: gareTex() }));
    M.gareWing = lam("gareWing", () => ({ map: gareWingTex() }));
    M.trim = lam("trimStone", () => ({ color: "#efe3c8" }));
    M.glassRoof = lam("glassRoof2", () => ({ map: rep(glassRoofTex(), 14, 8), side: THREE.DoubleSide }));
    M.canvas = lam("tentCanvas", () => ({ color: "#efe8d6" }));
    M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.barrel = twoTone(new THREE.MeshPhongMaterial({ color: "#5a5e68", specular: "#b8b8c0", shininess: 70 }), 0.15);
    M.wagon = lam("wagonWood", () => ({ color: "#7a5a3c" }));
    M.wheel = lam("wheelWood", () => ({ color: "#6b4a30" }));
    M.post = lam("lampPost", () => ({ color: "#2f3b34" }));
    M.rope = lam("rope", () => ({ color: "#8a6b46" }));
    M.wicker = lam("wicker2", () => ({ map: rep(wickerTex(), 2, 1) }));
    M.sack = lam("sack", () => ({ map: sackTex() }));
    M.door = lam("gateDoor", () => ({ color: "#5d4632" }));
    M.kiste = lam("kiste", () => ({ color: "#a87a4a" })); M.band = lam("eisenband", () => ({ color: "#3d3a40" }));
    M.fass = lam("fass", () => ({ color: "#8a5a34" })); M.sackK = lam("sackKram", () => ({ map: sackTex() }));

    for (let k = 0; k < 4; k++) M["env" + k] = lam("env" + k, () => ({ map: envTex(k) }));
    this.lampMat = new THREE.MeshBasicMaterial({ color: "#e8d9b0" });

    // ---- statische Welt ----
    const b = new Batch(), r = rng(1870);
    // Boden: Platz und Boulevard gepflastert, Gehsteige, Stadt innerhalb der Mauer Strassenfarbe, draussen Felder
    b.add(ground(-60, 60, GARE_Z, 12, 4), M.cobble);
    b.add(ground(-9, 9, 12, MAUER_R + 4, 4), M.cobble);
    for (const s of [-1, 1]) b.add(ground(s < 0 ? -15 : 9, s < 0 ? -9 : 15, 12, MAUER_R - 4, 4, 0.04), M.walk);
    b.add(new THREE.CircleGeometry(MAUER_R, 96).rotateX(-Math.PI / 2).translate(0, -0.03, 0), M.road);
    b.add(ringGeo(MAUER_R, 2400, -0.02), M.field);
    b.add(ringGeo(MAUER_R + 6, MAUER_R + 70, -0.01), M.grass);
    // Gare du Nord: Mittelpavillon, Seitenflügel, Glasdach der Halle
    b.add(quad(V(-16, 0, GARE_Z), V(16, 0, GARE_Z), V(16, 30, GARE_Z), V(-16, 30, GARE_Z)), M.gare);
    b.add(boxGeo(V(-16, 0, GARE_Z - 14), V(16, 30, GARE_Z - 0.05)), M.trim);
    b.add(boxGeo(V(-17, 29.6, GARE_Z - 14.5), V(17, 31, GARE_Z + 0.6)), M.trim);
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -48 : 16, x1 = s < 0 ? -16 : 48;
      b.add(quad(V(x0, 0, GARE_Z), V(x1, 0, GARE_Z), V(x1, 16, GARE_Z), V(x0, 16, GARE_Z), 1, 1), M.gareWing);
      b.add(boxGeo(V(x0, 0, GARE_Z - 14), V(x1, 16, GARE_Z - 0.05)), M.trim);
      b.add(boxGeo(V(x0 - 0.3, 15.6, GARE_Z - 14.3), V(x1 + 0.3, 16.8, GARE_Z + 0.5)), M.trim);
      // Eckpavillons
      const xp = s * 50;
      b.add(boxGeo(V(xp - 5, 0, GARE_Z - 14), V(xp + 5, 22, GARE_Z + 1)), M.trim);
      b.add(quad(V(xp - 5.2, 22, GARE_Z + 1.2), V(xp + 5.2, 22, GARE_Z + 1.2), V(xp + 2, 27, GARE_Z - 6), V(xp - 2, 27, GARE_Z - 6)), lam("zinc", () => ({ map: roofHD(ZINC, true), side: THREE.DoubleSide })));
    }
    for (const s of [-1, 1]) b.add(quad(V(s * -44, 16, GARE_Z - 14), V(s * -44, 16, GARE_Z - 160), V(0, 34, GARE_Z - 160), V(0, 34, GARE_Z - 14)), M.glassRoof);
    // Fahnen auf der Gare (Trikolore)
    const fT = lam("flagFrance", () => ({ map: flagFrance(), side: THREE.DoubleSide }));
    for (const x of [-50, 50]) {
      b.add(boxGeo(V(x - 0.07, 27, GARE_Z - 6.07), V(x + 0.07, 33, GARE_Z - 5.93)), M.wagon);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6, 12, 1), fT); f.position.set(x, 32.1, GARE_Z - 6); f.castShadow = true; f.frustumCulled = false;
      this.flags.push(f); R.add(f);
    }
    // Häuser um den Platz und am Boulevard (mit Details), Fenster für die Nacht sammeln
    const wins: { p: THREE.Vector3; yaw: number }[] = [];
    const row = (x: number, z0: number, z1: number, yaw: number) => {
      let z = z0;
      while (z < z1) {
        const w = [14, 16, 18][Math.floor(r() * 3)], fl = 5 + (r() < 0.4 ? 1 : 0), si = Math.floor(r() * 4);
        const zc = z + w / 2;
        immeuble(b, x, zc, yaw, w, 14, fl, si);
        wins.push(...windowsOf(x, zc, yaw, w, 14, fl));
        z += w + 0.2;
      }
    };
    row(-67, -36, 8, Math.PI / 2); // linke Platzseite (Front nach +x)
    row(67, -36, 8, -Math.PI / 2); // rechte Platzseite
    row(-22, 36, MAUER_R - 16, Math.PI / 2); // Boulevard links
    row(22, 36, MAUER_R - 16, -Math.PI / 2); // Boulevard rechts
    // Querstrasse vor dem Platz: Häuserzeile mit Front nach -z (zum Platz hin), ausgenommen die Boulevard-Öffnung
    for (const s of [-1, 1]) { let x = 16; while (x < 74) { const w = 16, xc = s * (x + w / 2), fl = 5 + (r() < 0.4 ? 1 : 0); immeuble(b, xc, 27, Math.PI, w, 14, fl, Math.floor(r() * 4)); wins.push(...windowsOf(xc, 27, Math.PI, w, 14, fl)); x += w + 0.2; } }
    // Stadt im Hintergrund: Blöcke im Raster innerhalb der Mauer
    for (let gx = -250; gx <= 250; gx += 34) for (let gz = -250; gz <= 250; gz += 30) {
      const cx = gx + (r() - 0.5) * 6, cz = gz + (r() - 0.5) * 6;
      if (Math.hypot(cx, cz) > MAUER_R - 22) continue;
      if (Math.abs(cx) < 40 && cz > 0) continue; // Boulevard + Häuserzeilen
      if (Math.abs(cx) < 90 && cz > GARE_Z - 175 && cz < 40) continue; // Bahnhof + Platz + Gleisfeld
      immeuble(b, cx, cz, [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(r() * 4)], 26, 22, 5 + (r() < 0.5 ? 1 : 0), Math.floor(r() * 4), false);
    }
    // Gleisfeld hinter dem Bahnhof (Schotter)
    b.add(ground(-44, 44, GARE_Z - 175, GARE_Z - 14, 4, 0.02), lam("ballast", () => ({ color: "#8f857a" })));
    // Platanen und Gaslaternen am Boulevard und um den Platz
    const lamps: V3[] = [];
    for (let z = 44; z < MAUER_R - 60; z += 12) for (const s of [-1, 1]) { prop(b, kit, "tree_oak", s * 12, 0, z, 9 + r() * 1.5, r() * 6); lamps.push([s * 9.6, 0, z + 6]); }
    for (let x = -52; x <= 52; x += 13) lamps.push([x, 0, 9]);
    for (let z = -32; z <= 2; z += 12) for (const s of [-1, 1]) lamps.push([s * 57, 0, z]);
    const lampG = new THREE.BoxGeometry(0.42, 0.55, 0.42);
    for (const [x, , z] of lamps) {
      b.add(new THREE.CylinderGeometry(0.07, 0.12, 3.6, 8).translate(x, 1.8, z), M.post);
      b.add(new THREE.ConeGeometry(0.34, 0.3, 4).rotateY(Math.PI / 4).translate(x, 4.2, z), M.post);
    }
    const lampMesh = new THREE.InstancedMesh(lampG, this.lampMat, lamps.length);
    lamps.forEach(([x, , z], i) => lampMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 3.8, z)));
    R.add(lampMesh);
    // beleuchtete Fenster (nachts): zufällig ein Drittel
    const lit = wins.filter(() => r() < 0.33);
    this.winLit = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 1.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.6) }), lit.length);
    lit.forEach((w, i) => this.winLit.setMatrixAt(i, new THREE.Matrix4().makeRotationY(w.yaw).setPosition(w.p)));
    this.winLit.visible = false; R.add(this.winLit);
    // Stadtmauer: Ring aus Segmenten mit Bastionen, Tor auf der Boulevard-Achse
    const segs = 72;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU, am = (a0 + a1) / 2;
      if (Math.abs(Math.atan2(Math.sin(am - Math.PI / 2), Math.cos(am - Math.PI / 2))) < 0.04) continue; // Toröffnung (+z)
      const len = MAUER_R * (a1 - a0) + 0.6;
      b.add(boxGeo(V(-len / 2, 0, -3), V(len / 2, 9, 3), 3), M.wall, new THREE.Matrix4().makeRotationY(-am + Math.PI / 2).setPosition(Math.cos(am) * MAUER_R, 0, Math.sin(am) * MAUER_R));
      if (i % 6 === 0) b.add(boxGeo(V(-6, 0, -5), V(6, 10, 5), 3), M.wall, new THREE.Matrix4().makeRotationY(-am + Math.PI / 2).setPosition(Math.cos(am) * (MAUER_R + 4), 0, Math.sin(am) * (MAUER_R + 4)));
    }
    // Tor: zwei Türme, Bogen, geschlossene Holzflügel, Schild
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 8 - 4, 0, TOR[2] - 4), V(s * 8 + 4, 13, TOR[2] + 4), 3), M.wall);
    b.add(boxGeo(V(-4, 8, TOR[2] - 3.5), V(4, 13, TOR[2] + 3.5), 3), M.wall);
    b.add(boxGeo(V(-4, 0, TOR[2] - 0.3), V(4, 8, TOR[2] + 0.3)), M.door);
    // Schild zur Stadtseite (-z): Eckpunkte von +x nach -x, damit die Schrift von innen lesbar ist
    b.add(quad(V(3.8, 9.3, TOR[2] - 3.56), V(-3.8, 9.3, TOR[2] - 3.56), V(-3.8, 11.3, TOR[2] - 3.56), V(3.8, 11.3, TOR[2] - 3.56)),
      lam("signChapelle", () => ({ map: signTex("chapelle", "PORTE DE LA CHAPELLE", 1024, 270) })));
    // Wegweiser auf dem Platz (Szene 12): "TOURS" mit Pfeil
    b.add(boxGeo(V(7.95, 0, -12.05), V(8.15, 3.2, -11.85)), M.wagon);
    b.add(boxGeo(V(8.15, 2.35, -12.08), V(10.6, 2.9, -11.82)), lam("signTours", () => ({ map: signTex("tours", "TOURS  →", 512, 120, "#efe2c2", "#3a2a20") })));
    // v3: Schrift-Gags und Kleinkram
    tafel(b, lam("gagTor", () => ({ map: tafelTex("tor", ["TOR ZU.", "AUCH FÜR BRIEFE."], 1024, 520, "#efe2c2", "#7a2a22", "#5d4632") })), M.wagon, 4.8, TOR[2] - 21, Math.PI, 1.9, 0.95, 1.4);
    tafel(b, lam("gagAbflug", () => ({ map: tafelTex("abflug", ["BALLONPOST", "ABFLUG: HIER", "LANDUNG: UNGEWISS"], 1024, 700, "#efe2c2", "#2f4a7a", "#5d4632") })), M.wagon, -3.4, -21.8, 0, 1.6, 1.1, 1.3);
    kram(b, M, -6.5, -19, 7, 1); kram(b, M, 6, -20, 6, 2); kram(b, M, 22, -12, 5, 3); kram(b, M, -22, -6, 5, 4);
    kram(b, M, -6, LAGER_R + 38, 8, 5, 2.5); kram(b, M, -8, LAGER_R + 27, 5, 6); kram(b, M, KANONE[0] + 3.5, KANONE[2] + 2.5, 4, 7, 1.2);
    // Preussische Lager rund um die Stadt: Zelte, Kanonen, Fahnen
    const fP = lam("flagPreussen", () => ({ map: flagPreussen(), side: THREE.DoubleSide }));
    const tent = new THREE.ConeGeometry(1.9, 2.6, 6);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + Math.PI / 2, cx = Math.cos(a) * (LAGER_R + 18), cz = Math.sin(a) * (LAGER_R + 18);
      for (let i = 0; i < 14; i++) {
        const tx = cx + (r() - 0.5) * 46, tz = cz + (r() - 0.5) * 30;
        if (Math.hypot(tx - KANONE[0], tz - KANONE[2]) < 16) continue;
        if (Math.abs(tx) < 13 && tz > LAGER_R + 20 && tz < LAGER_R + 46) continue; // v3: Schützenreihe und Kamera frei
        b.add(tent, M.canvas, new THREE.Matrix4().makeTranslation(tx, 1.3, tz));
      }
      for (const dx of [-9, 9]) kanone(b, M, cx + dx * Math.cos(a + Math.PI / 2), cz + dx * Math.sin(a + Math.PI / 2), Math.PI / 2 - a, 0.15);
      b.add(boxGeo(V(cx - 0.06, 0, cz - 0.06), V(cx + 0.06, 7, cz + 0.06)), M.wagon);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3, 12, 1), fP); f.position.set(cx, 6.3, cz); f.castShadow = true; f.frustumCulled = false; this.flags.push(f); R.add(f);
    }
    kanone(b, M, KANONE[0], KANONE[2], 0, 0.45, true); // die Ballonkanone, Lauf zur Stadt hin steil nach oben
    // Hügel am Horizont
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2);
    const hm = [lam("hillA", () => ({ color: "#7aa95a" })), lam("hillB", () => ({ color: "#6c9c50" })), lam("hillC", () => ({ color: "#89b565" }))];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2, d = 700 + (i % 3) * 120; b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(Math.cos(a) * d, -3, Math.sin(a) * d), new THREE.Quaternion(), V(220, 45 + (i % 4) * 12, 160))); }
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 380 + r() * 260; prop(b, kit, ["tree_oak", "tree_default", "tree_cone"][i % 3], Math.cos(a) * d, 0, Math.sin(a) * d, 9 + r() * 5, r() * 6); }
    b.build(R);
    // Ballon-Pool
    // alles bisher Gebaute ausser Himmel/Licht ist die Welt Paris; dazu die übrigen Welten (welten.ts)
    const paris = new THREE.Group();
    for (const c of [...R.children]) if (!shared.has(c)) paris.add(c);
    R.add(paris); this.welten.paris = paris;
    const w = buildWelten(kit);
    for (const [k, g] of Object.entries(w.groups)) { R.add(g!); this.welten[k] = g; }
    this.wdyn = w.dyn;
    for (let i = 0; i < 14; i++) this.ballons.push(new BallonMesh(R, M));
  }

  /** Sonne/Mond kamerabezogen, pro Einstellung eingefroren (wie world.ts) */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 2600; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // Licht
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 140);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // Himmel, Nebel, Sonne/Mond, Sterne, Wolken
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = s.fogNear ?? L.fogNear; this.fog.far = s.fogFar ?? L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const night = s.light === "night";
    this.stars.visible = night;
    this.disc.visible = s.light !== "day"; this.halo.visible = s.light === "golden";
    if (this.disc.visible) {
      const dir = night ? V(-sunDir.x, Math.max(0.35, sunDir.y + 0.15), -sunDir.z).normalize() : sunDir; // Mond im Bild, nicht im Rücken
      this.disc.position.copy(cam.position).addScaledVector(dir, 1200);
      this.disc.scale.setScalar(2 * 1200 * Math.tan(THREE.MathUtils.degToRad(night ? 1.3 : 1.7)));
      (this.disc.material as THREE.SpriteMaterial).color.set(night ? new THREE.Color(2.2, 2.3, 2.6) : new THREE.Color(6, 4.4, 2.4));
      this.halo.position.copy(this.disc.position); this.halo.scale.setScalar(2 * 1200 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.halo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    // Laternen und Fenster: nachts leuchtend (blühen), tagsüber matt
    if (night) this.lampMat.color.setRGB(3.2, 2.1, 0.9); else this.lampMat.color.set(s.light === "golden" ? "#e8c890" : "#d8d2bc");
    this.winLit.visible = night;
    // Fahnen
    for (const fl of this.flags) {
      const p = fl.geometry.attributes.position as THREE.BufferAttribute, w = (fl.geometry as THREE.PlaneGeometry).parameters.width;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 13) / 12, y = i < 13 ? 0.5 : -0.5;
        p.setXYZ(i, -u * w, y * (fl.geometry as THREE.PlaneGeometry).parameters.height + 0.05 * u * Math.sin(t * 4 - u * 3), 0.22 * u * Math.sin(t * 5 - u * 5 + fl.position.x));
      }
      p.needsUpdate = true;
    }
    // Ballone
    for (const [k, g] of Object.entries(this.welten)) g!.visible = k === s.welt;
    updateWelten(this.wdyn, id, f);
    const bl = ballonsAt(id, t);
    this.ballons.forEach((m, i) => { if (i < bl.length) m.set(bl[i], t, this.M); else m.g.visible = false; });
    // Figuren und Effekte (wie world.ts der Brücke)
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = figurenParis(id, t, { pos: cam.position, right, sun: sunDir }, sunDir);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
// Nicht benutzte Konstanten bewusst referenziert (Grundriss-Kontrakt mit szene.ts)
void LAUNCH;
