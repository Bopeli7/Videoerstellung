// Welten für "Tunguska 1908": Sternwarte Armagh bei heller Nacht (irland), Taiga am Fluss mit der Explosion und dem
// umgestürzten Wald von 1927 (taiga), Handelsposten Vanavara als Blockhaus (posten) und die Föhn-Wiese (wiese).
// Detailreich statt zahlreich: Kenney-CC0-Modelle (public/kenney/) plus eigene Bauteile. Licht-Logik wie paris.ts.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, quad, tri, V, lam, prop, Kit } from "../ballonpost/build";
import { ctex, rep, rng, stoneHD, cobbleHD, grassHD, cloudHD, facadeHD } from "../ballonpost/paint";
import { LIGHTS, LOOK, LightKey, LightPreset } from "../ballonpost/lights";
import { TONE, CHAR, untone, twoTone } from "../ballonpost/shade";
import { NOINK } from "../ballonpost/ink";
import { Pool, Actor, Fx } from "../ballonpost/cast";
import type { Stage, CamInfo } from "../ballonpost/cast";
import { TAU, discTex, haloTex, ground, M4, tafel, tafelTex, kram } from "../ballonpost/bauteile";
import { FPS, SHOTS, camAt, fallAt, kahlAt, R_MITTE, R_FALL, R_WALD, FLUSS, WEGWEISER, STUMPF, LAGER, MOOR, V3, FB_START, HOEHE } from "./szene";
import type { ShotDef } from "./plan";

