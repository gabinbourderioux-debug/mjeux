// Distances in metres. d increases downhill, world coordinates are (x, height, -d).
const Massif = (() => {
  const {sin,cos,abs,min,max,hypot}=Math;
  const clamp=(v,l=0,h=1)=>max(l,min(h,v));
  const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function random(seed){
    return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  }
  const end=2360, summit=3180, limit=247;
  const runs=[
    {name:'Les Mélèzes',level:'Facile',color:'#2084f5',width:20,
     line:d=>-133+19*sin(d/104)+8*sin(d/49+.6)},
    {name:'La Combe',level:'Intermédiaire',color:'#ec3844',width:13,
     line:d=>22*sin(d/70+.4)-11*sin(d/32+.28)+5*sin(d/128)},
    {name:'Le Couloir',level:'Expert',color:'#192337',width:9,
     line:d=>134+16*sin(d/50)+8.1*sin(d/18+.8)-8*sin(d/90+.16)}
  ];
  function piste(i,d){
    const r=runs[i];
    return mix(r.line(d), (i-1)*96, smooth(end-175,end-28,d));
  }
  function width(i,d){return runs[i].width+smooth(end-130,end-25,d)*5+3*(1-smooth(5,70,d))}
  function nearest(x,d){
    let idx=0,distance=1e5,side;
    for(let i=0;i<3;i++){
      const delta=x-piste(i,d),gap=abs(delta)-width(i,d);
      if(gap<distance){idx=i;distance=gap;side=delta}
    }
    return {i:idx,gap:distance,side};
  }
  // One continuous height field incl. groomed snow, natural bowls, rock shoulders and lateral ridges.
  function height(x,d,n=nearest(x,d)){
    const a=clamp(d,-150,end+80), t=smooth(5,68,a)*(1-smooth(end-160,end+12,a));
    const fall=-.368*a+max(0,a-end)*.34;
    const valley=smooth(end+58,end+180,d)*(22+14*sin(x/48)+10*cos(x/24+d/63));
    const easy=smooth(-55,-125,x), steep=smooth(37,111,x);
    const rolls= (1-.36*easy)*(4.3*sin(a/42+.4)+2.4*sin(a/26+1.3)+4.8*sin(a/94+x/135))
      +steep*(2.5*sin(a/15)+3.6*sin(a/25)) + 2.4*sin(x/32+a/78)+1.4*cos(x/23-a/88);
    const rough=smooth(-1,21,n.gap);
    const bank=smooth(-2,4.6,n.gap);
    const ridges=6.9+5.1*sin(x/16+a/31)+4.3*cos(a/24-x/19)+2.1*sin(x/10+1.3)*sin(a/9)
        +1.25*sin(a/7+x/6)+.52*cos(x/3-a/3.5)+.22*sin(a/1.76+x/2.1);
    const wall=max(abs(x)-211,0);
    return fall + valley + rolls*t + (1-smooth(2,57,d))*1.65*sin(d/19)
        + (.56*bank+rough*ridges*(.58+.42*t))*(1-smooth(end-88,end,d))
        +wall*(.22+.14*cos(a/36)+.004*min(125,wall))+.042*sin(x*.72+d*.64)*bank;
  }
  function gradient(x,d,b=.7){
    return [(height(x+b,d)-height(x-b,d))/(2*b),(height(x,d+b)-height(x,d-b))/(2*b)]
  }
  for(const [i,run] of runs.entries()){
    let l=0;
    for(let d=0;d<end;d+=2){
      const x=piste(i,d),x1=piste(i,d+2);
      l+=hypot(x1-x,2,height(x1,d+2)-height(x,d))
    }
    run.km=(l/1000).toFixed(2).replace('.',',');
  }
  const objects=[],chunks=[],rand=random(792682),range=(a,b)=>mix(a,b,rand());
  function add(type,x,d,w,h,extra={}){
    const o={type,x,d,w,h,y:height(x,d),angle:range(0,6.28),seed:Math.floor(rand()*10000),...extra};
    objects.push(o);
    const ci=Math.floor((d+100)/50);
    (chunks[ci]??=[]).push(o);
  }
  function stone(x,d,w,h){
    if(nearest(x,d).gap>w*1.35+2) add('rock',x,d,w,h,{hit:w*.83});
  }
  // Isolated outcrops and groups of larger fractured spires near the crest.
  for(let i=0;i<3;i++){
    for(const dir of [-1,1]){
      const x=piste(i,0)+dir*(width(i,0)+12);
      for(let j=0;j<12;j++){
        const w=range(2,8);
        stone(x+dir*range(-7,13),range(-8,34),w,w*range(.8,2.4));
      }
    }
  }
  for(let k=0;k<460;k++){
    const d=range(-40,1510),x=range(-310,310);
    if(rand()<smooth(930,1540,d))continue;
    const w=range(1.7,7)*(abs(x)>230?2:1)*(1-.55*smooth(810,1460,d));
    stone(x,d,w,w*range(.65,1.9));
    for(let j=0;j<4;j++){
      const r=range(.12,.63)*w;
      stone(x+range(-1.6,1.6)*w,d+range(-1.6,1.6)*w,r,range(.6,1.7)*r)
    }
  }
  for(let k=0;k<130;k++){
    const x=(rand()>.5?1:-1)*range(260,392),d=range(-30,end-70);
    stone(x,d,range(10,38),range(16,87)*(1-.65*smooth(650,1800,d)));
  }
  const forest=(x,d)=>smooth(990,1480,d+80*sin(x/37)+60*cos(x/17));
  for(let j=0;j<4500;j++){
    const x=range(-310,310),d=range(880,end-38);
    if(nearest(x,d).gap<3.2 || rand()>forest(x,d)*(.74+.26*sin(x/12+d/21)))continue;
    const h=range(4.4,14.2)*(.6+.4*forest(x,d));
    add('tree',x,d,h*range(.135,.21),h,{hit:.37+h*.025});
  }
  for(let j=0;j<620;j++){
    const x=range(-330,330),d=range(end+62,end+202),h=range(5,16);
    add('tree',x,d,h*range(.145,.21),h);
  }
  for(let i=0;i<3;i++){
    for(let d=16;d<end-25;d+=(i===2?18:24)){
      for(const s of [-1,1]){
        const x=piste(i,d)+s*(width(i,d)-.6);
        add('pole',x,d,.05,2,{i,sign:s===1&&(d-16)%(i===2?54:72)===0});
      }
    }
    add('finish',piste(i,end),end, width(i,end),6.2,{i});
    for(let j=0;j<4;j++)add('house',piste(i,end)+(j%2?1:-1)*(26+j*4),end+24+24*(j>>1),6,6);
  }
  // Bounds are only at the two steep external ridges. No collision walls between runs.
  function nearby(d,range,fn){
    const c=Math.floor((d+100)/50),r=Math.ceil(range/50);
    for(let j=c-r;j<=c+r;j++)if(chunks[j])for(const o of chunks[j])if(abs(o.d-d)<range)fn(o);
  }
  const spawn=i=>({x:piste(i,0),d:0,y:height(piste(i,0),0),i,start:i,on:true,
    speed:0,turn:0,angle:0,vy:0,air:0,jump:0,tuck:0,brake:0,impact:0,
    timer:0,top:0,off:0,distance:0,maxJump:0,falls:0,crash:0,grace:0,returns:0});
  function recover(s){
    const n=nearest(s.x,s.d);
    s.x=piste(n.i,s.d);s.i=n.i;s.y=height(s.x,s.d);
    s.angle=s.turn=s.vy=s.air=s.jump=s.crash=s.tuck=s.brake=0;
    s.on=true;s.speed=4;s.grace=1.1;
  }
  function step(s,input,dt){
    if(s.d>=end)return;
    s.timer+=dt;
    s.impact=max(0,s.impact-3.1*dt);
    if(s.crash>0){
      s.crash-=dt;
      if(s.crash<=0)recover(s);
      return;
    }
    s.grace=max(0,s.grace-dt);
    const {x,d}=s,n=nearest(x,d),p=n.i,soft=smooth(-.6,4,n.gap),grounded=!s.air;
    s.on=n.gap<=0;s.i=p;
    s.tuck=mix(s.tuck,input.tuck&&!input.brake?1:0,1-Math.exp(-7*dt));
    s.brake=mix(s.brake,input.brake?1:0,1-Math.exp(-10*dt));
    s.turn=mix(s.turn,input.steer,1-Math.exp(-dt*9));
    const [gx,gd]=gradient(x,d,1.15);
    // Edging turns the skis into an arc. Mild fall-line assistance on the blue run.
    const ahead=8+.34*s.speed;
    const guide=Math.atan((piste(p,d+ahead)-x)/ahead);
    const steer=s.turn*(1.22-.19*s.tuck)+
      (1-abs(s.turn))*(guide*[.76,.36,.19][p]*(1-soft)-.38*clamp(gx,-.6,.6)*soft);
    s.angle+=clamp(steer-s.angle,-1,1)*dt*(grounded?3.7+.8*s.brake:1.04);
    if(abs(x)>limit-17)s.angle=mix(s.angle,-Math.sign(x)*.94,smooth(limit-17,limit,abs(x)));
    const grade=clamp(-gd*cos(s.angle)-gx*sin(s.angle),-1.6,1.6);
    if(grounded){
      const drag=(.0059-.00255*s.tuck+.0033*soft+.004*abs(s.turn))*s.speed*s.speed;
      const acc=9.81*grade/hypot(1,grade)-.32-.46*soft+1.2*s.tuck-drag-12*s.brake;
      s.speed=clamp(s.speed+acc*dt,input.brake?0:min(2.6,s.speed+dt*1.65),39);
      if(input.jump){
        s.air=.001;s.vy=-grade*s.speed/hypot(1,grade)+4.6+.041*s.speed;
      }
    }
    input.jump=false;
    const dist=s.speed*dt,forward=dist/hypot(1,s.air?0:grade);
    s.x=clamp(s.x+sin(s.angle)*forward,-limit,limit);
    s.d=min(end,s.d+cos(s.angle)*forward);
    const y=height(s.x,s.d);
    s.distance+=dist;if(!s.on)s.off+=dist;
    if(s.air){
      s.vy-=10.8*dt;s.y+=s.vy*dt;s.air+=dt;s.jump+=dist;
      if(s.y<=y||s.air>3){
        s.maxJump=max(s.maxJump,s.jump);s.jump=s.air=0;s.impact=1;s.y=y;
      }
    }else s.y=y;
    s.top=max(s.top,s.speed);
    if(!s.grace&&n.gap>0)nearby(s.d,32,o=>{
      if(!o.hit||s.crash||abs(o.x-s.x)>o.hit+.23||s.y>o.y+o.h)return;
      if(hypot(s.x-o.x,s.d-o.d)<o.hit+.23){
        s.crash=1.32;s.falls++;s.speed=0;
      }
    });
  }
  return {runs,clamp,smooth,mix,random,end,summit,piste,width,nearest,height,gradient,objects,nearby,spawn,recover,step};
})();
