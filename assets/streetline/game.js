import * as T from "./three.module.js";
import { softwareRenderer } from "./software-renderer.js?v=3";
const $ = (id) => document.getElementById(id),
  canvas = $("scene"),
  host = $("world");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  rand = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[(Math.random() * a.length) | 0],
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  twoPi = Math.PI * 2;
let renderer,
  compat = false;
const compatibilityData = () => ({
  people,
  allies,
  player: playerModel,
  third: state !== "menu" && camMode === "third",
  fps: state !== "menu" && camMode === "fps",
  shield: shieldOn,
  swing,
});
function activateCompatibility() {
  if (compat) return;
  compat = true;
  renderer = softwareRenderer(canvas, compatibilityData);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  host.dataset.renderer = "software";
  $("rendererMode").textContent = "3D compatible";
  $("compatMode").hidden = true;
}
try {
  if (new URLSearchParams(location.search).get("compat") === "1")
    activateCompatibility();
  else {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "default",
      failIfMajorPerformanceCaveat: false,
    });
    host.dataset.renderer = "webgl";
    $("rendererMode").textContent = "3D WebGL";
  }
} catch (e) {
  console.warn("WebGL indisponible, rendu compatible activé.", e);
  activateCompatibility();
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
const scene = new T.Scene();
scene.background = new T.Color(0xadcee4);
scene.fog = new T.FogExp2(0xadcee4, 0.014);
const camera = new T.PerspectiveCamera(73, 1, 0.05, 160);
scene.add(camera);
scene.add(new T.HemisphereLight(0xe4eeed, 0x514b43, 2.1));
const sun = new T.DirectionalLight(0xffdeaa, 2.67);
sun.position.set(-24, 40, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -32,
  right: 32,
  top: 32,
  bottom: -32,
  near: 0.1,
  far: 100,
});
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.027;
scene.add(sun, sun.target);
const materials = new Map();
function mat(color, roughness = 0.82, metalness = 0) {
  const k = [color, roughness, metalness].join();
  if (!materials.has(k))
    materials.set(
      k,
      new T.MeshStandardMaterial({ color, roughness, metalness }),
    );
  return materials.get(k);
}
const cube = new T.BoxGeometry(1, 1, 1),
  sphere = new T.SphereGeometry(1, 14, 10),
  cyl = new T.CylinderGeometry(1, 1, 1, 12),
  capsule = new T.CapsuleGeometry(0.5, 1, 4, 8);
function shape(geo, m, parent, x, y, z, sx, sy, sz, shadow = true) {
  const a = new T.Mesh(geo, m);
  a.position.set(x, y, z);
  a.scale.set(sx, sy, sz);
  a.castShadow = shadow;
  a.receiveShadow = true;
  parent.add(a);
  return a;
}
const box = (p, x, y, z, w, h, d, m, shadow = true) =>
  shape(cube, m, p, x, y, z, w, h, d, shadow);
const ball = (p, x, y, z, r, m) => shape(sphere, m, p, x, y, z, r, r, r);
const cylinder = (p, x, y, z, r, h, m) => shape(cyl, m, p, x, y, z, r, h, r);
function textTexture(txt, fg = "#edf4ee", bg = "#253740", size = 100) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.font = `900 ${size}px system-ui`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fg;
  ctx.fillText(txt, 256, 128, 478);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const labels = new Map();
function label(text, fg, bg) {
  let key = text + "|" + fg + "|" + bg;
  if (!labels.has(key))
    labels.set(
      key,
      new T.MeshBasicMaterial({
        map: textTexture(text, fg, bg),
        side: T.DoubleSide,
      }),
    );
  return labels.get(key);
}
function sign(parent, text, x, y, z, w, h, fg, bg, rotation = 0) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), label(text, fg, bg));
  m.position.set(x, y, z);
  m.rotation.y = rotation;
  parent.add(m);
  return m;
}
// Décor original : boulevard fictif, architecture en pierre, vitrines, arbres et mobilier.
const city = new T.Group();
scene.add(city);
const asphalt = mat(0x42484a),
  sidewalk = mat(0xaba9a0),
  curb = mat(0xc3c2b9),
  paint = mat(0xcac8b9),
  iron = mat(0x39464a, 0.6, 0.35),
  windowMat = mat(0x4c636b, 0.4, 0.3),
  trim = mat(0xd2c7af),
  dark = mat(0x1b2b31),
  stone = [0xbcae95, 0xc3b69e, 0xb6aaa0, 0xd1c1a8].map((x) => mat(x));
box(city, 0, -0.16, 0, 100, 0.3, 160, asphalt, false);
for (const s of [-1, 1]) {
  box(city, s * 13.4, 0.05, 0, 5.1, 0.24, 150, sidewalk, false);
  box(city, s * 10.88, 0.12, 0, 0.24, 0.25, 150, curb, false);
}
for (let z = -68; z < 70; z += 5)
  box(city, 0, 0.016, z, 0.11, 0.025, 2.5, paint, false);
for (const x of [-9.8, 9.8])
  box(city, x, 0.014, 0, 0.08, 0.019, 135, paint, false);
for (const z of [-24, 29])
  for (let x = -9; x <= 9; x += 1.3)
    box(city, x, 0.02, z, 0.65, 0.025, 3.8, paint, false);
