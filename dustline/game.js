'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const {sites,home,clamp,drive,carAt,rescue}=Sierra;
  const panel=$('panel'), directions={ArrowUp:'gas',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',
    z:'gas',w:'gas',q:'left',a:'left',s:'back',d:'right',' ':'hand'};
  const {mountain,name}=Sierra;
  const savedKey=mountain?'mjeux.dustline.cimes.v1':'mjeux.dustline.v1';
  document.body.classList.toggle('winter',mountain);
  $(mountain?'peaks':'desert').setAttribute('aria-current','page');
  $('landName').textContent=name;
  document.title='Dustline 4×4 · '+name+' | Mjeux';
  $('chart').setAttribute('aria-label','Carte · '+name);
  $('scene').setAttribute('aria-label','Conduite du 4×4 · '+name);
  let saved={};
  try {saved=JSON.parse(localStorage.getItem(savedKey))||{}}catch{}
  const found=new Set(sites.filter(p=>Array.isArray(saved.found)&&saved.found.includes(p.id)).map(p=>p.id));
  let best=Number(saved.best)||0;
  let playing=false,mode='menu',page='',from='',keys={},controls=new Set(),busy=false;
  let car=carAt(),map,view,cam=0,orbit=0,drag=null,goal=null,previous=0;
  let race=0,elapsed=0,moving=false,toastTimer,carry=0,frame=0,lastFinish=0;
  const distance=p=>Math.hypot(p.x-car.x,p.z-car.z);
  const nearest=()=>sites.filter(p=>!found.has(p.id)).sort((a,b)=>distance(a)-distance(b))[0]||null;
  const meters=d=>d>=1000?(d/1000).toFixed(2).replace('.',',')+' km':Math.round(d)+' m';
  function time(t){
    const digits=n=>String(Math.floor(n)).padStart(2,'0');
    return digits(t/60)+':'+digits(t%60)+'.'+digits(t*100%100);
  }
  function save(){
    try {localStorage.setItem(savedKey,JSON.stringify({found:[...found],best}))}catch{}
    $('completion').textContent=found.size+' / 8 sites découverts';
  }
  function toast(msg){
    $('toast').textContent=msg;$('toast').className='show';
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').className='',2600);
  }
  function release(){
    keys={};controls.clear();drag=null;
    document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
  }
  function makeView(){
    map=maps();
    const canvas=$('scene');
    const gl=window.THREE && (canvas.getContext('webgl2',{antialias:true,alpha:false})||canvas.getContext('webgl',{antialias:true,alpha:false}));
    if(gl){
      try {view=canyon(canvas,gl)}
      catch(e){console.error(e);canvas.replaceWith(canvas.cloneNode())}
    }
    if(!view)view=map.overhead($('scene'));
    const scene=$('scene');
    scene.onpointerdown=e=>{
      if(!playing||cam===2)return;
      drag={x:e.clientX,angle:orbit,id:e.pointerId};
      scene.setPointerCapture(e.pointerId);
    };
    scene.onpointermove=e=>{if(drag?.id===e.pointerId)orbit=drag.angle-(e.clientX-drag.x)*.009};
    scene.onlostpointercapture=()=>{drag=null};
  }
  function start(next){
    if(busy)return;
    busy=true;playing=false;release();page='';panel.close();
    $('loading').hidden=false;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{
        if(!view)makeView();
        mode=next;race=elapsed=carry=orbit=0;moving=false;
        car=carAt();goal=mode==='raid'?sites[0]:nearest();
        view.reset();view.resize();
        $('menu').hidden=true;$('hud').hidden=$('scene').hidden=false;
        $('toast').className='';$('tips').hidden=false;
        previous=performance.now();playing=true;refresh(true);
        view.draw(car,cam,goal,0,orbit);
        if(!view.three)toast('Vue de dessus · WebGL indisponible');
        else if(mode==='raid')toast('Relie les 8 sites dans l’ordre');
        else if(mountain)toast('Pour franchir les troncs, active 4L');
        else if(!goal)toast('Tous les sites ont été découverts !');
      }catch(e){console.error(e);menu();$('completion').textContent='Chargement impossible. Actualise la page.'}
      finally{busy=false;$('loading').hidden=true}
    }));
  }
  function menu(){
    mode='menu';page='';playing=false;panel.close();release();save();
    $('menu').hidden=false;$('hud').hidden=$('scene').hidden=true;
  }
  function open(type,back=''){
    playing=false;release();page=type;from=back;
    const finish=type==='finish',pause=type==='pause',atlas=type==='map';
    $('pauseMenu').hidden=!pause;$('atlas').hidden=!atlas;$('instructions').hidden=type!=='help';$('result').hidden=!finish;
    $('heading').textContent={map:name,help:'Commandes',pause:'Pause',finish:'Raid terminé'}[type];
    panel.classList.toggle('wide',atlas);
    $('again').hidden=!(pause&&mode==='raid');
    $('leave').hidden=!(pause||finish);
    $('resume').textContent=finish?'Rejouer le raid':mode==='menu'||back?'Retour':'Reprendre';
    $('dismiss').hidden=finish;
    $('progress').textContent=mode==='raid'?race+' / 8 sites   ·   '+time(elapsed)+(best?'   ·   Record '+time(best):''):found.size+' / 8 sites découverts   ·   '+meters(car.travel)+' parcourus';
    if(atlas)displayMap();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;$('resume').focus({preventScroll:true});
  }
  function close(){
    if(page==='finish')return menu();
    if(from)return open(from);
    page='';panel.close();release();previous=performance.now();playing=mode!=='menu';
  }
  function displayMap(){
    const free=mode==='free';
    $('mapInfo').textContent=free?'Choisis un site ou touche la carte pour poser un repère.':'Parcours imposé · La flèche indique le prochain site.';
    $('siteList').replaceChildren();
    for(const p of sites){
      const b=document.createElement('button');
      b.textContent=(p.id+1)+'. '+p.name;
      const span=document.createElement('span');
      span.textContent=(free?found.has(p.id):p.id<race)?'✓':meters(distance(p));
      b.append(span);b.disabled=!free;b.classList.toggle('active',p.id===goal?.id);
      b.onclick=()=>choose(p);$('siteList').append(b);
    }
    $('chart').style.cursor=free?'crosshair':'default';
    map.paint($('chart'),car,goal,mode==='raid'?new Set(sites.slice(0,race).map(p=>p.id)):found,true);
  }
  function choose(p){
    goal=p;from='';close();refresh(true);toast('Cap sur '+p.name);
  }
  $('chart').onclick=e=>{
    if(mode!=='free')return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=clamp(((e.clientX-r.left)/r.width-.5)*1536,-730,730),z=clamp(((e.clientY-r.top)/r.height-.5)*1536,-730,730);
    const pin=sites.find(p=>Math.hypot(x-p.x,z-p.z)<49);
    if(pin)return choose(pin);
    if(Sierra.nearby(x,z).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+2)){
      $('mapInfo').textContent='Ce point est sur un obstacle. Choisis un endroit dégagé.';return;
    }
    choose({x,z,id:-1,name:'Repère libre'});
  };
  function checkpoint(){
    if(mode==='raid'){
      if(!moving||distance(goal)>12)return;
      found.add(race);race++;
      if(race===8){
        lastFinish=elapsed;
        const record=!best||elapsed<best;
        if(record)best=elapsed;
        $('finalTime').textContent=time(lastFinish);
        $('record').textContent=record?'Nouveau record personnel !':'Meilleur temps · '+time(best);
        save();open('finish');return;
      }
      save();toast(goal.name+'  ·  '+race+' / 8');goal=sites[race];
    }else{
      let message='';
      for(const p of sites){
        if(!found.has(p.id)&&distance(p)<12){
          found.add(p.id);save();
          message=found.size===8?'Exploration terminée à 100 % !':p.name+'  ·  '+found.size+' / 8';
        }
      }
      if(goal && distance(goal)<12){
        if(!message)message='Destination atteinte';
        goal=nearest();
      }
      if(message)toast(message);
    }
  }
  function refresh(force){
    const v=Math.abs(car.speed)*3.6;
    $('mode').textContent=mode==='raid'?'Raid · '+race+' / 8':'Exploration libre';
    $('score').textContent=mode==='raid'?time(elapsed):found.size+' / 8 sites';
    $('speed').textContent=Math.round(v);
    $('gear').textContent=v<.9?'N':car.speed<0?'R':Math.min(5,1+Math.floor(v/28));
    $('bar').style.width=Math.min(100,v/1.49)+'%';
    $('surface').textContent=car.air?'En vol':car.log?'Appui · '+car.log+(car.log===1?' roue':' roues'):car.water?'Gué · '+Math.round(car.depth*100)+' cm':car.road?(mountain?'Terre':'Piste'):mountain?'Neige':'Sable';
    const health=Math.round(100-car.damage);
    $('condition').textContent=health+' %';
    $('fix').classList.toggle('hurt',health<95);$('fix').classList.toggle('critical',health<=35);
    $('range').setAttribute('aria-pressed',String(car.low));
    $('hud').classList.toggle('shock',car.hit>.16);
    $('destination').textContent=goal?goal.name:name;
    $('distance').textContent=goal?meters(distance(goal)):'Ouvrir la carte';
    const a=goal?Math.atan2(goal.x-car.x,car.z-goal.z):0;
    $('needle').style.transform='rotate('+(a-(view.three?car.yaw+orbit:0))+'rad)';
    $('tips').hidden=car.travel>55;
    if(force||frame%4===0)map.paint($('radar'),car,goal,mode==='raid'?new Set(sites.slice(0,race).map(p=>p.id)):found);
  }
  function toggleRange(){
    if(!playing)return;
    car.low=!car.low;
    toast(car.low?'4L · Gamme courte':'4H · Gamme longue');
  }
  function fix(){
    if(!playing)return;
    if(!car.damage)return toast('4×4 en bon état');
    if(!Sierra.repair(car))return toast('Arrête le 4×4 pour réparer');
    if(mode==='raid')elapsed+=12;
    toast(mode==='raid'?'Réparé · +12 s':'4×4 réparé');
  }
  function recover(){
    if(!playing)return;
    const travel=car.travel;
    car=rescue(car);car.travel=travel;orbit=0;view.reset();
    if(mode==='raid'){elapsed+=5;toast('Retour sur piste · +5 s')}else toast('Retour sur piste');
  }
  function camera(){
    if(!playing)return;
    cam=(cam+1)%(view.three?3:2);orbit=0;view.reset();
    toast((view.three?['Poursuite','Vue large','Vue capot']:['Vue proche','Vue large'])[cam]);
  }
  function loop(now){
    requestAnimationFrame(loop);
    if(!playing)return;
    const dt=clamp((now-previous)/1000,0,.1);previous=now;frame++;
    if(keys.gas||keys.back)moving=true;
    if(!drag)orbit*=Math.exp(-dt*5);
    const hits=car.crashes;
    carry+=dt;
    while(carry>=1/120 && playing){
      if(mode==='raid'&&moving)elapsed+=1/120;
      drive(car,keys,1/120);checkpoint();carry-=1/120;
    }
    if(!playing)return;
    if(car.crashes>hits)toast('Choc · État du 4×4 à '+Math.round(100-car.damage)+' %');
    view.draw(car,cam,goal,dt,orbit);refresh(false);
  }
  function pause(){if(playing)open('pause')}
  function key(e){
    const k=e.key.length===1?e.key.toLowerCase():e.key;
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const down=e.type==='keydown';
    if(directions[k]&&playing){
      e.preventDefault();
      if(down)controls.add(k);else controls.delete(k);
      keys[directions[k]]=[...controls].some(code=>directions[code]===directions[k]);return;
    }
    if(!down||e.repeat)return;
    if(panel.open){
      if(k==='m'&&page==='map')close();
      return;
    }
    if(!playing){
      if(k==='Enter'&&mode==='menu'&&document.activeElement===document.body)start('free');
      return;
    }
    if(k==='Escape'){e.preventDefault();pause()}
    if(k==='r')recover();
    if(k==='t')fix();
    if(k==='e')toggleRange();
    if(k==='v')camera();
    if(k==='m')open('map');
  }
  $('free').onclick=()=>start('free');$('race').onclick=$('again').onclick=()=>start('raid');
  $('help').onclick=()=>open('help');$('how').onclick=()=>open('help','pause');
  $('fix').onclick=fix;$('range').onclick=toggleRange;
  $('recover').onclick=recover;$('camera').onclick=camera;$('stop').onclick=pause;
  $('mini').onclick=$('direction').onclick=()=>open('map');$('showMap').onclick=()=>open('map','pause');
  $('resume').onclick=()=>page==='finish'?start('raid'):close();
  $('dismiss').onclick=close;$('leave').onclick=menu;
  panel.oncancel=e=>{e.preventDefault();close()};
  for(const b of document.querySelectorAll('.fullscreen')){
    b.hidden=!document.fullscreenEnabled;
    b.onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch{b.hidden=true}
    };
  }
  for(const b of document.querySelectorAll('[data-key]')){
    const name=b.dataset.key;
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);keys[name]=true;b.classList.add('down');
    };
    b.onpointercancel=b.onlostpointercapture=b.onpointerup=()=>{keys[name]=false;b.classList.remove('down')};
    b.oncontextmenu=e=>e.preventDefault();
  }
  addEventListener('keydown',key);addEventListener('keyup',key);
  addEventListener('resize',()=>view?.resize());
  addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  save();requestAnimationFrame(loop);
})();
