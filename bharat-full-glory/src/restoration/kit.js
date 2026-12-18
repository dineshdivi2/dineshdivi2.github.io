// Small geometry kit for the restoration: matrix helpers, a vertex-coloured
// merge builder that writes UVs in metres (so textures sit at real size),
// custom cloth shapes, and the shared material set built on the texture
// library in textures.js. Pure functions of the THREE namespace passed in.
// No globals, no DOM.

import { createTextures, FESTOON_PLEATS } from './textures.js';

// Vertex/instance tint colours multiplied over the texture maps. Recorded
// colours (crimson and green velvet, white and gold, silver) are baked into
// the textures; these tints are white unless a designed shade is wanted.
export const PALETTE = {
  white: '#ffffff',
  teak: '#ffffff', // natural oiled timber (texture carries the colour)
  ochre: '#f2dcb0', // slightly yellowed timber/plaster mouldings (designed)
  silk: '#f3d9a0', // throne silk: saffron (designed)
  pearl: '#f4efe4',
  ruby: '#9b0d1a',
  emerald: '#0f6b3e',
  elephant: '#6f6a64',
  ivory: '#efe5cc',
  carvedGrey: '#a89a88',
};

// Designed dye shades for tinting pale cloth textures (madder, indigo, yellow
// dye, iron black: the recorded dye range in sites/mahanavami-dibba/docs/MATERIALS.md).
export const DYES = {
  madderRose: '#e7a596',
  madder: '#c2534a',
  indigoPale: '#a9b8d8',
  indigo: '#5b6fa4',
  yellow: '#efd28a',
  saffron: '#e9b862',
  green: '#9cc3a2',
};

