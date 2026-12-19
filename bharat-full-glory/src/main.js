import {legendFor} from './app/evidence.js';
// Full Glory: app entry point.
// Picks a site (?site=<id>, else the default in sites/index.json), loads that site's site.json,
// app.json, evidence.json, scan and restoration module, then wires the 3D view,
// mode switch, evidence lens, tap-to-inspect and WebXR AR. The restoration half is optional at
// runtime: if it (or the evidence file) fails, the scan is shown alone with a notice.
import { journey } from './app/journey.js';
import { visit } from './app/visit.js';
import { ambience } from './app/ambience.js';
import * as THREE from 'three';
import { createStage, directionFrom } from './app/stage.js';
import { createWalk } from './app/walk.js';
import { createFx } from './app/fx.js';
import { prepareRestorationMaterials } from './app/materials.js';
import { DEFAULT_QUICK_VIEWS, resolveQuickView, visibleBox, boxAroundPoint } from './app/views.js';
import { createScanUniforms, loadScan, warmTextures, averageTextureColor } from './app/scan.js';
import { createLampBridge } from './app/lamps.js';
import { listenForTaps, rayFromScreen, pickWithRay } from './app/picking.js';
import { arSupported, createAR } from './app/ar.js';
import { createCues } from './app/cues.js';
import * as ui from './app/ui.js';
import { formatMB } from './app/util.js';

const ROOT = new URL('../', import.meta.url); // project root, whatever path it is served from
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEBUG = new URLSearchParams(location.search).has('debug');
// ?clean hides the interface (styles.css) so the scene fills the screen.
if (new URLSearchParams(location.search).has('clean')) document.body.classList.add('clean');

