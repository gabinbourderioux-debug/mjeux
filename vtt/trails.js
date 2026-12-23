'use strict';
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(x,b));
function smooth(x) { x=clamp(x); return x*x*(3-2*x); }
function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// Stations run downhill along -Z. The physics and the terrain use the same height field.
const liftStart=-12, liftEnd=39, cableX=20, lane=2.3;
const trails=[
  ['Les Alpages',0,720,81,2.25,'Prairies, virages relevés et petites tables',
    [[114,3],[321,4],[525,4],[605,4]], [],[],[],[]],
  ['La Sapinière',1,940,146,1.91,'Sous-bois, doubles et premier mur relevé',
    [[105,5],[245,6],[418,6],[559,6],[752,7],[863,6]], [163,498],[],[330],[]],
  ['Les Éboulis',2,1160,218,1.62,'Skinny, doubles et road gaps jusqu’à 9 m',
    [[88,6],[227,7],[374,8,1],[506,7],[630,8],[782,9,1],[966,8],[1082,8]],
    [143,434,697,1021],[303],[566,878],[]],
  ['La Faille',3,1420,313,1.42,'Canadienne, murs et road gaps de 11 m',
    [[92,8],[211,9],[331,10,1],[466,9],[578,9,2],[720,11,1],[859,9],[981,10],[1123,11,1],[1272,10],[1354,9]],
    [148,397,644,903,1179],[267,1045],[517,781],[]],
  ['La Traverse',2,1320,336,1.52,'Troncs, canadiennes et grande pente finale',
    [[108,7],[325,8,2],[473,8],[640,9,1],[855,8,2],[1036,8]],
    [267,540,929],[63,738],[202,411,984],[[145,29],[578,31],[787,31],[1100,36]]],
  ['Le Couloir',3,1600,482,1.31,'Dalles, murs relevés et final très raide',
    [[137,8,2],[294,9],[509,10,1],[694,9,2],[893,10],[1055,11,1],[1265,10,2]],
    [221,390,627,970,1170],[61,443,817],[183,582,757,1120,1331],
    [[89,26],[335,32],[544,21],[936,25],[1205,29],[1379,31],[1486,23]]]
].map(([name,rank,length,drop,width,info,jumps,tech,logs,walls,rough],id)=>{
  const [color,level,hex]=[['Verte','Facile','#62df8d'],['Bleue','Intermédiaire','#47a8ff'],
    ['Rouge','Difficile','#ff5650'],['Noire','Expert','#080b0f']][rank];
  const grade=drop/length, rng=random(id+22),special=id>=4;
  const gaps=jumps.map(([s,w,kind])=>({s,w,road:kind===1,canadian:kind===2,
    label:kind===2?'Canadienne':kind===1?'Road gap':rank?'Double':'Table',h:kind===2?2.45:.66+w*.074}));
  const chute=special?length-(rank===3?205:170):length;
  const extra=special?(rank===3?58:39):0;
  const line=s=>8.1*Math.sin(s/(24-rank*2.4)+id*2)+
    (2+rank*.53)*Math.sin(s/(11-rank*.86)+id)+3.6*Math.sin(s/49);
  function center(s){
    const upper=smooth((s-7)/56);
    const lower=smooth((s-length+(special?157:57))/(special?148:55));
    const a=8+(line(s)-8)*upper;
    return a+(cableX-lane-a)*lower;
  }
  const slope=s=>center(s+.5)-center(s-.5);
  const curve=s=>(slope(s+2)-slope(s-2))*.25;
  function base(s){
    if(s<=0)return 0;
    if(s>=length)return -drop;
    const wave=.45*Math.sin(s/10)+1.15*Math.sin(s/31)+.09*Math.sin(s/3.3);
    return -s*(drop-extra)/length-extra*smooth((s-chute)/(length-chute-22))
      +wave*smooth(s/18)*smooth((length-s)/33);
  }
  const incline=s=>(base(s-4)-base(s+4))/8;
  const forest=s=>smooth(.46+Math.sin((s-54+id*57)/(48-rank*3))*1.33+.18*Math.cos(s/12))
    *smooth((s-4)/18)*smooth((length-33-s)/(special?140:32));
  const modules=logs.map(s=>({s:s-10,end:s+10,type:'log',label:'Skinny',half:rank===3?.39:.49}));
  for(const near of walls){
    let mid=near;
    for(let i=near-9;i<=near+9;i++)if(Math.abs(curve(i))>Math.abs(curve(mid)))mid=i;
    const side=curve(mid)>0?-1:1;
    modules.push({s:mid-12,end:mid+12,type:'wall',side,label:'Mur relevé'});
  }
  for(const [s,n] of rough)modules.push({s,end:s+n,type:'slabs',label:'Cassant'});
  for(const g of gaps)if(g.canadian)
    modules.push({s:g.s-19,end:g.s,type:'bridge',label:'Canadienne',half:width*.86});
  modules.push({s:-12,end:9,type:'start',half:width+1,label:'Départ'});
  modules.sort((a,b)=>a.s-b.s);
  const moduleAt=s=>modules.find(m=>s>=m.s&&s<=m.end);
  function ramp(s,u){
    for(const g of gaps){
      const t=s-g.s;
      if(t< -7 || t>g.w+10)continue;
      let y;
      if(g.canadian){
        if(t<=0)return 0;
        y=t<g.w?-1.15*smooth(t/1.5)*smooth((g.w-t)/1.2):0;
      }else if(t<=0)y=g.h*(1+t/7)**2;
      else if(t>=g.w)y=g.h*(1-smooth((t-g.w)/10));
      else y=g.h-(rank?g.h+(g.road?1.85:.55):.11)*Math.min(1,Math.min(t,g.w-t)*1.5);
      return y*(g.road&&t>0&&t<g.w?1:1-smooth((Math.abs(u)-width)/3));
    }
    return 0;
  }
  // Deck and terrain are separate so a rider can drop off the narrow line.
  function ground(s,u=0){
    const a=Math.abs(u),outside=Math.max(0,a-width);
    if(s<=0||s>=length)return base(s);
    for(const g of gaps)if(g.road&&s>g.s+.35&&s<g.s+g.w-.35)
      return base(g.s+g.w*.5)-1.44;
    const m=moduleAt(s);
    const bank=clamp(-u*curve(s)*12/width)*Math.min(1.38,(a/width)**1.65);
    const hill=.21*Math.sin(.63*u+s*.12)+.36*Math.sin(u*.32-s*.17)+.18*Math.cos(s*.46)+.063*Math.sin(s*1.7+u);
    const scale=smooth((length-s)/14)*smooth(s/13);
    const noise=.017*Math.sin(s*1.7+u*3)+.014*Math.cos(s*3-u);
    let bump=0;
    if(m?.type==='slabs'){
      const d=s-m.s;
      const q=d/2.7+.08*Math.sin(3*u+d);
      bump=(.11*Math.sin(4.5*d+1.5*u)+.27*(q-Math.floor(q)-.5))
        *smooth(d/2)*smooth((m.end-s)/2)*(1-smooth(outside));
    }
    return base(s)+ramp(s,u)+bump+scale*(bank+noise+smooth(outside*.6)*(hill+.08*outside*Math.sin(s/42)-.04*outside));
  }
  function deck(m,s,u){
    const d=s-m.s,left=m.end-s;
    if(m.type==='start')return base(s)+.05+1.38*smooth(left/9);
    if(m.type==='log')return base(s)+.04+.87*smooth(d/4)*smooth(left/4);
    if(m.type==='bridge')return base(s)+.06+1.93*smooth(d/15)+.46*smooth((d-16)/4);
    if(m.type==='wall'){
      const f=clamp((m.side*u/width+.28)/1.34);
      return ground(s,u)+.055+1.45*f*f*smooth(d/6)*smooth(left/6);
    }
    return ground(s,u);
  }
  function onDeck(m,u){
    return m&&(m.type==='wall'?m.side*u>=-.28*width&&m.side*u<=1.06*width:Math.abs(u)<=m.half);
  }
  function surface(s,u=0){
    const m=moduleAt(s);
    return onDeck(m,u)?deck(m,s,u):ground(s,u);
  }
  const hazards=[];
  tech.forEach((start,j)=>{
    for(let i=0;i<2+(rank===3?1:0);i++){
      const s=start+i*5,root=(i+j)%3===0;
      const side=rng()<.5?-1:1;
      const r=root?width*(.23+.14*rng()):.17+.12*rng();
      const u=side*(width-r-.08-rng()*.16);
      hazards.push({s,u,r,root});
    }
  });
  // Checkpoints are on clear ground, outside features and their approach zones.
  const gates=[];
  for(let target=110;target<length-52;target+=110){
    let best=null,score=Infinity;
    for(let s=target-42;s<=Math.min(length-40,target+42);s++){
      if(s-(gates.at(-1)||0)<55||modules.some(m=>s>m.s-10&&s<m.end+6)
        ||gaps.some(g=>s>g.s-30&&s<g.s+g.w+13)||hazards.some(o=>Math.abs(s-o.s)<4))continue;
      const weight=Math.abs(target-s)+Math.abs(curve(s))*450;
      if(weight<score){score=weight;best=s}
    }
    if(best!==null)gates.push(best);
  }
  return {gates,id,rank,name,color,level,hex,length,drop,width,info,gaps,tech,hazards,grade,center,slope,
    curve,base,forest,ground,surface,modules,moduleAt,deck,onDeck,incline,special,chute};
});

