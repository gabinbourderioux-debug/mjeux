(() => {
  const W=Massif,$=id=>document.getElementById(id);
  const buttons={},keys=new Set(),pointers=new Map(),input={};
  let mode='menu',choice=0,s=W.spawn(0),view,cam=0,muted=false,audio,infoTime=0;
  let previous=0,time=0,slow=0,frames=0,ready=false,panorama=new Image(),pine=new Image(),lastDraw=0,lastTrack=0;
  const metric=n=>Math.round(n).toLocaleString('fr-FR')+' m';
  const displayTime=t=>{
    const f=Math.floor(t*100),z=n=>String(n).padStart(2,'0');
    return z(Math.floor(f/6000))+':'+z(Math.floor(f/100)%60)+'.'+z(f%100)
  };
  function choose(i){
    choice=i;s=W.spawn(i);
    for(const [j,btn]of Object.entries(buttons))btn.setAttribute('aria-pressed',j==i?'true':'false')
  }
  for(const [i,r] of W.runs.entries()){
    const btn=document.createElement('button');buttons[i]=btn;
    btn.className='option';btn.style.setProperty('--piste',r.color);
    btn.innerHTML='<b class="disk">'+(i+1)+'</b><span><strong>'+r.name+'</strong><small>'+r.level+'</small></span><span class="length">'+r.km+' km</span>';
    btn.onclick=()=>choose(i);$('choices').append(btn)
  }
  choose(0);
  function initAudio(){
    if(muted)return;
    try{
      if(!audio){
        const ctx=new (window.AudioContext||window.webkitAudioContext)();
        const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),channel=b.getChannelData(0);
        for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
        function layer(type,freq){
          const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
          src.buffer=b;src.loop=true;filter.type=type;filter.frequency.value=freq;gain.gain.value=0;
          src.connect(filter).connect(gain).connect(ctx.destination);src.start();return{gain:gain.gain,freq:filter.frequency}
        }
        audio={ctx,wind:layer('lowpass',550),carve:layer('bandpass',2150)}
      }
      if(audio.ctx.state==='suspended')audio.ctx.resume()
    }catch{}
  }
  function sound(){
    if(!audio)return;
    const t=audio.ctx.currentTime,k=s.speed/32,silent=mode!=='run'||muted;
    const glide=s.air?0:k*(.049+Math.abs(s.turn)*.13+s.brake*.21+(s.on?0:.061));
    audio.wind.gain.setTargetAtTime(silent?0:.21*k*k,t,.14);
    audio.wind.freq.setTargetAtTime(190+k*580,t,.17);
    audio.carve.gain.setTargetAtTime(silent?0:glide+s.impact*.14+Math.max(0,s.crash-1)*.84,t,.048);
    audio.carve.freq.setTargetAtTime(s.crash?284:s.on?1850:1100,t,.08)
  }
  function switchMode(next){
    mode=next;document.body.dataset.mode=mode;resetInputs();
    $('veil').hidden=mode==='menu'||mode==='run';sound();
    if(mode==='menu'){choose(choice);$('loading').hidden=true}
    if(mode==='run'||mode==='menu')document.activeElement?.blur()
  }
  function start(){
    if(!ready)return;
    s=W.spawn(choice);s.speed=3;infoTime=0;lastTrack=choice;
    switchMode('run');initAudio();updateHud()
  }
  function modal(m){
    if(mode==='finish'&&m==='pause')return;
    if(m==='help')switchMode('help');else switchMode(m);
    $('modalTitle').textContent=m==='help'?'Commandes':m==='pause'?'Pause':'Arrivée';
    $('subtitle').textContent=m==='help'?'VERSANT / SKI 3D':'Départ · '+W.runs[choice].name;
    $('resume').textContent=m==='help'?'Retour':m==='pause'?'Reprendre':'Nouvelle descente';
    $('restart').hidden=m!=='pause';$('change').hidden=m==='help';$('help').hidden=m!=='help';$('summary').hidden=m!=='finish';
    if(m==='finish'){
      const id='versant-v1-best-'+choice;
      let best;
      try{
        best=+localStorage.getItem(id);
        if(!s.returns&&(!best||s.timer<best))localStorage.setItem(id,String(best=s.timer))
      }catch{}
      const recap={'Temps':displayTime(s.timer),'Vitesse de pointe':Math.round(s.top*3.6)+' km/h',
        'Hors-piste':metric(s.off),'Plus long saut':metric(s.maxJump),'Chutes':s.falls};
      if(s.returns)recap['Retours sur piste']=s.returns;
      if(best)recap['Record sans retour']=displayTime(best);
      $('summary').innerHTML=Object.entries(recap).map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')
    }
    $('sheet').scrollTop=0;$('resume').focus({preventScroll:true})
  }
  function resume(){if(mode==='help')switchMode('menu');else if(mode==='finish')start();else if(mode==='pause')switchMode('run')}
  function notify(t,duration=1.6){infoTime=time+duration;$('notice').textContent=t}
  function camera(){cam=(cam+1)%3;notify(['Vue de dos','Vue éloignée','Vue subjective'][cam])}
  function back(){
    if(mode!=='run')return;
    W.recover(s);s.returns++;notify('Retour sur '+W.runs[s.i].name)
  }
  function resetInputs(){
    keys.clear();pointers.clear();input.jump=false;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
  }
  function icon(id,key){$(id).querySelector('use').setAttribute('href','#'+key)}
  $('go').onclick=start;$('resume').onclick=resume;$('restart').onclick=start;$('change').onclick=()=>switchMode('menu');
  $('pause').onclick=()=>modal('pause');$('controls').onclick=()=>modal('help');$('camera').onclick=camera;$('returnBtn').onclick=back;
  $('sound').onclick=()=>{muted=!muted;icon('sound',muted?'silent':'audio');$('sound').ariaLabel=muted?'Activer le son':'Couper le son';if(!muted)initAudio();sound()};
  if(!document.fullscreenEnabled)$('full').hidden=true;
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
  document.addEventListener('fullscreenchange',()=>icon('full',document.fullscreenElement?'shrink':'expand'));
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const c=e.code;
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Space'].includes(c))e.preventDefault();
    if(e.repeat)return;
    if(c==='KeyM')$('sound').click();
    if(c==='KeyF')$('full').click();
    if(mode==='menu'){
      if(c==='Enter'||c==='Space'){
        if(e.target.closest('button,a')&&c==='Enter')return;
        e.preventDefault();start()
      }
      if(c==='ArrowUp'||c==='ArrowLeft')choose((choice+2)%3);
      if(c==='ArrowDown'||c==='ArrowRight')choose((choice+1)%3);
      if(/^Digit[123]$/.test(c))choose(+c.slice(-1)-1);
      return
    }
    if(mode!=='run'){
      if(c==='Escape'){if(mode==='finish')switchMode('menu');else resume()}
      if(c==='Space')resume();
      return
    }
    if(c==='Escape'||c==='KeyP'){modal('pause');return}
    if(c==='KeyC')camera();if(c==='KeyR')back();if(c==='Space')input.jump=true;
    keys.add(c)
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  for(const button of document.querySelectorAll('[data-key]')){
    const name=button.dataset.key;
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,name);
      if(name==='jump')input.jump=true;button.classList.add('held')
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>{
      pointers.delete(e.pointerId);button.classList.remove('held')
    });
    button.oncontextmenu=e=>e.preventDefault()
  }
  function readInput(){
    const down=(name,...codes)=>codes.some(c=>keys.has(c))||[...pointers.values()].includes(name);
    input.steer=Number(down('right','ArrowRight','KeyD'))-Number(down('left','ArrowLeft','KeyA','KeyQ'));
    input.tuck=down('tuck','ArrowUp','KeyW','KeyZ');input.brake=down('brake','ArrowDown','KeyS')
  }
  const map=$('mini').getContext('2d'),lines=document.createElement('canvas');
  lines.width=270;lines.height=390;
  const mx=x=>135+x*.477,my=d=>24+d/W.end*340,ctx=lines.getContext('2d');
  for(let i=0;i<3;i++){
    ctx.beginPath();for(let d=0;d<=W.end;d+=8)ctx.lineTo(mx(W.piste(i,d)),my(d));
    ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#e2f2ff99';ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle=W.runs[i].color;ctx.lineWidth=6.5;ctx.stroke()
  }
  ctx.fillStyle='#fff9';ctx.fillRect(61,365,148,3);
  function updateHud(){
    $('clock').textContent=displayTime(s.timer);
    $('kmh').textContent=Math.round(s.speed*3.6);$('needle').style.strokeDasharray=(s.speed*3.51)+' 140';
    $('alt').textContent=metric(W.summit+s.y);$('remain').textContent=metric(W.end-s.d)+' restants';
    $('runName').textContent=s.on?W.runs[s.i].name:'Hors-piste';
    $('runNo').textContent=s.on?s.i+1:'↯';
    $('runNo').style.setProperty('--piste',s.on?W.runs[s.i].color:'#f55421');
    $('surface').textContent=s.on?'Neige damée':'Poudreuse';
    if(s.on&&lastTrack!==s.i){lastTrack=s.i;notify(W.runs[s.i].name)}
    if(s.crash)notify('Chute !',.25);
    else if(s.air)notify('Saut · '+metric(s.jump),.7);
    $('notice').classList.toggle('active',infoTime>time);
    $('keys').style.opacity=s.timer>7?'0':'1';
    map.clearRect(0,0,270,390);map.drawImage(lines,0,0);map.save();map.translate(mx(s.x),my(s.d));map.rotate(-s.angle);
    map.shadowColor='#18283c';map.shadowBlur=6;map.fillStyle='white';map.strokeStyle='white';map.lineWidth=5;
    map.beginPath();map.moveTo(0,19);map.lineTo(-13,-12);map.lineTo(0,-8);map.lineTo(13,-12);map.closePath();map.stroke();map.fillStyle='#ff632b';map.fill();map.restore()
  }
  function pauseIfPlaying(){if(mode==='run')modal('pause');resetInputs()}
  window.addEventListener('blur',pauseIfPlaying);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfPlaying();previous=0});
  window.addEventListener('resize',()=>{view?.resize();lastDraw=0});
  function fallback(){
    const c=$('scene'),next=c.cloneNode(false);c.replaceWith(next);view=softwareView(next,panorama,pine)
  }
  let accumulator=0;
  function tick(now){
    const raw=previous?(now-previous)/1000:0,dt=Math.min(.09,raw);previous=now;
    const playing=mode==='run',menu=mode==='menu'||mode==='help';
    if(playing||menu)time+=dt;
    if(playing){
      readInput();accumulator+=dt;
      while(accumulator>=1/120){W.step(s,input,1/120);accumulator-=1/120}
      if(s.d>=W.end)modal('finish');
      updateHud();sound();
      if(raw>0&&raw<.24){frames++;slow+=raw}
      if(frames>=65){if(slow/frames>.039)view.optimise();frames=slow=0}
    }
    if(playing||!lastDraw||menu&&now-lastDraw>(view.software?70:32)){
      try{view.draw(s,dt,time,menu,cam)}catch(e){console.warn(e);fallback();view.draw(s,dt,time,menu,cam)}
      lastDraw=now;
      if(!ready){$('loading').hidden=true;ready=true}
    }
    requestAnimationFrame(tick)
  }
  async function load(){
    panorama.src='ski/panorama.webp';
    pine.src='ski/sapin.webp';
    await Promise.allSettled([panorama.decode(),pine.decode()]);
    try{
      const ctx=$('scene').getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
      if(!ctx||!panorama.naturalWidth||!pine.naturalWidth)fallback();
      else view=alpineView($('scene'),panorama,pine,fallback)
    }
    catch(e){console.warn(e);fallback()}
    requestAnimationFrame(tick)
  }
  load()
})();
