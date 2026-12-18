import {reading, legendFor, detailKey, hitDetail} from '../app/evidence.js';
// Shared restoration engine: turns a site's table of element builders into
// one group with period switching, the evidence tint and the animation loop.
// A site's restoration/index.js supplies the builders and its layout;
// everything here is the same for every site.
// assembleRestoration(THREE, { builders, layout, evidence, sequence })
//   -> { group, elements, setMode, setEvidenceTint, update }
// Synchronous, no DOM, no fetch, no globals.

import { crowdDetail } from './crowd-detail.js';
import { createKit } from './kit.js';

// Shared tank shader. Local metres keep ripple size independent of tank
// dimensions and AR scale. Reuse a single existing normal texture twice.
export function tankWater(ctx,geometry,color) {
  const {THREE,mats,anim}=ctx;
  const waves=mats.library.get('ripples');
  const water=new THREE.MeshStandardMaterial({color,roughness:.235,metalness:0,normalMap:waves.normalMap});
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const bounds=new THREE.Vector4(min.x,min.z,max.x,max.z);
  const clock={value:0};
  anim.actions.push(t=>{clock.value=t;});
  water.customProgramCacheKey=()=> 'court-water-1';
  water.onBeforeCompile=shader=>{
    shader.uniforms.basinBounds={value:bounds};
    shader.uniforms.waveTime=clock;
    shader.vertexShader='varying vec2 basinXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      basinXZ=position.xz;
    `);
    shader.fragmentShader='varying vec2 basinXZ; uniform vec4 basinBounds; uniform float waveTime;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 bank=min(basinXZ-basinBounds.xy,basinBounds.zw-basinXZ);
        float edgeDistance=max(0.,min(bank.x,bank.y));
        float openWater=smoothstep(.02,1.4,edgeDistance);
        // Sheltered margin, pale shallows, darker body away from steps.
        diffuseColor.rgb *= mix(vec3(1.36,1.19,.92),vec3(.58,.73,.83),smoothstep(.16,2.8,edgeDistance))
          * (.56+.44*smoothstep(.02,.32,edgeDistance));
      `).replace('#include <normal_fragment_maps>',`
        vec2 p=vec2(basinXZ.x,-basinXZ.y);
        mat2 turn=mat2(.8,.6,-.6,.8);
        vec4 a=texture2D(normalMap,p*vec2(.154,.202)+waveTime*vec2(.011,.021))-.5;
        vec4 b=texture2D(normalMap,turn*p*.36+waveTime*vec2(-.025,.014))-.5;
        vec2 tilt=(a.xy+.62*(b.xy*turn))*(.68+1.18*openWater);
        float crest=(a.w+.54*b.w)*(.38+.62*openWater);
        diffuseColor.rgb*=1.+crest*.84;
        normal=normalize(normal+mat3(viewMatrix)*vec3(tilt.x,0.,-tilt.y));
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        #if NUM_HEMI_LIGHTS > 0
          vec3 reflectedSky=reflect(-geometryViewDir,normal);
          float angle=1.-saturate(dot(normal,geometryViewDir));
          float fresnel=.025+.65*angle*angle*angle*angle*angle;
          float horizon=dot(reflectedSky,hemisphereLights[0].direction);
          // A raised bank cuts into the reflected sky at grazing angles.
          // Fade the boundary with wave slope and distance to the rim.
          float bankLine=.69-.29*openWater+.36*crest;
          float sky=smoothstep(bankLine-.19,bankLine+.18,horizon);
          reflectedLight.indirectSpecular+=getHemisphereLightIrradiance(hemisphereLights[0],reflectedSky)
            * fresnel * (.19+.81*sky)*(1.+.73*crest);
        #endif
      `);
  };
  return water;
}

const MODES = ['today', 'glory', 'festival'];
const DEFAULT_MODES = ['glory', 'festival'];