const facadeGeometry = new T.BoxGeometry(1, 1, 1);
const batch = new Map();
function tile(m, x, y, z, w, h, d) {
  if (!batch.has(m)) batch.set(m, []);
  batch.get(m).push([x, y, z, w, h, d]);
}
for (const s of [-1, 1])
  for (let block = 0; block < 8; block++) {
    const z = -63 + block * 17.4,
      h = rand(11, 17),
      w = rand(13.8, 16.3),
      wall = stone[(block + (s === 1 ? 2 : 0)) % stone.length],
      x = s * 21.6,
      front = s * 15.3;
    tile(wall, x, h / 2, z, 12.6, h, w);
    tile(trim, x, h + 0.13, z, 13.2, 0.36, w + 0.45);
    tile(iron, x, h + 1.15, z, 12.1, 1.8, w - 0.4);
    const floors = Math.floor((h - 3.5) / 2.75);
    for (let f = 0; f <= floors; f++) {
      const y = 4.25 + f * 2.68;
      if (y > h - 0.5) continue;
      tile(trim, front - s * 0.04, y - 1.09, z, 0.2, 0.17, w - 0.2);
      for (let col = 0; col < 5; col++) {
        const zz = z + ((col - 2) * w) / 5;
        tile(trim, front - s * 0.06, y, zz, 0.28, 1.93, 1.48);
        tile(windowMat, front - s * 0.23, y, zz, 0.06, 1.66, 1.19);
        tile(iron, front - s * 0.27, y, zz, 0.05, 0.05, 1.2);
        tile(iron, front - s * 0.27, y, zz, 0.05, 1.63, 0.045);
        if (f === 1) {
          tile(iron, front - s * 0.52, y - 0.68, zz, 0.52, 0.06, 1.52);
          for (let n = 0; n < 5; n++)
            tile(
              iron,
              front - s * 0.75,
              y - 0.34,
              zz + (n - 2) * 0.29,
              0.032,
              0.58,
              0.035,
            );
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const zz = z + ((i - 1) * w) / 3;
      tile(iron, front - s * 0.06, 1.53, zz, 0.32, 2.7, w / 3 - 0.5);
      tile(windowMat, front - s * 0.23, 1.52, zz, 0.08, 2.36, w / 3 - 0.8);
      tile(trim, front - s * 0.31, 2.86, zz, 0.3, 0.28, w / 3 - 0.22);
    }
    const shop = [
      "CAFÉ",
      "LIBRAIRIE",
      "BOULANGERIE",
      "ATELIER",
      "ÉPICERIE",
      "GALERIE",
      "PRESSE",
      "BISTROT",
    ][block];
    sign(
      city,
      shop,
      front - s * 0.34,
      3.1,
      z,
      3.7,
      0.76,
      "#e8e4d7",
      "#3a5050",
      (-s * Math.PI) / 2,
    );
  }

// Stores et baies lumineuses au pied des immeubles.
for (const side of [-1, 1])
  for (let n = 0; n < 8; n++) {
    const z = -63 + n * 17.4;
    const fabric = mat([0xa44937, 0x296474, 0xb47c33, 0x326954][n % 4]);
    for (let j = -1; j <= 1; j++) {
      const zz = z + j * 5.1;
      tile(fabric, side * 14.37, 2.67, zz, 1.3, 0.14, 4.42);
      for (let i = 0; i < 9; i++)
        tile(
          i % 2 ? fabric : trim,
          side * 13.72,
          2.48,
          zz + (i - 4) * 0.49,
          0.08,
          0.28,
          0.49,
        );
      tile(mat(0xd79c65), side * 15, 1.61, zz, 0.06, 1.44, 2.56);
      tile(iron, side * 14.92, 1.6, zz, 0.08, 1.7, 0.1);
    }
  }
const dummy = new T.Object3D();
for (const [m, items] of batch) {
  const inst = new T.InstancedMesh(facadeGeometry, m, items.length);
  for (let i = 0; i < items.length; i++) {
    const [x, y, z, w, h, d] = items[i];
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);
}
const trunk = mat(0x615347),
  leaf = [mat(0x526d59), mat(0x687a56), mat(0x7f875b)];
for (const s of [-1, 1])
  for (let z = -54; z <= 60; z += 19) {
    const x = s * 12.7;
    cylinder(city, x, 1.9, z, 0.19, 3.8, trunk);
    for (let j = 0; j < 4; j++) {
      const a = ball(
        city,
        x + rand(-0.8, 0.8),
        4.3 + rand(-0.2, 0.8),
        z + rand(-0.8, 0.8),
        rand(1.05, 1.55),
        pick(leaf),
      );
      a.scale.y *= 1.1;
    }
    box(city, x, 0.13, z, 1.8, 0.18, 1.8, mat(0x6d6c5a));
  }
for (const s of [-1, 1])
  for (let z = -60; z <= 62; z += 15) {
    const x = s * 11.7;
    cylinder(city, x, 2.25, z, 0.075, 4.5, iron);
    box(city, x - s * 0.38, 4.42, z, 0.83, 0.09, 0.11, iron);
    box(city, x - s * 0.76, 4.34, z, 0.4, 0.12, 0.24, mat(0xf6e2b9));
  }
for (const s of [-1, 1])
  for (const z of [-37, 10, 52]) {
    box(city, s * 12.3, 0.57, z, 0.58, 0.12, 1.9, mat(0x766650));
    for (const dz of [-0.7, 0.7])
      box(city, s * 12.3, 0.31, z + dz, 0.09, 0.58, 0.1, iron);
  }
// Véhicules stationnés ; silhouettes originales, pas de marque réelle.
const obstacles = [];
function van(x, z, police) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  city.add(g);
  let body = mat(police ? 0xe2e6df : 0x788c94),
    glass = mat(0x31464f, 0.35, 0.32),
    wheel = mat(0x1d2427);
  box(g, 0, 0.95, 0, 1.95, 1.5, 4.4, body);
  box(g, 0, 1.99, 0.27, 1.88, 0.65, 3.8, body);
  box(g, 0, 1.59, -2.14, 1.55, 0.65, 0.08, glass);
  box(g, 0, 1.6, 2.18, 1.58, 0.65, 0.05, glass);
  for (const s of [-1, 1]) {
    box(g, s * 0.98, 1.6, -1.23, 0.06, 0.57, 1, glass);
    for (const zz of [-1.4, 1.38]) {
      const tire = cylinder(g, s * 0.96, 0.39, zz, 0.4, 0.22, wheel);
      tire.rotation.z = Math.PI / 2;
    }
    if (police) {
      box(g, s * 0.99, 1.1, 0.3, 0.045, 0.3, 3.4, mat(0x213f70));
      sign(
        g,
        "CRS",
        s * 1.026,
        1.15,
        0.22,
        1.55,
        0.42,
        "#edf4ee",
        "#213f70",
        (s * Math.PI) / 2,
      );
    }
  }
  if (police) {
    box(g, 0, 2.37, -0.7, 0.9, 0.14, 0.23, mat(0x387eb6, 0.36));
  }
  for (const s of [-1, 1])
    box(g, s * 0.65, 0.75, -2.23, 0.25, 0.19, 0.08, mat(0xf5db9f));
  obstacles.push({ x, z, r: 2.1 });
  return g;
}
van(-8.1, 24, true);
van(8.1, 22, true);
van(-8.55, -28, false);
van(8.5, -44, false);
const exitMesh = [];
for (const s of [-1, 1]) {
  box(city, s * 9.5, 0.04, 35, 3.3, 0.025, 8, mat(0x78a083), false);
  const g = new T.Group();
  g.position.set(s * 10.1, 0, 38);
  city.add(g);
  cylinder(g, 0, 1.45, 0, 0.05, 2.9, iron);
  sign(g, "SORTIE", 0, 2.7, -0.02, 2.4, 0.72, "#eaffde", "#3b6d50");
  exitMesh.push(g);
}
// Point de police arcade : destination de l'escorte, matérialisée au sol et sur la mini-carte.
const station = { x: 0, z: 38, r: 3.3 };
const stationGroup = new T.Group();
stationGroup.position.set(station.x, 0, station.z);
city.add(stationGroup);
const zone = new T.Mesh(
  new T.CircleGeometry(station.r, 48),
  new T.MeshBasicMaterial({
    color: 0x5ca7dc,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
    side: T.DoubleSide,
  }),
);
zone.rotation.x = -Math.PI / 2;
zone.position.y = 0.045;
stationGroup.add(zone);
const ring = new T.Mesh(
  new T.RingGeometry(station.r - 0.13, station.r, 64),
  new T.MeshBasicMaterial({ color: 0xc2e9ff, side: T.DoubleSide }),
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.06;
stationGroup.add(ring);
for (const x of [-1.6, 1.6])
  cylinder(stationGroup, x, 1.4, 2.1, 0.045, 2.8, iron);
sign(
  stationGroup,
  "POSTE CRS",
  0,
  2.65,
  2.14,
  3.8,
  0.85,
  "#eff8ff",
  "#254c70",
  Math.PI,
);

// Regrouper les objets immobiles, même si leurs parents sont tournés.
if (!compat) {
  const sets = new Map();
  city.updateMatrixWorld(true);
  city.traverse((o) => {
    if (!o.isMesh || o.material.map) return;
    const key = o.geometry.id + "/" + o.material.id + "/" + o.castShadow;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o);
  });
  for (const items of sets.values()) {
    if (items.length < 3) continue;
    const m = items[0],
      group = new T.InstancedMesh(m.geometry, m.material, items.length);
    group.castShadow = m.castShadow;
    group.receiveShadow = true;
    items.forEach((item, i) => {
      group.setMatrixAt(i, item.matrixWorld);
      item.removeFromParent();
    });
    city.add(group);
  }
}
const warningBadge = new T.SpriteMaterial({
  map: textTexture("!", "#181413", "#ffbe65", 205),
});
const escortBadge = new T.SpriteMaterial({
  map: textTexture("À ESCORTER", "#fff8dc", "#725c24", 65),
  transparent: true,
  depthTest: false,
});
const followBadge = new T.SpriteMaterial({
  map: textTexture("ESCORTE", "#eafaff", "#245579", 75),
  transparent: true,
  depthTest: false,
});
// Une signalétique commune et des personnages articulés.
const uniform = mat(0x253546),
  armour = mat(0x17232d),
  boots = mat(0x23282a),
  visor = mat(0x455b67, 0.32, 0.5),
  skinColors = [0xd5a783, 0xb77f60, 0xe6bea2, 0x8c5a46].map((c) => mat(c)),
  shirts = [0xb69662, 0x607a77, 0x936b64, 0x6d798c, 0x788665, 0x82736e].map(
    (c) => mat(c),
  );
const npcRoot = new T.Group();
scene.add(npcRoot);
const people = [],
  allies = [];
function makeCharacter(role = "civil", isPlayer = false) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  npcRoot.add(root);
  const police = role === "police",
    hostile = role === "hostile",
    shirt = police ? uniform : pick(shirts),
    skin = pick(skinColors),
    pants = police ? armour : mat(pick([0x535c62, 0x515352, 0x3e4c57]));
  const torso = shape(capsule, shirt, body, 0, 1.19, 0, 0.42, 0.37, 0.31);
  box(body, 0, 1.19, 0, 0.52, 0.52, 0.31, shirt);
  ball(body, 0, 1.72, 0, 0.17, skin);
  cylinder(body, 0, 1.54, 0, 0.09, 0.16, skin);
  if (police) {
    const helm = ball(body, 0, 1.79, -0.014, 0.205, armour);
    helm.scale.y *= 0.79;
    box(body, 0, 1.75, -0.175, 0.32, 0.16, 0.045, visor);
    box(body, 0, 1.2, 0, 0.57, 0.53, 0.36, armour);
    for (const q of [-1, 1])
      box(body, q * 0.16, 1.06, -0.2, 0.19, 0.19, 0.07, uniform);
    box(body, 0, 0.92, 0, 0.52, 0.09, 0.4, boots);
    sign(body, "CRS", 0, 1.24, 0.185, 0.39, 0.19, "#f3f5e8", "#17232d");
    sign(
      body,
      "CRS",
      0,
      1.26,
      -0.188,
      0.38,
      0.16,
      "#f3f5e8",
      "#17232d",
      Math.PI,
    );
  } else {
    ball(body, 0, 1.81, 0.035, 0.15, mat(0x393435));
    if (hostile) {
      box(body, 0, 1.45, -0.04, 0.47, 0.12, 0.33, mat(0xb98d4e));
    }
  }
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.31, 1.4, 0);
    body.add(arm);
    shape(capsule, shirt, arm, 0, -0.18, 0, 0.15, 0.22, 0.15);
    if (police) {
      ball(arm, 0, -0.04, 0, 0.12, armour);
      box(arm, 0, -0.25, -0.08, 0.14, 0.18, 0.12, armour);
    }
    ball(arm, 0, -0.38, 0, 0.084, police ? boots : skin);
    arms.push(arm);
    const leg = new T.Group();
    leg.position.set(s * 0.14, 0.91, 0);
    body.add(leg);
    shape(capsule, pants, leg, 0, -0.37, 0, 0.21, 0.38, 0.21);
    box(leg, 0, -0.77, -0.04, 0.22, 0.21, 0.32, boots);
    if (police) box(leg, 0, -0.4, -0.12, 0.18, 0.19, 0.07, armour);
    legs.push(leg);
  }
  let shield = null,
    baton = null,
    placard = null;
  if (police) {
    shield = new T.Group();
    arms[0].add(shield);
    shield.position.set(-0.03, -0.21, -0.19);
    box(shield, 0, -0.08, -0.035, 0.49, 0.79, 0.055, mat(0x7d9198, 0.34, 0.25));
    box(shield, 0, 0.12, -0.068, 0.43, 0.33, 0.06, mat(0xa6c0c3, 0.3, 0.18));
    sign(
      shield,
      "CRS",
      0,
      -0.18,
      -0.075,
      0.33,
      0.16,
      "#f4f6ed",
      "#21323b",
      Math.PI,
    );
    baton = cylinder(arms[1], 0, -0.37, -0.15, 0.034, 0.6, boots);
    baton.rotation.x = Math.PI / 2;
  } else if (!hostile && Math.random() < 0.58) {
    placard = new T.Group();
    arms[1].add(placard);
    cylinder(placard, 0, -0.09, -0.09, 0.025, 1.13, mat(0x796c59));
    const board = box(
      placard,
      0,
      0.46,
      -0.08,
      0.64,
      0.41,
      0.035,
      mat(0xdacdb1),
    );
    sign(
      placard,
      pick(["PAIX", "LIBERTÉ", "SOLIDARITÉ", "ENSEMBLE"]),
      0,
      0.46,
      -0.104,
      0.59,
      0.36,
      "#3b4548",
      "#e6dec6",
      Math.PI,
    );
  }
  const c = {
    root,
    body,
    arms,
    legs,
    shield,
    baton,
    placard,
    role,
    x: 0,
    z: 0,
    yaw: 0,
    walk: 0,
    phase: rand(0, twoPi),
    swing: 0,
    stagger: 0,
    calm: 0,
    hitCd: 0,
    alive: true,
    strength: 2,
    knockX: 0,
    knockZ: 0,
    knockTime: 0,
    marker: null,
  };
  if (hostile) {
    c.warning = new T.Sprite(warningBadge);
    c.warning.position.y = 2.22;
    c.warning.scale.set(0.36, 0.39, 1);
    root.add(c.warning);
  }
  // Les personnages lointains gardent une silhouette légère.
  c.simple = new T.Group();
  root.add(c.simple);
  shape(capsule, shirt, c.simple, 0, 1.18, 0, 0.59, 0.38, 0.43);
  ball(c.simple, 0, 1.7, 0, 0.19, police ? armour : skin);
  for (const side of [-1, 1])
    box(c.simple, side * 0.14, 0.45, 0, 0.21, 0.9, 0.22, pants);
  c.simple.visible = false;
  if (isPlayer) root.visible = false;
  return c;
}
const playerModel = makeCharacter("police", true);
let px = 0,
  pz = 27,
  yaw = 0,
  pitch = 0,
  health = 100,
  energy = 100,
  tension = 0,
  safe = 0,
  neutralized = 0,
  coins = 0,
  escorted = null,
  wave = 0,
  state = "menu",
  mode = "waves",
  spawnTimer = 0,
  intermission = 0,
  camMode = "fps",
  swing = 0,
  shieldOn = false,
  sprintOn = false,
  last = performance.now(),
  time = 0,
  toastUntil = 0,
  damage = 0,
  currentTarget = null;
