// Render-time care for the restoration's textured materials, so the renderer does not undo the
// detail the textures carry. Runs once, after createRestoration() and before the first render.
//
// 1. Anisotropic filtering: cloth, borders and gilding are seen at grazing angles (hangings, the
//    deck, the dais steps). Without anisotropy the mipmaps blur them to mush. Any restoration
//    texture left at the default (1) gets min(8, GPU max). Values the restoration set above 1 stay.
// 2. Reflections for metals: a physically based metal has almost no diffuse colour; it shows what
//    it reflects. With only a sun and a hemisphere light, gold (metalness 0.7) reads as dark brown
//    except at one highlight. So metal materials (metalness >= 0.1: gold, silver, brocade, jewels)
//    get a small procedural environment: three's RoomEnvironment, prefiltered once with
//    PMREMGenerator. It is set per material (material.envMap), NOT as scene.environment, so the
//    unlit scan, the non-metal restoration materials and the evidence-lens tints are untouched.
//    Its intensity follows the period (stage LOOKS[mode].env): full by day, nearly off at night.
// 3. Colour space check: colour textures should be sRGB (the restoration sets this); data
//    textures (normal, roughness, metalness) should not. Mismatches are reported, not changed.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MAX_ANISOTROPY = 8;
const METAL_MIN = 0.1;
const TEXTURE_KEYS = [
  'map', 'emissiveMap', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap',
  'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'clearcoatMap',
];
const COLOUR_KEYS = new Set(['map', 'emissiveMap', 'sheenColorMap', 'specularColorMap']);

// Static diffuse sky shelter in site coordinates. Sample the actual roof,
// deck and wall triangles on a coarse metre grid, then spread their shade
// downwards. The widening kernel approximates a cone of visible sky. This
// deliberately excludes crowds and temporary moving objects. Direct sun,
// torches and the scan are unaffected. Y slices run along texture depth.
const ARCHITECTURE = /^restoration (ashlar|frieze|flagstone|schist|cutSchist|stucco|soapstone|limePlaster|timber|belur[A-Z]\w*) /;
// Two plan sections through the feet of static architecture. The narrow
// plane preserves 5 cm detail in the halls while the wide one covers the
// principal entry courts. Both use the same site-space matrices as shelter.
function contactSheet(belur) {
  const side=1024, half=side/2;
  const data=new Uint8Array(side*side);
  const bands=belur ? [[56,.14,128],[40,.695,48]] : [[-62,-7.43,128],[-2.5,.94,52]];
  const line=new THREE.Vector3(), from=new THREE.Vector3(), to=new THREE.Vector3();
  function section(a,b,c) {
    for(let layer=0;layer<2;layer++){
      const [x,y,width]=bands[layer];
      if (Math.min(a.y,b.y,c.y)>y || Math.max(a.y,b.y,c.y)<=y)continue;
      // Find the lone vertex on one side of the section plane.
      let p=a,q=b,r=c;
      if ((a.y>y)===(b.y>y)){p=c;r=a;}
      else if ((a.y>y)===(c.y>y)){p=b;q=a;}
      from.lerpVectors(p,q,(y-p.y)/(q.y-p.y));
      to.lerpVectors(p,r,(y-p.y)/(r.y-p.y));
      const scale=side/width;
      const n=Math.max(1,Math.ceil(from.distanceTo(to)*scale*1.25));
      for(let j=0;j<=n;j++){
        line.lerpVectors(from,to,j/n);
        const u=Math.floor((line.x-x)*scale+half),v=Math.floor(line.z*scale+half/2);
        if(u>0&&u<side-1&&v>0&&v<half-1)data[(layer*half+v)*side+u]=255;
      }
    }
  }
  function finish(){
    // Two sweeps of a chamfer distance transform. Falloff is in metres.
    for(let layer=0;layer<2;layer++){
      const step=bands[layer][2]*255/(side*.85);
      const bottom=layer*half*side;
      for(const d of [1,-1]){
        const first=d===1 ? bottom+side : bottom+side*(half-1)-1;
        for(let k=0,i=first;k<side*(half-2);k++,i+=d){
          if(i%side===0 || i%side===side-1)continue;
          const prev=i-d*side;
          data[i]=Math.max(data[i],Math.max(data[i-d],data[prev])-step,
            Math.max(data[prev-1],data[prev+1])-1.414*step);
        }
      }
    }
    const map=new THREE.DataTexture(data,side,side,THREE.RedFormat);
    map.minFilter=map.magFilter=THREE.LinearFilter;
    map.needsUpdate=true;
    map.name='Foundation contact';
    return map;
  }
  return {section,finish};
}

