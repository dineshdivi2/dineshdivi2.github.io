// Renderer, camera, orbit controls, sky, ground and the per-mode atmosphere.
//
// Lighting model (see README): the scan is drawn UNLIT (MeshBasicMaterial, toneMapped = false),
// so its baked photo textures appear exactly as photographed. Its brightness per mode is set by a
// tint multiplier (see scan.js), not by scene lights. The restoration uses lit materials, so the
// stage still provides a sun (DirectionalLight) and sky fill (HemisphereLight), plus tone mapping and
// exposure that only affect lit, tone-mapped materials.
import { regionalRise, occupied } from '../restoration/settlements.js';
import { weatherSurface } from './materials.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Colours are sRGB hex (converted to linear by THREE.Color). scanTint is a LINEAR multiplier.
export const LOOKS = {
  today: {
    zenith: '#4d84c4', horizon: '#dfe4df', fog: '#d6dbd6',
    sun: '#fff1dc', sunI: 2.6, hemiSky: '#d4e4ff', hemiGround: '#8c7556', hemiI: 1.0,
    exposure: 1.0, scanTint: [1, 1, 1], scanAlpha: 1, stars: 0, env: 1,
  },
  glory: {
    zenith: '#376d9a', horizon: '#fff1d7', fog: '#dfd6c7',
    sun: '#ffe0b0', sunI: 2.9, hemiSky: '#cfe0ff', hemiGround: '#8f6f48', hemiI: 1.3,
    exposure: 1.0, scanTint: [1.0, 0.97, 0.91], scanAlpha: 0, stars: 0, env: 1,
  },
  festival: {
    zenith: '#04091a', horizon: '#463347', fog: '#292741',
    sun: '#98b2fb', sunI: 0.39, hemiSky: '#a3b8ed', hemiGround: '#937462', hemiI: 0.47,
    exposure: 1.19, scanTint: [0.1, 0.115, 0.18], scanAlpha: 0, stars: 1, env: 0.15,
  },
};
// env: intensity of the small procedural reflection map on the restoration's metal materials
// (gold, silver, brocade); see materials.js. At night it is nearly off, so gilding catches the
// torches (real lights) rather than a daylight room.

const TRANSITION_S = 0.9;
const BASE_FOV = 42; // vertical, degrees, over the visible canvas
const MIN_DISTANCE = 2; // metres from the orbit centre; close enough to read cloth and gilding
const TARGET_MAX_Y = 10; // default: orbit centre may rise this high (a site may change it)
const CAMERA_MIN_ABOVE_GROUND = 0.6; // metres
// Sharper rendering when close and still (see updatePixelRatio).
const HIRES_DISTANCE = 30; // metres, camera to orbit centre
const HIRES_STILL_MS = 600;

function lookToState(look) {
  return {
    zenith: new THREE.Color(look.zenith),
    horizon: new THREE.Color(look.horizon),
    fog: new THREE.Color(look.fog),
    sun: new THREE.Color(look.sun),
    sunI: look.sunI,
    hemiSky: new THREE.Color(look.hemiSky),
    hemiGround: new THREE.Color(look.hemiGround),
    hemiI: look.hemiI,
    exposure: look.exposure,
    scanTint: new THREE.Color().setRGB(...look.scanTint, THREE.LinearSRGBColorSpace),
    stars: look.stars,
    // 1 = the scan is shown (Today); 0 = it has dissolved into the rebuilt platform (1520, festival).
    scanAlpha: look.scanAlpha ?? 1,
    env: look.env,
  };
}

function lerpState(out, a, b, t) {
  for (const k of Object.keys(out)) {
    if (out[k] instanceof THREE.Color) out[k].lerpColors(a[k], b[k], t);
    else out[k] = a[k] + (b[k] - a[k]) * t;
  }
  return out;
}

function cloneState(s) {
  const c = {};
  for (const k of Object.keys(s)) c[k] = s[k] instanceof THREE.Color ? s[k].clone() : s[k];
  return c;
}

