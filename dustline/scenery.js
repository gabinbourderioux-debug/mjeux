'use strict';
function decorate(T,scene,batch,land){
  const {obstacles,props,sites,seed,ground}=Sierra;
  const rand=seed(4694), pi=Math.PI, {sin,cos}=Math;
  const groups=new Map(), stones=new Map();
  function region(x,z) {
    const key=Math.floor(x/128)+100*Math.floor(z/128);
    if(!groups.has(key))groups.set(key,batch());
    return groups.get(key);
  }
  function rocky(x,z){
    const key=Math.floor(x/200)+100*Math.floor(z/200);
    if(!stones.has(key))stones.set(key,batch());
    return stones.get(key);
  }
  function mesa(x,y,z,r,h,far=false){
    // Share erosion features across successive strata while varying the silhouette.
    const sides=far?16:36,levels=far?9:26;
    const geo=new T.CylinderGeometry(1,1,1,sides,levels,true);
    const vert=geo.attributes.position;
    for(let i=0;i<vert.count;i++){
      const u=vert.getX(i),v=vert.getZ(i),t=vert.getY(i)+.5;
      const crag=Sierra.noise(x+u*r,z+v*r,7);
      const shelf=Sierra.noise(x+u*r+t*3,z+v*r-t*5,3);
      const radius=r*(.78+.49*(1-Sierra.smooth(.04,.44,t))-.16*t
        +crag*.162+shelf*.091+.043*Math.sin(t*46+crag)-.095*Sierra.smooth(.89,1,t));
      const drop=far?45:r*.39;
      vert.setXYZ(i,u*radius,h*t-drop*(1-t)+h*t*(.065*crag+.028*shelf),v*radius);
    }
    const b=rocky(x,z);
    b.add(geo,0xffffff,x,y,z,1,1,1);
    b.rock(0xffffff,x,y+h*.94,z,r*.672,h*.087,r*.632,0,rand()*3);
    if(!far)for(let i=0;i<23;i++){
      const a=i/23*pi*2,d=r*(.67+rand()*.28),k=r*(.1+rand()*.19);
      const xx=x+d*cos(a),zz=z+d*sin(a);
      b.rock(0xffffff,xx,ground(xx,zz),zz,k,k*(.72+rand()*2),k*.78,.18,a);
    }
  }
  for(const p of [...obstacles,...props]){
    if(p.kind==='pine')continue;
    const {x,z,kind,r,height:h}=p, y=ground(x,z);
    const {box,cyl,rock}=region(x,z);
    if(kind==='mesa'||kind==='skyline'||kind==='arch')mesa(x,y,z,r,h,kind==='skyline');
    if(kind==='rock')rocky(x,z).rock(0xac462d,x,y+.22*h,z,r,h*.73,r*.91,rand(),rand()*4);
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
  if(!Sierra.mountain){
  const arch=rocky(0,300),y=ground(0,300);
  for(let i=-5;i<=5;i++){
    arch.rock(i%3?0xc74a2b:0xe26230,i*2.56,y+20-i*i*.12,300,4,3.16,4.2,0,i*.26,-i*.08);
  }
  arch.box(0xe6783b,0,y+22,300,18,1.2,6);
  }else decorateAlps(T,scene,region,rocky,land);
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
    region(x,z).rock(Sierra.mountain?(i%2?0x736962:0x5c534d):(i%2?0xba613d:0xd9864f),x,ground(x,z),z,r,r*.52,r*.81,0,rand()*3);
  }
  for(const b of groups.values())scene.add(b.mesh());
  for(const b of stones.values()){
    const mesh=b.mesh();mesh.material=land.rock;scene.add(mesh);
  }
}

