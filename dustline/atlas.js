'use strict';
function maps(){
  const {size,sites,obstacles,props}=Sierra;
  const atlas=paintSierra(true);
  function paint(canvas,car,goal,found,full=false){
    const c=canvas.getContext('2d'), w=canvas.width, k=full?w/(2*size):w/396;
    const px=x=>w/2+(x-(full?0:car.x))*k,py=z=>w/2+(z-(full?0:car.z))*k;
    c.fillStyle='#774830';c.fillRect(0,0,w,w);
    c.drawImage(atlas,px(-size),py(-size),2*size*k,2*size*k);
    if(goal){
      c.strokeStyle='#26363d';c.lineWidth=5;c.setLineDash([11,9]);
      c.beginPath();c.moveTo(px(car.x),py(car.z));c.lineTo(px(goal.x),py(goal.z));c.stroke();
      c.setLineDash([]);
    }
    const pins=goal?.id===-1?sites.concat(goal):sites;
    for(const p of pins){
      let x=px(p.x),y=py(p.z);
      const d=Math.hypot(x-w/2,y-w/2),selected=p.id===goal?.id;
      if(!full&&d>w*.405){
        if(!selected)continue;
        x=w/2+(x-w/2)*w*.405/d;y=w/2+(y-w/2)*w*.405/d;
      }
      c.lineWidth=4;c.beginPath();c.arc(x,y,full?26:19,0,Math.PI*2);
      c.fillStyle=selected?'#ffbf19':found.has(p.id)?'#205a50':'#18242b';c.fill();
      c.strokeStyle=selected?'#16202a':'#ffeeca';c.stroke();
      c.fillStyle=selected?'#18242b':'#fff';c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+(full?29:22)+'px sans-serif';c.fillText(p.id<0?'×':p.id+1,x,y+1);
    }
    c.fillStyle='#1c272c';c.font='900 25px sans-serif';c.textAlign='center';if(full)c.fillText('N',w/2,24);
    c.save();c.translate(px(car.x),py(car.z));c.rotate(car.yaw);
    c.strokeStyle='#10242b';c.lineWidth=5;c.fillStyle='#f9ffff';
    c.beginPath();c.moveTo(0,-23);c.lineTo(15,18);c.lineTo(0,11);c.lineTo(-15,18);c.closePath();
    c.fill();c.stroke();c.restore();
  }
  function overhead(canvas){
    const c=canvas.getContext('2d'),terrain=paintSierra(),t=terrain.width/(2*size);
    const objects=[...props,...obstacles];
    function resize(){canvas.width=innerWidth;canvas.height=innerHeight}
    function draw(car,view,goal){
      const k=Math.max(2.5,Math.min(innerWidth,innerHeight)/(view===1?150:76));
      c.fillStyle='#863b27';c.fillRect(0,0,canvas.width,canvas.height);
      c.save();c.translate(canvas.width/2,canvas.height/2);c.scale(k,k);c.translate(-car.x,-car.z);
      c.drawImage(terrain,-size,-size,terrain.width/t,terrain.height/t);
      function disc(x,z,r,col){
        c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#29afaf';c.beginPath();c.ellipse(385,-57,90,119,0,0,Math.PI*2);c.fill();
      for(const o of objects){
        if(Math.abs(o.x-car.x)>canvas.width/k/2+o.r||Math.abs(o.z-car.z)>canvas.height/k/2+o.r)continue;
        const rock=['rock','mesa','arch'].includes(o.kind);
        disc(o.x,o.z,o.kind==='pine'?1.35:o.r,rock?'#a53f29':'#315743');
        disc(o.x+.14*o.r,o.z-.17*o.r,.73*o.r,rock?'#e26a39':'#7a953a');
      }
      for(const p of goal?sites.concat(goal):sites){
        c.lineWidth=.55;c.strokeStyle='#ffdc47';c.beginPath();c.arc(p.x,p.z,10,0,Math.PI*2);c.stroke();
        c.fillStyle='#152a30';c.textAlign='center';c.font='bold 2px sans-serif';
        c.fillText(p.name,p.x,p.z-11);
      }
      c.translate(car.x,car.z);c.rotate(car.yaw);c.scale(1.48,1.48);
      c.fillStyle='#14222a';c.fillRect(-1.22,-2.36,2.44,4.72);
      c.fillStyle=car.damage>63?'#d35432':'#ffb500';c.fillRect(-1,-2.23,2,4.3);
      c.fillStyle='#173044';c.fillRect(-.93,-1.15,1.86,.52);c.fillRect(-.93,1.4,1.86,.52);
      c.fillStyle='#fff7dd';for(const i of [-.9,.55])c.fillRect(i,-2.42,.35,.3);
      c.fillStyle='#2d3132';c.fillRect(-.52,2,1.04,.46);c.restore();
    }
    resize();return {resize,draw,reset(){},three:false};
  }
  return {paint,overhead};
}
