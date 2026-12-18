// Opt-in local QA. No network requests, stored identifiers or automatic downloads.
export const WARM_MS=10000, RUN_MS=60000;
const hampi = [-54,21,35, -5,-1,0];
const belur = [-51,22,-29, -5,7,1];
export const presets = {
  'mahanavami-dibba': {
    today:{camera:hampi,time:0}, glory:{camera:hampi,time:8}, festival:{camera:hampi,time:116}
  },
  'belur-chennakeshava': {today:{camera:belur,time:0}, glory:{camera:belur,time:3}}
};

// Straight, eye-height camera rails, not an assertion that the path is accessible.
// One out-and-back per 20 seconds. Three identical passes expose changes over time.
export function route(site,mode,ms) {
  const f = .5-.5*Math.cos(ms*Math.PI/10000);
  if(site==='belur-chennakeshava') return [18-16*f,1.6,23, 10-14*f,4.8,11];
  if(mode==='festival') return [-29-13*f,-6,19, -36,-4.7,0];
  return [-31,-6,13-15*f, -20,-2.3,4-5*f];
}

export function summary(rows){
  if (!rows.length) return null;
  const times=rows.map(r=>r[1]).sort((a,b)=>a-b);
  const quantile=q=>times[Math.ceil(times.length*q)-1];
  const mean=i=>rows.reduce((sum,row)=>sum+row[i],0)/rows.length;
  return {frames:rows.length, fps:1000/mean(1), medianMs:quantile(.5), p95Ms:quantile(.95),
    slowOver50ms:times.filter(t=>t>50).length, meanCalls:mean(2), meanTriangles:mean(3),
    meanPixelRatio:mean(4)};
}

export function textureEstimate(textures) {
  // RGBA8 equivalent for 2D maps and actual bytes for the 3D shelter. Exclude framebuffers, environment and driver overhead.
  const seen=new Set();
  let bytes=0;
  for(const t of textures){
    if(!t?.image?.width || !t.image.height || seen.has(t)) continue;
    seen.add(t);
    bytes+=t.isData3DTexture ? t.image.data.byteLength : t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1);
  }
  return {knownMaps:seen.size,estimatedRGBA8Bytes:Math.round(bytes)};
}

