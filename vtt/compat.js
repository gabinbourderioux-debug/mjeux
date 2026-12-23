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
  function chairView(b){
    const t=b.track,W=canvas.width,H=canvas.height,s=liftPosition(b),F=.68*H;
    const eye=liftHeight(t,s)-2.01,tilt=(liftHeight(t,s-8)-liftHeight(t,s+8))/16;
    function project(d,x,y){
      const k=F/d;
      return {x:W*.5+(x-cableX+lane)*k,y:H*.38+(eye-y+tilt*d)*k,k};
    }
    const w=Math.max(W*1.5,H*3.1);
    c.drawImage(img.alps,(W-w)*.5,0,w,H);
    c.fillStyle='#809060';c.fillRect(0,H*.43,W,H);
    for(let i=141;i>=1;i--){
      const z=Math.floor(s)-i,d=s-z,base=t.base(z),x=t.center(z);
      const rng=random(z*333);
      const p=project(d,x,base),k=p.k;
      c.fillStyle='#956b46';c.fillRect(p.x-k*t.width,p.y,k*t.width*2,k*1.25);
      for(const side of [-1,1]){
        const u=x+side*(4+rng()*26);
        if(Math.abs(u-cableX)>6&&rng()<.22+t.forest(z)*.42){
          const tree=project(d,u,base);
          c.drawImage(img.fir,0,0,390,1254,tree.x-k*2,tree.y-k*12,k*4,k*12);
        }
      }
      if(z%50===0&&z>10&&z<t.length){
        const post=project(d,cableX,liftHeight(t,z)-.48);
        line('#374047',k*.48,post,project(d,cableX,base));
        line('#374047',k*.26,project(d,cableX-3,liftHeight(t,z)-.48),project(d,cableX+3,liftHeight(t,z)-.48));
      }
    }
    for(const side of [-1,1]){
      const x=cableX+side*lane;
      for(let d=139;d>1;d-=2)
        line('#1b242a',1.8,project(d,x,liftHeight(t,s-d)),project(d-1.999,x,liftHeight(t,s-d+1.999)));
      for(let d=144-(side>0?(s*2%24+24)%24:0);d>1;d-=24){
        const a=project(d,x,liftHeight(t,s-d)),k=a.k;
        line('#303839',k*.08,a,{x:a.x,y:a.y+k*2.7});
        c.fillStyle='#262e34';c.fillRect(a.x-1.24*k,a.y+2.25*k,2.48*k,.84*k);
        c.fillStyle='#de4f24';c.fillRect(a.x-1.24*k,a.y+2.92*k,2.48*k,.18*k);
      }
    }
    line('#919c9c',.041*H,{x:0,y:H*.79},{x:W,y:H*.79});
    line('#1c242c',.052*H,{x:.29*W,y:H*.79},{x:.71*W,y:H*.79});
  }
  // Project an articulated bike and rider in the same camera as the track.
  function drawRider(b,project,pedal,brake){
    const t=b.track,x=t.center(b.s)+b.u;
    const heading=Math.atan(t.slope(b.s)+b.side*.055);
    const pitch=b.air?clamp(b.vy*.064,-.36,.32):
      clamp(Math.atan((t.surface(b.s+.58,b.u)-t.surface(b.s-.58,b.u))/1.16),-.59,.53);
    const cos=Math.cos,sin=Math.sin;
    function point(lateral,height,forward){
      const u=lateral*cos(b.lean)+height*sin(b.lean);
      const h=height*cos(b.lean)-lateral*sin(b.lean);
      const z=forward*cos(pitch)-h*sin(pitch);
      const s=b.s+z*cos(heading)-u*sin(heading);
      return project(s,x+u*cos(heading)+z*sin(heading)-t.center(s),b.y+h*cos(pitch)+forward*sin(pitch));
    }
    const ink='#141922',orange='#ff631f',lime='#d7ff38',steel='#b2bdc6';
    const stroke=(color,r,...pts)=>line(color,Math.max(.8,pts[0].k*r),...pts);
    function oval(p,w,h,color,angle=0){
      c.beginPath();c.ellipse(p.x,p.y,w*p.k,h*p.k,angle,0,2*Math.PI);c.fillStyle=color;c.fill();
    }
    c.save();c.lineCap='round';c.lineJoin='round';
    if(!b.air)oval(point(0,.025,0),.3,.115,'#21140866');
    function wheel(z,angle){
      const axle=point(0,.38,z);
      const ring=Array.from({length:25},(_,i)=>{
        const a=i*Math.PI/12,r=.348*sin(a);
        return point(r*sin(angle),.38+.348*cos(a),z+r*cos(angle));
      });
      for(let i=0;i<10;i++){
        const a=b.s/.38+i*Math.PI/5,r=.32*sin(a);
        stroke('#555d68',.007,axle,point(r*sin(angle),.38+.32*cos(a),z+r*cos(angle)));
      }
      stroke(ink,.075,...ring);stroke('#484951',.023,...ring);
      return axle;
    }
    const front=wheel(.64,b.steer*.21),compression=b.kick*.74+(brake?.04:0);
    const head=point(0,1.08-compression,.4),crank=point(0,.4-compression,.01);
    const seat=point(0,1.02-compression,-.28),rear=point(0,.38,-.64);
    stroke('#e1aa3f',.055,front,head);
    stroke(orange,.075,seat,head,crank,seat);
    stroke(steel,.035,crank,rear,seat);
    stroke(ink,.048,point(-.42,1.08-compression,.4),point(.42,1.08-compression,.4));
    const hip=point(0,1.06-compression,-.24),shoulders=point(0,1.48-compression,.09);
    const phase=pedal&&!b.air?b.s*.81:0;
    for(const d of [-1,1]){
      const foot=point(.155*d,.41+d*.146*sin(phase),d*.146*cos(phase));
      const knee=point(.19*d,.73+d*.07*sin(phase),.18);
      stroke(ink,.14,knee,foot);stroke('#31374b',.178,hip,knee);oval(foot,.084,.047,lime);
      const hand=point(.34*d,1.08-compression,.4),elbow=point(.405*d,1.26-compression,.17);
      stroke(ink,.115,elbow,hand);stroke(orange,.145,point(.166*d,1.48-compression,.09),elbow);
    }
    wheel(-.64,0);
    stroke(orange,.45,hip,shoulders);
    const bag=point(0,1.33-compression,-.13);
    oval(bag,.173,.206,'#046ead',b.lean);oval(bag,.088,.118,lime,b.lean);
    const helmet=point(0,1.69-compression,.18);
    oval(helmet,.194,.205,ink);
    oval(point(0,1.775-compression,.18),.195,.14,lime);
    stroke(ink,.027,point(-.075,1.84-compression,.034),point(.075,1.84-compression,.034));
    c.restore();
  }
  function draw(b,chase,pedal,brake){
    if(b.phase==='lift'){chairView(b);return}
    const t=b.track,W=canvas.width,H=canvas.height,F=H*.65;
    const dir=(t.center(b.s+7)-t.center(b.s))/7+b.side*.05;
    const back=chase?(W<H?4.9:4.15):0,origin=b.s-back;
    const grade=t.incline(b.s),offset=chase?Math.min(.64,W/H*.65):0;
    const eye=(b.eye??b.y)+(chase?2.26+grade*back:1.46-b.kick);
    const x=t.center(b.s)+b.u-back*dir+offset,aim=dir-offset/(back+1.2);
    const top=H*(chase?.34:.38),half=t.width;
    function project(s,u,y=t.ground(s,u)){
      const d=Math.max(.35,s-origin),k=F/d;
      return {x:W*.5+(t.center(s)+u-x-d*aim)*k,y:top+(eye-y-grade*d)*k,k};
    }
    function row(s){
      return [-65,-half,0,half,65].map(u=>project(s,u));
    }
    c.save();c.translate(W/2,H/2);c.rotate(chase?0:-b.lean*.42);c.translate(-W/2,-H/2);
    c.fillStyle='#98c9e6';c.fillRect(-W,-H,3*W,3*H);
    const sw=Math.max(W*2.35,H*3.1);
    c.drawImage(img.alps,(W-sw)*.5-dir*sw*.12,top-sw*.151,sw,sw/3);
    let far=row(Math.floor(b.s)+123);
    for(let i=Math.floor(b.s)+122;i>=Math.floor(origin);i--){
      const near=row(i),forest=t.forest(i),rng=random(i*3757+t.id*167);
      const gap=t.gaps.find(g=>i>=g.s&&i<g.s+g.w),road=gap?.road;
      const ramp=t.gaps.some(g=>!g.canadian&&i<g.s&&i>=g.s-5)&&t.id;
      const m=t.moduleAt(i+.5);
      for(let j=0;j<4;j++){
        const edge=j===0||j===3,pts=[near[j],far[j],far[j+1],near[j+1]];
        polygon(road?'#4b4b47':ramp&&!edge?'#95693c':edge?grass:m?.type==='slabs'?'#77766d':soil,...pts);
        if(!road)polygon(edge?'rgba(26,41,20,'+(.11+forest*.46)+')':'rgba(224,149,79,'+(.36-forest*.14)+')',...pts);
      }
      if(m&&m.type!=='slabs'){
        const wall=m.type==='wall',log=m.type==='log',low=wall?-.28*half:-m.half,high=wall?1.06*half:m.half;
        const pt=(s,u)=>project(s,(m.side||1)*u,t.deck(m,s,(m.side||1)*u));
        for(let j=0;j<(wall?4:1);j++){
          const a=low+(high-low)*j/(wall?4:1),b=a+(high-low)/(wall?4:1);
          polygon(log?'#dca366':i%2?'#b57e4f':'#ca935c',pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b));
        }
        for(const u of [low,high])line(log?'#664427':'#51371e',Math.max(1,near[2].k*(log?.1:.042)),pt(i,u),pt(i+1,u));
        if(!log)line('#543b21',Math.max(1,near[2].k*.035),pt(i,low),pt(i,high));
      }
      if(road&&i===gap.s+Math.floor(gap.w*.5))
        line('#f5f0d7',near[2].k*.08,near[0],near[4]);
      if(ramp)line('#392513',Math.max(1,near[2].k*.03),near[1],near[3]);
      if(!road&&(i<t.length||i>t.length+49)&&i>8)for(const d of [-1,1]){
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
      if(i===t.length+liftEnd){
        const p=project(i,cableX-t.center(i)),k=p.k;
        c.fillStyle='#303c43';c.fillRect(p.x-5*k,p.y-7*k,10*k,2*k);
        c.fillStyle='#d9491c';c.fillRect(p.x-5*k,p.y-5.3*k,10*k,.3*k);
        for(const x of [-4,0,4])c.fillRect(p.x+x*k,p.y-5*k,.44*k,5*k);
        c.textAlign='center';c.fillStyle='#ffffff';c.font='bold '+k*.78+'px Arial';
        c.fillText('TÉLÉSIÈGE',p.x,p.y-5.8*k);
      }
      if(i===t.length||i===0||t.gates.includes(i)){
        const p=project(i,0,t.surface(i)),w=(half+.55)*p.k;
        c.fillStyle='#161e19';c.fillRect(p.x-w,p.y-p.k*4,2*w,p.k);
        for(const a of [-w,w])c.fillRect(p.x+a,p.y-p.k*4,p.k*.16,4*p.k);
        c.textAlign='center';c.fillStyle='#fff';c.font='bold '+p.k*.59+'px Arial';c.fillText(t.gates.includes(i)?'CONTRÔLE '+(t.gates.indexOf(i)+1):i===0?'SPÉCIALE 0'+(t.id+1):'ARRIVÉE',p.x,p.y-p.k*3.29,w*1.8);
      }
      far=near;
    }
    c.restore();
    if(chase){drawRider(b,project,pedal,brake);return}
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
