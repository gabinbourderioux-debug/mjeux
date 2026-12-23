'use strict';
// Local axes: the front wheel points down -Z. Both axles travel independently.
function makeRider(scene){
 const root=new T.Group(),frame=new T.Group();scene.add(root);root.add(frame);
 const paint=color=>new T.MeshPhongMaterial({color,shininess:26});
 const orange=paint(0xff5616),black=paint(0x151821),gold=paint(0xe6a13c),lime=paint(0xcfff36),
       alloy=paint(0xa6b8bf),cloth=paint(0x30374c),blue=paint(0x0080d1);
 const barrel=new T.CylinderGeometry(1,1,1,9),sphere=new T.SphereGeometry(1,12,10),up=vec(0,1,0);
 function line(parent,a,b,r,m){
  const mesh=addMesh(parent,barrel,m);
  const place=(start,end)=>{
   mesh.position.lerpVectors(start,end,.5);mesh.scale.set(r,start.distanceTo(end),r);
   mesh.quaternion.setFromUnitVectors(up,end.clone().sub(start).normalize());
  };
  place(a,b);return place;
 }
 function oval(parent,p,w,h,d,m){
  const o=addMesh(parent,sphere,m,...p);o.scale.set(w,h,d);return o;
 }
 const crank=vec(0,.37,.11),seat=vec(0,.94,.28),head=vec(0,1,-.38);
 line(frame,crank,seat,.042,orange);line(frame,head,crank,.058,orange);
 line(frame,head,vec(0,.74,.24),.036,orange);
 line(frame,seat,vec(0,1.04,.3),.025,alloy);oval(frame,[0,1.04,.28],.09,.036,.16,black);
 line(frame,head,vec(0,1.105,-.395),.043,black);
 line(frame,vec(-.405,1.105,-.395),vec(.405,1.105,-.395),.022,black);
 const axles=[],tire=new T.TorusGeometry(.341,.038,9,38),rim=new T.TorusGeometry(.3,.014,6,36);
 for(const d of [-1,1]){
  const wheel=new T.Group(),spin=new T.Group();root.add(wheel);wheel.add(spin);axles.push(wheel);
  addMesh(spin,tire,black).rotation.y=Math.PI/2;
  addMesh(spin,rim,orange).rotation.y=Math.PI/2;
  const spokes=new T.InstancedMesh(barrel,alloy,10),o=new T.Object3D();
  for(let i=0;i<10;i++){o.rotation.x=i*Math.PI/10;o.scale.set(.004,.6,.004);o.updateMatrix();spokes.setMatrixAt(i,o.matrix)}
  spin.add(spokes);
  const disc=addMesh(spin,new T.CylinderGeometry(.104,.104,.018,16),alloy,-.052,0,0);
  disc.rotation.z=Math.PI/2;
 }
 const shock=line(frame,crank,head,.038,gold),piston=line(frame,crank,head,.021,alloy);
 const arms=[];
 for(const d of [-1,1]){
  const upper=vec(d*.079,1,-.38);
  line(frame,upper,vec(d*.079,.56,-.56),.025,gold);
  const hand=vec(d*.342,1.106,-.395);
  oval(frame,hand.toArray(),.063,.06,.073,black);
  arms.push({d,hand,upper,
   fork:line(frame,crank,seat,.036,black),chain:line(frame,crank,seat,.023,black),stay:line(frame,crank,seat,.024,orange),
   thigh:line(frame,crank,seat,.098,cloth),shin:line(frame,crank,seat,.072,black),
   shoe:oval(frame,[0,0,0],.076,.054,.137,lime),knee:oval(frame,[0,0,0],.09,.103,.096,black),
   sleeve:line(frame,head,hand,.078,orange),glove:line(frame,head,hand,.058,black)});
 }
 const body=new T.Group();frame.add(body);
 oval(body,[0,.25,0],.235,.355,.155,orange);
 oval(body,[0,.296,.127],.17,.23,.069,blue);
 oval(body,[0,.302,.178],.093,.125,.032,lime);
 oval(body,[0,.689,-.035],.19,.204,.223,black);
 oval(body,[0,.753,-.04],.194,.153,.226,lime);
 oval(body,[0,.80,-.218],.19,.025,.165,black);
 const shadow=addMesh(scene,new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x101419,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide}));
 shadow.geometry.rotateX(-Math.PI/2);shadow.scale.set(.38,1,1.02);

 function update(b,brake,pedal,visible){
  root.visible=visible;shadow.visible=visible&&!b.air;
  if(!visible)return;
  const t=b.track,s=b.s,x=t.center(s)+b.u;
  const yaw=-Math.atan(t.slope(s)+b.side*.055);
  const pitch=b.air?clamp(b.vy*.064,-.36,.32):clamp(Math.atan((t.surface(s+.58,b.u)-t.surface(s-.58,b.u))/1.16),-.59,.53);
  root.position.set(x,b.y+.02,-s);
  root.rotation.set(pitch,yaw,-b.lean,'YXZ');
  shadow.position.set(x,b.y+.058,-s);shadow.rotation.set(pitch,yaw,0,'YXZ');
  const rough=b.air?0:Math.min(.03,b.v*.002);
  const front=clamp(b.kick*.72+(brake?.052:0)+rough*Math.sin(s*3),-.028,.154);
  const rear=clamp(b.kick*.6+rough*Math.sin(s*3-2.1),-.028,.137);
  frame.position.y=-(front+rear)*.5;
  frame.rotation.x=(rear-front)*.6;
  for(const [i,w] of axles.entries()){
    w.position.set(0,.38,i?.64:-.64);w.rotation.y=i?0:-b.steer*.18;w.children[0].rotation.x=-s/.38;
  }
  const link=vec(0,.59+rear,.32),mount=vec(0,.79,-.145);
  shock(mount,mount.clone().lerp(link,.64-rear));piston(mount,link);
  const hip=vec(0,1.074-b.kick+(b.air?.09:0),brake?.365:.228);
  body.position.copy(hip);body.rotation.x=-.57-b.kick*.85;body.updateMatrix();
  for(const a of arms){
   const d=a.d;
   const lower=vec(d*.079,.38+front,-.64+front*.4);
   a.fork(lower,lower.clone().lerp(a.upper,.51));
   const hub=vec(d*.067,.38+rear,.64);
   a.chain(hub,crank);a.stay(hub,link);
   const phi=pedal&&!b.air?s*.81:0,foot=vec(d*.15,.43+d*Math.sin(phi)*.143,.11+d*Math.cos(phi)*.143);
   const knee=hip.clone().lerp(foot,.5);knee.x=d*.181;knee.z-=.211+b.kick;
   a.knee.position.copy(knee);a.shoe.position.copy(foot);a.shin(foot,knee);a.thigh(knee,vec(d*.115,hip.y,hip.z));
   const shoulder=vec(d*.177,.445,0).applyMatrix4(body.matrix);
   const elbow=shoulder.clone().lerp(a.hand,.52);elbow.x=d*.404;elbow.z+=.085;
   a.sleeve(shoulder,elbow);a.glove(elbow,a.hand);
  }
 }
 return {update};
}
