'use strict';
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(x,b));
function smooth(x) { x=clamp(x); return x*x*(3-2*x); }
function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// Stations run downhill along -Z. The physics and the terrain use the same height field.
const trails=[
  ['Les Alpages','Verte','Facile','#62df8d',720,81,3.05,
    'Prairies, virages relevés et petites tables',
    [[114,3],[321,4],[525,4],[605,4]], [201,425]],
  ['La Sapinière','Bleue','Intermédiaire','#47a8ff',940,146,2.55,
    'Sous-bois, racines et premiers doubles',
    [[105,5],[245,6],[418,6],[559,6],[752,7],[863,6]], [163,323,498,660,806]],
  ['Les Éboulis','Rouge','Difficile','#ff5650',1160,218,2.16,
    'Pierriers, doubles et road gaps jusqu’à 9 m',
    [[88,6],[227,7],[374,8,1],[506,7],[630,8],[782,9,1],[966,8],[1082,8]], [143,282,434,561,697,863,1021]],
  ['La Faille','Noire','Expert','#080b0f',1420,313,1.86,
    'Racines techniques, pierriers et road gaps de 11 m',
    [[92,8],[211,9],[331,10,1],[466,9],[578,9],[720,11,1],[859,9],[981,10],[1123,11,1],[1272,10],[1354,9]],
    [34,148,258,397,515,644,778,903,1035,1179,1221,1315]]
].map(([name,color,level,hex,length,drop,width,info,jumps,tech],id)=>{
  const grade=drop/length, rng=random(id+22);
  const gaps=jumps.map(([s,w,road])=>({s,w,road,label:road?'Road gap':id?'Double':'Table',h:0.66+w*.074}));
  const center=s=>8.1*Math.sin(s/(24-id*2.4)+id*2)+
    (2+id*.53)*Math.sin(s/(11-id*.86)+id)+3.6*Math.sin(s/49);
  const slope=s=>(center(s+.5)-center(s-.5));
  const curve=s=>(slope(s+2)-slope(s-2))*.25;
  const base=s=>-s*grade+.45*Math.sin(s/10)+1.15*Math.sin(s/31)+.09*Math.sin(s/3.3);
  const forest=s=>smooth(.46+Math.sin((s-54+id*57)/(48-id*3))*1.33+.18*Math.cos(s/12));
  function ramp(s,u) {
    for(const g of gaps) {
      const t=s-g.s;
      if(t< -7 || t>g.w+10) continue;
      let y;
      if(t<=0) y=g.h*(1+t/7)**2;
      else if(t>=g.w) y=g.h*(1-smooth((t-g.w)/10));
      else y=g.h-(id?g.h+(g.road?1.85:.55):.11)*Math.min(1,Math.min(t,g.w-t)*1.5);
      return y*(g.road&&t>0&&t<g.w?1:1-smooth((Math.abs(u)-width)/3));
    }
    return 0;
  }
  function ground(s,u=0){
    const a=Math.abs(u), outside=Math.max(0,a-width);
    for(const g of gaps)if(g.road&&s>g.s+.35&&s<g.s+g.w-.35)
      return base(g.s+g.w*.5)-1.44;
    const bank=clamp(-u*curve(s)*12/width)*Math.min(1.38,(a/width)**1.65);
    const hill=.21*Math.sin(.63*u+s*.12)+.36*Math.sin(u*.32-s*.17)+.18*Math.cos(s*.46)+.063*Math.sin(s*1.7+u);
    const rough=.017*Math.sin(s*1.7+u*3)+.014*Math.cos(s*3-u);
    return base(s)+ramp(s,u)+bank+rough+smooth(outside*.6)*(hill+.08*outside*Math.sin(s/42)-.04*outside);
  }
  const hazards=[];
  tech.forEach((start,j)=>{
    for(let i=0;i<3+id;i++){
      const s=start+i*(4.7-id*.35);
      const root=(i+j)%3===0;
      const side=rng()<.5?-1:1;
      const r=root?width*(.36+.29*rng()):.21+.19*rng();
      const u=root?side*(width-r-.18):side*(.14+rng()*(width-.44));
      hazards.push({s,u,r,root});
    }
  });
  return {id,name,color,level,hex,length,drop,width,info,gaps,tech,hazards,grade,center,slope,curve,base,forest,ground};
});

