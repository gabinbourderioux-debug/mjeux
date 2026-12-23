'use strict';
const $=id=>document.getElementById(id);
let selected=0,ride,renderer,world,bike,mode='menu',last=0,lag=0,keys={},sound=true;
let rider,chase=true;
let audio,wind,gravel,compat,animation;
const panel=$('panel'), startButton=$('start');
function chrono(s){
  const n=Math.floor(s*100),two=x=>String(x).padStart(2,'0');
  return two(Math.floor(n/6000))+':'+two(Math.floor(n/100)%60)+'.'+two(n%100);
}
function profile(t){
  let d='M0 1';
  for(let i=1;i<=30;i++)d+=' L'+(3*i)+' '+(2-29*t.base(i*t.length/30)/t.drop+1.65*Math.sin(i*.63+t.id));
  return '<svg class="profile" viewBox="0 0 90 35" aria-hidden="true"><path d="'+d+' V35 H0 Z" fill="currentColor" opacity=".16"/><path d="'+d+'" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
}
function select(i){
  selected=i;
  [...$('tracks').children].forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
  $('features').textContent=trails[i].info;
}
trails.forEach((t,i)=>{
  const el=document.createElement('button');
  el.className=t.rank===3?'track black':'track';el.style.setProperty('--color',t.hex);
  el.innerHTML='<span class="badge"></span><span><span class="name">'+t.name+(t.special?'<small>INÉDITE</small>':'')+'</span><span class="level">'+t.color+' · '+t.level+'</span></span>'+
    profile(t)+'<span class="stats">'+t.length.toLocaleString('fr-FR')+' m<small>↘ '+t.drop+' m</small></span>';
  el.onclick=()=>select(i);$('tracks').append(el);
});
select(0);