const keys = new Set();
let moveStick = { x: 0, y: 0 };
let activePointer = null,
  prevX = 0,
  prevY = 0,
  moved = 0;
let sound = false,
  audioCtx = null;
function audio(kind) {
  if (!sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
    const o = audioCtx.createOscillator(),
      gain = audioCtx.createGain();
    o.connect(gain);
    gain.connect(audioCtx.destination);
    o.type = kind === "hit" ? "triangle" : "sine";
    let t = audioCtx.currentTime;
    o.frequency.setValueAtTime(
      kind === "hit" ? 115 : kind === "alert" ? 230 : 430,
      t,
    );
    o.frequency.exponentialRampToValueAtTime(
      kind === "hit" ? 48 : kind === "alert" ? 160 : 620,
      t + 0.12,
    );
    gain.gain.setValueAtTime(0.052, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.start(t);
    o.stop(t + 0.18);
  } catch (e) {}
}
// Équipement visible en vue subjective, indépendant des modèles de la scène.
const gear = new T.Group();
camera.add(gear);
const firstArm = new T.Group();
firstArm.position.set(0.6, -0.76, -0.94);
firstArm.scale.setScalar(0.87);
gear.add(firstArm);
shape(capsule, uniform, firstArm, 0.02, -0.05, 0, 0.2, 0.27, 0.22);
ball(firstArm, 0, 0.12, 0, 0.113, armour);
const firstBaton = cylinder(firstArm, 0, 0.4, -0.12, 0.048, 0.8, boots);
firstBaton.rotation.z = -0.42;
firstBaton.rotation.x = -0.16;
const firstShield = new T.Group();
firstShield.position.set(-0.68, -1.27, -1.0);
firstShield.scale.setScalar(0.85);
gear.add(firstShield);
box(firstShield, 0, 0.28, -0.06, 0.68, 1.0, 0.07, mat(0x687e89, 0.32, 0.2));
box(firstShield, 0, 0.54, -0.105, 0.62, 0.34, 0.06, mat(0xbdccd0, 0.3, 0.1));
sign(
  firstShield,
  "CRS",
  0,
  0.11,
  -0.11,
  0.45,
  0.2,
  "#eff7e8",
  "#263a45",
  Math.PI,
);
function setPos(c, x, z) {
  c.x = x;
  c.z = z;
  c.root.position.set(x, 0, z);
}
function spawn(role, x, z) {
  const c = makeCharacter(role);
  setPos(c, x, z);
  c.speed = rand(0.9, 1.6);
  if (role === "police") {
    allies.push(c);
    c.homeX = x;
    c.homeZ = z;
  } else people.push(c);
  return c;
}
function remove(c) {
  c.alive = false;
  c.root.visible = false;
  npcRoot.remove(c.root);
}
function clearPeople() {
  for (const c of [...people, ...allies]) remove(c);
  people.length = 0;
  allies.length = 0;
}
function say(text, seconds = 3) {
  $("toast").textContent = text;
  $("toast").style.opacity = 1;
  toastUntil = time + seconds;
}
function face(c, x, z) {
  c.yaw = Math.atan2(c.x - x, c.z - z);
  c.root.rotation.y = c.yaw;
}
function move(c, x, z, speed, dt) {
  let dx = x - c.x,
    dz = z - c.z,
    d = Math.hypot(dx, dz);
  if (d > 0.05) {
    let nx = c.x + (dx / d) * speed * dt,
      nz = c.z + (dz / d) * speed * dt;
    setPos(c, clamp(nx, -10, 10), clamp(nz, -57, 53));
    face(c, x, z);
    c.walk = speed;
  } else c.walk = 0;
}
function animate(c, dt) {
  const far = Math.hypot(c.x - px, c.z - pz) > 23;
  c.body.visible = !far;
  c.simple.visible = far;
  if (c.warning) c.warning.visible = c.role === "hostile" && !far;
  if (c.marker)
    c.marker.position.y = 2.28 + 0.055 * Math.sin(time * 4 + c.phase);
  c.phase += dt * (2 + c.walk * 4);
  const a = Math.min(0.57, c.walk * 0.26) * Math.sin(c.phase);
  c.legs[0].rotation.x = a;
  c.legs[1].rotation.x = -a;
  c.arms[0].rotation.x = c.role === "police" ? -0.22 : -a * 0.5;
  c.arms[1].rotation.x = a * 0.5;
  c.body.position.y = c.walk > 0.1 ? 0.035 * Math.abs(Math.sin(c.phase)) : 0;
  c.body.rotation.y = 0.085 * Math.sin(c.phase) * Math.min(1, c.walk);
  c.body.rotation.x = -Math.min(0.13, c.walk * 0.028) + c.stagger * 0.36;
  c.body.position.y += 0.012 * Math.sin(time * 3 + c.phase);
  c.simple.position.y = c.body.position.y;
  c.body.rotation.z = 0;
  c.stagger = Math.max(0, c.stagger - dt);
  if (c.stagger > 0) {
    c.body.rotation.z = 0.12 * Math.sin(c.stagger * 20);
    c.arms[0].rotation.z = -0.35;
    c.arms[1].rotation.z = 0.35;
  } else {
    c.arms[0].rotation.z = 0;
    c.arms[1].rotation.z = 0;
  }
  if (c.swing > 0) {
    c.swing = Math.max(0, c.swing - dt);
    let f = Math.sin((1 - c.swing / 0.38) * Math.PI);
    c.arms[1].rotation.x = -0.3 - f * 1.8;
    c.arms[1].rotation.z = -f * 0.6;
  }
  if (c.placard) c.arms[1].rotation.x = -1.05;
  if (c.role === "detained") {
    c.arms[0].rotation.x = -1.3;
    c.arms[1].rotation.x = -1.3;
    c.arms[0].rotation.z = 0.22;
    c.arms[1].rotation.z = -0.22;
  }
  if (c.role === "escort") {
    c.arms[0].rotation.x = -0.3;
    c.arms[1].rotation.x = -0.3;
  }
}
function newWave() {
  wave++;
  const civilians = Math.min(24, 7 + wave * 3),
    hostiles = Math.min(10, 2 + wave * 2);
  for (let i = 0; i < civilians; i++)
    spawn("civil", rand(-8.6, 8.6), rand(-38, -12));
  for (let i = 0; i < hostiles; i++)
    spawn("hostile", rand(-7, 7), rand(-11, 7));
  $("missionTitle").textContent = "BOULEVARD DES TILLEULS";
  $("objective").textContent =
    `Vague ${wave} : maîtrise les casseurs et ramène-les au poste.`;
  say(`Vague ${wave} · ${civilians} civils et ${hostiles} casseurs.`, 4);
  audio("alert");
  intermission = 0;
}
function setup(modeValue) {
  clearPeople();
  mode = modeValue;
  px = 0;
  pz = 26;
  yaw = 0;
  pitch = 0;
  health = energy = 100;
  tension = 0;
  safe = neutralized = coins = 0;
  escorted = null;
  $("escort").setAttribute("aria-pressed", "false");
  wave = 0;
  swing = 0;
  shieldOn = sprintOn = false;
  keys.clear();
  moveStick = { x: 0, y: 0 };
  $("shield").setAttribute("aria-pressed", "false");
  $("sprint").setAttribute("aria-pressed", "false");
  for (let i = 0; i < 4; i++)
    spawn("police", [-5, -2, 2, 5][i], 20 + Math.abs(i - 1.5) * 0.8);
  $("modeLabel").textContent = mode === "waves" ? "MODE VAGUES" : "MODE LIBRE";
  newWave();
  state = "playing";
  $("overlay").hidden = true;
  canvas.focus();
  $("pause").textContent = "Ⅱ";
  updateHUD();
}
function showMenu(kind) {
  state = kind;
  stopJoy();
  activePointer = null;
  $("route").hidden = true;
  $("sprint").setAttribute("aria-pressed", "false");
  keys.clear();
  moveStick = { x: 0, y: 0 };
  sprintOn = false;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  $("overlay").hidden = false;
  $("modePick").hidden = kind !== "menu";
  $("resume").hidden = kind !== "paused";
  $("restart").hidden = kind === "menu";
  $("pause").textContent = "▶";
  $("menuTitle").textContent =
    kind === "paused"
      ? "EN PAUSE"
      : kind === "lost"
        ? "FIN DE SERVICE"
        : kind === "win"
          ? "MISSION ACCOMPLIE"
          : "STREET LINE";
  $("menuText").textContent =
    kind === "paused"
      ? "Reprends quand tu es prêt."
      : kind === "lost"
        ? `Service terminé · ${safe} personnes évacuées, ${neutralized} casseurs escortés et ${coins} pièces.`
        : kind === "win"
          ? `Bravo : ${safe} personnes évacuées et ${neutralized} casseurs escortés et ${coins} pièces.`
          : "Maîtrise les casseurs et ramène-les au poste de police.";
}
function resume() {
  if (state !== "paused") return;
  state = "playing";
  $("overlay").hidden = true;
  $("pause").textContent = "Ⅱ";
  canvas.focus();
}
function pause() {
  if (state === "playing") showMenu("paused");
  else if (state === "paused") resume();
}
function nearest() {
  let best = null,
    bestDist = 3.1;
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw);
  for (const p of people) {
    if (!p.alive) continue;
    const dx = p.x - px,
      dz = p.z - pz,
      d = Math.hypot(dx, dz);
    if (d < bestDist && (dx * fx + dz * fz) / Math.max(0.001, d) > 0.3) {
      best = p;
      bestDist = d;
    }
  }
  return best;
}
function knockBack(p, fromX, fromZ) {
  const dx = p.x - fromX,
    dz = p.z - fromZ,
    d = Math.max(0.001, Math.hypot(dx, dz));
  p.knockX = (dx / d) * 6.6;
  p.knockZ = (dz / d) * 6.6;
  p.knockTime = 0.3;
  p.stagger = 0.36;
}
function subdue(p, fromX, fromZ, playerHit = false) {
  if (!p || !p.alive || p.role !== "hostile" || p.knockTime > 0) return false;
  knockBack(p, fromX, fromZ);
  p.strength--;
  if (playerHit) {
    coins += 5;
    audio("hit");
    say("+5 pièces · casseur repoussé", 1.8);
  }
  if (p.strength <= 0) {
    p.role = "detained";
    p.walk = 0;
    p.speed = 0;
    tension = clamp(tension - 3, 0, 100);
    p.marker = new T.Sprite(escortBadge);
    p.marker.position.y = 2.28;
    p.marker.scale.set(1.7, 0.58, 1);
    p.root.add(p.marker);
    say(
      (playerHit ? "+5 pièces · " : "") +
        "Casseur maîtrisé : E pour l’escorter.",
      3,
    );
    audio("ok");
  }
  updateHUD();
  return true;
}
function strike() {
  if (state !== "playing" || swing > 0 || energy < 9) return;
  const p = nearest();
  if (p?.role === "civil") {
    say("Civil pacifique · laisse le passage libre.", 2);
    return;
  }
  swing = 0.4;
  energy -= 9;
  playerModel.swing = 0.38;
  if (p) {
    if (p.role === "hostile") subdue(p, px, pz, true);
    else say("Casseur déjà maîtrisé : escorte-le au poste.", 2);
  }
  updateHUD();
  flash("strike");
}
function escort() {
  if (state !== "playing") return;
  if (escorted) {
    say("Ramène la personne dans la zone bleue du poste CRS.", 2);
    return;
  }
  let p = null;
  let d = 3.0;
  for (const c of people) {
    const dist = Math.hypot(c.x - px, c.z - pz);
    if (c.role === "detained" && dist < d && c.knockTime <= 0) {
      p = c;
      d = dist;
    }
  }
  if (!p) {
    say("Approche un casseur maîtrisé pour l’escorter (deux coups).", 2.2);
    return;
  }
  escorted = p;
  p.role = "escort";
  p.walk = 0;
  p.marker.material = followBadge;
  $("escort").setAttribute("aria-pressed", "true");
  say("Escorte en cours : rejoins le poste bleu, derrière toi.", 4);
  audio("ok");
  flash("escort");
}
function deliver() {
  if (!escorted || escorted.role !== "escort" || !escorted.alive) return;
  const p = escorted;
  if (
    Math.hypot(px - station.x, pz - station.z) > station.r ||
    Math.hypot(p.x - station.x, p.z - station.z) > station.r + 1
  )
    return;
  remove(p);
  escorted = null;
  coins += 100;
  neutralized++;
  tension = clamp(tension - 4, 0, 100);
  $("escort").setAttribute("aria-pressed", "false");
  say("+100 pièces · casseur remis au poste CRS !", 3.5);
  audio("ok");
  updateHUD();
}
function flash(id) {
  $(id).classList.add("flash");
  setTimeout(() => $(id).classList.remove("flash"), 180);
}
function toggleShield() {
  if (state !== "playing") return;
  shieldOn = !shieldOn;
  $("shield").setAttribute("aria-pressed", String(shieldOn));
  say(shieldOn ? "Bouclier levé." : "Bouclier baissé.", 1.1);
}
function toggleCamera() {
  camMode = camMode === "fps" ? "third" : "fps";
  $("camera").textContent = "Vue : " + (camMode === "fps" ? "FPS" : "3e pers.");
  $("crosshair").style.opacity = camMode === "fps" ? 1 : 0.45;
}
function guide() {
  let dest = escorted ? station : null,
    label = "POSTE",
    distance = Infinity;
  if (!dest)
    for (const p of people) {
      if (!p.alive || p.role !== "detained") continue;
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < distance) {
        distance = d;
        dest = p;
        label = "ESCORTE";
      }
    }
  const el = $("route");
  el.hidden = !dest || state !== "playing";
  if (!dest) return;
  const x = dest.x - px,
    z = dest.z - pz;
  $("arrow").style.transform = "rotate(" + (Math.atan2(x, -z) + yaw) + "rad)";
  $("distance").textContent =
    label + " · " + Math.round(Math.hypot(x, z)) + " m";
}
function updateHUD() {
  guide();
  $("wave").textContent = String(wave || 1).padStart(2, "0");
  $("safe").textContent = safe;
  $("neutralized").textContent = neutralized;
  $("coins").textContent = coins;
  for (const [id, n] of [
    ["health", health],
    ["energy", energy],
    ["tension", tension],
  ]) {
    $(id).style.width = clamp(n, 0, 100) + "%";
    $(id + "Num").textContent = Math.round(n);
  }
  const n = people.filter((p) => p.role === "hostile").length,
    held = people.filter(
      (p) => p.role === "detained" || p.role === "escort",
    ).length;
  $("objective").textContent = escorted
    ? "Escorte en cours · zone bleue : +100 pièces"
    : intermission > 0
      ? `Nouvelle vague dans ${Math.ceil(intermission)} s`
      : `${n} casseurs · ${held} à escorter au poste`;
}
function process(dt) {
  yaw += (Number(keys.has("j")) - Number(keys.has("l"))) * dt * 2.35;
  pitch = clamp(
    pitch + (Number(keys.has("i")) - Number(keys.has("k"))) * dt * 1.6,
    -0.72,
    0.8,
  );
  let inputX =
      (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
      (keys.has("q") || keys.has("a") || keys.has("arrowleft") ? 1 : 0) +
      moveStick.x,
    inputZ =
      (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
      (keys.has("z") || keys.has("w") || keys.has("arrowup") ? 1 : 0) +
      moveStick.y;
  const l = Math.hypot(inputX, inputZ);
  if (l > 1) {
    inputX /= l;
    inputZ /= l;
  }
  let running =
      (keys.has("shift") || sprintOn) && energy > 4 && !shieldOn && l > 0.1,
    speed = shieldOn ? 2.45 : running ? 6.6 : 4.15;
  if (l > 0.08 && running) energy = Math.max(0, energy - dt * 13);
  else energy = Math.min(100, energy + dt * (l > 0.1 ? 7 : 13));
  const dx = (Math.cos(yaw) * inputX + Math.sin(yaw) * inputZ) * speed * dt,
    dz = (-Math.sin(yaw) * inputX + Math.cos(yaw) * inputZ) * speed * dt;
  let nx = clamp(px + dx, -10.25, 10.25),
    nz = clamp(pz + dz, -55, 50);
  if (!obstacles.some((o) => Math.hypot(nx - o.x, pz - o.z) < o.r)) px = nx;
  if (!obstacles.some((o) => Math.hypot(px - o.x, nz - o.z) < o.r)) pz = nz;
  playerModel.walk = Math.min(l, 1) * speed * 0.6;
  playerModel.root.rotation.y = yaw;
  setPos(playerModel, px, pz);
  animate(playerModel, dt);
  for (const a of allies) {
    a.hitCd = Math.max(0, a.hitCd - dt);
    let target = null,
      d = 5;
    for (const p of people) {
      if (p.role === "hostile" && p.alive) {
        const d2 = Math.hypot(p.x - a.x, p.z - a.z);
        if (d2 < d) {
          target = p;
          d = d2;
        }
      }
    }
    if (target) {
      if (d > 1.3) move(a, target.x, target.z, 1.65, dt);
      else {
        a.walk = 0;
        face(a, target.x, target.z);
        if (!a.hitCd) {
          a.swing = 0.38;
          a.hitCd = 1.5;
          subdue(target, a.x, a.z, false);
        }
      }
    } else move(a, a.homeX, a.homeZ, 1.1, dt);
    animate(a, dt);
  }
  for (const p of people) {
    if (!p.alive) continue;
    p.hitCd = Math.max(0, p.hitCd - dt);
    const d = Math.hypot(p.x - px, p.z - pz);
    if (p.knockTime > 0) {
      const step = Math.min(dt, p.knockTime);
      setPos(
        p,
        clamp(p.x + p.knockX * step, -10, 10),
        clamp(p.z + p.knockZ * step, -57, 53),
      );
      p.knockTime = Math.max(0, p.knockTime - dt);
      p.walk = 0;
    } else if (p.role === "detained") {
      p.walk = 0;
    } else if (p.role === "escort") {
      const dist = Math.hypot(px - p.x, pz - p.z);
      if (dist > 1.45) move(p, px, pz, Math.min(7.5, 2.7 + dist * 0.7), dt);
      else p.walk = 0;
    } else if (p.role === "hostile") {
      if (d < 11) {
        if (d > 1.4) move(p, px, pz, p.speed * 1.7, dt);
        else {
          p.walk = 0;
          face(p, px, pz);
          if (p.hitCd <= 0) {
            p.swing = 0.38;
            p.hitCd = 1.3;
            health = clamp(health - (shieldOn ? 1 : 6), 0, 100);
            tension = clamp(tension + 1.6, 0, 100);
            damage = 1;
            audio("hit");
          }
        }
      } else move(p, p.x * 0.8, Math.min(17, p.z + 6), p.speed * 1.3, dt);
    } else {
      if (p.z > 32) move(p, p.x < 0 ? -9.9 : 9.9, 40, p.speed * 1.35, dt);
      else move(p, p.x < 0 ? -7.7 : 7.7, 37, p.speed * (p.calm ? 1.45 : 1), dt);
      if (Math.abs(p.x) > 8.9 && p.z > 35.5) {
        safe++;
        tension = clamp(tension - 0.8, 0, 100);
        remove(p);
      }
    }
    animate(p, dt);
  }
  deliver();
  // Petite séparation pour éviter que les silhouettes se superposent.
  const active = people.filter((p) => p.alive);
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i],
        b = active[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      if (d < 0.58 && d > 0.001) {
        const k = (0.58 - d) * 0.12;
        setPos(a, clamp(a.x - (dx / d) * k, -10, 10), a.z - (dz / d) * k);
        setPos(b, clamp(b.x + (dx / d) * k, -10, 10), b.z + (dz / d) * k);
      }
    }
  for (let i = people.length - 1; i >= 0; i--)
    if (!people[i].alive) people.splice(i, 1);
  tension = Math.max(0, tension - dt * 0.3);
  if (health <= 0 || tension >= 100) {
    showMenu("lost");
    return;
  }
  if (!people.length) {
    if (mode === "waves" && wave >= 5) {
      showMenu("win");
      return;
    }
    if (intermission === 0) intermission = 4;
    intermission -= dt;
    if (intermission <= 0) {
      intermission = 0;
      newWave();
    }
  }
  if (mode === "free" && people.length < 5) {
    spawnTimer += dt;
    if (spawnTimer > 2) {
      spawnTimer = 0;
      spawn(
        Math.random() < 0.4 ? "hostile" : "civil",
        rand(-7, 7),
        rand(-29, -18),
      );
    }
  }
  swing = Math.max(0, swing - dt);
  currentTarget = nearest();
  $("hint").textContent = currentTarget
    ? currentTarget.role === "hostile"
      ? "CASSEUR · +5 pièces par coup"
      : currentTarget.role === "detained"
        ? "MAÎTRISÉ · E pour escorter"
        : currentTarget.role === "escort"
          ? "ESCORTE · rejoins la zone bleue"
          : "CIVIL PACIFIQUE"
    : " ";
}
function updateCamera(dt) {
  const fp = camMode === "fps";
  const bob =
      state === "playing"
        ? Math.sin(time * 10) * Math.min(0.035, playerModel.walk * 0.01)
        : 0,
    forward = V(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
  if (state === "menu") {
    camera.position.set(6.6, 3.8, 32);
    camera.lookAt(-0.4, 1.9, -12);
    gear.visible = false;
    playerModel.root.visible = false;
  } else {
    const pos = V(px, 1.7 + bob, pz);
    if (fp) {
      camera.position.copy(pos);
      camera.lookAt(pos.clone().add(forward));
    } else {
      const off = V(Math.sin(yaw) * 4.2, 2.1, Math.cos(yaw) * 4.2);
      camera.position.copy(pos.clone().add(off));
      camera.lookAt(pos.clone().add(forward.multiplyScalar(4)));
    }
    gear.visible = fp;
    playerModel.root.visible = !fp;
  }
  const f = swing > 0 ? Math.sin((1 - swing / 0.4) * Math.PI) : 0;
  firstArm.rotation.z = -f * 0.95;
  firstArm.rotation.x = -f * 1.2;
  firstArm.position.set(0.6 - f * 0.16, -0.76 + f * 0.23, -0.94 - f * 0.27);
  firstShield.position.x = shieldOn ? -0.22 : -0.62;
  firstShield.position.y +=
    ((shieldOn ? -0.5 : -1.22) - firstShield.position.y) * Math.min(1, dt * 12);
  firstShield.rotation.z = shieldOn ? 0.05 : -0.16;
}
const mctx = $("map").getContext("2d");
function drawMap() {
  const w = 150,
    h = 150;
  const map = (x, z) => [w / 2 + x * 4, ((z + 63) / 120) * h];
  mctx.clearRect(0, 0, w, h);
  mctx.fillStyle = "#182a31";
  mctx.fillRect(0, 0, w, h);
  mctx.fillStyle = "#52656a";
  mctx.fillRect(w / 2 - 40, 0, 80, h);
  mctx.fillStyle = "#758b86";
  for (const s of [-1, 1]) mctx.fillRect(w / 2 + s * 39 - 4, 0, 8, h);
  mctx.strokeStyle = "#95a3a2aa";
  mctx.setLineDash([4, 5]);
  mctx.beginPath();
  mctx.moveTo(w / 2, 0);
  mctx.lineTo(w / 2, h);
  mctx.stroke();
  mctx.setLineDash([]);
  const [sx, sy] = map(station.x, station.z);
  mctx.fillStyle = "#87c9f8";
  mctx.fillRect(sx - 8, sy - 5, 16, 10);
  mctx.fillStyle = "#17354b";
  mctx.font = "bold 6px system-ui";
  mctx.textAlign = "center";
  mctx.fillText("CRS", sx, sy + 2);
  for (const c of [...people, ...allies]) {
    const [x, y] = map(c.x, c.z);
    mctx.fillStyle =
      c.role === "police"
        ? "#86b4e1"
        : c.role === "hostile"
          ? "#eec179"
          : c.role === "detained"
            ? "#fff1c0"
            : c.role === "escort"
              ? "#75ddff"
              : "#c3d0bb";
    mctx.beginPath();
    mctx.arc(x, y, 2.1, 0, twoPi);
    mctx.fill();
  }
  const [x, y] = map(px, pz);
  mctx.save();
  mctx.translate(x, y);
  mctx.rotate(yaw * -1);
  mctx.fillStyle = "#f6f7ee";
  mctx.beginPath();
  mctx.moveTo(0, -6);
  mctx.lineTo(4, 4);
  mctx.lineTo(-4, 4);
  mctx.closePath();
  mctx.fill();
  mctx.restore();
}
// Contrôles clavier, souris et tactile. La souris peut être glissée sans verrouillage.
function look(dx, dy) {
  const sensitivity = matchMedia("(pointer:coarse)").matches ? 0.007 : 0.0042;
  yaw -= dx * sensitivity;
  pitch = clamp(pitch - dy * sensitivity * 0.9, -0.72, 0.8);
}
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (
    [" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k) &&
    state === "playing"
  )
    e.preventDefault();
  if (!e.repeat) {
    if (k === "escape" || k === "p") {
      pause();
      return;
    }
    if (k === "v") {
      toggleCamera();
      return;
    }
    if (k === "f") {
      toggleShield();
      return;
    }
    if (k === "e") {
      escort();
      return;
    }
    if (k === " ") {
      strike();
      return;
    }
  }
  keys.add(k);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => {
  keys.clear();
  stopJoy();
  activePointer = null;
  sprintOn = false;
  if (state === "playing") showMenu("paused");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") showMenu("paused");
});
canvas.addEventListener("pointerdown", (e) => {
  if (state !== "playing") return;
  if (document.pointerLockElement === canvas) {
    if (e.button === 0) strike();
    return;
  }
  if (activePointer !== null || e.button !== 0) return;
  activePointer = e.pointerId;
  prevX = e.clientX;
  prevY = e.clientY;
  moved = 0;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (document.pointerLockElement === canvas) {
    look(e.movementX, e.movementY);
    return;
  }
  if (activePointer !== e.pointerId) return;
  const x = e.clientX - prevX,
    y = e.clientY - prevY;
  prevX = e.clientX;
  prevY = e.clientY;
  moved += Math.abs(x) + Math.abs(y);
  look(x, y);
});
canvas.addEventListener("pointerup", (e) => {
  if (activePointer !== e.pointerId) return;
  activePointer = null;
  if (moved < 7 && e.pointerType !== "touch") strike();
});
canvas.addEventListener("pointercancel", () => (activePointer = null));
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  toggleShield();
});
const joy = $("joystick"),
  stick = $("stick");
