'use strict';
// A single paint pass supplies the surface, the atlas and the overhead renderer.
function paintSierra(map=false) {
  const {roads,ground,obstacles,props,seed,size}=Sierra;
  const {mountain,waterAt}=Sierra;
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  const w=canvas.width=canvas.height=map?1024:3072;
  const rand=seed(777), s=w/(size*2);
  ctx.setTransform(s,0,0,s,w/2,w/2);
  ctx.fillStyle=map?'#cf9162':'#eea361';
  ctx.fillRect(-size,-size,size*2,size*2);
  function ellipse(x,z,r,d,col,t=0) {
    ctx.fillStyle=col; ctx.beginPath();ctx.ellipse(x,z,r,d,t,0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<6000;i++){
    const x=rand()*1536-768,z=rand()*1536-768;
    const c=ground(x,z)>38?'#a4422720':rand()<.5?'#ffdc801c':'#cc4d1f15';
    ellipse(x,z,rand()*62,rand()*20,c,-.4+rand()*.45);
  }
  if(mountain){
    // Relief shading stays legible at both atlas and radar scale.
    for(let i=-768;i<768;i+=4)for(let j=-768;j<768;j+=4){
      const h=ground(i,j),slope=ground(i-4,j-4)-ground(i+4,j+4);
      const v=Sierra.clamp(Math.floor(146+h*.43-slope*4),85,235);
      ctx.fillStyle='rgb('+(v-15)+','+(v+6)+','+(v+14)+')';ctx.fillRect(i,j,4.2,4.2);
      if(h%20<1){ctx.fillStyle='#15334228';ctx.fillRect(i,j,4,4)}
    }
  }
  if(map||mountain){
    ctx.fillStyle='#267c7a';
    for(let i=-768;i<768;i+=3)for(let j=-768;j<768;j+=3)
      if(ground(i,j)<waterAt(i,j))ctx.fillRect(i,j,4,4);
    ctx.strokeStyle='#4b2a1c24';ctx.lineWidth=1;
    for(let i=-768;i<768;i+=96){
      ctx.beginPath();ctx.moveTo(-768,i);ctx.lineTo(768,i);ctx.moveTo(i,-768);ctx.lineTo(i,768);ctx.stroke();
    }
  }
  function paths(width,color,jitter=0,offset=0){
    ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=width;ctx.strokeStyle=color;
    ctx.beginPath();
    for(const points of roads){
      let angle=0;
      for(let i=0;i<points.length;i++){
        const [x,z]=points[i], b=points[i+1];
        if(b)angle=Math.atan2(b[1]-z,b[0]-x);
        const r=offset+(rand()-.5)*jitter;
        ctx[i?'lineTo':'moveTo'](x-Math.sin(angle)*r,z+Math.cos(angle)*r);
      }
    }
    ctx.stroke();
  }
  if(map){
    paths(11,'#8e5539'); paths(6,'#ffe6b4');
  } else if(mountain){
    paths(6,'#645148',1.8);paths(4,'#937254',.4);
  } else {
    paths(15,'#af503528',3);paths(12,'#b65b38ab',1.8);
    paths(10,'#ed9f69',1.3);paths(8,'#ffc386',.6);
    for(const off of [-3.6,-2.25,-1,1,2.25,3.6]){
      paths(.88,'#a94e313a',.26,off); paths(.3,'#ffdea350',.2,off+.5);
    }
    for(let i=0;i<153000;i++){
      const x=rand()*1536-768,z=rand()*1536-768,r=.2+rand()**3*1.35;
      ctx.fillStyle=rand()<.55?'#7b2c1e39':'#fff6b047';
      ctx.fillRect(x,z,r*1.4,r*.61);
    }
  }
  if(!mountain){
  ctx.fillStyle=map?'#ffe9b2':'#8d665a';ctx.fillRect(-52,-523,282,16);
  ctx.fillStyle='#ffe1a0';
  for(let i=0;i<19;i++)ctx.fillRect(-49+i*15,-515.45,7,.9);
  }else{
    ctx.strokeStyle='#523426';ctx.lineWidth=map?3:1;
    for(const l of Sierra.logs){
      ctx.beginPath();ctx.moveTo(l.x,l.z);ctx.lineTo(l.x+l.dx,l.z+l.dz);ctx.stroke();
    }
  }
  for(const p of [...props,...obstacles]){
    const {x,z,kind,r,height:h}=p;
    if(kind==='skyline'||kind==='pine')continue;
    const big=kind==='mesa'||kind==='arch';
    if(map && !big && r<4)continue;
    if(!map) {
      ellipse(x-h*.29,z+h*.22,r*.91+h*.42,r*.7,'#762d2545',-.64);
      ellipse(x,z,r*1.26,r*1.06,'#6e29222e');
      if(big)ellipse(x,z,r*1.6,r*1.39,'#b2341d58');
    } else {
      ellipse(x,z,r*1.2,r,'#984d37');
      ellipse(x+r*.16,z-r*.18,r*.82,r*.68,'#b96942');
    }
  }
  if(mountain){
    for(const p of Sierra.bowls){
      ellipse(p.x,p.z,p.rx,p.rz,map?'#33badc66':'#e7faff55');
      if(!map)continue;
      ctx.strokeStyle='#e2faff';ctx.lineWidth=4;ctx.stroke();
    }
    for(const c of Sierra.climbs){
      ctx.beginPath();
      for(const [x,z] of c.path)ctx.lineTo(x,z);
      ctx.strokeStyle='#482f24';ctx.lineWidth=map?17:9;ctx.stroke();
      ctx.strokeStyle=map?'#ff9023':'#796e64';ctx.lineWidth=map?9:7;ctx.stroke();
    }
    if(!map)for(const o of Sierra.rubble)ellipse(o.x,o.z,o.r,o.r,'#564e49');
  }
  return canvas;
}
