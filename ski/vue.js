function alpineView(canvas,image,pine,onLost){
  const W=Massif,T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.065,1800);
  const relief=createRelief(T,scene,image,pine),player=makeSkier(T);
  const {sin,cos,min,max,abs}=Math;
  scene.add(player.root);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()},{once:true});
  // Soft contact under the boots, also visible with real-time shadows switched off.
  const pad=document.createElement('canvas');pad.width=pad.height=128;
  const pc=pad.getContext('2d'),f=pc.createRadialGradient(64,64,0,64,64,64);
  f.addColorStop(0,'rgba(255,255,255,.9)');f.addColorStop(.52,'rgba(255,255,255,.43)');f.addColorStop(1,'rgba(255,255,255,0)');
  pc.fillStyle=f;pc.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(pad),shadow=new T.Mesh(new T.PlaneGeometry(1.16,2.88),
      new T.MeshBasicMaterial({map:tex,color:0x264771,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  scene.add(shadow);
  // Twin tracks use world-space ribbon segments. Break the line on jumps and respawns.
  const maxTracks=480,tracks=new Float32Array(maxTracks*36),traceGeo=new T.BufferGeometry();
  const attr=new T.BufferAttribute(tracks,3).setUsage(T.DynamicDrawUsage);
  traceGeo.setAttribute('position',attr);
  const trace=new T.Mesh(traceGeo,new T.MeshBasicMaterial({color:0x4470a4,transparent:true,opacity:.39,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}));
  trace.frustumCulled=false;scene.add(trace);
  let prev=null,idx=0;
  function snowLines(s,menu){
    if(s.air||s.crash||menu){prev=null;return}
    const {x,d,angle}=s,length=prev?Math.hypot(x-prev.x,d-prev.d):1;
    if(length<.33)return;
    const pairs=[];
    for(const dir of [-1,1])for(const side of [-1,1]){
      const dx=dir*(.174+.047*s.brake)+side*(s.on?.041:.076);
      const u=x+cos(angle)*dx,b=d-sin(angle)*dx;
      pairs.push([u,W.height(u,b)+.047,-b])
    }
    if(prev&&length<5){
      let offset=(idx++%maxTracks)*36;
      for(let j=0;j<=2;j+=2){
        for(const v of [prev.pairs[j],pairs[j],pairs[j+1],prev.pairs[j],pairs[j+1],prev.pairs[j+1]]){
          tracks.set(v,offset);offset+=3
        }
      }
      attr.needsUpdate=true;
    }
    prev={x,d,pairs}
  }
  const flakesN=340,flakes=Array.from({length:flakesN},()=>({life:0}));
  const flakeGeo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(flakesN*3),3).setUsage(T.DynamicDrawUsage);
  flakeGeo.setAttribute('position',points);
  const cloud=new T.Points(flakeGeo,new T.PointsMaterial({map:tex,color:0xffffff,size:.285,transparent:true,opacity:.68,depthWrite:false}));
  cloud.frustumCulled=false;scene.add(cloud);
  function spray(s,dt){
    const power=min(1,s.speed/19)*(.13+.81*abs(s.turn)+s.brake+(s.on?0:.46))+s.impact;
    let emit=s.air?0:Math.ceil(power*dt*510);
    flakes.forEach((f,i)=>{
      if(f.life<=0&&emit>0){
        emit--;
        const dir=Math.random()<.5?1:-1,lat=dir*.185,dx=(dir*1.6-s.turn*3.1)*Math.random();
        f.x=s.x+cos(s.angle)*lat-.38*sin(s.angle);f.z=-s.d+sin(s.angle)*lat+.38*cos(s.angle);
        f.y=s.y+.26;f.vx=dx+sin(s.angle)*s.speed*.26;f.vy=.17+Math.random()*(.65+power*2.7);f.vz=-cos(s.angle)*s.speed*.26;
        f.life=.1+.43*Math.random();
      }
      if(f.life>0){
        f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vy-=11.4*dt;f.life-=dt;
        points.setXYZ(i,f.x,f.y,f.z)
      }else points.setXYZ(i,0,-3000,0)
    });
    points.needsUpdate=true
  }
  let w,h,ratio,quality=1,yaw=0,incline=0,baseY=0,lastD=-100,lastX=0,lastMenu;
  function resize(){
    w=innerWidth;h=innerHeight;camera.aspect=w/h;
    ratio=min(devicePixelRatio||1,1.66,Math.sqrt(1800000/(w*h)))*quality;
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.updateProjectionMatrix()
  }
  resize();
  function draw(s,dt,time,menu,cam){
    const jump=s.air>0,ground=W.height(s.x,s.d);
    const snap=menu!==lastMenu||s.d<lastD||abs(s.x-lastX)>6||abs(lastD-s.d)>7;
    if(snap||menu){prev=null;if(s.d<1){tracks.fill(0);attr.needsUpdate=true}}
    lastD=s.d;lastX=s.x;lastMenu=menu;
    const [gx,gd]=W.gradient(s.x,s.d,.87);
    const pitch=Math.atan(gd*cos(s.angle)+gx*sin(s.angle));
    const bank=Math.atan(gx*cos(s.angle)-gd*sin(s.angle));
    const p=player.root;p.position.set(s.x,s.y+.012,-s.d);
    player.pose(s,pitch,bank,time,menu);p.visible=menu||cam!==2;
    shadow.position.set(s.x,ground+.061,-s.d);shadow.rotation.set(pitch-Math.PI/2,-s.angle,0,'YXZ');
    shadow.material.opacity=.47/(1+Math.max(0,s.y-ground)*2);
    spray(s,dt);snowLines(s,menu);
    camera.clearViewOffset();
    if(menu){
      const portrait=w/h<.96,angle=.32+sin(time*.12)*.043;
      const back=portrait?5.35:3.34;
      camera.position.set(s.x-sin(angle)*back,s.y+1.54+.032*sin(time*.27),-s.d+cos(angle)*back);
      camera.fov=portrait?56:49;
      camera.lookAt(s.x,s.y+1.155,-s.d);
      camera.setViewOffset(w,h,-w*(portrait?.18:.181),h*(portrait?.235:.006),w,h);
    }else{
      const floating=cam===1,first=cam===2;
      const speed=s.speed/36;
      const follow=floating?6.75:first?.13:4.08+.68*speed;
      yaw=W.mix(yaw,s.angle*(first?.84:.68),snap?1:1-Math.exp(-dt*5.7));
      const slope=Math.atan((W.height(s.x+sin(yaw)*10,s.d+cos(yaw)*10)-ground)/10);
      incline=W.mix(incline,W.clamp(slope,-.76,.25),snap?1:1-Math.exp(-dt*5.15));
      baseY=W.mix(baseY,s.y,snap?1:1-Math.exp(-dt*29));
      const x=s.x-sin(yaw)*follow,d=s.d-cos(yaw)*follow;
      const extra=floating?3.62:first?1.44:1.88;
      const y=max(W.height(x,d)+extra*.65,baseY+extra-Math.tan(incline)*follow);
      camera.position.set(x,y,-d);
      camera.fov=(floating?62:first?73:57)+speed*6;
      const look=first?incline+.035:Math.atan2(s.y+(floating?2.54:1.46)-y,follow);
      camera.rotation.order='YXZ';camera.rotation.set(look,-yaw,-s.turn*(first?.134:.043),'YXZ');
      if(!first)camera.setViewOffset(w,h,0,-h*(floating?.038:.026),w,h);
    }
    camera.updateProjectionMatrix();
    relief.update(s,camera,menu);
    renderer.render(scene,camera);
  }
  function optimise(){
    if(quality<=.64)return;
    quality-=.20;resize();
    if(quality<.7){renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
  }
  return {draw,resize,optimise}
}