let joyId = null;
function joystick(e) {
  const r = joy.getBoundingClientRect(),
    dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.34),
    dy = (e.clientY - r.top - r.height / 2) / (r.height * 0.34),
    d = Math.max(1, Math.hypot(dx, dy));
  moveStick = { x: dx / d, y: dy / d };
  stick.style.transform = `translate(${moveStick.x * r.width * 0.29}px,${moveStick.y * r.height * 0.29}px)`;
}
joy.addEventListener("pointerdown", (e) => {
  if (joyId !== null) return;
  joyId = e.pointerId;
  joy.setPointerCapture(e.pointerId);
  joystick(e);
});
joy.addEventListener("pointermove", (e) => {
  if (joyId === e.pointerId) joystick(e);
});
function stopJoy() {
  joyId = null;
  moveStick = { x: 0, y: 0 };
  stick.style.transform = "";
}
joy.addEventListener("pointerup", stopJoy);
joy.addEventListener("pointercancel", stopJoy);
joy.addEventListener("lostpointercapture", stopJoy);
$("playWaves").onclick = () => setup("waves");
$("playFree").onclick = () => setup("free");
$("resume").onclick = resume;
$("restart").onclick = () => setup(mode);
$("pause").onclick = pause;
$("strike").onclick = strike;
$("shield").onclick = toggleShield;
$("escort").onclick = escort;
$("camera").onclick = toggleCamera;
$("lock").onclick = () => {
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
    return;
  }
  if (state === "playing" && canvas.requestPointerLock) {
    try {
      const result = canvas.requestPointerLock();
      if (result?.catch)
        result.catch(() =>
          say("Souris libre indisponible : glisse pour regarder."),
        );
    } catch (e) {
      say("Souris libre indisponible : glisse pour regarder.");
    }
  } else say("Lance une partie pour activer la souris libre.");
};
document.addEventListener("pointerlockchange", () => {
  $("lock").setAttribute(
    "aria-pressed",
    String(document.pointerLockElement === canvas),
  );
});
document.addEventListener("pointerlockerror", () =>
  say("Souris libre indisponible : glisse pour regarder."),
);
$("sprint").onclick = () => {
  sprintOn = !sprintOn;
  $("sprint").setAttribute("aria-pressed", String(sprintOn));
};
$("sound").onclick = () => {
  sound = !sound;
  $("sound").setAttribute("aria-pressed", String(sound));
  $("sound").title = sound ? "Couper le son" : "Activer le son";
  audio("ok");
};
function resize() {
  const w = Math.max(1, host.clientWidth),
    h = Math.max(1, host.clientHeight);
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio || 1,
      compat ? 1.2 : 1.55,
      Math.sqrt(1450000 / (w * h)),
    ),
  );
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.85 ? 78 : 70;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();
// Le menu montre une scène peuplée sans lancer de mission automatiquement.
for (let i = 0; i < 14; i++)
  spawn(i % 5 === 0 ? "hostile" : "civil", rand(-8, 8), rand(-25, 10));
