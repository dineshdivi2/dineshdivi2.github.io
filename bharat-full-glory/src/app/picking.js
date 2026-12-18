// Tap-to-inspect: tap detection (vs orbit drags) and raycasting.
import {hitDetail} from './evidence.js';
import { isVisibleDeep, elementIdOf } from './util.js';

const TAP_MAX_MOVE_PX = 9;
const TAP_MAX_MS = 450;

// Restoration first; fall back to the scan. A restoration hit loses only if the scan is clearly
// in front of it (e.g. a guessed element hidden behind real stone).
export function pickWithRay(raycaster, { restorationObjects, scanMeshes, worldScale = 1 }) {
  const savedFar = raycaster.far;
  let result = null;

  if (restorationObjects.length) {
    // Instanced figures (crowds, horses) are hit per instance; only userData.elementId on the mesh
    // or an ancestor matters, never instanceId. three caches an InstancedMesh's bounding sphere on
    // first raycast, so drop it in case the restoration moved instances since (one tap, cheap).
    for (const root of restorationObjects) {
      root.traverse((o) => {
        if (o.isInstancedMesh) { o.boundingSphere = null; o.boundingBox = null; }
      });
    }
    const hits = raycaster.intersectObjects(restorationObjects, true);
    for (const h of hits) {
      if (!isVisibleDeep(h.object)) continue;
      const id = elementIdOf(h.object);
      if (!id) continue;
      const detail = hitDetail(h.object,h.instanceId);
      result = { id, detail, point: h.point.clone(), distance: h.distance };
      break;
    }
  }

  if (result) {
    raycaster.far = Math.max(0, result.distance - 0.4 * worldScale);
    const blocking = raycaster.intersectObjects(scanMeshes, false).find((h) => isVisibleDeep(h.object));
    raycaster.far = savedFar;
    if (blocking) result = { id: 'scan', point: blocking.point.clone(), distance: blocking.distance };
    return result;
  }

  const scanHit = raycaster.intersectObjects(scanMeshes, false).find((h) => isVisibleDeep(h.object));
  raycaster.far = savedFar;
  return scanHit ? { id: 'scan', point: scanHit.point.clone(), distance: scanHit.distance } : null;
}

// Calls onTap(clientX, clientY) for a short, still, single-pointer press on the element.
// Multi-touch gestures and drags (orbit/pinch) are ignored.
export function listenForTaps(element, onTap) {
  const active = new Map();
  let gesture = null;

  element.addEventListener('pointerdown', (e) => {
    active.set(e.pointerId, true);
    if (active.size === 1) {
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), multi: false, moved: false };
    } else if (gesture) {
      gesture.multi = true;
    }
  });
  element.addEventListener('pointermove', (e) => {
    if (!gesture || e.pointerId !== gesture.id) return;
    if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > TAP_MAX_MOVE_PX) gesture.moved = true;
  });
  const end = (e, cancelled) => {
    active.delete(e.pointerId);
    if (!gesture || e.pointerId !== gesture.id) return;
    const g = gesture;
    gesture = null;
    if (cancelled || g.multi || g.moved) return;
    if (e.button !== undefined && e.button > 0) return;
    if (performance.now() - g.t > TAP_MAX_MS) return;
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > TAP_MAX_MOVE_PX) return;
    onTap(e.clientX, e.clientY);
  };
  element.addEventListener('pointerup', (e) => end(e, false));
  element.addEventListener('pointercancel', (e) => end(e, true));
}

export function rayFromScreen(raycaster, camera, element, clientX, clientY) {
  const r = element.getBoundingClientRect();
  const ndc = {x: ((clientX - r.left) / r.width) * 2 - 1, y: 1 - 2 * (clientY - r.top) / r.height};
  raycaster.setFromCamera(ndc, camera);
  return raycaster;
}
