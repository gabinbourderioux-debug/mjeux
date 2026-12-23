'use strict';
// A single schematic resort map. Only the palette and the sport's routes change.
function mountainMap({winter, runs, onChoose, launch}) {
  const get=id=>document.getElementById(id);
  const target=get('mountain');
  const palette=winter
    ? ['#669fd0','#ffe3b5','#a5bedd','#f7fcff','#aec9e1','#dcecf9','#f6fbff','#c5def3','#8eb1d2','#89b1d0','#4486a3','#21556b','#113a56','#f7fdff','#9cbfdf','#d6ebfb']
    : ['#329ed3','#ffe8ab','#81b3b0','#fffaec','#a8b7b1','#d8cc99','#d0db73','#79bf75','#42886b','#428061','#1e7158','#095447','#103e39','#b24b2d','#78352b','#39bfca'];
  const [sky,haze,far,snow,rock,top,light,turf,shade,grove,fir,pine,deep,roof,roofShade,lake]=palette;
  let seed=3411;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const path=(d,fill,opacity=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+opacity+'"/>';
  const use=(id,x,y,s=1)=>'<use href="#'+id+'" transform="translate('+Math.round(x)+' '+Math.round(y)+') scale('+s.toFixed(2)+')"/>';
  const gradient=(id,a,b)=>'<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  let art='<defs>'+gradient('air',sky,haze)+gradient('slope',top,turf)+gradient('pasture',light,turf)+gradient('water',lake,winter?'#88badb':'#087b98')+`
    <g id="spruce">
      <path d="M-1 0 L11 2 L2 -2Z" fill="#133954" opacity=".22"/>
      <path d="M0 -21 L-4 -11 L-2 -12 L-6 -5 L-3 -6 L-7 0 L7 0 L3 -6 L6 -5 L2 -12 L4 -11Z" fill="${pine}"/>
      <path d="M0 -21 L-4 -11 L-2 -12 L-6 -5 L-3 -6 L-7 0 L0 -2Z" fill="${winter?snow:fir}"/>
      <path d="M0 -19 L4 -11 L1 -13 L5 -6 L1 -8 L6 -1 L0 -3Z" fill="${winter?'#a1c9e3':deep}"/>
    </g>
    <g id="hut">
      <path d="M-17 0 L7 5 L30 -1 L4 -8Z" opacity=".23" fill="#152839"/>
      <path d="M-14 0 V-12 L-5 -19 L5 -11 V1Z" fill="#ffdfaa"/>
      <path d="M5 1 V-12 L17 -14 V-2Z" fill="#6a4130"/>
      <path d="M-18 -10 L-6 -23 L9 -24 L21 -13 L5 -11 L-6 -19 L-14 -10Z" fill="${roofShade}"/>
      <path d="M-6 -23 L9 -24 L21 -14 L5 -12Z" fill="${roof}"/>
      <path d="M-7 0 V-8 H-3 V0 M-12 -6 V-9 H-9 V-6 M0 -6 V-9 H3 V-6" fill="#3b3631"/>
      <path d="M8 -5 V-9 H11 V-5 M13 -6 V-10 H16 V-6" fill="#ffba58"/>
    </g>
    <g id="chair">
      <path d="M0 0 V7 L-5 10 V18 H5 V10 L0 7" fill="none" stroke="#1b3646" stroke-width="1.8"/>
      <path d="M-6 13 H6 V17 H-6Z" fill="#f25727"/>
    </g>
    <g id="mast" stroke="#283d44" stroke-width="3">
      <path d="M0 25 V0 M-12 0 H12 M-7 0 L0 9 L7 0" fill="none"/>
    </g>
  </defs>`;
  art+=path('M0 0H1000V650H0Z','url(#air)');
  art+='<g transform="translate(825 82)"><g id="daylight"><circle r="44" fill="#fff5c3"/><circle r="52" fill="none" stroke="#fff9cd" stroke-width="4" opacity=".45"/></g></g>';
  for(const [x,y,k] of [[45,78,1],[696,58,.68],[871,100,.9],[245,119,.7]]){
    art+='<g transform="translate('+x+' '+y+') scale('+k+')">'+path('M-65 0 Q-44 -9 -27 -7 Q-15 -28 6 -14 Q34 -44 58 -12 Q85 -15 135 0Z','#ffffff',.69)+'</g>';
  }
  // Jagged silhouettes in the distance.
  for(let j=0;j<2;j++){
    let d='M0 360';
    for(let i=0;i<103;i++)d+=' L'+(10*i)+' '+Math.round(142+j*38+28*Math.cos(i*.29+j)+random()*27);
    art+=path(d+'V360Z',j?far:snow,.88);
  }
  // The ridges, rock faces and glacial bowl occupy the same coordinates in both seasons.
  art+=path('M0 133L68 178 140 86 167 105 182 94 222 153 240 147 267 185 346 116 375 129 449 65 473 75 510 27 554 86 569 74 648 148 670 125 692 152 728 135 773 195 850 127 870 134 915 98 970 173 1000 155 V640H0Z','url(#slope)');
  art+=path('M0 133L68 178 140 86 167 105 182 94 222 153 240 147 267 185 346 116 375 129 449 65 473 75 510 27 554 86 569 74 648 148 670 125 692 152 728 135 773 195 850 127 870 134 915 98 970 173 1000 155V280L916 213 886 221 865 169 795 215 732 183 718 206 671 163 626 191 562 121 537 133 505 96 451 134 429 122 345 198 338 170 239 223 160 143 122 186 53 239 0 202Z',rock);
  for(const [x,y,w,h] of [[140,86,91,121],[182,94,58,87],[346,116,77,73],[449,65,57,81],[510,27,84,108],[569,74,68,82],[670,125,44,55],[728,135,58,64],[915,98,78,116]]){
    art+='<g transform="translate('+x+' '+y+') scale('+(w/100)+' '+(h/100)+')">';
    art+=path('M0 0L-100 100 -46 78 -33 81 -29 56 -4 42 21 68 19 41 74 85Z',snow);
    art+=path('M0 0L88 99 40 77 17 61 24 83 -7 33Z',winter?'#759ac0':'#526a76');
    art+=path('M0 0 L38 43 23 37 35 58 8 24 2 38 -8 19 -29 43Z',snow);
    art+=path('M-78 93L-25 46 -49 80 -46 69Z M-28 92 L-9 49 -6 66Z M36 67 L60 83 92 111Z',winter?'#91b0cd':'#7d8b8b');
    art+='</g>';
  }
  art+=path('M0 215 Q91 267 216 218 T474 138 Q556 122 650 194 T1000 210 V640H0Z','url(#pasture)');
  art+=path('M0 239Q189 290 349 183L297 227 378 218Q238 247 165 354L0 404Z M535 141Q587 224 735 243L637 239Q774 313 965 297L1000 435Q753 365 611 254Z M427 151Q368 238 419 286T350 481L323 530Q470 442 445 348T427 151Z',shade,.54);
  art+=path('M0 359 Q99 329 155 284 Q128 385 305 365 Q208 444 275 519 L0 619Z M1000 297 Q920 322 874 280 Q918 391 742 454 L743 511 L1000 592Z',grove,.62);
  art+=path('M0 582Q143 489 260 516T542 549Q741 492 1000 552V640H0Z',light,.85);
  for(let n=0;n<36;n++){
    const x=random()*1000,y=200+random()*347;
    art+=path('M'+x+' '+y+'q-31 13 -92 17q56 -7 92 -17',snow,.4);
  }
  // Pine stands and their shadows use a fixed seed so clearings never move.
  const woods=[[28,301,88,112],[110,232,64,30],[202,278,41,34],[247,380,58,64],[63,466,88,86],[344,324,40,47],[366,453,54,49],[465,338,28,69],[592,310,55,61],[694,338,36,77],[789,256,50,43],[932,290,92,95],[936,423,97,77],[708,474,72,48],[564,478,21,48],[280,517,57,21],[796,510,37,42],[915,593,113,48],[48,610,105,54]];
  const trees=[];
  for(const [x,y,w,h] of woods){
    for(let i=0;i<w*h/68;i++){
      const angle=random()*6.283,r=Math.sqrt(random());
      const a=x+w*r*Math.cos(angle),b=y+h*r*Math.sin(angle);
      trees.push([a,b,(.33+random()*.86)*(.48+b/690)]);
    }
  }
  trees.sort((a,b)=>a[1]-b[1]).forEach(t=>{art+=use('spruce',...t)});
  art+=path('M0 609Q80 601 129 553T238 575Q286 619 404 608T696 580L804 600Q708 596 634 616L594 640H0Z','url(#water)');
  art+=path('M95 600h96l-28 3z M132 579h57l-14 2z M217 623h177l-106 4z M490 615h68l-22 2z',snow,.75);
  art+=path('M218 640Q397 555 557 583T1020 541L1020 553Q777 621 547 591T260 640Z',winter?'#b4cde1':'#d6b87f');
  for(const t of [[304,580,.76],[333,569,1.05],[368,588,.95],[423,591,.8],[534,575,1.16],[575,559,.84],[603,571,1.21],[644,568,.8],[674,578,1.04],[732,595,.7],[776,582,1.19],[817,573,.9],[336,602,1.08],[447,153,.68],[498,145,.95],[535,160,.8],[745,326,.76],[192,343,.81]])art+=use('hut',...t);
  for(const t of [[248,600,1.5],[298,616,1.74],[383,603,1.36],[403,594,.87],[572,587,1.13],[714,596,1.1],[860,603,1.7],[886,613,1.9]])art+=use('spruce',...t);
  // Télésiège des Crêtes.
  art+='<path d="M493 143L504 545 M513 143L524 545" stroke="#1a3445" stroke-width="1.4" fill="none"/>';
  for(let i=0;i<=5;i++)art+=use('mast',503+i*2.2,143+i*80.4,1);
  for(let i=0;i<9;i++)art+=use('chair',494+i*1.17+(i%2?20:0),163+i*44,.8+i*.031);
  art+=use('hut',514,576,1.36);
  // Numbering matches the in-game courses. Labels sit on a selectable point of each route.
  const network=winter?[
    [228,303,'M348 186 C328 223 160 209 198 258 S254 266 228 303 S177 351 240 391 S317 426 271 470 S291 523 339 551'],
    [393,406,'M468 154 Q382 183 412 201 T429 247 Q354 270 398 295 T389 338 Q342 359 393 406 T430 451 Q375 486 426 513 L446 554'],
    [767,296,'M628 196 Q781 205 753 223 T723 259 L767 296 Q825 325 768 356 T749 398 L703 421 Q753 448 691 464 T657 500 L639 546']
  ]:[
    [145,276,'M473 155 C416 188 269 164 280 204 S153 178 145 276 Q146 318 91 339 T122 401 Q228 432 168 464 T239 491 C281 492 302 548 454 563'],
    [284,404,'M477 155 Q443 193 354 201 T296 252 Q327 287 245 298 T263 356 Q323 376 284 404 T299 451 Q360 458 326 490 T472 563'],
    [398,241,'M483 155 Q458 165 447 203 T398 241 Q360 256 406 279 T405 320 L344 349 Q317 371 365 389 T414 435 Q438 456 388 475 T485 563'],
    [710,244,'M527 164 Q578 201 681 204 T710 244 Q661 271 709 289 L755 303 L721 333 Q663 351 734 379 T712 420 L673 443 L707 469 Q726 500 627 516 T542 563'],
    [593,412,'M516 161 Q526 189 584 209 T613 240 Q534 272 594 289 T614 333 L572 368 L593 412 Q649 445 575 464 T590 505 L532 563'],
    [852,360,'M545 161 Q656 203 733 189 L814 211 L792 245 Q760 269 838 277 T863 325 L852 360 L797 398 L854 420 L788 448 Q741 469 798 493 L717 512 Q589 531 558 563']
  ];
  const colors=winter?['#076bd7','#e32037','#152333']:['#098153','#086bdb','#da2037','#172335','#da2037','#172335'];
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 1000 640');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<g stroke="none">'+art+'</g>';
  target.append(svg);
  // The relief fills the available space. Keep the chalets and trees in proportion.
  if(window.ResizeObserver)new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect;
    if(!width||!height)return;
    const ratio=height*1000/(width*640),sx=Math.sqrt(ratio);
    svg.querySelector('#daylight').setAttribute('transform','scale('+Math.min(1.6,ratio)+' '+Math.min(1,1.6/ratio)+')');
    for(const id of ['hut','spruce','chair']){
      svg.querySelector('#'+id).setAttribute('transform','scale('+sx+' '+1/sx+')');
    }
  }).observe(target);
  const items=runs.map((r,i)=>{
    const [x,y,d]=network[i],color=colors[i];
    const group=document.createElementNS(ns,'g');
    group.setAttribute('class','trail-line');
    group.style.setProperty('--trail',color);
    for(const name of ['border','trace','hit']){
      const p=document.createElementNS(ns,'path');
      p.setAttribute('d',d);p.setAttribute('class',name);
      p.setAttribute('vector-effect','non-scaling-stroke');
      group.append(p);
    }
    const marker=document.createElement('button');
    marker.className='trail-pin';
    marker.style.cssText='--x:'+x/10+'%;--y:'+y/6.4+'%;--trail:'+color;
    marker.innerHTML='<b>'+(i+1)+'</b><span>'+r.name+'</span>';
    marker.setAttribute('aria-label',(i+1)+' · '+r.name+' · '+r.level);
    marker.addEventListener('click',()=>select(i));
    group.addEventListener('click',()=>select(i));
    group.addEventListener('pointerenter',()=>marker.classList.add('pointed'));
    group.addEventListener('pointerleave',()=>marker.classList.remove('pointed'));
    target.append(marker);svg.append(group);
    return {group,marker};
  });
  let active=0;
  function select(index){
    active=index;
    items.forEach(({group,marker},i)=>{
      marker.setAttribute('aria-pressed',String(i===index));
      group.classList.toggle('selected',i===index);
    });
    const run=runs[index];
    get('trailIndex').textContent=index+1;
    get('trailIndex').style.background=colors[index];
    get('trailName').textContent=run.name;
    const length=winter?run.km+' km':run.length.toLocaleString('fr-FR')+' m';
    const color=winter?['Bleue','Rouge','Noire'][index]:run.color;
    get('trailStats').textContent=[color,run.level,length,...winter?[]:['↘ '+run.drop+' m']].join('  ·  ');
    get('features').textContent=winter?['Grande piste en forêt','Courbes au cœur du massif','Passages étroits et pentus'][index]+' · Hors-piste libre':run.info;
    onChoose(index);
  }
  const order=items.map((_,i)=>i).sort((a,b)=>network[a][0]-network[b][0]);
  function keyboard(e){
    const c=e.code,n=items.length;
    const step=['ArrowLeft','ArrowUp'].includes(c)?-1:['ArrowRight','ArrowDown'].includes(c)?1:0;
    if(step||(/^Digit[1-6]$/.test(c)&&Number(c.slice(-1))<=n)){
      select(step?order[(order.indexOf(active)+step+n)%n]:Number(c.slice(-1))-1);
      items[active].marker.focus({preventScroll:true});
    }else if((c==='Space'||c==='Enter')&&(!e.target.closest('button,a')||e.target===items[active].marker)){
      launch();
    }else return;
    e.preventDefault();
  }
  select(0);
  return {keyboard};
}
