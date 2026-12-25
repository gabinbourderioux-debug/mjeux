// Depuis la racine du dépôt, exécuter node tests/dustline.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('dustline/world.js','utf8')+'\nSierra';
const w = vm.runInNewContext(source,{Math});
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
assert(impact.dents[0]>0 && impact.damage>=15);
assert(!w.repair(impact), 'Réparation en mouvement');
const damaged=w.rescue(impact);
assert.equal(damaged.damage,impact.damage);
const intact=w.carAt(damaged,damaged.yaw);
advance(intact,{gas:true},.5);
advance(damaged,{gas:true},.5);
assert(intact.speed>damaged.speed);
advance(damaged,{hand:true},1);
assert(w.repair(damaged) && damaged.damage===0 && damaged.dents.every(x=>x===0));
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
  assert(Number.isFinite(pilot.y) && pilot.y>=pilot.axle.reduce((s,n)=>s+n,0)/4-.001);
  if (Math.hypot(x-pilot.x,z-pilot.z)<12) {
    console.log(w.sites[next].name,Math.round(i*dt)+' s');
    next++;
  }
}
assert.equal(next,8);
assert(pilot.travel>3000);
console.log('Parcours complet, '+Math.round(pilot.travel)+' m.');

const m=vm.runInNewContext(source,{Math,URLSearchParams,location:{search:'?monde=cimes'}});
assert(m.mountain && m.rivers.length===2);
for(const path of m.roads)for(const [x,z] of path)
  for(const o of m.nearby(x,z))assert(Math.hypot(x-o.x,z-o.z)>o.r+2);
const trunk=m.logs[0];
assert(m.support(trunk.x+trunk.dx/2,trunk.z+trunk.dz/2).log);
assert(!m.support(trunk.x+trunk.dx/2,trunk.z+trunk.dz/2+2).log);
const bridge=m.carAt({x:0,z:387});
assert.equal(bridge.log,4);
assert(bridge.y>m.ground(bridge.x,bridge.z)+.6);
const test=m.carAt();test.low=true;
let oneWheel=false, crossed=false;
for(let i=0;i<120*20;i++){
  m.drive(test,{gas:true},dt);
  if(test.log===1)oneWheel=true;
  if(test.water && test.depth>.3)crossed=true;
}
assert(oneWheel && crossed && test.z<361 && !test.water && test.speed<9);

// Suivre la piste principale à vitesse modérée, sans réapparition.
const truck=m.carAt(),path=m.roads[0],streams=new Set();
let k=0,site=0;
for(let i=0;i<120*360 && site<8;i++){
  let nearest=k,min=Infinity;
  for(let j=k;j<Math.min(k+14,path.length);j++){
    const [x,z]=path[j],d=Math.hypot(x-truck.x,z-truck.z);
    if(d<min){min=d;nearest=j}
  }
  k=nearest;
  const [x,z]=path[Math.min(path.length-1,k+3)];
  const a=Math.atan2(x-truck.x,truck.z-z)-truck.yaw;
  const delta=Math.atan2(Math.sin(a),Math.cos(a));
  m.drive(truck,{gas:truck.speed<(Math.abs(delta)>.74?4:12),left:delta<-.07,right:delta>.07},dt);
  if(truck.depth>.31)streams.add(m.waterAt(truck.x,truck.z));
  const p=m.sites[site];
  if(Math.hypot(p.x-truck.x,p.z-truck.z)<12){
    console.log(p.name,Math.round(i*dt)+' s');
    site++;
  }
}
assert.equal(site,8);
assert.equal(streams.size,2);
assert.equal(truck.damage,0);
console.log('Val des Cimes, '+Math.round(truck.travel)+' m, deux torrents, aucun dégât.');
