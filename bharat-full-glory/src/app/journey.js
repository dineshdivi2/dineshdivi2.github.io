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

// Each edition uses the same shots and walk. Cuts connect positions that
// would require crossing walls or roofs in a continuous camera move.
const hampiFilm = [
  { name:'Royal Centre', seconds:[4,9], shot:[-158,55,75,-38,-2,-.5], end:[-134,38,61,-38,-3,-.5] },
  { name:'Ceremonial street', seconds:[7,16], walk:[0,33] },
  { name:'Elephants and horses', seconds:[6,13], walk:[33,62.5] },
  { name:'West staircase', seconds:[7,16], walk:[62.5,77.88] },
  { name:'Royal pavilion', seconds:[3,9], shot:[-13.12,2.416,1.02,-32,0,2],
    end:[-13.5,2.416,1.02,-75,-4,12] },
  { name:'Stepped tank', seconds:[4,10], shot:[-59,9,101,-76,-10,82], end:[-62,7.2,99,-76,-10,82] },
  { name:'Festival night', seconds:[6,13], shot:[-39,11,25,-38.5,-6,-.5],
    end:[-43,8.4,24,-36,-5.4,-.5], night:true },
];
const belurFilm = [
  { name:'Belur temple town', seconds:[4,9], shot:[154,42,55,11,8,0], end:[138,30,41,11,7,0] },
  { name:'Temple street', seconds:[7,17], walk:[0,37] },
  { name:'East gateway', seconds:[5,12], walk:[37,57] },
  { name:'Pillared hall', seconds:[5,13], walk:[57,82] },
  { name:'Star platform and door', seconds:[6,12], walk:[82,95] },
  { name:'Mirror bearer', seconds:[3,7], shot:[22.13,6.29,3.37,20.26,6.84,2.96],
    end:[21.94,6.38,3.3,20.26,6.84,2.96] },
  { name:'Parrot bearer', seconds:[3,7], shot:[22.12,6.29,6.31,20.26,6.84,5.9],
    end:[21.94,6.38,6.24,20.26,6.84,5.9] },
  { name:'The lost tower', seconds:[4,10], shot:[-43,2.25,-16,-10.6,10.7,1.08],
    end:[-46,5.6,-19,-10.6,13.2,1.08] },
];

