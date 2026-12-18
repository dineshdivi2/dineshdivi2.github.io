// Bridges the restoration's own lamp lights to the rest of the app.
//
// 1. scan glow: the scan is unlit, so real lights cannot touch it. Each frame we copy the visible
//    lamp positions/colours into the scan shader's warm-falloff uniforms.
// 2. AR scale: lights use inverse-square falloff in world units. When the monument is shrunk to
//    1:100 in AR, every lamp would be ~10^4 times too bright on nearby surfaces. We scale intensity
//    by s^2 and any finite distance by s. The restoration may set intensities itself (flicker,
//    setMode), so we undo our own scaling before its update and re-apply after, and treat any value
//    we did not write as a new raw value.
import * as THREE from 'three';
import { MAX_LAMPS } from './scan.js';
import { isVisibleDeep } from './util.js';

const GLOW_GAIN = 0.85;
const GLOW_RANGE_M = 9;

export function createLampBridge(restorationGroup, scanUniforms) {
  const lights = [];
  restorationGroup?.traverse((o) => {
    if (o.isPointLight || o.isSpotLight) lights.push(o);
  });
  for (const l of lights) {
    l.userData._raw = { intensity: l.intensity, distance: l.distance };
    l.userData._scaled = { intensity: l.intensity, distance: l.distance };
    l.userData._peak = Math.max(l.intensity, 1e-6);
  }
  let scale = 1;
  const tmp = new THREE.Vector3();

  // Call before restoration.update(): restore raw values unless someone else changed them.
  function beforeUpdate() {
    for (const l of lights) {
      const raw = l.userData._raw, sc = l.userData._scaled;
      if (l.intensity === sc.intensity) l.intensity = raw.intensity;
      if (l.distance === sc.distance) l.distance = raw.distance;
    }
  }

  // Call after restoration.update(): record raw values, apply AR scale, feed the scan shader.
  function afterUpdate() {
    let n = 0;
    const k = scale * scale;
    for (const l of lights) {
      const raw = l.userData._raw;
      raw.intensity = l.intensity;
      raw.distance = l.distance;
      l.userData._peak = Math.max(l.userData._peak, raw.intensity);
      l.intensity = raw.intensity * k;
      // Three fades the inverse-square law to zero at distance. Follow
      // the smaller power of the carried lamps when they borrow arena
      // lights. Use nominal power so the cutoff stays still during flicker.
      const power = l.userData.baseIntensity;
      const reach = l.userData.courtFalloff && power > 0
        ? Math.min(raw.distance, Math.sqrt(power / .22)) : raw.distance;
      l.distance = reach > 0 ? reach * scale : 0;
      l.userData._scaled = { intensity: l.intensity, distance: l.distance };

      if (n < MAX_LAMPS && raw.intensity > 0 && isVisibleDeep(l)) {
        l.getWorldPosition(tmp);
        scanUniforms.uLampPos.value[n].copy(tmp);
        const flicker = raw.intensity / l.userData._peak;
        scanUniforms.uLampColor.value[n].copy(l.color).multiplyScalar(GLOW_GAIN * flicker);
        n++;
      }
    }
    scanUniforms.uLampCount.value = n;
    scanUniforms.uLampRange.value = GLOW_RANGE_M * scale;
  }

  return {
    count: lights.length,
    beforeUpdate,
    afterUpdate,
    setScale(s) { scale = s; },
  };
}