// ---------------- Modelle laden ----------------
export const MODELLE = [
  "nature/tree_pineTallA_detailed", "nature/tree_pineTallB_detailed", "nature/tree_pineRoundC", "nature/tree_pineSmallA", "nature/tree_oak",
  "nature/tree_default", "nature/log_large", "nature/log_stackLarge", "nature/stump_old", "nature/stump_oldTall", "nature/rock_largeA",
  "nature/rock_tallB", "nature/stone_largeC", "nature/mushroom_redGroup", "nature/grass_large", "nature/plant_bush", "nature/plant_bushLarge",
  "nature/flower_yellowA", "nature/flower_purpleA", "nature/flower_redA", "nature/fence_planks", "nature/campfire_stones",
  "survival/tent-canvas", "survival/box-large", "survival/box", "survival/barrel", "survival/bucket", "survival/tool-shovel", "survival/tool-axe",
  "survival/signpost", "survival/bedroll-packed", "survival/workbench", "survival/resource-wood",
  "town/lantern", "town/cart", "town/wheel", "furniture/bench",
];
let kitP: Promise<Kit> | null = null;
export const loadModelle = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(MODELLE.map((n) => loader.loadAsync(staticFile(`kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- Texturen ----------------
const moosTex = () => ctex("taigaMoos", 1024, 1024, (g, r) => {
  g.fillStyle = "#5c6a3c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 120; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 30 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = ["rgba(120,110,60,0.35)", "rgba(60,80,40,0.35)", "rgba(140,130,90,0.25)", "rgba(90,70,50,0.3)"][i % 4];
    gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(200,190,120,0.25)" : "rgba(40,50,30,0.3)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
});
const logTex = () => ctex("blockLog", 512, 128, (g, r) => {
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? "60,40,25" : "170,130,90"},0.35)`; g.lineWidth = 1 + r() * 2; const y = r() * 128; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 20, 340, y + (r() - 0.5) * 20, 512, y); g.stroke(); }
  for (let i = 0; i < 6; i++) { const x = r() * 512, y = 20 + r() * 88; g.fillStyle = "rgba(60,40,25,0.55)"; g.beginPath(); g.ellipse(x, y, 7, 5, 0, 0, TAU); g.fill(); }
});
const plankTex = (key: string, col: string) => ctex("planken" + key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(40,28,20,0.55)"; g.fillRect(x, 0, 4, 512); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,240,210" : "50,35,25"},0.08)`; g.fillRect(x + 6 + r() * 50, 0, 2, 512); } }
  for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(30,20,15,0.6)"; g.beginPath(); g.arc(r() * 512, r() * 512, 3, 0, TAU); g.fill(); }
});
const uhrTex = () => ctex("uhrArmagh", 256, 256, (g) => {
  g.fillStyle = "#f2ecd8"; g.strokeStyle = "#2a2622"; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 7; g.beginPath(); g.moveTo(128 + 82 * Math.sin(a), 128 - 82 * Math.cos(a)); g.lineTo(128 + 98 * Math.sin(a), 128 - 98 * Math.cos(a)); g.stroke(); }
  const zeiger = (a: number, l: number, w: number) => { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + l * Math.sin(a), 128 - l * Math.cos(a)); g.stroke(); };
  zeiger((20 / 60) * TAU, 86, 7); zeiger((0.33 / 12) * TAU, 58, 11); // 0:20 Uhr
});
const vorhangTex = () => ctex("vorhang", 128, 256, (g) => {
  g.fillStyle = "#c8573f"; g.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = "rgba(60,15,10,0.25)"; g.fillRect(x, 0, 5, 256); }
  for (let y = 10; y < 256; y += 40) for (let x = 8; x < 128; x += 32) { g.fillStyle = "#f0d68a"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
});

// ---------------- Teile ----------------
type Mats = Record<string, THREE.Material>;
const MAT: Record<string, string> = { leafsDark: "#2c5e45", woodBarkDark: "#5e4030", woodBark: "#7a5236", woodInner: "#d9b98a" };
const instMats = new Map<string, THREE.MeshLambertMaterial>();
const instMat = (m: THREE.Material) => {
  const n = m.name || "x";
  let l = instMats.get(n);
  if (!l) { const s = m as THREE.MeshStandardMaterial; l = twoTone(new THREE.MeshLambertMaterial({ color: MAT[n] ?? s.color?.getHex() ?? 0xffffff, map: s.map ?? null })); instMats.set(n, l); }
  return l;
};
/** Teile eines Kenney-Modells, normiert auf Höhe 1 mit Fuss bei y = 0 */
const teile = (obj: THREE.Object3D) => {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), s = 1 / (box.max.y - box.min.y), out: { g: THREE.BufferGeometry; m: THREE.Material; blatt: boolean }[] = [];
  obj.traverse((c) => {
    const me = c as THREE.Mesh;
    if (!me.isMesh) return;
    const g = me.geometry.clone().applyMatrix4(me.matrixWorld);
    g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); g.scale(s, s, s);
    const m = Array.isArray(me.material) ? me.material[0] : me.material;
    out.push({ g, m: instMat(m), blatt: /leaf/i.test(m.name) });
  });
  return out;
};
/** Blockhaus: liegende Stämme mit vorstehenden Ecken, Front nach +z */
const blockhaus = (b: Batch, M: Mats, w: number, d: number, h: number) => {
  const R = 0.17, n = Math.round(h / (2 * R * 0.92)), lg = new THREE.CylinderGeometry(R, R, 1, 12, 1);
  for (let i = 0; i < n; i++) {
    const y = R + i * 2 * R * 0.92, versatz = i % 2 ? R : 0;
    for (const s of [-1, 1]) {
      b.add(lg, M.log, new THREE.Matrix4().compose(V(0, y + versatz * 0.0, s * d / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(1, w + 0.7, 1)));
      b.add(lg, M.log, new THREE.Matrix4().compose(V(s * w / 2, y + R * 0.92, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1, d + 0.7, 1)));
    }
  }
  return n * 2 * R * 0.92 + R;
};

// ---------------- Welt ----------------
export class TunguskaWelt {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private disc: THREE.Sprite; private halo: THREE.Sprite; private stars: THREE.Points;
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<LightKey, THREE.Texture[]>;
  private welten: Record<string, THREE.Group> = {};
  private taiga1927 = new THREE.Group();
  private baeume: { x: number; z: number; r: number; dx: number; dz: number; h: number; yaw: number; art: number }[] = [];
  private wald: { mesh: THREE.InstancedMesh; blatt: boolean; art: number; idx: number[] }[] = [];
  private waldKey = "";
  private halme!: THREE.InstancedMesh; private halmDaten: { x: number; z: number; r: number; a: number; h: number }[] = [];
  private foehn = new THREE.Group();
  private bahnWolken: THREE.Mesh[] = []; // Wolken entlang der Feuerball-Bahn (Szene 2/3)
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();
  figuren: (id: number, t: number, cam: CamInfo, sun: THREE.Vector3) => Stage = () => ({ places: [], fx: [] });

  constructor(kit: Kit) {
    const R = this.root, r = rng(1908);
    // ---- Himmel, Licht (wie paris.ts) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    const sp: number[] = [];
    for (let i = 0; i < 700; i++) { const a = r() * TAU, el = Math.asin(0.25 + 0.75 * r()); sp.push(Math.cos(a) * Math.cos(el) * 1900, Math.sin(el) * 1900, Math.sin(a) * Math.cos(el) * 1900); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.3, 1.3, 1.4), size: 1.4, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.stars.renderOrder = -0.8; this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false }));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    for (const s of [this.disc, this.halo]) { s.frustumCulled = false; s.layers.set(NOINK); R.add(s); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = Object.fromEntries((["day", "golden", "night", "hellnacht"] as LightKey[]).map((k) => [k, [0, 1, 2, 3].map((i) => cloudHD(i, LOOK[k].cloud))])) as unknown as Record<LightKey, THREE.Texture[]>;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.3, d = 1100 + (i % 3) * 120;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 260 + (i % 4) * 60; m.position.set(Math.cos(a) * d, 220 + (i % 4) * 60, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    { // Wolkenfeld entlang der Feuerball-Bahn: der Feuerball zieht durch, die Kamera fliegt mit (Parallaxe)
      const r = rng(1908), d = [-FB_START[0], HOEHE - FB_START[1], -FB_START[2]], L = Math.hypot(...d);
      const sx = -d[2] / Math.hypot(d[0], d[2]), sz = d[0] / Math.hypot(d[0], d[2]);
      for (let i = 0; i < 28; i++) {
        const e = 0.04 + 0.6 * (i / 28) + 0.02 * r(), side = -260 + 320 * r(), up = -90 + 170 * r();
        const w = 70 + 120 * r();
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.golden[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
        m.position.set(FB_START[0] + d[0] * e + sx * side, Math.max(260, FB_START[1] + d[1] * e + up), FB_START[2] + d[2] * e + sz * side);
        m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.visible = false; this.bahnWolken.push(m); R.add(m);
      }
      void L;
    }
    const M: Mats = {};
    M.log = lam("blockLog", () => ({ map: logTex() }));
    M.planken = lam("verandaPlanken", () => ({ map: rep(plankTex("veranda", "#9a7048"), 1, 1) }));
    M.dach = lam("dachPlanken", () => ({ map: rep(plankTex("dach", "#6e5a4a"), 3, 2), side: THREE.DoubleSide }));
    M.holz = lam("moebelHolz", () => ({ color: "#8a5a34" }));
    M.dunkel = lam("dunkelHolz", () => ({ color: "#4a3426" }));
    M.glas = twoTone(new THREE.MeshPhongMaterial({ color: "#2e3e5a", specular: "#e8f0ff", shininess: 90 }), 0.15);
    M.messing = twoTone(new THREE.MeshPhongMaterial({ color: "#c89a3a", specular: "#fff2c0", shininess: 80 }), 0.15);
    M.blech = twoTone(new THREE.MeshPhongMaterial({ color: "#7d9098", specular: "#e8f4f8", shininess: 60 }), 0.15);
    M.stein = lam("sternwarteStein", () => ({ map: stoneHD("sternwarteStein", ["#c8c2b4", "#beb8aa", "#d0cabc", "#b8b2a4"], "#8a8478") }));
    M.kopf = lam("kopfstein", () => ({ map: cobbleHD() }));
    M.gras = lam("grassHD", () => ({ map: grassHD() }));
    M.moos = lam("taigaMoos", () => ({ map: rep(moosTex(), 1, 1) }));
    M.wasser = twoTone(new THREE.MeshPhongMaterial({ color: "#3a6a88", specular: "#ffffff", shininess: 70 }), 0.15);
    M.efeu = lam("efeu", () => ({ color: "#3f6a3a" }));
    M.fell = lam("fell", () => ({ color: "#6b4a30", side: THREE.DoubleSide }));
    M.vorhang = lam("vorhang", () => ({ map: vorhangTex(), side: THREE.DoubleSide }));
    M.rot = twoTone(new THREE.MeshPhongMaterial({ color: "#c8323a", specular: "#ffd0d0", shininess: 70 }), 0.15);
    M.haut = lam("haut", () => ({ color: "#f1c9a5" }));
    M.kiste = lam("kiste", () => ({ color: "#a87a4a" })); M.band = lam("eisenband", () => ({ color: "#3d3a40" }));
    M.fass = lam("fass", () => ({ color: "#8a5a34" })); M.sackK = lam("kisteDunkel", () => ({ color: "#6e5640" }));
    const grp = (k: string) => { const g = new THREE.Group(); g.visible = false; this.welten[k] = g; R.add(g); return g; };

    // ======== IRLAND: Hof vor der Sternwarte Armagh ========
    {
      const G = grp("irland"), b = new Batch();
      b.add(ground(-14, 14, -12, 18, 3), M.kopf);
      b.add(ground(-300, 300, -300, 300, 4, -0.03), M.gras);
      // Hauptgebäude mit Fassade, Gesims, Uhr; Trommel mit Blechkuppel und Spalt
      b.add(quad(V(-10, 0, -12), V(10, 0, -12), V(10, 7, -12), V(-10, 7, -12)), lam("armaghFront", () => ({ map: facadeHD("armaghFront", 20, 7, { wall: "#cdc6b6", shutter: "#3a4a5a", door: true }) })));
      b.add(boxGeo(V(-10, 0, -22), V(10, 7, -12.02)), M.stein);
      b.add(boxGeo(V(-10.3, 6.8, -22.3), V(10.3, 7.3, -11.7)), M.stein);
      b.add(new THREE.CylinderGeometry(4.6, 4.6, 3.2, 32).translate(0, 8.9, -17), M.stein);
      const kuppel = new THREE.SphereGeometry(4.8, 32, 16, 0, TAU, 0, Math.PI / 2); kuppel.translate(0, 10.5, -17);
      b.add(kuppel, M.blech);
      b.add(boxGeo(V(-0.6, 10.6, -13.2), V(0.6, 15.3, -12.4)), lam("spalt", () => ({ color: "#1a1e28" })));
      b.add(new THREE.CircleGeometry(0.75, 32).translate(0, 5.2, -11.97), lam("uhr", () => ({ map: uhrTex() })));
      b.add(new THREE.TorusGeometry(0.78, 0.06, 8, 32).translate(0, 5.2, -11.95), M.messing);
      // Mauern mit Efeu, Bank, Laterne, Milchkannen, Bäume
      for (const s of [-1, 1]) {
        b.add(boxGeo(V(s * 14 - 0.3, 0, -12), V(s * 14 + 0.3, 1.6, 18), 2), M.stein);
        for (let k = 0; k < 14; k++) b.add(new THREE.SphereGeometry(0.5 + r() * 0.5, 10, 8).scale(0.5, 1, 1).translate(s * (14 - 0.35 * s), 0.9 + r() * 0.7, -10 + k * 2 + r()), M.efeu);
      }
      // Parkbank: Lattensitz und Lehne auf gusseisernen Füssen
      for (let k = 0; k < 4; k++) b.add(boxGeo(V(-0.95, 0.44, 3.45 + k * 0.11), V(0.95, 0.48, 3.53 + k * 0.11)), M.holz);
      for (let k = 0; k < 3; k++) b.add(boxGeo(V(-0.95, 0.62 + k * 0.14, 3.36), V(0.95, 0.72 + k * 0.14, 3.42)), M.holz);
      for (const x of [-0.8, 0.8]) { b.add(boxGeo(V(x - 0.04, 0, 3.4), V(x + 0.04, 0.46, 3.85)), lam("guss", () => ({ color: "#24262c" }))); b.add(boxGeo(V(x - 0.04, 0.46, 3.33), V(x + 0.04, 1.05, 3.4)), lam("guss", () => ({ color: "#24262c" }))); }
      prop(b, kit, "town/lantern", 1.7, 0, 4.4, 3.8, 0);
      for (const [x, z] of [[-3.2, 2.5], [-3.6, 2.9], [-2.9, 3.2]] as const) { b.add(new THREE.CylinderGeometry(0.18, 0.2, 0.62, 16).translate(x, 0.31, z), M.blech); b.add(new THREE.CylinderGeometry(0.09, 0.12, 0.12, 12).translate(x, 0.68, z), M.blech); }
      for (const [x, z, h] of [[-11, 10, 9], [11, 12, 10], [-12, -6, 8], [12, -3, 9]] as const) prop(b, kit, "nature/tree_oak", x, 0, z, h, x);
      for (const [x, z] of [[-6, 6], [6, 7], [4, 1.5]] as const) prop(b, kit, "nature/plant_bushLarge", x, 0, z, 1.0, x);
      tafel(b, lam("gagArmagh", () => ({ map: tafelTex("armagh", ["STERNWARTE ARMAGH", "BITTE LEISE"], 1024, 420, "#2a3448", "#e8e2c8", "#3a3030") })), M.dunkel, -5.5, -11.6, 0, 2.2, 0.9, 1.4);
      b.build(G);
    }

    // ======== TAIGA: Wald um den Explosionspunkt (Ursprung), Fluss, 1927-Lager ========
    {
      const G = grp("taiga"), b = new Batch();
      b.add(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), M.moos);
      // Fluss als breites Band durch den Südwesten
      const flussA = -0.45, fl = new THREE.PlaneGeometry(1600, 34).rotateX(-Math.PI / 2).rotateY(flussA).translate(FLUSS[0], 0.06, FLUSS[2] + 14);
      b.add(fl, M.wasser);
      const imFluss = (x: number, z: number) => { const px = x - FLUSS[0], pz = z - (FLUSS[2] + 14); return Math.abs(-px * Math.sin(-flussA) + pz * Math.cos(-flussA)) < 26; };
      for (let i = 0; i < 40; i++) { const x = FLUSS[0] - 60 + r() * 120, z = FLUSS[2] - 18 + r() * 8; prop(b, kit, "nature/stone_largeC", x, 0, z, 0.6 + r() * 0.8, r() * 6); }
      // Wald: Positionen im Raster mit Zufall
      const pts: { x: number; z: number }[] = [];
      for (let gx = -R_WALD; gx <= R_WALD; gx += 10) for (let gz = -R_WALD; gz <= R_WALD; gz += 10) {
        const x = gx + (r() - 0.5) * 8, z = gz + (r() - 0.5) * 8, rr = Math.hypot(x, z);
        if (rr > R_WALD || imFluss(x, z)) continue;
        if (Math.hypot(x - WEGWEISER[0], z - WEGWEISER[2]) < 9 || Math.hypot(x - STUMPF[0], z - STUMPF[2]) < 5 || Math.hypot(x - MOOR[0], z - MOOR[2]) < 14 || Math.hypot(x - LAGER[0], z - LAGER[2]) < 9) continue;
        if (Math.hypot(x - FLUSS[0] - 8, z - FLUSS[2] - 12) < 16) continue; // Kamera an der Furt
        if (Math.hypot(x - 190, z - 130) < 9 || Math.hypot(x - FLUSS[0] - 10, z - FLUSS[2] - 18) < 9) continue; // Kameras von Szene 8 und 3
        pts.push({ x, z });
      }
      const arten = [kit["nature/tree_pineTallA_detailed"], kit["nature/tree_pineTallB_detailed"], kit["nature/tree_pineRoundC"]].filter(Boolean);
      const proArt: number[][] = arten.map(() => []);
      pts.forEach((p, i) => {
        const rr = Math.hypot(p.x, p.z) || 1, art = i % Math.max(1, arten.length);
        this.baeume.push({ x: p.x, z: p.z, r: rr, dx: p.x / rr, dz: p.z / rr, h: 13 + r() * 9, yaw: r() * TAU, art });
        proArt[art].push(this.baeume.length - 1);
      });
      arten.forEach((obj, art) => {
        for (const t of teile(obj!)) {
          const im = new THREE.InstancedMesh(t.g, t.m, proArt[art].length);
          im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
          if (!t.blatt) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(proArt[art].length * 3).fill(1), 3);
          G.add(im); this.wald.push({ mesh: im, blatt: t.blatt, art, idx: proArt[art] });
        }
      });
      // Wegweiser "Ende der Welt", Stumpf für die Kalenderblätter
      prop(b, kit, "survival/signpost", WEGWEISER[0], 0, WEGWEISER[2], 2.4, 0.4);
      tafel(b, lam("gagNachbar", () => ({ map: tafelTex("nachbar", ["NÄCHSTER NACHBAR:", "65 KM"], 1024, 420, "#d9b886", "#3a2a20", "#6b4a30") })), M.dunkel, WEGWEISER[0] - 1.2, WEGWEISER[2] + 0.5, 0.35, 1.5, 0.62, 1.0);
      tafel(b, lam("gagMoskau", () => ({ map: tafelTex("moskau", ["MOSKAU: SEHR WEIT"], 1024, 220, "#d9b886", "#3a2a20", "#6b4a30") })), M.dunkel, WEGWEISER[0] + 0.9, WEGWEISER[2] + 0.7, 0.2, 1.4, 0.32, 1.85);
      prop(b, kit, "nature/stump_oldTall", STUMPF[0], 0, STUMPF[2], 0.75, 0);
      for (let i = 0; i < 18; i++) { const a = r() * TAU, d = 2 + r() * 10; prop(b, kit, "nature/mushroom_redGroup", STUMPF[0] + Math.cos(a) * d, 0, STUMPF[2] + Math.sin(a) * d, 0.25, a); }
      b.build(G);
      // 1927: Kuliks Lager, Moor mit gegrabenen Löchern, Schild "HIER NICHT"
      const c = new Batch();
      prop(c, kit, "survival/tent-canvas", LAGER[0] - 6, 0, LAGER[2] - 7, 2.2, 0.6);
      prop(c, kit, "survival/campfire-pit", LAGER[0] - 3, 0, LAGER[2] - 5, 0.5, 0);
      prop(c, kit, "survival/bedroll-packed", LAGER[0] - 4.2, 0, LAGER[2] - 8.4, 0.4, 1);
      kram(c, M, LAGER[0] - 1, LAGER[2] - 6, 6, 41, 1.6);
      c.add(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2).translate(MOOR[0], 0.04, MOOR[2]), twoTone(new THREE.MeshPhongMaterial({ color: "#3e3a2c", specular: "#c8c8b0", shininess: 60 }), 0.15)); // Moorwasser
      for (const [dx, dz] of [[-5, 6], [6, 5], [7, -4]] as const) {
        c.add(new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2).translate(MOOR[0] + dx, 0.05, MOOR[2] + dz), lam("loch", () => ({ color: "#2a2018" })));
        c.add(new THREE.SphereGeometry(0.7, 10, 6, 0, TAU, 0, Math.PI / 2).scale(1.3, 0.5, 1).translate(MOOR[0] + dx + 1.4, 0, MOOR[2] + dz), lam("aushub", () => ({ color: "#5a4632" })));
      }
      prop(c, kit, "survival/tool-shovel", MOOR[0] + 6.6, 0, MOOR[2] + 4.4, 1.3, 0.3);
      tafel(c, lam("gagHierNicht", () => ({ map: tafelTex("hiernicht", ["HIER NICHT."], 1024, 300, "#e2cfa0", "#7a2a22", "#6b4a30") })), M.dunkel, MOOR[0] + 4.8, MOOR[2] + 6.9, 0.5, 1.1, 0.38, 0.8);
      for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 9 + r() * 2; c.add(new THREE.ConeGeometry(0.05, 1.1 + r() * 0.6, 4).translate(MOOR[0] + Math.cos(a) * d, 0.6, MOOR[2] + Math.sin(a) * d), lam("schilf", () => ({ color: "#8a9a4a" }))); }
      c.build(this.taiga1927);
      G.add(this.taiga1927);
    }

    // ======== POSTEN: Blockhaus in Vanavara, Veranda, Samowar ========
    {
      const G = grp("posten"), b = new Batch();
      b.add(ground(-200, 200, -200, 200, 4), M.gras);
      b.add(ground(-1.5, 1.5, 5.4, 30, 2, 0.02), lam("pfad", () => ({ color: "#8a7458" })));
      b.add(boxGeo(V(-4.3, -0.2, -3.3), V(4.3, 0.25, 3.3)), M.stein);
      const wh = blockhaus(b, M, 8, 6, 3.2) + 0.2;
      // Satteldach mit Firstbrett und Giebeln
      b.add(quad(V(-4.7, wh, 3.7), V(4.7, wh, 3.7), V(4.7, wh + 2.0, 0), V(-4.7, wh + 2.0, 0), 3, 1), M.dach);
      b.add(quad(V(4.7, wh, -3.7), V(-4.7, wh, -3.7), V(-4.7, wh + 2.0, 0), V(4.7, wh + 2.0, 0), 3, 1), M.dach);
      for (const s of [-1, 1]) b.add(tri(V(s * 4, wh, s * 3), V(s * 4, wh, -s * 3), V(s * 4, wh + 2.0, 0)), M.planken);
      b.add(boxGeo(V(-4.8, wh + 1.95, -0.12), V(4.8, wh + 2.15, 0.12)), M.dunkel);
      // Tür und Fenster mit Rahmen, Glas, Vorhängen; Läden
      b.add(boxGeo(V(0.3, 0.25, 3.12), V(1.5, 2.4, 3.22)), M.dunkel);
      for (const x of [-2.4, 2.9]) {
        b.add(boxGeo(V(x - 0.62, 1.0, 3.12), V(x + 0.62, 2.2, 3.2)), M.dunkel);
        b.add(quad(V(x - 0.5, 1.1, 3.21), V(x + 0.5, 1.1, 3.21), V(x + 0.5, 2.1, 3.21), V(x - 0.5, 2.1, 3.21)), M.glas);
        for (const s of [-1, 1]) b.add(quad(V(x + s * 0.5 - 0.15, 1.1, 3.215), V(x + s * 0.5 + 0.15, 1.1, 3.215), V(x + s * 0.5 + 0.15, 2.1, 3.215), V(x + s * 0.5 - 0.15, 2.1, 3.215)), M.vorhang);
        for (const s of [-1, 1]) b.add(boxGeo(V(x + s * 0.68 - 0.3, 1.0, 3.2), V(x + s * 0.68 + 0.3, 2.2, 3.28)), lam("laden", () => ({ color: "#3f6a7a" })));
      }
      // Ladenschild
      b.add(quad(V(-1.6, 2.55, 3.25), V(2.4, 2.55, 3.25), V(2.4, 3.25, 3.25), V(-1.6, 3.25, 3.25)), lam("gagVanavara", () => ({ map: tafelTex("vanavara", ["VANAVARA", "PELZE · TEE · SALZ"], 1024, 360, "#e8d6a8", "#4a2a1a", "#5a3a24") })));
      // Veranda: Boden, Pfosten, Vordach, Geländer
      b.add(boxGeo(V(-4.3, 0, 3.2), V(4.3, 0.45, 5.6)), M.planken);
      for (const x of [-4.1, -1.4, 1.4, 4.1]) b.add(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 10).translate(x, 1.8, 5.45), M.log);
      b.add(quad(V(-4.5, wh - 0.2, 3.2), V(4.5, wh - 0.2, 3.2), V(4.5, 3.05, 5.8), V(-4.5, 3.05, 5.8), 3, 1), M.dach);
      b.add(boxGeo(V(2.4, 0.95, 5.4), V(4.2, 1.03, 5.5)), M.holz);
      // Stuhl (Semjonow), Tisch mit Samowar, Tassen
      const stuhl = (x: number, z: number) => {
        b.add(boxGeo(V(x - 0.25, 0.9, z - 0.25), V(x + 0.25, 0.96, z + 0.25)), M.holz);
        b.add(boxGeo(V(x - 0.25, 0.96, z - 0.27), V(x + 0.25, 1.55, z - 0.21)), M.holz);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) b.add(boxGeo(V(x + sx * 0.21 - 0.03, 0.45, z + sz * 0.21 - 0.03), V(x + sx * 0.21 + 0.03, 0.9, z + sz * 0.21 + 0.03)), M.holz);
      };
      stuhl(-1.3, 4.3);
      b.add(boxGeo(V(-0.4, 1.15, 3.9), V(0.6, 1.2, 4.7)), M.holz);
      for (const [x, z] of [[-0.35, 3.95], [0.55, 3.95], [-0.35, 4.65], [0.55, 4.65]] as const) b.add(boxGeo(V(x - 0.03, 0.45, z - 0.03), V(x + 0.03, 1.15, z + 0.03)), M.holz);
      b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 20).translate(0.25, 1.41, 4.35), M.messing);
      b.add(new THREE.SphereGeometry(0.14, 16, 10).translate(0.25, 1.66, 4.35), M.messing);
      b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8).translate(0.25, 1.88, 4.35), M.messing);
      b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateZ(Math.PI / 2).translate(0.07, 1.3, 4.35), M.messing);
      for (const x of [-0.2, 0.0]) b.add(new THREE.CylinderGeometry(0.045, 0.04, 0.08, 12).translate(x, 1.24, 4.55), lam("tasse", () => ({ color: "#f0ece0" })));
      // Felle an der Wand, Holzstapel, Fässer, Karren, Zaun, Axt im Stumpf, Eimer
      for (let i = 0; i < 4; i++) b.add(new THREE.PlaneGeometry(0.55, 0.85).translate(-3.6 + i * 0.6, 2.2 - (i % 2) * 0.15, 3.24), M.fell);
      prop(b, kit, "nature/log_stackLarge", -6.2, 0, 1.5, 1.4, Math.PI / 2);
      prop(b, kit, "nature/stump_old", 5.6, 0, 6.5, 0.45, 0); prop(b, kit, "survival/tool-axe", 5.6, 0.42, 6.5, 0.7, 0.6);
      prop(b, kit, "survival/bucket", 4.6, 0.45, 5.0, 0.35, 0);
      prop(b, kit, "town/cart", 7.5, 0, 3, 1.8, 0.9);
      kram(b, M, -6, 6, 5, 51, 1.3);
      for (let x = -12; x <= 12; x += 2.4) if (Math.abs(x) > 2) prop(b, kit, "nature/fence_planks", x, 0, 11, 1.1, 0);
      for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 14 + r() * 40; if (Math.sin(a) > 0.6 && d < 30) continue; prop(b, kit, i % 3 ? "nature/tree_pineTallA_detailed" : "nature/tree_pineRoundC", Math.cos(a) * d, 0, Math.sin(a) * d - 6, 12 + r() * 8, a); }
      for (let i = 0; i < 30; i++) prop(b, kit, "nature/grass_large", (r() - 0.5) * 24, 0, 6 + r() * 6, 0.4, r() * 6);
      b.build(G);
    }

    // ======== WIESE: Föhn über Halmen ========
    {
      const G = grp("wiese"), b = new Batch();
      b.add(ground(-200, 200, -200, 200, 4), M.gras);
      for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 2.5 + r() * 12; prop(b, kit, ["nature/flower_yellowA", "nature/flower_purpleA", "nature/flower_redA", "nature/grass_large"][i % 4], Math.cos(a) * d, 0, Math.sin(a) * d, 0.3 + r() * 0.2, a); }
      for (const [x, z, h] of [[-12, -18, 9], [14, -24, 10], [-25, -10, 8]] as const) prop(b, kit, "nature/tree_oak", x, 0, z, h, x);
      b.build(G);
      const n = 2200, hg = new THREE.ConeGeometry(0.011, 1, 3).translate(0, 0.5, 0);
      this.halme = new THREE.InstancedMesh(hg, lam("halm", () => ({ color: "#5fa83c" })), n);
      this.halme.castShadow = true; this.halme.receiveShadow = true; this.halme.frustumCulled = false;
      for (let i = 0; i < n; i++) { const rr = 2.2 * Math.sqrt(r()), a = r() * TAU; this.halmDaten.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, r: rr, a, h: 0.18 + r() * 0.14 }); }
      G.add(this.halme);
      // Föhn (Arm von oben, rotes Gehäuse, Düse nach unten)
      const fo = this.foehn;
      const koerper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.24, 20).rotateZ(Math.PI / 2), M.rot); koerper.position.set(0.02, 0.92, 0);
      const duese = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 16), lam("duese", () => ({ color: "#2a2a30" }))); duese.position.set(0.0, 0.82, 0);
      const griff = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.2), M.rot); griff.position.set(0.12, 0.98, 0.06); griff.rotation.x = -0.6;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.0, 12), M.haut); arm.position.set(0.32, 1.35, 0.32); arm.rotation.set(-0.8, 0, -0.5);
      fo.add(koerper, duese, griff, arm); fo.traverse((o) => { o.castShadow = true; });
      G.add(fo);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.welt === "taiga" && s.light === "golden" ? 60 : L.az), el = THREE.MathUtils.degToRad(s.welt === "taiga" && s.light === "golden" ? 26 : L.el); // Taiga-Morgen: Streiflicht statt Gegenlicht
    v = new THREE.Vector3((fx * Math.cos(az) - fz * Math.sin(az)) * Math.cos(el), Math.sin(el), (fz * Math.cos(az) + fx * Math.sin(az)) * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** Wald stellen: Fallwinkel, kahle Kronen, verwitterte Stämme 1927 */
  private poseWald(id: number, t: number) {
    const s = SHOTS[id - 1], key = `${id}|${s.taiga === "1927" || s.blast === -999 || s.blast === undefined ? "fest" : Math.round(t * FPS)}`;
    if (key === this.waldKey) return;
    this.waldKey = key;
    const q = new THREE.Quaternion(), qy = new THREE.Quaternion(), p = V(0, 0, 0), sc = V(1, 1, 1), ax = V(0, 0, 0), m = this.m4, col = new THREE.Color();
    const alt = s.taiga === "1927";
    for (const w of this.wald) {
      w.idx.forEach((bi, k) => {
        const B = this.baeume[bi], fall = fallAt(id, B.r, t), kahl = kahlAt(id, B.r, t);
        qy.setFromAxisAngle(V(0, 1, 0), B.yaw);
        q.setFromAxisAngle(ax.set(B.dz, 0, -B.dx), fall * Math.PI * 0.49).multiply(qy);
        const weg = w.blatt && (kahl || (alt && fall > 0.5));
        const hh = kahl && !w.blatt ? B.h * 0.9 : B.h;
        m.compose(p.set(B.x, 0, B.z), q, weg ? sc.set(0, 0, 0) : sc.set(B.h * (kahl && !w.blatt ? 0.55 : 1), hh, B.h * (kahl && !w.blatt ? 0.55 : 1)));
        w.mesh.setMatrixAt(k, m);
        if (!w.blatt) w.mesh.setColorAt(k, alt && (fall > 0.5 || kahl) ? col.setRGB(0.78, 0.74, 0.72) : kahl ? col.setRGB(0.45, 0.38, 0.34) : col.setRGB(1, 1, 1));
      });
      w.mesh.instanceMatrix.needsUpdate = true;
      if (w.mesh.instanceColor) w.mesh.instanceColor.needsUpdate = true;
    }
  }
  /** Halme unter dem Föhn: Mitte bleibt stehen, aussen werden sie nach aussen gedrückt */
  private poseHalme(t: number) {
    const an = Math.min(1, Math.max(0, (t - 1509 / FPS) / 0.5)), m = this.m4, q = new THREE.Quaternion(), p = V(0, 0, 0), s = V(1, 1, 1), ax = V(0, 0, 0);
    this.halmDaten.forEach((h, i) => {
      const aussen = Math.min(1, Math.max(0, (h.r - 0.35) / 0.6)), wind = 0.05 * Math.sin(t * 3 + i);
      const kipp = an * aussen * 1.25 * (1 - 0.35 * Math.min(1, (h.r - 1.0) / 1.2)) + wind;
      q.setFromAxisAngle(ax.set(Math.sin(h.a), 0, -Math.cos(h.a)), kipp);
      m.compose(p.set(h.x, 0, h.z), q, s.set(1, h.h, 1));
      this.halme.setMatrixAt(i, m);
    });
    this.halme.instanceMatrix.needsUpdate = true;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    for (const [k, g] of Object.entries(this.welten)) g.visible = k === s.welt;
    this.taiga1927.visible = s.taiga === "1927";
    if (s.welt === "taiga") this.poseWald(id, t);
    if (s.welt === "wiese") this.poseHalme(t);
    // Licht
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 6, 700);
    this.sun.position.copy(focus).addScaledVector(sunDir, 900); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 2200; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    untone(L.fog, this.fog.color); const camH = cam.position.y; // Luftbilder: Nebel weit nach hinten schieben
    this.fog.near = Math.max(L.fogNear * (s.welt === "taiga" ? 4 : 1), camH * 1.1); this.fog.far = Math.max(L.fogFar * (s.welt === "taiga" ? 5 : 1), camH * 3.2);
    scene.fog = this.fog; scene.background = null;
    this.stars.visible = s.light === "hellnacht";
    this.disc.visible = this.halo.visible = s.light === "golden";
    if (this.disc.visible) {
      this.disc.position.copy(cam.position).addScaledVector(sunDir, 1800); this.disc.scale.setScalar(2 * 1800 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.halo.position.copy(this.disc.position); this.halo.scale.setScalar(2 * 1800 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.halo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) { const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; }
    const bahn = s.welt === "taiga" && s.taiga === "1908" && (s.id === 2 || s.id === 3);
    for (let i = 0; i < this.bahnWolken.length; i++) { const m = this.bahnWolken[i]; m.visible = bahn; if (bahn) { m.lookAt(cam.position); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; } }
    // Föhn: über der Mitte, leicht zitternd
    this.foehn.visible = s.welt === "wiese";
    this.foehn.position.set(0.004 * Math.sin(t * 40), 0, 0);
    // Figuren und Effekte
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = this.figuren(id, t, { pos: cam.position, right, sun: sunDir }, sunDir);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw); a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2); a.mesh.castShadow = L.actorShadow; used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++); ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); ef.use(!!p.soft); ef.mesh.visible = true; ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1); fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush(); for (const a of used) a.bind(); for (const e2 of fused) e2.bind();
    return focus;
  }
}
export type { V3 };
void R_FALL; void M4;