// Periodic gradient noise, prefiltered once. Sampling the sky in a
// stereographic chart avoids stretched cells at the horizon and pole seams.
function cloudSheet() {
  const size=512, data=new Uint8Array(size*size);
  let seed=46291;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const height=new Float32Array(data.length);
  for(let n=8;n<=256;n*=2){
    const gx=[],gy=[], mask=n-1;
    for(let i=0;i<n*n;i++){
      const a=rand()*Math.PI*2;
      gx.push(Math.cos(a));gy.push(Math.sin(a));
    }
    const dot=(x,y,u,v)=>{
      const j=(y&mask)*n+(x&mask);
      return gx[j]*u+gy[j]*v;
    };
    const ease=t=>t*t*t*(10+t*(6*t-15));
    const amplitude=.42*Math.pow(8/n,.72);
    for(let j=0;j<size;j++){
      const y=j*n/size,iy=Math.floor(y),v=y-iy,fy=ease(v);
      for(let i=0;i<size;i++){
        const x=i*n/size,ix=Math.floor(x),u=x-ix,fx=ease(u);
        const a=(1-fx)*dot(ix,iy,u,v)+fx*dot(ix+1,iy,u-1,v);
        const b=(1-fx)*dot(ix,iy+1,u,v-1)+fx*dot(ix+1,iy+1,u-1,v-1);
        height[j*size+i]+=amplitude*(a+(b-a)*fy);
      }
    }
  }
  for(let i=0;i<data.length;i++)data[i]=Math.round(255*THREE.MathUtils.clamp(.5+height[i],0,1));
  const tex=new THREE.DataTexture(data,size,size,THREE.RedFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipMapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

function makeSky(east) {
  const uniforms = {
    uCloud: { value: cloudSheet() },
    uWind: { value: 0 },
    uMoisture: { value: east ? 1 : 0 },
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uMist: { value: new THREE.Color() },
    uSolar: { value: new THREE.Vector3() },
    uPeriod: { value: 0 },
    uDay: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCloud;
      uniform vec3 uZenith;
      uniform vec3 uHorizon, uMist, uSolar;
      uniform float uPeriod, uDay, uWind, uMoisture;
      varying vec3 vDir;
      float hashSky(vec2 p){ return fract(sin(dot(p,vec2(41.3,281.8)))*3843.31); }
      float skyNoise(vec2 uv){
        vec2 cell=floor(uv), t=fract(uv);t=t*t*(3.-2.*t);
        return mix(mix(hashSky(cell),hashSky(cell+vec2(1,0)),t.x),
          mix(hashSky(cell+vec2(0,1)),hashSky(cell+vec2(1)),t.x),t.y);
      }
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(uHorizon, uZenith, pow(h, 0.55));
        vec2 p = normalize(vDir).xz/(.08+h)*vec2(1.3,3.1);
        float bank=skyNoise(p)*.5+skyNoise(2.25*p)*.28+skyNoise(5.3*p)*.15+skyNoise(11.*p)*.07;
        c=mix(c,uHorizon*1.14,smoothstep(.46,.85,bank)*.55*smoothstep(.01,.15,h));
        if (uPeriod > 0.) {
          // Match the ground fog at grazing angles. The forward scattering
          // follows the actual light, including site-specific azimuth.
          vec3 ray=normalize(vDir);
          float d=max(0.,dot(ray,uSolar));
          vec3 air=mix(uMist,uZenith,1.-exp(-(4.4-.86*uMoisture)*h));
          // Low banks recede into the haze. Intersect the view ray with
          // a curved layer to compress their bases near the horizon.
          vec2 uv=ray.xz*(.142*inversesqrt(.017+h*h))+vec2(.14,.31);
          uv.x+=uWind;
          vec2 flow=vec2(.83*uv.x+.56*uv.y,.83*uv.y-.56*uv.x);
          float weather=texture2D(uCloud,flow*.53+uMoisture*.37).r-.5;
          uv+=vec2(.053,-.082)*weather;
          float core=texture2D(uCloud,uv).r;
          float tufts=texture2D(uCloud,flow*2.3+core*.07).r-.5;
          float depth=core+.39*weather+.25*tufts+.048*uMoisture;
          float clouds=smoothstep(.524,.692,depth)*smoothstep(.005,.14,h);
          // A displaced sample approximates shadowing through the bank.
          // Thin edges warm up on the sun side, dense bases face the ground.
          float ahead=texture2D(uCloud,uv+.024*uSolar.xz).r;
          float lit=smoothstep(-.23,.21,core-ahead+.09*tufts);
          float thick=smoothstep(.54,.87,depth);
          vec3 vapour=mix(uMist*vec3(.55,.61,.72),uHorizon*1.045,
            clamp(.32+.92*lit-.44*thick,0.,1.));
          air=mix(air,vapour,clouds*(.8+.13*uMoisture));
          float sunGate=smoothstep(.0,.14,h)*(1.-.87*clouds*thick);
          air+=vec3(1.,.78,.5)*uDay*.11*pow(d,3.);
          air+=vec3(1.,.79,.55)*uDay*sunGate*
            (.31*pow(d,9.)+.85*pow(d,170.)+2.*smoothstep(.99994,.99999,d));
          c = mix(c,air,uPeriod);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), material);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  // Let the depth buffer reject obscured sky before evaluating cloud noise.
  mesh.renderOrder = 100;
  mesh.raycast = () => {};
  return { mesh, uniforms };
}

function makeStars() {
  const count = 900;
  const pos = new Float32Array(count * 3);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const u = rnd() * Math.PI * 2;
    const y = 0.08 + rnd() * 0.92;
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(u) * r * 1400, y * 1400, Math.sin(u) * r * 1400], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    color: 0xfff4dd, size: 1.6 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, // device px
    transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
  });
  const pts = new THREE.Points(g, m);
  pts.name = 'stars';
  pts.frustumCulled = false;
  pts.raycast = () => {};
  return pts;
}

// Pixel-ratio cap. A phone at DPR 3 would shade 9x the pixels of DPR 1 for a 262k-triangle textured
// scan plus up to ~120k restoration triangles; 1.5 keeps edges sharp enough at a fraction of the cost.
export function pixelRatioCap() {
  let phone = false;
  try {
    phone = window.matchMedia('(pointer: coarse)').matches
      || Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 820;
  } catch { /* old browser */ }
  return Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
}

// Close and still, phones may render at up to 2: one still frame at a time is affordable, and it
// is what makes woven and gilded texture detail readable. Moving drops back to pixelRatioCap().
export function closeUpPixelRatioCap() {
  return Math.max(pixelRatioCap(), Math.min(window.devicePixelRatio || 1, 2));
}

const _UP = new THREE.Vector3(0, 1, 0);

// Unit vector from a target towards the camera: horizontal direction `horiz` raised by `elevation` radians.
export function directionFrom(horiz, elevation) {
  const h = new THREE.Vector3(horiz.x, 0, horiz.z);
  if (h.lengthSq() < 1e-9) h.set(-1, 0, 0);
  h.normalize();
  return h.multiplyScalar(Math.cos(elevation)).setY(Math.sin(elevation)).normalize();
}

// Compass from site.json: unit horizontal vectors in the site frame. Falls back to the reference
// pack's values (north -Z, east +X) if the file has none.
export function readCompass(site) {
  const vec = (a, fallback) => {
    const v = Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)
      ? new THREE.Vector3(a[0], 0, a[2]) : fallback.clone();
    return v.lengthSq() > 1e-9 ? v.normalize() : fallback.clone();
  };
  const north = vec(site?.compass?.north, new THREE.Vector3(0, 0, -1));
  // east = north x up (right-handed, +Y up): north -Z gives east +X.
  const derivedEast = north.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const east = site?.compass?.east ? vec(site.compass.east, derivedEast) : derivedEast;
  return { north, east, south: north.clone().negate(), west: east.clone().negate() };
}

// Region the start camera must show, in compass terms (metres from the origin). These are the
// defaults; each site gives its own in app.json "stage" (the Dibba's covers the platform plus the
// arena ground west of it).
const DEFAULT_FRAME_REGION = { west: 45, east: 22, north: 25, south: 25, top: 9 };
// Start camera bearing: from the south-west, turned this far from due west towards south, so the
// open west front, the western stairs and the arena are seen three-quarter on.
const DEFAULT_START_BEARING_FROM_WEST = 32; // degrees
const START_ELEVATION = 30; // degrees above the horizon