function initSound(){
  if(!sound||!window.AudioContext)return;
  if(audio){audio.resume();return}
  audio=new AudioContext();
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function channel(hz){
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=hz;
    gain.gain.value=0;src.connect(filter).connect(gain).connect(audio.destination);src.start();
    return {gain:gain.gain,filter:filter.frequency};
  }
  wind=channel(450);gravel=channel(1250);
}
function mixSound(){
  if(!audio)return;
  const live=sound&&mode==='run'&&ride.wait<=0,v=live?(ride.phase==='lift'?5:ride.v):0;
  wind.gain.setTargetAtTime(v*.011,audio.currentTime,.12);
  wind.filter.setTargetAtTime(175+v*34,audio.currentTime,.1);
  gravel.gain.setTargetAtTime(live&&ride.phase!=='lift'&&!ride.air?v*.0028+ride.kick*.88:0,audio.currentTime,.025);
  gravel.filter.setTargetAtTime(keys.brake?2900:840+270*Math.sin(ride?.s||0),audio.currentTime,.03);
}
$('sound').onclick=()=>{
  sound=!sound;$('sound').setAttribute('aria-pressed',sound);
  $('waves').setAttribute('d',sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6');
  mixSound();
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

function resize(){
  if(compat){
    compat.resize();if(ride)draw();return;
  }
  if(!renderer||!world)return;
  const ratio=Math.min(window.devicePixelRatio,1.65,Math.sqrt(1690000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  world.camera.aspect=innerWidth/innerHeight;world.camera.updateProjectionMatrix();
  if(ride)draw();
}
window.addEventListener('resize',resize);
function draw(){
  if(compat){compat.draw(ride,chase,keys.pedal,keys.brake);return}
  world.update(ride,chase);
  rider.update(ride,keys.brake,keys.pedal,chase&&ride.phase!=='lift');
  if(!chase)bike.update(ride,world.camera.aspect,keys.brake);
  renderer.clear();renderer.render(world.scene,world.camera);
  if(!chase&&ride.phase!=='lift'){renderer.clearDepth();renderer.render(bike.scene,bike.camera)}
}
function resetInput(){
  keys={};document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
}
async function start(){
  if(mode==='loading')return;
  mode='loading';panel.close();resetInput();$('summit').hidden=true;
  $('error').textContent='';startButton.disabled=true;
  startButton.firstChild.textContent='Préparation de la piste…';
  try{
    try{initSound()}catch{sound=false}
    if(!world&&!compat){
      const canvas=$('scene');
      // Loose local files cannot be uploaded to a WebGL texture in many browsers.
      const loose=location.protocol==='file:'&&!window.embeddedMaps;
      let context;
      try{
        if(!loose&&!location.search.includes('compat=1'))context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
      }catch{}

      if(!context){
        compat=await makeCompat(canvas);
      }else{
        try{
        renderer=new T.WebGLRenderer({canvas,context});
        renderer.autoClear=false;
        const maps=await loadMaps();
        world=makeWorld(maps);bike=makeBike();rider=makeRider(world.scene);
        canvas.addEventListener('webglcontextlost',async e=>{
          e.preventDefault();
          const active=mode==='run';
          if(active)show('pause');
          const replacement=canvas.cloneNode();canvas.replaceWith(replacement);
          compat=await makeCompat(replacement);
          resize();if(ride)hud();
        },{once:true});
        }catch(error){
          console.warn('Vue compatible activée',error);
          const replacement=canvas.cloneNode();canvas.replaceWith(replacement);
          world=null;
          compat=await makeCompat(replacement);
        }
      }
      resize();
    }
    const t=trails[selected];world?.clear();ride=newRide(t);
    hud();draw();
    $('menu').hidden=true;$('hud').hidden=false;
    resume();
  }catch(e){
    console.error(e);menu();
    $('error').textContent='Impossible de lancer la 3D. Vérifie que WebGL est activé et que les textures ont chargé.';
  }finally{
    startButton.firstChild.textContent='Lancer la descente ';startButton.disabled=false;
  }
}
function resume(){
  cancelAnimationFrame(animation);
  panel.close();resetInput();mode='run';last=performance.now();lag=0;
  animation=requestAnimationFrame(frame);
}
function menu(){
  panel.close();resetInput();mode='menu';mixSound();world?.clear();$('summit').hidden=true;
  $('hud').hidden=true;$('menu').hidden=false;ride=null;
}
function show(state){
  cancelAnimationFrame(animation);
  mode=state;resetInput();mixSound();
  const help=mode==='help',done=mode==='done';
  $('heading').textContent=help?'Commandes':done?'Arrivée !':'En pause';
  $('instructions').hidden=!help;
  $('board').hidden=!done;
  $('retry').hidden=mode!=='pause';$('back').hidden=help;
  $('continue').textContent=help?'Compris':done?'Rejouer':'Reprendre';
  let html='';
  if(!help){
    const t=ride.track;
    html='<p>'+t.name+' · '+Math.floor(clamp(ride.s,0,t.length))+' m</p><strong>'+chrono(ride.time)+'</strong>';
    if(done){
      let best=Infinity;
      try{
        const key='gravityDH.2.'+t.id;
        best=Math.min(Number(localStorage.getItem(key))||Infinity,ride.time);
        localStorage.setItem(key,best);
      }catch{}
      html+='<p>Vitesse max. '+Math.round(ride.top*3.6)+' km/h · Chutes '+ride.falls+'<br>Sauts franchis '+ride.cleared+' / '+t.gaps.length+'</p>';
      const logs=t.modules.filter(m=>m.type==='log').length;
      if(logs)html+='<p>Skinnys réussis '+ride.logs+' / '+logs+'</p>';
      if(isFinite(best))html+='<p>Record personnel &nbsp; '+chrono(best)+'</p>';
    }
  }
  $('summary').innerHTML=html;panel.showModal();
}
$('pause').onclick=()=>show('pause');
$('help').onclick=()=>{if(mode==='menu')show('help')};
$('continue').onclick=()=>mode==='help'?menu():mode==='done'?start():resume();
$('back').onclick=menu;$('retry').onclick=start;startButton.onclick=start;
panel.oncancel=e=>{e.preventDefault();mode==='pause'?resume():menu()};
function boardLift(){
  if(mode!=='done')return;
  ride.phase='lift';ride.lift=0;ride.v=0;
  hud();resume();
}
function summit(){
  cancelAnimationFrame(animation);resetInput();mode='summit';mixSound();
  ride=newRide(trails[selected]);
  $('hud').hidden=true;$('summit').hidden=false;
  const t=ride.track;
  $('nextName').innerHTML=t.name+'<small>'+t.color+' · '+t.length.toLocaleString('fr-FR')+' m</small>';
  draw();
}
function cycle(dir){
  select((selected+dir+trails.length)%trails.length);
  world?.clear();summit();
}
function launch(){
  $('summit').hidden=true;$('hud').hidden=false;
  hud();resume();
}
$('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
$('launch').onclick=launch;$('board').onclick=boardLift;
$('skip').onclick=summit;$('home').onclick=menu;

function hud(){
  const b=ride,t=b.track;
  const lift=b.phase==='lift',approaching=b.phase==='approach';
  $('hud').classList.toggle('riding',lift);
  $('skip').hidden=!lift;
  $('rideTools').hidden=lift;
  $('return').disabled=approaching||b.s<0||b.wait>0;
  const count='↺  '+b.check+'/'+t.gates.length;
  if($('return').textContent!==count)$('return').textContent=count;
  const label=lift?'Télésiège des Crêtes':approaching?'Gare aval':t.name;
  if($('route').textContent!==label)
    $('route').innerHTML='<span class="badge" style="--color:'+(lift?'#d2ff43':t.hex)+'"></span>'+label;
  $('time').textContent=lift?Math.floor(b.lift*100)+' %':chrono(b.time);
  $('speed').firstChild.textContent=Math.round(3.6*b.v);
  $('progress').style.transform='scaleX('+(lift?b.lift:clamp(b.s/t.length))+')';
  $('hint').hidden=b.time>6||lift||approaching;
  let msg='';
  const gap=t.gaps.find(g=>g.s>b.s&&g.s-b.s<38);
  const feature=t.modules.find(m=>m.type!=='start'&&m.s-b.s<24&&m.end>b.s);
  if(lift)msg='Montée au sommet';
  else if(approaching)msg='Télésiège  ↑  '+Math.ceil(t.length+liftEnd-b.s)+' m';
  else if(b.s<0)msg='';
  else if(gap)msg=gap.label+' '+gap.w+' m  ·  '+(t.rank&&b.v<13?'Pédale !':'Dans '+Math.ceil(gap.s-b.s)+' m');
  else if(b.air)msg='En vol';
  else if(Math.abs(b.u)>t.width)msg=b.u<0?'Reviens à droite →':'← Reviens à gauche';
  else if(feature&&feature.type!=='bridge')msg=feature.type==='log'?'Skinny  ·  Vise le centre':
    feature.type==='wall'?(feature.side<0?'← Mur relevé':'Mur relevé →'):'Cassant  ·  Dalles';
  else if(t.special&&b.s>t.chute-20&&b.s<t.length-28)
    msg='Pente finale  ·  '+Math.round(t.incline(b.s)*100)+' %';
  else if(b.v>14&&Math.abs(t.curve(b.s+12))>.054)msg=t.curve(b.s+12)>0?'Virage serré  →':'←  Virage serré';
  $('notice').textContent=b.phase==='race'&&b.until>b.time?b.message:msg;
}
function frame(now){
  if(mode!=='run')return;
  const b=ride,t=b.track,dt=1/120;
  const elapsed=clamp((now-last)/1000,0,.12);last=now;
  if(b.phase==='lift'){
    b.lift=clamp(b.lift+elapsed/(11+t.length/190));
    if(b.lift>=1){summit();return}
  }else{
    lag+=elapsed;
    while(lag>=dt){
      if(b.phase==='approach')approach(b,keys,dt);
      else{
        step(b,keys,dt);
        if(b.s>=t.length){
          b.phase='approach';b.air=false;b.s=t.length;b.y=t.base(t.length);
        }
      }
      // Suspension damps sharp slab edges while following the slope and jumps.
      const error=b.y-(b.eye??b.y);
      b.eye=b.y-clamp(error,-.26,.26)*Math.exp(-dt*(b.air?36:20));
      lag-=dt;
    }
  }
  draw();hud();mixSound();
  if(b.phase==='approach'&&b.s>=t.length+liftEnd)show('done');
  else animation=requestAnimationFrame(frame);
}
function selectView(third,save=true){
  chase=third;
  $('firstView').setAttribute('aria-pressed',String(!chase));
  $('thirdView').setAttribute('aria-pressed',String(chase));
  const current=chase?'3e personne':'1re personne';
  const next=chase?'1re personne':'3e personne';
  $('bikeView').textContent='Vue '+(chase?'3e':'1re')+' pers. ⇄ V';
  $('bikeView').title='Passer à la '+next+' (V)';
  $('bikeView').setAttribute('aria-label','Vue à la '+current+'. Passer à la '+next);
  $('scene').setAttribute('aria-label','Descente en VTT à la '+current);
  if(save)try{localStorage.setItem('gravityDH.camera',chase?'third':'first')}catch{}
}
try{chase=localStorage.getItem('gravityDH.camera')!=='first'}catch{}
selectView(chase,false);
$('firstView').onclick=()=>selectView(false);
$('thirdView').onclick=()=>selectView(true);
$('bikeView').onclick=()=>{
  if(mode==='run'&&ride.phase!=='lift')selectView(!chase);
};
$('return').onclick=()=>{
 if(mode==='run'&&ride.phase==='race'&&ride.s>=0&&ride.wait<=0)crash(ride,'Retour au contrôle');
};
const actions={ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'pedal',KeyW:'pedal',KeyZ:'pedal',ArrowDown:'brake',KeyS:'brake',Space:'jump'};
addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyV'&&mode==='menu'){selectView(!chase);return}
  if(mode==='summit'){
    if(e.code==='ArrowRight')cycle(1);
    else if(e.code==='ArrowLeft')cycle(-1);
    else if(e.code==='Escape')menu();
    else if(['Space','Enter','ArrowUp'].includes(e.code)&&!e.target.closest('button'))launch();
    else return;
    e.preventDefault();return;
  }
  if(mode!=='run')return;
  if(ride.phase==='lift'&&(e.code==='Space'||e.code==='Enter'||e.code==='ArrowUp')){
    e.preventDefault();summit();return;
  }
  if(actions[e.code]){e.preventDefault();keys[actions[e.code]]=true}
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();show('pause')}
  if(e.code==='KeyR')start();
  if(e.code==='KeyV')$('bikeView').click();
  if(e.code==='KeyC')$('return').click();
});
addEventListener('keyup',e=>{if(actions[e.code])keys[actions[e.code]]=false});
addEventListener('blur',()=>{if(mode==='run')show('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')show('pause')});
for(const btn of document.querySelectorAll('[data-key]')){
  btn.onpointerdown=e=>{
    e.preventDefault();btn.setPointerCapture(e.pointerId);
    keys[btn.dataset.key]=true;btn.classList.add('down');
  };
  btn.onlostpointercapture=()=>{if(btn.dataset.key!=='jump')keys[btn.dataset.key]=false;btn.classList.remove('down')};
  btn.oncontextmenu=e=>e.preventDefault();
}

startButton.firstChild.textContent='Lancer la descente ';
startButton.disabled=false;
