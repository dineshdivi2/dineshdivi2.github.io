// Small shared helpers.

// three's Raycaster does not skip hidden objects, so hits must be filtered by the whole
// ancestor chain's visibility (the restoration hides elements per mode by toggling .visible).
export function isVisibleDeep(obj) {
  for (let o = obj; o; o = o.parent) {
    if (!o.visible) return false;
  }
  if (obj.material) {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    if (mats.every((m) => m.visible === false || (m.transparent && m.opacity <= 0.02))) return false;
  }
  return true;
}

// Walk up from a hit object to the first ancestor carrying an elementId.
export function elementIdOf(obj) {
  for (let o = obj; o; o = o.parent) {
    if (o.userData && typeof o.userData.elementId === 'string') return o.userData.elementId;
  }
  return null;
}

export function formatMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1);
}