for (let i = 0; i < 4; i++) spawn("police", [-5, -2, 2, 5][i], 15);
for (const c of [...people, ...allies]) face(c, 0, 27);
updateCamera(0);
drawMap();
function drawFrame() {
  try {
    renderer.render(scene, camera);
  } catch (e) {
    if (!compat) {
      console.warn("Rendu WebGL interrompu, passage en mode compatible.", e);
      activateCompatibility();
      resize();
      renderer.render(scene, camera);
    } else throw e;
  }
}
drawFrame();
host.dataset.ready = "true";
let hudClock = 0,
  shadowClock = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (state !== "playing" && now - last < 65) return;
  const dt = clamp((now - last) / 1000, 0, 0.12);
  last = now;
  if (document.hidden) return;
  time += dt;
  if (state === "playing") {
    for (let t = dt; t > 0 && state === "playing"; t -= 1 / 60)
      process(Math.min(t, 1 / 60));
  } else if (state === "menu")
    for (const c of [...people, ...allies]) animate(c, dt);
  updateCamera(dt);
  if (toastUntil < time) $("toast").style.opacity = 0;
  damage = Math.max(0, damage - dt * 3);
  $("damage").style.opacity = damage * 0.55;
  if (now - hudClock > 95) {
    updateHUD();
    drawMap();
    hudClock = now;
  }
  ring.scale.setScalar(0.97 + 0.03 * Math.sin(time * 3));
  sun.target.position.set(px, 0, pz);
  sun.position.set(px - 24, 40, pz + 22);
  if (now - shadowClock > 180) {
    renderer.shadowMap.needsUpdate = true;
    shadowClock = now;
  }
  drawFrame();
}
requestAnimationFrame(loop);
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  activateCompatibility();
  resize();
  say("Rendu 3D compatible activé. La partie continue.", 3);
});
$("compatMode").onclick = () => {
  activateCompatibility();
  resize();
  drawFrame();
  say("Rendu 3D compatible activé.", 2);
};

$("playWaves").disabled = $("playFree").disabled = false;
