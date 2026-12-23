'use strict';
// Depth-sorted perspective strips for browsers without GPU acceleration.
// All obstacles, heights, steering and timing still come from the same course.
async function makeCompat(canvas){
  const c=canvas.getContext('2d',{alpha:false}),img={};
  await Promise.all(['alps','fir','forest','grass'].map(async name=>{
    const im=new Image();im.src=window.embeddedMaps?.[name]||'vtt/'+name+'.webp';
    await im.decode();img[name]=im;
  }));
  function pattern(name){
    const p=c.createPattern(img[name],'repeat');
    p.setTransform(new DOMMatrix().scale(.48));return p;
  }
  const soil=pattern('forest'),grass=pattern('grass');
  function resize(){canvas.width=innerWidth;canvas.height=innerHeight}
  function polygon(fill,...points){
    c.fillStyle=c.strokeStyle=fill;c.lineWidth=1;c.beginPath();
    for(const p of points)c.lineTo(p.x,p.y);
    c.closePath();c.fill();c.stroke();
  }
  function line(color,width,...points){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(const p of points)c.lineTo(p.x,p.y);
    c.stroke();
  }
  function draw(b){
    const t=b.track,W=canvas.width,H=canvas.height,F=H*.65;
    const eye=b.y+1.46-b.kick,dir=(t.center(b.s+7)-t.center(b.s))/7+b.side*.05;
    const x=t.center(b.s)+b.u,top=H*.38,half=t.width;
    function project(s,u,y=t.ground(s,u)){
      const d=Math.max(.35,s-b.s),k=F/d;
      return {x:W*.5+(t.center(s)+u-x-d*dir)*k,y:top+(eye-y-t.grade*d)*k,k};
    }
    function row(s){
      return [-65,-half,0,half,65].map(u=>project(s,u));
    }
    c.save();c.translate(W/2,H/2);c.rotate(-b.lean*.42);c.translate(-W/2,-H/2);
    c.fillStyle='#98c9e6';c.fillRect(-W,-H,3*W,3*H);
    const sw=Math.max(W*2.35,H*3.1);
    c.drawImage(img.alps,(W-sw)*.5-dir*sw*.12,top-sw*.151,sw,sw/3);
    let far=row(Math.floor(b.s)+123);
    for(let i=Math.floor(b.s)+122;i>=Math.floor(b.s);i--){
      const near=row(i),forest=t.forest(i),rng=random(i*3757+t.id*167);
      const gap=t.gaps.find(g=>i>=g.s&&i<g.s+g.w),road=gap?.road;
      const ramp=t.gaps.some(g=>i<g.s&&i>=g.s-5)&&t.id;
      for(let j=0;j<4;j++){
        const edge=j===0||j===3,pts=[near[j],far[j],far[j+1],near[j+1]];
        polygon(road?'#4b4b47':ramp&&!edge?'#95693c':edge?grass:soil,...pts);
        if(!road)polygon(edge?'rgba(26,41,20,'+(.11+forest*.46)+')':'rgba(224,149,79,'+(.36-forest*.14)+')',...pts);
      }
      if(road&&i===gap.s+Math.floor(gap.w*.5))
        line('#f5f0d7',near[2].k*.08,near[0],near[4]);
      if(ramp)line('#392513',Math.max(1,near[2].k*.03),near[1],near[3]);
      if(!road)for(const d of [-1,1]){
        if(rng()<.15+forest*.8){
          const u=d*(half+2+rng()*14),p=project(i,u),h=p.k*(6+rng()*10);
          const fir=rng()>.5;
          c.drawImage(img.fir,fir?0:403,0,fir?390:413,1254,p.x-h*.16,p.y-h,h*.32,h);
        }
        if(i%12===0){
          const p=project(i,d*(half+.36));
          c.fillStyle='#553526';c.fillRect(p.x,p.y-p.k,p.k*.11,p.k);
          c.fillStyle=t.hex;c.fillRect(p.x,p.y-p.k,p.k*.11,p.k*.27);
        }
      }
      for(const o of t.hazards)if(i===Math.floor(o.s)){
        const p=project(o.s,o.u),r=o.r*p.k;
        if(o.root)line('#492914',p.k*.14,project(o.s,o.u-o.r),project(o.s,o.u, t.ground(o.s,o.u)+.12),project(o.s+.3,o.u+o.r));
        else polygon('#766252',{x:p.x-r,y:p.y},{x:p.x-r*.7,y:p.y-r},{x:p.x+r*.4,y:p.y-r*1.17},{x:p.x+r,y:p.y});
      }
      if(i===t.length){
        const p=near[2],w=(half+.55)*p.k;
        c.fillStyle='#161e19';c.fillRect(p.x-w,p.y-p.k*4,2*w,p.k);
        for(const a of [-w,w])c.fillRect(p.x+a,p.y-p.k*4,p.k*.16,4*p.k);
        c.textAlign='center';c.fillStyle='#fff';c.font='bold '+p.k*.59+'px Arial';c.fillText('ARRIVÉE',p.x,p.y-p.k*3.29);
      }
      far=near;
    }
    c.restore();
    // Handlebar, cables, gloves and sleeves.
    c.save();c.translate(W/2,H*.824+b.kick*H*.32);c.rotate(-b.lean*.29);
    const size=Math.min(W/960,H/510);c.scale(size,size);
    c.lineCap='round';
    const p=(x,y)=>({x,y});
    for(const d of [-1,1]){
      line('#14161a',19,p(0,0),p(135*d,-16),p(354*d,-16));
      line('#31383d',3,p(0,-6),p(135*d,-22),p(354*d,-22));
      c.strokeStyle='#121519';c.beginPath();c.moveTo(d*215,-17);c.bezierCurveTo(d*75,-123,-d*76,15,-d*19,110);c.stroke();
      line('#cc4d17',99,p(d*312,-10),p(d*530,480));
      line('#181c20',76,p(d*283,-21),p(d*333,22));
      line('#d4ef55',4,p(d*299,-42),p(d*324,-17));
      line('#c49645',35,p(d*66,39),p(d*66,121));
    }
    line('#282e36',58,p(0,0),p(0,155));line('#101315',38,p(-79,39),p(79,39));
    c.restore();
  }
  return {draw,resize};
}
