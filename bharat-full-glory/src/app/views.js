// Camera destinations: "Look closer" on one element, and the quick views (whole site, hall,
// king's dais, arena). Boxes are measured in WORLD space from the meshes' matrixWorld, so they
// include the monument root's transform (identity in the orbit view, scaled and turned in AR).
import * as THREE from 'three';

// Quick views come from the site's app.json ("quickViews"). `ids` are restoration element ids in
// order of preference; `union` merges every visible one (e.g. groups that stand in different
// places by day and night). With none given, only the whole-site view is offered.
export const DEFAULT_QUICK_VIEWS = [{ key: 'site', label: 'Whole site' }];

const _box = new THREE.Box3();

function drawable(o) {
  if (!o.isMesh || !o.geometry) return false;
  if (o.isInstancedMesh && o.count === 0) return false;
  const mats = [].concat(o.material);
  return !mats.every((m) => !m || m.visible === false || (m.transparent && m.opacity <= 0.02));
}

function visibleChain(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

// World-space box of an element's visible meshes. Hidden sub-groups (mode-only riders) are
// skipped. Instanced meshes are measured over their current instance matrices. Empty when nothing
// of the element is visible.
export function visibleBox(object, out = new THREE.Box3()) {
  out.makeEmpty();
  if (!object || !visibleChain(object)) return out;
  object.updateWorldMatrix(true, true);
  object.traverseVisible((o) => {
    if (!drawable(o)) return;
    if (o.isInstancedMesh) {
      o.computeBoundingBox(); // instances may have moved (processions, mode placements)
      _box.copy(o.boundingBox);
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _box.copy(o.geometry.boundingBox);
    }
    if (_box.isEmpty()) return;
    out.union(_box.applyMatrix4(o.matrixWorld)); // AABB of the 8 transformed corners
  });
  return out;
}

// Resolves a quick view against the restoration's elements:
//   { state: 'site' }              whole site (start view)
//   { state: 'missing' }           no such element: falls back to the start view
//   { state: 'hidden' }            exists, but not shown in this period: not flown to
//   { state: 'ok', box }           world box to frame
export function resolveQuickView(view, elements) {
  if (!view.ids) return { state: 'site' };
  const found = view.ids.map((id) => elements.find((e) => e.id === id)).filter((e) => e?.object);
  if (!found.length) return { state: 'missing' };
  const box = new THREE.Box3();
  for (const el of found) {
    const b = visibleBox(el.object);
    if (b.isEmpty()) continue;
    box.union(b);
    if (!view.union) break;
  }
  return box.isEmpty() ? { state: 'hidden' } : { state: 'ok', box };
}

// Box for "Look closer" on the scanned stone: a block around the tapped point.
export function boxAroundPoint(point, size = 10) {
  return new THREE.Box3().setFromCenterAndSize(point, new THREE.Vector3(size, size * 0.6, size));
}
