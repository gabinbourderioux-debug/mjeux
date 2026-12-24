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
    return {box,cyl,rock,mesh};
  }
  return batch;
}
function makeTruck(T,batch){
  const root=new T.Group(), body=new T.Group(), wheels=[],lights=[];
  const cab=batch(), {box,cyl}=cab, pi=Math.PI;
  const yellow=0xffac05, trim=0x202633, rubber=0x151925, steel=0x8494a2,glass=0x15344a;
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
  box(0x356077,0,2.095,2.179,1.76,.13,.008);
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
    for(const z of [-1.4,1.4]){
      box(trim,sign*1.034,1.165,z,.31,.16,1.16);
      for(const m of [-1,1])box(trim,sign*1.034,.97,z+m*.581,.31,.16,.53,m*1.04);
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
    if(Math.abs(x)>.5)cyl(0xffe6a1,x,1.16,-2.242,.21,.078,16,pi/2);
  }
  // Rear fuel can, cross-braces, antenna and spare tyre.
  box(0xba301d,-.58,1.223,2.298,.435,.684,.227);
  for(const a of [-.53,.53])box(0xed5429,-.58,1.223,2.416,.041,.65,.035,0,0,a);
  box(trim,-.58,1.604,2.298,.27,.078,.11);
  box(trim,-.58,1.32,2.43,.461,.065,.037);
  cyl(trim,-.92,2.72,1.97,.012,1.1,6,-.13);
  body.add(cab.mesh());root.add(body);
  const tyre=batch();
  tyre.cyl(rubber,0,0,0,.521,.434,24,0,0,pi/2);
  for(let i=0;i<24;i++){
    const a=pi*i/12;
    tyre.box(0x292a30,0,.521*Math.cos(a),.521*Math.sin(a),.465,.062,.1,a,0,(i%2-.5)*.064);
  }
  for(const side of [-1,1]){
    for(const [color,x,r] of [[trim,.216,.423],[steel,.228,.319],[rubber,.24,.273],[steel,.257,.117],[trim,.274,.087]])
      tyre.cyl(color,x*side,0,0,r,.032,20,0,0,pi/2);
    for(let i=0;i<6;i++)tyre.box(0x565866,.251*side,0,0,.024,.52,.039,i*pi/6);
  }
  const wheel=tyre.mesh(), spare=wheel.clone();spare.rotation.y=pi/2;
  spare.position.set(.248,1.37,2.363);body.add(spare);
  for(const x of [-1.023,1.023])for(const z of [-1.4,1.4]){
    const pivot=new T.Group(),t=wheel.clone();pivot.position.set(x,.55,z);
    pivot.add(t);root.add(pivot);wheels.push({pivot,t,x,z});
  }
  function update(c){
    root.position.set(c.x,c.y+.025,c.z);
    root.rotation.set(c.pitch,-c.yaw,c.roll,'YXZ');
    body.position.y=.018*Math.sin(c.spin*2)*Math.min(1,Math.abs(c.speed)/15);
    for(const {pivot,t,x,z} of wheels){
      const f=Math.sin(c.yaw), g=Math.cos(c.yaw);
      const h=Sierra.ground(c.x+x*g-z*f,c.z+x*f+z*g)-c.y;
      pivot.position.y=.55+Sierra.clamp(h-c.roll*x+c.pitch*z,-.14,.095);
      pivot.rotation.y=z<0?-c.steer*.43:0;t.rotation.x=-c.spin;
    }
    for(const l of lights)l.material.color.set(c.brake?0xff9577:0xd32913);
  }
  return {root,update};
}
