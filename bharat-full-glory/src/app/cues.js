// Scale and orientation cues: a north arrow that turns with the camera, a scale bar that stays
// true while zooming, and the model ratio (1:N) in AR instead of the bar.
//
// North comes from site.compass (via stage.compass). Both cues are cross-checked against
// OpenStreetMap, not surveyed; the credits say so.
import * as THREE from 'three';

const NICE_METRES = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const BAR_MIN_PX = 36;
const BAR_MAX_PX = 110;

// Screen angle of a horizontal world direction, in radians clockwise from screen-up.
// Uses the camera's world matrix: column 0 = right, column 1 = up, column 2 = back.
// "Screen up" on the ground is the horizontal part of (forward + up): for a camera pitched down by
// p, forward contributes cos p and up contributes sin p along the same ground direction, so their
// sum never vanishes, whether the view is level or straight down.
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const _b = new THREE.Vector3();
export function screenAngleOf(dirWorld, cameraMatrixWorld) {
  cameraMatrixWorld.extractBasis(_r, _u, _b);
  const fx = -_b.x + _u.x;
  const fz = -_b.z + _u.z;
  const fl = Math.hypot(fx, fz);
  const rl = Math.hypot(_r.x, _r.z);
  if (fl < 1e-6 || rl < 1e-6) return 0;
  const along = (dirWorld.x * fx + dirWorld.z * fz) / fl;   // component towards screen-up
  const across = (dirWorld.x * _r.x + dirWorld.z * _r.z) / rl; // component towards screen-right
  return Math.atan2(across, along);
}

// Largest round length whose bar fits in BAR_MAX_PX. Null (bar hidden) when even 1 m is longer
// than that, or the longest choice is shorter than BAR_MIN_PX.
export function pickScaleBar(pxPerMetre) {
  if (!(pxPerMetre > 0)) return null;
  let best = null;
  for (const m of NICE_METRES) {
    const px = m * pxPerMetre;
    if (px <= BAR_MAX_PX) best = { metres: m, px };
  }
  return best && best.px >= BAR_MIN_PX ? best : null;
}

export function createCues({ stage, camera }) {
  const $ = (id) => document.getElementById(id);
  const needle = $('compass-needle');
  const compassBox = $('compass');
  const bar = $('scalebar');
  const barLine = $('scalebar-line');
  const barLabel = $('scalebar-label');
  const ratio = $('ratio');
  const northSite = stage.compass?.north?.clone() || new THREE.Vector3(0, 0, -1);
  const northWorld = new THREE.Vector3();

  let arDen = null;
  let lastAngle = NaN;
  let lastBarKey = '';

  function setAR(den) {
    arDen = Number.isFinite(den) && den > 0 ? den : null;
    bar.hidden = arDen != null;
    ratio.hidden = arDen == null;
    if (arDen != null) ratio.textContent = `1:${arDen}`;
    lastBarKey = '';
  }

  function update(presenting) {
    // North in world space: the site-frame north turned with the model (it is rotated in AR).
    northWorld.copy(northSite).applyQuaternion(stage.monumentRoot.quaternion);
    const angle = screenAngleOf(northWorld, camera.matrixWorld);
    if (!(Math.abs(angle - lastAngle) < 0.004)) {
      lastAngle = angle;
      needle.style.transform = `rotate(${angle.toFixed(4)}rad)`;
      const deg = Math.round(((THREE.MathUtils.radToDeg(angle) % 360) + 360) % 360);
      compassBox.setAttribute('aria-label', `North arrow: north is ${deg} degrees clockwise from the top of the screen`);
    }
    if (presenting || arDen != null) return;
    const pick = pickScaleBar(stage.pixelsPerMetreAtTarget());
    const key = pick ? `${pick.metres}:${Math.round(pick.px)}` : 'none';
    if (key === lastBarKey) return;
    lastBarKey = key;
    bar.hidden = !pick;
    if (!pick) return;
    barLine.style.width = `${pick.px.toFixed(1)}px`;
    barLabel.textContent = `${pick.metres} m`;
    bar.setAttribute('aria-label', `Scale bar: ${pick.metres} metres at the centre of the view`);
  }

  return { update, setAR };
}
