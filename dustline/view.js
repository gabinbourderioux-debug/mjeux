'use strict';
function canyon(canvas,gl) {
  const T=THREE, {ground,n,step,size,heights,clamp,mix}=Sierra;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.12,1620);
  const mobile=matchMedia('(pointer:coarse)').matches;
  const batch=modelKit(T);
  scene.fog=new T.FogExp2(0xffc28a,.00286);
  const light=new T.DirectionalLight(0xffe6bf,2.24);
  const ambient=new T.HemisphereLight(0xfff4f3,0xe68c7f,1.78);
  scene.add(ambient,light,light.target);
  if(!mobile){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    light.castShadow=true;light.shadow.mapSize.set(1024,1024);
    Object.assign(light.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:222});
    light.shadow.normalBias=.054;light.shadow.bias=-.00034;
  }
  const sky=new T.Mesh(new T.SphereGeometry(1300,48,30),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){
        vec3 p=normalize(dir);
        float h=smoothstep(-.025,.293,p.y);
        vec3 col=mix(vec3(1.,.51,.22),vec3(.017,.385,.48),h);
        col=mix(col,vec3(.013,.19,.32),smoothstep(.42,.95,p.y));
        float sun=distance(p,normalize(vec3(.247,.197,-1.)));
        col+=vec3(.92,.54,.16)*exp(-sun*7.3);
        col=mix(col,vec3(1.,.94,.63),1.-smoothstep(.052,.054,sun));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));sky.renderOrder=-10;scene.add(sky);
  const geo=new T.PlaneGeometry(size*2,size*2,n-1,n-1);
  geo.rotateX(-Math.PI/2);
  for(let i=0;i<heights.length;i++)geo.attributes.position.setY(i,heights[i]);
  geo.computeVertexNormals();
  const surface=new T.CanvasTexture(paintSierra());
  surface.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  surface.colorSpace=T.SRGBColorSpace;
  const terrain=new T.Mesh(geo,new T.MeshLambertMaterial({map:surface,color:0xffe3ce}));
  terrain.receiveShadow=true;scene.add(terrain);
  const water=new T.Mesh(new T.PlaneGeometry(242,293),new T.MeshBasicMaterial({color:0x33b4b1,transparent:true,opacity:.87}));
  water.rotation.x=-Math.PI*.5;water.position.set(385,0,-57);scene.add(water);
  const rng=Sierra.seed(100), shimmer=batch();
  for(let i=0;i<340;i++)shimmer.box(i%2?0x7ae2ce:0x2daba8,385+rng()*186-93,.046,-57+rng()*230-115,.6+rng()*3,.04,.143);
  const waves=shimmer.mesh();waves.castShadow=false;scene.add(waves);
  const clouds=batch();
  for(let i=0;i<26;i++){
    const a=6.28*rng(),x=Math.sin(a)*640,z=Math.cos(a)*640,y=127+rng()*237;
    for(let j=0;j<5;j++)clouds.rock(0xffeed4,x+Math.cos(a)*j*37,y+rng()*7,z-Math.sin(a)*j*37,35+rng()*72,3+rng()*10,21,0,a);
  }
  const cloud=clouds.mesh();cloud.castShadow=false;cloud.material=new T.MeshBasicMaterial({color:0xffebce, fog:false,transparent:true,opacity:.81});scene.add(cloud);
  decorate(T,scene,batch);
  const truck=makeTruck(T,batch);scene.add(truck.root);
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
  const dust=Array.from({length:42},()=>{
    const d=new T.Sprite(new T.SpriteMaterial({map:fade,transparent:true,depthWrite:false}));
    d.visible=false;scene.add(d);return d;
  });
  const marks=new T.InstancedMesh(new T.PlaneGeometry(.37,1.21),
    new T.MeshBasicMaterial({color:0x6a392a,transparent:true,opacity:.26,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),280);
  marks.geometry.rotateX(-Math.PI/2);marks.frustumCulled=false;marks.count=0;scene.add(marks);
  const mark=new T.Object3D();
  let trail=0,count=0,index=0,emit=0;
  function particles(car,dt){
    const vel=Math.abs(car.speed),water=car.water;
    emit+=vel*dt*(water?2:1.55);
    if(!car.air && vel>2.3 && emit>1){
      for(const s of [-1,1]){
        const d=dust[index++%dust.length];d.visible=true;
        const x=car.x+s*Math.cos(car.yaw)-1.78*Math.sin(car.yaw),z=car.z+s*Math.sin(car.yaw)+1.78*Math.cos(car.yaw);
        d.position.set(x,water?.19:ground(x,z)+.27,z);
        d.material.color.set(water?0xb7f8ff:car.road?0xffd294:0xffa557);
        d.userData={age:0,vx:s*(.4+rng())*Math.cos(car.yaw),vz:rng()-.5,vy:water?2.63:.51+rng(),
          alpha:water?.76:clamp(vel/58+Math.abs(car.side)*.03,0,.62)};
      }
      emit%=1;
    }
    for(const d of dust)if(d.visible){
      const p=d.userData;p.age+=dt;
      d.scale.setScalar(.43+p.age*2.7);d.material.opacity=p.alpha*(1-p.age/.94);
      d.position.x+=p.vx*dt;d.position.z+=p.vz*dt;d.position.y+=dt*p.vy;
      if(p.age>.94)d.visible=false;
    }
    if(car.travel-trail>.78&&!car.air&&!water){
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
    time+=dt;waves.position.x=2*Math.sin(time);truck.update(car);particles(car,dt);
    light.target.position.set(car.x,car.y,car.z);light.position.set(car.x+62,car.y+72,car.z-44);
    shade.position.set(car.x,ground(car.x,car.z)+.094,car.z);
    shade.rotation.copy(truck.root.rotation);shade.material.opacity=clamp(.86-(car.y-shade.position.y)*.25,.1,.86);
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
    const slope=clamp(car.pitch,-.39,.39);
    const y=car.y+lift-slope*dist*.84;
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
    target.set(car.x+f*10,car.y+(view===2?1.26:1.55)+slope*6.8,car.z-g*10);
    if(blockedView)target.set(car.x+f,car.y+1,car.z-g);
    camera.lookAt(target);
    sky.position.copy(camera.position);cloud.position.set(car.x,0,car.z);
    const fov=(view===2?75:innerWidth<innerHeight?73:62)+Math.min(7,Math.abs(car.speed)*.21);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    first=false;renderer.render(scene,camera);
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  function reset(){
    first=true;marks.count=count=trail=emit=0;
    for(const d of dust)d.visible=false;
  }
  resize();return {draw,resize,reset,three:true};
}