function save(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

export function createProfile({site,stage,fx,restoration,maps,time}){
  const {renderer,controls,camera,mode,sun,hemi}=stage;
  const preset=presets[site]?.[mode];
  if(!preset)return null;
  const timeline=restoration?.timeline;
  const shotTime=Math.min(time??preset.time,timeline?.duration??214);
  const name=site+'-'+mode+'-'+shotTime+'s-'+window.HAMPI_VERSION;
  const panel=document.createElement('section');
  panel.style.cssText='position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(470px,95vw);box-sizing:border-box;background:#122622f5;color:#fff8ea;padding:10px;border-radius:12px;z-index:8;font:14px/1.4 system-ui;text-align:center';
  panel.innerHTML='<strong></strong><div role="status"></div><button>Save PNG</button> <button>Save JSON</button> <button>Run 70 s</button> <a>Exit</a>';
  panel.querySelector('strong').textContent=site+' · '+mode+' · '+shotTime+' s';
  const status=panel.querySelector('div');
  const [png,json,run]=panel.querySelectorAll('button');
  for(const button of [png,json,run])button.style.cssText='padding:8px;min-height:44px;color:#182c28;background:#f1dfbc;border-radius:6px;margin:2px';
  const exit=panel.querySelector('a');
  exit.href='?site='+site+'#'+mode;
  exit.style.color='#fff';
  document.body.append(panel);
  controls.enabled=false;
  renderer.domElement.style.pointerEvents='none';
  stage.markUserMoved();
  timeline?.play(false);
  renderer.info.autoReset=false; // accumulate the whole scene, shadows and postproduction
  let captured=null,firstFrameMs=null,start=null,prev=null,elapsed=0,rows=[],capture=false,result=null,lastSecond=-1;
  const metadata=()=>({
    site,mode,version:window.HAMPI_VERSION,seconds:shotTime,firstFrameMs,
    position:camera.position.toArray(),target:controls.target.toArray(),verticalFov:camera.fov,
    aspect:camera.aspect,viewOffset:camera.view,viewport:[innerWidth,innerHeight],
    buffer:[renderer.domElement.width,renderer.domElement.height],pixelRatio:renderer.getPixelRatio(),
    fxRequested:fx.enabled&&mode!=='today',shadows:sun.castShadow,shadowSize:sun.shadow.mapSize.toArray(),
    light:{sunPosition:sun.position.toArray(),sunColour:sun.color.toArray(),sunIntensity:sun.intensity,
      hemisphereIntensity:hemi.intensity,sky:hemi.color.toArray(),ground:hemi.groundColor.toArray(),
      exposure:renderer.toneMappingExposure},
    ...textureEstimate(maps()),...renderer.info.memory
  });
  function busy(on){
    png.disabled=json.disabled=on;
    run.textContent=on?'Stop':'Run 70 s';
  }
  function cancel(){
    if(start===null)return;
    start=null;
    busy(false);
    status.textContent='Run stopped. Start again with this viewport.';
  }
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',cancel);
  renderer.domElement.addEventListener('webglcontextlost',cancel);
  run.onclick=()=>{
    if(start!==null){cancel();return;}
    result=null;rows=[];lastSecond=-1;prev=null;start=performance.now();
    busy(true);
  };
  png.onclick=()=>{capture=true;};
  json.onclick=()=>save(new Blob([JSON.stringify({baseline:captured??metadata(),benchmark:result},null,2)],
    {type:'application/json'}),name+'.json');
  status.textContent='Fixed frame · save the image and its JSON record';
  return {
    before(){
      renderer.info.reset();
      elapsed=start===null ? 0 : performance.now()-start;
      const ms=elapsed-WARM_MS;
      const pose=start===null?preset.camera:route(site,mode,ms);
      camera.position.fromArray(pose);
      controls.target.fromArray(pose,3);
      controls.update();
      const t=start===null ? shotTime : (mode==='festival'?94:10)+ms/1000;
      restoration?.freezeTime?.(t);
      timeline?.seek(t);
    },
    after(){
      const now=performance.now();
      if(firstFrameMs===null)firstFrameMs=now;
      if(capture){
        capture=false;
        captured=metadata();
        renderer.domElement.toBlob(blob=>{
          if(blob) save(blob,name+'.png');
          else status.textContent='Could not encode the frame.';
        });
      }
      if(start===null)return;
      const end=now-start;
      if(prev!==null){
        const {calls,triangles}=renderer.info.render;
        rows.push([end-WARM_MS,now-prev,calls,triangles,renderer.getPixelRatio(),renderer.info.memory.textures]);
      }
      prev=now;
      if(Math.floor(end/1000)!==lastSecond){
        lastSecond=Math.floor(end/1000);
        status.textContent=(end<WARM_MS?'Warming up':'Recording')+' · '+Math.ceil((WARM_MS+RUN_MS-end)/1000)+' seconds left';
      }
      if(end<WARM_MS+RUN_MS)return;
      const inWindow=(a,b)=>summary(rows.filter(r=>r[0]-r[1]>=a && r[0]<b));
      const measured=inWindow(0,Infinity);
      result={warmupMs:WARM_MS,runMs:RUN_MS,warmup:inWindow(-WARM_MS,0),measured,
        passes:[0,20000,40000].map(t=>inWindow(t,t+20000)),
        columns:['elapsedAfterWarmupMs','frameMs','calls','triangles','pixelRatio','textures'],rows};
      status.textContent=measured ? measured.fps.toFixed(1)+' FPS · p95 '+measured.p95Ms.toFixed(1)+' ms · Save JSON' : 'Too few frames. Repeat the run.';
      start=null;
      // Restore the baseline before allowing image and metadata export.
      requestAnimationFrame(()=>busy(false));
    }
  };
}
