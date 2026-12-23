"use strict";
const $ = (id) => document.getElementById(id);
let canvas = $("track"),
  world,
  cars = grid(),
  level = 1,
  keys = {},
  clock = 0,
  mode = "menu",
  last = 0,
  lag = 0,
  view = 0,
  sound = false,
  audio,
  engine,
  gain;
function fallback() {
  world = null;
  const other = canvas.cloneNode();
  canvas.replaceWith(other);
  canvas = other;
  $("mode").textContent = "Compatible";
  $("view").hidden = true;
  resize();
}
function resize() {
  if (world) world.resize();
  else {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  draw();
}
function draw() {
  if (world) world.draw(cars, view, mode === "menu");
  else drawMap(canvas, cars, true);
  if (world && !$("hud").hidden) drawMap($("map"), cars);
}
try {
  if (location.search.includes("compat=1")) throw Error();
  world = makeView(canvas);
  $("mode").textContent = "GT 3D";
  resize();
  canvas.addEventListener("webglcontextlost", fallback);
} catch {
  fallback();
}
addEventListener("resize", resize);
const fmt = (t) => new Date(Math.round(t * 1000)).toISOString().slice(14, 22);
function record(time) {
  try {
    const key = "neonPortAzur3",
      best = Math.min(+localStorage.getItem(key) || Infinity, time || Infinity);
    if (isFinite(best)) {
      localStorage.setItem(key, best);
      $("best").textContent = "Record   " + fmt(best);
    }
  } catch {}
}
record();
function begin() {
  cars = grid();
  keys = {};
  clock = -3;
  lag = 0;
  run();
}
function run() {
  mode = "race";
  $("overlay").hidden = true;
  $("hud").hidden = false;
  $("map").hidden = !world;
  $("pause").textContent = "Pause";
  last = performance.now();
  hud();
  draw();
}
function panel(done) {
  mode = done ? "end" : "pause";
  keys = {};
  mix();
  $("hud").hidden = true;
  $("overlay").hidden = false;
  $("message").textContent = done ? "Arrivée !" : "Pause";
  $("details").textContent = done
    ? $("place").textContent + "  ·  " + fmt(cars[0].time)
    : "Course suspendue · " + fmt(Math.max(0, clock));
  $("start").textContent = done ? "Rejouer" : "Reprendre";
  $("levels").hidden = !done;
  $("restart").hidden = done;
  $("pause").textContent = done ? "Pause" : "Reprendre";
  if (done) record(cars[0].time);
}
function pause() {
  if (mode === "race") panel(false);
  else if (mode === "pause") run();
}
function hud() {
  const p = cars[0],
    place = order(cars).indexOf(p) + 1,
    dist = Math.max(lengthM, Math.ceil((p.s + 80) / lengthM) * lengthM) - p.s;
  $("place").textContent = place + (place === 1 ? "er" : "e") + " / 4";
  $("lap").textContent =
    "TOUR " + clamp(1 + Math.floor(p.s / lengthM), 1, 3) + " / 3";
  $("speed").textContent = Math.round(p.v * 3.6);
  $("time").textContent = fmt(Math.max(0, clock));
  $("grip").value = (1 - p.wear) * 100;
  $("lights").textContent =
    clock < 0 ? Math.ceil(-clock) : clock < 0.8 ? "GO" : "";
  $("pit").classList.toggle("active", p.requested);
  $("pit").disabled = p.pit !== null || p.s > 2 * lengthM - 80;
  $("pit").textContent = p.requested ? "Annuler · P" : "Stand · P";
  const k = bend(p.s + Math.max(14, p.v * 1.35));
  $("guide").textContent = p.stop
    ? "Pneus neufs dans " + p.stop.toFixed(1) + " s"
    : p.pit !== null
      ? "Voie des stands · Auto"
      : p.requested && dist < 310
        ? "Stand dans " + Math.ceil(dist) + " m"
        : Math.abs(p.d) > 6.6
          ? "Hors piste !"
          : p.v > advice(p) + 1
            ? "FREINE  ·  " + Math.round(advice(p) * 3.6) + " km/h"
            : Math.abs(k) > 0.008
              ? k > 0
                ? "Virage →"
                : "← Virage"
              : "";
}
function mix() {
  if (!engine) return;
  engine.frequency.setTargetAtTime(
    45 + (cars[0].v % 18) * 5 + cars[0].v * 0.7,
    audio.currentTime,
    0.065,
  );
  gain.gain.setTargetAtTime(
    sound && mode === "race" ? 0.018 : 0,
    audio.currentTime,
    0.03,
  );
}
$("sound").onclick = () => {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    engine = audio.createOscillator();
    gain = audio.createGain();
    engine.type = "triangle";
    gain.gain.value = 0;
    engine.connect(gain).connect(audio.destination);
    engine.start();
  }
  sound = !sound;
  mix();
  $("sound").textContent = sound ? "Son ON" : "Son OFF";
};
$("start").onclick = () => (mode === "pause" ? run() : begin());
$("pause").onclick = pause;
$("restart").onclick = begin;
$("pit").onclick = () => {
  const p = cars[0];
  if (mode === "race") p.requested = !p.requested;
};
$("view").onclick = () => {
  view = 1 - view;
  draw();
};
document.querySelectorAll("[data-level]").forEach(
  (b) =>
    (b.onclick = () => {
      level = +b.dataset.level;
      document
        .querySelectorAll("[data-level]")
        .forEach((el) => el.classList.toggle("active", el === b));
    }),
);
const controls = {
  arrowup: "gas",
  w: "gas",
  z: "gas",
  arrowdown: "brake",
  s: "brake",
  arrowleft: "left",
  a: "left",
  q: "left",
  arrowright: "right",
  d: "right",
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const key = e.key.toLowerCase(),
    a = controls[key];
  if (a) {
    e.preventDefault();
    keys[a] = true;
  } else if (!e.repeat) {
    if (key === "r") begin();
    if (key === "escape") pause();
    if (key === "p") $("pit").click();
    if (key === "v") $("view").click();
  }
});
addEventListener("keyup", (e) => (keys[controls[e.key.toLowerCase()]] = false));
addEventListener("blur", () => {
  keys = {};
  if (mode === "race") pause();
});
for (const button of document.querySelectorAll("[data-key]")) {
  const key = button.dataset.key;
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    keys[key] = true;
    button.classList.add("down");
  };
  button.onlostpointercapture = () => {
    keys[key] = false;
    button.classList.remove("down");
  };
  button.oncontextmenu = (e) => e.preventDefault();
}
function frame(now) {
  if (mode === "race") {
    const dt = 1 / 120;
    lag += clamp((now - last) / 1000, 0, 0.2);
    last = now;
    while (lag >= dt && cars[0].time === null) {
      clock += dt;
      lag -= dt;
      if (clock >= 0) tick(cars, keys, level, dt, clock);
    }
    draw();
    hud();
    mix();
    if (cars[0].time !== null) panel(true);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

$("start").textContent = "Lancer la course   ➜";
$("start").disabled = false;
