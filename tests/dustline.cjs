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

// The driver steers around alternating boulders and crosses the loose stones.
assert.equal(m.climbs.length,2);
for(const r of m.climbs){
  const c=m.carAt(r);c.low=true;
  const interval=r.id===10?16:13,offset=r.id===10?.32:.83;
  for(let t=0;t<120*90 && r.z-c.z<r.length-2;t++){
    const d=r.z-c.z+4,k=Math.round((d-16)/interval);
    const target=r.center(m.clamp(d/r.length,0,1))+offset*(k%2?1:-1)*Math.exp(-((d-16-interval*k)**2)/14);
    const a=Math.atan2(target-c.x,4)-c.yaw;
    m.drive(c,{gas:true,left:a<-.049,right:a>.049},dt);
  }
  assert(Math.hypot(c.x-r.end.x,c.z-r.end.z)<3,r.name);
  assert(c.y-r.bottom>r.top-r.bottom-2);
  assert.equal(c.damage,0);
  console.log(r.name,'+',r.top-r.bottom,'m');
}
const tourSource=fs.readFileSync('dustline/tour.js','utf8')+'\nouting';
const outing=vm.runInNewContext(tourSource,{Sierra:m,Math});
assert.equal(m.bowls.length,3);
for(const p of m.bowls){
  const c=m.carAt({x:p.entry[0],z:p.entry[1]},p.yaw),o=outing(c);
  assert(c.powder>.5&&m.powderAt(p.x,p.z)>.7,p.name);
  o.enterExit();o.pitchCamp();o.ski();
  assert(o.camp&&o.person.skis,p.name);
  assert(c.y<m.ground(c.x,c.z),p.name);
}
const vehicle=m.carAt(),tour=outing(vehicle);
vehicle.speed=7;tour.enterExit();assert.equal(tour.person,null);
vehicle.speed=0;tour.enterExit();assert(tour.person);
tour.ski();assert(!tour.person.skis);
tour.pitchCamp();assert(tour.camp);
const packed=JSON.stringify(tour.camp);
assert.equal(outing(m.carAt(),JSON.parse(packed)).camp.x,tour.camp.x);
assert.equal(outing(m.carAt(),{x:1e6,z:0,yaw:0}).camp,null);
tour.ski();assert(tour.person.skis&&tour.person.skins);
const p=tour.person;
for(let i=0;i<1300;i++)tour.step({gas:true},dt);
assert(p.powder>.65&&tour.ascent>10);
assert.equal(vehicle.x,m.home.x);
assert.equal(vehicle.z,m.home.z);
tour.enterExit();assert.equal(tour.person,p);
// Turn back, remove skins and glide under gravity, without pressing forward.
for(let i=0;i<159;i++)tour.step({right:true},dt);
tour.switchSkins();assert(!p.skins);
const altitude=p.y;
for(let i=0;i<600;i++)tour.step({},dt);
assert(p.speed>6&&p.y<altitude-8);
for(let i=0;i<150;i++)tour.step({hand:true},dt);
assert.equal(p.speed,0);
tour.ski();assert(!p.skis&&p.kit);
tour.returnTo(tour.camp);assert(tour.dist(tour.person,tour.camp)<5);
tour.pitchCamp();assert.equal(tour.camp,null);
tour.returnTo(vehicle);tour.enterExit();assert.equal(tour.person,null);
const desert=vm.runInNewContext(tourSource,{Sierra:w,Math})(w.carAt());
desert.enterExit();desert.pitchCamp();desert.ski();
assert(desert.camp&&!desert.person.skis);
console.log('Bivouac, trois combes, montée en peaux, descente, freinage et retour au volant validés.');
