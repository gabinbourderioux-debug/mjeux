"use strict";
// Arclength lookup shared by the physics, the 3D circuit and both maps.
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  mod = (x, n) => ((x % n) + n) % n;
const nodes = [
  [0, 0],
  [0, -105],
  [39, -170],
  [185, -191],
  [251, -130],
  [220, -45],
  [140, -32],
  [116, 19],
  [195, 80],
  [321, 57],
  [384, 97],
  [368, 176],
  [232, 205],
  [60, 180],
  [0, 115],
];
const path = [];
let lengthM = 0;
for (let i = 0; i < nodes.length; i++) {
  for (let j = 0; j < 90; j++) {
    const t = j / 90;
    const [x, z] = [0, 1].map((k) => {
      const [a, b, c, d] = [-1, 0, 1, 2].map(
        (n) => nodes[mod(i + n, nodes.length)][k],
      );
      return (
        b +
        0.5 *
          t *
          (c -
            a +
            t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))
      );
    });
    const prev = path.at(-1);
    if (prev) lengthM += Math.hypot(x - prev.x, z - prev.z);
    path.push({ x, z, s: lengthM });
  }
}
lengthM += Math.hypot(path.at(-1).x, path.at(-1).z);
path.push({ x: 0, z: 0, s: lengthM });
function center(s) {
  s = mod(s, lengthM);
  let i = 0,
    j = path.length - 1;
  while (i + 1 < j) {
    const mid = (i + j) >> 1;
    if (path[mid].s <= s) i = mid;
    else j = mid;
  }
  const a = path[i],
    b = path[j],
    u = (s - a.s) / (b.s - a.s);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}
function at(s, d = 0) {
  const a = center(s - 1),
    b = center(s + 1),
    p = center(s),
    theta = Math.atan2(b.x - a.x, a.z - b.z);
  return { x: p.x + d * Math.cos(theta), z: p.z + d * Math.sin(theta), theta };
}
const turns = Array.from({ length: Math.ceil(lengthM) }, (_, s) => {
  const delta = at(s + 6).theta - at(s - 6).theta;
  return Math.atan2(Math.sin(delta), Math.cos(delta)) / 12;
});
const bend = (s) => turns[Math.floor(mod(s, lengthM))];
const finish = 3 * lengthM,
  paint = ["#1af1fc", "#ff3868", "#ffad2e", "#9974ff"];
