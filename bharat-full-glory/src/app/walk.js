// Walk mode: move freely through the site at eye height, instead of orbiting a centre.
//   look : drag on the scene (one finger or the mouse)
//   move : the on-screen stick (touch), or W A S D / arrow keys (Shift walks faster)
// The eye follows whatever is underfoot (arena floor, platform tiers, stairs, the hall deck) by
// casting a ray down onto a small set of "surface" meshes. Anything rising more than MAX_RISE in
// one step (a tier face, a wall), abrupt drops and missing ground block the way.
import * as THREE from 'three';

const EYE = 1.6; // metres above the feet (the adult height in docs/REFERENCE.md)
const SPEED = 1.62; // m/s
const FAST = 2.1; // Shift multiplier
const MAX_RISE = 0.5; // tallest step that can be climbed (stairs, the hall deck's steps)
const STEP_LENGTH = 0.14; // test between frames too, even at running speed
const HEAD_ROOM = 3.5; // the down-ray starts this far above the feet, so roofs above are ignored
const LOOK = 0.0045; // radians per CSS pixel dragged
const PITCH_LIMIT = 1.25;

export function createWalk({ camera, controls, canvas, getSurfaces, getObstacles, groundY, limit, stick, onChange, onUnavailable }) {
  let active = false;
  let forward = 0, sideways = 0;
  let yaw = 0;
  let pitch = 0;
  let feetY = groundY;
  let goalY = groundY;
  const pos = new THREE.Vector3();
  const keys = new Set();
  const push = { x: 0, y: 0 }; // stick deflection, -1..1 (y forward)

  const ray = new THREE.Raycaster();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const _o = new THREE.Vector3();
  const _d = new THREE.Vector3();

  function walkableHit({ object }) {
    for (let part = object; part; part = part.parent) {
      if (!part.visible || part.userData.overhead) return false;
    }
    return true;
  }

  function surfaceAt(x, z, fromY) {
    _o.set(x, fromY, z);
    ray.set(_o, DOWN);
    ray.far = Infinity;
    const hits = ray.intersectObjects(getSurfaces(), true);
    return hits.find(walkableHit)?.point.y;
  }

  // True when something solid (a pillar, the throne) stands between head and foot at (x, z).
  function blockedAt(x, z, floor) {
    const list = getObstacles ? getObstacles() : [];
    if (!list.length) return false;
    _o.set(x, floor + HEAD_ROOM, z);
    ray.set(_o, DOWN);
    ray.far = HEAD_ROOM - 0.15;
    return ray.intersectObjects(list, true).some(walkableHit);
  }

  function apply() {
    camera.position.set(pos.x, feetY + EYE, pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    // Keep the orbit centre a few metres ahead, so the scale bar and near plane stay sensible
    // and leaving walk mode orbits what you were looking at.
    camera.getWorldDirection(_d);
    controls.target.copy(camera.position).addScaledVector(_d, 6);
  }

  function enter() {
    if (active) return;
    camera.getWorldDirection(_d);
    yaw = Math.atan2(-_d.x, -_d.z);
    const { x, y, z } = camera.position;
    const floor = surfaceAt(x, z, y);
    // Keep the view direction and horizontal position when already near the
    // ground. Looking from above, start near the subject, below the roofs.
    if (floor != null && y - floor <= 4.2 && Math.max(Math.abs(x), Math.abs(z)) <= limit) {
      pos.set(x, 0, z);
      goalY = floor;
      pitch = THREE.MathUtils.clamp(Math.asin(_d.y), -PITCH_LIMIT, PITCH_LIMIT);
    } else {
      if (floor == null && y < groundY + 4.2) return onUnavailable?.();
      pitch = 0;
      pos.set(
        THREE.MathUtils.clamp(controls.target.x + Math.sin(yaw) * 6, -limit, limit), 0,
        THREE.MathUtils.clamp(controls.target.z + Math.cos(yaw) * 6, -limit, limit),
      );
      goalY = surfaceAt(pos.x, pos.z, 4);
      if (goalY == null || blockedAt(pos.x, pos.z, goalY)) return onUnavailable?.();
    }
    feetY = goalY;
    active = true;
    controls.enabled = false;
    if (stick) stick.hidden = false;
    apply();
    onChange?.(true);
  }

  function exit() {
    if (!active) return;
    active = false;
    lookId = null;
    keys.clear();
    forward = sideways = 0;
    push.x = push.y = 0;
    controls.enabled = true;
    if (stick) stick.hidden = true;
    controls.update();
    onChange?.(false);
  }

  // ---- look: drag on the canvas ----
  let lookId = null;
  let lx = 0;
  let ly = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || lookId !== null) return;
    lookId = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== lookId) return;
    yaw -= (e.clientX - lx) * LOOK;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - ly) * LOOK, -PITCH_LIMIT, PITCH_LIMIT);
    lx = e.clientX;
    ly = e.clientY;
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  window.addEventListener('pointerup', endLook);
  window.addEventListener('pointercancel', endLook);

  // ---- move: keys ----
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  window.addEventListener('keydown', (e) => {
    if (!active || !MOVE_KEYS.includes(e.code)) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    keys.add(e.code);
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // ---- move: the on-screen stick ----
  if (stick) {
    const knob = stick.querySelector('.walk-knob');
    let stickId = null;
    const set = (e) => {
      const r = stick.getBoundingClientRect();
      const half = r.width / 2;
      let x = (e.clientX - r.left - half) / half;
      let y = (e.clientY - r.top - half) / half;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      push.x = x;
      push.y = -y;
      if (knob) knob.style.transform = `translate(${x * half * 0.55}px, ${y * half * 0.55}px)`;
    };
    const release = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      push.x = push.y = 0;
      if (knob) knob.style.transform = '';
    };
    stick.addEventListener('pointerdown', (e) => {
      stickId = e.pointerId;
      stick.setPointerCapture?.(e.pointerId);
      set(e);
      e.preventDefault();
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) set(e); });
    stick.addEventListener('pointerup', release);
    stick.addEventListener('pointercancel', release);
  }

  function step(dx, dz) {
    const x = THREE.MathUtils.clamp(pos.x + dx, -limit, limit);
    const z = THREE.MathUtils.clamp(pos.z + dz, -limit, limit);
    const y = surfaceAt(x, z, goalY + HEAD_ROOM);
    if (y == null || Math.abs(y - goalY) > MAX_RISE || blockedAt(x, z, y)) return false;
    pos.set(x, 0, z);
    goalY = y;
    return true;
  }

  function update(dt) {
    if (!active) return;
    let f = push.y;
    let s = push.x;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) s += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) s -= 1;
    const response = 1 - Math.exp(-dt * (f || s ? 8 : 16));
    forward += (f - forward) * response;
    sideways += (s - sideways) * response;
    f = forward;
    s = sideways;
    const len = Math.hypot(f, s);
    if (len > 0.05) {
      const k = (SPEED * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? FAST : 1) * dt) / Math.max(1, len);
      const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * k;
      const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * k;
      // Test the whole path at a bounded spacing. Compare consecutive floor
      // levels, not the smoothed eye height, so stair climbing is frame-rate independent.
      const steps = Math.ceil(Math.hypot(dx, dz) / STEP_LENGTH);
      for (let i = 0; i < steps; i++) {
        const mx = dx / steps, mz = dz / steps;
        if (step(mx, mz)) continue;
        if (!mx || !mz || !(step(mx, 0) || step(0, mz))) break;
      }
    }
    feetY += (goalY - feetY) * (1 - Math.exp(-dt * 12));
    apply();
  }

  // Journey uses the same stair and obstacle tests as manual movement.
  function follow(x, z, bearing, elevation, jump, rise) {
    if (jump) {
      keys.clear();
      const floor = surfaceAt(x, z, groundY + HEAD_ROOM + rise);
      if (floor == null || blockedAt(x,z,floor)) return false;
      pos.set(x,0,z);
      goalY = feetY = floor;
      sideways = forward = 0;
    } else {
      const dx = x - pos.x, dz = z - pos.z;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP_LENGTH));
      for (let i = 0; i < steps; i++) {
        if (!step(dx / steps, dz / steps)) return false;
      }
    }
    yaw = bearing;
    pitch = elevation;
    apply();
    return true;
  }

  // For debugging: what the down-ray meets at (x, z).
  function probe(x, z, fromY = feetY + HEAD_ROOM) {
    _o.set(x, fromY, z);
    ray.set(_o, DOWN);
    ray.far = Infinity;
    return ray.intersectObjects(getSurfaces(), true).slice(0, 3).map((h) => [h.object.userData.elementId, h.object.type, +h.point.y.toFixed(2), h.instanceId ?? null]);
  }
  return { get active() { return active; }, follow, enter, exit, toggle: () => (active ? exit() : enter()),
    update, probe, floorAt: surfaceAt };
}
