// Canvas fallback for machines without WebGL. It shares the simulation, the
// terrain height field and the positions of every obstacle with the main view.
function softwareView(canvas,panorama,pine){
  const W=Massif,c=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),poses=new Image();
  poses.src='ski/poses.webp';
  const {min,max,abs,cos,sin}=Math;
  let w,h,ratio=1,pitch=.34,yaw=0;
  function resize(){
    w=innerWidth;h=innerHeight;const f=min(devicePixelRatio||1,1.25,Math.sqrt(1000000/(w*h)))*ratio;
    canvas.width=w*f;canvas.height=h*f;c.setTransform(f,0,0,f,0,0)
  }
  resize();
  function poly(color,...points){
    c.fillStyle=c.strokeStyle=color;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();c.fill();c.stroke()
  }
  function shade(x,y,rx,ry){
    c.fillStyle='#496d982f';c.beginPath();c.ellipse(x,y,rx,ry,-.13,0,6.284);c.fill()
  }
  function draw(s,dt,time,menu,cam){
    const first=!menu&&cam===2,far=!menu&&cam===1,portrait=w/h<.96;
    const focal=h*(menu?.97:far?.73:first?.77:.867);
    const ground=W.height(s.x,s.d),offset=menu?(portrait?5:3.4):far?7:first?.34:4.7;
    const level=menu?1.52:far?3.5:first?1.44:1.9;
    const desired=W.clamp((ground-W.height(s.x,s.d+14))/14,.06,.65);
    pitch=menu?.29:W.mix(pitch,desired,1-Math.exp(-dt*5.2));
    yaw=menu?-.18+.049*sin(time*.15):W.mix(yaw,.47*s.angle,1-Math.exp(-dt*5.6));
    const axis=menu?.68*w:w*.5;
    const horizon=menu?h*(portrait?.155:.397):h*(far?.292:first?.388:.35)+h*(.364-pitch)*.52;
    const eye=s.y+level+pitch*offset,skyH=max(w/2.75,h*.998),skyW=skyH*3;
    c.fillStyle='#9dc4eb';c.fillRect(0,0,w,h);
    if(panorama.naturalWidth)c.drawImage(panorama,W.clamp(w*.5-skyW*(.55+yaw*.18),w-skyW,0),horizon-skyH*(menu?.415:.436),skyW,skyH);
    function project(x,d,y=W.height(x,d)){
      const z=max(.25,d-s.d+offset),k=focal/z;
      return [axis+(x-s.x-(d-s.d)*yaw)*k,horizon+(eye-y-z*pitch)*k,k]
    }
    function object(o){
      const [x,y,k]=project(o.x,o.d,o.y),a=o.w*k,b=o.h*k;
      if(x+a*2<0||x-a*2>w||y<0||y-b>h||o.d<s.d-offset+.7)return;
      c.globalAlpha=W.clamp(1-(o.d-s.d-75)*.003,.24,1);
      if(o.type==='pole'){
        c.fillStyle=W.runs[o.i].color;c.fillRect(x-a,y-b,max(1.4,2*a),b);
        c.fillStyle='white';c.fillRect(x-a,y-b*.68,2*a,b*.1);
        if(o.sign){c.fillStyle=W.runs[o.i].color;c.beginPath();c.arc(x,y-b,7*a,0,6.284);c.fill();
          c.fillStyle='white';c.font='bold '+max(1,9*a)+'px Arial';c.textAlign='center';c.fillText(String(o.i+1),x,y-b+3*a)}
      }else if(o.type==='tree'){
        shade(x+.45*a,y,a*1.25,b*.055);
        if(pine.naturalWidth)c.drawImage(pine,x-a*1.23,y-b,2.46*a,b*1.015);
        else{c.fillStyle='#203b48';c.fillRect(x-.07*a,y-b,.14*a,b);poly('#235051',[x-a,y-b*.15],[x+a,y-b*.15],[x,y-b])}
      }else if(o.type==='rock'){
        const ice=x+a*sin(o.angle)*.26;
        shade(x+a*.35,y,1.31*a,.19*a);
        poly('#61748b',[x-a,y],[x-a*.9,y-b*.55],[ice-a*.45,y-b*.96],[ice+a*.53,y-b*.86],[x+a,y-b*.29],[x+a*.81,y]);
        poly('#394f67',[ice,y-b*.45],[ice+a*.53,y-b*.86],[x+a,y-b*.29],[x+a*.81,y],[ice-.3*a,y]);
        poly('#f7fbff',[x-a*.91,y-b*.52],[ice-a*.45,y-b*.96],[ice+a*.45,y-b],[x+a*.86,y-b*.53],[ice,y-b*.67],[ice-a*.54,y-b*.55]);
      }else if(o.type==='finish'){
        c.fillStyle=W.runs[o.i].color;c.fillRect(x-a,y-b,2*a,b*.384);
        for(const t of [-1,1])c.fillRect(x+a*t-.32*k,y-b,.65*k,b);
        c.fillStyle='white';c.textAlign='center';c.font='bold '+b*.27+'px Arial';c.fillText('ARRIVÉE',x,y-b*.71)
      }else if(o.type==='house'){
        c.fillStyle='#723f2c';c.fillRect(x-a,y-b*.76,2*a,b*.76);
        poly('#f7fbff',[x-1.23*a,y-.65*b],[x,y-b*1.07],[x+1.23*a,y-.65*b]);
        c.fillStyle='#ffcf73';for(let j=-1;j<2;j++)c.fillRect(x+a*j*.63-.12*a,y-.49*b,.24*a,.21*b)
      }
      c.globalAlpha=1
    }
    const decor=[];W.nearby(s.d,376,o=>{if(o.d>s.d-offset+.65)decor.push(o)});
    decor.sort((a,b)=>a.d-b.d);
    const edges=[];
    for(let z=1;z<401;z+=max(1.05,z*.118))edges.push(s.d+z-offset);
    let last=null;
    for(let n=edges.length-1;n>=0;n--){
      const d=edges[n],z=d-s.d+offset;
      const row=[];
      for(let j=0;j<3;j++){
        const x=W.piste(j,d),b=W.width(j,d),prev=j?W.piste(j-1,d)+W.width(j-1,d):-437;
        const count=j?6:11;
        for(let l=0;l<count;l++)row.push({x:W.mix(prev,x-b,l/count),piste:false});
        for(let l=0;l<2;l++)row.push({x:x-b+b*l,piste:true})
      }
      const right=W.piste(2,d)+W.width(2,d);
      for(let l=0;l<=11;l++)row.push({x:W.mix(right,437,l/11),piste:false});
      for(const r of row){
        r.y=W.height(r.x,d);[r.u,r.v]=project(r.x,d,r.y);
      }
      if(last){
        for(let i=0;i<row.length-1;i++){
          const a=row[i],b=row[i+1],m=last[i],l=last[i+1];
          if(max(a.u,b.u,m.u,l.u)<0||min(a.u,b.u,m.u,l.u)>w||min(a.v,b.v,m.v,l.v)>h||max(a.v,b.v,m.v,l.v)<0)continue;
          const slope=(b.y-a.y)/(b.x-a.x);
          const tone=Math.floor(W.clamp(91+10*slope-(a.piste?3:0)-z*.026,66,98));
          poly('hsl(211,64%,'+tone+'%)',[a.u,a.v],[b.u,b.v],[l.u,l.v],[m.u,m.v])
        }
        for(let j=0;j<3;j++){
          const x=W.piste(j,d),b=W.width(j,d);
          if(z>114||Math.abs(x-s.x-yaw*z)>b+z*w*.54/focal)continue;
          c.lineWidth=max(.65,focal/z*.043);
          for(let l=-4;l<=4;l++){
            const start=project(x+l*b/4,d),prev=edges[n+1],end=project(W.piste(j,prev)+l*W.width(j,prev)/4,prev);
            c.strokeStyle=abs(l)===4?'#7594b65e':'#7998c32b';c.beginPath();c.moveTo(start[0],start[1]);c.lineTo(end[0],end[1]);c.stroke()
          }
          c.lineWidth=1;
        }
      }
      while(decor.length&&decor[decor.length-1].d>=d)object(decor.pop());
      last=row;
    }
    if(!first){
      const size=h*(menu?(portrait?.393:.63):far?.295:.426);
      const center=menu?h*(portrait?.269:.594):h*(far?.613:.664)-min(.27,(s.y-ground)*.07)*h;
      const n=menu?0:s.air?5:s.brake>.6?6:s.turn<-.28?2:s.turn>.28?3:s.tuck>.6?4:1;
      shade(axis+.1*size,center+size*.39+min(.27,(s.y-ground)*.07)*h,size*.31,size*.067);
      c.save();c.translate(axis,center);if(s.crash)c.rotate(1.22);
      if(poses.naturalWidth)c.drawImage(poses,512*n,0,512,512,-size/2,-size/2,size,size);
      else{c.fillStyle='#ff5424';c.fillRect(-size*.09,-size*.19,size*.18,size*.27);c.fillStyle='#10213a';c.fillRect(-size*.07,-size*.32,size*.14,size*.14);
        for(const t of [-1,1])c.fillRect(t*.055*size-size*.036,size*.081,size*.072,size*.32)}
      c.restore()
    }
  }
  return {draw,resize,software:true,optimise(){if(ratio>.8){ratio=.75;resize()}}}
}
