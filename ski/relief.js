function createRelief(T,scene,panorama,pine){
  const W=Massif,{sin,cos,abs,min,max}=Math;
  const V=(...a)=>new T.Vector3(...a),geometry=(pts,faces,colors)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    if(faces)g.setIndex(faces);if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();return g;
  };
  const make=(g,m,cast=true,receive=true)=>{
    const mesh=new T.Mesh(g,m);mesh.castShadow=cast;mesh.receiveShadow=receive;return mesh;
  };
  scene.background=new T.Color(0x9bcbfa);
  scene.fog=new T.FogExp2(0xc0d9f4,.00245);
  const skyTexture=new T.Texture(panorama);skyTexture.colorSpace=T.SRGBColorSpace;
  skyTexture.wrapS=T.MirroredRepeatWrapping;skyTexture.needsUpdate=true;
  const sky=new T.Mesh(new T.SphereGeometry(1300,44,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:skyTexture},level:{value:0}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D sky; uniform float level;varying vec3 dir;
      void main(){
       vec3 n=normalize(dir);float yaw=atan(n.x,-n.z),el=asin(n.y);
       vec2 p=vec2(.565+yaw/2.95,.49+el/.99-level*.046);
       vec3 col=texture2D(sky,p).rgb;
       col=mix(col,vec3(.52,.69,.88),1.-smoothstep(-.02,.16,p.y));
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
  }));
  sky.renderOrder=-2;scene.add(sky);
  const sun=new T.DirectionalLight(0xfff1d8,2.52);
  scene.add(sun,sun.target,new T.HemisphereLight(0xb1ceff,0xd7e9ff,1.73));
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-33,right:33,bottom:-33,top:33,near:.5,far:186});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00023;sun.shadow.normalBias=.018;sun.shadow.radius=2;
  const rand=W.random(53);
  // A seamless noise tile sampled at several scales for wind-packed snow and granite.
  const data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++)data[i]=rand()*255;
  const noise=new T.DataTexture(data,256,256);
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
  function snowMaterial(rock){
    const material=new T.MeshLambertMaterial({color:0xffffff});
    material.customProgramCacheKey=()=>rock?'granite':'neige';
    material.onBeforeCompile=shader=>{
      shader.uniforms.flakes={value:noise};
      const varying='varying vec3 worldP; varying vec3 info;\n';
      shader.vertexShader='attribute vec3 snow;\n'+varying+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 P=vec4(position,1.);
        #ifdef USE_INSTANCING
          P=instanceMatrix*P;
        #endif
        worldP=(modelMatrix*P).xyz; info=snow;`);
      shader.fragmentShader=varying+'uniform sampler2D flakes;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=worldP.xz+worldP.y*vec2(.38,.85);
        float dist=length(worldP-cameraPosition);
        vec3 n1=texture2D(flakes,st*.0078).rgb-.5;
        vec3 n2=texture2D(flakes,st*.044).rgb-.5;
        vec3 n3=texture2D(flakes,st*.23).rgb-.5;
        float large=texture2D(flakes,st*.00105).r-.5;
        float grain=dot(n3,vec3(.12,.15,.09));
        `+(rock?`
        vec3 veins=texture2D(flakes,vec2(worldP.x+worldP.z,worldP.y*4.+worldP.x*.53)*.00057).rgb-.5;
        float crags=veins.x+veins.z+n1.x*.5;
        float seam=sin(.89*worldP.y+worldP.x*.33+.45*worldP.z+.7*large+.27*n1.z);
        float fleck=n2.x+.58*n1.y+.4*n3.x;
        float cap=smoothstep(.32,.54,info.x+large*.25+.28*n1.x+.14*n2.r+.11*n3.x);
        vec3 granite=vec3(.093,.115,.145)*max(.26,1.+.8*fleck+.67*large+.69*crags+.24*seam);
        granite+=vec3(.16,.18,.21)*smoothstep(.23,.72,fleck+.43*crags+.21*large);
        diffuseColor.rgb=mix(granite,vec3(.91,.966,1.)*(1.+grain),cap);
        `:`
        float groom=1.-smoothstep(-.6,.64,info.y+n1.y*.33);
        float ridge=info.x*115.;
        float cord=sin(ridge)*.042+sin(ridge*2.)*.012;
        cord*=1.-smoothstep(.65,3.8,fwidth(ridge));
        float ruts=sin(info.x*2.+n1.x*.05);
        float rut=pow(abs(ruts),32.);
        float dust=grain+n2.z*.059+large*.075;
        float drift=dot(n1,vec3(.127,.095,.079))+n2.x*.112+large*.105;
        float track=sin(info.x*1.35+sin(worldP.z*.21)*3.);
        float dent=(1.-smoothstep(.05,.21,abs(track)))*(1.-smoothstep(4.,28.,dist));
        float slope=mix(drift+.04,cord+.035-rut*.052-dent*.075,groom);
        float border=1.-smoothstep(0.,2.2,abs(info.y+.35));
        vec3 base=mix(vec3(.86,.931,1.),vec3(.774,.879,.977),groom);
        diffuseColor.rgb=base*(1.+slope+dust-.135*border)*info.z;
        `));
    };
    return material;
  }
  const snow=snowMaterial(false),stone=snowMaterial(true);
  function ground(x0,d0,spanX,spanD,step){
    const pts=[],idx=[],extra=[];
    const nx=Math.round(spanX/step),ny=Math.round(spanD/step);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const x=x0+i*spanX/nx,d=d0+j*spanD/ny,n=W.nearest(x,d);
      pts.push(x,W.height(x,d,n),-d);extra.push(n.side,n.gap+W.smooth(W.end,W.end+35,d)*44,1);
      const k=j*(nx+1)+i;
      if(j&&i)idx.push(k-nx-2,k-nx-1,k-1,k-1,k-nx-1,k);
    }
    const g=geometry(pts,idx);g.setAttribute('snow',new T.Float32BufferAttribute(extra,3));
    // Match normals at patch boundaries.
    const normal=g.attributes.normal;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)if(!i||!j||i===nx||j===ny){
      const k=j*(nx+1)+i,grad=W.gradient(pts[k*3],-pts[k*3+2],step);
      const v=V(-grad[0],1,grad[1]).normalize();normal.setXYZ(k,v.x,v.y,v.z);
    }
    return make(g,snow,false)
  }
  function boulder(seed){
    const rng=W.random(seed*133+77),pts=[],idx=[],extra=[],N=11;
    const ring=[];
    for(let i=0;i<N;i++)ring.push([2*Math.PI*(i+rng()*.51)/N,.74+rng()*.42,rng()*.48]);
    const dx=rng()*.57-.24,dz=rng()*.45-.23;
    for(let j=0;j<=6;j++)for(let i=0;i<N;i++){
      const [a,r,t]=ring[i],f=r*[.85,1,.92,.78,.67,.46,.014][j]*(.93+rng()*.17);
      const y=[-1.42,.09,.43,.68,.77,.94,1][j]+(t-.23)*[0,1.1,.84,1,1,.52,0][j];
      pts.push(sin(a)*f+dx*y,y,cos(a)*f+dz*y);
      extra.push([0,.09,.16,.28,.7,.98,1][j]+(rng()-.5)*.24,0,0);
      if(j){const k=j*N+i,l=j*N+(i+1)%N;idx.push(k-N,l-N,k,l-N,l,k)}
    }
    for(let i=1;i<N-1;i++)idx.push(6*N,6*N+i,6*N+i+1);
    const g=geometry(pts,idx);g.setAttribute('snow',new T.Float32BufferAttribute(extra,3));
    const flat=g.toNonIndexed();flat.computeVertexNormals();const normals=flat.attributes.normal,attr=flat.attributes.snow;
    for(let i=0;i<normals.count;i++)attr.setX(i,attr.getX(i)*.67+.40*normals.getY(i));
    return flat;
  }
  // Intersecting alpha-tested branch planes over a tapered trunk. This keeps
  // silhouettes and directional shadows at a distance with few triangles.
  function spruce(count){
    const pts=[],idx=[],uv=[];
    for(let i=0;i<count;i++){
      const a=i*Math.PI/count,dx=sin(a)*1.21,dz=cos(a)*1.21,j=4*i;
      pts.push(-dx,-.02,-dz,dx,-.02,dz,dx,1,dz,-dx,1,-dz);
      idx.push(j,j+1,j+2,j,j+2,j+3);uv.push(0,0,1,0,1,1,0,1);
    }
    const g=geometry(pts,idx);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
  }
  const needles=new T.Texture(pine);needles.colorSpace=T.SRGBColorSpace;needles.needsUpdate=true;
  const wood=new T.MeshBasicMaterial({map:needles,color:0xe6f1ff,alphaTest:.47,side:T.DoubleSide});
  const rocks=Array.from({length:6},(_,i)=>boulder(i)),trees=[spruce(3),spruce(4)],fir=spruce(2);
  const trunk=new T.CylinderGeometry(.45,1,1,7);
  const cylinder=new T.CylinderGeometry(1,1,1,9),cube=new T.BoxGeometry(1,1,1);
  const plain=color=>new T.MeshLambertMaterial({color});
  const poleMats=W.runs.map(r=>plain(r.color)),white=plain(0xfafcff),brown=plain(0x7d4630), roof=plain(0x4c3029),
        glass=plain(0xffbf55);
  const blank=new T.Object3D();
  function batch(g,m,list,cast=true){
    const inst=new T.InstancedMesh(g,m,list.length);
    list.forEach(([x,y,z,w,h,b,a],i)=>{
      blank.position.set(x,y,z);blank.rotation.set(0,a||0,0);blank.scale.set(w,h,b);
      blank.updateMatrix();inst.setMatrixAt(i,blank.matrix);
    });
    inst.castShadow=cast;inst.receiveShadow=true;return inst
  }
  function signTexture(i,finish){
    const c=document.createElement('canvas'),s=c.getContext('2d');c.width=finish?3072:256;c.height=256;
    s.fillStyle=W.runs[i].color;s.fillRect(0,0,c.width,c.height);s.fillStyle=s.strokeStyle='white';s.lineWidth=7;
    if(!finish){s.beginPath();s.arc(128,128,115,0,Math.PI*2);s.stroke()}
    s.textAlign='center';if(finish){for(let j=0;j<3;j++)for(let k=0;k<8;k++)if((j+k)%2===0){s.fillRect(k*85,85*j,85,85);s.fillRect(c.width-(k+1)*85,85*j,85,85)}}s.font='900 '+(finish?140:151)+'px Arial';s.fillText(finish?'ARRIVÉE':String(i+1),c.width/2,179);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  }
  const signs=W.runs.map((r,i)=>signTexture(i,false)),arch=W.runs.map((r,i)=>signTexture(i,true));
  const disk=new T.CircleGeometry(.46,32);
  const patches=[];
  // Chunks share geometry across instances. Only the nearby patches cast dynamic shadows.
  function decor(list,group,close,far){
    const batches=new Map();
    function add(g,m,...data){
      let byMat=batches.get(g);if(!byMat)batches.set(g,byMat=new Map());
      if(!byMat.has(m))byMat.set(m,[]);byMat.get(m).push(data);
    }
    const foliage=[[],[]],all=[];
    for(const o of list){
      const {x,y,d,w,h,angle,i}=o,z=-d;
      if(o.type==='rock')add(rocks[o.seed%rocks.length],stone,x,y,z,w,h,w*.92,angle);
      else if(o.type==='tree'){
        add(trunk,roof,x,y+.04*h,z,w*.071,.49*h,w*.071);
        const data=[x,y,z,w,h,w,angle];foliage[o.seed%2].push(data);all.push(data)
      }else if(o.type==='pole'){
        add(cylinder,poleMats[i],x,y+.94,z,.059,2.52,.059);
        add(cylinder,white,x,y+1.34,z,.062,.28,.062);
        if(o.sign){const m=make(disk,signs[i],false,false);m.position.set(x,y+2.03,z+.07);group.add(m)}
      }else if(o.type==='finish'){
        for(const s of [-1,1])add(cube,poleMats[i],x+s*w,y+2.45,z,.72,7.4,.74);
        const m=make(new T.PlaneGeometry(2*w+.73,2.5),arch[i]);m.position.set(x,y+5.25,z);group.add(m);
      }else if(o.type==='house'){
        add(cube,brown,x,y+1.48,z,12,6,9);
        for(let l=-2;l<=2;l++)add(cube,glass,x+2.22*l,y+2.79,z+4.51,1.13,1.51,.1);
        for(const s of [-1,1]){
          const m=make(cube,white);m.scale.set(8,.72,11);m.position.set(x+s*3.4,y+5.35,z);
          m.rotation.z=-s*.39;group.add(m);
        }
        add(cube,roof,x+3.1,y+5.47,z,1.22,3.1,1.02);
      }
    }
    for(const [g,map] of batches)for(const [m,a]of map)group.add(batch(g,m,a));
    if(all.length){
      foliage.forEach((f,i)=>{if(f.length)close.add(batch(trees[i],wood,f))});far.add(batch(fir,wood,all,false))
    }
  }
  const grid=100;
  const chunks=new Map();
  for(const o of W.objects){
    const key=Math.floor(o.x/grid)+','+Math.floor(o.d/grid);
    if(!chunks.has(key))chunks.set(key,[]);
    chunks.get(key).push(o);
  }
  for(let j=-1;j<26;j++)for(let i=-5;i<5;i++){
    const group=new T.Group(),close=new T.Group(),far=new T.Group(),x=i*grid,d=j*grid;
    const layer=ground(x,d,grid,grid,abs(i+.5)<3?1.5625:3.125);
    group.add(layer);decor(chunks.get(i+','+j)||[],group,close,far);group.add(close,far);
    scene.add(group);patches.push({group,close,far,x:x+50,d:d+50});
  }
  function update(s,camera,menu){
    sky.position.copy(camera.position);sky.material.uniforms.level.value=s.d/W.end;
    const focusD=Math.floor(s.d+12),focusX=Math.floor(s.x);
    sun.target.position.set(focusX,W.height(focusX,focusD),-focusD);
    sun.position.copy(sun.target.position).add(V(-52,66,34));
    for(const p of patches){
      const dz=p.d-s.d,dx=abs(p.x-s.x),dist=dx*dx+dz*dz;
      p.group.visible=dz>-120&&dist<430000;
      if(p.group.visible){
        p.close.visible=dist<28500;p.far.visible=!p.close.visible;
      }
    }
  }
  return {update,sun};
}
