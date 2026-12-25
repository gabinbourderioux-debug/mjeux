'use strict';
function canyon(canvas,gl) {
  const T=THREE, {ground,n,step,size,heights,clamp,mix}=Sierra;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.12,2700);
  const mobile=matchMedia('(pointer:coarse)').matches;
  const batch=modelKit(T),winter=Sierra.mountain;
  scene.fog=new T.FogExp2(winter?0xc0d4e4:0xf6c694,winter?.00113:.00214);
  const light=new T.DirectionalLight(winter?0xfff1de:0xffe9cf,2.32);
  const ambient=new T.HemisphereLight(winter?0xc0dafa:0xd9e4ff,winter?0xb9c9e8:0xffbc8a,winter?1.58:1.41);
  scene.add(ambient,light,light.target);
  if(!mobile){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    light.castShadow=true;light.shadow.mapSize.set(1536,1536);
    Object.assign(light.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:222});
    light.shadow.normalBias=.054;light.shadow.bias=-.00034;
  }
  const land=landMaterials(T),sky=atmosphere(T,scene,land.noise);
  // Cull individual terrain tiles on the GPU. Shared edge normals prevent seams.
  const normals=new Float32Array(n*n*3);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i;
    const dx=heights[k-(i>0?1:0)]-heights[k+(i<n-1?1:0)];
    const dz=heights[k-(j>0?n:0)]-heights[k+(j<n-1?n:0)];
    const len=Math.hypot(dx,2*step,dz);
    normals[k*3]=dx/len;normals[k*3+1]=step*2/len;normals[k*3+2]=dz/len;
  }
  for(let z=0;z<n-1;z+=64)for(let x=0;x<n-1;x+=64){
    const geo=new T.PlaneGeometry(step*64,step*64,64,64);
    const pos=geo.attributes.position,nrm=geo.attributes.normal;
    for(let i=0;i<pos.count;i++){
      const u=x+i%65,v=z+Math.floor(i/65),j=v*n+u;
      pos.setXYZ(i,u*step-size,heights[j],v*step-size);
      nrm.setXYZ(i,normals[j*3],normals[j*3+1],normals[j*3+2]);
    }
    const tile=new T.Mesh(geo,land.terrain);tile.receiveShadow=true;scene.add(tile);
  }
  const rng=Sierra.seed(100),water=waterSystem(T,scene,renderer,sky,land.noise,mobile);
  decorate(T,scene,batch,land);
  const env=new T.WebGLCubeRenderTarget(96,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
  const probe=new T.CubeCamera(.32,2400,env);
  const truck=makeTruck(T,batch,env.texture);scene.add(truck.root);
  let probeX=1e5,probeZ=1e5;
  function reflectBody(c){
    if(Math.hypot(c.x-probeX,c.z-probeZ)<(mobile?155:75))return;
    probeX=c.x;probeZ=c.z;
    probe.position.set(c.x,c.y+2,c.z);sky.position.copy(probe.position);
    truck.root.visible=false;renderer.shadowMap.autoUpdate=false;
    probe.update(renderer,scene);
    truck.root.visible=true;renderer.shadowMap.autoUpdate=true;
  }
  function radial(){
    const a=document.createElement('canvas');a.width=a.height=64;
    const c=a.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(.63,'#ffffffaa');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);return new T.CanvasTexture(a);
  }
  const fade=radial();
  const shade=new T.Mesh(new T.PlaneGeometry(3.85,6.52),new T.MeshBasicMaterial({
    color:0x371f25,map:fade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }));
  shade.geometry.rotateX(-Math.PI/2);scene.add(shade);
  const mist=document.createElement('canvas');mist.width=mist.height=128;
  const mc=mist.getContext('2d');
  for(let i=0;i<680;i++){
    const a=6.28*rng(),r=62*Math.sqrt(rng());
    mc.fillStyle='rgba(255,255,255,'+(.34+rng()*.66)+')';
    mc.beginPath();mc.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,(.5+1.95*rng())*(1-r/88),0,6.29);mc.fill();
  }
  const spray=new T.CanvasTexture(mist);
  const dust=Array.from({length:42},()=>{
    const d=new T.Sprite(new T.SpriteMaterial({map:fade,transparent:true,depthWrite:false}));
    d.visible=false;scene.add(d);return d;
  });
  const imprint=document.createElement('canvas');imprint.width=64;imprint.height=128;
  const ic=imprint.getContext('2d');ic.fillStyle='#ffffff77';ic.fillRect(2,0,60,128);
  ic.fillStyle='white';
  for(let i=-1;i<8;i++)for(const side of [-1,1]){
    ic.save();ic.translate(32+side*15,i*16+side*3);ic.rotate(side*.26);
    ic.fillRect(-15,-4,30,8);ic.restore();
  }
  const marks=new T.InstancedMesh(new T.PlaneGeometry(.37,1.21),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(imprint),color:winter?0x41494e:0x663219,transparent:true,opacity:.41,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),280);
  marks.geometry.rotateX(-Math.PI/2);marks.frustumCulled=false;marks.count=0;scene.add(marks);
  const mark=new T.Object3D();
  let trail=0,count=0,index=0,emit=0,steam=0;
  function particles(car,dt){
    const vel=Math.abs(car.speed),water=car.water;
    emit+=vel*dt*(water?2:1.55);
    if(!car.air && vel>2.3 && emit>1){
      for(const s of [-1,1]){
        const d=dust[index++%dust.length];d.visible=true;
        const x=car.x+s*Math.cos(car.yaw)-1.78*Math.sin(car.yaw),z=car.z+s*Math.sin(car.yaw)+1.78*Math.cos(car.yaw);
        if(water&&Sierra.waterAt(x,z)<ground(x,z)){d.visible=false;continue}
        d.position.set(x,water?Sierra.waterAt(car.x,car.z)+.16:ground(x,z)+.27,z);
        d.material.map=water?spray:fade;d.material.rotation=rng()*3;
        d.renderOrder=2;
        d.material.color.set(water?0xf4fcff:winter?(car.road?0xc6b7a3:0xf0faff):car.road?0xf9cd92:0xffba70);
        d.userData={water,age:0,vx:s*(.4+rng())*Math.cos(car.yaw),vz:rng()-.5,vy:water?2.32+rng()*1.7:.51+rng(),
          alpha:water?.76:clamp(vel/58+Math.abs(car.side)*.03,0,.62)};
      }
      emit%=1;
    }
    if(car.damage>55&&(steam+=dt)>.095){
      steam=0;
      const d=dust[index++%dust.length];
      d.visible=true;d.material.map=fade;d.material.color.set(car.damage>84?0x555453:0xc2bdb0);
      d.position.set(car.x+1.79*Math.sin(car.yaw),car.y+1.54+car.pitch*1.7,car.z-1.79*Math.cos(car.yaw));
      d.userData={age:0,vx:.31+rng()*.49,vz:rng()*.38,vy:1.55+rng()*.6,alpha:car.damage*.0036};
    }
    for(const d of dust)if(d.visible){
      const p=d.userData;p.age+=dt;
      if(p.water)p.vy-=dt*11;
      d.scale.setScalar(.43+p.age*(p.water?3.5:2.7));d.material.opacity=p.alpha*(1-p.age/.94);
      d.position.x+=p.vx*dt;d.position.z+=p.vz*dt;d.position.y+=dt*p.vy;
      if(p.age>(p.water?.62:.94))d.visible=false;
    }
    if(car.travel-trail>.78&&!car.air&&!water&&!car.log){
      for(const s of [-1,1]){
        const x=car.x+s*Math.cos(car.yaw)-1.4*Math.sin(car.yaw), z=car.z+s*Math.sin(car.yaw)+1.4*Math.cos(car.yaw);
        mark.position.set(x,ground(x,z)+.034,z);
        mark.rotation.set(car.pitch,-car.yaw,car.roll,'YXZ');mark.updateMatrix();
        marks.setMatrixAt(count++%280,mark.matrix);
      }
      marks.count=Math.min(count,280);marks.instanceMatrix.needsUpdate=true;trail=car.travel;
    }
  }
  const ring=new T.Mesh(new T.TorusGeometry(9,.165,5,48),new T.MeshBasicMaterial({color:0xffea65}));
  ring.rotation.x=Math.PI/2;scene.add(ring);
  const beam=new T.Mesh(new T.CylinderGeometry(1.5,1.5,68,12),new T.MeshBasicMaterial({color:0xffdc39,transparent:true,opacity:.28,depthWrite:false}));
  scene.add(beam);
  let angle=0,cy=0,first=true,time=0;
  const target=new T.Vector3();
  function draw(car,view,goal,dt,orbit){
    time+=dt;truck.update(car);particles(car,dt);
    light.target.position.set(car.x,car.y,car.z);light.position.set(car.x+62,car.y+72,car.z-44);
    shade.position.set(car.x,ground(car.x,car.z)+.094,car.z);
    shade.rotation.set(car.pitch,-car.yaw,car.roll,'YXZ');shade.material.opacity=clamp(.86-(car.y-shade.position.y)*.25,.1,.86);
    ring.visible=beam.visible=!!goal;
    if(goal){
      ring.position.set(goal.x,ground(goal.x,goal.z)+.99+Math.sin(time*3)*.28,goal.z);
      beam.position.copy(ring.position);beam.position.y+=34;
      beam.material.opacity=.29*clamp((Math.hypot(car.x-goal.x,car.z-goal.z)-18)/48,0,1);
    }
    angle=first||view===2?car.yaw:mix(angle,car.yaw,1-Math.exp(-dt*5.7));
    const a=angle+(view===2?0:orbit), f=Math.sin(a), g=Math.cos(a);
    const dist=view===2?-1.31:view===1?13.5:8.55;
    const lift=view===2?2.025:view===1?7.56:3.98;
    let x=car.x-dist*f,z=car.z+dist*g;
    const slope=clamp(car.pitch*Math.cos(a-car.yaw)+car.roll*Math.sin(a-car.yaw),-.43,.43);
    const y=car.y+lift-slope*dist*(view===2?.84:.68);
    cy=first||view===2?y:mix(cy,y,1-Math.exp(-dt*10));
    let eye=Math.max(ground(x,z)+1.55,cy);
    let blockedView=false;
    if(view!==2){
      for(let d=1.2;d<=dist;d+=.65){
        const tx=car.x-d*f, tz=car.z+d*g;
        const blocked=Sierra.nearby(tx,tz).some(o=>o.height>2.3&&Math.hypot(tx-o.x,tz-o.z)<o.r*1.04+1);
        if(blocked){
          x=car.x-(d-.65)*f;z=car.z+(d-.65)*g;
          eye=Math.max(eye,car.y+lift+1.2);
          blockedView=true;
          break;
        }
      }
    }
    camera.position.set(x,eye,z);
    target.set(car.x+f*10,car.y+(view===2?1.26:1.55)+slope*(view===2?8.75:4.65),car.z-g*10);
    if(blockedView)target.set(car.x+f,car.y+1,car.z-g);
    camera.lookAt(target);
    camera.position.y+=car.hit*.38*Math.sin(time*89);
    camera.rotateZ(car.hit*.046*Math.sin(time*56));
    reflectBody(car);sky.position.copy(camera.position);
    const fov=(view===2?75:innerWidth<innerHeight?73:62)+Math.min(7,Math.abs(car.speed)*.21);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    first=false;
    water.reflect(camera,car,time);
    renderer.render(scene,camera);
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5,Math.sqrt((mobile?1150000:2110000)/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  function reset(){
    first=true;marks.count=count=trail=emit=0;
    for(const d of dust)d.visible=false;
  }
  resize();return {draw,resize,reset,three:true};
}
