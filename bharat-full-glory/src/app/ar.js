// The XR camera remains device-tracked. Virtual travel moves the placed scan
// and restoration together, relative to the original surface hit.
import * as THREE from 'three';
import { PLATFORM } from '../../sites/mahanavami-dibba/restoration/platform.js';
import { computeLayout as hampiLayout } from '../../sites/mahanavami-dibba/restoration/layout.js';
import { computeLayout as belurLayout } from '../../sites/belur-chennakeshava/restoration/layout.js';

const MIN_DEN = 50;   // 1:50 (largest)
const MAX_DEN = 400;  // 1:400 (smallest)
const DEFAULT_DEN = 100;

export async function arSupported() {
  try {
    if (!navigator.xr || !window.isSecureContext) return false;
    return await navigator.xr.isSessionSupported('immersive-ar');
  } catch {
    return false;
  }
}

// Slider position 0..1 <-> scale denominator, on a log scale. Left = small, right = large.
function denFromSlider(t) {
  const d = Math.exp(Math.log(MAX_DEN) + t * (Math.log(MIN_DEN) - Math.log(MAX_DEN)));
  const step = d >= 200 ? 25 : d >= 100 ? 10 : 5;
  return Math.round(d / step) * step;
}
function sliderFromDen(d) {
  return (Math.log(MAX_DEN) - Math.log(d)) / (Math.log(MAX_DEN) - Math.log(MIN_DEN));
}

function makeReticle(site) {
  const group = new THREE.Group();
  group.name = 'ar-reticle';
  const mat = new THREE.MeshBasicMaterial({ color: 0xf4ecdc, toneMapped: false, transparent: true, opacity: 0.95 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.038, 40).rotateX(-Math.PI / 2), mat);
  ring.raycast = () => {};
  group.add(ring);
  // Footprint of the platform at the current scale, so the viewer sees how big it will be.
  const hx = site.platformTop?.halfX ?? 18;
  const hz = site.platformTop?.halfZ ?? 17;
  const pts = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([x, z]) => new THREE.Vector3(x, 0.002, z));
  const footprint = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xe0a446, toneMapped: false }),
  );
  footprint.raycast = () => {};
  group.add(footprint);
  group.visible = false;
  return { group, footprint };
}

