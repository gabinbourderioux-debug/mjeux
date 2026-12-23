'use strict';
// A separate perspective pass keeps the rider's arms and controls in frame at any aspect ratio.
function makeBike(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.02,6),rig=new T.Group();
  scene.add(rig,new T.HemisphereLight(0xfff9f2,0xa0b9dc,1.56));
  const sun=new T.DirectionalLight(0xffedcc,2.52);sun.position.set(-4,6,2);scene.add(sun);
  const material=(color,shine=28)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x393935});
  const black=material(0x171a20),rubber=material(0x0d1013,5),grey=material(0x3c434b),
    metal=material(0xb7bdbe,70),gold=material(0xd39839,68),blue=material(0x087bd6),
    orange=material(0xdf5517,8),lime=material(0xd1fc42),cloth=material(0x22252c,6);
  function bar(a,b,r,mat,r2=r,n=16){
    const from=vec(...a),to=vec(...b);
    const m=addMesh(rig,new T.CylinderGeometry(r2,r,from.distanceTo(to),n),mat);
    m.position.lerpVectors(from,to,.5);
    m.quaternion.setFromUnitVectors(vec(0,1,0),to.sub(from).normalize());
    return m;
  }
  function round(x,y,z,w,h,d,mat){
    const m=addMesh(rig,new T.SphereGeometry(1,16,12),mat,x,y,z);
    m.scale.set(w,h,d);return m;
  }
  function tube(list,r,mat){
    return addMesh(rig,new T.TubeGeometry(new T.CatmullRomCurve3(list.map(a=>vec(...a))),20,r,8),mat);
  }
  const wheel=addMesh(rig,new T.TorusGeometry(.343,.033,10,60),rubber,0,-.377,-.34);
  wheel.rotation.y=Math.PI/2;
  for(let i=0;i<42;i++){
    const a=2*Math.PI*i/42;
    const tread=addMesh(wheel,new T.BoxGeometry(.02,.012,.05),black,.377*Math.cos(a),.377*Math.sin(a),0);
    tread.rotation.z=a+Math.PI*.5;
  }
  bar([0,-.45,.24],[0,-.119,.087],.052,orange,.039);
  bar([0,-.23,.12],[0,-.058,.064],.037,black);
  bar([-.098,-.092,.045],[.098,-.092,.045],.026,grey);
  bar([0,-.087,.076],[0,.001,0],.033,black,.026);
  bar([0,-.027,.073],[0,-.015,.073],.028,grey);
  bar([0,-.014,.073],[0,-.011,.073],.009,metal,.009,6);
  bar([-.099,0,0],[.099,0,0],.0178,black);
  for(const d of [-1,1]){
    function across(a,b,r,mat){bar([d*a,.031,.011],[d*b,.031,.011],r,mat)}
    bar([d*.066,0,0],[d*.167,.031,.011],.018,black,.012);
    across(.163,.412,.0124,black);
    across(.266,.402,.016,rubber);
    across(.265,.275,.018,orange);
    across(.399,.41,.018,grey);
    across(.228,.245,.017,grey);
    bar([d*.032,-.023,0],[d*.032,.023,0],.024,grey);
    for(const z of [-.012,.012])bar([d*.032,.021,z],[d*.032,.025,z],.005,metal,.005,6);
    bar([d*.078,-.54,-.22],[d*.078,-.064,.061],.019,gold);
    bar([d*.078,-.10,.041],[d*.078,-.057,.061],.029,black);
    bar([d*.078,-.057,.061],[d*.078,-.051,.061],.022,metal);
    bar([d*.078,-.051,.061],[d*.078,-.044,.061],.017,d===1?blue:gold,.017,10);
    bar([d*.078,-.044,.061],[d*.078,-.04,.061],.006,black,.006,6);
    tube([[d*.239,.032,0],[d*.224,.036,-.039],[d*.285,.044,-.059],[d*.316,.041,-.052]],.006,black);
    bar([d*.236,.029,0],[d*.197,.038,-.049],.012,grey);
    tube([[d*.2,.038,-.049],[d*.16,.046,-.104],[d*.03,.027,-.15],[-d*.058,-.064,-.095],[d*.015,-.21,.026]],.0033,rubber);
    tube([[d*.208,.029,-.028],[d*.11,.013,-.106],[-d*.01,-.014,-.13],[-d*.07,-.2,-.032]],.0026,black);
    bar([d*.36,.012,.049],[d*.58,-.23,.36],.052,orange,.095);
    bar([d*.357,.024,.044],[d*.393,-.018,.092],.047,cloth,.055);
    round(d*.341,.042,.026,.063,.036,.061,cloth).rotation.y=-d*.35;
    for(let i=0;i<4;i++){
      const x=d*(.295+i*.024);
      round(x,.05,-.005,.0145,.025,.039,black);
      round(x,.073,.003,.011,.006,.02,grey);
    }
    round(d*.292,.019,.032,.019,.022,.044,rubber).rotation.y=d*.45;
    for(let j=0;j<3;j++)
      bar([d*(.326+j*.01),.078,.026],[d*(.337+j*.01),.074,.047],.0024,lime);
    for(let j=0;j<3;j++)
      bar([d*(.067+j*.006),.0165,.002],[d*(.070+j*.006),.014,.01],.0017,lime);
  }
  function update(b,aspect,brake){
    const dist=Math.max(.56,.81/aspect);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    rig.position.set(0,-dist*(aspect<1?.375:.397)+b.kick*.3+Math.sin(b.s*3.1)*.0018,-dist);
    rig.rotation.set((b.air?b.vy*.041:0)-(brake?.055:0),-b.steer*.11,-b.lean*.38,'YXZ');
    wheel.rotation.x=-b.s/.36;
    sun.intensity=2.52-b.track.forest(b.s)*1.62;
  }
  return {scene,camera,update};
}