export function createStage(canvas, site, options = {}) {
  const FRAME_REGION = { ...DEFAULT_FRAME_REGION, ...(options.frameRegion || {}) };
  const START_BEARING_FROM_WEST = options.startBearingFromWest ?? DEFAULT_START_BEARING_FROM_WEST;
  const targetMaxY = options.targetMaxY ?? TARGET_MAX_Y;
  // A site may adjust a period's light (app.json "stage.looks": { glory: { hemiI: 1.5 } }).
  const looks = {};
  for (const k of Object.keys(LOOKS)) looks[k] = { ...LOOKS[k], ...((options.looks || {})[k] || {}) };
  if (site.id === 'belur-chennakeshava') {
    Object.assign(looks.glory, { zenith: '#507c99', horizon: '#fffae9', fog: '#c9d4d4' });
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatioCap());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // only affects lit restoration materials
  renderer.toneMappingExposure = 1;
  renderer.xr.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 4000);

  // World content that should move/scale together in AR.
  const monumentRoot = new THREE.Group();
  monumentRoot.name = 'monument';
  scene.add(monumentRoot);

  // Backdrop additions (hidden in AR).
  const backdrop = new THREE.Group();
  backdrop.name = 'backdrop';
  scene.add(backdrop);
  const sky = makeSky(site.id === 'belur-chennakeshava');
  const stillAir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  backdrop.add(sky.mesh);
  const landscape=createHorizon(site);
  landscape.name="period-landscape";
  backdrop.add(landscape);
  const stars = makeStars();
  backdrop.add(stars);

  const groundMat = new THREE.MeshBasicMaterial({ color: 0x8f8068, toneMapped: false });
  const groundBase = new THREE.Color(0x8f8068);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  // The surveyed court level is above parts of the scan, including the tank.
  ground.position.y = Math.min(site.groundY ?? -8, site.bounds?.min?.[1] ?? Infinity) - 0.6;
  ground.name = 'ground';
  ground.raycast = () => {};
  backdrop.add(ground);

  // Fade distant ground into the horizon as the camera moves.
  const fogRange = { near: 110, far: 520 };
  scene.fog = new THREE.Fog(0xd6dbd6, fogRange.near, fogRange.far);

  const hemi = new THREE.HemisphereLight(0xd4e4ff, 0x8c7556, 1);
  scene.add(hemi);
  // A cool skylight from the open court gives shaded faces and folds shape.
  const bounce=new THREE.DirectionalLight(0xd3e5ff,.6);
  const skyFill=bounce.color.clone();
  bounce.position.set(-.46,.65,.86);
  scene.add(bounce);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(-45, 70, 35);
  scene.add(sun);
  scene.add(sun.target);

  // Sun shadows over the whole framed region. The shadow map is drawn only when asked
  // (refreshShadows), not every frame: nothing that casts a shadow moves by day, so one
  // drawing per period change is enough and costs a phone almost nothing afterwards.
  const shadowR = Math.max(FRAME_REGION.west, FRAME_REGION.east, FRAME_REGION.north, FRAME_REGION.south) + (options.shadowMargin ?? 15);
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.position.copy(new THREE.Vector3(...(options.sunFrom || [-45, 70, 35])).normalize().multiplyScalar(260));
  const originalSun = sun.position.clone();
  // Morning study. Turn the light farther across the east-facing carved
  // jambs at Belur. Preserve the site's original bearing in the scan view.
  const morningSun = site.id === 'belur-chennakeshava'
    ? new THREE.Vector3(47,39,71).setLength(260) : new THREE.Vector3(-77,41,49).setLength(260);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -shadowR, right: shadowR, top: shadowR, bottom: -shadowR, near: 20, far: 520 });
  sun.shadow.camera.updateProjectionMatrix();
  function biasForFootprint(r, today) {
    // The old fixed depth offset represented 25 cm over a 500 m frustum.
    // Tie both offsets to the PCF footprint as the court map widens.
    const texel = 2 * r / sun.shadow.mapSize.x;
    const depth = sun.shadow.camera.far - sun.shadow.camera.near;
    sun.shadow.bias = today ? -.0005 : -.52 * texel / depth;
    sun.shadow.normalBias = today ? (coarse ? .053 : .031) : texel * 1.12;
  }
  // Keep the fine central shadow texels for close inspection. Widen the
  // orthographic map only when visiting the outer buildings. Hysteresis
  // avoids repeated redraws near the edge of the arena.
  let outerShadows=false;
  function followCourt(){
    const east=site.id==='belur-chennakeshava';
    const t=controls.target;
    const distant=east ? sky.mesh.position.x>(outerShadows?88:98) : Math.max(-t.x,t.z)>(outerShadows?47:60);
    if(distant===outerShadows)return;
    outerShadows=distant;
    const r=distant?178:shadowR;
    biasForFootprint(r,mode==='today');
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r});
    sun.shadow.camera.updateProjectionMatrix();
    refreshShadows();
  }
  let shadowFrames = 0;
  function refreshShadows(frames = 2) { shadowFrames = Math.max(shadowFrames, frames); }

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.9;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = 260;
  // Upward sightlines are intentional at eye level. The ground guard below
  // limits camera height independently of the distance to the subject.
  controls.screenSpacePanning = false; // pan along the ground
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  const panLimit = Math.max(
    Math.abs(site.bounds?.min?.[0] ?? 40), Math.abs(site.bounds?.max?.[0] ?? 40),
    FRAME_REGION.west, FRAME_REGION.east, FRAME_REGION.north, FRAME_REGION.south, options.panLimit ?? 40,
  );
  // Orbit-centre limits (the orbit view only runs with the monument root at identity, so site
  // frame = world here). The target may sit just under the ground, but the camera may not.
  function clampTarget(t) {
    t.x = THREE.MathUtils.clamp(t.x, -panLimit, panLimit);
    t.z = THREE.MathUtils.clamp(t.z, -panLimit, panLimit);
    t.y = THREE.MathUtils.clamp(t.y, (site.groundY ?? -8) - 0.5, targetMaxY);
    return t;
  }
  let lastMotion = 0; // performance.now() of the last camera change
  controls.addEventListener('change', () => {
    clampTarget(controls.target);
    const minY = (site.groundY ?? -8) + CAMERA_MIN_ABOVE_GROUND;
    if (camera.position.y < minY) { // OrbitControls re-reads the position on its next update
      camera.position.y = minY;
      camera.lookAt(controls.target);
    }
    lastMotion = performance.now();
  });

  // ---- framing ----
  // insets: { top, bottom } in CSS px of screen covered by UI. We shift the projection centre
  // (setViewOffset) so the monument sits in the free area, and fit the distance to that area.
  let insets = { top: 0, bottom: 0 };
  let userMoved = false;
  const groundY = site.groundY ?? -8;
  const compass = readCompass(site);

  // Corners of the framed region in the site frame, built from the compass so a different
  // orientation in site.json moves the camera with it.
  const R = FRAME_REGION;
  const regionCorners = [];
  for (const e of [-R.west, R.east]) {
    for (const n of [-R.south, R.north]) {
      for (const y of [groundY, R.top]) {
        regionCorners.push(new THREE.Vector3().addScaledVector(compass.east, e).addScaledVector(compass.north, n).setY(y));
      }
    }
  }
  const startTarget = new THREE.Vector3()
    .addScaledVector(compass.east, (R.east - R.west) / 2)
    .addScaledVector(compass.north, (R.north - R.south) / 2)
    .setY(groundY * 0.45);
  // Unit vector from the target towards the camera.
  const bearing = THREE.MathUtils.degToRad(START_BEARING_FROM_WEST);
  const elevation = THREE.MathUtils.degToRad(START_ELEVATION);
  const startHoriz = compass.west.clone().multiplyScalar(Math.cos(bearing))
    .addScaledVector(compass.south, Math.sin(bearing)).normalize();
  const startDir = startHoriz.clone().multiplyScalar(Math.cos(elevation)).setY(Math.sin(elevation)).normalize();
  // Azimuth in the convention dir = (sin a, ., cos a); AR uses it to turn the model the same way.
  const startAzimuth = Math.atan2(startHoriz.x, startHoriz.z);

  // The canvas shows rows k..k+h of a virtual frame of height h+k, which moves the projection
  // centre up by k/2 px into the middle of the free area. aspect and fov describe the VIRTUAL frame,
  // so they are scaled to keep BASE_FOV over the visible height and avoid stretching.
  let onFoot = false;
  function footCamera(enabled) {
    onFoot = enabled;
    applyViewOffset(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  }
  function applyViewOffset(w, h) {
    if (onFoot) {
      camera.clearViewOffset();
      camera.aspect = w / h;
      camera.fov = THREE.MathUtils.clamp(78 - 14 * w / h, 48, 72);
      camera.updateProjectionMatrix();
      return;
    }
    const k = Math.max(0, Math.round(insets.bottom - insets.top));
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
    if (k > 0 && k < h * 0.6) {
      const H = h + k;
      camera.aspect = w / H;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((tanHalf * H) / h));
      camera.setViewOffset(w, H, 0, k, w, h);
    } else {
      camera.aspect = w / h;
      camera.fov = BASE_FOV;
      camera.clearViewOffset();
    }
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }

  function startView(w, h) {
    // Field of view is BASE_FOV over the visible canvas height; tanPerPx converts pixels to view angle.
    const tanPerPx = (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2)) / h;
    const freeH = Math.max(h * 0.35, h - insets.top - insets.bottom);
    const tanV = (tanPerPx * freeH) / 2;
    const tanH = (tanPerPx * w) / 2;
    // Camera basis looking along -startDir. For each corner, with rel = corner - target:
    // depth = dist - rel.d, and it fits when |rel.r| <= tanH * depth and |rel.u| <= tanV * depth.
    const fwd = startDir.clone().negate();
    const right = fwd.clone().cross(THREE.Object3D.DEFAULT_UP).normalize();
    const up = right.clone().cross(fwd);
    const rel = new THREE.Vector3();
    let dist = controls.minDistance;
    for (const c of regionCorners) {
      rel.subVectors(c, startTarget);
      const along = rel.dot(startDir);
      dist = Math.max(dist, along + Math.abs(rel.dot(right)) / tanH, along + Math.abs(rel.dot(up)) / tanV);
    }
    dist *= 1.02;
    return { position: startTarget.clone().addScaledVector(startDir, dist), target: startTarget.clone() };
  }

  function setFogFor(dist) {
    // Keep the foreground clear and leave room for the far wall in an overview.
    fogRange.near = dist + Math.min(0.45 * shadowR, 0.16 * dist);
    fogRange.far = fogRange.near + 2.15 * shadowR + 0.32 * dist;
    if (landscape.visible) {
      // Leave the near court clear. On a hill view, moving the orbit target
      // toward the horizon should not clear the entire intervening valley.
      const dry = site.id === 'mahanavami-dibba';
      // Use eye height for aerial clarity. Looking farther down an
      // unchanged street should not remove the atmosphere between bays.
      const rise = Math.max(0, sky.mesh.position.y-groundY-4);
      fogRange.near = (dry ? 14 : 9) + rise*.97;
      fogRange.far = fogRange.near + (dry ? 436 : 392) + .16*rise;
    }
    if (scene.fog) { scene.fog.near = fogRange.near; scene.fog.far = fogRange.far; }
  }

  // Camera view that fits a WORLD-space box into the free part of the screen, looking along -dir
  // (dir points from the box towards the camera). Same exact corner fit as startView: for each
  // corner, rel = corner - centre, it fits when |rel.r| <= tanH * depth and |rel.u| <= tanV * depth,
  // with depth = dist - rel.d. `margin` > 1 leaves room around the box. `rightInsetPx` is screen
  // width covered on the right (the side card on wide screens): the box is fitted to the rest and
  // the orbit target moved right so the box sits in the middle of the uncovered part.
  function viewForBox(box, { dir, margin = 1.2, rightInsetPx = 0 } = {}) {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const tanPerPx = (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2)) / h;
    const freeH = Math.max(h * 0.35, h - insets.top - insets.bottom);
    const freeW = Math.max(w * 0.4, w - Math.max(0, rightInsetPx));
    const tanV = (tanPerPx * freeH) / 2;
    const tanH = (tanPerPx * freeW) / 2;
    const d = (dir && dir.lengthSq() > 1e-9 ? dir.clone() : startDir.clone()).normalize();
    const fwd = d.clone().negate();
    const right = fwd.clone().cross(_UP);
    if (right.lengthSq() < 1e-9) right.set(1, 0, 0);
    right.normalize();
    const up = right.clone().cross(fwd);
    const centre = box.getCenter(new THREE.Vector3());
    const rel = new THREE.Vector3();
    let dist = MIN_DISTANCE * 1.1;
    for (let i = 0; i < 8; i++) {
      rel.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
      const along = rel.dot(d);
      dist = Math.max(
        dist,
        along + (Math.abs(rel.dot(right)) * margin) / tanH,
        along + (Math.abs(rel.dot(up)) * margin) / tanV,
        along + camera.near * 2, // never put a corner behind the near plane
      );
    }
    dist = Math.min(dist, controls.maxDistance);
    // A point x metres right of the optical axis at depth dist shows x / (tanPerPx * dist) px right of
    // centre; the free area's centre is rightInsetPx / 2 px left of the canvas centre.
    const target = centre.clone().addScaledVector(right, (Math.max(0, rightInsetPx) / 2) * tanPerPx * dist);
    clampTarget(target);
    const position = target.clone().addScaledVector(d, dist);
    // Keep the camera above the ground (in world space: groundY carried through the monument root).
    const groundW = monumentRoot.localToWorld(new THREE.Vector3(0, groundY, 0)).y;
    position.y = Math.max(position.y, groundW + Math.max(1.2, CAMERA_MIN_ABOVE_GROUND));
    return { position, target };
  }

  // Animated camera move. The orbit target moves in a straight line; the camera's offset from it
  // is interpolated in spherical coordinates (angle by shortest turn, distance geometrically), so
  // the camera swings round and closes in instead of cutting through the stone.
  const reduceMotion = (() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return null; }
  })();
  let viewTween = null;
  function startTween(toP, toT, { duration = 1, reframeAfter = false } = {}) {
    const fromP = camera.position.clone();
    const fromT = controls.target.clone();
    // Consume any remaining drag inertia before it can move a requested pose,
    // especially when reduced motion takes the camera there in one frame.
    if (controls.enableDamping) {
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = true;
      camera.position.copy(fromP);
      controls.target.copy(fromT);
      camera.lookAt(fromT);
    }
    const s0 = new THREE.Spherical().setFromVector3(fromP.clone().sub(fromT));
    const s1 = new THREE.Spherical().setFromVector3(toP.clone().sub(toT));
    let dTheta = s1.theta - s0.theta;
    dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
    viewTween = {
      t: 0, duration: reduceMotion?.matches ? 0 : duration, reframeAfter,
      fromT, toT: toT.clone(), toP: toP.clone(),
      r0: Math.max(1e-3, s0.radius), r1: Math.max(1e-3, s1.radius),
      phi0: s0.phi, dPhi: s1.phi - s0.phi, theta0: s0.theta, dTheta,
    };
    userMoved = true;
  }
  const _sph = new THREE.Spherical(), routePoint = new THREE.Vector3();
  function stepTween(dt) {
    const v = viewTween;
    v.t = v.duration > 0 ? Math.min(1, v.t + dt / v.duration) : 1;
    const x = v.t;
    const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; // ease in-out cubic
    if (v.route) {
      const seconds = x * v.duration;
      const i = v.route.findIndex(row => row[0] >= seconds);
      const a = v.route[Math.max(0,i-1)], b = v.route[i];
      const u = i > 0 ? (seconds-a[0])/(b[0]-a[0]) : 0;
      // Linear travel keeps the eye above each riser. Ease the gaze separately.
      camera.position.fromArray(a,1).lerp(routePoint.fromArray(b,1),u);
      controls.target.fromArray(a,4).lerp(routePoint.fromArray(b,4),u*u*(3-2*u));
      // Preserve the eye when OrbitControls enforces its minimum radius.
      routePoint.subVectors(controls.target,camera.position);
      if (routePoint.lengthSq()<MIN_DISTANCE**2)
        controls.target.copy(camera.position).add(routePoint.setLength(MIN_DISTANCE+.001));
    } else {
      controls.target.lerpVectors(v.fromT, v.toT, e);
    }
    if (v.t >= 1) {
      camera.position.copy(v.toP);
    } else if (!v.route) {
      _sph.set(v.r0 * Math.pow(v.r1 / v.r0, e), v.phi0 + v.dPhi * e, v.theta0 + v.dTheta * e);
      camera.position.setFromSpherical(_sph).add(controls.target);
    }
    camera.lookAt(controls.target);
    lastMotion = performance.now();
    if (v.t >= 1) {
      viewTween = null;
      userMoved = !v.reframeAfter; // after "whole site", a resize may re-frame again
    }
  }

  function flyTo(view, opts = {}) {
    if (renderer.xr.isPresenting || !view) return;
    startTween(view.position, view.target, { duration: opts.duration ?? 1 });
    // Walk at eye level along the model route without an orbit through masonry.
    // The ordinary view pose is the destination for reduced motion.
    if (opts.route && !reduceMotion?.matches) {
      viewTween.route = opts.route;
      viewTween.duration = opts.route.at(-1)[0];
    }
  }

  // Use a common opening shot across periods. Width and height are the
  // desired spans in metres on the plane through the target, inside the UI.
  let framingWhole = false;
  function frame({ animate = false, whole = false } = {}) {
    framingWhole = whole;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const v = startView(w, h);
    const dist = v.position.distanceTo(v.target);
    const opening = options.openingView ?? options.scanView;
    if (!whole && opening) {
      const freeH = Math.max(h * 0.35, h - insets.top - insets.bottom);
      const span = Math.max(opening.width * h / w, opening.height * h / freeH);
      const distance = span / (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2));
      const dir = directionFrom(startHoriz, THREE.MathUtils.degToRad(opening.elevation));
      v.target.fromArray(opening.target);
      v.position.copy(v.target).addScaledVector(dir, distance);
    }
    // Always allow zooming out to the full site.
    controls.maxDistance = Math.max(260, dist * 1.6);
    if (!animate) {
      camera.position.copy(v.position);
      controls.target.copy(v.target);
      controls.update();
      return;
    }
    startTween(v.position, v.target, { duration: 1, reframeAfter: true });
  }

  // ---- render resolution and depth range ----
  let hiRes = false;
  // Reduce fill cost on sustained slow frames, recover gradually. Ignore
  // startup, idle tabs, and XR where the device owns its render target.
  let ceiling=2, samples=0, elapsed=0;
  function adapt(dt){
    if(!coarse || renderer.xr.isPresenting || dt<=0 || document.hidden)return;
    elapsed+=dt;
    if(++samples<48)return;
    const mean=elapsed/samples;
    elapsed=0; samples=0;
    const next=mean>.041?Math.max(1,ceiling-.25):mean<.021?Math.min(2,ceiling+.25):ceiling;
    if(next!==ceiling){
      ceiling=next;
      const ratio=currentPixelRatio();
      if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    }
  }
  function currentPixelRatio() {
    return Math.min(ceiling,hiRes ? closeUpPixelRatioCap() : pixelRatioCap());
  }
  // Raise the pixel ratio only once the view has been still for HIRES_STILL_MS while close; drop
  // it on the first moving frame. setPixelRatio resizes (and clears) the drawing buffer, but it runs
  // inside the animation frame before render(), so no blank frame is ever presented. The switch
  // happens at most once per start/stop of motion, never per frame.
  function updatePixelRatio() {
    const close = camera.position.distanceTo(controls.target) <= HIRES_DISTANCE;
    const still = !onFoot && !viewTween && performance.now() - lastMotion > HIRES_STILL_MS;
    const want = close && still;
    if (want === hiRes) return;
    hiRes = want;
    const pr = currentPixelRatio();
    if (pr !== renderer.getPixelRatio()) renderer.setPixelRatio(pr);
  }
  // Near plane follows the zoom: 0.5 m from afar (best depth precision for the scan against the
  // ground disc), down to 5 cm when the camera is within a couple of metres of a surface.
  function updateNear() {
    const dTarget = camera.position.distanceTo(controls.target);
    const dGround = camera.position.y - groundY;
    const near = onFoot ? .075 : THREE.MathUtils.clamp(Math.min(dTarget * 0.04, dGround * 0.25), 0.05, 0.5);
    if (Math.abs(near - camera.near) > camera.near * 0.05) {
      camera.near = near;
      camera.updateProjectionMatrix(); // keeps the view offset set by applyViewOffset
    }
  }

  function resize() {
    if (renderer.xr.isPresenting) return; // three refuses setSize during XR
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(currentPixelRatio());
    renderer.setSize(w, h, false);
    applyViewOffset(w, h);
    if (!userMoved) frame({ whole: framingWhole });
  }

  // Once the UI is populated, period labels and captions may wrap differently.
  // Keep the same projection for comparisons until the viewport itself changes.
  let lockedSize = null;
  function lockInsets() {
    lockedSize = [canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight];
  }
  function setInsets(next) {
    if (renderer.xr.isPresenting) return;
    if (lockedSize) {
      const [w, h] = lockedSize;
      if (w === (canvas.clientWidth || window.innerWidth) && h === (canvas.clientHeight || window.innerHeight)) return;
      lockInsets();
    }
    insets = next;
    resize();
  }

  controls.addEventListener('start', () => { userMoved = true; viewTween = null; });

  // ---- atmosphere ----
  const current = lookToState(looks.today);
  let from = cloneState(current);
  let to = cloneState(current);
  let tMode = 1;
  let mode = 'today';
  let backdropVisible = true;

  function setMode(next, { instant = false } = {}) {
    if (!looks[next]) return;
    if (viewTween?.route) viewTween = null;
    mode = next;
    renderer.toneMapping = next === 'today' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;
    sun.position.copy(next === 'glory' ? morningSun : originalSun);
    biasForFootprint(outerShadows ? 178 : shadowR, next === 'today');
    from = cloneState(current);
    to = lookToState(looks[next]);
    tMode = instant ? 1 : 0;
    if (instant) lerpState(current, from, to, 1);
    applyLook();
    // By day the sun casts shadows; the festival night is lit by torches, which cast none here.
    sun.castShadow = next !== 'festival';
    refreshShadows(3);
  }

  function applyLook() {
    landscape.visible = mode !== 'today';
    sky.uniforms.uZenith.value.copy(current.zenith);
    sky.uniforms.uHorizon.value.copy(current.horizon);
    sky.uniforms.uMist.value.copy(current.fog);
    sky.uniforms.uSolar.value.copy(sun.position).normalize();
    sky.uniforms.uPeriod.value = 1-current.scanAlpha;
    sky.uniforms.uDay.value = 1-current.stars;
    if (scene.fog) scene.fog.color.copy(current.fog);
    sun.color.copy(current.sun);
    sun.intensity = current.sunI;
    hemi.color.copy(current.hemiSky);
    hemi.groundColor.copy(current.hemiGround);
    const daylight = (1-current.scanAlpha)*(1-current.stars);
    // The open courts return light from below the eaves. Aim the
    // bounce across the east-facing relief and along the western arcade.
    const eastCourt=site.id==='belur-chennakeshava';
    bounce.position.set(-.46,.65,.86).lerp(eastCourt
      ? new THREE.Vector3(.62,-.16,-.77) : new THREE.Vector3(-.32,.18,-.83),daylight);
    hemi.intensity = current.hemiI*(.84-.208*daylight);
    bounce.intensity = current.hemiI*(.49+daylight*(eastCourt?.16:.085));
    // Cool indirect light in the eastern sun's shadow. Retain warmth
    // at night for the small pool of light beneath each torch.
    bounce.color.set(0xd6e5ff).lerp(current.sun,.18*current.stars+(eastCourt?.46:.18)*daylight).lerp(skyFill,current.scanAlpha);
    renderer.toneMappingExposure = current.exposure*(.94+.086*daylight);
    stars.material.opacity = current.stars*.72;
    stars.visible = current.stars > 0.01;
    groundMat.color.copy(groundBase).multiply(current.scanTint);
    if (backdropVisible) renderer.setClearColor(current.horizon, 1);
  }

  function update(dt) {
    adapt(dt);
    // Keep the sky dome and stars centred on the camera so the horizon never shifts.
    // WebXRManager stores the current device view in rig-local units.
    // Apply the rig once, before rendering updates the camera matrices.
    if (renderer.xr.isPresenting && camera.parent) {
      sky.mesh.position.copy(renderer.xr.getCamera().position);
      camera.parent.localToWorld(sky.mesh.position);
    } else camera.getWorldPosition(sky.mesh.position);
    stars.position.copy(sky.mesh.position);
    if (!stillAir && landscape.visible && backdropVisible) sky.uniforms.uWind.value += dt*.00036;
    if (renderer.xr.isPresenting && landscape.visible && backdropVisible) setFogFor(0);
    if (tMode < 1) {
      tMode = Math.min(1, tMode + dt / TRANSITION_S);
      const e = tMode * tMode * (3 - 2 * tMode);
      lerpState(current, from, to, e);
      applyLook();
    }
    followCourt();
    if (shadowFrames > 0) {
      renderer.shadowMap.needsUpdate = true;
      shadowFrames--;
    }
    if (renderer.xr.isPresenting) return; // XR drives the camera, depth range and resolution
    if (viewTween) stepTween(dt);
    setFogFor(camera.position.distanceTo(controls.target));
    updateNear();
    updatePixelRatio();
  }

  // Backdrop on/off (AR). Background must be transparent in AR so the camera feed shows.
  function setBackdropVisible(on) {
    backdropVisible = on;
    backdrop.visible = on;
    scene.fog = on ? new THREE.Fog(current.fog.clone(), fogRange.near, fogRange.far) : null;
    if (on) renderer.setClearColor(current.horizon, 1);
    else renderer.setClearColor(0x000000, 0);
  }

  function setGroundColor(color) {
    groundBase.copy(color);
    applyLook();
  }

  // CSS pixels per metre on the plane through the orbit target, facing the camera. The visible
  // canvas height h spans BASE_FOV whether or not a view offset is active (see applyViewOffset),
  // so at depth D it covers 2 * D * tan(BASE_FOV / 2) metres. The target is on the optical axis
  // (OrbitControls looks at it), so its depth is the camera-target distance.
  function pixelsPerMetreAtTarget() {
    const h = canvas.clientHeight || window.innerHeight;
    const D = camera.position.distanceTo(controls.target);
    if (!(D > 0) || !(h > 0)) return 0;
    return (h * camera.zoom) / (2 * D * Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2));
  }

  setMode('today', { instant: true });

  return {
    renderer, scene, camera, controls, monumentRoot, backdrop, sun, hemi, compass, startAzimuth,
    startHoriz: startHoriz.clone(),
    get mode() { return mode; },
    get look() { return current; },
    get flying() { return !!viewTween; },
    footCamera, setMode, update, resize, setInsets, lockInsets, frame, setBackdropVisible, setGroundColor, pixelsPerMetreAtTarget,
    viewForBox, flyTo, refreshShadows,
    markUserMoved() { userMoved = true; viewTween = null; },
  };
}