export function createKit(THREE) {
  const _e = new THREE.Euler();
  const _q = new THREE.Quaternion();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _c = new THREE.Color();

  // Matrix from position, Euler rotation (XYZ) and scale.
  function mat(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    _e.set(rx, ry, rz, 'XYZ');
    _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  }

  // Metres per UV unit along u and v for a run of triangles, area-weighted
  // from each triangle's UV Jacobian.
  function metresPerUV(pos, src, start, count) {
    let su = 0;
    let sv = 0;
    let wsum = 0;
    for (let t = start; t < start + count; t += 3) {
      const ax = pos.getX(t), ay = pos.getY(t), az = pos.getZ(t);
      const e1x = pos.getX(t + 1) - ax, e1y = pos.getY(t + 1) - ay, e1z = pos.getZ(t + 1) - az;
      const e2x = pos.getX(t + 2) - ax, e2y = pos.getY(t + 2) - ay, e2z = pos.getZ(t + 2) - az;
      const du1 = src.getX(t + 1) - src.getX(t), dv1 = src.getY(t + 1) - src.getY(t);
      const du2 = src.getX(t + 2) - src.getX(t), dv2 = src.getY(t + 2) - src.getY(t);
      const det = du1 * dv2 - du2 * dv1;
      const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
      const area = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (Math.abs(det) < 1e-12 || area < 1e-12) continue;
      const pux = (e1x * dv2 - e2x * dv1) / det, puy = (e1y * dv2 - e2y * dv1) / det, puz = (e1z * dv2 - e2z * dv1) / det;
      const pvx = (e2x * du1 - e1x * du2) / det, pvy = (e2y * du1 - e1y * du2) / det, pvz = (e2z * du1 - e1z * du2) / det;
      su += Math.sqrt(pux * pux + puy * puy + puz * puz) * area;
      sv += Math.sqrt(pvx * pvx + pvy * pvy + pvz * pvz) * area;
      wsum += area;
    }
    return wsum > 0 ? [su / wsum, sv / wsum] : [1, 1];
  }

  // Retain only the offsets of ordinary, metric boxes until the material is
  // known. A horizontal timber rail needs a different grain axis from its
  // upright neighbour, even after both have joined a single draw call.
  const boxes = new WeakMap();

  // Non-indexed copy with flat vertex colour, transformed, with UVs:
  //   uv undefined -> metric: 1 UV unit = 1 metre on the part as placed
  //                   (per geometry group, so each box face or cylinder side
  //                   is scaled by its own size; the texture's repeat = 1 /
  //                   tile size then gives the pattern its real size);
  //   'raw'        -> the geometry's own 0..1 UVs (decals);
  //   [ru, rv] / k -> the geometry's UVs times a fixed repeat.
  function prep(geo, matrix, color, uvMode) {
    let g = geo;
    if (g.index) {
      g = geo.toNonIndexed();
      geo.dispose();
    }
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (matrix) g.applyMatrix4(matrix);
    const pos = g.getAttribute('position');
    const n = pos.count;
    const uv = new Float32Array(n * 2);
    const src = g.getAttribute('uv');
    if (src) {
      for (let i = 0; i < n; i++) {
        uv[i * 2] = src.getX(i);
        uv[i * 2 + 1] = src.getY(i);
      }
      if (uvMode === undefined || uvMode === 'metric') {
        if (geo.type === 'BoxGeometry' && n === 36) boxes.set(g, [0]);
        const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: n }];
        for (const grp of groups) {
          const end = Math.min(n, grp.start + grp.count);
          const [mu, mv] = metresPerUV(pos, src, grp.start, end - grp.start);
          for (let i = grp.start; i < end; i++) {
            uv[i * 2] *= mu;
            uv[i * 2 + 1] *= mv;
          }
        }
      } else if (uvMode !== 'raw') {
        const [ru, rv] = Array.isArray(uvMode) ? uvMode : [uvMode, uvMode];
        for (let i = 0; i < n; i++) {
          uv[i * 2] *= ru;
          uv[i * 2 + 1] *= rv;
        }
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const arr = new Float32Array(n * 3);
    _c.set(color === undefined ? PALETTE.white : color);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = _c.r;
      arr[i * 3 + 1] = _c.g;
      arr[i * 3 + 2] = _c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }

  function merge(parts) {
    let total = 0;
    for (const g of parts) total += g.getAttribute('position').count;
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    const uvs = new Float32Array(total * 2);
    const offsets = [];
    let o = 0;
    for (const g of parts) {
      const n = g.getAttribute('position').count;
      if (boxes.has(g)) for (const start of boxes.get(g)) offsets.push(o + start);
      pos.set(g.getAttribute('position').array, o * 3);
      nor.set(g.getAttribute('normal').array, o * 3);
      col.set(g.getAttribute('color').array, o * 3);
      uvs.set(g.getAttribute('uv').array, o * 2);
      o += n;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (offsets.length) boxes.set(out, offsets);
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
  }

  // Collects coloured parts, then merges them into one geometry.
  function builder() {
    const parts = [];
    return {
      add(geo, matrix, color, uvRepeat) {
        parts.push(prep(geo, matrix, color, uvRepeat));
        return this;
      },
      get size() {
        return parts.length;
      },
      build() {
        return merge(parts.splice(0));
      },
    };
  }

  // Shape shortcuts (all centred on the origin).
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, seg, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const sphere = (r, ws, hs) => new THREE.SphereGeometry(r, ws, hs);
  const cone = (r, h, seg, open = false) => new THREE.ConeGeometry(r, h, seg, 1, open);
  const torus = (r, tube, rs, ts) => new THREE.TorusGeometry(r, tube, rs, ts);

  // A tapered limb from point A (radius ra) to point B (radius rb), already
  // placed in space: pass it to builder.add() with a null matrix.
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  function segment(ax, ay, az, bx, by, bz, ra, rb, seg = 6) {
    _a.set(ax, ay, az);
    _b.set(bx, by, bz);
    const len = Math.max(1e-4, _a.distanceTo(_b));
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
    _q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(_a.clone().add(_b).multiplyScalar(0.5), _q, _s.set(1, 1, 1)));
    return g;
  }

  // Surface of revolution about Y from a profile [[radius, y], ...] listed
  // bottom to top.
  function lathe(profile, seg = 10) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg);
  }

  // Square frustum with half-size 1 at the top and k at the bottom, height 1.
  function squareFrustum(k, open = true) {
    const g = new THREE.CylinderGeometry(Math.SQRT2, Math.SQRT2 * k, 1, 4, 1, open);
    g.rotateY(Math.PI / 4);
    return g;
  }

  // Square pyramid, base half-size 1, height 1, base at y = 0.
  function squarePyramid() {
    const g = new THREE.ConeGeometry(Math.SQRT2, 1, 4, 1, true);
    g.rotateY(Math.PI / 4);
    g.translate(0, 0.5, 0);
    return g;
  }

  // A pleated cloth panel hanging from y = 0 down to y = -h, in the XY plane.
  function pleatedPanel(w, h, folds, depth, rows = 4) {
    const cols = folds * 6;
    const g = new THREE.PlaneGeometry(w, h, cols, rows);
    const p = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), fall = 1 - uv.getY(i);
      const phase = u * folds * 2 * Math.PI;
      const sway = Math.sin(u * 13 + fall * 2.3) * Math.sin(Math.PI * u);
      const fold = .5 - .5 * Math.cos(phase + .55 * fall * sway);
      p.setZ(i, depth * (fold * (1 - .18 * fall) + .21 * fall * sway));
      p.setY(i, p.getY(i) - Math.min(depth, h * .1) * fall * (.27 * fold + .17 * sway));
    }
    g.translate(0, -h / 2, 0);
    g.computeVertexNormals();
    return g;
  }

  // A swag (festoon): top edge straight at y = 0, sagging by `sag`.
  function swag(w, h, sag, bulge, cols = 8) {
    const g = new THREE.PlaneGeometry(w, h, cols, 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + w / 2) / w;
      const s = Math.sin(Math.PI * u);
      const below = (h / 2 - p.getY(i)) / h;
      p.setY(i, p.getY(i) - sag * s * below);
      p.setZ(i, bulge * s * below);
    }
    g.translate(0, -h / 2, 0);
    g.computeVertexNormals();
    return g;
  }

  // A pleated fan festoon hanging from its apex at the origin, opening
  // downwards over a half circle of radius r, in the XY plane. Pleats fold
  // forward (+Z) at their ridges, deeper towards the rim. UVs: u across the
  // fan (0..1, one pleat per 1/pleats), v from the rim (0) to the apex (1),
  // matching the 'festoon' texture.
  function fan(r, pleats = FESTOON_PLEATS, depth = 0.05, rings = 2) {
    const cols = pleats * 2;
    const pos = [];
    const uv = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      for (let j = 0; j <= cols; j++) {
        const a = Math.PI + (j / cols) * Math.PI;
        pos.push(Math.cos(a) * r * t, Math.sin(a) * r * t, j % 2 ? depth * t : 0);
        uv.push(j / cols, 1 - t);
      }
    }
    const idx = [];
    const row = cols + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * row + j;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        if (i > 0) idx.push(a, c, b);
        idx.push(b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // A vertical strip hanging down from y = 0 (fringes, bands), in the XY
  // plane facing +Z: UV v runs 0 at the bottom to 1 at the top.
  function strip(w, h) {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(0, -h / 2, 0);
    return g;
  }

  // Materials. Each textured material uses the texture set's colour map,
  // normal map and ORM map (occlusion, roughness, metalness), multiplied by
  // vertex colour and instance colour. Metals reflect a small designed
  // environment (textures.js) whose strength drops at night (setNight).
  function materials() {
    const lib = createTextures(THREE);
    const env = lib.env;
    const DS = THREE.DoubleSide;
    const dayIntensity = new Map();
    let night = false;
    const maps = (name, normalScale = 1) => {
      const t = lib.get(name);
      return {
        map: t.map,
        normalMap: t.normalMap,
        normalScale: new THREE.Vector2(normalScale, normalScale),
        roughnessMap: t.ormMap,
        aoMap: t.ormMap,
        aoMapIntensity: 0.8,
      };
    };
    const std = (name, { normalScale = 1, ...o } = {}) => new THREE.MeshStandardMaterial({
      ...maps(name, normalScale), roughness: 1, metalness: 0, vertexColors: true, ...o,
    });
    // Metallic surfaces: metalness from the ORM map's blue channel.
    const metal = (name, { normalScale = 1, ...o } = {}) => {
      const m = new THREE.MeshStandardMaterial({
        ...maps(name, normalScale), roughness: 1, metalness: 1, vertexColors: true,
        metalnessMap: lib.get(name).ormMap, envMap: env, envMapIntensity: 1, ...o,
      });
      dayIntensity.set(m, m.envMapIntensity);
      if (night) m.envMapIntensity *= .18;
      return m;
    };
    // Velvet: sheen lobe for the pile; pile normal map; matte.
    const velvet = (name, sheenColor) => new THREE.MeshPhysicalMaterial({
      ...maps(name, 0.8), roughness: 1, metalness: 0, vertexColors: true, side: DS,
      sheen: 1, sheenColor: new THREE.Color(sheenColor), sheenRoughness: 0.45,
    });
    const silk = (name) => new THREE.MeshPhysicalMaterial({
      ...maps(name, 0.6), roughness: 1, metalness: 0, vertexColors: true, side: DS,
      sheen: .47, sheenColor: new THREE.Color('#fff4e0'), sheenRoughness: .36,
    });
    const factories = {
      // Building.
      timber: () => std('timber'),
      plaster: () => std('limePlaster'),
      paintedWall: () => std('paintedWall'),
      borderRoundels: () => std('borderRoundels', { polygonOffset: true, polygonOffsetFactor: -1 }),
      borderCartouche: () => std('borderCartouche', { polygonOffset: true, polygonOffsetFactor: -1 }),
      gildingCarved: () => metal('gildingCarved', { normalScale: 1.2 }),
      // Rebuilt platform and arena (platform.js).
      stone: () => std('ashlar'),
      cutSchist: () => std('cutSchist'),
      schist: () => std('schist'),
      paving: () => std('flagstone', { polygonOffset: true, polygonOffsetFactor: -1 }),
      frieze: () => std('frieze', { polygonOffset: true, polygonOffsetFactor: -1, normalScale: 1.3 }),
      earth: () => std('earth'),
      copperGilt: () => metal('copperGilt'),
      // Cloth.
      velvetCrimson: () => velvet('velvetCrimson', '#e2566c'),
      velvetGreen: () => velvet('velvetGreen', '#6fc08e'),
      cotton: () => std('cottonPlain', { side: DS }),
      chequer: () => std('cottonChequer', { side: DS }),
      lattice: () => std('cottonLattice', { side: DS }),
      wavy: () => std('cottonWavy', { side: DS }),
      dots: () => std('cottonDots', { side: DS }),
      quilted: () => std('quilted'),
      roses: () => metal('whiteGoldRoses', { envMapIntensity: 0.8 }),
      brocade: () => metal('brocade', { envMapIntensity: 0.8 }),
      silk: () => silk('silk'),
      silkPearl: () => silk('silkPearl'),
      damask: () => std('damask', { side: DS }),
      festoon: () => std('festoon', { side: DS, alphaTest: 0.5, normalScale: 0.8 }),
      fringe: () => metal('silkFringe', { side: DS, alphaTest: 0.5, envMapIntensity: 0.6 }),
      caparisonCrimson: () => metal('caparisonCrimson', { side: DS }),
      caparisonGreen: () => metal('caparisonGreen', { side: DS }),
      horsehair: () => std('horsehair', { side: DS }),
      flambeau: () => std('flambeau'),
      elephantFace: () => std('elephantFace', { side: DS }),
      // Metals and jewels.
      gold: () => metal('gilding'),
      silver: () => metal('silver'),
      jewelledPlate: () => metal('jewelledPlate'),
      shieldBlack: () => metal('shieldBlack'),
      shieldFlowers: () => metal('shieldFlowers'),
      paint: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }),
      skin: () => std('complexion'),
      foliage: () => std('foliage'),
      hide: () => std('coat'),
      elephantSkin: () => std('elephantSkin'),
      ivory: () => new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48}),
      jewel: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, envMap: env, envMapIntensity: 0.8 }),
      flame: () => {
        const flame=new THREE.MeshStandardMaterial({color:0,emissive:'#ffac52',emissiveIntensity:2.2,roughness:1});
        flame.onBeforeCompile=shader=>{
          shader.vertexShader='varying float wickHeat;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\n wickHeat=position.y>1.?1.-abs(uv.y-.29)*1.52:1.-abs(position.y+.26)*.81;');
          shader.fragmentShader='varying float wickHeat;\n'+shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',`
            #include <emissivemap_fragment>
            totalEmissiveRadiance*=mix(vec3(.81,.57,.39),vec3(2.25,3.1,4.2),smoothstep(.2,.92,wickHeat));
            `);
        };
        return flame;
      },
    };
    // Avoid baking an entire second site's costume and architecture library
    // on first visit. Each accessor replaces itself with the shared material.
    const set = { library: lib };
    for (const [key, make] of Object.entries(factories)) {
      Object.defineProperty(set, key, {
        configurable: true, enumerable: true,
        get() {
          const m = make();
          if (key === 'jewel') {
            dayIntensity.set(m, m.envMapIntensity);
            if (night) m.envMapIntensity *= .18;
          }
          Object.defineProperty(set, key, { value: m, writable: true });
          return m;
        },
      });
    }
    set.setNight = (enabled) => {
      night = enabled;
      for (const [m, intensity] of dayIntensity) m.envMapIntensity = intensity * (night ? .18 : 1);
    };
    return set;
  }

  function alignGrain(geo, material) {
    const starts = boxes.get(geo);
    const name = material?.map?.name;
    if (!starts || !/^restoration (timber|soapstone|ashlar|schist|cutSchist|limePlaster|stucco) colour$/.test(name)) return;
    boxes.delete(geo);
    const timber = name === 'restoration timber colour';
    const courses = / (ashlar|schist) /.test(name);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    const color = geo.attributes.color;
    // Distances to each real boundary of a rectangular face in 2 mm units.
    // Interpolation gives the shader the same physical bevel on a coping
    // and a 40 m wall. Untouched sculpture in a mixed batch stays zero.
    // A few blocks in a dense sculptural batch do not justify padding
    // hundreds of thousands of unrelated vertices with zero distances.
    const edges = starts.length * 36 >= pos.count * .2
      ? new THREE.BufferAttribute(new Uint16Array(pos.count * 4), 4) : null;
    if (edges) geo.setAttribute('faceMargins', edges);
    for (const start of starts) {
      // Stable board-to-board phase changes, with horizontal beds kept level.
      // Use position as well as index, since separate builders often
      // start with the same shape. Both masonry maps have eight beds.
      const n = start / 36 + 1 + pos.getX(start) * .31 + pos.getZ(start) * .73;
      const variation = Math.sin(n * 12.9898) * 43758.5453;
      const phase = variation - Math.floor(variation);
      const tint = (phase - .5) * .26;
      // Also offset each cut stair slab. Identical grain on consecutive
      // treads breaks the impression of individual blocks. Keep axes fixed.
      const du = (n * .618034 % 1) / material.map.repeat.x;
      const dv = (courses ? Math.floor(phase * 8) / 8 : phase) / material.map.repeat.y;
      for (let f = start; f < start + 36; f += 6) {
        // BoxGeometry's first triangle runs from upper left to lower
        // left to upper right in the face's local metric UV coordinates.
        // Stair builders may already have translated the UVs.
        const left = uv.getX(f), bottom = uv.getY(f + 1);
        const width = uv.getX(f + 2) - left, height = uv.getY(f) - bottom;
        // Timber fibres follow V, schist layers follow U. On a cut
        // tread carry bedding along its span, parallel to the riser.
        const rotate = (timber && width > height) ||
          (name === 'restoration cutSchist colour' && width < height &&
            Math.abs(geo.attributes.normal.getY(f)) > .98);
        const w = Math.min(65535, Math.round(width * 500));
        const h = Math.min(65535, Math.round(height * 500));
        for (let j = f; j < f + 6; j++) {
          const u = uv.getX(j), v = uv.getY(j);
          const x = u - left > width * .5 ? w : 0;
          const y = v - bottom > height * .5 ? h : 0;
          if (rotate) edges?.setXYZW(j, h - y, x, y, w - x);
          else edges?.setXYZW(j, x, y, w - x, h - y);
          uv.setXY(j, du + (rotate ? -v : u), dv + (rotate ? u : v));
          // Each dressed unit keeps its stone colour around the returns.
          // Long continuous walls already have individual joints in their map.
          if (!timber && !courses && color && / (soapstone|cutSchist) /.test(name)) {
            color.setXYZ(j,color.getX(j)*(1+tint*1.23),
              color.getY(j)*(1+tint),color.getZ(j)*(1+tint*.67));
          }
          if (timber) color.setXYZ(j, color.getX(j) * (1 + tint),
            color.getY(j) * (1 + tint * .87), color.getZ(j) * (1 + tint * .64));
        }
      }
    }
  }

  function mesh(geo, material, id) {
    alignGrain(geo, material);
    const m = new THREE.Mesh(geo, material);
    m.userData.elementId = id;
    return m;
  }

  function instanced(geo, material, id, matrices, colors) {
    alignGrain(geo, material);
    const im = new THREE.InstancedMesh(geo, material, matrices.length);
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    if (colors) {
      for (let i = 0; i < matrices.length; i++) im.setColorAt(i, _c.set(colors[i % colors.length]));
      im.instanceColor.needsUpdate = true;
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.userData.elementId = id;
    return im;
  }

  let shade;
  function contact(group,transforms,width,length){
    if(!shade){
      const pixels=new Uint8Array(64*64*4);
      for(let j=0;j<4096;j++){
        const u=(j%64-31.5)/32,v=((j>>6)-31.5)/32;
        pixels[j*4+3]=Math.round(179*Math.max(0,1-u*u-v*v)**2);
      }
      const map=new THREE.DataTexture(pixels,64,64);
      map.colorSpace=THREE.SRGBColorSpace;
      map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
      shade=new THREE.MeshBasicMaterial({map,depthWrite:false,transparent:true});
    }
    const geo=new THREE.PlaneGeometry(width,length);
    geo.rotateX(-Math.PI/2); geo.translate(0,.014,0);
    const patch=instanced(geo,shade,group.name,transforms);
    patch.raycast=()=>{};
    patch.userData.decoration=true;
    group.add(patch);
    return patch;
  }

  function triangles(geo) {
    return geo.index ? geo.index.count / 3 : geo.getAttribute('position').count / 3;
  }

  return {
    THREE, contact, mat, builder, box, cyl, sphere, cone, torus, segment, lathe, squareFrustum, squarePyramid,
    pleatedPanel, swag, fan, strip, materials, mesh, instanced, triangles,
  };
}