async function loadJSON(path) {
  // 'no-cache' revalidates with the server every time (a cheap 304 when unchanged), so edited
  // data files show up without bumping APP_VERSION in index.html.
  const res = await fetch(new URL(path, ROOT), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

function errText(e) {
  return e?.message || String(e);
}

// Wraps the restoration object so a bug in it cannot stop the render loop.
function guardRestoration(r) {
  let warned = false;
  const call = (name, ...args) => {
    try {
      if (typeof r[name] === 'function') r[name](...args);
    } catch (e) {
      if (!warned) {
        warned = true;
        console.error(`restoration.${name} failed`, e);
        ui.notify(`The restoration layer hit an error (${name}). Some effects may be missing.`);
      }
    }
  };
  return {
    group: r.group,
    timeline: r.timeline,
    freezeTime: r.freezeTime,
    elements: Array.isArray(r.elements) ? r.elements : [],
    setMode: (m) => call('setMode', m),
    setEvidenceTint: (on) => call('setEvidenceTint', on),
    update: (dt, camera, xrView) => call('update', dt, camera, xrView),
  };
}

async function main() {
  const canvas = document.getElementById('scene');

  // ---- site ----
  // Everything about one monument lives in sites/<id>/: site.json (measured geometry, written by
  // tools/prepare_model.py), app.json (wording, periods, views, camera), evidence.json, and the
  // restoration module.
  let site;
  let app;
  let base;
  try {
    const index = await loadJSON('sites/index.json');
    const wanted = new URLSearchParams(location.search).get('site');
    const known = (index.sites || []).map((s) => s.id);
    const siteId = wanted && ID_RE.test(wanted) && known.includes(wanted) ? wanted : index.default;
    base = `sites/${siteId}/`;
    [site, app] = await Promise.all([loadJSON(`${base}site.json`), loadJSON(`${base}app.json`)]);
    ui.applySiteText(app, site);
    ui.bindSitePicker(index.sites || [], siteId);
  } catch (e) {
    ui.loader.fail(
      'Couldn’t load this site. Check your connection and try again.',
      errText(e),
    );
    return;
  }
  ui.setCredits(site, app);
  const QUICK_VIEWS = Array.isArray(app.quickViews) && app.quickViews.length ? app.quickViews : DEFAULT_QUICK_VIEWS;

  // Fetch the evidence and restoration in parallel.
  const evidenceP = loadJSON(base + (app.evidence || 'evidence.json')).then((v) => ({ ok: v }), (e) => ({ err: e }));
  // A site may have no restoration yet (app.restoration absent): the scan is then shown alone.
  const restorationP = app.restoration
    ? import(new URL(base + app.restoration, ROOT).href).then((m) => ({ ok: m }), (e) => ({ err: e }))
    : Promise.resolve({ none: true });
  const arP = arSupported();

  // ---- stage ----
  let stage;
  try {
    stage = createStage(canvas, site, app.stage || {});
  } catch (e) {
    const evidence = (await evidenceP).ok;
    if (evidence?.elements?.length) {
      ui.stillGuide(app,site,evidence,base);
      ambience();
      return;
    }
    ui.loader.fail('This browser could not start WebGL, which the 3D view needs.', errText(e));
    return;
  }
  const { renderer, scene, camera, controls } = stage;
  const profiling = new URLSearchParams(location.search).get('profile')==='1';


  // Bind the lens and lamps to stable uniforms before requesting the GLB.
  const scan = {root:new THREE.Group(), meshes:[], maps:[], uniforms:createScanUniforms()};
  stage.monumentRoot.add(scan.root);
  let scanRequest;
  const scanProgress = new Set();
  function ensureScan(progress) {
    if (scan.meshes.length) return Promise.resolve();
    if (progress) scanProgress.add(progress);
    if (!scanRequest) {
      scanRequest=loadScan(new URL(site.model, ROOT).href, ev=>{
        for (const report of scanProgress) report(ev);
      }, scan.uniforms)
        .then(data=>{
          const colour=averageTextureColor(data.maps);
          if(colour)stage.setGroundColor(colour);
          scan.meshes=data.meshes;
          scan.maps=data.maps;
          scan.root.add(data.root);
        }).catch(err=>{scanRequest=null;throw err;})
        .finally(()=>scanProgress.clear());
    }
    return scanRequest;
  }
  ui.loader.progress(.16, 'Building the court…');
  await new Promise(resolve=>requestAnimationFrame(resolve));

  // ---- evidence + restoration (optional) ----
  const evidenceRes = await evidenceP;
  const restorationRes = await restorationP;
  const evidence = evidenceRes.ok && typeof evidenceRes.ok === 'object' ? evidenceRes.ok : null;
  let restoration = null;
  if (!evidence) {
    console.error('evidence.json', evidenceRes.err);
    ui.notify('The evidence file did not load, so the restoration is off. Showing the scan only.');
  } else if (restorationRes.none) {
    restoration = null; // this site shows its scan only, for now
  } else if (!restorationRes.ok || typeof restorationRes.ok.createRestoration !== 'function') {
    console.error('restoration module', restorationRes.err);
    ui.notify('The restoration layer did not load. Showing the scan only.');
  } else {
    try {
      const assets = await restorationRes.ok.prepare?.().catch(err => {
        console.warn('Optional surface study unavailable',err);
      });
      const r = restorationRes.ok.createRestoration(THREE, site, evidence, assets);
      if (!r || !r.group || !r.group.isObject3D) throw new Error('createRestoration() returned no THREE.Group');
      restoration = guardRestoration(r);
      stage.monumentRoot.add(restoration.group);
    } catch (e) {
      console.error('createRestoration', e);
      ui.notify(`The restoration layer failed to build (${errText(e)}). Showing the scan only.`);
      restoration = null;
    }
  }
  let initialScanFailed = false;
  if (!restoration || location.hash === '#today') {
    try {
      await ensureScan(ev=>{
        const ratio=ev.lengthComputable && ev.total ? ev.loaded/ev.total : null;
        ui.loader.progress(ratio==null?null:.25+.63*ratio, 'Loading scan · '+formatMB(ev.loaded)+' MB');
      });
    } catch (err) {
      if (restoration) {
        initialScanFailed = true;
        ui.notify('Scan unavailable. Select Today to retry.');
      } else if (evidence?.elements?.length) {
        ui.stillGuide(app, site, evidence, base);
        ui.notify('The scan couldn’t load. You can still explore the field guide.');
        ambience();
      } else ui.loader.fail('Couldn’t load this scan. Check your connection.',errText(err));
      if (!restoration) return;
    }
  }
  // Everything restored casts and receives the sun's shadow, except flames, see-through
  // surfaces and the endless ground sheet (which only receives).
  if (restoration) {
    restoration.group.traverse((o) => {
      if (!o.isMesh) return;
      const m = [].concat(o.material)[0];
      const glow = m && m.emissive && m.emissiveIntensity > 1;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const vast = o.geometry.boundingSphere.radius > 600;
      o.castShadow = !o.userData.moving && !glow && !vast && !(m && m.transparent);
      o.receiveShadow = !glow;
    });
    stage.refreshShadows(4);
  }
  const restorationObjects = restoration ? restoration.elements.map((e) => e.object).filter((o) => o?.isObject3D) : [];
  if (restoration && !restorationObjects.length) restorationObjects.push(restoration.group);

  const lampBridge = createLampBridge(restoration?.group, scan.uniforms);

  // Anisotropy, metal reflections and a colour-space check for the restoration (materials.js).
  let restorationMats = null;
  if (restoration) {
    try {
      restorationMats = prepareRestorationMaterials(renderer, restoration.group, site.id);
    } catch (e) {
      console.warn('restoration material prep skipped', e);
    }
  }

  // ---- textures + shaders before revealing ----
  ui.loader.progress(0.9, 'Preparing textures…');
  if(profiling) document.body.classList.add('clean');
  stage.setInsets(ui.measureInsets());
  try {
    const warm = [...scan.maps, ...(restorationMats?.textures || [])];
    await warmTextures(renderer, warm, (f) => ui.loader.progress(0.9 + f * 0.08));
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  } catch (e) {
    console.warn('warm-up skipped', e);
  }

  // ---- modes ----
  // The site lists its periods; without a restoration only the scan's own period is offered.
  const siteModes = (Array.isArray(app.modes) && app.modes.length ? app.modes : [{ id: 'today', label: 'Today' }])
    .filter((m) => restoration || m.id === 'today');
  const MODES = siteModes.map((m) => m.id);
  ui.setModes(siteModes);
  const requestedMode = initialScanFailed ? 'glory' : location.hash.slice(1);
  const initialMode = MODES.includes(requestedMode) ? requestedMode : (MODES.includes('glory') ? 'glory' : MODES[0]);
  const sequence = document.querySelector('#sequence');
  const play = document.querySelector('#play-sequence');
  const seek = document.querySelector('#seek-sequence');
  const chapter = document.querySelector('#chapter');
  const timeline = restoration?.timeline;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const fixedTime = params.has('time') && Number.isFinite(Number(params.get('time'))) ?
    Math.max(0, Number(params.get('time'))) : null;
  if (fixedTime !== null) restoration?.freezeTime?.(fixedTime);
  if (timeline) {
    seek.max = timeline.duration;
    if (reduced || fixedTime !== null) {
      timeline.seek(fixedTime ?? 102);
      timeline.play(false);
    }
    play.onclick = () => timeline.play(!timeline.playing);
    seek.oninput = () => { timeline.play(false); timeline.seek(Number(seek.value)); };
  }
  let card;
  const modes = ui.bindModes((m) => setMode(m));
  let visitTools;
  let selection=0, comparison=null;
  let soundscape;
  async function setMode(m) {
    visitTools?.stop();
    const ticket=++selection;
    if(m===stage.mode){describe(QUICK_VIEWS.find(v=>v.key===views.current));return;}
    if(m==='today' && !scan.meshes.length){
      modes.set(stage.mode);
      describe(QUICK_VIEWS.find(v=>v.key===views.current));
      const notice=ui.notify('Loading today’s drone scan…');
      try {
        await ensureScan(ev=>{
          const label=notice.querySelector('p');
          if(label)label.textContent='Loading scan · '+formatMB(ev.loaded)+' MB';
        });
      } catch(err){
        if(ticket===selection){
          ui.notify('Scan unavailable. Select Today to retry.');
          history.replaceState(null, '', `#${stage.mode}`);
        }
        return;
      } finally {notice.remove();}
      if(ticket!==selection)return;
    }
    modes.set(m);
    if(m==='today')comparison={mode:stage.mode,key:views.current};
    sequence.hidden = !timeline || m !== 'festival';
    if((m==='today')!==(stage.mode==='today'))walk.exit();
    stage.setMode(m);
    restoration?.setMode(m);
    soundscape?.update(true);
    try { history.replaceState(null, '', `#${m}`); } catch { /* file:// or sandboxed */ }
    card?.close();
    card?.refreshLook();
    refreshViews();
    if(comparison && m!=='today'){
      if(comparison.mode===m)views.restore(comparison.key);
      comparison=null;
    }
    const current=QUICK_VIEWS.find(v=>v.key===views.current);
    describe(current);
    const u=new URL(location.href);
    if(current && current.key!=='site')u.searchParams.set('view',current.key);
    else u.searchParams.delete('view');
    history.replaceState(null,'',u);
  }
  sequence.hidden = !timeline || initialMode !== 'festival';
  const audioToSite = new THREE.Matrix4();
  const listener = {eye: new THREE.Vector3(), forward: new THREE.Vector3(), up: new THREE.Vector3()};
  modes.set(initialMode);
  if(initialScanFailed) history.replaceState(null, '', `#${initialMode}`);
  stage.setMode(initialMode, { instant: true });
  restoration?.setMode(initialMode);

  // ---- evidence lens ----
  const levels = legendFor(evidence);
  const scannedColor = new THREE.Color(levels.scanned?.color || '#9aa3ad');
  scan.uniforms.uLensColor.value.copy(scannedColor);
  const lensBtn = document.getElementById('lens');
  if (!evidence) {
    lensBtn.disabled = true;
    lensBtn.title = 'Evidence file not loaded';
  }
  ui.bindLens(levels, (on) => {
    restoration?.setEvidenceTint(on);
    scan.uniforms.uLensAmount.value = on ? 0.5 : 0;
  });

  // ---- inspect card ----
  // ---- look closer + quick views ----
  const elementById = (id) => restoration?.elements.find((e) => e.id === id) || null;
  let lastScanPoint = null; // where the scan was last tapped, for "Look closer" on the stone
  const isWide = () => window.matchMedia('(min-width: 900px)').matches;

  // Box to frame for an element id, or null when it cannot be flown to now (hidden in this period,
  // AR, or no tapped point on the scan).
  function lookBox(id) {
    if (renderer.xr.isPresenting) return null;
    if (id === 'scan') return stage.mode === 'today' && lastScanPoint ? boxAroundPoint(lastScanPoint) : null;
    const el = elementById(id);
    if (!el?.object) return null;
    const box = visibleBox(el.object);
    return box.isEmpty() ? null : box;
  }

  // On a phone the card is a bottom sheet over most of the view, so it closes for the flight;
  // on a wide screen it stays open at the side and the element is framed in the rest.
  function flyToBox(box, { dir, margin }) {
    walk.exit(); // a flown view is an orbit view
    if (!isWide()) card.close();
    stage.flyTo(stage.viewForBox(box, { dir, margin, rightInsetPx: card.coverRight() }));
  }

  // Approach from the side the camera is on now, at a comfortable elevation (12 to 50 degrees).
  function lookCloser(id) {
    const box = lookBox(id);
    if (!box) return;
    const centre = box.getCenter(new THREE.Vector3());
    const off = camera.position.clone().sub(centre);
    const elev = Math.atan2(off.y, Math.hypot(off.x, off.z));
    const dir = directionFrom(off, THREE.MathUtils.clamp(elev, THREE.MathUtils.degToRad(12), THREE.MathUtils.degToRad(50)));
    flyToBox(box, { dir, margin: 1.25 });
  }

  const story=document.getElementById('story');
  function describe(view) {
    const caption=document.getElementById('mode-caption');
    ui.archiveView(base,stage.mode==='today'?null:view?.key,()=>visitTools?.stop());
    story.hidden=!view?.source || !evidence || stage.mode==='today';
    if(story.hidden)return;
    const [id,detail]=view.source.split('/');
    caption.textContent=view.caption;
    story.onclick=()=>card.open(id,detail);
  }
  let openingLink=false;
  const views = ui.bindViews(QUICK_VIEWS, (key) => {
    comparison=null;
    const v = QUICK_VIEWS.find((q) => q.key === key);
    describe(v);
    const u=new URL(location.href);
    u.searchParams.delete('cam');
    u.searchParams.delete('foot');
    u.searchParams.delete('time');
    u.searchParams.set('view',key);
    history.replaceState(null,'',u);
    if (v?.camera && stage.mode !== 'today') {
      walk.exit();
      card.close();
      if (v.time != null && stage.mode === 'festival' && timeline && !visitTools?.following) {
        timeline.play(false);
        timeline.seek(v.time);
      }
      const pose=v.portrait && canvas.clientWidth<canvas.clientHeight*.8?v.portrait:v.camera;
      stage.flyTo({
        position:new THREE.Vector3(...pose.slice(0,3)),
        target:new THREE.Vector3(...pose.slice(3))
      },{duration:openingLink?0:1,route:v.route});
      return;
    }
    const r = v ? resolveQuickView(v, restoration?.elements || []) : { state: 'site' };
    if (r.state === 'hidden') return; // not shown in this period: do not fly to it
    if (r.state !== 'ok') {
      walk.exit();
      card.close();
      stage.frame({ animate: true, whole: true }); // whole site, or the element does not exist
      return;
    }
    // Quick views use the start view's side (south-west: the open west front and the arena).
    flyToBox(r.box, { dir: directionFrom(stage.startHoriz, THREE.MathUtils.degToRad(v.elevation ?? 24)), margin: v.margin });
  });
  function refreshViews() {
    for (const v of QUICK_VIEWS) {
      const r = resolveQuickView(v, restoration?.elements || []);
      const hidden = v.camera ? stage.mode === 'today' || (v.period && v.period !== stage.mode) : r.state === 'hidden';
      views.setState(v.key, hidden ? 'hidden' : 'ok');
    }
  }
  refreshViews();
  describe(QUICK_VIEWS[0]);

  // ---- inspect card ----
  card = ui.createCard({
    evidence, restorationElements: restoration?.elements, site,
    canLook: (id) => !!lookBox(id),
    onLook: lookCloser,
  });

  function inspect(raycaster, worldScale = 1) {
    const hit = pickWithRay(raycaster, { restorationObjects, scanMeshes: scan.meshes, worldScale });
    if (hit?.id === 'scan' && !renderer.xr.isPresenting) lastScanPoint = hit.point.clone();
    if (hit) card.open(hit.id, hit.detail);
    else card.close();
    return hit;
  }

  // Tap inspects; a second tap on the same element within 350 ms flies to it.
  const raycaster = new THREE.Raycaster();
  let lastTap = null;
  listenForTaps(canvas, (x, y) => {
    if (renderer.xr.isPresenting || document.body.matches('.comparing,.quiet')) return;
    ui.dismissHint();
    const now = performance.now();
    const prev = lastTap;
    lastTap = null;
    if (!ar.presenting && prev && now - prev.t < 350 && Math.hypot(x - prev.x, y - prev.y) < 40 && card.openId === prev.id) {
      lookCloser(prev.id);
      return;
    }
    const hit = inspect(rayFromScreen(raycaster, camera, canvas, x, y));
    if (hit) lastTap = { t: now, x, y, id: hit.id };
  });
  controls.addEventListener('start', ui.dismissHint);

  // ---- walk mode: move freely at eye height (src/app/walk.js) ----
  // What the feet follow, and what blocks the way. People and animals are walked through.
  const WALK_SURFACES = app.walk?.surfaces || [];
  const WALK_OBSTACLES = app.walk?.obstacles || [];
  const walkObstacles = WALK_OBSTACLES.map((id) => restoration?.elements.find((e) => e.id === id)?.object).filter(Boolean);
  const walkSurfaces = WALK_SURFACES.map((id) => restoration?.elements.find((e) => e.id === id)?.object).filter(Boolean);
  const walkBtn = document.getElementById('walk-btn');
  const hintEl = document.getElementById('hint');
  const touch = matchMedia('(pointer: coarse)').matches;
  const orbitHint = touch ? hintEl.textContent : 'Drag to orbit · Scroll to zoom · Click to inspect';
  hintEl.textContent = orbitHint;
  let hintTimer;
  const walk = createWalk({
    camera, controls, canvas,
    // In the Today view the restoration is hidden, so the feet follow the scanned stone.
    getSurfaces: () => (stage.mode === 'today' || !walkSurfaces.length ? scan.meshes : walkSurfaces),
    getObstacles: () => (stage.mode === 'today' ? [] : walkObstacles),
    groundY: app.walk?.groundY ?? site.groundY ?? 0, // the ground level the restoration uses
    limit: app.walk?.limit ?? 60,
    onUnavailable: () => ui.notify('No walkable ground here. Choose another view or reset.'),
    stick: document.getElementById('walk-stick'),
    onChange(on) {
      walkBtn.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('walking', on);
      stage.footCamera(on && stage.mode !== 'today');
      walkBtn.setAttribute('aria-label',on ? 'Switch to orbit' : 'Explore on foot');
      walkBtn.title=walkBtn.getAttribute('aria-label');
      walkBtn.querySelector('span').textContent = on ? 'Orbit' : 'Explore';
      hintEl.textContent = on
        ? (touch ? 'Drag to look · Use the stick to walk' : 'Drag to look · Use WASD to walk')
        : orbitHint;
      hintEl.classList.remove('gone');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(ui.dismissHint, 5000);
    },
  });
  walkBtn.addEventListener('click', () => { stage.markUserMoved?.(); walk.toggle(); });

  document.getElementById('reset-view').addEventListener('click', () => {
    walk.exit();
    comparison=null;
    describe(QUICK_VIEWS[0]);
    const u=new URL(location.href);
    for(const key of ['cam','time','view','foot'])u.searchParams.delete(key);
    history.replaceState(null,'',u);
    stage.frame({animate:true});
  });

  // ---- scale + north cues ----
  const cues = createCues({ stage, camera });

  // ---- AR ----
  const arControls = document.getElementById('ar-controls');
  const arHint = document.getElementById('ar-hint');
  const arRow = document.querySelector('.dock .row');
  const arWorld = document.getElementById('ar-world');
  const arFloorPoint = new THREE.Vector3();
  let hasTrackedAR = false;
  const ar = createAR({
    stage,
    site,
    overlayRoot: document.getElementById('ui'),
    lampBridge,
    onInspect: inspect,
    limit: app.walk?.limit,
    floorAt(x, z, height) {
      stage.monumentRoot.localToWorld(arFloorPoint.set(x, height, z));
      const floor = walk.floorAt(arFloorPoint.x, arFloorPoint.z, arFloorPoint.y);
      if (Number.isFinite(floor)) {
        arFloorPoint.y = floor;
        return stage.monumentRoot.worldToLocal(arFloorPoint).y;
      }
    },
    ui: {
      scaleInput: document.getElementById('ar-scale'),
      scaleOut: document.getElementById('ar-scale-out'),
      moveBtn: document.getElementById('ar-move'),
      exitBtn: document.getElementById('ar-exit'),
      notify: ui.notify,
      setHint(text) {
        arHint.hidden = !text;
        if (text) arHint.textContent = text;
      },
      onScale: (den) => cues.setAR(den),
      onEnter() {
        card.close();
        arControls.hidden = false;
        arRow.querySelector('#ar-enter').hidden = true;
      },
      onExit() {
        cues.setAR(null);
        arControls.hidden = true;
        arRow.querySelector('#ar-enter').hidden = !hasTrackedAR;
        stage.setInsets(ui.measureInsets());
      },
    },
  });
  document.getElementById('ar-enter').addEventListener('click', () => {
    trail?.detach();
    walk.exit();
    ar.enter();
  });
  arWorld.hidden = !restoration;
  arWorld.addEventListener('click', () => {
    visitTools.stop();
    trail?.detach();
    walk.exit();
    if (stage.mode === 'today') {
      modes.set('glory');
      setMode('glory');
    }
    ar.enterWorld(hasTrackedAR);
  });
  arP.then((ok) => {
    hasTrackedAR = ok;
    ui.setArAvailability(ok);
    if (ok) stage.setInsets(ui.measureInsets());
  });
  // The earlier warm-up pass measured an empty period switch.
  stage.setInsets(ui.measureInsets());

  // ---- resize ----
  const onResize = () => stage.setInsets(ui.measureInsets());
  if(window.ResizeObserver){
    const observer=new ResizeObserver(()=>{if(!renderer.xr.isPresenting)onResize();});
    observer.observe(document.getElementById('dock'));
  }
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);

  // ---- debug line (?debug only) ----
  let debug = null;
  if (DEBUG) {
    const write = ui.debugLine();
    const restTris = restoration?.group?.userData?.triangles;
    let restText = Number.isFinite(restTris) ? `${Math.round(restTris).toLocaleString()} tris` : (restoration ? 'tris not reported' : 'off');
    if (restorationMats) restText += `, ${restorationMats.textures.length} tex (aniso ${restorationMats.anisotropy}), ${restorationMats.metalCount} metal`;
    let frames = 0;
    let acc = 0;
    debug = (dt) => {
      frames++;
      acc += dt;
      if (acc < 0.5 || !write) return;
      const fps = frames / acc;
      frames = 0;
      acc = 0;
      const info = renderer.info.render;
      write(`v${window.HAMPI_VERSION || '?'} · restoration ${restText} · drawn ${info.triangles.toLocaleString()} tris, ${info.calls} calls · DPR ${renderer.getPixelRatio()} · ${fps.toFixed(0)} fps`);
    };
  }

  visitTools=visit({renderer,scene,camera,stage,scan,restoration,views,ensureScan,card,walk,ui,app});
  stage.setInsets(ui.measureInsets());
  const trail = restoration && journey({site, stage, walk, ui, card, visitTools, setPeriod(mode) {
    modes.set(mode);
    setMode(mode);
  }});
  window.addEventListener('hashchange', () => {
    const mode = location.hash.slice(1);
    if (MODES.includes(mode)) {
      trail?.detach();
      setMode(mode);
    }
  });
  soundscape = ambience({
    siteId: site.id,
    readFrame() {
      const trackedEye = renderer.xr.isPresenting ? renderer.xr.getCamera().cameras[0] : null;
      const view = trackedEye || camera;
      if (!trackedEye) camera.updateMatrixWorld();
      audioToSite.copy(stage.monumentRoot.matrixWorld).invert();
      listener.eye.setFromMatrixPosition(view.matrixWorld).applyMatrix4(audioToSite);
      listener.forward.set(0, 0, -1).transformDirection(view.matrixWorld).transformDirection(audioToSite);
      listener.up.set(0, 1, 0).transformDirection(view.matrixWorld).transformDirection(audioToSite);
      listener.mode = stage.mode;
      listener.moving = Boolean(trail?.movingOnFoot || walk.active && !trail?.cameraDriven);
      listener.timeline = timeline;
      return listener;
    },
  });
  stage.lockInsets();
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    visitTools.stop();
    const notice=ui.notify('Graphics interrupted. Waiting for your browser to restore the scene.');
    const a=document.createElement('a');
    const url=new URL(location.href);
    url.searchParams.set('guide','');
    a.href=url.href;
    a.textContent='Open field guide';
    notice.querySelector('p').append(' ',a);
  });
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  const fx = createFx({ renderer, scene, camera });

  // No profiler import, metrics or controls on normal visits.
  let profile=null;
  if(profiling){
    try{
      const {createProfile}=await import('./app/profile.js');
      profile=createProfile({site:site.id,stage,fx,restoration,time:fixedTime,
        maps:()=>[...scan.maps,...(restorationMats?.textures || [])]});
    }catch(e){console.warn('Profile setup unavailable',e);}
    if(!profile)document.body.classList.remove('clean');
  }

  // ---- render loop ----
  const clock = new THREE.Clock();
  renderer.setAnimationLoop((time, frame) => {
    const dt = Math.min(clock.getDelta(), 0.1);
    profile?.before();
    ar.update(frame, dt);
    stage.update(dt);
    trail?.update(dt);
    if (walk.active) walk.update(dt);
    else if (!ar.presenting && !trail?.cameraDriven) controls.update();
    lampBridge.beforeUpdate();
    if (restoration) {
      const inXR = renderer.xr.isPresenting;
      const xrView = inXR ? renderer.xr.getCamera().cameras[0] : undefined;
      const restorationDt = profile ? 0 : (fixedTime !== null || reduced) && !(stage.mode === 'festival' && timeline?.playing) ? 0 : dt;
      restoration.update(restorationDt, inXR ? null : camera, xrView);
    }
    if (!sequence.hidden) {
      const label = timeline.playing ? 'Pause' : timeline.time >= timeline.duration ? 'Replay' : 'Play';
      if (play.textContent !== label) play.textContent = label;
      if (chapter.textContent !== timeline.chapter) chapter.textContent = timeline.chapter;
      seek.value = timeline.time;
      seek.setAttribute('aria-valuetext',timeline.chapter);
    }
    lampBridge.afterUpdate();
    scan.uniforms.uTint.value.copy(stage.look.scanTint);
    // With a restoration, the scan dissolves into the rebuilt platform outside the Today view.
    const scanAlpha = restoration ? stage.look.scanAlpha : 1;
    scan.uniforms.uAlpha.value = scanAlpha;
    scan.root.visible = scanAlpha > 0.02;
    restorationMats?.setEnvIntensity(stage.look.env);
    // Restored views get ambient occlusion where the device has room for it (src/app/fx.js).
    if (!renderer.xr.isPresenting) soundscape?.update();
    if(!visitTools.render())fx.render(ar.presenting || stage.mode === 'today' || !restoration);
    if (renderer.xr.isPresenting) soundscape?.update();
    cues.update(ar.presenting); // after render: in XR, Three updates the camera pose there
    debug?.(dt);
    profile?.after();
  });

  ui.loader.progress(1, 'Ready');
  // ?cam=x,y,z,tx,ty,tz puts the camera at a fixed place (site frame, metres) looking at a
  // target: for repeatable close-up screenshots.
  // With ?debug or ?clean, a small handle for scripted screenshots: place the camera, switch period.
  if (DEBUG || document.body.classList.contains('clean')) {
    window.hampiDebug = {
      ready: true,
      time: () => timeline?.time,
      chapter: () => timeline?.chapter,
      target: () => controls.target.toArray(),
      fov: () => camera.fov,
      view(x, y, z, tx, ty, tz) {
        stage.markUserMoved?.();
        camera.position.set(x, y, z);
        controls.target.set(tx, ty, tz);
        controls.update();
      },
      mode: (m) => setMode(m),
      lens: (on) => restoration?.setEvidenceTint(!!on),
      walk,
      pos: () => camera.position.toArray().map((v) => +v.toFixed(2)),
      tris: () => restoration?.group.userData.triangles,
      // Triangles per element, largest first (for keeping the phone budget honest).
      budget: () => (restoration?.elements || []).map((el) => {
        let n = 0;
        el.object.traverse((o) => {
          if (!o.isMesh) return;
          const g = o.geometry;
          const t = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
          n += o.isInstancedMesh ? t * o.count : t;
        });
        return [el.id, Math.round(n)];
      }).sort((x, y) => y[1] - x[1]),
    };
  }
  const camParam = new URLSearchParams(location.search).get('cam');
  if (camParam && !profile) {
    const v = camParam.split(',').map(Number);
    if (v.length === 6 && v.every(Number.isFinite)) {
      setTimeout(() => {
        stage.markUserMoved?.();
        camera.position.set(v[0], v[1], v[2]);
        controls.target.set(v[3], v[4], v[5]);
        controls.update();
        if (params.has('foot') && stage.mode !== 'today') walk.enter();
      }, 400);
    }
  }
  requestAnimationFrame(() => {
    ui.loader.done();
    const startView=params.get('view');
    if(!profile && !camParam && startView){
      openingLink=true;
      views.choose(startView);
      openingLink=false;
    }
    if (!profile && !camParam && !startView && !DEBUG && !document.body.classList.contains('clean') && stage.mode !== 'today') trail?.start();
    hintTimer = setTimeout(ui.dismissHint, 6000);
  });
}

main().catch((e) => {
  console.error(e);
  ui.loader.fail('Something went wrong while starting the app.', errText(e));
});