function newRide(track){
  return {track,s:0,u:0,v:4,side:0,y:track.ground(0),vy:0,air:false,steer:0,lean:0,
    kick:0,pop:0,cool:0,time:0,falls:0,cleared:0,top:0,wait:0,message:'',until:0};
}
function signal(b,message,duration=1){
  b.message=message; b.until=b.time+duration;
}
function crash(b,message){
  b.falls++; b.wait=1.1; b.kick=.15;
  signal(b,message+'  ·  +3 s',1.18);
}
// Fixed steps keep steering, takeoffs and contact with small obstacles frame-rate independent.
function step(b,k,dt){
  const t=b.track;
  b.time+=dt;
  if(b.wait>0){
    b.wait-=dt;
    if(b.wait<=0){
      b.time+=3;
      b.s=Math.max(0,b.s-31);
      for(const g of t.gaps) if(b.s>g.s-17&&b.s<g.s+g.w+9)b.s=g.s-24;
      b.cleared=t.gaps.filter(g=>g.s+g.w<b.s).length;
      Object.assign(b,{v:7,side:0,u:0,air:false,y:t.ground(b.s),steer:0,lean:0,kick:0,vy:0,pop:0});
    }
    return;
  }
  const previous=b.s, turn=t.curve(b.s+2), onEdge=Math.abs(b.u)>t.width;
  b.kick*=Math.exp(-dt*12);
  b.cool-=dt;
  b.pop-=dt;
  if(k.jump){
    if(!b.air&&b.cool<=0){
      b.pop=.26;
      if(!t.gaps.some(g=>g.s>=b.s&&g.s-b.s<3.6)){
        b.air=true;b.vy=2.95;b.cool=.55;
      }
    }
    k.jump=false;
  }
  const gradient=(t.base(b.s-1)-t.base(b.s+1))*.5;
  if(!b.air){
    const accel=9.81*gradient+.25+(k.pedal?3.15:0)-(k.brake?9.5:0)-.014*b.v*b.v;
    b.v=clamp(b.v+dt*(accel-(onEdge?6.6:0)),0,22);
  }
  b.top=Math.max(b.top,b.v);
  const dir=Number(!!k.right)-Number(!!k.left);
  b.steer+=(dir-b.steer)*dt*10;
  const drift=turn*b.v*b.v*[.32,.48,.72,.74][t.id];
  const steerPower=Math.min(1,b.v*.23)*(11+t.id*2.7);
  b.side+=dt*((b.steer*steerPower-drift-b.u*[2.2,1.35,.56,.41][t.id])*(b.air?.24:1)-b.side*(b.air?1:4.2));
  b.lean+=(clamp(b.steer*.16+turn*b.v*.32,-.34,.34)-b.lean)*dt*5;
  b.u+=b.side*dt;
  b.s+=b.v*dt/Math.hypot(1,t.slope(b.s));
  if(Math.abs(b.u)>t.width+1.03)return crash(b,'Sortie de piste');
  const ground=t.ground(b.s,b.u);
  for(const g of t.gaps){
    if(previous<g.s&&b.s>=g.s&&!b.air){
      b.air=true;b.vy=Math.min(b.v*.31,2.7+.13*g.w)+(b.pop>0?1.25:0);
      b.y=t.ground(g.s,b.u);b.cool=.5;
    }
    if(t.id&&b.s>g.s+.35&&b.s<g.s+g.w&&b.y<t.base(b.s)+g.h-.38)
      return crash(b,'Trop court ! Pédale');
    if(previous<g.s+g.w&&b.s>=g.s+g.w){
      b.cleared++;signal(b,g.label+'  ·  '+g.w+' m',.85);
    }
  }
  if(b.air){
    b.vy-=9.81*dt;
    b.y+=b.vy*dt+t.base(b.s)-t.base(previous);
    if(b.y<=ground&&b.vy<=0){
      b.kick=Math.min(.17,-b.vy*.023);b.air=false;b.cool=.16;
    }
  }
  if(!b.air)b.y=ground;
  for(const o of t.hazards){
    if(previous<o.s&&b.s>=o.s&&Math.abs(b.u-o.u)<o.r+.1&&b.y-ground<(o.root?.115:o.r*1.25)){
      b.v*=o.root?.84:.64;b.kick=o.root?.12:.2;
      signal(b,o.root?'Racines':'Impact rocheux',.68);
    }
  }
}