export function journey({site,stage,walk,ui,card,visitTools,setPeriod}) {
  const h = site.id === 'mahanavami-dibba';
  const path = h ? royal : temple;
  const sign = h ? 1 : -1;
  const el = id => document.getElementById(id);
  const slider = el('distance'), play = el('journey'), map = el('waypoints');
  const format = el('journey-format'), rate = el('journey-speed'), next = el('journey-next');
  const film = h ? hampiFilm : belurFilm;
  const end = sign*(path.at(-1)[0]-path[0][0]);
  let running = false, distance = 0, speed = 0, attached = false;
  let seconds = 0, usingFilm = false, activeScene = null, startingPeriod = null;
  const detailed = () => format.value === 'detailed';
  const timings = () => format.value === 'highlights' ? 0 : 1;
  const filmDuration = () => film.reduce((n, scene) => n + scene.seconds[timings()], 0);
  const sources=h
    ? ['royal-centre','arena-enclosure','festival-elephants','rebuilt-platform','timber-pavilion','king-and-court']
    : ['east-street','gate-tower','court-and-wall','front-hall','main-temple','main-temple'];
  el('trail').hidden = false;

  function pause() {
    document.body.classList.remove('guiding');
    running = false;
    speed = 0;
    play.textContent = usingFilm && seconds > 0 && seconds < filmDuration() ? 'Resume' : 'Journey';
    play.setAttribute('aria-pressed','false');
  }
  function attachPlayback() {
    running = true;
    document.body.classList.add('guiding');
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed','true');
  }
  function detach() {
    pause();
    if (usingFilm) {
      stage.footCamera?.(walk.active);
      if (!walk.active) stage.controls.enabled = true;
    }
    usingFilm = false;
    activeScene = null;
    attached = false;
    document.body.classList.remove('cinematic');
    play.textContent = 'Journey';
  }
  function configSlider() {
    slider.max = detailed() ? end : filmDuration();
    slider.step = detailed() ? '.01' : '.1';
    slider.value = detailed() ? distance : seconds;
  }
  configSlider();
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
    b.onclick = () => {
      detach();
      format.value = 'detailed';
      configSlider();
      seek(sign*(x-path[0][0]),true);
      showMap(false);
    };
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
    if (!map.hidden) {
      plan.style.setProperty('--here',(100*d/end)+'%');
      [...map.children].forEach((b,j)=>b.setAttribute('aria-current',String(stops[j]===stop)));
      note.textContent=(h?'East':'West')+' · '+Math.round(d)+' m  /  Read evidence for '+stop[4].toLowerCase();
      note.onclick=()=>{showMap(false);card.open(sources[stops.indexOf(stop)]);};
    }
    if(detailed() && slider.getAttribute('aria-valuetext')!==label){
      el('where').textContent=attached?stop[4]:'Free walk';
      slider.setAttribute('aria-valuetext',label);
    }
  }
  function seek(d,jump) {
    const x = path[0][0]+Math.min(end, Math.max(0,d))*sign;
    if (!walk.active) {
      stage.markUserMoved();
      stage.camera.position.set(path[0][0],h?-6:1.6,path[0][1]);
      stage.camera.lookAt(path[0][0]+sign*10,h?-5:3,path[0][1]);
      walk.enter();
      if (!walk.active) return false;
    }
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
      return false;
    }
    if(!attached)slider.removeAttribute("aria-valuetext");
    attached=true;
    distance=d;
    if (detailed()) {
      slider.value=d;
      locate(x);
    }
    return true;
  }
  function start() {
    seek(0,true);
    if (!detailed()) el('where').textContent='Ready to explore';
  }
  function showShot(scene, t) {
    walk.exit();
    stage.footCamera?.(true);
    stage.controls.enabled = false;
    const blend = t*t*(3-2*t);
    const mix = i => scene.shot[i] + (scene.end[i] - scene.shot[i]) * blend;
    stage.camera.position.set(mix(0),mix(1),mix(2));
    stage.controls.target.set(mix(3),mix(4),mix(5));
    stage.camera.lookAt(stage.controls.target);
  }
  function seekFilm(time, jump) {
    const sec = Math.max(0, Math.min(filmDuration(), time));
    let start = 0, scene = film[0];
    for (let i=0; i<film.length; i++) {
      scene = film[i];
      if (sec < start + scene.seconds[timings()] || i === film.length - 1) break;
      start += scene.seconds[timings()];
    }
    if (!usingFilm) {
      startingPeriod = stage.mode;
      stage.markUserMoved();
      document.body.classList.add('cinematic');
      usingFilm = true;
      jump = true;
    }
    const period = scene.night ? 'festival' : startingPeriod;
    if (period !== stage.mode) setPeriod(period);
    const t = (sec - start) / scene.seconds[timings()];
    const cut = !activeScene?.walk;
    if (scene.walk) {
      const [a,b] = scene.walk;
      if (!seek(a + (b-a)*t, jump || cut)) return false;
    } else showShot(scene, t);
    seconds = sec;
    activeScene = scene;
    slider.value = sec;
    slider.setAttribute('aria-valuetext',scene.name + ' · ' + Math.round(sec) + ' seconds');
    el('where').textContent = scene.name;
    return true;
  }
  play.onclick=()=>{
    if(running)return pause();
    visitTools.stop();
    card.close();
    showMap(false);
    ui.dismissHint();
    if (!detailed()) {
      if (seekFilm(seconds >= filmDuration() ? 0 : seconds, true)) attachPlayback();
    } else {
      if (!attached || distance>=end) seek(distance>=end?0:distance,true);
      if (attached) attachPlayback();
    }
  };
  slider.oninput=()=>{
    const value = slider.valueAsNumber;
    pause();
    visitTools.stop();
    if (detailed()) seek(value,true);
    else seekFilm(value,true);
    pause();
  };
  format.onchange = () => {
    detach();
    seconds = distance = 0;
    configSlider();
    el('where').textContent = 'Ready to explore';
    slider.removeAttribute('aria-valuetext');
  };
  next.onclick = () => {
    visitTools.stop();
    card.close();
    if (detailed()) {
      const stop = stops.find(row => sign*(row[0]-path[0][0]) > distance+.1);
      seek(stop ? sign*(stop[0]-path[0][0]) : end, true);
      if (!stop) pause();
    } else {
      let at = 0;
      for (const scene of film) {
        at += scene.seconds[timings()];
        if (at > seconds+.1) break;
      }
      seekFilm(at,true);
      if (at >= filmDuration()) pause();
    }
  };
  function release() {
    detach();
    if(!walk.active)return;
    distance=Math.max(0,Math.min(end,sign*(stage.camera.position.x-path[0][0])));
    if (detailed()) slider.value=distance;
    el('where').textContent='Free walk';
    slider.removeAttribute('aria-valuetext');
  }
  for(const id of ['scene','walk-stick','walk-btn','views-btn','ar-enter','reset-view'])
    el(id).addEventListener('pointerdown',release);
  document.addEventListener('keydown',e=>{
    if(!/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName) && /^(Key[WASD]|Arrow.*|Escape)$/.test(e.code))release();
  });
  el('share').onclick=async()=>{
    const url=new URL(location.href);
    url.search='';
    url.searchParams.set('site',site.id);
    url.searchParams.set('cam',[...stage.camera.position.toArray(),...stage.controls.target.toArray()].map(n=>n.toFixed(3)).join(','));
    if (walk.active) url.searchParams.set('foot','1');
    url.hash=stage.mode;
    try{await navigator.clipboard.writeText(url.href);ui.notify('Walking view copied.');}
    catch{window.prompt('Copy this view',url.href);}
  };
  function update(dt){
    if (usingFilm) {
      if (!running || document.hidden || card.openId) return;
      const target = Math.min(filmDuration(), seconds + dt * Number(rate.value));
      if (!seekFilm(target,false) || target >= filmDuration()) pause();
      return;
    }
    if(!walk.active){if(running)pause();attached=false;return;}
    if(!attached && (map.hidden===false || Math.abs(stage.camera.position.x-path[0][0]-distance*sign)>.01)){
      distance=Math.max(0,Math.min(end,sign*(stage.camera.position.x-path[0][0])));
      if (detailed()) slider.value=distance;
      locate(stage.camera.position.x);
    }
    if(!running || document.hidden || card.openId)return;
    // Slow the turn past the animals, stair climb and final approach.
    const pace = !h ? 1.56 : distance>74 ? .62 : distance>63 ? .98 : distance>52 ? .67 : 1.56;
    speed+=(Math.min(pace,Math.sqrt(3*(end-distance)))-speed)*(1-Math.exp(-5*dt));
    seek(Math.min(end,distance+speed*dt*Number(rate.value)),false);
    if(distance>=end)pause();
  }
  el('walk-btn').addEventListener('click',detach);
  document.querySelector('.modes').addEventListener('click',detach);
  for (const id of ['compare','tour','prev','next','story','quiet']) el(id).addEventListener('click',detach);
  return {start,update,detach,
    get cameraDriven(){return usingFilm && !!activeScene && !activeScene.walk;},
    get movingOnFoot(){return running && (usingFilm ? !!activeScene?.walk : walk.active);}
  };
}
