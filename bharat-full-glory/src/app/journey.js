// Metres in site coordinates. Gaze angles are relative to the approach axis.
// These are visitor itineraries, not claims about historical processional routes.
const royal = [
  [-91,-.5, 0,5,'Ceremonial street'], [-70,-.5, -9,6], [-58,-.5,0,9,'West gate'],
  [-49,-.5,7,6,'Elephants'], [-42,-.5,20,2], [-36,-.5,42,6], [-31,-.5,128,4],
  [-28.5,-.5,0,23,'West staircase'], [-28,-.5,0,34], [-22,-.5,0,32],
  [-18.2,-.5,7,12,'Summit'], [-16.6,1.02,19,9], [-14.7,1.02,39,2],
  [-13.12,1.02,114,-4,'Royal pavilion']
];
const temple = [
  [119,1.2,0,10,'Temple street'], [105,1.2,13,9], [98,1.2,40,2], [92,1.2,20,7], [86,1.2,0,19],
  [82,1.2,0,6,'East gateway'], [72,1.2,0,5], [62,1.2,-11,9,'Courtyard'],
  [53,1.2,0,7,'Pillared hall'], [48,1.2,3,7], [40,1.2,-14,9],
  [32,1.2,0,11,'Star platform'], [27.5,1.2,0,17], [24,1.2,0,21,'East doorway']
];

