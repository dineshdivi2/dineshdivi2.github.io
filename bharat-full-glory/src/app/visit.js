// Tours use the same ordered stops and camera moves as the manual controls.
// Split view renders the scanned and rebuilt meshes at one camera transform.
export function visit({renderer,scene,camera,stage,scan,restoration,views,ensureScan,card,walk,ui,app}) {
  const byId=id=>document.getElementById(id);
  const bar=byId('visit-tools'), tour=byId('tour'), compare=byId('compare');
  const split=byId('split'), slider=byId('boundary'), hide=byId('quiet');
  let revision=0, running=false, following=false, remaining=0, lastFrame=0;
  if(!restoration)return {stop(){},render(){return false;}};
  bar.hidden=false;
  const timeline=restoration.timeline;
  const destinations=new Map(app.quickViews?.map(v=>[v.key,v]));
  const current=()=>destinations.get(views.current);
  const timed=()=>timeline && stage.mode==='festival' && current()?.time!=null;
  function stopTour(){
    if(running && timed())timeline.play(false);
    running=false;
    tour.textContent='Play tour';
    tour.setAttribute('aria-pressed','false');
  }
  function endSplit(){
    revision++;
    split.hidden=true;
    compare.textContent='Compare';
    compare.setAttribute('aria-pressed','false');
    document.body.classList.remove('comparing');
  }
  function stop(){stopTour();endSplit();}
  let route=[];
  function follow(button){
    following=true;
    try{button.click();}finally{following=false;}
  }
  function advance(){
    if(!running)return;
    const now=performance.now();
    const elapsed=Math.min(100,now-lastFrame);
    lastFrame=now;
    if(document.hidden || card.openId || stage.flying)return;
    const sequence=timed();
    if(!sequence && (remaining-=elapsed)>0)return;
    const next=route[route.findIndex(b=>b.dataset.view===views.current)+1];
    const dest=next && destinations.get(next.dataset.view);
    // A timed stop lasts until the next scene actually begins. Camera
    // transitions within the sequence leave its continuous clock alone.
    if(sequence && timeline.time<(dest?.time ?? timeline.duration))return;
    if(!next){stopTour();return;}
    if(sequence && dest?.time!=null)follow(next);
    else next.click();
    if(timed())timeline.play(true);
    remaining=10500;
  }
  tour.onclick=()=>{
    if(running){stopTour();return;}
    endSplit();
    card.close();
    walk.exit();
    ui.dismissHint();
    route=[...document.querySelectorAll('.views-item[aria-disabled="false"]')];
    if(route.at(-1)?.dataset.view===views.current && (!timed() || timeline.time>=timeline.duration))route[0].click();
    if(stage.mode==='festival' && timeline){
      // A manually selected chapter can already be paused midway through
      // its circuit. Starting the tour there must preserve that position.
      if(timed()){
        if(timeline.time>=timeline.duration)timeline.seek(current().time);
        const matching=route.findLast(b=>destinations.get(b.dataset.view)?.time<=timeline.time);
        if(matching && matching.dataset.view!==views.current)follow(matching);
      }
      timeline.play(!!timed());
    }
    running=true;
    lastFrame=performance.now();
    remaining=5400;
    tour.textContent='Pause tour';
    tour.setAttribute('aria-pressed','true');
  };
  // Both pause buttons pause the guided sequence. Scrubbing hands the
  // clock back to the visitor, without a pending timer changing the view.
  byId('play-sequence')?.addEventListener('click',()=>{
    if(running)stopTour();
  });
  byId('seek-sequence')?.addEventListener('input',stopTour);
  document.addEventListener('visibilitychange',()=>{
    if(running && timed())timeline.play(!document.hidden && timeline.time<timeline.duration);
  });
  compare.onclick=async()=>{
    if(compare.getAttribute('aria-pressed')==='true'){endSplit();return;}
    stopTour();
    walk.exit();
    card.close();
    ui.dismissHint();
    const token=++revision;
    compare.setAttribute('aria-pressed','true');
    compare.textContent='Cancel load';
    try{await ensureScan();}
    catch(e){
      if(token===revision){endSplit();ui.notify('Scan unavailable. Try Compare again when connected.');}
      return;
    }
    if(token!==revision || stage.mode==='today')return;
    split.hidden=false;
    compare.textContent='End comparison';
    byId('historical-label').textContent=app.modes.find(m=>m.id===stage.mode)?.label;
    document.body.classList.add('comparing');
    slider.focus({preventScroll:true});
  };
  slider.oninput=()=>{
    split.style.setProperty('--cut',slider.value+'%');
    slider.setAttribute('aria-valuetext',slider.value+'% present-day scan');
  };
  slider.oninput();
  function quiet(on){
    document.body.classList.toggle('quiet',on);
    hide.textContent=on?'Show controls':'Hide controls';
    hide.setAttribute('aria-pressed',String(on));
  }
  hide.onclick=()=>{stop();card.close();views.close();quiet(!document.body.classList.contains('quiet'));};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){stop();quiet(false);}
  });
  for(const id of ['walk-btn','ar-enter','reset-view','views-btn','lens','story','prev','next']){
    byId(id).addEventListener('click',stop,true);
  }
  document.querySelector('.modes').addEventListener('click',stop,true);
  renderer.domElement.addEventListener('pointerdown',stopTour);
  function render(){
    advance();
    if(split.hidden||renderer.xr.isPresenting)return false;
    const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
    const x=Math.round(w*slider.valueAsNumber/100);
    const u=scan.uniforms;
    const alpha=u.uAlpha.value, lamps=u.uLampCount.value, tint=u.uTint.value.clone();
    const landscape=stage.backdrop.getObjectByName("period-landscape");
    const wasShown=landscape?.visible;
    const visible=scan.root.visible, original=restoration.group.visible;
    // No intermediate framebuffer. Each half clears only its own pixels.
    renderer.setScissorTest(true);
    try{
      scan.root.visible=false;
      renderer.setScissor(x,0,w-x,h);
      renderer.render(scene,camera);
      restoration.group.visible=false;
      if(landscape)landscape.visible=false;
      scan.root.visible=true;
      u.uAlpha.value=1;
      u.uLampCount.value=0;
      u.uTint.value.setRGB(1,1,1);
      renderer.setScissor(0,0,x,h);
      renderer.render(scene,camera);
    }finally{
      u.uAlpha.value=alpha;
      u.uLampCount.value=lamps;
      u.uTint.value.copy(tint);
      scan.root.visible=visible;
      restoration.group.visible=original;
      if(landscape)landscape.visible=wasShown;
      renderer.setScissorTest(false);
    }
    return true;
  }
  return {stop,render,get following(){return following;}};
}
