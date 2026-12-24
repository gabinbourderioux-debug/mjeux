'use strict';
function decorate(T,scene,batch){
  const {obstacles,props,sites,seed,ground}=Sierra;
  const rand=seed(4694), pi=Math.PI, {sin,cos}=Math;
  const groups=new Map();
  function region(x,z) {
    const key=Math.floor(x/128)+100*Math.floor(z/128);
    if(!groups.has(key))groups.set(key,batch());
    return groups.get(key);
  }
  function mesa(x,y,z,r,h,far=false){
    const {cyl}=region(x,z);
    const rot=rand()*6, sides=6+Math.floor(rand()*4);
    const layers=[[0,1.21,0xc35734],[.24,.87,0xd55930],[.31,.84,0xeb7741],
      [.39,.71,0xbc422b],[.68,.64,0xd95331],[.73,.63,0xe37542],
      [.75,.61,0xaf3c27],[.95,.58,0xcc4a2b],[1,.54,0xff8845]];
    const start=far?-25:y-Math.max(6,r*.35);
    const height=y+h-start;
    if(far){
      cyl(0xb24b39,x,start+height*.48,z,r,height*.96,sides,0,rot,0,.51);
      cyl(0xd76943,x,start+height*.98,z,r*.53,height*.055,sides,0,rot,0,.91);
      return;
    }
    for(let i=1;i<layers.length;i++){
      const [a,b,col]=layers[i-1],[u,v]=layers[i];
      cyl(col,x,start+(a+u)*height/2,z,b*r,height*(u-a)+.08,sides,0,rot,0,v/b);
    }
    for(let i=0;i<9;i++){
      const a=i/9*2*pi, d=r*(.55+rand()*.21);
      const high=height*(.35+rand()*.64), w=r*(.175+rand()*.16);
      cyl(i%2?0xc04528:0xdb5e35,x+cos(a)*d,start+high*.5,z+sin(a)*d,w,high,6,0,a,0,.47);
      if(i%3===0)cyl(0xf0874b,x+cos(a)*d,start+high,z+sin(a)*d,w*.48,h*.035,6,0,a,0,.91);
    }
  }
  for(const p of [...obstacles,...props]){
    const {x,z,kind,r,height:h}=p, y=ground(x,z);
    const {box,cyl,rock}=region(x,z);
    if(kind==='mesa'||kind==='skyline'||kind==='arch')mesa(x,y,z,r,h,kind==='skyline');
    if(kind==='rock')rock(0xac462d,x,y+.22*h,z,r,h*.73,r*.91,rand(),rand()*4);
    if(kind==='bush'){
      for(let i=0;i<6;i++)cyl(i%2?0xa2a34b:0x697736,x,y+h*.24,z,h*.125,h,4,.34+i*.15,i*2.4,0,0);
    }
    if(kind==='cactus'){
      const a=rand()*pi;
      cyl(0x356850,x,y+h*.45,z,h*.066,h*1.14,7,0,0,0,.83);
      rock(0x54835b,x,y+h*1.02,z,h*.055,h*.05,h*.055);
      for(const sign of [-1,1]){
        const v=sign>0?.49:.31, dir=sign*h*.22;
        cyl(0x34604c,x+cos(a)*dir/2,y+v*h,z-sin(a)*dir/2,h*.048,h*.241,6,0,a,pi/2);
        cyl(0x407857,x+cos(a)*dir,y+(v+.14)*h,z-sin(a)*dir,h*.051,h*.36,6,0,a,0,.8);
      }
    }
    if(kind==='palm'){
      cyl(0x885035,x,y+h*.45,z,.38,h*1.12,8,0,0,0,.56);
      for(let i=0;i<11;i++){
        const a=i*2.4;
        cyl(i%2?0x53883f:0x2d764a,x+2*sin(a),y+h+(rand()-.56),z+2*cos(a),.77,5,4,1.37+rand()*.71,a,0,0);
      }
    }
    if(kind==='house'){
      box(0xe5a65f,x,y+h*.37,z,r*1.55,h*1.36,r*1.28);
      box(0xab4326,x,y+h,z,r*1.76,.48,r*1.46);
      for(const sign of [-1,1]){
        box(0x244043,x,y+1.6,z+r*.646*sign,1.86,3.8,.12);
        for(const m of [-1,1])box(0x343340,x+r*.45*m,y+2,z+r*.645*sign,1.9,1.65,.23);
        box(0x246065,x+r*.78*sign,y+2,z,.24,1.8,r*.77);
      }
    }
    if(kind==='tower'||kind==='mill'){
      const radio=kind==='tower';
      for(let i=0;i<4;i++){
        const a=i*pi/2;
        box(radio?0xe44529:0x725743,x+1.93*sin(a),y+h*.45,z+1.93*cos(a),.55,h*1.12,.55,-4/h,a);
        for(let j=1;j<8;j++)box(j%2?0xffead1:0xad3925,x+(4-j*.51)*sin(a)/2,y+h*j/8,z+(4-j*.51)*cos(a)/2,7-j*.85,.35,.42,0,a);
      }
      if(radio){
        cyl(0xf12a18,x,y+h,z,.23,13,8);
        for(const i of [1,-1])cyl(0xfff1de,x+i*1.76,y+h*.8+i*3,z,3.2,1.3,14,0,0,i*1.45,.32);
      }else{
        for(let i=0;i<12;i++){
          const a=i*pi/6;
          box(i%3?0xffe6bd:0xc4482e,x-4*sin(a),y+h+4*cos(a),z+2,1.46,6,.22,0,0,a);
        }
        cyl(0xb73320,x,y+h,z+2,1.47,2,12,pi/2);
      }
    }
    if(kind==='plane'){
      cyl(0xe4ddca,x,y+2,z,1.64,17,10,0,0,pi/2,.45);
      box(0xca3322,x+2,y+2.55,z,3.7,.37,21);
      box(0x244657,x+.25,y+3.06,z,3,1.3,2.1);
      box(0xc43924,x-7,y+3.34,z,2.4,3.4,.42,0,0,.31);
      box(0xfbda9b,x-6.7,y+2.14,z,2.8,.32,6.83);
      box(0x302a2f,x+8.8,y+2.26,z,.34,5.86,.47,.74);
    }
    if(kind==='tent'){
      cyl(0xe77821,x,y+1.1,z,5.7,5.1,5,0,.5,0,0);
      box(0x4c3434,x,y+.9,z-2.25,2.24,2.54,.12,-.75);
    }
  }
  const arch=region(0,300),y=ground(0,300);
  for(let i=-5;i<=5;i++){
    arch.rock(i%3?0xc74a2b:0xe26230,i*2.56,y+20-i*i*.12,300,4,3.16,4.2,0,i*.26,-i*.08);
  }
  arch.box(0xe6783b,0,y+22,300,18,1.2,6);
  // A pair of striped pennants marks the centre of each discovery zone.
  for(const p of sites){
    const a=region(p.x,p.z);
    const axis=p.id===4 || p.id===7 || p.id===5?pi/2:0;
    for(const sign of [-1,1]){
      const x=p.x+sign*7.2*cos(axis),z=p.z+sign*7.2*sin(axis), y=ground(x,z);
      a.cyl(0x202431,x,y+3.9,z,.105,8.35,7);
      a.box(0xffbf00,x,y+5.33,z,1.24,5.27,.14,0,axis);
      a.box(0x202431,x,y+7.13,z,1.26,1.26,.15,0,axis);
      for(let i=0;i<3;i++)a.box(0x202431,x,y+3.12+i*.49,z,1.24,.24,.155,0,axis,.22);
    }
  }
  for(let i=0;i<2500;i++){
    const path=Sierra.roads[i%Sierra.roads.length], [x0,z0]=path[Math.floor(rand()*path.length)];
    const x=x0+(rand()-.5)*35,z=z0+(rand()-.5)*35,r=.05+rand()**3*.49;
    if(Sierra.onRoad(x,z)&&r>.16)continue;
    region(x,z).rock(i%2?0xba613d:0xd9864f,x,ground(x,z),z,r,r*.52,r*.81,0,rand()*3);
  }
  for(const b of groups.values())scene.add(b.mesh());
}
