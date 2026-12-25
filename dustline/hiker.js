'use strict';
// A single articulated character swaps its boots, skis and poles in place.
function makeHiker(T,batch){
  const root=new T.Group(), V=(...a)=>new T.Vector3(...a);
  const ball=new T.SphereGeometry(1,14,10);
  const orange=0xf05222,red=0xb6281d,dark=0x172532,navy=0x244257,blue=0x1d7f91;
  const yellow=0xffc42c,white=0xf1edda,black=0x111921;
  function oval(b,col,x,y,z,w,h,d){
    b.add(ball,col,x,y,z,w,h,d);
  }
  function attach(b,parent=root){const m=b.mesh();parent.add(m);return m}
  const coat=batch();
  oval(coat,dark,0,.03,0,.186,.139,.142);
  oval(coat,orange,0,.293,0,.221,.329,.168);
  for(let i=0;i<5;i++)oval(coat,i===0?red:orange,0,.122+i*.086,0,.206+i*.008,.107,.166);
  oval(coat,red,0,.528,.067,.228,.109,.187);
  coat.cyl(dark,0,.554,0,.115,.134,14);
  coat.box(dark,0,.293,-.168,.017,.441,.01);
  coat.box(white,0,.378,-.179,.035,.049,.016);
  // Helmet, goggle band, reflective visor and chin guard.
  oval(coat,black,0,.677,-.022,.134,.172,.143);
  oval(coat,yellow,0,.749,-.014,.159,.144,.172);
  oval(coat,black,0,.718,-.019,.165,.058,.176);
  oval(coat,0x45c0dc,0,.707,-.139,.145,.076,.081);
  oval(coat,white,-.044,.732,-.205,.052,.009,.009);
  for(const s of [-1,1]){
    coat.box(dark,s*.118,.809,.108,.028,.023,.052);
    coat.box(navy,s*.131,.342,-.14,.047,.426,.046,0,0,s*.081);
    coat.box(white,s*.131,.372,-.165,.038,.061,.012);
  }
  // Expedition pack, webbing, climbing tool and rolled sleeping pad.
  oval(coat,navy,0,.307,.214,.213,.337,.15);
  coat.box(blue,0,.318,.24,.354,.432,.191);
  oval(coat,0x20556a,0,.497,.252,.207,.104,.143);
  oval(coat,blue,0,.25,.341,.148,.176,.052);
  coat.box(white,0,.381,.388,.092,.043,.012);
  for(const s of [-1,1]){
    coat.box(dark,s*.107,.288,.379,.021,.436,.017);
    coat.box(0x9eb8bc,s*.107,.231,.392,.034,.052,.012);
  }
  coat.cyl(0xe4a434,0,.076,.301,.076,.491,14,0,0,Math.PI/2);
  for(const s of [-1,1])coat.cyl(black,.126*s,.076,.301,.079,.03,14,0,0,Math.PI/2);
  const torso=attach(coat);
  const limbs=[];
  function segment(col,r,ratio=1){
    const b=batch();b.cyl(col,0,.5,0,r,1,10,0,0,0,ratio);
    oval(b,col,0,.975,0,r*ratio,.164,r*ratio);
    return attach(b);
  }
  const up=V(0,1,0),offset=V();
  function link(obj,a,b){
    offset.subVectors(b,a);obj.position.copy(a);obj.scale.y=offset.length();
    obj.quaternion.setFromUnitVectors(up,offset.normalize());
  }
  for(const sign of [-1,1]){
    const boot=batch(),ski=batch(),pole=batch(),fist=batch(),cap=batch();
    boot.box(black,0,.069,-.041,.121,.113,.291);
    boot.box(0x92b5c3,0,.027,-.039,.128,.021,.298);
    boot.cyl(navy,0,.151,0,.08,.173,10);
    for(const y of [.107,.177])boot.cyl(yellow,0,y,0,.083,.023,10);
    ski.box(black,0,.011,-.022,.128,.029,1.68);
    ski.box(0x16b8c5,0,.029,-.022,.128,.016,1.68);
    for(const z of [-.61,.64])ski.box(yellow,0,.04,z,.13,.011,.147);
    ski.box(dark,0,.06,-.163,.098,.054,.072);
    ski.box(dark,0,.064,.125,.103,.057,.058);
    for(const s of [-1,1])ski.box(s<0?yellow:blue,0,.059,s*.869-.022,.129,.038,.135,s<0?.46:-.46);
    pole.cyl(black,0,-.55,0,.014,1.39,7);
    pole.cyl(yellow,0,-.31,0,.016,.41,7);
    pole.cyl(black,0,-1.15,0,.066,.016,9);
    pole.cyl(dark,0,.042,0,.023,.209,8);
    oval(fist,black,0,0,0,.064,.092,.067);
    oval(cap,dark,0,0,0,.095,.1,.094);
    const blade=attach(ski),packed=blade.clone();
    packed.position.set(.13*sign,.279,.427);packed.rotation.set(-1.61,0,sign*.122,'ZXY');
    torso.add(packed);
    limbs.push({sign,packed,blade,pole:attach(pole),boot:attach(boot),fist:attach(fist),knee:attach(cap),
      thigh:segment(navy,.107,.892),shin:segment(0x1a3246,.089,.836),
      upper:segment(orange,.093,.818),lower:segment(red,.076,.78)});
  }
  function update(p){
    root.visible=!!p;
    if(!p)return;
    const downhill=p.skis&&!p.skins,step=p.moving*(downhill?0:1);
    const lean=downhill?p.turn*Math.min(.34,.025*p.speed):0;
    const crouch=downhill?.155+.087*Math.abs(lean):.032*step;
    const bounce=.028*Math.cos(2*p.phase)*step;
    const hip=.895-crouch+bounce+(p.skis?.049:0);
    root.position.set(p.x,p.y+.015,p.z);root.rotation.y=-p.yaw;
    torso.position.set(lean*.53,hip,.045+crouch*.62);
    torso.rotation.set(-.106-crouch*1.16-Math.max(0,p.pitch)*.4,Math.sin(p.phase)*step*.108,-lean*.74,'YXZ');
    torso.updateMatrix();
    for(const l of limbs){
      const s=l.sign, wave=Math.sin(p.phase)*s, stride=wave*step;
      const lift=Math.max(0,Math.cos(p.phase)*s)*step*(p.skis?.047:.186);
      const x=s*(downhill?.209:.133),z=-stride*(p.skis?.357:.251);
      const foot=V(x,Math.sin(p.roll)*x-Math.sin(p.pitch)*z+lift,z);
      l.blade.visible=l.pole.visible=p.skis;l.packed.visible=p.kit&&!p.skis;
      l.blade.position.copy(foot);l.blade.rotation.set(p.pitch,-lean*.22,p.roll-lean);
      l.boot.position.copy(foot);l.boot.position.y+=p.skis?.048:0;
      l.boot.rotation.set(p.pitch-(p.skis?lift*3:lift*1.4),0,p.roll-lean);
      // Solve each knee from ankle and hip positions, bending forward.
      const pelvis=V(s*.114+lean*.53,hip,.045+crouch*.62);
      const ankle=l.boot.position.clone().add(V(0,.122,0));
      const axis=pelvis.clone().sub(ankle);
      const bend=Math.sqrt(Math.max(.004,.421**2-axis.lengthSq()*.25));
      const knee=pelvis.clone().lerp(ankle,.5).addScaledVector(V(0,axis.z,-axis.y).normalize(),bend);
      l.knee.position.copy(knee);link(l.thigh,pelvis,knee);link(l.shin,knee,ankle);
      const shoulder=V(s*.213,.466,0).applyMatrix4(torso.matrix);
      const hand=V(s*(downhill?.504:.323)+lean*.64,hip+.134+(p.skis?.124:.018)-stride*.086,
        (downhill?-.357:-.127)+stride*(p.skis?.317:.237));
      const elbow=shoulder.clone().lerp(hand,.52).add(V(s*.054,-.075,.127));
      link(l.upper,shoulder,elbow);link(l.lower,elbow,hand);l.fist.position.copy(hand);
      l.pole.position.copy(hand);
      l.pole.rotation.set(downhill?-.92:-.51-stride*.397,0,s*.169);
    }
  }
  root.visible=false;
  return {root,update};
}