function courtShelter(group,belur) {
  const contacts=contactSheet(belur);
  const side = 192, levels = 48, floor = -10, stride = side * side;
  const data = new Uint8Array(stride * levels);
  group.updateWorldMatrix(true,true);
  const toCourt = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const placement = new THREE.Matrix4(), transform = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  group.traverse(o => {
    if (!o.isMesh || o.userData.moving || !ARCHITECTURE.test(o.material?.map?.name || '')) return;
    const {index, attributes: {position}} = o.geometry;
    const count = index ? index.count : position.count;
    const point = (v,i) => v.fromBufferAttribute(position,index ? index.getX(i) : i).applyMatrix4(transform);
    for (let n=0; n<(o.isInstancedMesh ? o.count : 1); n++) {
      transform.multiplyMatrices(toCourt,o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(n,placement);
        transform.multiply(placement);
      }
      for (let i=0; i<count; i+=3) {
        point(a,i); point(b,i+1); point(c,i+2);
        contacts.section(a,b,c);
        // Ignore fine ornament and large ground sheets. The bounded
        // field covers the central court, with an open perimeter.
        const length2 = Math.max(a.distanceToSquared(b),a.distanceToSquared(c),b.distanceToSquared(c));
        if (length2 < .36 || length2 > 40000 || Math.max(a.y,b.y,c.y)<-8) continue;
        const steps = Math.ceil(Math.sqrt(length2)*1.5);
        for (let u=0; u<=steps; u++) for (let v=0; v<=steps-u; v++) {
          const w = steps-u-v;
          const x = Math.floor((a.x*w+b.x*u+c.x*v)/steps + side/2);
          const z = Math.floor((a.z*w+b.z*u+c.z*v)/steps + side/2);
          const y = Math.floor((a.y*w+b.y*u+c.y*v)/steps - floor);
          if (x>0 && x<side-1 && z>0 && z<side-1 && y>=0 && y<levels)
            data[y*stride+z*side+x] = 255;
        }
      }
    }
  });
  for (let y=levels-2; y>=0; y--) for (let z=1; z<side-1; z++) {
    const row = y*stride+z*side;
    for (let i=row+1; i<row+side-1; i++) {
      const j = i+stride;
      if (!data[i]) data[i] = Math.round(.91*(.36*data[j]+
        .16*(data[j-1]+data[j+1]+data[j-side]+data[j+side])));
    }
  }
  const map = new THREE.Data3DTexture(data,side,side,levels);
  map.format = THREE.RedFormat;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.name = 'Court sky shelter';
  map.needsUpdate = true;
  return {map,toCourt,contact:contacts.finish()};
}