export function journey({site,stage,walk,ui,card,visitTools}) {
  const h = site.id === 'mahanavami-dibba';
  const path = h ? royal : temple;
  const sign = h ? 1 : -1;
  const el = id => document.getElementById(id);
  const slider = el('distance'), play = el('journey'), map = el('waypoints');
  const end = sign*(path.at(-1)[0]-path[0][0]);
  let running = false, distance = 0, speed = 0, attached = false;
  const sources=h
    ? ['royal-centre','arena-enclosure','festival-elephants','rebuilt-platform','timber-pavilion','king-and-court']
    : ['east-street','gate-tower','court-and-wall','front-hall','main-temple','main-temple'];
  slider.max = end;
  slider.step = '.01';
  el('trail').hidden = false;

  function pause() {
    document.body.classList.remove('guiding');
    running = false;
    speed = 0;
    play.textContent = 'Journey';
  }
  function showMap(on) {
    map.hidden = !on;
    if(on)locate(stage.camera.position.x);
    el('places').setAttribute('aria-expanded',String(on));
  }
  el('places').onclick = () => { pause(); showMap(map.hidden); };
  const stops = path.filter(p=>p[4]);
  for (const [x,,,,name] of stops) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => { pause(); seek(sign*(x-path[0][0]),true); showMap(false); };
    map.append(b);
  }

  const plan=document.createElement('div');
  plan.className='axis-plan';
  plan.setAttribute('aria-label',h?'Route east from the western street':'Route west from the eastern street');
  for (const [x] of stops) {
    const mark=document.createElement('i');
    mark.style.left=100*(x-path[0][0])/(path.at(-1)[0]-path[0][0])+'%';
    plan.append(mark);
  }
  map.after(plan);
  const note=document.createElement('button');
  note.id='trail-note';
  const compare=document.createElement('button');
  compare.textContent='Compare with Today';
  compare.id='trail-compare';
  compare.onclick=()=>{ showMap(false); el('compare').click(); };
  plan.after(note,compare);
  function locate(x) {
    const d=Math.max(0,Math.min(end,sign*(x-path[0][0])));
    const stop=stops.findLast(p=>sign*(x-p[0])>=-0.001) || stops[0];
    const label=stop[4]+' · '+Math.round(end-d)+' m left';
    if (!map.hidden) plan.style.setProperty('--here',(100*d/end)+'%');
    if(slider.getAttribute('aria-valuetext')!==label){
      el('where').textContent=attached?stop[4]:'Free walk';
      slider.setAttribute('aria-valuetext',label);
      [...map.children].forEach((b,j)=>b.setAttribute('aria-current',String(stops[j]===stop)));
      note.textContent=(h?'East':'West')+' · '+Math.round(d)+' m  /  Read evidence for '+stop[4].toLowerCase();
      note.onclick=()=>{showMap(false);card.open(sources[stops.indexOf(stop)]);};
    }
  }
  function seek(d,jump) {
    const x = path[0][0]+d*sign;
    let i=1;
    while (i<path.length-1 && sign*(x-path[i][0])>0) i++;
    const a=path[i-1], b=path[i];
    const t=(x-a[0])/(b[0]-a[0]);
    const blend=k=>a[k]+(b[k]-a[k])*t*t*(3-2*t);
    // Raise the probe over the west stair on a direct seek. The actual
    // tread or landing height always comes from the surface mesh.
    const rise=h ? Math.max(0,Math.min(8,(x+28)*.82)) : 0;
    const rad=Math.PI/180;
    if(!walk.follow(x,blend(1),-sign*Math.PI/2+blend(2)*rad,blend(3)*rad,jump,rise)){
      pause();
      ui.notify('The path is blocked. Choose a stop on the map.');
      return;
    }
    if(!attached)slider.removeAttribute("aria-valuetext");
    attached=true;
    distance=d;
    slider.value=d;
    locate(x);
  }
  function start() {
    stage.markUserMoved();
    stage.camera.position.set(path[0][0],h?-6:1.6,path[0][1]);
    stage.camera.lookAt(path[0][0]+sign*10,h?-5:3,path[0][1]);
    walk.enter();
    if(walk.active)seek(0,true);
  }
  play.onclick=()=>{
    if(running)return pause();
    visitTools.stop();
    card.close();
    showMap(false);
    ui.dismissHint();
    if(!attached || distance>=end)seek(distance>=end?0:distance,true);
    running=attached;
    if(running){
      document.body.classList.add('guiding');
      play.textContent='Pause';
    }
  };
  slider.oninput=()=>{ pause(); seek(slider.valueAsNumber,true); };
  function release(){
    if(!walk.active)return;
    pause();
    attached=false;
    distance=Math.max(0,Math.min(end,sign*(stage.camera.position.x-path[0][0])));
    slider.value=distance;
    el('where').textContent='Free walk';
    slider.removeAttribute('aria-valuetext');
  }
  for(const id of ['scene','walk-stick','walk-btn','views-btn','ar-enter','reset-view'])
    el(id).addEventListener('pointerdown',release);
  document.addEventListener('keydown',e=>{
    if(e.target.tagName!=='INPUT' && /^(Key[WASD]|Arrow.*|Escape)$/.test(e.code))release();
  });
  el('share').onclick=async()=>{
    const url=new URL(location.href);
    url.search='';
    url.searchParams.set('site',site.id);
    url.searchParams.set('cam',[...stage.camera.position.toArray(),...stage.controls.target.toArray()].map(n=>n.toFixed(3)).join(','));
    url.searchParams.set('foot','1');
    url.hash=stage.mode;
    try{await navigator.clipboard.writeText(url.href);ui.notify('Walking view copied.');}
    catch{window.prompt('Copy this view',url.href);}
  };
  function update(dt){
    if(!walk.active){if(running)pause();attached=false;return;}
    if(!attached && (map.hidden===false || Math.abs(stage.camera.position.x-path[0][0]-distance*sign)>.01)){
      distance=Math.max(0,Math.min(end,sign*(stage.camera.position.x-path[0][0])));
      slider.value=distance;
      locate(stage.camera.position.x);
    }
    if(!running || document.hidden || card.openId)return;
    // Slow the turn past the animals, stair climb and final approach.
    const pace = !h ? 1.56 : distance>74 ? .62 : distance>63 ? .98 : distance>52 ? .67 : 1.56;
    speed+=(Math.min(pace,Math.sqrt(3*(end-distance)))-speed)*(1-Math.exp(-5*dt));
    seek(Math.min(end,distance+speed*dt),false);
    if(distance>=end)pause();
  }
  el('walk-btn').addEventListener('click',()=>{pause();attached=false;});
  document.querySelector('.modes').addEventListener('click',pause);
  return {start,update};
}