function makeCamp(T,batch){
  const b=batch(),root=new T.Group(),half=Math.PI/2;
  const dark=0x1f282e,cream=0xffedb5;
  // A double-hoop tent with distinct outer fly, floor, entry and inner panels.
  const fabric=new T.CylinderGeometry(1.29,1.29,2.52,28,5,true,-half,Math.PI);
  const p=fabric.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getY(i),t=p.getZ(i);
    p.setXYZ(i,p.getX(i),t*(1.12-.06*Math.cos(z*2.7))+.03,z);
  }
  // Ensure the fly is visible from within as well as outside.
  b.add(fabric,0xff7218,0,.06,0,1,1,1);
  b.box(dark,0,-.12,0,2.63,.43,2.59);
  for(const z of [-1.25,1.25]){
    b.cyl(0xe4440e,0,.058,z,1.286,.04,32,half,0,0);
    b.box(dark,0,.124,z,2.62,.21,.128);
  }
  b.cyl(dark,0,.127,1.29,.975,.061,30,half);
  b.cyl(0xffbb39,0,.132,1.338,.883,.043,28,half);
  b.box(dark,0,.512,1.38,.034,.98,.035);
  b.box(cream,.032,.601,1.418,.06,.12,.021);
  for(const z of [-1.204,1.204]){
    b.add(new T.TorusGeometry(1.31,.036,7,30,Math.PI),dark,0,.09,z,1,1.17,1);
  }
  for(const s of [-1,1]){
    b.box(0x2a4550,s*1.271,.229,0,.099,.348,2.53);
    for(const z of [-.94,.94]){
      b.cyl(cream,s*1.589,.562,z,.012,1.73,6,0,0,s*.881);
      b.cyl(dark,s*2.23,-.025,z,.029,.371,6,0,0,-s*.25);
    }
  }
  b.box(0x3e5852,-1.56,.225,.88,.55,.49,.8);
  b.box(dark,-1.56,.482,.88,.589,.086,.847);
  for(const z of [.62,1.126])b.box(0xc8af7d,-1.56,.32,z,.607,.433,.056);
  b.cyl(dark,-1.55,.585,.97,.117,.11,10);
  b.cyl(dark,-1.55,.851,.97,.117,.079,10);
  const lantern=new T.Mesh(new T.CylinderGeometry(.098,.098,.231,10),new T.MeshBasicMaterial({color:0xffed9a}));
  lantern.position.set(-1.55,.716,.97);
  const light=new T.PointLight(0xff9a34,3.8,3.7);
  light.position.set(-1.55,.88,1.17);
  const mesh=b.mesh();mesh.material=mesh.material.clone();mesh.material.side=T.DoubleSide;
  root.add(mesh,light,lantern);root.visible=false;
  function update(c){
    root.visible=!!c;
    if(!c)return;
    root.position.set(c.x,c.y,c.z);
    root.rotation.set(c.pitch,-c.yaw,c.roll,'YXZ');
  }
  return {root,update};
}
