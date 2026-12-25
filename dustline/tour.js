'use strict';
// Walking, preparing camp and touring all share the same world coordinates.
function outing(vehicle,savedCamp=null){
  const {ground,support,nearby,waterAt,powderAt,mountain,clamp,smooth}=Sierra;
  const {hypot,abs,cos,sin,atan2,exp}=Math;
  const trip={car:vehicle,person:null,camp:null,ascent:0,metres:0};
  const dist=(a,b)=>a&&b?hypot(a.x-b.x,a.z-b.z):Infinity;
  function free(x,z,r){
    return Math.max(abs(x),abs(z))<742-r&&ground(x,z)>waterAt(x,z)+.1&&
      !nearby(x,z).some(o=>hypot(x-o.x,z-o.z)<o.r+r);
  }
  function flat(x,z){
    if(!free(x,z,2.38))return false;
    const h=ground(x,z);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,u=x+2*cos(a),v=z+2*sin(a);
      if(abs(ground(u,v)-h)>.78||waterAt(u,v)>=ground(u,v)||support(u,v).log)return false;
    }
    return true;
  }
  function gradient(x,z,yaw){
    const f=sin(yaw),g=cos(yaw);
    const dx=(ground(x+.85,z)-ground(x-.85,z))/1.7;
    const dz=(ground(x,z+.85)-ground(x,z-.85))/1.7;
    return {pitch:dx*f-dz*g,bank:dx*g+dz*f};
  }
  function tent(x,z,yaw){
    const {pitch,bank}=gradient(x,z,yaw);
    return {x,z,yaw,y:ground(x,z),roll:Math.atan(bank),pitch:Math.atan(pitch),name:'Bivouac',id:51,r:1.55,height:1.7};
  }
  if(savedCamp&&[savedCamp.x,savedCamp.z,savedCamp.yaw].every(Number.isFinite)
    &&flat(savedCamp.x,savedCamp.z))trip.camp=tent(savedCamp.x,savedCamp.z,savedCamp.yaw);

  function walker(x,z,yaw){
    return {x,z,yaw,y:ground(x,z),pitch:0,roll:0,turn:0,side:0,speed:0,phase:0,travel:0,
      skis:false,kit:false,skins:true,powder:powderAt(x,z),road:Sierra.onRoad(x,z),moving:0};
  }
  function placeNear(point,angle){
    for(const r of [3.8,2.7,4.7])for(let i=0;i<16;i++){
      const a=angle+(i%2?1:-1)*Math.ceil(i*.5)*Math.PI/8;
      const x=point.x+r*sin(a),z=point.z-r*cos(a);
      if(free(x,z,.44)&&dist({x,z},trip.camp)>2.25&&dist({x,z},trip.car)>2.4)return walker(x,z,a);
    }
    return null;
  }
  function enterExit(){
    const c=trip.car,p=trip.person;
    if(p){
      if(dist(p,c)>5.2)return 'Approche-toi du 4×4 ou utilise R';
      trip.person=null;return 'Au volant';
    }
    if(abs(c.speed)>.6||abs(c.side)>.65||c.air)return 'Arrête le 4×4 pour sortir';
    if(c.water)return 'Gare-toi sur la rive';
    const out=placeNear(c,c.yaw-Math.PI/2);
    if(!out)return 'Gare-toi dans un endroit dégagé';
    c.speed=c.side=c.vy=c.steer=0;c.hit=0;
    trip.person=out;
    return trip.camp?'À pied':'C · Installer le bivouac';
  }
  function pitchCamp(){
    const p=trip.person;
    if(!p)return 'Descends du 4×4 pour camper';
    if(p.skis)return 'Déchausse tes skis avec K';
    if(trip.camp){
      if(dist(p,trip.camp)>7)return 'Rejoins le bivouac pour le démonter';
      trip.camp=null;p.kit=false;
      return 'Bivouac rangé';
    }
    for(const r of [4,5.4,6.6,3.35,4.7,6])for(const offset of [.72,-.72,1.15,-1.15,0,1.58,-1.58,2.15,-2.15,Math.PI,.38,-.38,1.87,-1.87,2.62,-2.62]){
      const a=p.yaw+offset,x=p.x+r*sin(a),z=p.z-r*cos(a);
      if(dist({x,z},trip.car)<4.5||!flat(x,z))continue;
      trip.camp=tent(x,z,a);
      p.speed=0;
      return mountain?'Bivouac installé · K pour chausser':'Bivouac installé';
    }
    return 'Cherche un replat dégagé';
  }
  function ski(){
    const p=trip.person;
    if(!p||!mountain)return 'Ski disponible en montagne à pied';
    if(!p.kit&&dist(p,trip.camp)>7)return trip.camp?'Rejoins le bivouac pour prendre tes skis':'Installe ton bivouac avec C';
    if(abs(p.speed)>3.2)return 'Freine pour déchausser';
    p.kit=true;p.skis=!p.skis;p.skins=true;
    p.speed=p.side=0;
    return p.skis?'Peaux de phoque · E pour descendre':'Skis sur le sac';
  }
  function switchSkins(){
    const p=trip.person;
    if(!p?.skis)return '';
    p.skins=!p.skins;p.side=0;
    if(p.skins)p.speed=clamp(p.speed,-1,3.3);
    return p.skins?'Peaux · Montée':'Descente · Espace pour freiner';
  }
  function returnTo(point){
    if(!trip.person||!point)return '';
    const out=placeNear(point,point===trip.car?point.yaw-Math.PI/2:point.yaw+Math.PI);
    if(!out)return 'Accès obstrué';
    out.kit=trip.person.kit;
    out.yaw+=Math.PI;
    trip.person=out;
    return point===trip.car?'Retour au 4×4 · F pour monter':'Retour au bivouac';
  }
  function step(keys,dt){
    const p=trip.person;
    if(!p)return;
    const downhill=p.skis&&!p.skins;
    const steer=Number(!!keys.right)-Number(!!keys.left);
    const push=Number(!!keys.gas)-Number(!!keys.back);
    p.turn+=(steer-p.turn)*(1-exp(-11*dt));
    const rate=downhill?clamp(2.42-abs(p.speed)*.079,.64,2.42):2.37;
    p.yaw+=p.turn*rate*dt;
    const {pitch,bank}=gradient(p.x,p.z,p.yaw);
    const f=sin(p.yaw),g=cos(p.yaw);
    if(downhill){
      const brake=keys.hand||keys.back;
      const glide=-9.81*pitch/Math.sqrt(1+pitch*pitch+bank*bank);
      const resistance=.25+.64*p.powder+.011*p.speed**2+.048*abs(p.turn)*p.speed;
      p.speed=clamp(p.speed+dt*(glide+(keys.gas?3.5:0)-resistance-(brake?16:0)),0,24);
      const slip=brake||p.speed<.4?0:clamp(-bank*2.7-p.turn*p.speed*.22,-4,4);
      p.side+=(slip-p.side)*(1-exp(-dt*(brake?18:5)));
    }else{
      const gait=p.skis?4.05:3.52;
      const drag=p.skis?1-.19*p.powder:1-.63*p.powder;
      const top=gait*drag/(1+Math.max(0,pitch*Math.sign(push))*(p.skis?1.12:1.75));
      p.speed+=((keys.hand?0:push*top*(push<0?.65:1))-p.speed)*(1-exp(-dt*8));
      p.side=0;
    }
    const ox=p.x,oz=p.z;
    let x=clamp(ox+dt*(f*p.speed+g*p.side),-743,743);
    let z=clamp(oz+dt*(-g*p.speed+f*p.side),-743,743);
    function deflect(o,r){
      const dx=x-o.x,dz=z-o.z,len=hypot(dx,dz);
      if(len>=r)return;
      x=o.x+dx*r/(len||1);z=o.z+dz*r/(len||1);
      if(downhill&&p.speed>3)p.speed*=.19;
    }
    for(const o of nearby(x,z))deflect(o,o.r+.36);
    deflect(trip.car,2.03);
    if(trip.camp)deflect(trip.camp,1.97);
    // Keep feet on the banks, even when approaching a ford downhill.
    if(ground(x,z)<waterAt(x,z)+.035){x=ox;z=oz;p.speed=p.side=0}
    p.x=x;p.z=z;
    const moved=hypot(x-ox,z-oz);
    const depth=powderAt(x,z),height=support(x,z).h;
    p.powder=depth;p.road=Sierra.onRoad(x,z);
    const snowSink=depth*(p.skis?.025:.29);
    p.y=height-snowSink;
    p.pitch+= (Math.atan(clamp(pitch,-1.28,1.28))-p.pitch)*(1-exp(-dt*17));
    p.roll+= (Math.atan(clamp(bank,-1.04,1.04))-p.roll)*(1-exp(-dt*17));
    p.phase+=moved*(p.skis?2.36:4.15);
    p.moving+=(smooth(0,1.25,moved/dt)-p.moving)*(1-exp(-dt*10));
    p.travel+=moved;trip.metres+=moved;
    if(p.skis)trip.ascent+=Math.max(0,ground(x,z)-ground(ox,oz));
  }
  return Object.assign(trip,{dist,enterExit,pitchCamp,ski,switchSkins,returnTo,step});
}
