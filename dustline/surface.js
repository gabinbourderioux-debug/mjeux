'use strict';
// Baked trail distances and tyre ruts. Micro-detail stays in world units.
function trailMask(T) {
  const {roads,mountain,obstacles,props}=Sierra;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=3072;
  ctx.setTransform(2,0,0,2,1536,1536);
  ctx.fillStyle='#000';ctx.fillRect(-768,-768,1536,1536);
  ctx.lineJoin=ctx.lineCap='round';
  function stroke(col,w,shift){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();
    for(const points of roads){
      for(let j=0;j<points.length;j++){
        const [x,z]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)];
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const off=shift+.21*Math.sin((x+z)*.27)+.14*Math.sin(z*.09);
        ctx[j?'lineTo':'moveTo'](x-Math.sin(angle)*off,z+Math.cos(angle)*off);
      }
    }
    ctx.stroke();
  }
  const w=mountain?5:9;
  for(let i=8;i>=0;i--)stroke('rgb('+(255-30*i)+',0,0)',w+i*.71,0);
  ctx.globalCompositeOperation='lighter';
  for(const off of mountain?[-1,1]:[-3,-1,1,3]){
    stroke('rgb(0,51,0)',.99,off);
    stroke('rgb(0,165,0)',.47,off);
  }
  for(const o of [...obstacles,...props]){
    if(o.kind==='skyline')continue;
    ctx.fillStyle=o.kind==='pine'?'#000032':'#000045';
    ctx.beginPath();ctx.ellipse(o.x,o.z,o.r*1.35+.4,o.r*1.27+.4,0,0,Math.PI*2);ctx.fill();
    if(o.height>3){
      ctx.beginPath();ctx.ellipse(o.x-o.height*.46,o.z+o.height*.27,o.r*.87+o.height*.51,
        o.r*.63+(o.kind==='pine'?1.1:0),-.51,0,Math.PI*2);ctx.fill();
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.flipY=false;return tex;
}

function landMaterials(T){
  const alpine=Sierra.mountain;
  const loader=new T.TextureLoader();
  function texture(name){
    const t=loader.load('dustline/'+name+'.webp');
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  const values={
    surfaceTex:{value:texture(alpine?'snow':'sand')},
    roadTex:{value:texture(alpine?'mud':'grit')},
    cliffTex:{value:texture(alpine?'granite':'shale')},
    maskTex:{value:trailMask(T)}
  };
  if(alpine){
    const {n,step,size,powderField,climbs,smooth}=Sierra;
    const field=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++)field[i*4]=powderField[i]*195;
    for(const c of climbs)for(const [x,z] of c.path){
      const row=Math.round((z+size)/step);
      for(let i=Math.floor((x+size-7)/step);i*step-size<x+7;i++){
        const k=(row*n+i)*4+1;
        field[k]=Math.max(field[k],255*(1-smooth(2.6,6.6,Math.abs(i*step-size-x))));
      }
    }
    const zones=new T.DataTexture(field,n,n,T.RGBAFormat);
    zones.minFilter=zones.magFilter=T.LinearFilter;zones.needsUpdate=true;
    values.zoneTex={value:zones};
  }
  function material(rock){
    const m=new T.MeshLambertMaterial({side:rock?T.DoubleSide:T.FrontSide});
    m.customProgramCacheKey=()=> (rock?'cliff':'slope') + (alpine?'snow':'sand');
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,values);
      const common='varying vec3 landPoint; varying vec3 landNormal;\n';
      shader.vertexShader=common+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlandPoint=(modelMatrix*vec4(position,1.)).xyz;landNormal=normalize(mat3(modelMatrix)*normal);');
      shader.fragmentShader=common+`
        uniform sampler2D surfaceTex,roadTex,cliffTex,maskTex,zoneTex;
        const bool snow=${alpine?'true':'false'};
        const bool isCliff=${rock?'true':'false'};
        vec3 rockSample(vec3 pt,vec3 norm){
          vec3 b=pow(abs(norm),vec3(5.));b/=max(.001,b.x+b.y+b.z);
          return b.x*texture2D(cliffTex,pt.zy).rgb+b.y*texture2D(cliffTex,pt.xz).rgb+b.z*texture2D(cliffTex,pt.xy).rgb;
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 p=landPoint.xz;
        vec3 up=normalize(landNormal);
        vec3 stone=rockSample(landPoint/(isCliff?10.:14.),up);
        vec3 det=texture2D(roadTex,p*.177).rgb;
        vec3 micro=texture2D(surfaceTex,p*.127+det.xy*.013).rgb;
        vec3 small=texture2D(roadTex,p*.59).rgb;
        float patchiness=texture2D(cliffTex,p*.027).b;
        vec3 mask=texture2D(maskTex,(p+.75*(det.xy-.5))/1536.+.5).rgb;
        float road=isCliff?0.:smoothstep(.16,.91,mask.r+(patchiness-.5)*.81+(det.b-.5)*.39);
        float rut=mask.g*road;
        float roughness=1.-smoothstep(.73,.945,abs(up.y)+.11*(stone.b-.5));
        float scree=(isCliff?1.:roughness)*(1.-road*.72);
        vec3 bed=snow?vec3(.69,.75,.81):vec3(.844,.444,.195);
        vec3 path=snow?vec3(.157,.104,.073):vec3(.588,.30,.138);
        if(snow){
          float wet=1.-smoothstep(.32,1.42,abs(landPoint.y-(landPoint.z>130.?6.:34.)));
          road=max(road,wet*(1.-scree));
          path*=1.-wet*.61;
          if(isCliff)scree=1.-smoothstep(.47,.91,up.y+(patchiness-.5)*.53);
        }
        vec3 rocky=snow?vec3(.179,.171,.16):vec3(.434,.145,.061);
        float layer=sin(landPoint.y*1.25+3.*patchiness+stone.b*.6);
        rocky*=clamp(.97+2.35*(stone.b-.5)+.46*(patchiness-.5)+.11*layer,.24,2.1);
        bed*=clamp(1.+(micro.b-.5)*1.62+(patchiness-.5)*.47+(small.b-.5)*.39,.33,1.6);
        path*=clamp(1.+(det.b-.5)*2.6+(small.b-.5)*1.44,.24,1.8);
        vec3 color=mix(bed,path,road)*(1.-rut*.44);
        color=mix(color,rocky,scree);
        if(!isCliff){
          if(snow){
            vec2 zone=texture2D(zoneTex,(p+.75*(det.xy-.5))/1538.+.5).rg;
            float drift=sin(.74*p.y+.24*p.x+2.6*patchiness+det.g*.54);
            vec3 fresh=vec3(.69,.85,.98)*(.99+.051*drift+.31*(micro.b-.5));
            color=mix(color,fresh,smoothstep(.04,.77,zone.r)*.88);
            color=mix(color,rocky*(.95+.82*(det.b-.5)),smoothstep(.16,.88,zone.g+.75*(small.b-.5)));
          }
          color*=1.-mask.b*.82;
          if(!snow&&abs(p.y+515.)<8.&&abs(p.x-89.)<141.){
            color=mix(vec3(.147,.104,.095),vec3(.7,.61,.41),step(abs(p.y+515.),.46)*step(.45,fract(p.x/15.)));
          }
        }
        diffuseColor.rgb=color;
        vec2 grit=mix(micro.rg-.5,det.rg-.5,road)*(snow?.97:1.55)+(small.rg-.5)*.45;
        if(!snow&&!isCliff){
          float crest=sin(p.x*7.9+p.y*11.2+sin(p.y*1.14)+micro.g+2.2*sin(p.x*1.35));
          grit+=vec2(.068,.093)*crest*(1.-road);
        }
        vec3 bump=mix(vec3(grit.x,0.,-grit.y),vec3(stone.x-.5,stone.y-.5,stone.x+stone.y-1.)*.84,scree);
      `).replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal=normalize(normal+mat3(viewMatrix)*bump);
      `);
    };
    return m;
  }
  return {terrain:material(false),rock:material(true),noise:values.roadTex.value};
}

function atmosphere(T,scene,noise){
  const sky=new T.Mesh(new T.SphereGeometry(2240,40,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{cloudMap:{value:noise},winter:{value:Sierra.mountain}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D cloudMap;uniform bool winter;
      float hash(vec2 p){return fract(sin(dot(mod(p,51.),vec2(12.9898,78.233)))*43758.5453);}
      float n(vec2 p){
        vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 i=floor(p);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec3 p=normalize(dir);
        float h=smoothstep(-.07,.42,p.y);
        vec3 col=mix(winter?vec3(.77,.87,.96):vec3(1.,.693,.405),winter?vec3(.154,.36,.594):vec3(.086,.383,.625),h);
        col=mix(col,vec3(.026,.11,.26),smoothstep(.34,.99,p.y));
        vec3 sun=normalize(vec3(.39,.219,-1.));
        float d=distance(sun,p);
        col+=vec3(.9,.63,.36)*exp(-d*6.)+vec3(.59,.5,.38)*exp(-d*28.);
        vec2 q=p.xz/max(p.y,.018)*vec2(.51,.89);
        float value=.52*n(q)+.26*n(q*2.15)+.15*n(q*4.4)+.07*n(q*9.)+.045*texture2D(cloudMap,q*.14).r;
        float cloud=smoothstep(.515,.72,value)*smoothstep(.03,.24,p.y);
        col=mix(col,vec3(.99,.97,.935)*(.81+.24*value),cloud*.84);
        col=mix(col,vec3(1.,.98,.85),1.-smoothstep(.023,.026,d));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));sky.renderOrder=-10;scene.add(sky);return sky;
}
