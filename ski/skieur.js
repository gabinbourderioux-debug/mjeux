// Articulated skier. Tailored sections are elliptical rings (height, half width,
// half depth, rear offset) with separate meshes for the fabric and hard shell.
function makeSkier(T){
  const root=new T.Group(),body=new T.Group(),head=new T.Group();
  const mat=(color,roughness=.74,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const red=mat(0xff431b),orange=mat(0xff6017),darkRed=mat(0xb7220b), black=mat(0x121c29),
        navy=mat(0x1e2b3f), shell=mat(0x192331,.32), trim=mat(0x425469,.53),
        white=mat(0xeeeef1),steel=mat(0x92acbc,.34,.45),lens=mat(0xf9650f,.19,.25),rubber=mat(0x0b121e);
  function mesh(parent,g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  const sphere=new T.SphereGeometry(1,20,14),box=new T.BoxGeometry(1,1,1);
  function ell(parent,m,x,y,z,w,h,b){
    const o=mesh(parent,sphere,m,x,y,z);o.scale.set(w,h,b);return o;
  }
  function block(parent,m,x,y,z,w,h,b){
    const o=mesh(parent,box,m,x,y,z);o.scale.set(w,h,b);return o;
  }
  function section(parent,m,rows,folds=0,n=24){
    const pts=[],idx=[];
    rows.forEach(([y,w,b,z=0],j)=>{
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n, r=1+folds*(Math.sin(a*6+j*2)+Math.sin(a*3-j));
        pts.push(Math.sin(a)*w*r,y+folds*.3*Math.sin(a*2+j),z+Math.cos(a)*b*r);
        if(!j)continue;
        const k=j*n+i,l=j*n+(i+1)%n;idx.push(k-n,l-n,k,k,l-n,l);
      }
    });
    let b=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)idx.push(0,i+1,i,b,b+i,b+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();
    return mesh(parent,g,m)
  }
  function stick(parent,m,r,top=r){
    return mesh(parent,new T.CylinderGeometry(top,r,1,10),m);
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z),Y=v(0,1,0),temp=v(0,0,0);
  function place(o,a,b){
    o.position.copy(a).lerp(b,.5);temp.subVectors(b,a);o.scale.y=temp.length();
    o.quaternion.setFromUnitVectors(Y,temp.normalize());return o;
  }
  root.add(body);body.add(head);head.position.set(0,.636,-.044);
  // Shell, articulated sleeve yoke and trimmed waistband.
  section(body,red,[[-.073,.207,.158,.02],[-.046,.224,.165,.02],[.007,.215,.159,.023],
    [.041,.221,.169,.018],[.103,.195,.16],[.159,.204,.156],[.21,.198,.155],[.34,.234,.16],
    [.442,.246,.14],[.496,.201,.128],[.532,.136,.11]],.018);
  section(body,darkRed,[[-.073,.211,.164,.022],[-.052,.228,.17,.02]],.01);
  section(body,orange,[[.417,.237,.148],[.455,.245,.144],[.492,.217,.138],[.533,.134,.119]]);
  section(body,navy,[[.47,.125,.11],[.55,.137,.116],[.615,.096,.105]]);
  ell(body,darkRed,0,.465,.118,.185,.094,.1);
  ell(body,orange,0,.483,.126,.184,.076,.099);
  // Technical pack with back pad, two compartments, piping and compression straps.
  for(const s of [-1,1]){
    ell(body,black,s*.151,.347,.028,.049,.186,.155).rotation.z=s*.235;
    ell(body,trim,s*.138,.246,.149,.023,.163,.048).rotation.z=-s*.12;
  }
  section(body,black,[[.027,.1,.041,.177],[.057,.145,.081,.19],[.24,.15,.092,.183],[.386,.129,.072,.178],[.424,.093,.047,.165]]);
  section(body,navy,[[.074,.095,.047,.235],[.21,.127,.068,.23],[.354,.11,.056,.218],[.398,.086,.041,.189]]);
  for(const s of [-1,1]){
    block(body,trim,s*.103,.216,.268,.012,.214,.014).rotation.z=-s*.045;
    for(let j=0;j<2;j++)block(body,black,s*.125,.122+j*.169,.239,.062,.032,.069).rotation.y=s*.52;
    block(body,white,s*.018,.3,.294,.012,.056,.008).rotation.z=s*.59;
    block(body,orange,s*.098,.115,.267,.015,.045,.016);
  }
  // Helmet, amber goggle lens, two vents and woven band.
  ell(head,black,0,-.029,-.006,.113,.139,.118);
  section(head,shell,[[-.038,.133,.137,.012],[-.012,.143,.162],[.042,.144,.161],
    [.089,.126,.143],[.125,.094,.115],[.147,.048,.065],[.152,.008,.014]]);
  section(head,rubber,[[-.024,.144,.163],[.021,.148,.165]]);
  section(head,trim,[[.012,.149,.166],[.02,.148,.166]]);
  block(head,white,0,-.002,.166,.064,.017,.004);
  ell(head,lens,0,-.009,-.114,.141,.064,.07);
  ell(head,shell,0,.044,-.111,.149,.014,.078);
  for(const s of [-1,1]){
    ell(head,rubber,.114*s,-.057,0,.025,.048,.047);
    ell(head,rubber,.066*s,.137,.018,.012,.009,.057).rotation.z=-s*.42;
    block(head,orange,.13*s,-.005,.074,.019,.027,.039).rotation.y=s*1.08;
  }
  const limbs=[];
  for(const s of [-1,1]){
    const ski=new T.Group();root.add(ski);
    // Laminated ski with real sidecut, curved tip and raised tail.
    const positions=[],indices=[];
    const edge=[[-1.11,.116,.022],[-1.07,.091,.064],[-.96,.04,.074],[-.78,.019,.069],[-.1,.02,.055],[.54,.02,.064],[.745,.02,.069],[.818,.047,.065],[.842,.064,.048]];
    for(let j=0;j<edge.length;j++){
      const [z,y,w]=edge[j];positions.push(-w,y,z,w,y,z,-w,y-.018,z,w,y-.018,z);
      if(j){const k=j*4;indices.push(k-4,k,k+1,k-4,k+1,k-3,k-4,k-2,k+2,k-4,k+2,k,k-3,k+1,k+3,k-3,k+3,k-1,k+2,k-2,k-1,k+2,k-1,k+3)}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    indices.push(32,33,34,33,35,34);geo.setIndex(indices);geo.computeVertexNormals();mesh(ski,geo,orange);
    block(ski,black,0,.023,.201,.109,.008,.733);
    for(let j=0;j<3;j++)block(ski,j===2?white:navy,0,.024,.59+j*.045,.118,.01,.028).rotation.y=.15;
    block(ski,black,0,.038,-.012,.103,.042,.472);
    block(ski,steel,0,.085,.157,.102,.069,.083);
    block(ski,rubber,0,.09,-.057,.124,.085,.319);
    ell(ski,shell,0,.124,-.054,.071,.071,.156);
    section(ski,shell,[[.11,.064,.102],[.168,.069,.085],[.25,.075,.081]]);
    for(let j=0;j<2;j++)block(ski,j?red:steel,0,.15+j*.053,.081,.109,.029,.019);
    const thigh=section(root,navy,[[-.51,.091,.094],[-.38,.118,.115],[-.24,.111,.114],[-.19,.119,.122],[.14,.135,.138],[.42,.13,.124],[.51,.11,.112]],.025);
    const shin=section(root,black,[[-.5,.088,.089],[-.33,.102,.105],[-.245,.093,.101],[-.19,.11,.113],[.16,.098,.098],[.3,.112,.099],[.49,.104,.105]],.03);
    const knee=ell(root,navy,0,0,0,.11,.117,.11);
    const sleeve=section(root,red,[[-.52,.083,.086],[-.39,.097,.098],[-.31,.088,.09],[.04,.105,.1],[.31,.109,.105],[.5,.082,.09]],.022);
    const shoulder=ell(root,orange,0,0,0,.107,.099,.111);
    const elbow=ell(root,red,0,0,0,.094,.099,.091);
    const fore=section(root,orange,[[-.47,.067,.068],[-.28,.074,.078],[.09,.088,.092],[.21,.085,.086],[.41,.095,.093],[.5,.08,.079]],.021);
    const cuff=stick(root,black,.069,.071),glove=ell(root,black,0,0,0,.069,.085,.084);
    const pole=stick(root,trim,.008,.011),grip=stick(root,rubber,.022,.021),
      paint=stick(root,red,.009,.009),disc=stick(root,rubber,.057,.057);
    limbs.push({s,ski,thigh,shin,knee,sleeve,shoulder,elbow,fore,cuff,glove,pole,grip,paint,disc})
  }
  function pose(a,pitch,bank,time,menu){
    const k=a.turn, move=Math.min(1,a.speed/12),tuck=a.tuck,air=Math.min(a.air*5,1);
    const crouch=.15*tuck+.1*Math.abs(k)+.11*air+.089*a.impact+.065*a.brake;
    const hip=.837-crouch+.011*Math.sin(time*(move?10:2.1));
    const lean=k*.264,crash=a.crash?Math.min(1,(1.32-a.crash)*4):0;
    root.rotation.order='YXZ';root.rotation.y=-a.angle;
    root.rotation.z=1.36*crash;
    body.position.set(lean,hip,.075+.18*crouch);
    body.rotation.set(-.29-.54*tuck-.1*move+.05*Math.sin(time*1.7),.23*k+(menu?-.18:0),-.27*k,'ZXY');
    head.rotation.set(.16+.48*tuck+(menu?.07:0),menu?-.38+.052*Math.sin(time):-.21*k,.13*k);
    for(const l of limbs){
      const s=l.s,x=s*(.175+.046*a.brake+.035*Math.abs(k));
      l.ski.position.set(x,.009+bank*x,s*(k*.118-.035));
      l.ski.rotation.set(pitch+air*.165,(-a.brake*.22+.017)*s,-k*.36+bank,'YXZ');
      const ankle=v(x,.211+bank*x,l.ski.position.z-.022);
      const knee=v(x+.20*k,.515-crouch*.51+bank*x*.55,-.176-crouch*.53+s*k*.08);
      const thigh=v(lean+.109*s,hip,.07+.22*crouch);
      l.knee.position.copy(knee);place(l.shin,ankle,knee);place(l.thigh,knee,thigh);
      const shoulder=v(.212*s,.437,0).applyEuler(body.rotation).add(body.position);
      const elbow=v(.37*s+lean*1.18,shoulder.y-.26+.12*tuck+.06*k*s,shoulder.z+.049+tuck*.18);
      const wrist=v((.414+.13*air-.09*tuck)*s+lean*1.35,elbow.y-.083+.128*tuck-.068*k*s+.032*Math.sin(5*time+s)*move,elbow.z-.283);
      l.shoulder.position.copy(shoulder);l.elbow.position.copy(elbow);l.glove.position.copy(wrist);
      place(l.sleeve,elbow,shoulder);place(l.fore,wrist,elbow);place(l.cuff,wrist,wrist.clone().lerp(elbow,.24));
      const delta=v(.244*s,-.72+.35*move+.14*tuck,.65+.44*move).normalize();
      const p=t=>wrist.clone().addScaledVector(delta,t);
      place(l.pole,p(1.19),wrist);place(l.grip,p(.156),p(-.066));place(l.paint,p(1.06),p(.67));place(l.disc,p(1.116),p(1.101));
    }
  }
  return {root,pose}
}
