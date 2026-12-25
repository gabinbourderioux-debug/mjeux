'use strict';
// Reuse primitives and bake the fixed details of a model into one draw call.
function modelKit(T){
  const cube=new T.BoxGeometry(), stone=new T.DodecahedronGeometry(1,0);
  const shapes=new Map();
  function tube(top,bottom,sides){
    const k=[top,bottom,sides].join('-');
    if(!shapes.has(k))shapes.set(k,new T.CylinderGeometry(top,bottom,1,sides));
    return shapes.get(k);
  }
  const matte=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  function batch(){
    const pos=[],rgb=[],v=new T.Vector3(),mat=new T.Matrix4(),q=new T.Quaternion(),t=new T.Euler(),s=new T.Vector3(),c=new T.Color();
    function add(geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      q.setFromEuler(t.set(rx,ry,rz,'YXZ'));
      mat.compose(v.set(x,y,z),q,s.set(w,h,d));c.set(col);
      const a=geo.attributes.position, ix=geo.index, len=ix?ix.count:a.count;
      for(let j=0;j<len;j++){
        v.fromBufferAttribute(a,ix?ix.getX(j):j).applyMatrix4(mat);
        pos.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b);
      }
    }
    function box(...a){add(cube,...a)}
    function cyl(col,x,y,z,r,h,sides=12,rx=0,ry=0,rz=0,ratio=1){
      add(tube(ratio,1,sides),col,x,y,z,r,h,r,rx,ry,rz);
    }
    function rock(...a){add(stone,...a)}
    function mesh(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.computeVertexNormals();
      const obj=new T.Mesh(g,matte);obj.castShadow=obj.receiveShadow=true;
      return obj;
    }
    return {box,cyl,rock,mesh,add};
  }
  return batch;
}
function makeTruck(T,batch,environment){
  const root=new T.Group(), body=new T.Group(), wheels=[],lights=[];
  const cab=batch(), {cyl}=cab, pi=Math.PI;
  // Chamfer the edges of the sheet metal and trim before merging the body.
  const shapes=new Map();
  function box(color,x,y,z,w,h,d,...angles){
    const radius=Math.min(.076,w*.21,h*.21,d*.21);
    if(radius<.012)return cab.box(color,x,y,z,w,h,d,...angles);
    const code=[w,h,d].join('/');
    if(!shapes.has(code)){
      const geo=new T.BoxGeometry(w,h,d,4,4,4);
      const p=geo.attributes.position,half=new T.Vector3(w/2,h/2,d/2).addScalar(-radius);
      const lo=half.clone().negate(),q=new T.Vector3(),v=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);q.copy(v).clamp(lo,half);
        v.sub(q).normalize().multiplyScalar(radius).add(q);
        p.setXYZ(i,v.x,v.y,v.z);
      }
      shapes.set(code,geo);
    }
    cab.add(shapes.get(code),color,x,y,z,1,1,1,...angles);
  }
  const yellow=0xffac05, trim=0x171b1e, rubber=0x191816, steel=0x939594,glass=0x142126;
  // Chassis, guards, body shell and roof.
  box(trim,0,.62,0,1.83,.34,4.16);
  box(yellow,0,1.09,0,2.1,.77,4.34);
  box(yellow,0,1.46,-1.55,2.04,.17,1.22);
  box(0xe7920c,0,1.51,-1.46,1.48,.13,.98);
  box(trim,0,1.84,.58,2,.87,2.96);
  box(glass,0,1.86,.55,2.02,.72,2.98);
  box(yellow,0,2.27,.55,2.12,.13,3.14);
  box(glass,0,1.88,-.96,1.96,.79,.07,-.24);
  box(yellow,0,1.86,2.063,2.08,.88,.12);
  box(trim,0,1.86,2.136,1.88,.75,.03);
  box(glass,0,1.86,2.16,1.78,.65,.025);
  for(let j=0;j<7;j++)box(0x374343,0,1.6+j*.075,2.177,1.76,.005,.006);
  box(trim,.43,1.641,2.192,.81,.023,.024,0,0,.112);
  box(0x282b30,.73,1.655,2.195,.078,.073,.03);
  box(trim,0,2.217,2.145,.56,.066,.054);
  box(0xfa2820,0,2.217,2.181,.48,.042,.024);
  box(trim,-.94,1.95,2.144,.065,.09,.04);
  box(trim,0,.47,1.3,1.93,.165,.16);
  cyl(trim,0,.48,1.33,.23,.38,16,pi/2);
  cyl(0x858782,.9,.42,2.146,.075,.37,16,pi/2);
  cyl(0x161821,.9,.42,2.335,.055,.014,16,pi/2);
  box(trim,0,1.85,2.18,.06,.65,.035);
  for(const sign of [-1,1]){
    box(yellow,sign*.984,1.865,-.961,.09,.86,.1,-.24);
    for(const z of [-.87,.42,.55,1.99])box(yellow,sign*1.014,1.84,z,.06,.84,.09);
    box(trim,sign*1.041,1.47,.45,.05,.07,3.2);
    box(trim,sign*1.07,1.34,.18,.045,.055,.25);
    box(trim,sign*1.13,1.64,-.74,.34,.06,.09);
    box(trim,sign*1.25,1.72,-.74,.2,.26,.12);
    box(steel,sign*1.25,1.72,-.67,.16,.22,.025);
    box(trim,sign*1.08,.63,0,.29,.12,1.63);
    for(const z of [-.836,.5,1.88])box(0x7d5014,sign*1.053,1.099,z,.016,.735,.012);
    for(const z of [-.67,.67])box(trim,sign*1.063,.963,z,.02,.065,.12);
    box(trim,sign*1.056,.84,0,.029,.069,4.27);
    box(0xb6490e,sign*1.058,1.34,1.22,.024,.041,1.62);
    box(trim,sign*1.057,1.265,1.378,.025,.096,1.373);
    box(trim,sign*1.05,.48,1.955,.419,.53,.06,-.12);
    box(0x4c4946,sign*1.05,.595,1.997,.39,.038,.015);
    for(let i=0;i<5;i++)box(0x343b3c,sign*1.056,1.324,-1.13-i*.07,.027,.136,.043,.19);
    for(const z of [-1.4,1.4]){
      box(trim,sign*1.034,1.165,z,.439,.16,1.16);
      for(const m of [-1,1])box(trim,sign*1.034,.97,z+m*.581,.44,.16,.53,m*1.04);
    }
    box(trim,sign*.965,1.09,2.191,.21,.65,.14);
    box(0xffaf27,sign*.965,1.33,2.27,.164,.1,.036);
    box(0xe63420,sign*.965,1.145,2.27,.164,.22,.036);
    box(0xf6efdb,sign*.965,.965,2.27,.164,.09,.036);
    box(0xb22014,sign*.965,.858,2.27,.164,.087,.036);
    const bulb=new T.Mesh(new T.BoxGeometry(.14,.18,.02),new T.MeshBasicMaterial({color:0xe63420}));
    bulb.position.set(sign*.965,1.144,2.298);body.add(bulb);lights.push(bulb);
    box(trim,0,.65,sign*2.206,2.31,.24,.28);
    box(steel,0,.68,sign*2.355,1.52,.083,.025);
    box(trim,sign*.65,.64,sign*2.314,.16,.37,.18);
    box(0xec5321,sign*.63,.443,sign*2.27,.11,.14,.12);
    box(trim,sign*.87,2.43,.5,.058,.158,2.75);
    box(steel,sign*.87,2.52,.5,.05,.052,2.75);
    for(const z of [-.77,.5,1.82])box(trim,sign*.82,2.36,z,.1,.22,.09);
  }
  for(let i=0;i<8;i++)box(trim,0,2.406,-.77+i*.37,1.79,.075,.105);
  for(const z of [-.85,1.85])box(trim,0,2.49,z,1.79,.087,.07);
  box(0x64623c,-.41,2.64,.71,.75,.39,1.61);
  box(0xb5341a,.425,2.64,.94,.75,.39,1.15);
  for(const z of [.1,1.42])box(trim,-.41,2.65,z,.77,.41,.062);
  for(const x of [.21,.6])box(trim,x,2.65,.94,.06,.41,1.16);
  cyl(0xbf8041,.4,2.63,-.04,.176,.78,12,0,0,pi/2);
  box(trim,0,1.16,-2.18,2,.53,.08);
  for(const y of [1,1.14,1.28])box(steel,0,y,-2.23,1.05,.036,.035);
  for(const x of [-.73,.73,-.235,.235]){
    cyl(trim,x,2.565,-.85,.152,.19,16,pi/2);
    cyl(0xfff0bf,x,2.565,-.96,.125,.043,16,pi/2);
    if(Math.abs(x)>.5){
      cyl(steel,x,1.16,-2.237,.226,.083,24,pi/2);
      cyl(0xffecc9,x,1.16,-2.264,.202,.084,24,pi/2);
      for(let j=-2;j<=2;j++)box(0xdacbad,x+j*.065,1.16,-2.308,.006,.26,.004);
    }
  }
  // Rear fuel can, cross-braces, antenna and spare tyre.
  box(0xba301d,-.58,1.223,2.298,.435,.684,.227);
  for(const a of [-.53,.53])box(0xed5429,-.58,1.223,2.416,.041,.65,.035,0,0,a);
  box(trim,-.58,1.604,2.298,.27,.078,.11);
  box(trim,-.58,1.32,2.43,.461,.065,.037);
  cyl(trim,-.92,2.72,1.97,.012,1.1,6,-.13);
  for(let i=0;i<5;i++){
    box(0x40473c,-.41,2.604,.15+i*.298,.767,.28,.036);
    box(0x914029,.425,2.608,.476+i*.226,.76,.287,.038);
  }
  for(const x of [-.62,-.19,.236,.635]){
    box(trim,x,2.65,x<0?.71:.94,.043,.398,x<0?1.64:1.21);
    box(steel,x,2.68,x<0?1.539:1.556,.072,.054,.024);
  }
  for(const x of [-.65,.65]){
    cyl(steel,x,.56,2.392,.032,.06,8,pi/2);
    cyl(steel,x,.72,2.392,.032,.06,8,pi/2);
    cyl(trim,x,.634,-2.382,.078,.11,10,pi/2);
    cyl(steel,x,.634,-2.448,.028,.03,8,pi/2);
  }
  const shell=cab.mesh();
  const enamel=new T.MeshPhongMaterial({vertexColors:true,shininess:54,specular:0x454239,
    envMap:environment,combine:T.MixOperation,reflectivity:.082});
  // Paint picks up mud and sand near the wheel wells as the vehicle moves.
  const grime={value:.12};
  enamel.onBeforeCompile=shader=>{
    shader.uniforms.grime=grime;
    shader.vertexShader='varying vec3 panelPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npanelPosition=position;');
    shader.fragmentShader='varying vec3 panelPosition;uniform float grime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=panelPosition;
      vec2 pt=vec2(q.x+q.z,q.y)*vec2(60.,90.);
      float spray=fract(sin(dot(floor(pt),vec2(32.4,67.26)))*731.91);
      float streak=fract(sin(dot(floor(pt/vec2(2.,6.)),vec2(12.989,78.233)))*5436.83);
      float h=q.y-.14*sin(q.z*5.+q.x*2.)-.08*streak;
      float dirt=grime*(1.-smoothstep(.48,1.48,h))*smoothstep(.33,1.,spray*.75+streak*.6);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.086,.049),dirt*.91);
    `);
  };
  shell.material=enamel;body.add(shell);root.add(body);
  const surface=shell.geometry.attributes.position,original=surface.array.slice();
  const paint=shell.geometry.attributes.color,baseColors=paint.array.slice();
  const decals=document.createElement('canvas');decals.width=384;decals.height=96;
  const ctx=decals.getContext('2d');
  ctx.fillStyle='#171d1e';ctx.fillRect(0,0,384,96);ctx.strokeStyle='#e2d5a9';ctx.lineWidth=4;ctx.strokeRect(5,5,374,86);
  ctx.fillStyle='#ffeaca';ctx.font='bold 69px monospace';ctx.textAlign='center';ctx.fillText('DL • 4X4',192,72);
  const plate=new T.Mesh(new T.PlaneGeometry(.834,.204),new T.MeshBasicMaterial({map:new T.CanvasTexture(decals)}));
  plate.position.set(-.017,.65,2.397);body.add(plate);
  const windowPane=new T.Mesh(new T.PlaneGeometry(1.748,.598),
    new T.MeshPhongMaterial({color:0x09161d,envMap:environment,combine:T.MixOperation,reflectivity:.41,shininess:98}));
  windowPane.position.set(0,1.86,2.178);body.add(windowPane);
  const cracks=new T.BufferGeometry(),lines=[],random=Sierra.seed(10093);
  for(let j=0;j<13;j++){
    let x=-.48,y=1.97;
    for(let i=0;i<6;i++){
      const u=x+Math.sin(j*.49+random()*.47)*.067,v=y+Math.cos(j*.49+random()*.52)*.055;
      if(u<-.862||v>2.14||v<1.6)break;
      lines.push(x,y,2.209,u,v,2.209);x=u;y=v;
    }
  }
  cracks.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  const fracture=new T.LineSegments(cracks,new T.LineBasicMaterial({color:0xd9e7ea,transparent:true,opacity:.8}));
  body.add(fracture);
  let deformed='';
  function deform(c){
    const key=c.dents.join('/');
    if(key===deformed)return;
    deformed=key;
    const [front,rear,right,left]=c.dents;
    for(let i=0;i<original.length;i+=3){
      const x=original[i],y=original[i+1],z=original[i+2];
      const side=x>0?right:left;
      const wind=Sierra.smooth(.78,2.21,Math.abs(z))*(z>0?rear:front);
      const dent=side*Sierra.smooth(.5,1.075,Math.abs(x))*(1-Sierra.smooth(1.3,2.3,Math.abs(z)));
      const crumple=(1-Sierra.smooth(1.4,1.93,y));
      const amount=(wind+dent)*crumple;
      const fold=Math.sin(9*y+4*x+z*2.7)*.5+Math.cos(x*7+y*6)*.5;
      surface.array[i]=x-Math.sign(x)*dent*crumple*(.203+.089*fold);
      surface.array[i+1]=y+amount*(fold*.116+(y>1.3?.066:-.07));
      surface.array[i+2]=z-Math.sign(z)*wind*crumple*(.37+.124*fold);
      const scuff=amount*Math.max(0,.64+fold*.36);
      for(let j=0;j<3;j++)paint.array[i+j]=Sierra.mix(baseColors[i+j],.047,scuff);
    }
    surface.needsUpdate=paint.needsUpdate=true;shell.geometry.computeVertexNormals();
    fracture.visible=c.damage>=32;
    plate.rotation.z=-rear*.24;plate.position.z=2.397-.293*rear;
    spare.position.z=2.363-.29*rear;spare.rotation.x=.18*rear;
  }
  const tyre=batch();
  const sidewall=new T.LatheGeometry([
    [.268,-.211],[.382,-.235],[.469,-.215],[.509,-.185],[.519,-.122],
    [.519,.122],[.509,.185],[.469,.215],[.382,.235],[.268,.211]
  ].map(p=>new T.Vector2(...p)),48);
  tyre.add(sidewall,rubber,0,0,0,1,1,1,0,0,pi/2);
  for(let i=0;i<36;i++){
    const a=pi*i/18;
    for(const j of [-1,1]){
      const b=a+j*.029;
      tyre.box(0x272623,.102*j,.529*Math.cos(b),.529*Math.sin(b),.191,.046,.069,b,j*.22);
      tyre.box(0x20201f,.195*j,.494*Math.cos(a),.494*Math.sin(a),.059,.078,.059,a,j*.19);
    }
  }
  for(const side of [-1,1]){
    for(const [color,x,r] of [[trim,.216,.423],[steel,.228,.319],[rubber,.24,.273],[steel,.257,.117],[trim,.274,.087]])
      tyre.cyl(color,x*side,0,0,r,.032,20,0,0,pi/2);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      tyre.box(0x878581,.251*side,.184*Math.cos(a),.184*Math.sin(a),.03,.185,.054,a);
      tyre.cyl(0xcfccae,.284*side,.089*Math.cos(a),.089*Math.sin(a),.015,.041,6,0,0,pi/2);
      tyre.cyl(0xc9bb9a,.255*side,.292*Math.cos(a),.292*Math.sin(a),.01,.035,6,0,0,pi/2);
    }
  }
  const wheel=tyre.mesh(), spare=wheel.clone();spare.rotation.y=pi/2;
  wheel.material=new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x2c2b28});
  spare.material=wheel.material;
  spare.position.set(.248,1.37,2.363);body.add(spare);
  for(const x of [-1.023,1.023])for(const z of [-1.4,1.4]){
    const pivot=new T.Group(),t=wheel.clone();pivot.position.set(x,.55,z);
    pivot.add(t);root.add(pivot);wheels.push({pivot,t,x,z});
  }
  function update(c){
    deform(c);grime.value=c.dirt;
    root.position.set(c.x,c.y+.015,c.z);root.rotation.y=-c.yaw;
    body.rotation.set(c.pitch,0,c.roll,'YXZ');
    body.position.y=.018*Math.sin(c.spin*2)*Math.min(1,Math.abs(c.speed)/15);
    wheels.forEach(({pivot,t,x,z},i)=>{
      const h=c.axle[i]-c.y;
      const mount=Math.sin(c.roll)*x-Math.sin(c.pitch)*z;
      pivot.position.y=.55+mount+Sierra.clamp(h-mount,-.29,.29);
      pivot.rotation.set(0,z<0?-c.steer*.43:0,c.roll*.65);
      t.rotation.x=-c.spin;
    });
    for(const l of lights){
      l.visible=c.dents[1]<.14;l.material.color.set(c.brake?0xff9577:0xd32913);
    }
  }
  return {root,update};
}
