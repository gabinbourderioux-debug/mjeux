'use strict';
// World coordinates are metres. North is -Z. Headings increase clockwise.
const Sierra = (() => {
  const mountain = typeof location!=='undefined' && new URLSearchParams(location.search).get('monde')==='cimes';
  const name=mountain?'Val des Cimes':'Sierra Roja';
  const size = 768, step = mountain?2:3, n = size * 2 / step + 1;
  const {sin, cos, abs, hypot, min, max, exp, atan2} = Math;
  const clamp = (x, a, b) => min(b,max(a,x));
  const mix = (a,b,t) => a+(b-a)*t;
  function seed(s) {
    return () => (s = Math.imul(1664525,s)+1013904223 >>> 0) / 4294967296;
  }
  function smooth(a,b,v){
    const t=clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  }
  const numbers = Float32Array.from({length:65536},seed(7402));
  function noise(x,z,scale) {
    x/=scale;z/=scale;
    const i=Math.floor(x),j=Math.floor(z);
    const u=smooth(0,1,x-i),v=smooth(0,1,z-j);
    const k=(i+j*239)&65535;
    return mix(mix(numbers[k],numbers[k+1&65535],u),
               mix(numbers[k+239&65535],numbers[k+240&65535],u),v)*2-1;
  }
  const sites = (mountain?[
    [0,361,'Gué des Mélèzes'],[-282,258,'Scierie du Lac'],
    [-515,43,'La Corniche'],[-420,-256,'Le Pont rompu'],
    [-123,-545,'Col des Aiguilles'],[360,-390,'Le Belvédère'],
    [497,-53,'Torrent Bleu'],[318,281,'Refuge du Cerf']
  ]:[
    [0,300,'La Grande Arche'], [-410,388,'Pueblo Seco'],
    [-560,-12,'Le Moulin'], [-365,-484,'Pic Radio'],
    [90,-515,'La Piste oubliée'], [374,-206,'Le Lagon'],
    [580,135,'Les Géants'], [333,512,'Camp Horizon']
  ]).map(([x,z,name],id) => ({x,z,name,id}));
  const home = {x:0,z:475};
  const roads = (mountain?[
    [[0,570],[0,475],[0,400],[0,361],[-30,310],[-156,329],[-282,258],[-340,178],[-450,198],[-515,43],[-550,-38],[-504,-100],[-420,-256],[-487,-390],[-343,-519],[-123,-545],[-65,-458],[36,-447],[141,-551],[267,-472],[360,-390],[449,-313],[452,-211],[497,-53],[541,52],[397,120],[318,281],[206,300],[141,376],[184,513],[54,554],[0,570],[-129,530],[-229,510],[-282,258]],
    [[-515,43],[-364,18],[-268,-97],[-260,-252],[-123,-332],[-65,-458]],
    [[-282,258],[-188,145],[-210,42],[-92,-21],[-105,-166],[-260,-252]],
    [[-30,310],[50,203],[182,189],[224,58],[352,-26],[342,-182],[360,-390]],
    [[-210,42],[-94,111],[50,203]],
    [[-420,-256],[-260,-252],[-148,-247],[-51,-309],[86,-263],[220,-303],[342,-182],[452,-211]],
    [[318,281],[274,234],[182,189],[276,120],[397,120]],
    [[0,475],[91,499],[184,513]]
  ]:[
    [[0,566],[0,475],[0,300],[-17,233],[-93,214],[-228,248],[-305,340],[-410,388],[-502,330],[-544,211],[-514,92],[-560,-12],[-575,-143],[-481,-236],[-443,-390],[-365,-484],[-236,-523],[-90,-515],[90,-515],[249,-515],[330,-438],[317,-332],[374,-206],[465,-188],[552,-109],[566,0],[580,135],[491,255],[481,397],[426,493],[333,512],[182,453],[58,494],[0,566],[-121,591],[-280,520],[-410,388]],
    [[-17,233],[104,211],[238,272],[381,295],[491,255]],
    [[-93,214],[-152,77],[-142,-38],[-245,-160],[-213,-292],[-271,-399],[-365,-484]],
    [[-560,-12],[-391,28],[-259,-58],[-142,-38],[21,-62],[114,-160],[219,-187],[285,-231],[374,-206]],
    [[90,-515],[61,-424],[148,-316],[114,-160]],
    [[238,272],[319,158],[395,113],[486,30],[566,0]],
    [[-228,248],[-350,178],[-391,28]],
    [[0,475],[58,494]]
  ]).map(points => {
    const path = [];
    for(let i=0;i<points.length-1;i++){
      const a=points[max(0,i-1)], b=points[i], c=points[i+1], d=points[min(points.length-1,i+2)];
      const l=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/3);
      for(let j=0;j<l;j++){
        const t=j/l;
        path.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))));
      }
    }
    return path.concat([points.at(-1)]);
  });
  const lake = (x,z) => hypot((x-385)/90,(z+57)/119)+.055*sin(x/25)*cos(z/17);
  const road = new Float32Array(n*n).fill(60);
  for(const path of roads) for(const [x,z] of path){
    const u=Math.round((x+size)/step), v=Math.round((z+size)/step);
    for(let j=v-8;j<=v+8;j++)for(let i=u-8;i<=u+8;i++){
      const k=j*n+i;
      road[k]=min(road[k],hypot(i*step-size-x,j*step-size-z));
    }
  }
  // Each climb is cut into a real slope. A common profile drives the
  // tyre contacts, the renderer and the trail drawn on both maps.
  const climbs=mountain?[
    {id:10,name:'Les Dalles',x:44,z:202,length:128,bottom:70,top:129,bend:4.7},
    {id:11,name:'Pierrier noir',x:300,z:-449,length:218,bottom:142,top:235,bend:8.2}
  ]:[];
  for(const c of climbs){
    c.center=t=>c.x+c.bend*(sin(t*3*Math.PI)+.41*sin(t*5*Math.PI))*sin(t*Math.PI);
    c.end={x:c.x,z:c.z-c.length,name:c.name+' · sommet',id:c.id+20};
    c.path=Array.from({length:c.length+1},(_,i)=>[c.center(i/c.length),c.z-i]);
  }
  const bowls=mountain?[
    {id:12,name:'Combe des Pins',x:-87,z:491,rx:79,rz:43,entry:[-36,480],yaw:-1.84},
    {id:13,name:'Vallon Blanc',x:139,z:91,rx:75,rz:87,entry:[189,125],yaw:-1.96},
    {id:14,name:'Glacier Bleu',x:181,z:-605,rx:107,rz:94,entry:[162,-564],yaw:0}
  ]:[];
  function climbAt(x,z,extra=0){
    for(const c of climbs){
      const t=(c.z-z)/c.length;
      if(t>=0&&t<=1&&abs(x-c.center(t))<4.2+extra)return c;
    }
    return null;
  }
  const powderField=new Float32Array(n*n);
  function shapeBackcountry(){
    for(const c of climbs){
      for(let j=0;j<n;j++){
        const z=step*j-size,d=c.z-z;
        if(d< -19||d>c.length+19)continue;
        const t=clamp(d/c.length,0,1),mid=c.center(t);
        const grade=mix(c.bottom,c.top,t)+1.08*sin(d*.22)*sin(t*Math.PI);
        for(let i=0;i<n;i++){
          const x=step*i-size,k=j*n+i,offset=abs(x-mid);
          if(offset>23)continue;
          const weight=(1-smooth(5,23,offset))*(1-smooth(5,19,max(-d,d-c.length)));
          const shelf=smooth(.03,.13,t)*(1-smooth(.91,.99,t));
          const chips=shelf*(.23*noise(x,z,3.8)+.145*sin(z*1.14+x*.52)+.075*sin(x*2.7-z));
          heights[k]=mix(heights[k],grade+chips+.048*offset,weight);
        }
      }
    }
    for(const p of bowls){
      for(let j=0;j<n;j++){
        const z=j*step-size;
        if(abs(z-p.z)>p.rz*1.2)continue;
        for(let i=0;i<n;i++){
          const x=i*step-size,k=j*n+i;
          const r=hypot((x-p.x)/p.rx,(z-p.z)/p.rz);
          if(r>1.17||road[k]<=5||heights[k]<waterAt(x,z)+3||climbAt(x,z,4))continue;
          const deep=(1-smooth(.53,1.08,r+.11*noise(x,z,17)))*smooth(5,11,road[k]);
          const depth=deep*(.94+.23*noise(x,z,8)+.07*sin(x*.31+z*.51));
          powderField[k]=depth;
          heights[k]+=depth*.79;
        }
      }
    }
  }
  // Each torrent follows its own valley. At the fords the bed is shallower.
  const rivers=[
    {level:6,center:x=>417+37*sin(x/108)+8*sin(x/32)},
    {level:34,center:x=>-141+48*sin(x/115)+13*sin(x/29)}
  ];
  const waterAt=(x,z)=>mountain?(z>130?6:34):lake(x,z)<1.35?0:-1000;
  function alpineHeight(x,z,dist){
    const first=rivers[0],second=rivers[1];
    const d1=abs(z-first.center(x)),d2=abs(z-second.center(x));
    const d=min(d1,d2), height=d1<d2?first.level:second.level;
    const width=13+3.1*sin(x/37)+1.4*noise(x,z,9);
    const trail=smooth(3,14,dist);
    const depth=mix(.54,1.31,smooth(4,29,dist));
    const bed=height-depth+.077*noise(x,z,4)+smooth(width-5,width+5,d)*(depth+.38);
    const warp=noise(x,z,127)*24;
    const ridge=1-abs(noise(x+warp,z,89));
    const ridged=ridge*ridge*(.54+.46*noise(x,z,57));
    const rocks=2*noise(x,z,14)+.82*noise(x,z,6)+.34*noise(x,z,3);
    const summit=82*hill(x+205,z+648,275,226)+104*hill(x-234,z+644,221,214)
          +96*hill(x-88,z-2,168,127)+64*hill(x+571,z-126,167,248)
          +63*hill(x-627,z-266,132,195)+43*hill(x+272,z-619,241,150);
    const edge=smooth(626,839,max(abs(x),abs(z)));
    let land=45+max(0,272-z)*.072+summit+edge*136
          +noise(x,z,147)*18+noise(x,z,66)*6+ridged*(4+14*edge)
          +trail*(rocks+1.6*noise(x,z,34));
    // Grade the valley floors, retaining rough banks and sharp scree ridges.
    const transition=smooth(width,222,d);
    const ramp=height+.43+max(0,d-width)*(.138+.05*trail+.043*noise(x,z,43));
    land=mix(ramp,max(land,43),transition);
    land=max(land,34.8-30*smooth(129,245,z));
    const drainage=(.47+.22*noise(x,z,3.8))*smooth(.19,.62,noise(x,z,18));
    const roughTrail=noise(x,z,4)*.123+noise(x,z,2.4)*.108-drainage;
    const trench=1.54*hill(x,z-387,5.6,2.2);
    return mix(bed,land,smooth(width+2,width+14,d))+
      (1-trail)*roughTrail*smooth(width,width+12,d)-trench;
  }
  const heights=new Float32Array(n*n);
  function hill(x,z,w,h){return exp(-((x/w)**2+(z/h)**2))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step-size,z=j*step-size;
    const dist=road[j*n+i],rough=smooth(5,23,dist);
    if(mountain){
      heights[j*n+i]=alpineHeight(x,z,dist);
      continue;
    }
    const dunes=hill(x-130,z-140,235,220)+hill(x+367,z+217,177,150);
    const warp=z+noise(x,z,53)*13;
    const ridge=sin(x/20+warp/28+.52*sin(warp/37));
    const land=15+11*noise(x,z,141)+4.2*noise(x,z,63)+1.85*noise(x,z,27)
      +1.4*hill(x,z-414,76,45)+7*hill(x-54,z-391,27,42)+6*hill(x+45,z-411,31,42)
      +72*hill(x+385,z+497,224,220)+36*hill(x-550,z-357,145,192)
      +21*hill(x+515,z-115,117,129)+19*hill(x-103,z+476,212,150)
      +rough*(1.2*noise(x,z,15)+.37*noise(x,z,6)+.14*noise(x,z,3)
        +dunes*(7.6*ridge+1.6*ridge*ridge+3*noise(x,z,47)))
      +max(0,(max(abs(x),abs(z))-675)/15)**2;
    const l=lake(x,z), basin=clamp((l-1.08)/.65,0,1);
    let y=mix(clamp((l-1)*12,-.72,3),max(land,.3),basin*basin*(3-2*basin));
    y=mix(y,29,clamp((50-abs(z+515))/30,0,1)*clamp((187-abs(x-90))/54,0,1));
    heights[j*n+i]=y;
  }
  // Grade steep trail segments without erasing washes, river beds or ledges.
  if(mountain){
    const graded=new Float32Array(heights);
    for(let i=1;i<n-1;i++)for(let j=1;j<n-1;j++){
      const k=j*n+i,dist=road[k];
      if(dist>15)continue;
      const x=i*step-size,z=j*step-size;
      const t=smooth(2,13,heights[k]-waterAt(x,z))*(1-smooth(3,14,dist));
      if(!t||abs(x)<12&&abs(z-387)<12)continue;
      let sum=0;
      for(let u=-4;u<=4;u+=2)for(let v=-4;v<=4;v+=2)sum+=heights[k+u+v*n];
      graded[k]=mix(heights[k],sum*.04,t*.59);
    }
    // A compacted pull-off gives the driver a clear view of the first ford.
    for(let z=445;z<509;z+=2)for(let x=-28;x<=28;x+=2){
      const zz=z+1;
      const k=(zz+size)/step*n+(x+size)/step;
      const blend=(1-smooth(5,25,abs(x)))*(1-smooth(8,29,abs(zz-475)));
      graded[k]=mix(graded[k],16.62+.115*(zz-475)-.035*x,blend);
    }
    heights.set(graded);
    shapeBackcountry();
  }
  // Sample the exact two triangles rendered for each cell.
  function sample(field,x,z){
    const u=clamp((x+size)/step,0,n-1.001), v=clamp((z+size)/step,0,n-1.001);
    const a=u|0,b=v|0,k=b*n+a, fx=u-a,fz=v-b;
    return fx+fz<=1 ? field[k]*(1-fx-fz)+field[k+1]*fx+field[k+n]*fz
      : field[k+n+1]*(fx+fz-1)+field[k+n]*(1-fx)+field[k+1]*(1-fz);
  }
  const ground=(x,z)=>sample(heights,x,z);
  const onRoad=(x,z)=>sample(road,x,z)<6;
  const powderAt=(x,z)=>mountain?sample(powderField,x,z):0;
  const obstacles=[], props=[], cells=new Map();
  const stoneCells=new Map();
  const cellKey=(x,z)=>Math.floor(x/16)+100*Math.floor(z/16);
  function solid(x,z,r,kind='rock',height=2){
    const o={x,z,r,kind,height}; obstacles.push(o);
    for(let i=Math.floor((x-r-3)/32);i<=Math.floor((x+r+3)/32);i++)
      for(let j=Math.floor((z-r-3)/32);j<=Math.floor((z+r+3)/32);j++){
        const key=i+100*j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(o);
      }
  }
  const nearby=(x,z)=>cells.get(Math.floor(x/32)+100*Math.floor(z/32))||[];
  const logs=[], rubble=[], trees=[];
  if(!mountain){
  const pillars=[
    [-58,330,19,43],[85,278,33,72],[104,326,15,37],[-91,124,27,64],
    [5,50,45,95],[60,36,21,54],[-285,61,33,61],[-395,257,35,54],
    [-593,424,49,79],[-345,532,28,45],[-642,45,38,86],[-454,-98,38,72],
    [-327,-295,28,63],[-124,-410,43,48],[-4,-304,39,86],[194,-412,22,47],
    [466,-340,57,79],[622,-231,42,76],[472,154,38,119],[524,114,12,71],
    [519,163,13,48],[650,117,31,96],[620,34,19,79],[409,359,30,55],
    [228,389,31,60],[157,571,42,66],[-149,415,37,48],[-208,-595,29,64]
  ];
  for(const [x,z,r,h] of pillars) solid(x,z,r,'mesa',h);
  const rand=seed(140);
  for(let i=0;i<75;i++){
    const t=i/75*2*Math.PI, r=830+rand()*100;
    props.push({x:sin(t)*r,z:cos(t)*r,r:35+rand()*70,kind:'skyline',height:48+rand()*140});
  }
  for(const side of [-1,1])solid(side*14,300,6,'arch',20);
  for(const [x,z,r,h] of [[-421,365,8,7],[-357,388,7,5],[-449,401,6,6],[-410,419,6,4]])
    solid(x,z,r,'house',h);
  solid(-541,-23,4,'mill',18);solid(-386,-495,5,'tower',51);
  solid(111,-538,8,'plane',5);solid(352,530,4,'tent',4);solid(327,534,4,'tent',4);
  for(let i=0;i<2200;i++){
    const x=rand()*1420-710,z=rand()*1420-710;
    if(sample(road,x,z)<10 || lake(x,z)<1.02 || (abs(x-90)<154 && abs(z+515)<22)
       || nearby(x,z).some(o=>hypot(x-o.x,z-o.z)<o.r+2))continue;
    const kind = lake(x,z)<1.16?'palm':rand()<.16?'cactus':rand()<.18?'rock':'bush';
    const h=kind==='palm'?7+rand()*6:kind==='cactus'?2.4+rand()*4:kind==='rock'?1+rand()*3:.4+rand()*.9;
    if(kind==='rock' && h>1.8)solid(x,z,h*.83,kind,h);
    else props.push({x,z,r:h*.35,kind,height:h});
  }
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    props.push({x:385+100*sin(a),z:-57+127*cos(a),r:3,kind:'palm',height:7+rand()*6});
  }
  }else{
    buildAlps();
    buildClimbs();
    for(const s of rubble){
      for(let x=Math.floor((s.x-2)/16);x<=Math.floor((s.x+2)/16);x++)
        for(let z=Math.floor((s.z-2)/16);z<=Math.floor((s.z+2)/16);z++){
          const k=x+100*z;
          if(!stoneCells.has(k))stoneCells.set(k,[]);
          stoneCells.get(k).push(s);
        }
    }
  }
  function buildClimbs(){
    const rng=seed(92672);
    for(const c of climbs){
      // Alternate flanks so the driver must choose a line. Small stones
      // support individual wheels. The large ones stop the chassis.
      for(let i=11;i<c.length-7;i+=1.35){
        const mid=c.center(i/c.length),z=c.z-i;
        for(let j=0;j<5;j++){
          const x=mid+9*(rng()-.5),u=z+rng()*1.3;
          const r=.125+rng()**1.8*(c.id===10?.43:.545);
          rubble.push({x,z:u,y:ground(x,u)-r*(.37+rng()*.39),r,climb:true});
        }
      }
      let sign=1;
      for(let i=16;i<c.length-10;i+=c.id===10?16:13){
        const mid=c.center(i/c.length),z=c.z-i;
        const x=mid+sign*(c.id===10?2.54:2.13);
        const r=.9+rng()*.48;
        if(!onRoad(x,z))solid(x,z,r,'rock',r*1.16);
        sign*=-1;
      }
    }
  }

  function buildAlps(){
    const rng=seed(12171);
    // Ends, bark radius and centre line are identical in the mesh and contacts.
    function fallen(x,z,u,v,r,offset=.025) {
      const dx=u-x,dz=v-z,y=ground(x,z)+offset;
      logs.push({x,y,z,dx,dz,dy:ground(u,v)+offset-y,len2:dx*dx+dz*dz,r,
        xmin:min(x,u)-2,xmax:max(x,u)+2,zmin:min(z,v)-2,zmax:max(z,v)+2});
    }
    fallen(-5.3,461,2.6,463,.245,-.029);
    fallen(4.5,454,1.6,457,.205,.055);
    // A matched pair of trunks can carry each wheel over the washout.
    for(const x of [-1.023,1.023])fallen(x,391.7,x,382.4,.31,-.118);
    fallen(3.1,411,11.3,407,.35,.21);
    for(let i=0;i<roads.length;i++){
      const road=roads[i];
      for(let j=i?17:86;j<road.length-5;j+=82+Math.floor(rng()*65)){
        const [x,z]=road[j],[u,v]=road[j+1];
        const a=Math.atan2(v-z,u-x),f=Math.cos(a),g=Math.sin(a);
        const dir=rng()>.5?1:-1;
        if(sites.some(s=>hypot(s.x-x,s.z-z)<18)||ground(x,z)<waterAt(x,z)+1)continue;
        fallen(x+4.8*g*dir,z-4.8*f*dir,x-2*g*dir+2*f,z+2*f*dir+2*g,.13+rng()*.16,.046);
        for(let l=0;l<8;l++){
          const xx=x+rng()*8-4,zz=z+rng()*8-4,r=.126+rng()*.224;
          rubble.push({x:xx,z:zz,y:ground(xx,zz)-r*.34,r});
        }
      }
    }
    for(const p of [[-300,265],[-309,281],[343,279],[-102,-550],[395,-389],[-533,58]]){
      solid(p[0],p[1],5.4,'hut',7.1);
    }
    for(let i=0;i<11200;i++){
      const x=rng()*1492-746,z=rng()*1492-746,dist=sample(road,x,z);
      // Keep ski glades open and both approaches clear.
      if(climbAt(x,z,5)||climbs.some(c=>hypot(x-c.x,z-c.z)<13||hypot(x-c.end.x,z-c.end.z)<11)
        ||powderAt(x,z)>.16&&rng()<.944
        ||bowls.some(p=>hypot(x-p.entry[0],z-p.entry[1])<10)
        ||abs(x)<26&&abs(z-475)<6)continue;
      if(dist<5.87||sites.some(s=>hypot(s.x-x,s.z-z)<12))continue;
      const h=ground(x,z), wet=h-waterAt(x,z);
      const forest=noise(x,z,85)+.21*noise(x,z,28);
      const isTree=wet>1.3&&rng()>.143&&h<170+forest*33;
      if(isTree&&forest<-.38 || !isTree&&rng()>.34&&wet>1)continue;
      if(!isTree&&wet<-.8&&rng()<.66)continue;
      if(nearby(x,z).some(o=>hypot(x-o.x,z-o.z)<o.r+2))continue;
      if(isTree){
        const height=7+rng()*15;
        solid(x,z,.12+height*.009,'pine',height);
        trees.push(obstacles[obstacles.length-1]);
      }else{
        const r=.55+rng()**2*(wet>2?4:1.55);
        if(dist>r+4.2)solid(x,z,r,'rock',r*(.78+rng()*.72));
      }
    }
    for(const [x,z,h] of [[-6.2,470,12],[7.2,468,14],[9.3,458,12],[-8.3,448,14],[-9.2,466,18],[12.2,441,17],[-12.6,452,21]]){
      solid(x,z,.28,'pine',h);trees.push(obstacles[obstacles.length-1]);
    }
  }

  const wheels=[[-1.023,-1.4],[-1.023,1.4],[1.023,-1.4],[1.023,1.4]];
  // A tyre rolls up the side of a log before its centre passes the bark.
  function support(x,z){
    let h=ground(x,z),log=false;
    for(const l of logs){
      if(x<l.xmin||x>l.xmax||z<l.zmin||z>l.zmax)continue;
      const t=clamp(((x-l.x)*l.dx+(z-l.z)*l.dz)/l.len2,0,1);
      const dx=x-l.x-l.dx*t, dz=z-l.z-l.dz*t;
      const r2=(.55+l.r)**2-dx*dx-dz*dz;
      if(r2<=0)continue;
      const top=l.y+l.dy*t+Math.sqrt(r2)-.55;
      if(top>h){h=top;log=true}
    }
    for(const s of stoneCells.get(cellKey(x,z))||[]){
      const dx=x-s.x,dz=z-s.z;
      if(abs(dx)>1.5||abs(dz)>1.5)continue;
      const d=(s.r+.55)**2-dx*dx-dz*dz;
      if(d>0)h=max(h,s.y+Math.sqrt(d)-.55);
    }
    return {h,log};
  }
  function contact(c){
    const f=sin(c.yaw), g=cos(c.yaw);
    let count=0,wet=0,depth=0;
    for(let i=0;i<4;i++){
      const [x,z]=wheels[i],u=c.x+x*g-z*f,v=c.z+x*f+z*g;
      const {h,log}=support(u,v);
      c.axle[i]=h;
      const w=waterAt(u,v)-h;
      if(log)count++;
      if(w>0){wet++;depth+=w}
    }
    const [a,b,d,e]=c.axle;
    const pitch=(a+d-b-e)/5.6, bank=(d+e-a-b)/4.092;
    c.powder=powderAt(c.x,c.z);c.ascent=climbAt(c.x,c.z);
    const sink=c.powder*(.27-.10*clamp(abs(c.speed)/14,0,1));
    for(let i=0;i<4;i++)c.axle[i]-=sink;
    c.log=count;c.depth=depth*.25;c.water=wet>0;c.road=onRoad(c.x,c.z);
    const floor=(a+b+d+e)*.25+max(0,abs(a+e-b-d)*.25-.18)*.68;
    return {floor:floor-sink,pitch,bank};
  }
  function carAt(p=home,yaw=0) {
    const car={x:p.x,z:p.z,y:0,yaw,speed:0,side:0,steer:0,roll:0,
      pitch:0,vy:0,spin:0,travel:0,hit:0,air:false,water:false,road:true,brake:false,
      dirt:.26,damage:0,dents:[0,0,0,0],axle:[0,0,0,0],low:false,depth:0,log:0,impact:0,crashes:0};
    const co=contact(car);
    car.y=co.floor;car.pitch=Math.atan(co.pitch);car.roll=Math.atan(co.bank);
    return car;
  }
  function repair(c){
    if(abs(c.speed)>.5||abs(c.side)>.5||c.air)return false;
    c.damage=c.hit=c.impact=0;c.dents.fill(0);return true;
  }
  function hit(c,speed,front,side){
    if(speed<2.8||c.hit>.11)return;
    const loss=clamp(1.05*(speed-2.7)**1.37,1,58);
    c.damage=min(100,c.damage+loss);
    const zone=abs(front)>abs(side)?(front>0?0:1):(side>0?2:3);
    c.dents[zone]=min(1,c.dents[zone]+loss/55);
    c.impact=loss;c.hit=.38;c.crashes++;
  }
  function drive(c,keys,dt,camp=null){
    let f=sin(c.yaw),g=cos(c.yaw);
    const turn=Number(!!keys.right)-Number(!!keys.left);
    const [a,b,d,e]=c.axle;
    const slope=clamp((a+d-b-e)/5.6,-.93,.93),bank=clamp((d+e-a-b)/4.092,-1,1);
    const grip=c.low?.96:c.powder>.2?.32:c.ascent?.48:c.water?.49:mountain?(c.road?.81:.55):c.road?1:.72;
    const gas=(keys.gas?1:0)-(keys.back?1:0);
    c.brake=!!keys.hand||gas*c.speed<-.1;
    c.steer=mix(c.steer,turn,1-exp(-dt*8));c.hit=max(0,c.hit-dt);
    if(!c.air){
      const power=1-.0058*c.damage;
      const traction=c.low?1:c.ascent?.60:1-.49*clamp(c.powder,0,1);
      const thrust=gas*(c.brake?20:(c.low?13:gas<0?6:10.8)*power*traction)*(.68+.32*grip);
      const drag=c.powder*(c.low?.094:.165)+(c.ascent?.044:0)+(c.water?.062*c.depth:0)+(mountain?(c.road?.012:.029):c.road?.006:.0108);
      const gravity=(slope*11.4+(c.log?.9:0)*Math.sign(c.speed))*min(1,abs(c.speed));
      c.speed+=dt*(thrust-c.speed*abs(c.speed)*drag-gravity);
      const limiter=c.low?max(0,abs(c.speed)-5.6)*7:0;
      const decel=dt*(limiter+(keys.hand?15:gas?.55:c.low?6:2.9));
      c.speed=Math.sign(c.speed)*max(0,abs(c.speed)-decel);
      c.speed=clamp(c.speed,-11,45);
      const rate=c.steer*clamp(c.speed/6,-1,1)*(1.96-.029*min(35,abs(c.speed)))*(keys.hand?1.52:1);
      const angle=rate*dt;c.yaw+=angle;
      const prev=c.speed;
      c.speed=prev*cos(angle)+c.side*sin(angle);
      const stream=mountain&&c.water?c.depth*3.8*g:0;
      c.side=(c.side*cos(angle)-prev*sin(angle)+dt*(stream-bank*6*min(abs(c.speed),1)))*exp(-dt*(keys.hand?1.9:10*grip));
    }
    f=sin(c.yaw);g=cos(c.yaw);
    const ox=c.x,oz=c.z;
    c.x+=dt*(f*c.speed+g*c.side);c.z+=dt*(-g*c.speed+f*c.side);
    if(max(abs(c.x),abs(c.z))>744){
      c.x=clamp(c.x,-744,744);c.z=clamp(c.z,-744,744);
      c.speed*=-.23;c.side=0;
    }
    // A capsule spans both bumpers and gives a local direction for the dent.
    const objects=nearby(c.x,c.z);
    for(const o of camp&&hypot(c.x-camp.x,c.z-camp.z)<6?objects.concat(camp):objects){
      const u=c.x-o.x,v=c.z-o.z;
      const along=clamp(v*g-u*f,-1.23,1.23),dx=u+f*along,dz=v-g*along;
      const dist=hypot(dx,dz)||.001, gap=o.r+1.12-dist;
      if(gap<=0||c.y>ground(o.x,o.z)+o.height+1)continue;
      c.x+=gap*dx/dist;c.z+=gap*dz/dist;
      const dot=(dx*f-dz*g)/dist,lateral=(dx*g+dz*f)/dist;
      const impact=min(0,c.speed*dot+c.side*lateral);
      c.speed-=1.23*impact*dot;c.side-=1.23*impact*lateral;
      if(o!==camp)hit(c,-impact,-dot,-lateral);
    }
    const {floor,pitch,bank:cross}=contact(c);
    const lastY=c.y;
    c.vy-=22*dt;c.y+=dt*c.vy;
    if(c.y<=floor || (!c.air && abs(c.speed)<8)){
      if(c.air && c.vy<-10)hit(c,-c.vy-6,c.pitch<0?1:-1,0);
      c.vy=clamp((floor-lastY)/dt,-13,13);c.y=floor;
    }
    c.air=c.y>floor+.12;
    const lean=-Math.sign(c.speed)*c.steer*min(abs(c.speed)*.004,.095);
    c.pitch=mix(c.pitch,c.air?atan2(c.vy,abs(c.speed)+8)*Math.sign(c.speed):Math.atan(pitch)+(c.brake?-.042:gas*.015),1-exp(-13*dt));
    c.roll=mix(c.roll,clamp(Math.atan(cross)-lean,-.75,.75),1-exp(-13*dt));
    const moved=hypot(c.x-ox,c.z-oz);
    c.travel+=moved;c.spin+=c.speed*dt/.55;
    c.dirt=clamp(c.dirt+moved*(c.water?-.039:mountain&&c.road?.006:.0016),.06,1);
  }
  function rescue(c,camp=null){
    let best=Infinity, point=home, yaw=0;
    for(const path of roads)for(let i=0;i<path.length-1;i++){
      const [x,z]=path[i],dist=(x-c.x)**2+(z-c.z)**2;
      if(dist>=best||waterAt(x,z)>=ground(x,z)||support(x,z).log||camp&&hypot(x-camp.x,z-camp.z)<4.4)continue;
      best=dist;point={x,z};yaw=atan2(path[i+1][0]-x,z-path[i+1][1]);
    }
    if(cos(c.yaw-yaw)<0)yaw+=Math.PI;
    return Object.assign(carAt(point,yaw),{low:c.low,travel:c.travel,dirt:c.dirt,damage:c.damage,dents:c.dents.slice(),crashes:c.crashes});
  }
  return {sites,home,roads,ground,onRoad,lake,obstacles,props,nearby,carAt,drive,rescue,
    mix,clamp,seed,size,step,n,heights,mountain,name,noise,smooth,support,waterAt,logs,rubble,trees,repair,rivers,climbs,climbAt,bowls,powderAt,powderField};
})();