function decorateAlps(T,scene,region,rocky,land){
  const {size,ground,noise,logs,trees,smooth,rubble}=Sierra;
  const rand=Sierra.seed(799),pi=Math.PI;
  // Continue all four edges of the playable terrain into craggy snowfields.
  for(let side=0;side<4;side++){
    const geo=new T.PlaneGeometry(1,1,256,80),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const span=p.getX(i)*2,t=.5-p.getY(i),rad=size+t*1090;
      const x=[span,-1,-span,1][side]*rad;
      const z=[-1,-span,1,span][side]*rad;
      let y=ground(x*size/rad,z*size/rad);
      const ridge=1-Math.abs(noise(x,z,173));
      const crest=218+166*ridge+146*noise(x,z,315)+58*noise(x,z,69)+21*noise(x,z,23);
      y=Sierra.mix(y,crest+rad*.092,smooth(0,.39,t));
      p.setXYZ(i,x,y,z);
    }
    const idx=geo.index.array;
    // Orient every face toward the sky for slope-dependent snow cover.
    const a=new T.Vector3().fromBufferAttribute(p,idx[0]),b=new T.Vector3().fromBufferAttribute(p,idx[1]),c=new T.Vector3().fromBufferAttribute(p,idx[2]);
    if(b.sub(a).cross(c.sub(a)).y<0)for(let k=0;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]];
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,land.rock));
  }
  for(const p of Sierra.obstacles.filter(o=>o.kind==='hut')){
    const {x,z}=p,y=ground(x,z);
    const {box,cyl}=region(x,z);
    box(0x56352a,x,y+1,z,8.5,8,7.7);
    for(let j=0;j<12;j++)box(j%2?0x754836:0x603824,x,y+j*.425,z,8.64,.405,7.84);
    for(const s of [-1,1]){
      box(0x40312b,x+s*2.39,y+6,z,5.75,.41,9.2,0,0,-s*.43);
      box(0xf7fbff,x+s*2.39,y+6.32,z,5.75,.36,9.2,0,0,-s*.43);
      box(0x2a292b,x,y+1.52,z+s*3.95,1.74,3.35,.13);
      for(const d of [-1,1]){
        box(0x281e16,x+d*2.52,y+2.42,z+s*3.964,1.66,1.7,.143);
        box(0xffbf5c,x+d*2.52,y+2.42,z+s*4.06,1.39,1.4,.08);
        box(0x282420,x+d*2.52,y+2.42,z+s*4.13,.09,1.5,.08);
        box(0x282420,x+d*2.52,y+2.42,z+s*4.13,1.4,.09,.08);
      }
    }
    cyl(0x523c31,x+2,y+7.13,z-2,.51,3.1,8);
  }
  for(const l of logs){
    const len=Math.hypot(l.dx,l.dz,l.dy),a=Math.atan2(l.dx,l.dz),b=Math.acos(l.dy/len);
    const {cyl}=region(l.x,l.z);
    const along=(f)=>[l.x+l.dx*f,l.y+l.dy*f,l.z+l.dz*f];
    cyl(0x644333,...along(.5),l.r,len,16,b,a);
    for(const end of [0,1]){
      cyl(0xd19a58,...along(end),l.r*.89,.017,16,b,a);
      cyl(0x9c5e33,...along(end),l.r*.60,.022,16,b,a);
      cyl(0xe4b579,...along(end),l.r*.55,.027,16,b,a);
    }
    for(let j=0;j<15;j++){
      const t=rand(),u=rand()*2*pi;
      const [x,y,z]=along(t);
      const m=l.r*.976*Math.cos(u),k=l.r*.976*Math.sin(u);
      cyl(j%2?0x4a2d21:0x815b3f,x+m*Math.cos(a)+k*Math.cos(b)*Math.sin(a),y-k*Math.sin(b),z-m*Math.sin(a)+k*Math.cos(b)*Math.cos(a),
        .019,len*Math.min(.39,t*2,(1-t)*2),5,b,a);
    }
    for(const t of [.09,.882]){
      const [x,y,z]=along(t);
      cyl(0x492f20,x+l.r*.65,y+l.r*.54,z,l.r*.37,l.r*2.32,7,.35,a,.89,.73);
    }
  }
  for(const c of Sierra.climbs){
    const steps=Math.ceil(c.length/16);
    for(let j=0;j<=steps;j++)for(const side of [-1,1]){
      const t=j/steps,x=c.center(t)+side*4.45,z=c.z-t*c.length,y=ground(x,z);
      const {box,cyl}=region(x,z),gate=j===0||j===steps;
      const h=gate?3.05:1.55;
      cyl(0x252527,x,y+h*.45,z,.055,h*1.1,7);
      cyl(0xff5115,x,y+h-.29,z,.078,.59,8);
      cyl(0xfff8d3,x,y+h-.25,z,.08,.105,8);
      if(gate){
        box(0xff5d12,x+side*.51,y+h-.39,z,1.03,.79,.07);
        for(let l=0;l<2;l++)for(const s of [-1,1])
          box(0x242527,x+side*.51+s*.135,y+h-.26-l*.25,z,.356,.104,.085,0,0,-s*.55);
      }
    }
  }
  for(const s of rubble)rocky(s.x,s.z).rock(0x49403b,s.x,s.y,s.z,s.r,s.r,s.r,0,rand()*3);
  // Gravel accumulates on both edges of the streams. Small stones sit
  // below the tyre tread height and do not act as hard barriers.
  for(const river of Sierra.rivers)for(let j=0;j<3900;j++){
    const x=rand()*1490-745;
    const z=river.center(x)+(j%2?1:-1)*(7+rand()*12);
    const y=ground(x,z),r=.064+rand()**3*.36;
    if(Math.abs(y-river.level)<.72)
      rocky(x,z).rock(0xffffff,x,y,z,r,.61*r,r*(.5+rand()*.57),.22,rand()*3);
  }
  // Timber remnants of the collapsed crossing at the north ford.
  for(const side of [-1,1]){
    const x=-424,z=Sierra.rivers[1].center(x)+side*19;
    const {box,cyl}=region(x,z);
    for(let i=0;i<6;i++){
      const dz=z-side*i*1.12;
      box(0x714633,x,ground(x,z)+.37-i*.06,dz,4.9,.26,.95,.11,rand()*.12);
    }
    for(const j of [-1,1]){
      cyl(0x493227,x+j*2.35,ground(x,z),z,.23,4,9);
      box(0x5f3d28,x+j*1.95,ground(x,z)+.07,z-side*2.85,.41,.42,7.4,-side*.06);
    }
  }
  // Crossed photographs retain the fine outline of the needles at a distance.
  const needles=new T.TextureLoader().load('vtt/fir.webp');needles.colorSpace=T.SRGBColorSpace;
  const pine=new T.MeshLambertMaterial({map:needles,side:T.DoubleSide,alphaTest:.49});
  pine.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float cover=smoothstep(.072,.265,diffuseColor.g+diffuseColor.r*.46);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.78,.81)+vec3(.009,.025,.032),
        vec3(.75,.85,.93),cover*.91);
    `);
  };
  const chunks=new Map();
  for(const tree of trees){
    const key=Math.floor(tree.x/170)+100*Math.floor(tree.z/170);
    if(!chunks.has(key))chunks.set(key,[]);
    chunks.get(key).push(tree);
  }
  // Taper the crop to exclude needles belonging to the adjacent atlas tree.
  const geo=new T.PlaneGeometry(1,1,1,20);geo.translate(0,.5,0);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const t=uv.getY(i);
    const right=t<.27?.267:t<.42?.291:t<.58?.306:.316;
    const u=.009+uv.getX(i)*(right-.009);
    uv.setX(i,u);geo.attributes.position.setX(i,(u-.162)*3.27);
  }
  const dummy=new T.Object3D();
  for(const group of chunks.values()){
    const forest=new T.InstancedMesh(geo,pine,group.length*2);
    group.forEach(({x,z,height:h},i)=>{
      const y=ground(x,z);
      const theta=rand()*pi;
      dummy.position.set(x,y-.33,z);dummy.scale.set(h*(.312+rand()*.106),h,1);
      for(let f=0;f<2;f++){
        dummy.rotation.set(0,theta+pi*f*.5,0);dummy.updateMatrix();forest.setMatrixAt(i*2+f,dummy.matrix);
      }
    });
    forest.castShadow=forest.receiveShadow=true;scene.add(forest);
  }
}
