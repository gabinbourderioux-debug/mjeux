'use strict';
const $=id=>document.getElementById(id);
let selected=0,ride,renderer,world,bike,mode='menu',last=0,lag=0,keys={},sound=true;
let audio,wind,gravel,compat,animation;
const panel=$('panel'), startButton=$('start');
function chrono(s){
  const n=Math.floor(s*100),two=x=>String(x).padStart(2,'0');
  return two(Math.floor(n/6000))+':'+two(Math.floor(n/100)%60)+'.'+two(n%100);
}
function profile(t){
  let d='M0 1';
  for(let i=1;i<=30;i++)d+=' L'+(3*i)+' '+(2+i*.85-t.base(i*t.length/30)*.003-3*Math.sin(i*.47+t.id)-2*Math.cos(i*.86+t.id));
  return '<svg class="profile" viewBox="0 0 90 35" aria-hidden="true"><path d="'+d+' V35 H0 Z" fill="currentColor" opacity=".16"/><path d="'+d+'" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
}
function select(i){
  selected=i;
  [...$('tracks').children].forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
  $('features').textContent=trails[i].info;
}
trails.forEach((t,i)=>{
  const el=document.createElement('button');
  el.className='track';el.style.setProperty('--color',t.hex);
  el.innerHTML='<span class="badge"></span><span><span class="name">'+t.name+'</span><span class="level">'+t.color+' · '+t.level+'</span></span>'+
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
  const live=sound&&mode==='run'&&ride.wait<=0,v=live?ride.v:0;
  wind.gain.setTargetAtTime(v*.011,audio.currentTime,.12);
  wind.filter.setTargetAtTime(175+v*34,audio.currentTime,.1);
  gravel.gain.setTargetAtTime(live&&!ride.air?v*.0028+ride.kick*.88:0,audio.currentTime,.025);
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
  const ratio=Math.min(window.devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  world.camera.aspect=innerWidth/innerHeight;world.camera.updateProjectionMatrix();
  if(ride)draw();
}
window.addEventListener('resize',resize);
function draw(){
  if(compat){compat.draw(ride);return}
  world.update(ride);bike.update(ride,world.camera.aspect,keys.brake);
  renderer.clear();renderer.render(world.scene,world.camera);
  renderer.clearDepth();renderer.render(bike.scene,bike.camera);
}
function resetInput(){
  keys={};document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
}
async function start(){
  if(mode==='loading')return;
  mode='loading';panel.close();resetInput();
  $('error').textContent='';startButton.disabled=true;
  startButton.firstChild.textContent='Préparation de la piste…';
  try{
    try{initSound()}catch{sound=false}
    if(!world&&!compat){
      const canvas=$('scene');
      // Loose local files cannot be uploaded to a WebGL texture in many browsers.
      const loose=location.protocol==='file:'&&!window.embeddedMaps;
      const context=!loose&&canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
      if(!context){
        compat=await makeCompat(canvas);
      }else{
        renderer=new T.WebGLRenderer({canvas,context});
        renderer.autoClear=false;
        const maps=await loadMaps();
        world=makeWorld(maps);bike=makeBike();
      }
      resize();
    }
    const t=trails[selected];world?.clear();ride=newRide(t);
    $('route').innerHTML='<span class="badge" style="--color:'+t.hex+'"></span>'+t.name;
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
  panel.close();resetInput();mode='menu';mixSound();world?.clear();
  $('hud').hidden=true;$('menu').hidden=false;ride=null;
}
function show(state){
  cancelAnimationFrame(animation);
  mode=state;resetInput();mixSound();
  const help=mode==='help',done=mode==='done';
  $('heading').textContent=help?'Commandes':done?'Arrivée !':'En pause';
  $('instructions').hidden=!help;
  $('retry').hidden=mode!=='pause';$('back').hidden=help;
  $('continue').textContent=help?'Compris':done?'Rejouer':'Reprendre';
  let html='';
  if(!help){
    const t=ride.track;
    html='<p>'+t.name+' · '+Math.floor(Math.min(ride.s,t.length))+' m</p><strong>'+chrono(ride.time)+'</strong>';
    if(done){
      let best=Infinity;
      try{
        const key='gravityDH.1.'+t.id;
        best=Math.min(Number(localStorage.getItem(key))||Infinity,ride.time);
        localStorage.setItem(key,best);
      }catch{}
      html+='<p>Vitesse max. '+Math.round(ride.top*3.6)+' km/h · Chutes '+ride.falls+'<br>Sauts franchis '+ride.cleared+' / '+t.gaps.length+'</p>';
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
function hud(){
  const b=ride,t=b.track;
  $('time').textContent=chrono(b.time);
  $('speed').firstChild.textContent=Math.round(3.6*b.v);
  $('progress').style.transform='scaleX('+clamp(b.s/t.length)+')';
  $('hint').hidden=b.time>6;
  let msg='';
  const gap=t.gaps.find(g=>g.s>b.s&&g.s-b.s<38);
  if(gap)msg=gap.label+' '+gap.w+' m  ·  '+(t.id&&b.v<13?'Pédale !':'Dans '+Math.ceil(gap.s-b.s)+' m');
  else if(t.tech.some(s=>s>b.s&&s-b.s<23))msg='Racines et rochers';
  else if(b.air)msg='En vol';
  else if(Math.abs(b.u)>t.width)msg=b.u<0?'Reviens à droite →':'← Reviens à gauche';
  else if(b.v>14&&Math.abs(t.curve(b.s+12))>.054)msg=t.curve(b.s+12)>0?'Virage serré  →':'←  Virage serré';
  $('notice').textContent=b.until>b.time?b.message:msg;
}
function frame(now){
  if(mode!=='run')return;
  lag+=clamp((now-last)/1000,0,.12);last=now;
  const dt=1/120;
  while(lag>=dt&&ride.s<ride.track.length){step(ride,keys,dt);lag-=dt}
  draw();hud();mixSound();
  if(ride.s>=ride.track.length)show('done');
  else animation=requestAnimationFrame(frame);
}
const actions={ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'pedal',KeyW:'pedal',KeyZ:'pedal',ArrowDown:'brake',KeyS:'brake',Space:'jump'};
addEventListener('keydown',e=>{
  if(mode!=='run'||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  if(actions[e.code]){e.preventDefault();keys[actions[e.code]]=true}
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();show('pause')}
  if(e.code==='KeyR')start();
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