export function createAR({ stage, site, overlayRoot, lampBridge, ui, onInspect }) {
  const { renderer, camera, controls, monumentRoot, scene } = stage;
  const groundY = site.groundY ?? -8;
  const reticle = makeReticle(site);
  scene.add(reticle.group);

  let session = null;
  let hitSource = null;
  let refSpace = null;
  let placed = false;
  let moving = false;
  let den = DEFAULT_DEN;
  const life = overlayRoot.querySelector('#ar-life');
  const west = site.id === 'mahanavami-dibba';
  const footing = west ? new THREE.Vector3(-27.7,-7.6,-.5) : new THREE.Vector3(27.2,0,1.2);
  const panel = overlayRoot.querySelector('#ar-travel');
  const stick = panel.querySelector('#ar-stick');
  const thumb = stick.firstElementChild;
  const level = panel.querySelector('#ar-level');
  const height = panel.querySelector('#ar-height');
  const heightOut = panel.querySelector('#ar-height-out');
  const turn = panel.querySelector('#ar-turn');
  const turnOut = panel.querySelector('#ar-turn-out');
  const belur = west ? null : belurLayout(site);
  const tiers = west
    ? [['West Landing', PLATFORM.flank.top], ['Dibba Top', site.platformTop.y], ['Pavilion Eaves', hampiLayout(site).roofY]]
    : [['Star Platform', belur.jagatiH], ['Temple Roof', belur.roofY], ['Lost Tower', belur.roofY + belur.tower.height],
      ['Gateway Crown', belur.gate.topY]];
  const travel = new THREE.Vector3();
  const heading = new THREE.Vector3();
  const push = new THREE.Vector2();
  let pointer = null;
  const offset = new THREE.Vector3();

  function stopGlide() {
    const captured = pointer;
    pointer = null;
    if (captured !== null && stick.hasPointerCapture(captured)) stick.releasePointerCapture(captured);
    push.set(0, 0);
    thumb.style.transform = '';
  }

  function resetTravel() {
    stopGlide();
    travel.set(0, 0, 0);
    height.value = turn.value = '0';
    syncTravel();
  }

  function syncTravel() {
    const metres = Number(height.value);
    const preset = [...level.options].find((option) => option.value === height.value);
    level.value = preset?.value ?? 'custom';
    heightOut.value = `${Number(metres.toFixed(1))} m`;
    turnOut.value = `${turn.value}°`;
    applyTransform();
  }

  function changeScale(full) {
    den = full ? 1 : denFromSlider(Number(ui.scaleInput.value));
    ui.scaleInput.disabled = full;
    life.textContent = full ? 'Tabletop' : '1:1';
    life.setAttribute('aria-pressed',String(full));
    reticle.footprint.visible = !full;
    ui.scaleOut.textContent = '1:' + den;
    ui.onScale?.(den);
    placed = moving = false;
    panel.hidden = true;
    monumentRoot.visible = false;
    reticle.group.visible = false;
    const base = full ? footing.y : groundY;
    level.replaceChildren(new Option(west ? 'Ground' : 'Courtyard', '0'),
      ...tiers.map(([name, y]) => new Option(name, String(Number((y - base).toFixed(2))))),
      new Option('Custom height', 'custom'));
    level.lastElementChild.disabled = true;
    resetTravel();
    ui.setHint(full
      ? 'Stay still. Tap the floor to place the ' + (west ? 'west stair' : 'temple steps') + ' at full scale. No site alignment.'
      : 'Tap a table to place the model.');
  }
  life.onclick = () => changeScale(den !== 1);
  const placePoint = new THREE.Vector3();
  let yaw = 0;
  let saved = null;
  const raycaster = new THREE.Raycaster();
  const tmpM = new THREE.Matrix4();
  const tmpP = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  // Rotate the model so the viewer first sees it from the same side as the 3D start view
  // (derived from site.compass in stage.js: the west front, from the south-west).
  const startAzimuth = Number.isFinite(stage.startAzimuth) ? stage.startAzimuth : THREE.MathUtils.degToRad(38);

  // ---- UI wiring ----
  ui.scaleInput.value = String(sliderFromDen(DEFAULT_DEN));
  ui.scaleOut.textContent = `1:${DEFAULT_DEN}`;
  ui.scaleInput.addEventListener('input', () => {
    den = denFromSlider(Number(ui.scaleInput.value));
    ui.scaleOut.textContent = `1:${den}`;
    if (session) ui.onScale?.(den);
    applyTransform();
  });
  ui.moveBtn.addEventListener('click', () => {
    if (!session) return;
    moving = true;
    panel.hidden = true;
    stopGlide();
    ui.setHint('Point at a surface and tap to place the monument there.');
  });
  ui.exitBtn.addEventListener('click', () => { stopGlide(); session?.end(); });

  level.addEventListener('change', () => { height.value = level.value; syncTravel(); });
  height.addEventListener('input', syncTravel);
  turn.addEventListener('input', syncTravel);
  panel.querySelector('#ar-reset').addEventListener('click', resetTravel);
  function readStick(event) {
    const bounds = stick.getBoundingClientRect();
    const radius = bounds.width / 2;
    push.set((event.clientX - bounds.left) / radius - 1, 1 - (event.clientY - bounds.top) / radius);
    const strength = push.length();
    if (strength > 1) push.divideScalar(strength);
    thumb.style.transform = `translate(${push.x * 18}px, ${-push.y * 18}px)`;
    const deadZone = 0.12;
    push.setLength(THREE.MathUtils.clamp((strength - deadZone) / (1 - deadZone), 0, 1));
  }
  stick.addEventListener('pointerdown', (event) => {
    if (panel.hidden || pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    stick.setPointerCapture(pointer);
    readStick(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) readStick(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, (event) => { if (event.pointerId === pointer) stopGlide(); });
  }
  window.addEventListener('blur', stopGlide);
  const directions = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  stick.addEventListener('keydown', (event) => {
    const direction = directions[event.key];
    if (panel.hidden || !direction) return;
    event.preventDefault();
    glide(...direction, den === 1 ? 0.35 : 2);
  });

  // Taps on the overlay controls must not also count as an XR "select" (place / inspect).
  overlayRoot.addEventListener('beforexrselect', (e) => {
    if (e.target instanceof Element && e.target.closest('.dock, .card, .notice, .top, button, input, a, label')) {
      e.preventDefault();
    }
  });

  function scale() { return 1 / den; }

  function glide(right, forward, metres) {
    // A forward step shifts the world back. Keep displacement in model metres
    // so that tabletop scale changes do not discard a visitor's position.
    travel.x -= (forward * heading.x - right * heading.z) * metres;
    travel.z -= (forward * heading.z + right * heading.x) * metres;
    applyTransform();
  }

  function applyTransform() {
    const s = scale();
    reticle.footprint.scale.setScalar(s);
    if (!session || !placed) return;
    monumentRoot.scale.setScalar(s);
    monumentRoot.rotation.set(0, yaw + THREE.MathUtils.degToRad(Number(turn.value)), 0);
    // Put the scan's ground level (groundY in site frame) on the detected surface.
    monumentRoot.position.set(placePoint.x, placePoint.y - groundY * s, placePoint.z);
    if (den === 1) {
      // Rotate about the selected stair foot, keeping it fixed on the hit plane.
      offset.copy(footing).applyQuaternion(monumentRoot.quaternion);
      monumentRoot.position.copy(placePoint).sub(offset);
    }
    monumentRoot.position.addScaledVector(travel, s);
    monumentRoot.position.y -= Number(height.value) * s;
    lampBridge?.setScale(s);
  }

  function place() {
    placePoint.copy(reticle.group.position);
    yaw = reticle.group.rotation.y;
    placed = true;
    moving = false;
    reticle.group.visible = false;
    heading.set(0, 0, 0);
    resetTravel();
    monumentRoot.visible = true;
    panel.hidden = !session.domOverlayState;
    ui.setHint(panel.hidden ? null : 'Glide while standing still. Tap the model to inspect.');
  }

  function onSelect(event) {
    if (!placed || moving) {
      if (reticle.group.visible) place();
      return;
    }
    const pose = event.frame?.getPose(event.inputSource.targetRaySpace, refSpace);
    if (!pose) return;
    const { position: p, orientation: q } = pose.transform;
    const origin = new THREE.Vector3(p.x, p.y, p.z);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
    raycaster.set(origin, dir);
    raycaster.near = 0;
    raycaster.far = 50;
    onInspect(raycaster, scale());
  }

  async function enter() {
    if (session) return;
    let s;
    try {
      s = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: overlayRoot },
      });
    } catch (err) {
      ui.notify(`AR could not start: ${err?.message || err}`);
      return;
    }

    saved = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
      target: controls.target.clone(),
      fov: camera.fov, near: camera.near, far: camera.far, zoom: camera.zoom,
    };
    session = s;
    session.addEventListener('visibilitychange', stopGlide);
    changeScale(false);
    placed = false;
    moving = false;
    controls.enabled = false;
    // The XR depth range comes from camera.near/far. 0.5 m near would clip a tabletop model.
    camera.near = 0.01;
    camera.far = 100;
    camera.updateProjectionMatrix();
    stage.setBackdropVisible(false);
    monumentRoot.visible = false;
    applyTransform();
    document.body.classList.add('in-ar');
    ui.onEnter();
    ui.onScale?.(den);
    ui.setHint('Move the phone slowly over a table or floor. Tap when the ring appears.');

    try {
      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);
      refSpace = renderer.xr.getReferenceSpace();
      const viewer = await session.requestReferenceSpace('viewer');
      hitSource = await session.requestHitTestSource({ space: viewer });
      session.addEventListener('select', onSelect);
      if (!session.domOverlayState) {
        ui.notify('This browser did not allow on-screen controls in AR. Use the back button to leave.');
      }
    } catch (err) {
      ui.notify(`AR could not start: ${err?.message || err}`);
      const failed = session;
      // If three never took the session, its 'sessionend' will not fire: tear down ourselves.
      await failed?.end().catch(() => {});
      teardown();
    }
  }

  // Fired by three after its own teardown (pixel ratio and size already restored).
  renderer.xr.addEventListener('sessionend', teardown);

  function teardown() {
    if (!saved && !session) return; // already restored
    hitSource?.cancel?.();
    hitSource = null;
    session?.removeEventListener('visibilitychange', stopGlide);
    session = null;
    refSpace = null;
    placed = false;
    moving = false;
    panel.hidden = true;
    stopGlide();
    reticle.group.visible = false;

    monumentRoot.position.set(0, 0, 0);
    monumentRoot.rotation.set(0, 0, 0);
    monumentRoot.scale.setScalar(1);
    monumentRoot.visible = true;
    lampBridge?.setScale(1);
    stage.setBackdropVisible(true);

    if (saved) {
      // three's XR camera update overwrote position, rotation, fov and zoom on our camera.
      camera.position.copy(saved.position);
      camera.quaternion.copy(saved.quaternion);
      camera.scale.set(1, 1, 1);
      camera.fov = saved.fov;
      camera.near = saved.near;
      camera.far = saved.far;
      camera.zoom = saved.zoom;
      controls.target.copy(saved.target);
      saved = null;
    }
    controls.enabled = true;
    stage.resize(); // re-applies aspect, view offset and projection
    camera.updateProjectionMatrix();
    controls.update();

    document.body.classList.remove('in-ar');
    ui.setHint(null);
    ui.onExit();
  }

  // Called every frame with the XRFrame (undefined outside AR).
  function update(frame, dt = 0) {
    if (!session || !frame || !hitSource) return;
    const viewer = frame.getViewerPose(refSpace);
    if (placed && !moving) {
      if (!viewer) {
        heading.set(0, 0, 0);
        stopGlide();
        return;
      }
      const q = viewer.transform.orientation;
      tmpQ.set(q.x, q.y, q.z, q.w);
      heading.set(0, 0, -1).applyQuaternion(tmpQ);
      heading.y = 0;
      if (heading.lengthSq() < 0.0025) {
        // When looking straight at the tabletop, the phone's right axis
        // still defines the horizontal direction of the display.
        tmpP.set(1, 0, 0).applyQuaternion(tmpQ);
        heading.set(tmpP.z, 0, -tmpP.x);
      }
      heading.normalize();
      if (push.lengthSq() > 0) glide(push.x, push.y, Math.min(dt, 0.05) * (den === 1 ? 1.5 : 16));
      return;
    }
    const results = frame.getHitTestResults(hitSource);
    const pose = results.length ? results[0].getPose(refSpace) : null;
    if (!pose || !viewer) {
      reticle.group.visible = false;
      return;
    }
    tmpM.fromArray(pose.transform.matrix);
    tmpM.decompose(tmpP, tmpQ, tmpS);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(tmpQ);
    if (up.y < 0.75) { // only horizontal surfaces
      reticle.group.visible = false;
      return;
    }
    reticle.group.position.copy(tmpP);
    const camPos = viewer.transform.position;
    reticle.group.rotation.set(0, Math.atan2(camPos.x - tmpP.x, camPos.z - tmpP.z) - (den === 1 ? (west ? -1 : 1)*Math.PI/2 : startAzimuth), 0);
    reticle.group.visible = true;
  }

  return {
    enter,
    update,
    get presenting() { return !!session; },
    get ratio() { return den; },
  };
}
