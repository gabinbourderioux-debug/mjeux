// Depuis la racine du dépôt, exécuter node tests/dustline.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const w = vm.runInNewContext(fs.readFileSync('dustline/world.js', 'utf8')+'\nSierra');
const dt = 1/120;

function advance(car, keys, seconds) {
  for (let i=0; i<seconds/dt; i++) w.drive(car,keys,dt);
}

assert.equal(w.sites.length,8);
for (const path of w.roads) {
  for (const [x,z] of path) {
    for (const o of w.nearby(x,z))
      assert(Math.hypot(x-o.x,z-o.z)>o.r+2, 'Obstacle au centre de la piste');
  }
}
const car=w.carAt();
advance(car,{gas:true},2);
assert(car.z<w.home.z && car.speed>10);
advance(car,{hand:true},2);
assert.equal(car.speed,0);
advance(car,{back:true},1);
assert(car.speed<0);
const wall=w.obstacles.find(o=>o.kind==='mesa');
const impact=w.carAt({x:wall.x,z:wall.z+wall.r+4});
impact.speed=20;
advance(impact,{},.21);
assert(impact.hit>0 && impact.speed<0);
const water=w.carAt({x:385,z:-57});
advance(water,{gas:true},1);
assert(water.water && water.speed<10);
const recovered=w.rescue(water);
assert(w.onRoad(recovered.x,recovered.z));
assert.equal(recovered.speed,0);
const edge=w.carAt({x:0,z:-743.99});
edge.speed=22;
w.drive(edge,{},dt);
assert(edge.z>=-744 && edge.speed<0);

// Traverse le monde, sans téléportation, uniquement avec les commandes du joueur.
const pilot=w.carAt();
let next=0;
for (let i=0; i<120*300 && next<w.sites.length; i++) {
  const {x,z}=w.sites[next];
  const a=Math.atan2(x-pilot.x,pilot.z-z)-pilot.yaw;
  const delta=Math.atan2(Math.sin(a),Math.cos(a));
  w.drive(pilot,{
    gas:pilot.speed<(Math.abs(delta)>.8?8:28),
    left:delta<-.052, right:delta>.052
  },dt);
  assert(Number.isFinite(pilot.y) && pilot.y>=w.ground(pilot.x,pilot.z)-.001);
  if (Math.hypot(x-pilot.x,z-pilot.z)<12) {
    console.log(w.sites[next].name,Math.round(i*dt)+' s');
    next++;
  }
}
assert.equal(next,8);
assert(pilot.travel>3000);
console.log('Parcours complet, '+Math.round(pilot.travel)+' m.');