export function prepareRestorationMaterials(renderer, group, siteId) {
  const materials = new Set();
  group?.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m) materials.add(m);
  });

  // ---- anisotropy ----
  const textures = new Set();
  let colourMismatch = 0;
  const shelter = group && renderer.capabilities?.isWebGL2 ? courtShelter(group,siteId==='belur-chennakeshava') : null;
  if (shelter) textures.add(shelter.map).add(shelter.contact);
  for (const m of materials) {
    if (ARCHITECTURE.test(m.map?.name || '')) {
      if (siteId==='belur-chennakeshava') m.defines.BELUR_COURT = 1;
      weatherSurface(m,undefined,shelter);
    }
    else if (/^restoration (earth|foliage) /.test(m.map?.name || '')) weatherSurface(m);
    for (const k of TEXTURE_KEYS) {
      const t = m[k];
      if (!t || !t.isTexture) continue;
      textures.add(t);
      const srgb = t.colorSpace === THREE.SRGBColorSpace;
      if (COLOUR_KEYS.has(k) ? !srgb : srgb) colourMismatch++;
    }
  }
  if (colourMismatch) console.warn(`restoration: ${colourMismatch} texture slot(s) with an unexpected colour space`);

  let anisotropy = 1;
  try {
    anisotropy = Math.min(MAX_ANISOTROPY, renderer.capabilities.getMaxAnisotropy() || 1);
  } catch { /* no extension */ }
  let raised = 0;
  if (anisotropy > 1) {
    for (const t of textures) {
      if (t.isData3DTexture || t.anisotropy > 1) continue; // the restoration chose a value; keep it
      t.anisotropy = anisotropy; // applied when the texture is first uploaded (before first render)
      raised++;
    }
  }

  // ---- reflections for metals ----
  const metals = [...materials].filter((m) => m.isMeshStandardMaterial && m.metalness >= METAL_MIN && !m.envMap);
  let envTexture = null;
  if (metals.length) {
    let pmrem = null;
    let room = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      room = new RoomEnvironment();
      envTexture = pmrem.fromScene(room, 0.04).texture;
      for (const m of metals) {
        m.envMap = envTexture;
        m.envMapIntensity = 1;
        m.needsUpdate = true;
      }
    } catch (e) {
      console.warn('restoration reflections skipped', e);
      envTexture = null;
    } finally {
      room?.dispose?.();
      pmrem?.dispose();
    }
  }

  let envIntensity = 1;
  return {
    textures: [...textures],
    anisotropy,
    raised,
    metalCount: envTexture ? metals.length : 0,
    // Called every frame with the stage's current env value; writes only on change.
    setEnvIntensity(x) {
      // AR can move and scale the monument independently of the camera.
      if (shelter) shelter.toCourt.copy(group.matrixWorld).invert();
      if (!envTexture || !Number.isFinite(x) || Math.abs(x - envIntensity) < 1e-3) return;
      envIntensity = x;
      for (const m of metals) m.envMapIntensity = x;
    },
  };
}

