// The XR camera remains device-tracked. Virtual travel moves the placed scan
// and restoration together, relative to the original surface hit.
import * as THREE from 'three';
import { PLATFORM } from '../../sites/mahanavami-dibba/restoration/platform.js';
import { computeLayout as hampiLayout } from '../../sites/mahanavami-dibba/restoration/layout.js';
import { computeLayout as belurLayout } from '../../sites/belur-chennakeshava/restoration/layout.js';

const MIN_DEN = 50;   // 1:50 (largest)
const MAX_DEN = 400;  // 1:400 (smallest)
const DEFAULT_DEN = 100;
const SPEEDS = {
  precision: [.5, 4], walk: [1.5, 10], explore: [5, 32], fast: [12, 60],
};
const UP = new THREE.Vector3(0, 1, 0);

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

export function createAR({ stage, site, overlayRoot, lampBridge, ui, onInspect, floorAt, limit = 155 }) {
  const { renderer, camera, controls, monumentRoot, scene } = stage;
  const groundY = site.groundY ?? -8;
  const reticle = makeReticle(site);
  scene.add(reticle.group);

  let session = null;
  let hitSource = null;
  let refSpace = null;
  let placed = false;
  let moving = false;
  let entering = false;
  let world = false;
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
  const speedControl = panel.querySelector('#ar-speed');
  const followGround = panel.querySelector('#ar-ground');
  const landmark = panel.querySelector('#ar-landmark');
  const belur = west ? null : belurLayout(site);
  const tiers = west
    ? [['West Landing', PLATFORM.flank.top], ['Dibba Top', site.platformTop.y], ['Pavilion Eaves', hampiLayout(site).roofY]]
    : [['Star Platform', belur.jagatiH], ['Temple Roof', belur.roofY], ['Lost Tower', belur.roofY + belur.tower.height],
      ['Gateway Crown', belur.gate.topY]];
  const travel = new THREE.Vector3();
  const heading = new THREE.Vector3();
  const push = new THREE.Vector2();
  const stickTarget = new THREE.Vector2();
  const rig = new THREE.Group();
  const worldStart = west ? new THREE.Vector3(-91, -6, -.5) : new THREE.Vector3(119, 1.6, 1.2);
  const worldEye = worldStart.clone();
  const worldOrigin = new THREE.Vector3();
  const worldYaw = west ? -Math.PI / 2 : Math.PI / 2;
  const deviceEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const deviceCorrection = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const deviceZero = new THREE.Quaternion();
  const deviceLook = new THREE.Quaternion();
  let deviceCalibrated = false, hasSensor = false, worldPosed = false, anchorYaw = 0;
  let drag = null, dragYaw = 0, dragPitch = 0;
  const destinations = west
    ? [['Ceremonial street', -91, -7.6, -.5], ['West staircase', -27.7, -7.6, -.5],
        ['Royal pavilion', -13.12, .816, 1.02], ['Stepped tank', -60, -7.6, 84]]
    : [['Temple street', 119, 0, 1.2], ['East gateway', 73, 0, 1.2],
        ['Pillared hall', 52, 0, 1.2], ['Star platform', 27.2, belur.jagatiH, 1.2]];
  landmark.replaceChildren(new Option('Go to landmark', ''), ...destinations.map(([name], i) => new Option(name, String(i))));
  let pointer = null;
  const offset = new THREE.Vector3();
  let groundOffset = 0;
  const tempEye = new THREE.Vector3();
  const trackedEye = new THREE.Vector3();

  function stopGlide() {
    const captured = pointer;
    pointer = null;
    if (captured !== null && stick.hasPointerCapture(captured)) stick.releasePointerCapture(captured);
    push.set(0, 0);
    stickTarget.set(0, 0);
    thumb.style.transform = '';
  }

  function resetTravel() {
    stopGlide();
    travel.set(0, 0, 0);
    worldEye.copy(worldStart);
    groundOffset = 0;
    if (world) setLevels(worldStart.y - 1.6);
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
    life.textContent = full ? 'Use tabletop' : 'Use life-size';
    life.setAttribute('aria-pressed',String(full));
    reticle.footprint.visible = !full;
    ui.scaleOut.textContent = '1:' + den;
    ui.onScale?.(den);
    followGround.disabled = !full;
    placed = moving = false;
    panel.hidden = true;
    monumentRoot.visible = false;
    reticle.group.visible = false;
    setLevels(full ? footing.y : groundY);
    resetTravel();
    ui.setHint(full
      ? 'Stay still. Tap the floor to place the ' + (west ? 'west stair' : 'temple steps') + ' at full scale. No site alignment.'
      : 'Tap a table to place the model.');
  }

  function setLevels(base) {
    level.replaceChildren(new Option(west ? 'Ground' : 'Courtyard', '0'),
      ...tiers.map(([name, y]) => new Option(name, String(Number((y - base).toFixed(2))))),
      new Option('Custom height', 'custom'));
    level.lastElementChild.disabled = true;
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
  function exit() {
    stopGlide();
    if (session) session.end().catch(() => teardown());
    else teardown();
  }
  ui.exitBtn.addEventListener('click', exit);

  level.addEventListener('change', () => { height.value = level.value; syncTravel(); });
  height.addEventListener('input', syncTravel);
  turn.addEventListener('input', syncTravel);
  followGround.addEventListener('change', () => {
    if (!followGround.checked && !world) groundOffset = 0;
    syncTravel();
  });
  panel.querySelector('#ar-reset').addEventListener('click', resetTravel);
  landmark.addEventListener('change', () => {
    const jump = landmark.value && destinations[Number(landmark.value)];
    if (!jump) return;
    stopGlide();
    const [, x, y, z] = jump;
    groundOffset = 0;
    height.value = '0';
    if (world) {
      worldEye.set(x, y + 1.6, z);
      setLevels(y);
    } else {
      const base = den === 1 ? footing : offset.set(0, groundY, 0);
      travel.set(base.x - x, 0, base.z - z).applyQuaternion(monumentRoot.quaternion);
      groundOffset = y - base.y;
    }
    landmark.value = '';
    syncTravel();
  });
  function readStick(event) {
    const bounds = stick.getBoundingClientRect();
    const radius = bounds.width / 2;
    stickTarget.set((event.clientX - bounds.left) / radius - 1, 1 - (event.clientY - bounds.top) / radius);
    const strength = stickTarget.length();
    if (strength > 1) stickTarget.divideScalar(strength);
    thumb.style.transform = `translate(${stickTarget.x * 18}px, ${-stickTarget.y * 18}px)`;
    const deadZone = 0.12;
    stickTarget.setLength(THREE.MathUtils.clamp((strength - deadZone) / (1 - deadZone), 0, 1));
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
    const cap = SPEEDS[speedControl.value] ?? SPEEDS.explore;
    glide(...direction, cap[den === 1 ? 0 : 1] * .075);
  });
  window.addEventListener('keydown', (event) => {
    if (world && !session && event.key === 'Escape') exit();
  });

  // Taps on the overlay controls must not also count as an XR "select" (place / inspect).
  overlayRoot.addEventListener('beforexrselect', (e) => {
    if (e.target instanceof Element && e.target.closest('.dock, .card, .notice, .top, button, input, select, a, label')) {
      e.preventDefault();
    }
  });

  function scale() { return 1 / den; }

  function glide(right, forward, metres) {
    const x = (forward * heading.x - right * heading.z) * metres;
    const z = (forward * heading.z + right * heading.x) * metres;
    if (world) {
      worldEye.x = THREE.MathUtils.clamp(worldEye.x + x, -limit, limit);
      worldEye.z = THREE.MathUtils.clamp(worldEye.z + z, -limit, limit);
      if (followGround.checked && Number(height.value) === 0) {
        const floor = floorAt?.(worldEye.x, worldEye.z, worldEye.y + 1.5);
        if (Number.isFinite(floor) && Math.abs(floor + 1.6 - worldEye.y) < 1) worldEye.y = floor + 1.6;
      }
      return;
    }
    // Transparent placement moves the model opposite the viewer's input.
    travel.x -= x;
    travel.z -= z;
    travel.clampLength(0, limit);
    if (den === 1 && followGround.checked && Number(height.value) === 0) {
      tempEye.copy(trackedEye).sub(placePoint).sub(travel)
        .applyQuaternion(tmpQ.copy(monumentRoot.quaternion).invert()).add(footing);
      const floor = floorAt?.(tempEye.x, tempEye.z, footing.y + groundOffset + 3.5);
      if (Number.isFinite(floor) && Math.abs(floor - footing.y - groundOffset) < 1) groundOffset = floor - footing.y;
    }
    applyTransform();
  }

  function applyTransform() {
    const s = scale();
    reticle.footprint.scale.setScalar(s);
    if (!session || !placed || world) return;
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
    monumentRoot.position.y -= (Number(height.value) + groundOffset) * s;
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
    if (world) {
      origin.applyMatrix4(rig.matrixWorld);
      dir.transformDirection(rig.matrixWorld);
    }
    raycaster.set(origin, dir);
    raycaster.near = 0;
    raycaster.far = world ? 180 : 50;
    onInspect(raycaster, scale());
  }

  function saveCamera() {
    saved = {
      position: camera.position.clone(), quaternion: camera.quaternion.clone(), target: controls.target.clone(),
      fov: camera.fov, near: camera.near, far: camera.far, zoom: camera.zoom,
    };
    controls.enabled = false;
    stage.markUserMoved?.();
  }

  function showAR(opaque) {
    stage.setBackdropVisible(opaque);
    const districts = monumentRoot.getObjectByName('illustrative-districts');
    if (districts) districts.visible = opaque;
    document.body.classList.add('in-ar');
    document.body.classList.toggle('in-world', opaque);
    ui.exitBtn.textContent = opaque ? 'Exit World' : 'Exit AR';
    if (opaque) ui.onScale?.(1);
    ui.onEnter();
  }

  async function enter() {
    if (session || world || entering) return;
    entering = true;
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
    } finally {
      entering = false;
    }

    saveCamera();
    session = s;
    session.addEventListener('visibilitychange', stopGlide);
    changeScale(false);
    placed = false;
    moving = false;
    // The XR depth range comes from camera.near/far. 0.5 m near would clip a tabletop model.
    camera.near = 0.01;
    camera.far = 100;
    camera.updateProjectionMatrix();
    monumentRoot.visible = false;
    applyTransform();
    showAR(false);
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

  // The opaque scene stays in site coordinates. Offset only the tracked camera's
  // parent, leaving the session's local reference space and real head motion intact.
  async function enterWorld(tracked) {
    if (session || world || entering) return;
    entering = true;
    let allowSensor = !tracked;
    const requestPermission = window.DeviceOrientationEvent?.requestPermission;
    try {
      if (!tracked && requestPermission) {
        allowSensor = await window.DeviceOrientationEvent.requestPermission().then(result => result === 'granted', () => false);
      }
      if (tracked) {
        try {
          session = await navigator.xr.requestSession('immersive-ar', {
            requiredFeatures: ['dom-overlay'], domOverlay: { root: overlayRoot },
          });
        } catch {
          allowSensor = !requestPermission;
        }
      }
      saveCamera();
      world = true;
      den = 1;
      placed = true;
      worldPosed = deviceCalibrated = hasSensor = false;
      dragYaw = dragPitch = 0;
      followGround.checked = true;
      followGround.disabled = false;
      resetTravel();
      monumentRoot.visible = true;
      if (session) {
        scene.add(rig);
        rig.add(camera);
        rig.position.copy(worldStart);
        rig.rotation.y = worldYaw;
        camera.near = .04;
        camera.far = 4000;
        camera.updateProjectionMatrix();
        session.addEventListener('visibilitychange', stopGlide);
        renderer.xr.setReferenceSpaceType('local');
        await renderer.xr.setSession(session);
        refSpace = renderer.xr.getReferenceSpace();
        session.addEventListener('select', onSelect);
      } else {
        stage.footCamera?.(true);
        if (allowSensor) window.addEventListener('deviceorientation', orientDevice);
        updateWorld(undefined, 0);
      }
      showAR(true);
      panel.hidden = false;
      ui.setHint(session ? 'Stay stationary and look around. Use Glide to travel.' :
        'Stay stationary. Look by turning your phone or dragging the view.');
    } catch (err) {
      ui.notify(`Immersive World could not start: ${err?.message || err}`);
      await session?.end().catch(() => {});
      teardown();
    } finally {
      entering = false;
    }
  }

  function orientDevice(event) {
    if (![event.alpha, event.beta, event.gamma].every(Number.isFinite)) return;
    const rad = THREE.MathUtils.degToRad;
    const screenAngle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
    deviceEuler.set(rad(event.beta), rad(event.alpha), -rad(event.gamma));
    deviceLook.setFromEuler(deviceEuler).multiply(deviceCorrection);
    deviceLook.multiply(tmpQ.setFromAxisAngle(tempEye.set(0, 0, 1), -rad(screenAngle)));
    if (!deviceCalibrated) {
      deviceZero.copy(deviceLook).invert();
      deviceCalibrated = true;
    }
    hasSensor = true;
  }

  renderer.domElement?.addEventListener('pointerdown', (event) => {
    if (world && !session && event.button === 0) drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId || !drag) return;
    dragYaw -= (event.clientX - drag.x) * .0045;
    dragPitch = THREE.MathUtils.clamp(dragPitch - (event.clientY - drag.y) * .0045, -1.25, 1.25);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }

  // Fired by three after its own teardown (pixel ratio and size already restored).
  renderer.xr.addEventListener('sessionend', teardown);

  function teardown() {
    if (!saved && !session) return; // already restored
    hitSource?.cancel?.();
    hitSource = null;
    session?.removeEventListener('visibilitychange', stopGlide);
    session?.removeEventListener('select', onSelect);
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
    const districts = monumentRoot.getObjectByName('illustrative-districts');
    if (districts) districts.visible = true;
    if (world) {
      if (camera.parent === rig) rig.remove(camera);
      rig.removeFromParent();
      window.removeEventListener('deviceorientation', orientDevice);
      stage.footCamera?.(false);
      drag = null;
      world = false;
    }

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
    document.body.classList.remove('in-world');
    ui.setHint(null);
    ui.onExit();
  }

  function readHeading(q) {
    heading.set(0, 0, -1).applyQuaternion(q);
    heading.y = 0;
    if (heading.lengthSq() < 0.0025) {
      // The right edge of a horizontal phone still gives a compass heading.
      tmpP.set(1, 0, 0).applyQuaternion(q);
      heading.set(tmpP.z, 0, -tmpP.x);
    }
    heading.normalize();
  }

  function move(dt) {
    if (push.lengthSq() === 0 && stickTarget.lengthSq() === 0) return;
    const step = Math.min(dt, .05);
    push.lerp(stickTarget, 1 - Math.exp(-step * 7));
    const speed = SPEEDS[speedControl.value] ?? SPEEDS.explore;
    glide(push.x, push.y, step * speed[den === 1 ? 0 : 1]);
  }

  function updateWorld(frame, dt) {
    if (!session) {
      const trim = THREE.MathUtils.degToRad(Number(turn.value));
      camera.rotation.set(dragPitch, worldYaw + dragYaw - trim, 0, 'YXZ');
      if (hasSensor) camera.quaternion.multiply(deviceZero).multiply(deviceLook);
      readHeading(camera.quaternion);
      move(dt);
      camera.position.copy(worldEye);
      camera.position.y += Number(height.value);
      camera.getWorldDirection(tmpP);
      controls.target.copy(camera.position).addScaledVector(tmpP, 6);
      return;
    }
    const view = frame?.getViewerPose(refSpace);
    if (!view) return stopGlide();
    const { orientation: q, position: p } = view.transform;
    tmpQ.set(q.x, q.y, q.z, q.w);
    if (!worldPosed) {
      readHeading(tmpQ);
      anchorYaw = worldYaw - Math.atan2(-heading.x, -heading.z);
      worldOrigin.set(p.x, p.y, p.z);
      worldPosed = true;
    }
    rig.rotation.y = anchorYaw - THREE.MathUtils.degToRad(Number(turn.value));
    readHeading(tmpQ.premultiply(rig.quaternion));
    move(dt);
    rig.position.copy(worldEye).sub(tempEye.copy(worldOrigin).applyQuaternion(rig.quaternion));
    rig.position.y += Number(height.value);
    rig.updateMatrixWorld(true);
    controls.target.copy(worldEye).addScaledVector(heading, 6);
  }

  // Called every frame with the XRFrame (undefined outside AR).
  function update(frame, dt = 0) {
    if (world) {
      updateWorld(frame, dt);
      return;
    }
    if (!session || !frame || !hitSource) return;
    const viewer = frame.getViewerPose(refSpace);
    if (placed && !moving) {
      if (!viewer) {
        heading.set(0, 0, 0);
        stopGlide();
        return;
      }
      const q = viewer.transform.orientation;
      const p = viewer.transform.position;
      trackedEye.set(p.x, p.y, p.z);
      readHeading(tmpQ.set(q.x, q.y, q.z, q.w));
      move(dt);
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
    const up = tempEye.copy(UP).applyQuaternion(tmpQ);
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
    enterWorld,
    update,
    get presenting() { return !!session || world; },
    get ratio() { return den; },
  };
}
