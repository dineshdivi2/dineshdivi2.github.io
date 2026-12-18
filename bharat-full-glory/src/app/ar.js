// WebXR tabletop AR: hit-test reticle, tap to place the monument (scan + restoration under one
// root group) at about 1:100, scale slider, move/re-place, DOM overlay so the normal UI keeps
// working, and a full restore of the orbit view when the session ends.
import * as THREE from 'three';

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
  const offset = new THREE.Vector3();
  function changeScale(full) {
    den = full ? 1 : denFromSlider(Number(ui.scaleInput.value));
    ui.scaleInput.disabled = full;
    life.textContent = full ? 'Tabletop' : '1:1';
    life.setAttribute('aria-pressed',String(full));
    reticle.footprint.visible = !full;
    ui.scaleOut.textContent = '1:' + den;
    ui.onScale?.(den);
    placed = moving = false;
    monumentRoot.visible = false;
    applyTransform();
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
    ui.setHint('Point at a surface and tap to place the monument there.');
  });
  ui.exitBtn.addEventListener('click', () => session?.end());

  // Taps on the overlay controls must not also count as an XR "select" (place / inspect).
  overlayRoot.addEventListener('beforexrselect', (e) => {
    if (e.target instanceof Element && e.target.closest('.dock, .card, .notice, .top, button, input, a, label')) {
      e.preventDefault();
    }
  });

  function scale() { return 1 / den; }

  function applyTransform() {
    const s = scale();
    reticle.footprint.scale.setScalar(s);
    if (!session || !placed) return;
    monumentRoot.scale.setScalar(s);
    monumentRoot.rotation.set(0, yaw, 0);
    // Put the scan's ground level (groundY in site frame) on the detected surface.
    monumentRoot.position.set(placePoint.x, placePoint.y - groundY * s, placePoint.z);
    if (den === 1) {
      // Rotate about the selected stair foot, keeping it fixed on the hit plane.
      offset.copy(footing).applyQuaternion(monumentRoot.quaternion);
      monumentRoot.position.copy(placePoint).sub(offset);
    }
    lampBridge?.setScale(s);
  }

  function place() {
    placePoint.copy(reticle.group.position);
    yaw = reticle.group.rotation.y;
    placed = true;
    moving = false;
    reticle.group.visible = false;
    applyTransform();
    monumentRoot.visible = true;
    ui.setHint(null);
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
    session = null;
    refSpace = null;
    placed = false;
    moving = false;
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
  function update(frame) {
    if (!session || !frame || !hitSource || (placed && !moving)) {
      if (session && placed && !moving) reticle.group.visible = false;
      return;
    }
    const results = frame.getHitTestResults(hitSource);
    const pose = results.length ? results[0].getPose(refSpace) : null;
    if (!pose) {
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
    const camPos = camera.getWorldPosition(new THREE.Vector3());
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
