'use strict';
// A single off-screen pass reflects the closest stretch of water. Distant
// reaches use the sky colour. The shoreline is sampled from the driving mesh.
function waterSystem(T,scene,renderer,sky,noise,mobile) {
  const {mountain,rivers,ground,waterAt}=Sierra;
  const target=new T.WebGLRenderTarget(mobile?400:720,mobile?256:440);
  const mirror=new T.PerspectiveCamera(),clip=new T.Plane(new T.Vector3(0,1,0),0);
  const surface=[],view=new T.Vector3(),vp=new T.Matrix4(),where=new T.Vector3();
  const uniforms={image:{value:target.texture},mirrorVP:{value:vp},noiseTex:{value:noise},
    activeLevel:{value:-100},time:{value:0},truck:{value:where},flow:{value:mountain?1:.13}};
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute float depthHere;varying float waterDepth;varying vec3 wp;
      void main(){
        waterDepth=depthHere;
        wp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D image,noiseTex;uniform mat4 mirrorVP;
      uniform float time,activeLevel,flow;uniform vec3 truck;
      varying vec3 wp;varying float waterDepth;
      void main(){
        vec2 st=wp.xz;
        vec2 current=vec2(time*flow,0.);
        vec2 n=texture2D(noiseTex,(st-current)*.147).rg-.5;
        n+=.43*(texture2D(noiseTex,(st.yx-current.yx*.72)*.32).gr-.5);
        n+=vec2(.127*sin(st.x*2.7+st.y*1.1-time*flow*2.9),.164*sin(st.y*2.+time*1.87+st.x*.86));
        vec2 local=st-truck.xy;
        float d=length(local);
        float wake=exp(-d*.64)*min(1.,truck.z*.13);
        float phase=d*6.2-time*7.8+1.25*n.y+dot(st,vec2(.72,.49));
        n+=wake*sin(phase)*local*.31;
        vec3 normal=normalize(vec3(n.x*.29,1.,n.y*.32));
        vec3 v=normalize(cameraPosition-wp);
        float fresnel=pow(1.-clamp(dot(v,normal),0.,1.),3.);
        vec4 p=mirrorVP*vec4(wp,1.);
        vec2 uv=p.xy/p.w*.5+.5+n*.041;
        vec3 reflection=vec3(.39,.61,.77);
        if(abs(wp.y-activeLevel)<.1&&p.w>0.&&all(lessThan(abs(uv-.5),vec2(.499))))
          reflection=texture2D(image,uv).rgb;
        float shoal=1.-smoothstep(.0,.92,waterDepth);
        vec3 base=mix(vec3(.016,.143,.164),vec3(.114,.427,.40),shoal);
        vec3 col=mix(base,reflection,.19+.75*fresnel);
        float sun=max(dot(reflect(-v,normal),normalize(vec3(.39,.219,-1.))),0.);
        float foam=(1.-smoothstep(.0,.235,waterDepth+n.x*.37))*.48+smoothstep(.385,.695,length(n))*flow*.46+wake*(.48+.92*abs(n.y));
        col=mix(col,vec3(.86,.95,1.),clamp(foam,0.,.9))+vec3(1.,.98,.844)*pow(sun,157.)*3.;
        col=mix(col,vec3(.68,.79,.86),smoothstep(185.,630.,distance(wp,cameraPosition)));
        gl_FragColor=vec4(col,clamp(.87+fresnel*.23-shoal*.38+foam,.3,1.));
        #include <colorspace_fragment>
      }`
  });
  const waters=mountain?rivers:[{level:0,center:()=>-57}];
  for(const river of waters){
    const len=mountain?1536:252,w=mountain?67:293;
    const g=new T.PlaneGeometry(len,w,Math.round(len/1.5),Math.round(w/1.5));g.rotateX(-Math.PI/2);
    const p=g.attributes.position,depth=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)+(mountain?0:385),z=p.getZ(i)+river.center(x);
      p.setXYZ(i,x,river.level,z);depth.push(river.level-ground(x,z));
    }
    g.setAttribute('depthHere',new T.Float32BufferAttribute(depth,1));
    const o=new T.Mesh(g,mat);o.renderOrder=1;scene.add(o);surface.push(o);
  }
  let frame=0,last=-100;
  function reflect(camera,car,time){
    uniforms.time.value=time;where.set(car.x,car.z,Math.abs(car.speed));
    const y=waterAt(car.x,car.z);
    const close=mountain?Math.abs(car.z-rivers[y===6?0:1].center(car.x))<156:
      Math.hypot(car.x-385,car.z+57)<230;
    const level=mountain?y:0;
    if(!close||camera.position.y<level+.05){uniforms.activeLevel.value=-100;return}
    if(level===last&&++frame%(mobile?4:2))return;
    last=level;uniforms.activeLevel.value=level;
    mirror.position.copy(camera.position);mirror.position.y=2*level-camera.position.y;
    camera.getWorldDirection(view);view.y*=-1;
    mirror.up.set(0,-1,0);mirror.lookAt(view.add(mirror.position));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const backup=renderer.clippingPlanes;
    clip.constant=-level+.025;renderer.clippingPlanes=[clip];
    renderer.shadowMap.autoUpdate=false;
    for(const o of surface)o.visible=false;
    sky.position.copy(mirror.position);
    renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null);
    sky.position.copy(camera.position);
    for(const o of surface)o.visible=true;
    renderer.shadowMap.autoUpdate=true;renderer.clippingPlanes=backup;
  }
  return {reflect,surface};
}
