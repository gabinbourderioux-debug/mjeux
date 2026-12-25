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
  const {climbs,bowls}=Sierra;
  let camp=saved.camp||null,trip=null,snowMap=false;
  const focus=()=>trip?.person||car;
  const distance=p=>Math.hypot(p.x-focus().x,p.z-focus().z);
  const parked=()=>({id:50,name:'4×4',x:car.x,z:car.z});
  const nearest=()=>sites.filter(p=>!found.has(p.id)).sort((a,b)=>distance(a)-distance(b))[0]||null;
  const meters=d=>d>=1000?(d/1000).toFixed(2).replace('.',',')+' km':Math.round(d)+' m';
  function time(t){
    const digits=n=>String(Math.floor(n)).padStart(2,'0');
    return digits(t/60)+':'+digits(t%60)+'.'+digits(t*100%100);
  }
  function save(){
    try {localStorage.setItem(savedKey,JSON.stringify({found:[...found],best,camp}))}catch{}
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
        car=carAt();trip=mode==='free'?outing(car,camp):null;
        if(trip)camp=trip.camp;
        if(trip&&trip.dist(car,camp)<4){
          // Keep the starting pad clear if a tent was left here on a previous trip.
          car=trip.car=carAt({x:home.x,z:home.z-8});
        }
        snowMap=!!trip&&mountain;cam=0;
        goal=mode==='raid'?sites[0]:nearest();
        view.reset();view.resize();
        $('menu').hidden=true;$('hud').hidden=$('scene').hidden=false;
        $('toast').className='';$('tips').hidden=false;
        previous=performance.now();playing=true;refresh(true);
        view.draw(car,cam,goal,0,orbit,trip);
        if(!view.three)toast('Vue de dessus · WebGL indisponible');
        else if(mode==='raid')toast('Relie les 8 sites dans l’ordre');
        else if(mountain)toast('Hors-piste · Montées rocheuses et poudreuse');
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
    $('progress').textContent=mode==='raid'?race+' / 8 sites   ·   '+time(elapsed)+(best?'   ·   Record '+time(best):''):found.size+' / 8 sites découverts   ·   '+meters(car.travel+(trip?.metres||0))+' parcourus';
    if(atlas)displayMap();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;$('resume').focus({preventScroll:true});
  }
  function close(){
    if(page==='finish')return menu();
    if(from)return open(from);
    page='';panel.close();release();previous=performance.now();playing=mode!=='menu';
  }
  function jumpTo(p){
    if(!trip||trip.person)return;
    const dest=p.entry?{x:p.entry[0],z:p.entry[1]}:p;
    if(trip.dist(camp,dest)<4)return $('mapInfo').textContent='La tente occupe ce départ. Range-la avant de repartir.';
    const {damage,dents,travel,dirt,crashes}=car;
    car=trip.car=Object.assign(carAt(dest,p.yaw||0),{damage,dents,travel,dirt,crashes,low:true});
    orbit=0;view.reset();choose(p.end||p);
    toast(p.name+(p.end?' · Suis les balises orange en 4L':' · Poudreuse'));
  }
  function displayMap(){
    const free=mode==='free',off=free&&mountain&&snowMap;
    $('mapTabs').hidden=!(free&&mountain);
    $('sitesTab').setAttribute('aria-pressed',String(!off));$('snowTab').setAttribute('aria-pressed',String(off));
    $('mapInfo').textContent=!free?'Parcours imposé · La flèche indique le prochain site.':
      off?(trip.person?'Choisis un itinéraire pour le suivre.':'Choisis un nom pour le GPS, ou Départ pour t’y rendre en 4L.'):'Choisis un site ou touche la carte pour poser un repère.';
    const list=$('siteList');
    list.replaceChildren();list.classList.toggle('snowList',off);
    const pins=off?[...climbs,...bowls]:sites.slice();
    if(trip?.person)pins.push(parked());
    if(trip?.camp)pins.push(trip.camp);
    for(const p of pins){
      const b=document.createElement('button');
      b.textContent=(p.id<8?p.id+1+'. ':'')+p.name;
      const span=document.createElement('span');
      span.textContent=p.id<8&&(free?found.has(p.id):p.id<race)?'✓':meters(distance(p));
      b.append(span);b.disabled=!free;b.classList.toggle('active',p.id===goal?.id||!!p.end&&goal?.id===p.end.id);
      b.onclick=()=>choose(p);
      if(p.end||p.entry){
        const row=document.createElement('div');row.className='routeRow';
        span.textContent=p.end?'Rochers · +'+(p.top-p.bottom)+' m sur '+p.length+' m':'Poudreuse · '+meters(distance(p));
        row.append(b);list.append(row);
        if(!trip.person){
          const jump=document.createElement('button');jump.className='jump';jump.textContent='Départ ↗';
          jump.setAttribute('aria-label','Départ · '+p.name);
          jump.onclick=()=>jumpTo(p);row.append(jump);
        }
      }else list.append(b);
    }
    $('chart').style.cursor=free?'crosshair':'default';
    map.paint($('chart'),focus(),goal,mode==='raid'?new Set(sites.slice(0,race).map(p=>p.id)):found,true,trip);
  }
  $('snowTab').onclick=()=>{snowMap=true;displayMap()};
  $('sitesTab').onclick=()=>{snowMap=false;displayMap()};
  $('terrain').onclick=()=>{snowMap=true;open('map')};
  function choose(p){
    goal=p;from='';close();refresh(true);toast('Cap sur '+p.name);
  }
  $('chart').onclick=e=>{
    if(mode!=='free')return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=clamp(((e.clientX-r.left)/r.width-.5)*1536,-730,730),z=clamp(((e.clientY-r.top)/r.height-.5)*1536,-730,730);
    const pins=[...sites,...climbs,...bowls,...climbs.map(c=>c.end)];
    if(trip.camp)pins.push(trip.camp);
    if(trip.person)pins.push(parked());
    const gap=p=>Math.hypot(x-p.x,z-p.z);
    const pin=pins.sort((a,b)=>gap(a)-gap(b)).find(p=>gap(p)<49);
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
      if(goal&&distance(goal)<(goal.id>=50?4:goal.id>=10?6:12)){
        if(goal.end){message=goal.name+' · Vise le sommet';goal=goal.end}
        else{
          if(!message)message=goal.id===30||goal.id===31?'Sommet atteint !':goal.name+' · Arrivée';
          goal=nearest();
        }
      }
      if(message)toast(message);
    }
  }
  function action(k){
    if(!trip||!playing)return;
    const before=trip.person;
    let message='';
    if(k==='f')message=trip.enterExit();
    if(!before&&k!=='f')return;
    if(k==='c'){
      message=trip.pitchCamp();
      camp=trip.camp;save();
      if(!camp&&goal?.id===51)goal=nearest();
    }
    if(k==='k'){
      message=trip.ski();
      if(before.skis&&mountain&&(!goal||goal.id>=0&&goal.id<8))
        goal=bowls.slice().sort((a,b)=>distance(a)-distance(b))[0];
    }
    if(k==='e')message=trip.switchSkins();
    if(k==='r'||k==='b')message=trip.returnTo(k==='r'?car:trip.camp);
    if(before!==trip.person){
      orbit=0;cam=0;view.reset();release();
      if(!trip.person&&goal?.id===50)goal=nearest();
    }
    if(message){
      if(matchMedia('(pointer:coarse)').matches)message=message
        .replace('C · Installer le bivouac','Touche Bivouac pour camper')
        .replace('K pour chausser','Touche Chausser')
        .replace('E pour descendre','Touche Descendre pour glisser')
        .replace('Espace pour freiner','Maintiens ↓ pour freiner')
        .replace('F pour monter','Touche Monter')
        .replace('Retour au 4×4 · Touche Monter','Retour au 4×4');
      toast(message);
    }
    refresh(true);
  }
  function outingHud(p){
    $('outing').hidden=!trip;
    $('systems').hidden=!!p;
    const recovery=p?'Retour au 4×4':'Retour sur piste';
    if($('recover').getAttribute('aria-label')!==recovery){
      $('recover').title=recovery+' (R)';$('recover').setAttribute('aria-label',recovery);
    }
    if(!trip)return;
    const near=trip.dist(p,car)<=5.2,far=trip.dist(p,camp)>7;
    function control(id,show,label,key){
      const b=$(id);b.hidden=!show;
      if(!show)return;
      const span=b.querySelector('span'),badge=b.querySelector('kbd');
      if(span.textContent!==label)span.textContent=label;
      if(badge.textContent!==key)badge.textContent=key;
    }
    control('exitCar',true,!p?'Sortir':near?'Monter':'4×4',!p||near?'F':'R');
    control('camp',p&&(!p.skis||far),camp?far?'Retour camp':'Ranger':'Bivouac',camp&&far?'B':'C');
    control('ski',p&&mountain&&(p.kit||!far),p?.skis?'Déchausser':'Chausser','K');
    control('skins',p?.skis,p?.skins?'Descendre':'Peaux','E');
    $('terrain').hidden=!!p||!mountain;
  }
  function refresh(force){
    const who=focus(),p=trip?.person,v=Math.abs(who.speed)*3.6;
    if(force||frame%4===0)outingHud(p);
    $('mode').textContent=mode==='raid'?'Raid · '+race+' / 8':p?p.skis?p.skins?'Ski · Montée':'Ski · Descente':'À pied':'Exploration libre';
    $('score').textContent=mode==='raid'?time(elapsed):p?p.kit?'D+ '+Math.floor(trip.ascent)+' m':meters(trip.metres):found.size+' / 8 sites';
    $('speed').textContent=Math.round(v);
    $('gear').textContent=p?p.skis?p.skins?'↑':'↓':'·':v<.9?'N':car.speed<0?'R':Math.min(5,1+Math.floor(v/28));
    $('bar').style.width=Math.min(100,v/(p?p.skis&&!p.skins?.86:.15:1.49))+'%';
    $('surface').textContent=who.powder>.12?'Poudreuse · '+Math.round(who.powder*100)+' cm':
      !p&&car.air?'En vol':!p&&car.log?'Appui · '+car.log+(car.log===1?' roue':' roues'):
      !p&&car.water?'Gué · '+Math.round(car.depth*100)+' cm':Sierra.climbAt(who.x,who.z)?'Pierrier':who.road?(mountain?'Terre':'Piste'):mountain?'Neige':'Sable';
    const health=Math.round(100-car.damage);
    $('condition').textContent=health+' %';
    $('fix').classList.toggle('hurt',health<95);$('fix').classList.toggle('critical',health<=35);
    $('range').setAttribute('aria-pressed',String(car.low));
    $('hud').classList.toggle('shock',car.hit>.16);
    $('destination').textContent=goal?goal.name:name;
    $('distance').textContent=goal?meters(distance(goal)):'Ouvrir la carte';
    const a=goal?Math.atan2(goal.x-who.x,who.z-goal.z):0;
    $('needle').style.transform='rotate('+(a-(view.three?who.yaw+orbit:0))+'rad)';
    $('tips').hidden=!!p||car.travel>55;
    if(force||frame%4===0)map.paint($('radar'),who,goal,mode==='raid'?new Set(sites.slice(0,race).map(p=>p.id)):found,false,trip);
  }
  function toggleRange(){
    if(!playing)return;
    if(trip?.person)return action('e');
    car.low=!car.low;
    toast(car.low?'4L · Gamme courte':'4H · Gamme longue');
  }
  function fix(){
    if(!playing)return;
    if(trip?.person)return;
    if(!car.damage)return toast('4×4 en bon état');
    if(!Sierra.repair(car))return toast('Arrête le 4×4 pour réparer');
    if(mode==='raid')elapsed+=12;
    toast(mode==='raid'?'Réparé · +12 s':'4×4 réparé');
  }
  function recover(){
    if(!playing)return;
    if(trip?.person)return action('r');
    const travel=car.travel;
    car=rescue(car,trip?.camp);if(trip)trip.car=car;car.travel=travel;orbit=0;view.reset();
    if(mode==='raid'){elapsed+=5;toast('Retour sur piste · +5 s')}else toast('Retour sur piste');
  }
  function camera(){
    if(!playing)return;
    cam=(cam+1)%(view.three&&!trip?.person?3:2);orbit=0;view.reset();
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
      if(trip?.person)trip.step(keys,1/120);else drive(car,keys,1/120,trip?.camp);
      checkpoint();carry-=1/120;
    }
    if(!playing)return;
    if(car.crashes>hits)toast('Choc · État du 4×4 à '+Math.round(100-car.damage)+' %');
    view.draw(car,cam,goal,dt,orbit,trip);refresh(false);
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
    if(['f','c','k','b'].includes(k))action(k);
    if(k==='r')recover();
    if(k==='t')fix();
    if(k==='e')toggleRange();
    if(k==='v')camera();
    if(k==='m'){snowMap=!!trip&&mountain&&!trip.person;open('map')}
  }
  $('free').onclick=()=>start('free');$('race').onclick=$('again').onclick=()=>start('raid');
  $('help').onclick=()=>open('help');$('how').onclick=()=>open('help','pause');
  for(const b of document.querySelectorAll('#outing button:not(#terrain)'))
    b.onclick=()=>action(b.querySelector('kbd').textContent.toLowerCase());
  $('fix').onclick=fix;$('range').onclick=toggleRange;
  $('recover').onclick=recover;$('camera').onclick=camera;$('stop').onclick=pause;
  $('mini').onclick=$('direction').onclick=()=>{snowMap=false;open('map')};$('showMap').onclick=()=>open('map','pause');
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