export function assembleRestoration(THREE, { builders, layout, evidence, sequence }) {
  const kit = createKit(THREE);
  const mats = kit.materials();
  const L = layout;
  const BUILDERS = builders;
  const ctx = {
    THREE, kit, mats, L, shared: {}, modeMatrices: [],
    anim: { actions: [], sway: [], flames: [], lights: [], walkers: [] },
  };

  const evById = new Map(((evidence && evidence.elements) || []).map((e) => [e.id, e]));
  const levels = legendFor(evidence);

  const group = new THREE.Group();
  group.name = 'restoration';
  const elements = [];
  let triangles = 0;

  for (const [id, build] of BUILDERS) {
    const object = build(ctx);
    const ev = evById.get(id);
    const confidence = ev && levels[ev.confidence] ? ev.confidence : 'artistic';
    object.userData.confidence = confidence;
    object.userData.modes = ev && Array.isArray(ev.modes) ? ev.modes.slice() : DEFAULT_MODES.slice();
    object.traverse((o) => {
      if (o.isMesh) {
        o.userData.elementId = id;
        const n = kit.triangles(o.geometry);
        triangles += o.isInstancedMesh ? n * o.count : n;
      }
    });
    group.add(object);
    elements.push({ id, label: ev && ev.title ? ev.title : id, confidence, object });
  }
  group.userData.triangles = Math.round(triangles);

  // ---------------------------------------------------------------- tint
  // Swaps each mesh's material for a flat confidence colour and restores the
  // exact original material object and instance colours. The original
  // material objects are never modified, so their maps (colour, normal,
  // ORM), sheen, metalness and environment come back exactly as they were.
  const tintMats = {};
  const tintMaterial = (conf) => {
    if (!tintMats[conf]) {
      const color = (levels[conf] && levels[conf].color) || '#cccccc';
      tintMats[conf] = new THREE.MeshStandardMaterial({
        color, roughness: 0.75, metalness: 0, emissive: color, emissiveIntensity: 0.18, side: THREE.DoubleSide,
      });
    }
    return tintMats[conf];
  };
  let tinted = false;
  function setEvidenceTint(on) {
    const want = !!on;
    if (want === tinted) return;
    tinted = want;
    for (const el of elements) {
      el.object.traverse((o) => {
        if (!o.isMesh || o.userData.decoration) return;
        if (want) {
          o.userData.originalMaterial = o.material;
          o.userData.originalInstanceColor = o.isInstancedMesh ? o.instanceColor : null;
          const record = evById.get(el.id);
          // Grouped sculptures share a record but preserve each slot on tap.
          const code = hitDetail(o, 0);
          const detail = record?.details?.[detailKey(record,code)];
          o.material = tintMaterial(reading(detail?.properties ? detail : record) || el.confidence);
          if (o.isInstancedMesh) o.instanceColor = null;
        } else if (o.userData.originalMaterial) {
          o.material = o.userData.originalMaterial;
          if (o.isInstancedMesh) o.instanceColor = o.userData.originalInstanceColor;
          delete o.userData.originalMaterial;
          delete o.userData.originalInstanceColor;
        }
      });
    }
  }

  // ---------------------------------------------------------------- mode
  let mode = 'glory';
  function setMode(next) {
    mode = MODES.includes(next) ? next : 'glory';
    group.visible = mode !== 'today';
    for (const el of elements) {
      el.object.visible = mode !== 'today' && el.object.userData.modes.includes(mode);
      // Sub-groups that only belong to some modes (e.g. night-only riders).
      el.object.traverse((o) => {
        if (o !== el.object && Array.isArray(o.userData.modes)) o.visible = o.userData.modes.includes(mode);
      });
    }
    // Groups that stand in different places morning and night.
    for (const mm of ctx.modeMatrices) {
      const list = mm[mode];
      if (!list) continue;
      for (let i = 0; i < list.length; i++) mm.mesh.setMatrixAt(i, list[i]);
      mm.mesh.instanceMatrix.needsUpdate = true;
      mm.mesh.computeBoundingSphere();
    }
    const night = mode === 'festival';
    mats.setNight(night);
    for (const l of ctx.anim.lights) {
      l.visible = night;
      l.intensity = night ? l.userData.baseIntensity : 0;
    }
  }
  setMode('glory');

  // ---------------------------------------------------------------- update
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  let daylight = 0;
  const timeline=sequence?.(ctx, new Map(elements.map(e=>[e.id,e.object])));

  const detail=crowdDetail(THREE,group);
  function update(dtSeconds,camera,xrView) {
    if (!group.visible) return;
    const dt = Math.min(Math.max(Number(dtSeconds) || 0, 0), 0.1);
    // Festival effects share the procession clock, including seeks and
    // pauses. Switching back restores daylight at its previous phase.
    const night = mode === 'festival' && timeline;
    if (night) timeline.update(dt);
    else daylight += dt;
    const t = night ? timeline.time : daylight;

    for (const action of ctx.anim.actions) action(t,mode);
    // Cloth sway: a slow swing about each piece's top edge.
    for (const s of ctx.anim.sway) {
      for (let i = 0; i < s.items.length; i++) {
        const it = s.items[i];
        // A passing gust has a spatial phase and a component normal to
        // each panel. Small local ripples linger between gusts.
        const phase = t - .24*it.x - .13*it.z;
        const gust = .5 + .5*Math.sin(.71*phase + .45*Math.sin(.39*phase));
        const facing = .86*Math.sin(it.ry) + .5*Math.cos(it.ry);
        const a = it.amp * (.92*facing*gust + (.11+.22*gust)*Math.sin(2.3*phase+it.phase));
        if (s.axis === 'y') _e.set(0, it.ry + a, 0);
        else _e.set(a, it.ry, 0);
        _q.setFromEuler(_e);
        const k = it.scale || 1;
        _m.compose(_p.set(it.x, it.y, it.z), _q, _s.set(k, k, k));
        s.mesh.setMatrixAt(i, _m);
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    }

    detail(camera,xrView);
    if (mode !== 'festival') return;

    // Torch flicker: per-flame scale, shared emissive, and the few real lights.
    _q.identity();
    for (const f of ctx.anim.flames) {
      for (let i = 0; i < f.items.length; i++) {
        const it = f.items[i];
        const w = 1 + 0.12 * Math.sin(t * 9.3 + it.phase) + 0.08 * Math.sin(t * 23.1 + it.phase * 2.3);
        // A common draught with local eddies. Anchor the flame's base
        // at the wick while the tip bends and lengthens independently.
        const lean=.11+.067*Math.sin(2.4*t)+.086*Math.sin(6.7*t+it.phase);
        _q.setFromEuler(_e.set(.04*Math.sin(4.8*t+it.phase),0,-lean));
        _s.set(it.s*(2-w),it.s*2*w,it.s*(2-w));
        _p.set(0,_s.y,0).applyQuaternion(_q);
        _p.x+=it.x; _p.y+=it.y-2*it.s; _p.z+=it.z;
        _m.compose(_p,_q,_s);
        f.mesh.setMatrixAt(i, _m);
      }
      f.mesh.instanceMatrix.needsUpdate = true;
    }
    mats.flame.emissiveIntensity = 2.2 + 0.25 * Math.sin(t * 7.7) + 0.15 * Math.sin(t * 17.3);
    ctx.anim.lights.forEach((l, i) => {
      l.intensity = l.userData.baseIntensity * (1 + 0.1 * Math.sin(t * 8.1 + i * 1.3) + 0.06 * Math.sin(t * 19.7 + i));
    });
  }

  return { group, elements, setMode, setEvidenceTint, update, timeline, freezeTime(value){daylight=value;} };
}