// An artistic backdrop beyond the scanned area. No specific peaks identified.
function createHorizon(site){
  const rocky=site.id==='mahanavami-dibba';
  // Clear the western audience hall and the southern water system.
  const d=rocky?235:210;
  let seed=2477;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const temp=new THREE.Object3D();
  const g=new THREE.IcosahedronGeometry(1,1);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const k=1+.115*Math.sin(5*x+3*z)*Math.cos(6*y-2*z)+.067*Math.sin(7*z+4*y);
    p.setXYZ(i,x*k,y*k,z*k);
  }
  g.computeVertexNormals();
  const mat=weatherSurface(new THREE.MeshStandardMaterial({roughness:1}));
  // Modern regional heights with illustrative ground cover. Evaluate colour in
  // Cartesian coordinates so valleys and spurs cross the annular mesh
  // instead of following concentric waves around the visitor.
  const group=new THREE.Group();
  const rocks=[],branches=[],leaves=[],fronds=[],distant=[];
  const sides=192, rows=16, turn=2*Math.PI;
  const inner=rocky?.74:.82, span=1.42;
  const terrain=new THREE.PlaneGeometry(1,1,sides,rows);
  const tp=terrain.attributes.position, colours=[];
  const apronTint=new THREE.Color('#ad9270');
  const low=new THREE.Color(rocky?'#9c7750':'#877751');
  const high=new THREE.Color(rocky?'#c8916e':'#859050');
  const scrub=new THREE.Color(rocky?'#77763b':'#4c6238');
  const smooth=(lo,hi,t)=>THREE.MathUtils.smoothstep(t,lo,hi);
  // 35 × 35 elevation samples, decimetres, already rotated into site axes.
  // Keep the near, level court and compress depressions above its flat skirt.
  for(let i=0;i<tp.count;i++){
    // Repeat the first sample exactly at the closing edge.
    const a=-turn*((i%(sides+1))%sides)/sides, t=Math.floor(i/(sides+1))/rows;
    const r=d*(inner+t*span), x=r*Math.cos(a),z=r*Math.sin(a);
    const u=x/d, v=z/d;
    const spur=.50+.22*Math.sin(4*u+2*v)+.18*Math.cos(7*v-2*u+.6*Math.cos(8*u))
      +.09*Math.sin(13*u+8*v)+.052*Math.cos(21*v-15*u);
    const cover=smooth(.06,.88,.44+.28*Math.sin(8*u+4*v)+.22*Math.cos(15*v-7*u)
      +.13*Math.sin(27*u+10*v));
    // Keep the first row below the existing flat ground and clear of
    // the enclosure. Farther out, exposed ridges rise above softer slopes.
    const y=regionalRise(THREE,rocky,x,z,t);
    tp.setXYZ(i,x,site.groundY+y,z);
    // Ease the tint into the packed earth apron before the first
    // regional ridge emerges. Stagger the transition with the valleys.
    const tint=low.clone().lerp(high,smooth(.08,.91,spur))
      .lerp(scrub,cover*(rocky?.53:.85));
    const apron=1-smooth(.035,.26,t+.08*(spur-.5));
    tint.lerp(apronTint,apron);
    colours.push(tint.r,tint.g,tint.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  terrain.computeVertexNormals();
  const hills=new THREE.Mesh(terrain,weatherSurface(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),'earth'));
  hills.raycast=()=>{};
  group.add(hills);
  // Place the roots against the same triangle as the rendered hillside.
  // PlaneGeometry divides each quad along its lower-left / upper-right edge.
  function soil(x,z){
    const a=(-Math.atan2(z,x)/turn+1)%1*sides;
    const b=(Math.hypot(x,z)/d-inner)*rows/span;
    if(b<=0 || b>=rows)return 0;
    const i=Math.floor(b)*(sides+1)+Math.floor(a), j=i+sides+1;
    const u=a%1,v=b%1;
    const y=u+v<=1 ? tp.getY(i)*(1-u-v)+tp.getY(i+1)*u+tp.getY(j)*v :
      tp.getY(j+1)*(u+v-1)+tp.getY(i+1)*(1-v)+tp.getY(j)*(1-u);
    return Math.max(0,y-site.groundY);
  }
  function place(list,x,y,z,w,h,depth,angle,tilt,colour){
    temp.position.set(x,site.groundY+y,z);
    temp.scale.set(w,h,depth);
    temp.rotation.set(0,angle,tilt);
    temp.updateMatrix();
    list.push([temp.matrix.clone(),new THREE.Color(colour).multiplyScalar(.69+rand()*.5)]);
  }
  // Broken groups with open intervals, rather than a perimeter of
  // identically sized trees or upright stones. Keep the remote silhouettes
  // in a single low-detail instanced draw.
  for(let k=0;k<(rocky?24:19);k++){
    const angle=turn*rand(),radius=d*(1.06+.69*rand());
    const count=rocky?12:10;
    const axis=turn*rand(), spread=10+rand()*23, mass=.66+rand()*.83;
    for(let j=0;j<count;j++){
      const along=(rand()-.5)*spread,across=(rand()-.5)*spread*.54;
      const x=radius*Math.cos(angle)+along*Math.cos(axis)-across*Math.sin(axis);
      const z=radius*Math.sin(angle)+along*Math.sin(axis)+across*Math.cos(axis);
      if(occupied(rocky,x,z,4))continue;
      const s=(1.7+rand()*5.4)*mass;
      const h=s*(rocky?.45+rand()*.63:.67+rand()*.38);
      place(distant,x,soil(x,z)+h*.19,z,s*(.8+rand()*.84),h,s,axis+.52*rand(),
        (rand()-.5)*.45,rocky?(rand()<.32?'#856249':'#b8825d'):(rand()<.35?'#66713c':'#49572d'));
    }
  }
  scatter(g,distant,mat);
  // Near outcrops share a fracture direction. Each grove has a loose
  // centre and a mix of size classes, with scrub around the exposed roots.
  let centre,radius,axis;
  for(let i=0;i<76;i++){
    if(i%4===0){centre=turn*rand(); radius=d*(.88+.28*rand()); axis=turn*rand();}
    const a=centre+(rand()-.5)*.33,r=radius+12*(rand()-.5);
    const x=r*Math.cos(a),z=r*Math.sin(a), base=soil(x,z);
    if(occupied(rocky,x,z,4))continue;
    if(rocky && rand()<.67){
      const scale=.54+rand()*.9;
      const offset=scale*(2.8+rand()*2.2);
      const sx=x+offset*Math.cos(axis), sz=z+offset*Math.sin(axis);
      place(rocks,sx,soil(sx,sz)+.48*scale,sz,4.1*scale,1.8*scale,2.6*scale,axis,.18,'#9c704d');
      const n=1+Math.floor(rand()*4);
      let top=base-.72,px=x,pz=z;
      for(let k=0;k<n;k++){
        const s=scale*(1-k/(n+1))*(3.6+rand()*1.7);
        const h=s*(.32+.41*rand());
        place(rocks,px,top+h,pz,s,h,s*(.59+rand()*.44),axis+.35*rand(),
          .32*rand()-.16,rand()<.25?'#9d7252':'#be8a63');
        top+=h*1.55;
        px+=(rand()-.5)*s*.76; pz+=(rand()-.5)*s*.76;
      }
      continue;
    }
    const size=rocky?.62+rand()*.61:.81+rand();
    // Low growth interrupts the exposed line where the trunks meet earth.
    const shrubs=2+Math.floor(rand()*5);
    for(let j=0;j<shrubs;j++){
      const w=.51+rand()*2, sx=x+rand()*10-5, sz=z+rand()*9-4;
      place(leaves,sx,soil(sx,sz)+.31*w,sz,w*1.32,w*.75,w,a+j,.24*rand(),rocky?'#737336':'#4e622e');
    }
    if(rand()<(rocky?.3:.24)){
      const h=10+rand()*8, lean=(rand()-.5)*.29;
      const dx=-Math.sin(lean)*h,dy=Math.cos(lean)*h;
      place(branches,x+dx/2,base+dy/2-.3,z,.22,h,.22,0,lean,'#70513b');
      for(let j=0;j<15;j++){
        const length=3.4+1.9*rand();
        place(fronds,x+dx,base+dy-.3,z,length,length,length,j*2.4,1.1-j*.085,
          j<6?'#85903a':j<12?'#50622c':'#66552a');
      }
      continue;
    }
    const lean=(rand()-.5)*.19;
    place(branches,x,base+3*size-.4,z,.23*size,7*size,.23*size,0,lean,'#66513c');
    const lobes=5+Math.floor(rand()*4), width=.71+.49*rand();
    for(let j=0;j<lobes;j++){
      const c=axis+j*2.4+.33*rand(),k=j===0?0:(1.73+.71*rand())*size*width;
      const ex=x+k*Math.cos(c)-5*lean*size,ez=z+k*Math.sin(c);
      place(leaves,ex,base+(j===0?8:5.5+1.9*rand())*size,ez,2.9*size*width,(1.3+rand())*size,2.6*size*width,c,.18*rand(),rocky?'#77793c':'#536937');
      if(j%2)place(branches,(x+ex)/2,base+5*size,(z+ez)/2,.12*size,4.3*size,.12*size,-c,-.68,'#664938');
    }
  }
  function scatter(geo,list,material){
    if(!list.length)return;
    const mesh=new THREE.InstancedMesh(geo,material,list.length);
    list.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col);});
    mesh.raycast=()=>{};
    group.add(mesh);
  }
  const block=new THREE.IcosahedronGeometry(1,2);
  const pos=block.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const r=Math.pow(x**4+y**4+z**4,-.25)*(.93+.07*Math.sin(4*x+3*y-z));
    pos.setXYZ(i,r*x,r*(y+.09*x),r*z);
  }
  block.computeVertexNormals();
  scatter(block,rocks,mat);
  scatter(new THREE.CylinderGeometry(.58,1,1,6),branches,mat);
  // Vary the crown edge and shade the interior at vertex cost.
  const crown=g.clone(), cp=crown.attributes.position, tone=[];
  for(let i=0;i<cp.count;i++){
    const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
    const k=1+.22*Math.sin(29*x+16*y)*Math.cos(31*z-7*y);
    cp.setXYZ(i,x*k,y*k,z*k);
    const v=.68+.31*y+.38*(k-1);
    tone.push(v,v,v*.93);
  }
  crown.computeVertexNormals();
  crown.setAttribute('color',new THREE.Float32BufferAttribute(tone,3));
  scatter(crown,leaves,weatherSurface(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),'foliage'));
  // A rolled, drooping leaf, with short gaps in the vane at the tip.
  const vane=new THREE.PlaneGeometry(1,1,10,2);
  const vp=vane.attributes.position;
  for(let i=0;i<vp.count;i++){
    const t=vp.getX(i)+.5,side=vp.getY(i)*2;
    const w=Math.sin(t*Math.PI)*(.145-((i%11)%2)*.042);
    vp.setXYZ(i,t,.35*t-.83*t*t-.55*w*Math.abs(side),side*w);
  }
  vane.computeVertexNormals();
  scatter(vane,fronds,new THREE.MeshStandardMaterial({roughness:.86,side:THREE.DoubleSide}));
  return group;
}
