'use strict';
const T=THREE;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function addMesh(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function canvasMap(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'));const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;return map;
}
async function loadMaps(){
  const loader=new T.TextureLoader();
  const maps={};
  await Promise.all(['alps','fir','grass','forest'].map(async name=>{
    const tex=await loader.loadAsync(window.embeddedMaps?.[name]||'vtt/'+name+'.webp');
    if(name==='forest'||name==='grass'){
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=4;
    }else tex.colorSpace=T.SRGBColorSpace;
    maps[name]=tex;
  }));
  maps.rock=maps.forest.clone();
  maps.rock.colorSpace=T.SRGBColorSpace;
  maps.rock.needsUpdate=true;
  // Isolate each silhouette so branches from its neighbours cannot float beside it.
  const source=maps.fir.image;
  maps.fir=canvasMap(1536,1536,c=>{
    const boundaries=[
      [[0,0],[395,0],[392,795],[366,1110],[320,1254],[0,1254]],
      [[395,0],[800,0],[808,395],[877,698],[946,1254],[320,1254],[366,1110],[392,795]],
      [[800,0],[1254,0],[1254,1254],[946,1254],[877,698],[808,395]]
    ];
    boundaries.forEach((points,j)=>{
      c.save();c.translate(j*512,0);c.scale(490/[395,626,454][j],1536/1254);
      c.translate(-[0,320,800][j]+9,0);c.beginPath();
      points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.clip();c.drawImage(source,0,0);c.restore();
    });
  });
  return maps;
}
function terrainMaterial(maps,shade,start){
  return new T.ShaderMaterial({
    uniforms:{soil:{value:maps.forest},meadow:{value:maps.grass},shade:{value:shade},origin:{value:start}},
    vertexShader:`
    varying vec3 pos, n, data;
    attribute float rockiness;
    varying float slab;
    attribute vec3 surface;
    void main(){
      pos=position; n=normal;data=surface;slab=rockiness;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec3 pos,n,data;
    varying float slab;
    uniform sampler2D soil,meadow,shade;
    uniform float origin;
    void main(){
      vec2 uv=vec2(pos.x,-pos.z);
      vec3 a=texture2D(soil,uv*.27).rgb;
      vec3 b=texture2D(soil,uv.yx*.073).rgb;
      vec3 grass=texture2D(meadow,uv*.115).rgb;
      float edge=data.x+(a.r-.4)*1.32+(b.r-.4)*2.;
      float track=1.-smoothstep(-.4,.4,edge);
      vec3 dirt=(a*.76+b*.24)*vec3(1.49,1.31,1.14);
      dirt*=.85+.2*(1.-smoothstep(-2.,-1.,edge))+.085*sin(data.z*4.+b.r);
      vec3 field=grass*vec3(1.03,1.26,1.1);
      field=mix(field,a*vec3(.85,.89,.76),data.y*.84);
      vec3 shale=vec3(.98,.94,.87)*(a.r*.52+b.r*.63);
      vec3 color=mix(field,mix(dirt,shale,slab),track);
      color=mix(a*vec3(.98,.94,.87),color,smoothstep(.15,.55,n.y));
      float sun=clamp(dot(normalize(n),normalize(vec3(-.72,.92,-.42))),0.,1.);
      float shadow=texture2D(shade,vec2(.5+pos.x/100.,1.-(uv.y-origin+2.)/52.)).a;
      color*=vec3(.66,.7,.76)+sun*vec3(.68,.58,.43);
      color*=mix(vec3(1.),vec3(.48,.55,.68),shadow);
      color*=1.-data.y*.15;
      float d=distance(pos,cameraPosition);
      gl_FragColor=vec4(mix(color,vec3(.73,.8,.84),smoothstep(24.,218.,d)*.91),1.);
    }`
  });
}
function makeTerrain(group,t,maps,shadow,start){
  const points=[],indices=[],surface=[],stone=[];
  const sides=[0,.24,.49,.73,.89,1,1.12,1.27,1.5,1.85,2.4,3.2,4.2,5.6,7.6,10,14,20,29,42,58,87,134,176];
  const offsets=sides.slice(1).reverse().map(x=>-x).concat(sides).map(x=>x*t.width);
  const count=offsets.length;
  for(let j=0;j<=144;j++){
    const s=start+j/3,slabs=t.moduleAt(s)?.type==='slabs';
    offsets.forEach((u,i)=>{
      const p=points.length/3;
      const far=Math.max(0,Math.abs(u)-42);
      const ridge=far*(.052*Math.sin(s*.046+u*.013)+.045*Math.sin(s*.09)-.108);
      points.push(t.center(s)+u,t.ground(s,u)+ridge,-s);
      surface.push(Math.abs(u)-t.width+4*smooth((s-t.length-37)/10)+4*smooth((-s-11)/9),t.forest(s),u);
      stone.push(slabs?.88:0);
      if(j&&i)indices.push(p-count-1,p-count,p,p-count-1,p,p-1);
    });
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('rockiness',new T.Float32BufferAttribute(stone,1));
  geo.setAttribute('surface',new T.Float32BufferAttribute(surface,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const shade=new T.CanvasTexture(shadow);shade.wrapS=T.ClampToEdgeWrapping;
  group.userData.shade=shade;
  addMesh(group,geo,terrainMaterial(maps,shade,start));
}
// Merge the foliage into a few buffers per 48 m section.
function foliage(group,material){
  const points=[],uv=[],colors=[],index=[];
  return {
    plane(x,y,z,w,h,ang,min,max,c){
      const p=points.length/3, dx=Math.cos(ang)*w*.5,dz=Math.sin(ang)*w*.5;
      points.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz);
      uv.push(min,0,max,0,max,1,min,1);
      index.push(p,p+1,p+2,p,p+2,p+3);
      for(let j=0;j<4;j++)colors.push(c,c,c);
    },
    build(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(index);addMesh(group,g,material);
    }
  };
}
function tufts(){
  const r=random(227);
  return canvasMap(256,128,c=>{
    for(let i=0;i<148;i++){
      const x=r()*194+31,h=(r()**2*101+12)*Math.sin(Math.PI*x/256),dx=(r()-.5)*61;
      const grad=c.createLinearGradient(x,128,x,128-h);
      grad.addColorStop(0,'#747733');grad.addColorStop(1,['#96a435','#b7b954','#dfc776','#738528'][i%4]);
      c.fillStyle=grad;c.beginPath();c.moveTo(x-2,128);c.quadraticCurveTo(x,128-h*.66,x+dx,128-h);
      c.quadraticCurveTo(x+4,128-h*.66,x+2,128);c.fill();
      if(i%18===0){c.fillStyle=i%2?'#f8eab9':'#ffce44';c.fillRect(x+dx,126-h,4,4)}
    }
  });
}
function scenery(group,t,maps,start,shadow){
  const mat=(map,alpha)=>new T.MeshBasicMaterial({map,alphaTest:alpha,side:T.DoubleSide,vertexColors:true});
  const trees=foliage(group,mat(maps.fir,.39)),grass=foliage(group,mat(maps.tuft,.41));
  const pen=shadow.getContext('2d');
  pen.scale(shadow.width/100,shadow.height/52);pen.translate(50,2-start);
  const nearRoad=s=>t.gaps.some(g=>g.road&&s>g.s-1&&s<g.s+g.w+1);
  // Neighbouring sections also cast shadows across the seam.
  for(let cell=start-48;cell<=start+48;cell+=48){
    const r=random(2821+cell*67+t.id*725);
    for(let i=0;i<195;i++){
      const s=cell+r()*48,forest=t.forest(s);
      const side=r()<.5?1:-1;
      const u=side*(t.width+1.9+r()**1.36*33);
      const wx=t.center(s)+u;
      const fringe=s<-28||s>t.length+57;
      if(!fringe&&(Math.abs(wx-cableX)<7||(s<20&&Math.abs(wx-13)<15)||
        (s>t.length-29&&Math.abs(wx-cableX)<12)))continue;
      if(nearRoad(s)||(!fringe&&(r()>forest*.83+.145||(!forest&&Math.abs(u)<9&&s>6))))continue;
      const x=t.center(s)+u,h=6+r()*13,w=h*(.30+r()*.115);
      const j=r()<.37?2:r()<.57?0:1;
      const [a,b]=[[0,.332],[.334,.665],[.668,.999]][j];
      const angle=(r()-.5)*1.14,light=.54+r()*.61;
      if(cell===start){
        const y=t.ground(s,u)-.36;
        trees.plane(x,y,-s,w,h,angle,a,b,light);
        trees.plane(x,y,-s,w*.91,h,angle+Math.PI*.5,a,b,light*.87);
      }
      pen.save();pen.translate(x,s);pen.rotate(-1.04);pen.scale(1,-1);
      pen.drawImage(maps.fir.image,a*1536,0,(b-a)*1536,1536,-w*.58,-h*1.14,w*1.16,h*1.14);
      pen.restore();
    }
  }
  trees.build();
  const r=random(999+start*71);
  for(let i=0;i<2320;i++){
    const s=start+r()*48,forest=t.forest(s),u=(r()<.5?1:-1)*(t.width-.19+13*r()**2.5);
    if((s>t.length-3&&Math.abs(t.center(s)+u-cableX)<13)||s<6||nearRoad(s)||r()<forest*.81)continue;
    const h=(.18+r()*.52)*clamp((Math.abs(u)-t.width+.5)*.8,.27,1);
    grass.plane(t.center(s)+u,t.ground(s,u)-.086,-s,h*1.52,h,(r()-.5)*2.9,0,1,(.75+r()*.58)*(1-forest*.6));
  }
  grass.build();
}
function objects(group,t,maps,start,shadow){
  const r=random(199+start*19+t.id*41),pen=shadow.getContext('2d');
  const batches={stone:[],post:[],paint:[],white:[],asphalt:[],wood:[]};
  const paint=t.rank===3?0x202226:t.hex;
  const colors={stone:0xfffaff,post:0x825a37,paint,white:0xfff8dd,asphalt:0x424442,wood:0xb78b5e};
  function block(type,x,y,z,w,h,d,angle=0){
    const o=new T.Object3D(); o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle;
    if(type==='stone')o.rotation.set(r()*.45,r()*5,r()*.34);
    o.updateMatrix();batches[type].push(o.matrix);
  }
  function shadowAt(x,s,w,d){
    pen.fillStyle='#0009';pen.beginPath();pen.ellipse(x+.09,s+.08,w,d,0,0,Math.PI*2);pen.fill();
  }
  function rock(s,u,size){
    const x=t.center(s)+u,y=t.ground(s,u);
    block('stone',x,y+size*.12,-s,size,size*(.58+r()*.52),size*.86);
    shadowAt(x,s,size*1.14,size*.94);
  }
  for(let i=0;i<64;i++){
    const s=start+r()*48,edge=i%3;
    if(s<10||s>t.length-6||t.gaps.some(g=>s>g.s&&s<g.s+g.w))continue;
    const u=(r()<.5?1:-1)*(edge?t.width-.21+r()**2*10:r()*t.width);
    rock(s,u,edge?.04+r()**4*Math.min(.99,Math.max(.09,Math.abs(u)-t.width)):.018+r()*.039);
  }
  for(const o of t.hazards){
    if(o.s<start||o.s>=start+48)continue;
    if(!o.root){rock(o.s,o.u,o.r);continue}
    const path=[];
    for(let i=-5;i<=5;i++){
      const s=o.s+i*.058+.085*Math.sin(i*1.7),u=o.u+o.r*i/5;
      path.push(vec(t.center(s)+u,t.ground(s,u)+.026,-s));
      shadowAt(t.center(s)+u,s,.21,.12);
    }
    const root=new T.CatmullRomCurve3(path);
    addMesh(group,new T.TubeGeometry(root,24,.083,7),new T.MeshLambertMaterial({color:0x694129}));
  }
  function board(s,u,y,w,h,txt,bg){
    const map=canvasMap(512,128,c=>{
      c.fillStyle=bg;c.fillRect(0,0,512,128);
      c.fillStyle='#fff';c.font='italic 900 78px Arial';c.textAlign='center';c.fillText(txt,256,92,478);
    });
    const sign=addMesh(group,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),t.center(s)+u,y,-s);
    sign.position.z+=w>3?.255:.105;sign.userData.ownMap=true;
  }
  const here=s=>s>=start&&s<start+48;
  t.gates.forEach((s,i)=>{
    if(!here(s))return;
    const x=t.center(s),y=t.surface(s),width=t.width+.28;
    for(const dir of [-1,1]){
      block('white',x+dir*width,y+1.5,-s,.12,4.4,.12);
      block('paint',x+dir*width,y+2.55,-s,.17,1.12,.17);
    }
    board(s,0,y+3.46,width*2+.18,.58,'CONTRÔLE   '+(i+1),'#106857');
  });
  for(let s=start;s<start+48;s+=12){
    if(s<10||s>t.length-1||t.moduleAt(s)||t.gaps.some(g=>s>=g.s&&s<=g.s+g.w))continue;
    for(const dir of [-1,1]){
      const u=dir*(t.width+.36),x=t.center(s)+u,y=t.ground(s,u);
      block('post',x,y+.44,-s,.106,1.08,.106);
      block('white',x,y+.9,-s,.126,.21,.126);
      block('paint',x,y+.91,-s,.129,.15,.129);
      shadowAt(x,s,.17,.12);
    }
  }
  for(const g of t.gaps){
    if(!g.canadian&&here(g.s-13)){
      const s=g.s-13,u=t.width+.47,y=t.ground(s,u);
      block('post',t.center(s)+u,y+.83,-s,.1,1.75,.1);
      board(s,u,y+1.61,1.6,.5,g.road?'ROAD GAP':g.label.toUpperCase(),'#b94509');
    }
    if(!here(g.s))continue;
    if(g.road){
      const s=g.s+g.w*.5,y=t.base(s)-1.21,d=g.w-1.42;
      block('asphalt',t.center(s),y-.15,-s,85,.30,d);
      for(const side of [-1,1]){
        for(const edge of [-1,1]){
          const z=-s+edge*(d/2-.48);
          const x=t.center(s)+side*12;
          block('white',x,y+.65,z,13,.19,.09);
          for(let n=-6;n<=6;n+=3)block('post',x+n,y+.29,z,.12,.76,.14);
        }
      }
      for(const side of [-1,1])block('white',t.center(s),y+.008,-s+side*(d/2-.29),85,.016,.105);
      for(let x=-42;x<42;x+=5)block('white',t.center(s)+x,y+.008,-s,2.4,.016,.104);
    }
    if(t.id&&!g.canadian)for(let i=0;i<=22;i++){
      const s=g.s-i*.22;
      block('wood',t.center(s),t.ground(s)-.031,-s,t.width*1.56,.19,.207);
    }
  }
  for(const m of t.modules){
    if(m.type==='start'||!here(m.s-8))continue;
    const s=m.s-8,u=-(t.width+.68),y=t.ground(s,u);
    block('post',t.center(s)+u,y+.83,-s,.1,1.75,.1);
    board(s,u,y+1.58,1.68,.46,m.label.toUpperCase(),'#26322c');
  }
  if(here(t.length)){
    const s=t.length,y=t.ground(s),w=t.width+1;
    for(let dir of [-1,1])block('paint',t.center(s)+dir*w,y+2,-s,.42,5,.45);
    block('paint',t.center(s),y+4,-s,w*2,.9,.42);
    board(s,0,y+4,3.5,.87,'ARRIVÉE','#16201c');
  }
  for(const [type,items] of Object.entries(batches)){
    if(!items.length)continue;
    const stone=type==='stone';
    const mesh=new T.InstancedMesh(stone?new T.DodecahedronGeometry(1,1):new T.BoxGeometry(),
      new T.MeshLambertMaterial({color:colors[type],map:stone?maps.rock:null,flatShading:true}),items.length);
    items.forEach((m,i)=>{
      mesh.setMatrixAt(i,m);
      if(type==='wood')mesh.setColorAt(i,new T.Color().setScalar(.65+r()*.49));
      if(stone)mesh.setColorAt(i,new T.Color().setScalar(.64+r()*.94));
    });
    group.add(mesh);
  }
}
function disposeGroup(group){
  group.traverse(o=>{
    if(o.userData.ownMap)o.material.map.dispose();
    o.userData.shade?.dispose();
    if(o.isInstancedMesh)o.dispose();
    o.geometry?.dispose();o.material?.dispose();
  });
  group.removeFromParent();
}
function makeWorld(maps){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1,.045,330);
  scene.fog=new T.Fog(0xb7c9d6,24,201);
  scene.background=new T.Color(0x9bc7ed);
  scene.add(new T.HemisphereLight(0xfff6e8,0xb8a78c,1.48));
  const key=new T.DirectionalLight(0xffe6bd,2.22);key.position.set(-7,10,-4);scene.add(key);
  maps.tuft=tufts();maps.timber=timberTexture();
  maps.alps.wrapS=T.MirroredRepeatWrapping;
  const sky=addMesh(scene,new T.CylinderGeometry(211,211,1420,100,1,true),
    new T.ShaderMaterial({
      side:T.BackSide,uniforms:{panorama:{value:maps.alps}},
      vertexShader:`varying vec2 vUV;
        void main(){vUV=vec2(uv.x*1.52-.26,uv.y*5.-2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUV;uniform sampler2D panorama;
        void main(){
          vec3 sky=texture2D(panorama,vUV).rgb;
          sky=mix(sky,vec3(.076,.263,.53),smoothstep(.88,1.12,vUV.y));
          gl_FragColor=vec4(sky,1.);
          #include <colorspace_fragment>
        }`
    }));

  // A lap bar and footrest stay attached to the passenger during the ascent.
  const rail=new T.Group(),parts=builders(rail);
  parts.rod(aluminium,vec(-1.27,-.441,-.82),vec(1.27,-.441,-.82),.026);
  for(const d of [-1,1]){
    parts.rod(steel,vec(.16*d,-.441,-.82),vec(.61*d,-.441,-.82),.036);
    parts.rod(aluminium,vec(.68*d,-.44,-.82),vec(.68*d,-1.1,-.77),.022);
    parts.rod(aluminium,vec(1.26*d,-.44,-.82),vec(1.26*d,.82,-.63),.025);
  }
  parts.put(steel,vec(0,-.441,-.815),.295,.109,.066);
  parts.sign(vec(0,-.44,-.779),.277,.081,'LES CRÊTES','#1b2628','#d2ff43');
  parts.build();camera.add(rail);scene.add(camera);
  const chunks=new Map();
  let lift;
  function clear(){
    chunks.forEach(disposeGroup);chunks.clear();
    if(lift)disposeGroup(lift);
    lift=null;
  }
  function update(b,chase){
    const t=b.track,riding=b.phase==='lift',sight=riding?liftPosition(b):b.s;
    if(!lift){lift=makeLift(t);scene.add(lift)}
    lift.userData.move(sight,b);
    const base=Math.floor(sight/48)*48;
    const first=Math.max(-96,base-(riding?192:48)),last=Math.min(t.length+115,base+(riding?48:192));
    for(const [s,g] of chunks)if(s<first||s>last){disposeGroup(g);chunks.delete(s)}
    for(let s=first;s<=last;s+=48){
      if(chunks.has(s))continue;
      const group=new T.Group(),shadow=document.createElement('canvas');
      shadow.width=1024;shadow.height=512;
      scenery(group,t,maps,s,shadow);
      objects(group,t,maps,s,shadow);
      buildModules(group,t,maps,s,shadow);
      makeTerrain(group,t,maps,shadow,s);
      chunks.set(s,group);scene.add(group);
    }
    rail.visible=riding;
    if(riding){
      const s=sight,y=liftHeight(t,s)-2.01;
      camera.position.set(cableX-lane,y,-s);
      camera.rotation.set(Math.atan((liftHeight(t,s-8)-liftHeight(t,s+8))/16)-.15,
        Math.PI-.15*Math.sin(b.lift*Math.PI*3),.015*Math.sin(b.lift*33),'YXZ');
    }else{
      const s=b.s,x=t.center(s)+b.u,grade=t.incline(s);
      const tilt=(t.surface(s+2)-t.surface(s-1)+3*grade)*.057;
      const pitch=-Math.atan(grade)-(.075+.072*smooth(s/9))+clamp(tilt,-.098,.089);
      camera.position.set(x,(b.eye??b.y)+1.54-b.kick,-s);
      camera.rotation.set(pitch+(b.air?b.vy*.015:0),-Math.atan((t.center(s+6)-t.center(s))/6+b.side*.047),-b.lean*.64,'YXZ');
    }
    if(!riding&&chase){
      const s=b.s,x=t.center(s)+b.u,heading=Math.atan(t.slope(s)*.86+b.side*.036);
      const distance=camera.aspect<.87?4.7:3.85;
      const back=s-distance*Math.cos(heading);
      camera.position.set(x-distance*Math.sin(heading)+.58,Math.max(t.surface(back)+2.05,(b.eye??b.y)+2.16+t.incline(s)*distance),-back);
      camera.lookAt(x+Math.sin(heading)*2.7,(b.eye??b.y)+1.21-t.incline(s)*2.7,-s-2.7*Math.cos(heading));
    }
    sky.position.copy(camera.position);sky.position.y-=8;
  }
  return {scene,camera,clear,update};
}