// Large-scale variations in mineral tint and exposure run across joints.
// Use object coordinates to keep the grain fixed when the AR anchor moves.
export function weatherSurface(m, kind = m.map?.name.split(' ')[1], shelter = null) {
  // Material defines participate in the three.js program cache key. Keep
  // the extra lighting off the terrain, dry earth and matte lime finish.
  if (kind === 'flagstone') m.defines.COURT_PAVING = 1;
  if (kind === 'earth') m.defines.OPEN_SOIL = 1;
  if (kind === 'foliage') {
    m.defines.LEAF_CANOPY = 1;
    if (m.map) m.alphaTest = .42;
  } else if (/^(soapstone|belur[A-Z]|cutSchist|schist|timber|flagstone)/.test(kind)) {
    m.defines.BURNISHED_FACE = 1;
  } else if (kind === 'limePlaster' || kind === 'stucco') {
    m.defines.LIME_FINISH = 1;
  }
  // Finish studies, not measurements of original pigments, polish or grain size.
  // Reuse the four mineral fields below in place of the generic wash. No
  // extra samplers or lights. Mixed Hampi reliefs retain their own baked finish.
  if (/^(soapstone|belur[A-Z])/.test(kind)) m.defines.CARVED_SOAPSTONE = 1;
  else if (kind === 'schist' || kind === 'cutSchist') m.defines.LAYERED_SCHIST = 1;
  else if (kind === 'ashlar') m.defines.DRESSED_GRANITE = 1;
  // The matching box-face distances are written in kit.alignGrain. A lathe,
  // sculpture or custom sheet sharing this material has no rectangular edges.
  if (/^(soapstone|ashlar|cutSchist|schist|stucco|limePlaster|timber)$/.test(kind)) {
    m.defines.WORKED_EDGE = 1;
    m.defaultAttributeValues = { ...m.defaultAttributeValues, faceMargins: [0, 0, 0, 0] };
    if (kind === 'cutSchist') m.defines.WORKED_TREAD = 1;
    if (kind === 'timber') m.defines.GRAIN_BOARD = 1;
  }
  if (shelter) m.defines.COURT_SHELTER = 1;
  m.onBeforeCompile = shader => {
    if (shelter) {
      shader.uniforms.contactMap = {value:shelter.contact};
      shader.uniforms.courtMap = {value:shelter.map};
      shader.uniforms.toCourt = {value:shelter.toCourt};
    }
    shader.vertexShader=`
      varying vec3 vFabric;
      #ifdef COURT_SHELTER
        uniform mat4 toCourt;
        varying vec4 vCourt;
      #endif
      #ifdef WORKED_EDGE
        attribute vec4 faceMargins;
        varying vec4 vMargins;
      #endif
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #ifdef WORKED_EDGE
        vMargins = faceMargins * .002;
        #ifdef USE_INSTANCING
          // Shift all channels together on repeated pillars and rafters.
          // Course maps must still meet on their horizontal bed lines.
          vec3 originM = instanceMatrix[3].xyz;
          vec2 offsetM = fract(vec2(dot(originM,vec3(.719,.513,.343)),
            dot(originM,vec3(-.369,.833,.145))));
          #if defined(DRESSED_GRANITE) || defined(LAYERED_SCHIST)
            offsetM.y = floor(offsetM.y * 8.) / 8.;
          #endif
          #ifdef USE_MAP
            vMapUv += offsetM;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv += offsetM;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv += offsetM;
          #endif
          #ifdef USE_AOMAP
            vAoMapUv += offsetM;
          #endif
          #ifdef USE_METALNESSMAP
            vMetalnessMapUv += offsetM;
          #endif
        #endif
      #endif
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFabric = transformed;
      #ifdef USE_INSTANCING
        vFabric = (instanceMatrix * vec4(transformed,1.)).xyz;
      #endif
      #ifdef COURT_SHELTER
        vec3 siteM = (toCourt * modelMatrix * vec4(vFabric,1.)).xyz;
        // Height above the reconstructed court, in metres. Keep the
        // unshifted height independent of the shelter sampling bias.
        #ifdef BELUR_COURT
          vCourt.w = siteM.y;
        #else
          vCourt.w = siteM.y + 7.6;
        #endif
        vFabric = siteM;
        vec3 outward = normalize(mat3(toCourt)*inverseTransformDirection(transformedNormal,viewMatrix));
        // Bias away from the receiving surface to avoid self-shadow.
        vCourt.xyz = (siteM.xzy + .68*outward.xzy + vec3(96.,96.,10.83))/vec3(192.,192.,48.);
      #endif
    `);
    shader.fragmentShader=`
      varying vec3 vFabric;
      #ifdef WORKED_EDGE
        varying vec4 vMargins;
      #endif
      #ifdef COURT_SHELTER
        varying vec4 vCourt;
        uniform highp sampler3D courtMap;
        uniform sampler2D contactMap;
      #endif
      float mineralHash(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float mineralField(vec2 q){
        vec2 p=floor(q), t=fract(q);
        t=t*t*(3.-2.*t);
        return mix(mix(mineralHash(p),mineralHash(p+vec2(1.,0.)),t.x),
          mix(mineralHash(p+vec2(0.,1.)),mineralHash(p+1.),t.x),t.y);
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 stoneUv=vFabric.xz+vFabric.y*vec2(.73,-.86);
      // Fade each frequency as its footprint falls below one pixel.
      // Unfiltered noise scintillates along horizontal surfaces at grazing angles.
      float footprint=length(fwidth(stoneUv));
      float fieldWeight=1.-smoothstep(.18,.60,footprint);
      float grainWeight=1.-smoothstep(.04,.15,footprint);
      float area=mineralField(stoneUv*.255)-.5;
      float speck=(mineralField(stoneUv*1.57+area)-.5)*fieldWeight;
      float grain=(mineralField(stoneUv*6.23+speck)-.5)*grainWeight;
      // Fade the actual projected pattern, including anisotropic bedding.
      // The procedural surface follows the local geometry in model metres.
      #ifdef LAYERED_SCHIST
        vec2 bedding=vec2(.74*vFabric.x-.67*vFabric.z,
          vFabric.y+.12*vFabric.x+.08*vFabric.z);
        vec2 surfaceUv=bedding*vec2(3.2,46.);
        vec2 fineUv=surfaceUv+.8*speck+.32*grain;
      #elif defined(DRESSED_GRANITE)
        vec2 surfaceUv=stoneUv*94.;
        vec2 fineUv=surfaceUv+grain;
      #elif defined(CARVED_SOAPSTONE)
        vec2 surfaceUv=stoneUv*vec2(5.8,3.4);
        vec2 fineUv=surfaceUv+1.6*speck+.53*grain;
      #elif defined(OPEN_SOIL)
        // Exchange the sub-pixel mineral octave for grove-scale colour.
        vec2 fineUv=mat2(.75,.66,-.66,.75)*stoneUv*vec2(.029,.051)+area*.12;
      #else
        vec2 fineUv=stoneUv*31.7+grain;
      #endif
      float fine=mineralField(fineUv)-.5;
      #if defined(LAYERED_SCHIST) || defined(DRESSED_GRANITE) || defined(CARVED_SOAPSTONE)
        float surfaceFootprint=length(fwidth(surfaceUv));
        float detail=1.-smoothstep(.23,.90,surfaceFootprint);
      #else
        float detail=1.-smoothstep(.004,.034,footprint);
      #endif
      float wear=smoothstep(.29,.49,fine)*detail;
      #ifdef LEAF_CANOPY
        // Yellow-green exposed tips and cooler, shaded interior sprays.
        float tips=clamp(.5+area*.51+speck*.91+grain*.86,0.,1.);
        diffuseColor.rgb*=mix(vec3(.45,.59,.64),vec3(1.83,1.52,.97),tips);
      #elif defined(CARVED_SOAPSTONE)
        // Pale, interrupted mineral threads. The generated map already
        // provides high-frequency pits, rain traces and local polish.
        float seamWeight=(1.-smoothstep(.006,.046,abs(fine-.09)))*
          smoothstep(-.16,.16,grain)*(1.-smoothstep(.03,.14,surfaceFootprint));
        diffuseColor.rgb*=vec3(.729,.801,.831)+area*vec3(.27,.26,.21)
          +speck*vec3(.23,.17,.105)+grain*.11+fine*.13*detail+seamWeight*.14;
      #elif defined(LAYERED_SCHIST)
        // Closely spaced layers in the darker west-facing masonry.
        diffuseColor.rgb*=vec3(.801,.847,1.049)+area*.31+speck*vec3(.25,.17,.12)
          +grain*.09+fine*detail*vec3(.24,.30,.31)+wear*.065;
      #elif defined(DRESSED_GRANITE)
        // Fine dark inclusions and lighter warm crystals on a matte field.
        float inclusion=smoothstep(.19,.43,-fine)*detail;
        diffuseColor.rgb*=1.+area*vec3(.26,.29,.33)+speck*.175+grain*.13
          +wear*vec3(.29,.22,.14)-inclusion*.32;
      #elif defined(LIME_FINISH)
        // Limewash covers a porous aggregate. Pale dry patches alternate with
        // ochre here and there from the coat underneath the thin finish.
        float thinM=smoothstep(.06,.48,area+.46*grain+.73*speck);
        diffuseColor.rgb*=(1.+.16*area+.09*speck+.08*grain)
          *mix(vec3(1.015,1.04,1.07),vec3(.92,.819,.706),thinM);
      #elif defined(OPEN_SOIL)
        diffuseColor.rgb*=1.+area*vec3(.21,.19,.16)+speck*.24+grain*.125+fine*vec3(.58,.42,.29);
      #else
        diffuseColor.rgb*=1.+area*vec3(.38,.34,.29)+speck*.19+grain*.125+fine*.14*detail-wear*.15;
      #endif
      #ifdef COURT_SHELTER
        // Fade to open sky at the edges of the finite occlusion grid.
        vec2 rimM=abs(vCourt.xy-.5);
        float coverM=texture(courtMap,vCourt.xyz).r*
          (1.-smoothstep(.46,.5,max(rimM.x,rimM.y)));
        #ifdef GRAIN_BOARD
          // Keep the diffuse board colour separate from reflected warm metal.
          diffuseColor.rgb*=vec3(.96,1.045,1.19);
        #endif
        float faceUpM=dot(normalize(vNormal),viewMatrix[1].xyz);
        float wallM=1.-abs(faceUpM);
        // Gate by elevation so the footprint never stains overhead slabs.
        #ifdef BELUR_COURT
          bool highM=vCourt.w>.35;
          vec3 bandM=highM ? vec3(40.,.60,48.) : vec3(56.,0.,128.);
        #else
          bool highM=vCourt.w>6.;
          vec3 bandM=highM ? vec3(-2.5,8.416,52.) : vec3(-62.,0.,128.);
        #endif
        vec2 planM=(vFabric.xz-vec2(bandM.x,0.))/bandM.z;
        float sheetM=1.-smoothstep(.42,.49,max(abs(planM.x),abs(planM.y)*2.));
        float seatAO=texture2D(contactMap,planM+vec2(.5,highM?.75:.25)).r;
        seatAO*=sheetM*(1.-smoothstep(.03,.21,abs(vCourt.w-bandM.y)));
        float contactM=seatAO*seatAO*max(0.,faceUpM);
        diffuseColor.rgb*=1.-contactM*(.21+.46*seatAO);
        diffuseColor.rgb*=1.-wallM*seatAO*.29;
        // A narrow foot and an irregular tide line, kept relative to court
        // height. No capillary staining at the bottom of an upper storey.
        float gradeM=1.-smoothstep(.055,.67+.38*area+.29*speck+.14*grain,vCourt.w);
        float toeM=1.-smoothstep(.005,.18+.13*speck,vCourt.w);
        diffuseColor.rgb*=1.-wallM*(.37*toeM+.075*gradeM);
        float dampM=0., polishM=0.;
        #ifdef BELUR_COURT
          // Retained moisture at the base, broken by warmer dry ledges.
          dampM=gradeM*wallM*(.47+.48*coverM+.24*area);
          diffuseColor.rgb*=1.-vec3(.32,.255,.21)*dampM;
          #ifdef CARVED_SOAPSTONE
            float ledgeM=max(faceUpM,0.)*coverM*(.65+speck*.4);
            diffuseColor.rgb+=vec3(.026,.019,.011)*ledgeM;
          #endif
        #else
          // Fresh lime and dressed stone pick up dry splash at the foot.
          float splashM=gradeM*wallM*(.67+.42*speck);
          diffuseColor.rgb*=1.-vec3(.095,.145,.20)*splashM;
        #endif
        #ifdef COURT_PAVING
          // Traffic is concentrated along the gate axes, away from walls.
          #ifdef BELUR_COURT
            float axisM=abs(vFabric.z-1.2+.39*area);
            float entryM=smoothstep(16.,26.,vFabric.x);
          #else
            float axisM=abs(vFabric.z+.5+.52*area);
            float entryM=1.-smoothstep(-27.,-20.,vFabric.x);
          #endif
          polishM=entryM*max(faceUpM,0.)*(1.-smoothstep(.46,2.65,axisM));
          diffuseColor.rgb*=1.-.097*polishM+.085*speck;
        #endif
      #endif
      #ifdef WORKED_EDGE
        vec2 spanM = vMargins.xy + vMargins.zw;
        float boxMask = step(.006,min(spanM.x,spanM.y));
        // Round the edge optically. Fall off at a pixel footprint wider
        // than the rounding, without filtering out the whole grazing face.
        #ifdef GRAIN_BOARD
          float radiusM = .003;
        #elif defined(CARVED_SOAPSTONE)
          float radiusM = .0045;
        #else
          float radiusM = .008;
        #endif
        // Broken arrises next to intact, dressed stretches. Work in metres
        // and suppress the small nicks at distance.
        float bruiseM=smoothstep(.12,.47,grain+.38*speck);
        radiusM *= 1.18 + grain*.68 + speck*.32 + bruiseM*1.23;
        vec2 fwM = fwidth(vMargins.xy);
        vec2 visibleM = boxMask * radiusM / (radiusM + fwM);
        vec2 softenM = vec2(radiusM) + min(vec2(radiusM), fwM) * .5;
        vec4 edgeM = 1. - smoothstep(vec4(0.),softenM.xyxy,vMargins);
        vec2 slopeM = (edgeM.zw - edgeM.xy) * visibleM;

        float trafficM = 0.;
        #ifdef WORKED_TREAD
          // The west flight is four metres wide, with staggered ashlar slabs.
          // Measure wear from the stair axis without requiring BoxGeometry faceMargins,
          // and restrict to the flight's elevation plane so terminal posts stay untouched.
          float flankM = 2.-abs(vFabric.z+.5);
          float stairPlaneM = -7.6 + (vFabric.x + 27.6) * .7917;
          float treadM = step(0.,flankM)
            * step(-27.65,vFabric.x)*step(vFabric.x,-18.)
            * step(abs(vFabric.y - stairPlaneM), .35)
            * step(.95,dot(normalize(vNormal),viewMatrix[1].xyz));
          trafficM = treadM * smoothstep(.16,1.4,flankM) *
            smoothstep(-.42,.25,grain*.5+speck+.16);
          diffuseColor.rgb *= 1. + trafficM*.095 +
            vec3(.085,.057,.02)*treadM*(1.-smoothstep(.01,.25,flankM));
        #endif
        // A dark contact at the seam and lighter abrasion just away from it.
        // Integrate the seam width over a pixel so distant edges stay quiet.
        vec2 toEdgeM=min(vMargins.xy,vMargins.zw);
        vec2 widthM=vec2(radiusM*.63)+fwM*.55;
        vec2 seamM=(1.-smoothstep(vec2(0.),widthM,toEdgeM))*visibleM;
        float seatM=max(seamM.x,seamM.y);
        vec2 dressingM=(1.-smoothstep(vec2(0.),widthM*4.,toEdgeM))*visibleM;
        float arrisM=max(dressingM.x,dressingM.y);
        diffuseColor.rgb *= 1. + arrisM*(.16+grain*.19) - seatM*(.54+.31*bruiseM);
      #endif
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      #ifdef CARVED_SOAPSTONE
        // Retain the duller recesses from the relief's packed roughness map.
        roughnessFactor=clamp(roughnessFactor+.12*speck+.06*grain-.095*seamWeight-.104,.29,1.);
      #elif defined(LAYERED_SCHIST)
        roughnessFactor=clamp(roughnessFactor+.09*speck-.12*fine*detail,.45,1.);
      #elif defined(DRESSED_GRANITE)
        roughnessFactor=clamp(roughnessFactor+.12*speck-.17*wear+.09*inclusion,.56,1.);
      #else
        roughnessFactor=clamp(roughnessFactor+.18*speck+.09*grain-.096*wear,.27,1.);
      #endif
      #ifdef WORKED_EDGE
        roughnessFactor = max(.32,roughnessFactor-.118*arrisM+.18*seatM-.2*trafficM);
        #if defined(COURT_SHELTER) && defined(CARVED_SOAPSTONE)
          float handM=1.-smoothstep(.24,.75,abs(vCourt.w-1.18));
          roughnessFactor=max(.28,roughnessFactor-.135*handM*arrisM);
        #endif
      #endif
      #ifdef COURT_SHELTER
        roughnessFactor=max(.29,roughnessFactor-.19*polishM-.11*dampM);
      #endif
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      #if defined(WORKED_EDGE) && defined(USE_NORMALMAP_TANGENTSPACE)
        normal = normalize(mix(normal,nonPerturbedNormal,.35*trafficM) +
          .88*(tbn[0]*slopeM.x + tbn[1]*slopeM.y));
      #endif
    `).replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      #if defined(COURT_SHELTER) && NUM_HEMI_LIGHTS > 0
        // A low warm return from the floor keeps soffits legible.
        // Use incident hemisphere energy so this falls with the evening sky.
        float downM = saturate(.5-.5*dot(normal,hemisphereLights[0].direction));
        // Reduce skylight under roofs and beside masonry. Reweight a
        // small part of the remaining diffuse fill towards warm paving.
        float bounceM=coverM*downM*(.65+.35*downM);
        reflectedLight.indirectDiffuse *= (1.-.36*coverM) *
          mix(vec3(1.),vec3(1.09,.99,.86),downM);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * RECIPROCAL_PI *
          hemisphereLights[0].skyColor * vec3(.29,.27,.245)*bounceM;
        reflectedLight.indirectSpecular *= (1.-.42*coverM)*(1.-.7*contactM);
        #ifdef BELUR_COURT
          // Open cross-hall (layout.frontHall). Occlude the cool sky
          // towards its core and return a warmer strip of light from the
          // sunlit paving outside the south and east openings.
          vec2 bay=vFabric.xz-vec2(40.1,3.9);
          vec2 edgeDist=abs(bay);
          float opening=min(max(edgeDist.x-11.2,edgeDist.y-4.5),
                            max(edgeDist.x-6.25,edgeDist.y-8.95));
          float hall=(1.-smoothstep(-1.,.7,opening))*(1.-smoothstep(4.,4.65,vCourt.w));
          float inside=hall*coverM;
          reflectedLight.indirectDiffuse*=1.-.42*inside;
          float returnM=max(smoothstep(-4.,4.,bay.y),smoothstep(2.,10.,bay.x));
          vec3 southEast=viewMatrix[2].xyz*.79+viewMatrix[0].xyz*.61;
          float sideM=max(dot(normal,southEast),0.);
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*
            hemisphereLights[0].skyColor*vec3(1.98,1.08,.47)*hall*returnM*(sideM+.52*downM);
        #endif
      #endif
      #if defined(BURNISHED_FACE) && NUM_HEMI_LIGHTS > 0
        // A broad reflected sky lobe, attenuated by surface roughness.
        // Reuse the stage hemisphere so the colour follows twilight.
        vec3 skyRay = reflect(-geometryViewDir, normal);
        float edge = 1. - saturate(dot(normal,geometryViewDir));
        float gloss = 1. - material.roughness;
        #ifdef COURT_SHELTER
          gloss *= 1.-.36*coverM;
        #endif
        reflectedLight.indirectSpecular += getHemisphereLightIrradiance(hemisphereLights[0],skyRay)
          * gloss*gloss * (.052 + .48*edge*edge*edge);
      #elif defined(LEAF_CANOPY) && NUM_DIR_LIGHTS > 0
        // Transmitted light is strongest when looking through a crown
        // towards the sun. Use the brighter of the two stage directions.
        float rim = 1. - saturate(dot(normal,geometryViewDir));
        vec3 throughLight = vec3(0.);
        #pragma unroll_loop_start
        for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
          throughLight=max(throughLight,directionalLights[ i ].color *
            saturate(-dot(geometryViewDir,directionalLights[ i ].direction)));
        }
        #pragma unroll_loop_end
        reflectedLight.indirectDiffuse += throughLight * diffuseColor.rgb
          * vec3(1.,.81,.34) * (.032 + .35*rim*rim) * tips;
      #endif
    `);
  };
  return m;
}
