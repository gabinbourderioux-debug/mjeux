// Exécuter avec node tests/mjeux-3d.cjs à la racine du dépôt.
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const assert = require("node:assert/strict");
function test(file, body) {
  runInNewContext(
    readFileSync(file, "utf8") + "\n(" + body.toString() + ")()",
    { console, assert, Math },
  );
}
test("assets/neon/physics.js", () => {
  let previous = Infinity;
  for (let level = 0; level < 3; level++) {
    // Le joueur témoin garde les gaz et corrige sa direction au clavier à 20 Hz.
    const cars = grid(),
      player = cars[0],
      peaks = [0, 0, 0, 0],
      sprint = [],
      splits = cars.map(() => []);
    let keys = {};
    for (let i = 1; i < 18000; i++) {
      if (i % 6 === 1) {
        const aim =
          bend(player.s + 7) * player.v ** 2 * 0.029 -
          player.d * 0.36 -
          player.dx * 0.082;
        keys = { gas: true, right: aim > 0.16, left: aim < -0.16 };
      }
      tick(cars, keys, level, 1 / 120, i / 120);
      cars.forEach((c, j) => {
        if (!sprint[j] && c.v * 3.6 >= 100) sprint[j] = i / 120;
        peaks[j] = Math.max(peaks[j], c.v * 3.6);
        if (c.s >= lengthM * (splits[j].length + 1)) splits[j].push(i / 120);
      });
      if (cars.every((c) => c.time !== null)) break;
    }
    const laps = splits.map((row) => row.map((n, j) => n - (row[j - 1] || 0)));
    cars.forEach((c, j) => {
      assert.equal(laps[j].length, 3);
      assert(Math.abs(sprint[j] - sprint[0]) < 0.15);
      assert(Math.abs(peaks[j] - peaks[0]) < 12);
      assert(Math.abs(c.time / player.time - 1) < [0.14, 0.07, 0.04][level]);
      console.log(
        level,
        j,
        "0–100",
        sprint[j].toFixed(2),
        "pointe",
        peaks[j].toFixed(1),
        "tours",
        laps[j].map((n) => n.toFixed(2)),
      );
    });
    const winner = Math.min(...cars.slice(1).map((c) => c.time));
    assert(winner < previous);
    previous = winner;
    // Même voie, limiteur, durée d'arrêt et pneus neufs pour chaque voiture.
    for (const c of grid()) {
      c.s = lengthM - 110;
      c.v = 60;
      c.wear = 0.87;
      c.requested = true;
      let service = 0;
      for (let i = 1; i <= 1800; i++) {
        drive(c, [c], { gas: true }, level, 1 / 120, i / 120);
        if (c.stop) {
          service++;
          assert.equal(c.v, 0);
        }
      }
      assert.equal(service, 300);
      assert.equal(c.pit, null);
      assert(c.wear < 0.05);
      assert(c.s > lengthM + 83);
    }
  }
});
test("vtt/trails.js", () => {
  for (const t of trails) {
    const b = newRide(t),
      keys = { pedal: true };
    let reset = false;
    for (let i = 0; i < 18000 && b.s < t.length; i++) {
      const assisted = t.modules.some(
        (m) =>
          ["log", "bridge"].includes(m.type) && m.s - 12 < b.s && m.end > b.s,
      );
      const turn =
        t.curve(b.s + 2) *
          b.v *
          b.v *
          [0.25, 0.36, 0.53, 0.6][t.rank] *
          (assisted ? 0.19 : 1) -
        5 * b.u -
        2 * b.side;
      keys.left = turn < -1;
      keys.right = turn > 1;
      keys.jump = t.gaps.some((g) => g.s - b.s < 0.7 && g.s > b.s);
      step(b, keys, 1 / 120);
      if (!reset && b.check === 1 && b.s > t.gates[0] + 5) {
        reset = true;
        const time = b.time;
        crash(b, "Test");
        while (b.wait > 0) step(b, keys, 1 / 120);
        assert.equal(b.s, t.gates[0]);
        assert(b.time >= time + 3);
      }
    }
    assert(reset && b.s >= t.length, t.name);
    assert.equal(b.check, t.gates.length);
    assert.equal(b.cleared, t.gaps.length);
    console.log(t.name, b.check, "contrôles", b.cleared, "sauts");
  }
});
