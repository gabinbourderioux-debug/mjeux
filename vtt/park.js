'use strict';
// Structures on the trail share the surface model with the wheel contact calculation.
function timberTexture(){
  const r=random(32051);
  const wood=canvasMap(1024,256,c=>{
    c.fillStyle='#be905f';c.fillRect(0,0,1024,256);
    for(let i=0;i<1900;i++){
      const y=r()*256,x=r()*1200-280,w=r()*740;
      c.strokeStyle=r()<.45?'#ffe09833':'#3e1a071f';
      c.lineWidth=.25+r()*2;c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+w*.38,y+r()*12-6,x+w*.68,y+r()*7-3,x+w,y+2);c.stroke();
    }
    for(let i=0;i<6;i++){
      const x=r()*1024,y=r()*256;
      for(let j=1;j<6;j++){
        c.strokeStyle='#58341666';c.beginPath();c.ellipse(x,y,1+j*j*2,1+j*1.35,0,0,Math.PI*2);c.stroke();
      }
    }
  });
  wood.anisotropy=4;wood.wrapS=wood.wrapT=T.RepeatWrapping;
  return wood;
}
// Batch static girders, planks, railings and posts. Coordinates are in metres.
function builders(group){
  const blocks=[],rods=[],temp=new T.Object3D();
  function put(color,p,w,h,d,rot=0){
    temp.position.copy(p);temp.scale.set(w,h,d);temp.rotation.set(0,rot,0);temp.updateMatrix();
    blocks.push([temp.matrix.clone(),new T.Color(color)]);
  }
  function rod(color,a,b,r){
    const length=a.distanceTo(b);
    if(length<.0001)return;
    temp.position.lerpVectors(a,b,.5);temp.scale.set(r,length,r);
    temp.quaternion.setFromUnitVectors(vec(0,1,0),b.clone().sub(a).normalize());
    temp.updateMatrix();rods.push([temp.matrix.clone(),new T.Color(color)]);
  }
  function sign(p,w,h,txt,bg='#172427',fg='#ffffff',reverse=false){
    const map=canvasMap(1024,192,c=>{
      c.fillStyle=bg;c.fillRect(0,0,1024,192);
      c.fillStyle=fg;c.font='italic 800 125px Barlow, Arial';c.textAlign='center';
      c.fillText(txt,512,136,958);
    });
    const panel=addMesh(group,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),p.x,p.y,p.z);
    panel.userData.ownMap=true;
    if(reverse)panel.rotation.y=Math.PI;
  }
  function build(){
    for(const parts of [blocks,rods]){
      if(!parts.length)continue;
      const geo=parts===blocks?new T.BoxGeometry():new T.CylinderGeometry(1,1,1,9);
      const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),parts.length);
      parts.forEach(([mat,col],i)=>{batch.setMatrixAt(i,mat);batch.setColorAt(i,col)});
      group.add(batch);
    }
  }
  return {put,rod,sign,build};
}
function buildModules(group,t,maps,start,shadow){
  const pen=shadow.getContext('2d'),r=random(t.id*67+start+143);
  const {rod,put,sign,build}=builders(group);
  const pos=[],uv=[],colors=[],index=[];
  function face(a,b,c,d,hex,v=1){
    const p=pos.length/3,shade=new T.Color(hex),u=r()*.4,f=r()*.5;
    for(const pt of [a,b,c,d]){
      pos.push(pt.x,pt.y,pt.z);colors.push(shade.r,shade.g,shade.b);
    }
    uv.push(u,f,u+.82,f,u+.82,f+v,u,f+v);
    index.push(p,p+1,p+2,p,p+2,p+3);
  }
  const inChunk=s=>s>=start&&s<start+48;
  for(const m of t.modules){
    if(m.type==='slabs')continue;
    const wall=m.type==='wall',log=m.type==='log',gate=m.type==='start';
    const low=wall?-.28*t.width:-m.half,high=wall?1.06*t.width:m.half;
    const side=wall?m.side:1;
    const point=(s,u,lift=0)=>vec(t.center(s)+side*u,t.deck(m,s,side*u)+lift,-s);
    if(m.end>start&&m.s<start+48){
      pen.save();pen.strokeStyle='#0009';pen.lineWidth=log?.97:high-low;pen.beginPath();
      for(let s=m.s;s<=m.end;s++)pen.lineTo(t.center(s)+.27+side*(low+high)*.5,s+.16);
      pen.stroke();pen.restore();
    }
    if(!inChunk(m.s))continue;
    const wood=0x613c22;
    const count=Math.ceil((m.end-m.s)/(log?.54:.27));
    const size=(m.end-m.s)/count;
    for(let i=0;i<count;i++){
      const s=m.s+i*size,end=s+size-(log?0:.009);
      const lanes=wall?6:1,shade=.70+r()*.33,col=new T.Color(shade,shade,shade);
      for(let j=0;j<lanes;j++){
        const a=low+(high-low)*j/lanes,b=a+(high-low)/lanes;
        face(point(s,a),point(s,b),point(end,b),point(end,a),log?0xf9eac9:col,log?.15:.43);
      }
      if(log){
        // Bark wraps around the flattened top of a fallen tree.
        for(let j=0;j<10;j++){
          function bark(k,z){
            const ang=.62-(Math.PI+1.24)*k/10;
            return point(z,high*Math.cos(ang)/Math.cos(.62),high*(Math.sin(.62)-Math.sin(ang))*(-1.16));
          }
          face(bark(j,s),bark(j+1,s),bark(j+1,end),bark(j,end),j%2?0x664638:0x805740);
        }
        if(i%6===2){
          const d=i%4===0?-1:1;
          const root=point(s,high*d,-.35);
          rod(wood,root,root.clone().add(vec(.61*d,.18,.38)),.092);
        }
      }else{
        for(const u of [low,high]){
          face(point(s,u),point(end,u),point(end,u,-.18),point(s,u,-.18),0x935e38);
          const z=u===low?u+.055:u-.055;
          if(i%6<4)face(point(s,z-.032,.011),point(s,z+.032,.011),point(end,z+.032,.011),point(end,z-.032,.011),0xffffc4);
        }
        if(!wall)face(point(s,low),point(s,high),point(s,high,-.12),point(s,low,-.12),0x73492a);
      }
    }
    if(!log)for(let s=m.s;s<m.end;s+=2){
      const end=Math.min(m.end,s+2);
      for(const u of [low,high]){
        const a=point(s,u,-.15),b=point(end,u,-.15);
        const foot=vec(a.x,t.ground(s,side*u)-.23,a.z);
        rod(wood,a,foot,.095);rod(wood,a,b,.09);
        if(a.y-foot.y>.7)rod(wood,foot,b,.066);
      }
    }
    if(gate){
      const color=t.hex;
      for(const u of [-t.width-.34,t.width+.34]){
        rod(0x282f30,point(0,u,-1.7),point(0,u,3.8),.13);
        rod(color,point(0,u,.02),point(0,u,2.2),.159);
        for(let s=-10;s<=-2;s+=2){
          rod(wood,point(s,u),point(s,u,1.08),.068);
          rod(wood,point(s,u,1.06),point(s+2,u,1.06),.067);
        }
      }
      const w=2*t.width+1.1;
      put(0x172326,point(0,0,3.35),w,.98,.44);
      put(color,point(0,0,2.86),w,.105,.46);
      sign(point(-.23,0,3.35),w-.15,.89,'SPÉCIALE 0'+(t.id+1)+'   /   '+t.name.toUpperCase(),'#172326','#d2ff43');
    }
  }
  if(pos.length){
    const geo=new T.BufferGeometry();
    for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
    geo.setIndex(index);geo.computeVertexNormals();
    addMesh(group,geo,new T.MeshLambertMaterial({map:maps.timber,vertexColors:true,side:T.DoubleSide}));
  }
  build();
}
const steel=0x36434a,aluminium=0xa7b0ad,accent=0xe35320;
function makeLift(t){
  const group=new T.Group(),{put,rod,sign,build}=builders(group);
  const bottom=t.length+liftEnd,top=liftStart;
  function terminal(s,upper){
    const y=t.base(s),d=upper?-1:1;
    const at=(x,h,z)=>vec(cableX+x,y+h,-s+d*z);
    // Drive housing, glass clerestory, support columns and loading lanes.
    put(0x898781,at(0,.01,0),10,.16,13);
    for(const x of [-4.3,0,4.3]){
      for(const z of [-4,3]){
        put(steel,at(x,2.5,z),.4,5,.44);
        put(accent,at(x,.93,z),.56,1.85,.61);
        rod(aluminium,at(x,3.5,z),at(x,4.9,z-2),.105);
      }
    }
    put(steel,at(0,5.02,0),10.45,.52,13.3);
    put(accent,at(0,5.36,0),10.75,.22,13.65);
    put(0x223338,at(0,6.19,0),10.21,1.5,13);
    for(const x of [-1,1]){
      for(let j=-5;j<=5;j+=2)put(0x47606a,at(5.13*x,6.23,j),.1,1.04,1.84);
    }
    put(0x9ca6a6,at(0,7.02,0),10.7,.25,13.54);
    sign(at(0,6.18,6.54),9.9,1.26,upper?'SOMMET    /    DÉPART':'TÉLÉSIÈGE    /    LES CRÊTES','#182629','#ffffff',upper);
    for(const x of [-3.88,-.75,.75,3.88]){
      for(let z=6;z<=16;z+=2.5){
        rod(aluminium,at(x,0,z),at(x,1.03,z),.045);
        rod(aluminium,at(x,1,z),at(x,1,z-2.5),.053);
      }
    }
    for(const z of [7,10,13,16]){
      for(const side of [-1,1])rod(0xe4f643,at(-lane,.042,z-.6),at(-lane+side*.62,.042,z),.062);
    }
    // Timber operator's cabin.
    put(0x835b40,at(8,1.86,-1),4.3,3.74,5.8);
    put(0x34434a,at(8,3.87,-1),5,.35,6.44);
    put(0x283b40,at(8,2.22,1.92),3.7,1.72,.1);
    for(const x of [6.9,8,9.1])put(0x68828a,at(x,2.23,2),1.01,1.54,.1);
  }
  terminal(bottom,false);terminal(top,true);
  // A timber snow fence frames the run-out. Keep the two boarding lanes clear.
  for(const d of [-1,1]){
    for(let i=0;i<8;i++){
      const x=cableX-lane+d*3.86,z=-t.length-3-i*2.7;
      put(0x714832,vec(x,-t.drop+.65,z),.14,1.4,.15);
      for(const h of [.48,1.05])put(0xa3734b,vec(x,h-t.drop,z-1.35),.11,.145,2.73);
      if(i===1||i===6){
        rod(steel,vec(x,-t.drop,z),vec(x,-t.drop+4.4,z),.041);
        put(accent,vec(x+d*.36,-t.drop+3.03,z),.72,2.62,.054);
        for(let j=0;j<3;j++)
          put(0xfff9ea,vec(x+d*.36,-t.drop+3.5+j*.23,z+.034),.51,.10,.018);
      }
    }
  }
  // Visitors' bikes at the terminal.
  for(let n=0;n<4;n++){
    const p=(x,y)=>vec(cableX-6.3-n*.66+x,y+.39-t.drop,-bottom+7+n*.81+x*.44);
    const color=[accent,0xe7d654,0x409ead,0x244937][n];
    for(const d of [-1,1]){
      for(let j=0;j<16;j++){
        const rim=a=>p(d*.58+.32*Math.cos(a*Math.PI/8),.352*Math.sin(a*Math.PI/8));
        rod(0x13181a,rim(j),rim(j+1),.039);
        if(j%4===0)rod(aluminium,p(d*.58,0),rim(j),.012);
      }
    }
    const a=p(-.58,0),b=p(-.19,.47),c=p(.32,.54),e=p(-.02,-.05);
    for(const [u,v] of [[a,b],[a,e],[b,e],[e,c],[b,c]])rod(color,u,v,.043);
    rod(steel,p(.58,0),p(.26,.72),.04);
    put(steel,p(.26,.72),.7,.045,.045,1.28);
    put(steel,b,.3,.06,.12);
  }
  function cable(s,side){return vec(cableX+side*lane,liftHeight(t,s),-s)}
  for(let s=top;s<bottom;s+=4)for(const d of [-1,1])
    rod(steel,cable(s,d),cable(Math.min(bottom,s+4),d),.043);
  for(let s=top+44;s<bottom-81;s+=56){
    const y=liftHeight(t,s),base=t.ground(s,cableX-t.center(s));
    const p=(x,z,h)=>vec(cableX+x,y+h,-s+z);
    rod(steel,vec(cableX,base-1,-s),p(0,0,-.55),.32);
    put(0x8e8f86,vec(cableX,base+.42,-s),1.52,1.68,1.5);
    put(steel,p(0,0,-.57),6,.4,.47);
    for(const d of [-1,1]){
      rod(steel,p(0,0,-2.36),p(d*lane,0,-.57),.138);
      put(aluminium,p(d*lane,0,-.29),.35,.31,3);
      for(const z of [-1,0,1])rod(steel,p(d*lane-.17,z,-.2),p(d*lane+.17,z,-.2),.21);
    }
  }
  build();
  const seats=[];
  // Pool only nearby chairs, with the opposite line travelling downhill.
  for(let i=0;i<18;i++){
    const chair=new T.Group(),b=builders(chair);
    const p=(x,y,z)=>vec(x,y,z);
    b.rod(steel,p(0,.13,0),p(0,-1.13,0),.066);
    b.rod(steel,p(-1.32,-1.12,0),p(1.32,-1.12,0),.068);
    for(const d of [-1,1]){
      b.rod(aluminium,p(d*1.28,-1.11,0),p(d*1.28,-3.04,-.24),.052);
      b.rod(steel,p(d*1.28,-3.04,-.24),p(d*1.28,-3.04,.46),.055);
      b.rod(steel,p(d*1.19,-2.68,.46),p(d*1.19,-3.81,.56),.028);
    }
    b.rod(aluminium,p(-1.28,-2.68,.46),p(1.28,-2.68,.46),.05);
    b.rod(steel,p(-1.25,-3.81,.56),p(1.25,-3.81,.56),.047);
    for(let j=-1;j<2;j++){
      b.put(0x22292c,p(.81*j,-2.72,-.26),.8,.74,.15);
      b.put(accent,p(.81*j,-3.04,.06),.8,.17,.62);
    }
    b.build();group.add(chair);seats.push(chair);
  }
  group.userData.move=(s,b)=>{
    const riding=b.phase==='lift',offset=riding?s:bottom-((b.time*4)%28);
    let i=0;
    for(const d of [-1,1]){
      const origin=d<0?offset:top+bottom-offset;
      const near=Math.round((s-origin)/28);
      for(let n=near-4;n<=near+4;n++){
        const z=origin+n*28,chair=seats[i++];
        chair.visible=z>=top&&z<=bottom&&!(riding&&d<0&&n===0)&&!(d<0&&!riding&&z>bottom-36);
        if(!chair.visible)continue;
        chair.position.copy(cable(z,d));chair.rotation.y=d<0?0:Math.PI;
      }
    }
  };
  return group;
}
