'use strict';
// World coordinates are metres. North is -Z. Headings increase clockwise.
const Sierra = (() => {
  const size = 768, step = 3, n = size * 2 / step + 1;
  const {sin, cos, abs, hypot, min, max, exp, atan2} = Math;
  const clamp = (x, a, b) => min(b,max(a,x));
  const mix = (a,b,t) => a+(b-a)*t;
  function seed(s) {
    return () => (s = Math.imul(1664525,s)+1013904223 >>> 0) / 4294967296;
  }
  const sites = [
    [0,300,'La Grande Arche'], [-410,388,'Pueblo Seco'],
    [-560,-12,'Le Moulin'], [-365,-484,'Pic Radio'],
    [90,-515,'La Piste oubliée'], [374,-206,'Le Lagon'],
    [580,135,'Les Géants'], [333,512,'Camp Horizon']
  ].map(([x,z,name],id) => ({x,z,name,id}));
  const home = {x:0,z:475};
  const roads = [
    [[0,566],[0,475],[0,300],[-17,233],[-93,214],[-228,248],[-305,340],[-410,388],[-502,330],[-544,211],[-514,92],[-560,-12],[-575,-143],[-481,-236],[-443,-390],[-365,-484],[-236,-523],[-90,-515],[90,-515],[249,-515],[330,-438],[317,-332],[374,-206],[465,-188],[552,-109],[566,0],[580,135],[491,255],[481,397],[426,493],[333,512],[182,453],[58,494],[0,566],[-121,591],[-280,520],[-410,388]],
    [[-17,233],[104,211],[238,272],[381,295],[491,255]],
    [[-93,214],[-152,77],[-142,-38],[-245,-160],[-213,-292],[-271,-399],[-365,-484]],
    [[-560,-12],[-391,28],[-259,-58],[-142,-38],[21,-62],[114,-160],[219,-187],[285,-231],[374,-206]],
    [[90,-515],[61,-424],[148,-316],[114,-160]],
    [[238,272],[319,158],[395,113],[486,30],[566,0]],
    [[-228,248],[-350,178],[-391,28]],
    [[0,475],[58,494]]
  ].map(points => {
    const path = [];
    for(let i=0;i<points.length-1;i++){
      const a=points[max(0,i-1)], b=points[i], c=points[i+1], d=points[min(points.length-1,i+2)];
      const l=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/3);
      for(let j=0;j<l;j++){
        const t=j/l;
        path.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))));
      }
    }
    return path.concat([points.at(-1)]);
  });
  const lake = (x,z) => hypot((x-385)/90,(z+57)/119)+.055*sin(x/25)*cos(z/17);
  const road = new Float32Array(n*n).fill(60);
  for(const path of roads) for(const [x,z] of path){
    const u=Math.round((x+size)/step), v=Math.round((z+size)/step);
    for(let j=v-8;j<=v+8;j++)for(let i=u-8;i<=u+8;i++){
      const k=j*n+i;
      road[k]=min(road[k],hypot(i*step-size-x,j*step-size-z));
    }
  }
  const heights=new Float32Array(n*n);
  function hill(x,z,w,h){return exp(-((x/w)**2+(z/h)**2))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step-size,z=j*step-size;
    const rough=clamp((road[j*n+i]-6)/17,0,1);
    const dunes=hill(x-130,z-140,235,220)+hill(x+367,z+217,177,150);
    const land=11+4*sin(x/89+z/95)+3*cos(x/47-z/86)+2.5*sin(z/48)
      +72*hill(x+385,z+497,224,220)+36*hill(x-550,z-357,145,192)
      +21*hill(x+515,z-115,117,129)+19*hill(x-103,z+476,212,150)
      +rough*(1.15*sin(x/12+z/17)*sin(z/14)+.4*sin(x/6)*cos(z/7)
        +dunes*(5*sin(x/22+z/24)+2*cos(x/12-z/20)))
      +max(0,(max(abs(x),abs(z))-675)/15)**2;
    const l=lake(x,z), basin=clamp((l-1.08)/.65,0,1);
    let y=mix(clamp((l-1)*12,-.72,3),max(land,.3),basin*basin*(3-2*basin));
    y=mix(y,29,clamp((50-abs(z+515))/30,0,1)*clamp((187-abs(x-90))/54,0,1));
    heights[j*n+i]=y;
  }
  // Sample the exact two triangles rendered for each cell.
  function sample(field,x,z){
    const u=clamp((x+size)/step,0,n-1.001), v=clamp((z+size)/step,0,n-1.001);
    const a=u|0,b=v|0,k=b*n+a, fx=u-a,fz=v-b;
    return fx+fz<=1 ? field[k]*(1-fx-fz)+field[k+1]*fx+field[k+n]*fz
      : field[k+n+1]*(fx+fz-1)+field[k+n]*(1-fx)+field[k+1]*(1-fz);
  }
  const ground=(x,z)=>sample(heights,x,z);
  const onRoad=(x,z)=>sample(road,x,z)<6;
  const obstacles=[], props=[], cells=new Map();
  function solid(x,z,r,kind='rock',height=2){
    const o={x,z,r,kind,height}; obstacles.push(o);
    for(let i=Math.floor((x-r-3)/32);i<=Math.floor((x+r+3)/32);i++)
      for(let j=Math.floor((z-r-3)/32);j<=Math.floor((z+r+3)/32);j++){
        const key=i+100*j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(o);
      }
  }
  const nearby=(x,z)=>cells.get(Math.floor(x/32)+100*Math.floor(z/32))||[];
  const pillars=[
    [-58,330,19,43],[85,278,33,72],[104,326,15,37],[-91,124,27,64],
    [5,50,45,95],[60,36,21,54],[-285,61,33,61],[-395,257,35,54],
    [-593,424,49,79],[-345,532,28,45],[-642,45,38,86],[-454,-98,38,72],
    [-327,-295,28,63],[-124,-410,43,48],[-4,-304,39,86],[194,-412,22,47],
    [466,-340,57,79],[622,-231,42,76],[472,154,38,119],[524,114,12,71],
    [519,163,13,48],[650,117,31,96],[620,34,19,79],[409,359,30,55],
    [228,389,31,60],[157,571,42,66],[-149,415,37,48],[-208,-595,29,64]
  ];
  for(const [x,z,r,h] of pillars) solid(x,z,r,'mesa',h);
  const rand=seed(140);
  for(let i=0;i<75;i++){
    const t=i/75*2*Math.PI, r=830+rand()*100;
    props.push({x:sin(t)*r,z:cos(t)*r,r:35+rand()*70,kind:'skyline',height:48+rand()*140});
  }
  for(const side of [-1,1])solid(side*14,300,6,'arch',20);
  for(const [x,z,r,h] of [[-421,365,8,7],[-357,388,7,5],[-449,401,6,6],[-410,419,6,4]])
    solid(x,z,r,'house',h);
  solid(-541,-23,4,'mill',18);solid(-386,-495,5,'tower',51);
  solid(111,-538,8,'plane',5);solid(352,530,4,'tent',4);solid(327,534,4,'tent',4);
  for(let i=0;i<2200;i++){
    const x=rand()*1420-710,z=rand()*1420-710;
    if(sample(road,x,z)<10 || lake(x,z)<1.02 || (abs(x-90)<154 && abs(z+515)<22)
       || nearby(x,z).some(o=>hypot(x-o.x,z-o.z)<o.r+2))continue;
    const kind = lake(x,z)<1.16?'palm':rand()<.16?'cactus':rand()<.18?'rock':'bush';
    const h=kind==='palm'?7+rand()*6:kind==='cactus'?2.4+rand()*4:kind==='rock'?1+rand()*3:.4+rand()*.9;
    if(kind==='rock' && h>1.8)solid(x,z,h*.83,kind,h);
    else props.push({x,z,r:h*.35,kind,height:h});
  }
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    props.push({x:385+100*sin(a),z:-57+127*cos(a),r:3,kind:'palm',height:7+rand()*6});
  }
  function carAt(p=home,yaw=0) {
    return {x:p.x,z:p.z,y:ground(p.x,p.z),yaw,speed:0,side:0,steer:0,roll:0,
      pitch:0,vy:0,spin:0,travel:0,hit:0,air:false,water:false,road:true,brake:false};
  }
  function drive(car, keys, dt) {
    let c=car, f=sin(c.yaw), g=cos(c.yaw);
    const turn=Number(!!keys.right)-Number(!!keys.left);
    const incline=(ground(c.x+1.5*f,c.z-1.5*g)-ground(c.x-1.5*f,c.z+1.5*g))/3;
    const bank=(ground(c.x+g,c.z+f)-ground(c.x-g,c.z-f))/2;
    const slope=clamp(incline,-.8,.8);
    c.water=ground(c.x,c.z)<0;c.road=onRoad(c.x,c.z);
    const grip=c.water?.45:c.road?1:.72;
    const gas=(keys.gas?1:0)-(keys.back?1:0);
    c.brake=!!keys.hand || gas*c.speed<-.1;
    c.steer=mix(c.steer,turn,1-exp(-dt*8));
    c.hit=max(0,c.hit-dt);
    if(!c.air){
      const thrust=gas*(c.brake?20:gas<0?6:10.8)*(.68+.32*grip);
      const drag=c.water?.052:c.road?.006:.0108;
      c.speed+=dt*(thrust-c.speed*abs(c.speed)*drag-slope*12*min(1,abs(c.speed)));
      const decel=dt*(keys.hand?15:gas?.55:2.9);
      c.speed=Math.sign(c.speed)*max(0,abs(c.speed)-decel);
      c.speed=clamp(c.speed,-11,45);
      const rate=c.steer*clamp(c.speed/6,-1,1)*(1.96-.029*min(35,abs(c.speed)))*(keys.hand?1.52:1);
      const a=rate*dt;
      c.yaw+=a;
      const prev=c.speed;
      c.speed=prev*cos(a)+c.side*sin(a);
      c.side=(c.side*cos(a)-prev*sin(a)-dt*bank*6)*exp(-dt*(keys.hand?1.9:10*grip));
    }
    f=sin(c.yaw);g=cos(c.yaw);
    const ox=c.x,oz=c.z;
    c.x+=dt*(f*c.speed+g*c.side);c.z+=dt*(-g*c.speed+f*c.side);
    if(max(abs(c.x),abs(c.z))>744){
      c.x=clamp(c.x,-744,744);c.z=clamp(c.z,-744,744);
      c.speed*=-.23;c.side=0;c.hit=.38;
    }
    for(const o of nearby(c.x,c.z)){
      const dx=c.x-o.x,dz=c.z-o.z,d=hypot(dx,dz)||.001, gap=o.r+1.28-d;
      if(gap<=0 || c.y>ground(o.x,o.z)+o.height+1)continue;
      c.x+=gap*dx/d;c.z+=gap*dz/d;
      const dot=(dx*f-dz*g)/d, lateral=(dx*g+dz*f)/d;
      const impact=min(0,c.speed*dot+c.side*lateral);
      c.speed-=1.22*impact*dot;c.side-=1.22*impact*lateral;
      if(impact<-4)c.hit=.35;
    }
    const floor=ground(c.x,c.z);
    c.vy-=22*dt; c.y+=dt*c.vy;
    if(c.y<=floor){
      c.vy=clamp((floor-ground(ox,oz))/dt,-14,14);c.y=floor;
    }
    c.air=c.y>floor+.12;
    const lean=-Math.sign(c.speed)*c.steer*min(abs(c.speed)*.004,.095);
    c.pitch=mix(c.pitch,c.air?Math.atan2(c.vy,abs(c.speed)+8)*Math.sign(c.speed):Math.atan(slope)+(c.brake?-.042:gas*.015),1-exp(-10*dt));
    c.roll=mix(c.roll,clamp(Math.atan(bank)-lean,-.58,.58),1-exp(-9*dt));
    c.travel+=hypot(c.x-ox,c.z-oz);c.spin+=c.speed*dt/.54;
  }
  function rescue(c){
    let best=Infinity, point=home, yaw=0;
    for(const path of roads)for(let i=0;i<path.length-1;i++){
      const [x,z]=path[i],dist=(x-c.x)**2+(z-c.z)**2;
      if(dist>=best)continue;
      best=dist;point={x,z};yaw=atan2(path[i+1][0]-x,z-path[i+1][1]);
    }
    if(cos(c.yaw-yaw)<0)yaw+=Math.PI;
    return carAt(point,yaw);
  }
  return {sites,home,roads,ground,onRoad,lake,obstacles,props,nearby,carAt,drive,rescue,
    mix,clamp,seed,size,step,n,heights};
})();