function grid() {
  return paint.map((color, i) => ({
    color,
    i,
    s: -18 + 6 * i,
    d: i % 2 ? 2 : -2,
    v: 0,
    dx: 0,
    steer: 0,
    wear: 0,
    brake: false,
    requested: false,
    pit: null,
    stop: 0,
    time: null,
  }));
}
// Difficulty affects racing line, braking point and tolerance for sliding.
const profiles = [
  { look: 8, line: 80, slip: 9, braking: 15 },
  { look: 15, line: 150, slip: 16, braking: 19 },
  { look: 22, line: 240, slip: 23, braking: 20 },
];
// The same corner planner supplies the dashboard and the AI. It only
// suggests a target speed. The shared physics below apply tyre slip.
function advice(c, profile = profiles[1], style = 0) {
  let speedSquared = 71 * 71;
  const lateral = 19 - 7 * c.wear + profile.slip - style * 0.65;
  for (let ahead = 0; ahead <= 126; ahead += 6) {
    const curve = Math.abs(bend(c.s + ahead));
    if (curve < 0.004) continue;
    speedSquared = Math.min(
      speedSquared,
      lateral / curve + 2 * profile.braking * ahead,
    );
  }
  return Math.sqrt(speedSquared);
}
// Identical engine, braking, tyres and lateral grip. Difficulty changes AI inputs only.
function drive(c, cars, keys, level, dt, clock) {
  if (c.time !== null) return;
  const k = bend(c.s),
    traction = 19 - 7 * c.wear;
  let steer = +!!keys.right - +!!keys.left,
    gas = keys.gas,
    brake = keys.brake;
  if (c.i) {
    // Read the approach to each bend. All drivers use full power on clear straights.
    const profile = profiles[level];
    const style = c.i - 2;
    const apex = bend(c.s + profile.look + style * 2);
    let lane = clamp(apex * profile.line - bend(c.s + 45) * 42, -4.6, 4.6);
    let speed = advice(c, profile, style);
    for (const other of cars) {
      if (c === other || other.time !== null || other.pit !== null) continue;
      const dist = mod(other.s - c.s + lengthM / 2, lengthM) - lengthM / 2;
      if (dist > -4 && dist < 22 && Math.abs(other.d - c.d) < 3.1) {
        lane = clamp(
          other.d +
            (other.d > 3 || (other.d > -3 && c.d < other.d) ? -3.8 : 3.8),
          -5.3,
          5.3,
        );
        if (dist > 0 && dist < 9 && Math.abs(other.d - c.d) < 2.1)
          speed = Math.min(speed, other.v * 0.95);
      }
    }
    steer = clamp(
      (lane - c.d) * 0.43 - c.dx * 0.082 + bend(c.s + 6) * c.v * c.v * 0.029,
      -1,
      1,
    );
    gas = c.v < speed;
    brake = c.v > speed + 1.1;
    // Only request service for severe early wear, when two laps remain to recover the time.
    if (c.wear > 0.87 && c.s < lengthM - 86) c.requested = true;
  }
  // Pit lane branches off to the right, with a limiter, timed service and automatic rejoin.
  const line = Math.round(c.s / lengthM) * lengthM;
  if (
    c.requested &&
    c.s - line >= -86 &&
    c.s - line < -80 &&
    line > 0 &&
    line < finish
  ) {
    c.pit = line;
    c.requested = false;
  }
  if (c.pit !== null) {
    const u = c.s - c.pit;
    const lane = clamp(Math.min((u + 86) / 48, (83 - u) / 50), 0, 1) * 11.5;
    c.d += (lane - c.d) * Math.min(1, dt * 6);
    c.dx = 0;
    c.steer = 0;
    c.brake = u < 0 || c.stop > 0;
    if (c.stop > 0) {
      c.stop = c.stop <= dt + 1e-8 ? 0 : c.stop - dt;
      if (!c.stop) c.wear = 0;
    } else {
      c.v = clamp(c.v + dt * (c.v > 17 ? -38 : 9), 0, 71);
      c.s += c.v * dt;
      if (u < 0 && c.s >= c.pit) {
        c.s = c.pit;
        c.stop = 2.5;
        c.v = 0;
      }
      if (u >= 83) c.pit = null;
    }
    return;
  }
  c.steer += (steer - c.steer) * dt * 9;
  c.brake = !!brake;
  const force = k * c.v * c.v,
    slide = Math.max(0, Math.abs(force) - traction);
  const off = Math.abs(c.d) > 6.6;
  c.v = clamp(
    c.v +
      dt *
        ((brake ? -18 : gas ? 11.8 : -1.6) -
          0.00165 * c.v * c.v -
          (off ? Math.min(16, c.v * 0.85) : 0) -
          slide * 0.44),
    0,
    71,
  );
  c.dx +=
    dt *
    ((c.steer * 29 - force * 0.56 - Math.sign(force) * slide * 0.84) *
      Math.min(1, c.v * 0.16) -
      c.dx * 3.1);
  c.d += dt * c.dx;
  if (Math.abs(c.d) > 8.5) {
    c.d = Math.sign(c.d) * 8.5;
    c.dx = 0;
    c.v = Math.max(Math.min(c.v, 14), c.v * 0.87);
  }
  const distance =
    (c.v * dt * (1 - 0.025 * Math.abs(c.steer))) /
    (1 - clamp(k * c.d, -0.14, 0.14));
  c.wear = clamp(
    c.wear + distance * (0.000125 + (off ? 0.0008 : 0) + slide * 0.000022),
    0,
    1,
  );
  c.s += distance;
  if (c.s >= finish) c.time = clock - (dt * (c.s - finish)) / distance;
}
function tick(cars, keys, level, dt, clock) {
  for (const c of cars) drive(c, cars, keys, level, dt, clock);
  for (const a of cars)
    for (const b of cars) {
      if (
        a.i >= b.i ||
        a.time !== null ||
        b.time !== null ||
        a.pit !== null ||
        b.pit !== null
      )
        continue;
      const ds = mod(b.s - a.s + lengthM / 2, lengthM) - lengthM / 2,
        dd = b.d - a.d;
      if (Math.abs(ds) >= 4.45 || Math.abs(dd) >= 2) continue;
      if (Math.abs(ds) > 2.95 && Math.abs(dd) < 1.72) {
        const [back, front] = ds > 0 ? [a, b] : [b, a];
        back.s -= 4.45 - Math.abs(ds);
        back.v = Math.min(front.v, back.v);
      } else {
        const push = (2 - Math.abs(dd)) * 0.5 * (dd < 0 ? -1 : 1);
        a.d -= push;
        b.d += push;
      }
    }
}
function order(cars) {
  return [...cars].sort((a, b) =>
    a.time !== null && b.time !== null ? a.time - b.time : b.s - a.s,
  );
}
