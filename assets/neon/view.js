"use strict";
function drawMap(canvas, cars, full = false) {
  const g = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  g.clearRect(0, 0, w, h);
  if (full) {
    g.fillStyle = "#191932";
    g.fillRect(0, 0, w, h);
  }
  g.save();
  const scale = Math.min(w / 465, h / 465);
  g.translate(w / 2 - 190 * scale, h / 2);
  g.scale(scale, scale);
  if (full) {
    g.fillStyle = "#191932";
    g.fillRect(-280, -250, 900, 500);
  }
  g.beginPath();
  for (const p of path) g.lineTo(p.x, p.z);
  for (const [color, width] of [
    ["#130f29", 29],
    ["#75dcef", 21],
    ["#383957", 17],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  g.fillStyle = "#fff";
  g.fillRect(-10, -2, 25, 4);
  g.strokeStyle = "#ff427b";
  g.lineWidth = 4;
  g.beginPath();
  for (let s = -85; s <= 84; s += 2) {
    const p = at(s, 11.5 * clamp(Math.min((s + 86) / 48, (83 - s) / 50), 0, 1));
    g.lineTo(p.x, p.z);
  }
  g.stroke();
  for (const c of [...cars].reverse()) {
    const p = at(c.s, c.d);
    g.save();
    g.translate(p.x, p.z);
    g.rotate(p.theta);
    g.fillStyle = c.color;
    g.strokeStyle = c.i ? "#181634" : "white";
    g.lineWidth = full ? 1 : 3;
    g.beginPath();
    if (full) {
      g.rect(-3, -6, 6, 12);
    } else {
      g.arc(0, 0, c.i ? 9 : 12, 0, Math.PI * 2);
    }
    g.fill();
    g.stroke();
    if (full) {
      g.fillStyle = "#191930";
      g.fillRect(-2, -3, 4, 3);
    }
    g.restore();
  }
  g.restore();
}
function makeView(canvas) {
  const T = THREE,
    gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) throw Error("WebGL 2");
  const renderer = new T.WebGLRenderer({ canvas, context: gl }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.1, 950);

  const v = (...a) => new T.Vector3(...a);
  scene.fog = new T.Fog(0xc68dab, 40, 325);
  scene.add(new T.HemisphereLight(0xffedff, 0x9588e5, 1.65));
  const sun = new T.DirectionalLight(0xffc489, 2.1);
  sun.position.set(-80, 55, -170);
  scene.add(sun);
  const sky = new T.Mesh(
    new T.SphereGeometry(640, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);float y=max(0.,d.y);
   vec3 color=mix(vec3(1.,.51,.39),vec3(.39,.22,.59),smoothstep(.0,.32,y));
   color=mix(color,vec3(.055,.067,.25),smoothstep(.26,.65,y));
   float r=distance(d,normalize(vec3(.24,.18,-1.)));
   color+=vec3(.62,.42,.18)*exp(-r*8.);
   if(r<.092&&(y>.18||fract(y*99.)>.26))color=vec3(1.,.91,.54);
   gl_FragColor=vec4(color,1.);
  }`,
    }),
  );
  scene.add(sky);
  const flat = (color) => new T.MeshBasicMaterial({ color }),
    mat = (color, shine = 28) =>
      new T.MeshPhongMaterial({ color, shininess: shine, specular: 0x564f68 });
  const pink = flat(0xff417e),
    cyan = flat(0x54faff),
    white = flat(0xfaf2df),
    black = mat(0x10111e),
    asphalt = mat(0x313247, 4);
  const cube = new T.BoxGeometry();
  function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function box(parent, m, x, y, z, w, h, d) {
    const o = mesh(parent, cube, m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function texture(w, h, paint) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    paint(el.getContext("2d"));
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  // Batch repeated scenery by material, keeping only the cars articulated.
  const batches = new Map(),
    tmp = new T.Object3D();
  function block(m, x, y, z, w, h, d, angle = 0) {
    tmp.position.set(x, y, z);
    tmp.rotation.y = -angle;
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m).push(tmp.matrix.clone());
  }
  function rail(m, s, d, y, w, h, l) {
    const p = at(s, d);
    block(m, p.x, y, p.z, w, h, l, p.theta);
  }
  const road = texture(512, 512, (g) => {
    g.fillStyle = "#37384a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 53000; i++) {
      g.fillStyle = i % 2 ? "#ffffff0d" : "#0002";
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    for (const x of [70, 181, 321, 432]) {
      const fade = g.createLinearGradient(x - 38, 0, x + 38, 0);
      fade.addColorStop(0, "#0000");
      fade.addColorStop(0.5, "#0c0a213f");
      fade.addColorStop(1, "#0000");
      g.fillStyle = fade;
      g.fillRect(x - 38, 0, 76, 512);
    }
    g.fillStyle = "#fff6ed";
    for (const x of [0, 506]) g.fillRect(x, 0, 6, 512);
    g.fillStyle = "#dddafa85";
    for (const x of [171, 339]) g.fillRect(x, 0, 3, 111);
  });
  function strip(a, b, y, m, repeat = 1) {
    const pos = [],
      uv = [],
      idx = [],
      count = Math.ceil(lengthM / 2);
    for (let i = 0; i <= count; i++) {
      for (const d of [a, b]) {
        const p = at((i * lengthM) / count, d);
        pos.push(p.x, y, p.z);
        uv.push(+(d === b), (i / count) * repeat);
      }
      const j = i * 2;
      if (i) idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    mesh(scene, geo, m);
  }
  box(scene, mat(0x1b2234), 160, -0.62, 0, 1300, 1, 1300);
  strip(
    -7,
    7,
    0,
    new T.MeshPhongMaterial({ map: road, shininess: 11 }),
    Math.round(lengthM / 14),
  );
  strip(-11, 11, -0.03, asphalt);
  const curb = texture(8, 64, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 8, 64);
    g.fillStyle = "#ff295f";
    g.fillRect(0, 0, 8, 32);
  });
  for (const d of [-1, 1]) {
    strip(
      7.46 * d - 0.43,
      7.46 * d + 0.43,
      0.008,
      new T.MeshBasicMaterial({ map: curb }),
      Math.round(lengthM / 6),
    );
    for (let s = 0; s < lengthM; s += 4) {
      if (d === 1 && Math.min(s, lengthM - s) < 94) continue;
      rail(black, s, d * 10.4, 0.51, 0.5, 1.2, 5.9);
      rail(d === 1 ? cyan : pink, s, d * 10.4, 1.14, 0.55, 0.13, 5.8);
      if (s % 28 === 0) {
        rail(black, s, d * 10.8, 4, 0.16, 8, 0.16);
        rail(white, s, d * 9.4, 8, 3.2, 0.24, 0.5);
        rail(d === 1 ? cyan : pink, s, d * 10.65, 4, 0.23, 5, 0.24);
      }
      if (s % 12 === 0 && d * bend(s) < -0.013) {
        for (const i of [-1, 1]) {
          const p = at(s, d * 9.9);
          const sign = box(scene, white, p.x, 2 + i * 0.33, p.z, 0.23, 1, 0.26);
          sign.rotation.order = "YXZ";
          sign.rotation.y = -p.theta + 0.62 * d;
          sign.rotation.z = -i * d * 0.65;
        }
      }
    }
  }
  for (let s = -84; s <= 84; s += 4) rail(asphalt, s, 12, -0.05, 9, 0.07, 5);
  for (let i = -6; i <= 6; i++) {
    const s = i * 11;
    rail(black, s, 18, 3, 6, 6, 11);
    rail(i % 2 ? pink : cyan, s, 14.95, 4.6, 0.2, 0.3, 11);
    rail(asphalt, s, 14.9, 2, 0.22, 4, 9);
    rail(white, s, 16, 6.1, 10, 0.2, 11);
  }
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 2; j++)
      rail(
        (i + j) % 2 ? white : black,
        j * 0.76,
        i * 0.78 - 6.63,
        0.02,
        0.78,
        0.02,
        0.78,
      );
  function banner(s, label) {
    const p = at(s);
    for (const d of [-9, 9]) rail(black, s, d, 3.3, 0.52, 6.8, 0.58);
    const map = texture(1024, 128, (g) => {
      g.fillStyle = "#110e27";
      g.fillRect(0, 0, 1024, 128);
      g.textAlign = "center";
      g.fillStyle = "#59fafd";
      g.font = "italic 900 79px sans-serif";
      g.fillText(label, 512, 91);
    });
    const o = mesh(
      scene,
      new T.PlaneGeometry(19, 2.4),
      new T.MeshBasicMaterial({ map }),
      p.x,
      6.6,
      p.z,
    );
    o.rotation.y = -p.theta;
    rail(pink, s, 0, 5.36, 19, 0.1, 0.25);
  }
  for (let s = -78; s < 78; s += 5) rail(pink, s, 8.2, 0.013, 0.18, 0.02, 3);
  for (const s of [-3, 3]) rail(cyan, s, 11.5, 0.015, 4, 0.02, 0.24);
  banner(0, "NEON   //   CIRCUIT");
  banner(490, "PORT    AZUR");
  banner(981, "M J E U X");
  const towers = [0x30294b, 0x383256, 0x292445].map((c) => mat(c));
  for (let i = 0; i < 190; i++) {
    const a = i * 2.4,
      r = 280 + ((i * 53) % 160),
      x = 175 + Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 14 + ((i * 37) % 88);
    block(towers[i % 3], x, h / 2, z, 19, h, 18);
    for (let j = 5; j < h; j += 5)
      block(j % 3 ? cyan : pink, x, j, z, 19.1, 0.38, 18.1);
  }
  for (let j = 0; j < 9; j++) {
    rail(asphalt, j * 14 - 60, -19, 4, 9, 8, 14);
    rail(black, j * 14 - 60, -14.5, 6, 0.2, 3.1, 13.8);
    rail(cyan, j * 14 - 60, -14, 8, 0.2, 0.18, 14);
    rail(asphalt, j * 14 - 60, -18, 8.35, 12, 0.54, 14);
  }
  for (const [material, items] of batches) {
    const group = new T.InstancedMesh(cube, material, items.length);
    items.forEach((m, i) => group.setMatrixAt(i, m));
    scene.add(group);
  }

  const dark = mat(0x12192d, 90),
    rim = mat(0x88849a, 70),
    tail = flat(0xff2148),
    shadow = flat(0x18152b);
  function car(color, i) {
    const root = new T.Group(),
      shell = new T.Group(),
      coat = mat(color, 73),
      wheels = [],
      lights = [];
    scene.add(root);
    root.add(shell);
    // Cross sections along the bonnet, wheel arches, glazing and tail.
    function loft(rows, m) {
      const points = [],
        indices = [];
      rows.forEach(([z, w, y, top], n) => {
        const row = [
          [-w, 0.16],
          [-w, y],
          [-0.79 * w, top],
          [0.79 * w, top],
          [w, y],
          [w, 0.16],
        ];
        row.forEach(([x, h], j) => {
          points.push(x, h, z);
          if (n && j) {
            const k = n * 6 + j;
            indices.push(k - 7, k - 6, k, k - 7, k, k - 1);
          }
        });
      });
      for (const a of [0, (rows.length - 1) * 6])
        for (let j = 1; j < 5; j++) indices.push(a, a + j, a + j + 1);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      m.side = T.DoubleSide;
      mesh(shell, geo, m);
    }
    loft(
      [
        [-2.25, 0.84, 0.38, 0.53],
        [-1.63, 0.98, 0.59, 0.78],
        [-0.81, 0.94, 0.69, 0.8],
        [0.45, 0.92, 0.72, 0.77],
        [1.28, 1, 0.71, 0.88],
        [2.12, 0.93, 0.6, 0.77],
      ],
      coat,
    );
    const roof = [1.26, 1.19, 1.38, 1.22][i],
      wing = [1.09, 1.23, 0.93, 1.18][i];
    const stripe = i % 2 ? white : dark;
    for (const d of [-1, 1]) {
      box(shell, stripe, d * 0.14, roof + 0.028, 0.1, 0.18, 0.01, 0.79);
      box(shell, stripe, d * 0.14, 0.83, 1.77, 0.18, 0.015, 0.66).rotation.x =
        0.13;
      box(shell, black, d * 0.94, 0.47, 0.02, 0.045, 0.24, 0.63).rotation.x =
        -0.19;
      box(shell, white, d * 0.967, 0.46, 0.02, 0.02, 0.072, 0.46).rotation.x =
        -0.19;
      if (i === 2)
        box(shell, black, d * 0.67, 0.94, 1.14, 0.11, 0.08, 0.72).rotation.x =
          0.52;
    }
    loft(
      [
        [-1, 0.81, 0.62, 0.75],
        [-0.26, 0.74, 0.91, roof],
        [0.48, 0.73, 0.96, roof],
        [1.6, 0.81, 0.59, 0.76],
      ],
      dark,
    );
    box(shell, coat, 0, roof, 0.1, 1.22, 0.05, 0.79);
    box(shell, black, 0, 0.24, 2.1, 1.87, 0.29, 0.21);
    box(shell, black, 0, 0.56, 2.124, 1.8, 0.22, 0.036);
    box(shell, black, 0, wing, 1.92, 2.02, 0.067, 0.34);
    box(shell, shadow, 0, 0.034, 0, 2.04, 0.02, 4.52);
    box(shell, cyan, 0, 0.46, 2.15, 0.42, 0.072, 0.07);
    for (const d of [-1, 1]) {
      box(
        shell,
        black,
        d * 0.58,
        (wing + 0.73) * 0.5,
        1.92,
        0.06,
        wing - 0.73,
        0.11,
      );
      box(shell, coat, d * 0.995, wing, 1.92, 0.048, 0.22, 0.43);
      box(shell, white, d * 0.62, 0.49, -2.238, 0.41, 0.094, 0.1);
      for (let n = 0; n <= i; n++)
        lights.push(
          box(
            shell,
            tail,
            d * (0.25 + (0.64 * (n + 0.5)) / (i + 1)),
            0.6,
            2.16,
            0.58 / (i + 1),
            0.078,
            0.04,
          ),
        );
      box(shell, coat, d * 0.96, 0.91, -0.6, 0.27, 0.11, 0.14);
      box(shell, black, d * 0.94, 0.18, 0, 0.12, 0.12, 3);
      box(shell, coat, d * 0.685, 1, 0.93, 0.069, 0.078, 1.32).rotation.x =
        0.39;
      for (const z of [-1.4, 1.38]) {
        const wheel = new T.Group();
        wheel.position.set(d * 0.914, 0.358, z);
        root.add(wheel);
        mesh(
          wheel,
          new T.CylinderGeometry(0.358, 0.358, 0.29, 24),
          black,
        ).rotation.z = Math.PI / 2;
        mesh(
          wheel,
          new T.CylinderGeometry(0.258, 0.258, 0.302, 20),
          rim,
        ).rotation.z = Math.PI / 2;
        for (let j = 0; j < 4; j++)
          box(wheel, dark, d * 0.154, 0, 0, 0.02, 0.46, 0.046).rotation.x =
            (j * Math.PI) / 4;
        wheels.push(wheel);
      }
      for (let j = 0; j < 3; j++)
        box(shell, rim, d * (0.24 + j * 0.16), 0.21, 2.214, 0.038, 0.18, 0.1);
    }
    return { root, shell, lights, wheels };
  }
  const models = paint.map(car);
  function draw(cars, view, menu) {
    cars.forEach((c, i) => {
      const { root, shell, lights, wheels } = models[i],
        p = at(c.s, c.d);
      root.position.set(
        p.x,
        c.stop ? 0.12 * Math.min(1, c.stop * 4, (2.5 - c.stop) * 4) : 0,
        p.z,
      );
      root.rotation.y = -p.theta - Math.atan2(c.dx, Math.max(14, c.v));
      shell.rotation.z = c.steer * 0.032;
      shell.rotation.x = c.brake ? -0.026 : 0;
      for (const wheel of wheels) {
        wheel.rotation.order = "YXZ";
        wheel.rotation.x = -c.s / 0.358;
        wheel.rotation.y = wheel.position.z < 0 ? -c.steer * 0.27 : 0;
        wheel.position.x =
          Math.sign(wheel.position.x) *
          (0.914 + (c.stop ? 0.48 * Math.sin((c.stop * Math.PI) / 2.5) : 0));
      }
      for (const light of lights) light.scale.y = c.brake ? 0.16 : 0.078;
      root.visible = c.time === null || !i;
    });
    const c = cars[0],
      portrait = camera.aspect < 1;
    const a = at(
        c.s - (menu ? 6 : view ? 2.54 : portrait ? 9 : 7.6),
        c.d + (menu ? 3.75 : 0),
      ),
      b = at(
        c.s + (menu ? 0 : 14 + c.v * 0.1),
        c.d * (menu ? 1 : 0.8) + (menu && !portrait ? -2.4 : 0),
      );
    camera.position.set(a.x, menu ? 1.64 : view ? 1.57 : 3.26, a.z);
    camera.lookAt(b.x, menu ? 1.1 : view ? 1 : 1.04, b.z);
    camera.fov = (portrait ? 78 : 60) + c.v * 0.145;
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.setPixelRatio(
      Math.min(
        1.6,
        devicePixelRatio,
        Math.sqrt(1800000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
  }
  return { draw, resize };
}
