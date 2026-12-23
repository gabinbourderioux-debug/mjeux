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
    const cars = grid(),
      player = cars[0];
    player.s = lengthM - 110;
    player.v = 60;
    player.wear = 0.87;
    player.requested = true;
    let service = 0;
    for (let i = 1; i <= 22000; i++) {
      tick(cars, { gas: true }, level, 1 / 120, i / 120);
      if (player.stop) service++;
      if (i === 1800) {
        assert.equal(service, 300);
        assert.equal(player.pit, null);
        assert(player.wear < 0.05);
      }
      if (cars.slice(1).every((car) => car.time !== null)) break;
    }
    assert(cars.slice(1).every((car) => car.time > 0));
    const winner = order(cars)[0];
    assert(winner.time < previous);
    previous = winner.time;
    console.log("GT", level, previous.toFixed(2));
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