function newRide(track){
  return {track,check:0,logCount:0,split:0,phase:'race',s:-9,u:0,v:5,side:0,y:track.surface(-9),lift:0,logOff:false,logs:0,vy:0,air:false,steer:0,lean:0,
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
  if(b.s>=0)b.time+=dt;
  if(b.wait>0){
    b.wait-=dt;
    if(b.wait<=0){
      b.time+=3;
      b.s=t.gates[b.check-1]||0;
      b.logs=b.logCount;b.eye=t.surface(b.s);b.cool=0;
      k.jump=false;
      signal(b,b.check?'Retour au contrôle '+b.check:'Retour au départ',1.2);
      b.cleared=t.gaps.filter(g=>g.s+g.w<b.s).length;
      Object.assign(b,{v:7,side:0,u:0,air:false,y:t.surface(b.s),logOff:false,steer:0,lean:0,kick:0,vy:0,pop:0});
    }
    return;
  }
  const previous=b.s,turn=t.curve(b.s+2),onEdge=Math.abs(b.u)>t.width;
  const section=t.moduleAt(previous),onLog=section?.type==='log'&&!b.logOff;
  const aligning=t.modules.some(m=>(m.type==='bridge'||m.type==='log')&&b.s>m.s-12&&b.s<m.end);
  const wall=section?.type==='wall'&&section.side*b.u>.12*t.width;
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
  const gradient=t.incline(b.s);
  if(!b.air){
    const accel=9.81*gradient+.25+(k.pedal?3.15:0)-(k.brake?9.5:0)-.014*b.v*b.v;
    const broken=section?.type==='slabs';
    if(broken)b.kick+=dt*Math.max(0,Math.sin(b.s*4.5))*b.v*.062;
    b.v=clamp(b.v+dt*(accel-(onEdge?Math.min(5,b.v*.49):0)-(broken?1.13:0)+(wall?.72:0)),0,25);
  }
  b.top=Math.max(b.top,b.v);
  const dir=Number(!!k.right)-Number(!!k.left);
  b.steer+=(dir-b.steer)*dt*10;
  const drift=turn*b.v*b.v*[.25,.36,.53,.60][t.rank]*(aligning?.19:wall?.27:1);
  const recenter=aligning?7.4:wall?2.55:[2.6,1.82,.95,.77][t.rank];
  const steerPower=Math.min(1,b.v*.23)*(10+t.rank*2.4)*(aligning?.63:1);
  b.side+=dt*((b.steer*steerPower-drift-b.u*recenter)*(b.air?.24:1)-b.side*(b.air?1:4.2));
  b.lean+=(clamp(b.steer*.16+turn*b.v*.32+(wall?-section.side*.23:0),-.34,.34)-b.lean)*dt*5;
  b.u+=b.side*dt;
  b.s+=b.v*dt/Math.hypot(1,t.slope(b.s));
  if(b.s<8)b.u=clamp(b.u,-t.width+.15,t.width-.15);
  if(Math.abs(b.u)>t.width+1.03)return crash(b,'Sortie de piste');
  const m=t.moduleAt(b.s);
  if(m?.type==='log'&&Math.abs(b.u)>m.half&&!b.logOff&&!b.air){
    b.logOff=true;
    if(previous>m.s+1){
      b.air=true;b.vy=0;b.v*=.87;signal(b,'Sortie du tronc',.65);
    }
  }
  if(m?.type!=='log'){
    if(onLog&&!b.air){b.logs++;signal(b,'Skinny réussi',.88)}
    b.logOff=false;
  }
  const ground=b.logOff?t.ground(b.s,b.u):t.surface(b.s,b.u);
  if(m?.type==='bridge'&&!b.air&&Math.abs(b.u)>m.half&&b.s>m.s+3)
    return crash(b,'Hors passerelle');
  for(const g of t.gaps){
    if(previous<g.s&&b.s>=g.s&&!b.air){
      b.air=true;b.vy=Math.min(b.v*.31,2.7+.13*g.w)+(b.pop>0?1.25:0);
      b.y=t.surface(g.s,b.u);b.cool=.5;
    }
    if(t.rank&&b.s>g.s+.35&&b.s<g.s+g.w&&b.y<t.base(b.s)+(g.canadian?0:g.h)-.38)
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
  if(b.s>=t.gates[b.check]){
    b.check++;b.logCount=b.logs;b.split=b.time;
    signal(b,'Contrôle '+b.check+' / '+t.gates.length+' · '+b.time.toFixed(2)+' s',1.5);
  }
  for(const o of t.hazards){
    if(previous<o.s&&b.s>=o.s&&Math.abs(b.u-o.u)<o.r+.1&&b.y-ground<(o.root?.115:o.r*1.25)){
      b.v*=o.root?.94:.85;b.kick=o.root?.07:.105;
      signal(b,o.root?'Racines':'Impact rocheux',.68);
    }
  }
}


// The timing beam is at the arch. The remaining distance is a ride to the chair.
function approach(b,k,dt){
  const t=b.track,remaining=t.length+liftEnd-b.s;
  b.steer+=((Number(!!k.right)-Number(!!k.left))-b.steer)*dt*7;
  b.lean*=1-6*dt;b.side*=1-6*dt;b.kick*=1-8*dt;
  b.u=clamp(b.u+dt*(b.steer*3.2-b.u*(remaining<9?4:1.55)),-1.7,1.7);
  const target=Math.min(k.brake?3:k.pedal?13:10,2.4+remaining*.49);
  b.v+=(target-b.v)*dt*3;
  b.s=Math.min(t.length+liftEnd,b.s+b.v*dt);b.y=t.ground(b.s,b.u);
}
function liftHeight(t,s){
  const margin=Math.min(s-liftStart,t.length+liftEnd-s);
  return t.base(s)+4.85+10*smooth(margin/64);
}
function liftPosition(b){
  const span=b.track.length+liftEnd-liftStart;
  return b.track.length+liftEnd-span*(b.lift*.44+smooth(b.lift)*.56);
}
