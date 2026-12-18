// Procedural texture library for Hampi c.1520 and Belur c.1870.
//
// Every texture is computed here, pixel by pixel, and handed to three.js as a
// THREE.DataTexture: no DOM, no canvas, no image files, no network. Nothing is
// copied from a photograph; the Lepakshi patterns are redrawn from the
// descriptions in sites/mahanavami-dibba/docs/MATERIALS.md with anti-aliased signed-distance shapes.
//
// Each entry of SPECS is one row of the "Texture list to build" table in
// sites/mahanavami-dibba/docs/MATERIALS.md (plus a few the restoration needs: plain cotton, quilting,
// damask, fringe, horsehair, the jewelled plate, the painted elephant face and
// the two shield faces). An entry gives:
//   w, h   texture size in pixels
//   tile   physical size of one repeat in metres [u, v]; the kit writes UVs in
//          metres, so texture.repeat = 1 / tile puts the pattern at real size.
//          null means a decal: UVs run 0..1 across the part.
//   bump   height-to-normal strength
//   basis  which kind of evidence the texture rests on (see MATERIALS.md)
//   gen    fills colour, alpha, height, roughness and metalness buffers
//
// Outputs per texture: map (sRGB colour + alpha), normalMap (tangent space,
// from the height field), ormMap (R occlusion, G roughness, B metalness, as in
// glTF; three reads G for roughness and B for metalness). All are mipmapped,
// anisotropy 4, deterministic (fixed seeds) and built once per THREE namespace.
//
// Colours: painted and ochre-based colours use the "Use, strengthened" palette
// of MATERIALS.md; crimson and deep green are the recorded velvets; other dyed
// colours stay in the recorded dye range (madder reds, indigo blues, iron
// black, a yellow dye). Exact shades are designed, which each element's
// evidence entry says.

// ------------------------------------------------------------------ palette
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export const PIGMENTS = {
  // MATERIALS.md "Use, strengthened" (sampled hue, raised saturation).
  redOchre: '#a8432b',
  yellowOchre: '#c8973f',
  black: '#1c1a17',
  white: '#efe8da',
  paleGreen: '#7fa58f',
  // Recorded velvets (Paes); exact shades designed.
  crimson: '#7c0d1d',
  deepGreen: '#0e4a2b',
  // Dye range (madder, indigo, yellow); shades designed.
  madder: '#8e1f1c',
  indigo: '#2b4277',
  dyeYellow: '#d4a332',
  // Metals (designed albedos).
  gold: '#e8bb59',
  silver: '#e3e3e0',
  copper: '#c46e47',
};
const C = Object.fromEntries(Object.entries(PIGMENTS).map(([k, v]) => [k, hex(v)]));
const GOLD_DEEP = hex('#b5832c');
const GOLD_PALE = hex('#f7dc98');
const GOLD_LINE = hex('#7a4f18');
const LIME = hex('#f3efe5');
const PEARL = hex('#f4efe6');
const PEARL_SHADE = hex('#c9bfb4');
const DARK_BAND = hex('#2b2622');
const CREAM = hex('#ece3cf');

// ------------------------------------------------------------------ maths
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
// Two-argument length (Math.hypot is much slower in V8 hot loops).
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Anti-aliased coverage of a shape from its signed distance in pixels.
const cov = (d) => clamp01(0.5 - d);
// Coverage of a line of half-width hw around a signed distance.
// (Half-width is kept to at least 0.55 px so fine lines never vanish.)
const lineCov = (d, hw) => clamp01((hw < 0.55 ? 0.55 : hw) + 0.5 - Math.abs(d));
const wrapD = (d, p) => d - p * Math.round(d / p);

function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Periodic value noise over the whole tile: cx x cy lattice cells, smooth
// interpolation, values in [0, 1]. Tiles exactly because the lattice wraps.
function noiseField(w, h, cx, cy, seed) {
  cx = Math.max(1, Math.min(w, cx | 0));
  cy = Math.max(1, Math.min(h, cy | 0));
  const lat = new Float32Array(cx * cy);
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) lat[j * cx + i] = hash2(i, j, seed);
  if (cx === w && cy === h) return lat;
  const xi0 = new Int32Array(w);
  const xi1 = new Int32Array(w);
  const xs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const f = ((x + 0.5) * cx) / w - 0.5;
    const f0 = Math.floor(f);
    const t = f - f0;
    xi0[x] = ((f0 % cx) + cx) % cx;
    xi1[x] = (xi0[x] + 1) % cx;
    xs[x] = t * t * (3 - 2 * t);
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const f = ((y + 0.5) * cy) / h - 0.5;
    const f0 = Math.floor(f);
    const t = f - f0;
    const sy = t * t * (3 - 2 * t);
    const j0 = (((f0 % cy) + cy) % cy) * cx;
    const j1 = ((((f0 + 1) % cy) + cy) % cy) * cx;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const a = lat[j0 + xi0[x]];
      const b = lat[j0 + xi1[x]];
      const c = lat[j1 + xi0[x]];
      const d = lat[j1 + xi1[x]];
      const s = xs[x];
      out[row + x] = (a + (b - a) * s) * (1 - sy) + (c + (d - c) * s) * sy;
    }
  }
  return out;
}

// Fractal sum of periodic noise; each octave doubles the cell count.
function fbmField(w, h, cx, cy, octaves, seed, gain = 0.5) {
  const out = new Float32Array(w * h);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const f = noiseField(w, h, cx << o, cy << o, seed + o * 101);
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp;
    total += amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

// Periodic Worley noise: distance to the nearest feature point, in cell units
// (about 0..0.9), and that cell's random id in [0, 1).
function worleyField(w, h, cells, seed, second=false) {
  const f2=second?new Float32Array(w*h):null;
  const cy = Math.max(1, Math.round((cells * h) / w));
  const f1 = new Float32Array(w * h);
  const id = new Float32Array(w * h);
  // Pad the lattice once so the nine neighbour lookups need no modulo.
  const stride = cells + 2;
  const px = new Float32Array(stride * (cy + 2));
  const py = new Float32Array(px.length);
  const labels = new Float32Array(px.length);
  for (let y = -1; y <= cy; y++) {
    for (let x = -1; x <= cells; x++) {
      const i = (x + cells) % cells, j = (y + cy) % cy;
      const k = (y + 1) * stride + x + 1;
      px[k] = x + .15 + .7 * hash2(i, j, seed);
      py[k] = y + .15 + .7 * hash2(i, j, seed + 7);
      labels[k] = hash2(j * cells + i, 3, seed + 13);
    }
  }
  for (let y = 0; y < h; y++) {
    const gy = ((y + .5) * cy) / h;
    const row = Math.floor(gy) * stride;
    for (let x = 0; x < w; x++) {
      const gx = ((x + .5) * cells) / w;
      const start = row + Math.floor(gx);
      let best = 9, next = 9, bid = 0;
      for (let j = 0; j < 3; j++) {
        const offset = start + j * stride;
        for (let k = offset; k < offset + 3; k++) {
          const dx = px[k] - gx, dy = py[k] - gy;
          const d = dx * dx + dy * dy;
          if (d < best) { next=best; best = d; bid = k; } else if(second && d<next)next=d;
        }
      }
      f1[y * w + x] = Math.sqrt(best);
      if(second)f2[y*w+x]=Math.sqrt(next);
      id[y * w + x] = labels[bid];
    }
  }
  return { f1, f2, id };
}

// Plain weave of `p`-pixel thread cells: returns thread height in WEAVE.h and
// a per-thread brightness in WEAVE.t (slubs in hand-spun yarn).
const WEAVE = { h: 0, t: 1 };
function plainWeave(x, y, p, s) {
  const ix = (x / p) | 0;
  const iy = (y / p) | 0;
  const fx = ((x % p) + 0.5) / p;
  const fy = ((y % p) + 0.5) / p;
  const a = Math.sin(Math.PI * fx);
  const b = Math.sin(Math.PI * fy);
  const sw = 0.88 + 0.24 * hash2(ix, 7, s);
  const sf = 0.88 + 0.24 * hash2(3, iy, s + 1);
  if (((ix + iy) & 1) === 0) {
    WEAVE.h = a * (0.55 + 0.45 * b) * sw;
    WEAVE.t = sw;
  } else {
    WEAVE.h = b * (0.55 + 0.45 * a) * sf;
    WEAVE.t = sf;
  }
}

// ------------------------------------------------------------------ canvas
function canvas(w, h, alpha = false) {
  return {
    w, h,
    col: new Float32Array(w * h * 3),
    alpha: alpha ? new Float32Array(w * h).fill(1) : null,
    hgt: new Float32Array(w * h),
    rough: new Float32Array(w * h).fill(0.85),
    metal: new Float32Array(w * h),
  };
}
const S3 = [0, 0, 0];
function lerp3(a, b, t, out = S3) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}
function setCol(c, i, rgb, k = 1) {
  c.col[i * 3] = rgb[0] * k;
  c.col[i * 3 + 1] = rgb[1] * k;
  c.col[i * 3 + 2] = rgb[2] * k;
}
// Paint `rgb` over pixel i with coverage a.
function over(c, i, rgb, a) {
  if (a <= 0) return;
  const j = i * 3;
  c.col[j] += (rgb[0] - c.col[j]) * a;
  c.col[j + 1] += (rgb[1] - c.col[j + 1]) * a;
  c.col[j + 2] += (rgb[2] - c.col[j + 2]) * a;
}
function shade(c, i, k) {
  c.col[i * 3] *= k;
  c.col[i * 3 + 1] *= k;
  c.col[i * 3 + 2] *= k;
}

// ------------------------------------------------------------------ shapes
// Ellipse signed distance (approximate, good near the boundary).
function sdEllipse(x, y, a, b) {
  const k = hyp(x / a, y / b);
  if (k < 1e-6) return -Math.min(a, b);
  const g = hyp(x / (a * a), y / (b * b));
  return (k * (k - 1)) / Math.max(g, 1e-6);
}
function sdRoundBox(x, y, hx, hy, r) {
  const qx = Math.abs(x) - hx + r;
  const qy = Math.abs(y) - hy + r;
  return hyp(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
// Distance to an Archimedean spiral r = a + b*theta, limited to rMax.
function sdSpiral(x, y, a, b, rMax) {
  const r = hyp(x, y);
  let th = Math.atan2(y, x);
  if (th < 0) th += Math.PI * 2;
  const turn = Math.PI * 2 * b;
  const k = Math.round((r - a - b * th) / turn);
  const rr = a + b * th + k * turn;
  if (rr < a * 0.5 || rr > rMax) return Math.min(Math.abs(r - rMax), r + 1) + 2;
  return Math.abs(r - rr);
}

// =================================================================== generators

// Velvet: dense cut pile. Fibre-tip noise at fractions of a millimetre, a
// crushed nap that streaks along v (the pile direction), darker crushed
// patches. Sheen is added by the material (MeshPhysicalMaterial.sheen).
function genVelvet(base) {
  return (c) => {
    const { w, h } = c;
    const tips = noiseField(w, h, w / 2, h / 2, 11);
    const tips2 = noiseField(w, h, w, h, 12);
    const nap = fbmField(w, h, 4, 1, 4, 13); // streaks along v
    const crush = fbmField(w, h, 3, 3, 4, 14);
    for (let i = 0; i < w * h; i++) {
      const t = 0.55 * tips[i] + 0.45 * tips2[i];
      const n = nap[i];
      const k = 0.78 + 0.16 * n + 0.1 * (crush[i] - 0.5) + 0.06 * (t - 0.5);
      setCol(c, i, base, k);
      c.hgt[i] = 0.55 * t + 0.35 * n + 0.25 * crush[i];
      c.rough[i] = .73 + .14 * (1 - t) + .12 * crush[i];
    }
  };
}

// Plain fine cotton (white; tinted per use).
function genCottonPlain(c) {
  const { w, h } = c;
  const tone = fbmField(w, h, 4, 4, 3, 21);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      plainWeave(x, y, 4, 22);
      setCol(c, i, C.white, (0.9 + 0.08 * WEAVE.t) * (0.9 + 0.1 * WEAVE.h) * (0.97 + 0.06 * tone[i]));
      c.hgt[i] = WEAVE.h;
      c.rough[i] = 0.88 + 0.08 * (1 - WEAVE.h);
    }
  }
}

// Shared finish for dyed/painted cotton: weave relief and shading on top of
// whatever colour the pattern laid down.
function weaveFinish(c, x, y, i, tone, p = 4, seed = 31) {
  plainWeave(x, y, p, seed);
  shade(c, i, (0.9 + 0.08 * WEAVE.t) * (0.9 + 0.1 * WEAVE.h) * (0.96 + 0.08 * tone));
  c.hgt[i] = WEAVE.h;
  c.rough[i] = 0.88 + 0.08 * (1 - WEAVE.h);
}

// Chequer: black and yellow-ochre squares of 8 cm (tile 16 cm = 2 x 2), each
// ochre square with a fine dark outline as drawn at Lepakshi; dye edges wobble.
function genCottonChequer(c) {
  const { w, h } = c;
  const sq = w / 2;
  const tone = fbmField(w, h, 4, 4, 3, 41);
  const wob = fbmField(w, h, 16, 16, 2, 42);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ex = (x % sq) + 0.5;
      const ey = (y % sq) + 0.5;
      const dEdge = Math.min(ex, sq - ex, ey, sq - ey) + (wob[i] - 0.5) * 3;
      const dark = ((Math.floor(x / sq) + Math.floor(y / sq)) & 1) === 1;
      setCol(c, i, dark ? C.black : C.yellowOchre);
      if (!dark) over(c, i, C.black, lineCov(dEdge - 6, 1.1) * 0.9);
      weaveFinish(c, x, y, i, tone[i]);
    }
  }
}

// Lattice: fine dark lines on white, 2.5 cm cells, lines about 3 mm.
function genCottonLattice(c) {
  const { w, h } = c;
  const cell = w / 4;
  const tone = fbmField(w, h, 4, 4, 3, 51);
  const wob = fbmField(w, h, 16, 16, 2, 52);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const dx = Math.abs(wrapD(x + 0.5, cell));
      const dy = Math.abs(wrapD(y + 0.5, cell));
      setCol(c, i, C.white);
      over(c, i, C.black, cov(Math.min(dx, dy) - 3.6 - (wob[i] - 0.5) * 1.6) * 0.95);
      weaveFinish(c, x, y, i, tone[i]);
    }
  }
}

// Wavy stripe: bold dark wavy bands on white with a thin line between, four
// per 12 cm, one wave per tile width.
function genCottonWavy(c) {
  const { w, h } = c;
  const period = h / 4;
  const A = w * 0.055;
  const k = (Math.PI * 2) / w;
  const tone = fbmField(w, h, 4, 4, 3, 61);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const off = A * Math.sin(k * (x + 0.5));
      const slope = Math.sqrt(1 + (A * k * Math.cos(k * (x + 0.5))) ** 2);
      const yy = y + 0.5 - off;
      const local = yy - period * Math.floor(yy / period);
      const dBold = Math.abs(local - period * 0.3) / slope;
      const dThin = Math.abs(local - period * 0.74) / slope;
      setCol(c, i, C.white);
      over(c, i, C.black, cov(dBold - period * 0.17) * 0.95);
      over(c, i, C.black, lineCov(dThin, 1.0) * 0.85);
      weaveFinish(c, x, y, i, tone[i]);
    }
  }
}

// Dot grid: small dark rounded squares (7 mm) every 2 cm on a light ground.
function genCottonDots(c) {
  const { w, h } = c;
  const cell = w / 4;
  const tone = fbmField(w, h, 4, 4, 3, 71);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ix = Math.floor(x / cell);
      const iy = Math.floor(y / cell);
      const jx = (hash2(ix, iy, 72) - 0.5) * 2;
      const jy = (hash2(ix, iy, 73) - 0.5) * 2;
      const s = cell * (0.16 + 0.03 * hash2(ix, iy, 74));
      const d = sdRoundBox((x % cell) + 0.5 - cell / 2 - jx, (y % cell) + 0.5 - cell / 2 - jy, s, s, s * 0.35);
      setCol(c, i, C.white);
      over(c, i, C.black, cov(d) * 0.95);
      weaveFinish(c, x, y, i, tone[i]);
    }
  }
}

// Quilting: diamond-stitched padded cotton (riders' "quilted tunics").
function genQuilted(c) {
  const { w, h } = c;
  const p = w / 4;
  const tone = fbmField(w, h, 4, 4, 3, 81);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = Math.abs(wrapD(x + y + 1, p)) / Math.SQRT2;
      const b = Math.abs(wrapD(x - y, p)) / Math.SQRT2;
      const d = Math.min(a, b);
      const puff = Math.sqrt(clamp01(d / (p * 0.3)));
      const along = (a < b ? x - y : x + y) * 0.5;
      const stitch = d < 1.6 && wrapD(along, 6) > -1.5 ? 1 : 0;
      setCol(c, i, C.white, 0.78 + 0.22 * puff);
      over(c, i, C.yellowOchre, stitch * 0.5);
      weaveFinish(c, x, y, i, tone[i]);
      c.hgt[i] = puff * 2.2 + WEAVE.h * 0.3 - stitch * 0.3;
    }
  }
}

// White cloth with golden roses (the king, Paes): raised gold embroidery on
// fine white cotton. Two roses and two sprigs per 20 cm tile, half-drop.
function genWhiteGoldRoses(c) {
  const { w, h } = c;
  const tone = fbmField(w, h, 4, 4, 3, 91);
  const R = w * 0.15; // about 3 cm radius on a 20 cm tile
  const roses = [
    { x: w * 0.25, y: h * 0.25, rot: 0.3, big: true },
    { x: w * 0.75, y: h * 0.75, rot: 1.4, big: true },
    { x: w * 0.75, y: h * 0.25, rot: 2.2, big: false },
    { x: w * 0.25, y: h * 0.75, rot: 4.0, big: false },
  ];
  // Ground: fine white plain weave.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      plainWeave(x, y, 4, 92);
      setCol(c, i, C.white, (0.92 + 0.07 * WEAVE.t) * (0.9 + 0.1 * WEAVE.h) * (0.97 + 0.06 * tone[i]));
      c.hgt[i] = WEAVE.h * 0.5;
      c.rough[i] = 0.86;
    }
  }
  const outer = [];
  const inner = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    outer.push([Math.cos(a) * 0.56 * R, Math.sin(a) * 0.56 * R]);
    const b = ((k + 0.5) / 5) * Math.PI * 2;
    inner.push([Math.cos(b) * 0.3 * R, Math.sin(b) * 0.3 * R]);
  }
  const leaves = [Math.PI * 0.82, Math.PI * 1.18].map((la) => ({
    cx: Math.cos(la) * 1.12 * R, cy: Math.sin(la) * 1.12 * R, c: Math.cos(-la), s: Math.sin(-la),
  }));
  // Embroidery: each motif is stamped over its own (wrapped) bounding box.
  for (const r of roses) {
    const ext = Math.ceil(r.big ? R * 1.75 : R * 0.85);
    const cs = Math.cos(r.rot);
    const sn = Math.sin(r.rot);
    for (let oy = -ext; oy <= ext; oy++) {
      const y = (((Math.floor(r.y) + oy) % h) + h) % h;
      for (let ox = -ext; ox <= ext; ox++) {
        const x = (((Math.floor(r.x) + ox) % w) + w) % w;
        const i = y * w + x;
        const dx0 = wrapD(x + 0.5 - r.x, w);
        const dy0 = wrapD(y + 0.5 - r.y, h);
        const px = dx0 * cs - dy0 * sn;
        const py = dx0 * sn + dy0 * cs;
        const rr = hyp(px, py);
        const ang = Math.atan2(py, px);
        let gold = 0;
        let ridge = 0;
        let raise = 0;
        let line = 0;
        if (r.big) {
          // Outer petals: five overlapping discs round a core.
          let dO = rr - 0.58 * R;
          let arcs = 9;
          for (const [ox2, oy2] of outer) {
            const d = hyp(px - ox2, py - oy2) - 0.42 * R;
            dO = Math.min(dO, d);
            arcs = Math.min(arcs, Math.abs(d));
          }
          let dI = rr - 0.3 * R;
          for (const [ix2, iy2] of inner) dI = Math.min(dI, hyp(px - ix2, py - iy2) - 0.24 * R);
          const dC = rr - 0.13 * R;
          // Two leaves behind the rose.
          let dL = 9e9;
          let rib = 9e9;
          for (const L of leaves) {
            const qx = px - L.cx;
            const qy = py - L.cy;
            const lx = qx * L.c - qy * L.s;
            const ly = qx * L.s + qy * L.c;
            dL = Math.min(dL, sdEllipse(lx, ly, 0.48 * R, 0.2 * R));
            if (Math.abs(lx) < 0.42 * R) rib = Math.min(rib, Math.abs(ly));
          }
          const inRose = cov(dO);
          const inLeaf = cov(dL) * (1 - inRose);
          const g = Math.max(inRose, inLeaf);
          if (g > gold) {
            gold = g;
            // Satin stitches radial on petals, along the leaf on leaves,
            // French knots in the centre.
            if (dC < 0) ridge = 0.5 + 0.5 * Math.cos(px * 1.3) * Math.cos(py * 1.3);
            else if (inRose > 0) ridge = 0.5 + 0.5 * Math.cos(ang * 46);
            else ridge = 0.5 + 0.5 * Math.cos((px + py) * 1.4);
            const dome = inRose > 0 ? clamp01(-Math.max(dO, -dI * 0.6) / (0.12 * R)) : clamp01(-dL / (0.08 * R));
            raise = 0.55 + 0.35 * dome + (dI < 0 ? 0.25 : 0) + (dC < 0 ? 0.2 : 0);
            line = Math.max(
              lineCov(dO, 0.8),
              inRose > 0 ? lineCov(arcs, 0.6) * 0.8 : 0,
              lineCov(dI, 0.7),
              lineCov(dC, 0.7),
              inLeaf > 0 ? Math.max(lineCov(dL, 0.7), lineCov(rib, 0.5)) : 0,
            );
          }
        } else {
          // Sprig: three buds and a pair of small leaves.
          let dB = 9e9;
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2 + 0.5;
            dB = Math.min(dB, hyp(px - Math.cos(a) * 0.22 * R, py - Math.sin(a) * 0.22 * R) - 0.15 * R);
          }
          const dl = Math.min(sdEllipse(px - 0.5 * R, py, 0.26 * R, 0.1 * R), sdEllipse(px + 0.5 * R, py, 0.26 * R, 0.1 * R));
          const d = Math.min(dB, dl);
          const g = cov(d);
          if (g > gold) {
            gold = g;
            ridge = 0.5 + 0.5 * Math.cos(ang * 30);
            raise = 0.5 + 0.3 * clamp01(-d / 3);
            line = lineCov(d, 0.7);
          }
        }
        if (gold > c.metal[i]) {
          const gc = lerp3(GOLD_DEEP, GOLD_PALE, 0.25 + 0.55 * ridge);
          over(c, i, gc, gold);
          over(c, i, GOLD_LINE, line * gold * 0.75);
          c.hgt[i] = c.hgt[i] * (1 - gold) + gold * (raise + 0.25 * ridge + 0.2 * line);
          c.rough[i] = c.rough[i] * (1 - gold) + gold * (0.28 + 0.2 * (1 - ridge));
          c.metal[i] = gold;
        }
      }
    }
  }
}

// Brocade: madder-red silk twill with a gold lozenge trellis (3 x 4 cm
// lozenges), a gold quatrefoil in each lozenge and a white boss where the
// trellis crosses. Gold is metallic weft floats. Ground colour designed.
function genBrocade(c) {
  const { w, h } = c;
  const ground = hex('#7a1a1b');
  const tone = fbmField(w, h, 4, 4, 3, 101);
  const sx = 2 / w;
  const sy = 2 / h;
  const g1 = hyp(sx, sy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const U = (x + 0.5) * sx;
      const V = (y + 0.5) * sy;
      const a = U + V;
      const b = U - V;
      const dA = Math.abs(a - Math.round(a)) / g1;
      const dB = Math.abs(b - Math.round(b)) / g1;
      const sa = a - Math.floor(a) - 0.5;
      const sb = b - Math.floor(b) - 0.5;
      const lx = ((sa + sb) / 2) / sx;
      const ly = ((sa - sb) / 2) / sy;
      // Ground twill.
      const tw = 0.5 + 0.5 * Math.sin(((x + y) * Math.PI * 2) / 4);
      setCol(c, i, ground, (0.86 + 0.1 * tw) * (0.95 + 0.1 * tone[i]));
      c.hgt[i] = tw * 0.5;
      c.rough[i] = 0.5 + 0.1 * (1 - tw);
      // Trellis.
      const dT = Math.min(dA, dB) - 2.8;
      // Quatrefoil at the lozenge centre.
      const r = hyp(lx, ly);
      const ang = Math.atan2(ly, lx);
      const dF = r - (0.11 * w) * (0.62 + 0.38 * Math.abs(Math.cos(2 * ang)));
      const dBoss = Math.min(
        hyp(wrapD(x + 0.5, w / 2), wrapD(y + 0.5, h / 2)),
        hyp(wrapD(x + 0.5 - w / 4, w / 2), wrapD(y + 0.5 - h / 4, h / 2)),
      ) - 4.5;
      const g = Math.max(cov(dT), cov(dF));
      if (g > 0) {
        const float = 0.5 + 0.5 * Math.sin((y * Math.PI * 2) / 4);
        over(c, i, lerp3(GOLD_DEEP, GOLD_PALE, 0.3 + 0.5 * float), g);
        over(c, i, GOLD_LINE, Math.max(lineCov(dT, 0.6), lineCov(dF, 0.6)) * g * 0.6);
        c.hgt[i] = c.hgt[i] * (1 - g) + g * (0.9 + 0.4 * float);
        c.rough[i] = c.rough[i] * (1 - g) + g * (0.32 + 0.12 * (1 - float));
        c.metal[i] = g;
      }
      const bw = cov(dBoss);
      if (bw > 0) {
        over(c, i, C.white, bw);
        c.metal[i] *= 1 - bw;
        c.hgt[i] += bw * 0.8 * clamp01(-dBoss / 4.5);
        c.rough[i] = c.rough[i] * (1 - bw) + bw * 0.45;
      }
    }
  }
}

// Fine silk: pale, lustrous; tinted per use. Lustre streaks along the warp.
function genSilk(c) {
  const { w, h } = c;
  const lustre = fbmField(w, h, 2, 16, 4, 111);
  const fine = noiseField(w, h, w / 2, h, 112);
  const base = hex('#f1e9da');
  for (let i = 0; i < w * h; i++) {
    // Longer floats than plain cotton. Alternate the crossing thread
    // every fourth pick, shifting the interlace across neighbouring yarns.
    const x=i%w, y=Math.floor(i/w);
    const crossing=((Math.floor(x/4)+Math.floor(y/4))&3)===0;
    const crown=((crossing?x:y)+1)%4<2 ? .32 : .84;
    const shine=crown*(crossing ? .42 : .78)+.22*lustre[i];
    setCol(c,i,base,.90+.075*lustre[i]+.053*shine);
    c.hgt[i]=.105*fine[i]+.23*lustre[i]+.23*crown;
    c.rough[i]=.48-.21*shine+.024*(fine[i]-.5);
  }
}

// Silk with pearl rosettes (maids' caps): eight pearls round a centre pearl on
// a gold wire ring, two rosettes per 8 cm tile.
function genSilkPearl(c) {
  genSilk(c);
  const { w, h } = c;
  const centres = [[w * 0.25, h * 0.25], [w * 0.75, h * 0.75]];
  const ringR = w * 0.16;
  const pr = w * 0.037;
  const cr = w * 0.052;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      for (const [cx, cy] of centres) {
        const dx = wrapD(x + 0.5 - cx, w);
        const dy = wrapD(y + 0.5 - cy, h);
        const rr = hyp(dx, dy);
        if (rr > ringR + pr + 6) continue;
        // Soft contact shadow so the pearls stand off the pale silk.
        const ringD = Math.min(Math.abs(rr - ringR), rr) - pr;
        shade(c, i, 1 - 0.18 * clamp01(1 - Math.abs(ringD - 2) / 4));
        // Gold wire ring.
        const wire = lineCov(rr - ringR, 1.2);
        if (wire > 0) {
          over(c, i, C.gold, wire);
          c.metal[i] = Math.max(c.metal[i], wire);
          c.rough[i] = c.rough[i] * (1 - wire) + wire * 0.3;
          c.hgt[i] += wire * 0.4;
        }
        // Pearls.
        let best = rr - cr;
        let bx = dx;
        let by = dy;
        let rad = cr;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const qx = dx - Math.cos(a) * ringR;
          const qy = dy - Math.sin(a) * ringR;
          const d = hyp(qx, qy) - pr;
          if (d < best) {
            best = d;
            bx = qx;
            by = qy;
            rad = pr;
          }
        }
        const p = cov(best);
        if (p > 0) {
          const z = Math.sqrt(clamp01(1 - (bx * bx + by * by) / (rad * rad)));
          const lit = clamp01(0.55 + 0.45 * (z * 0.7 + (-bx + by) / rad * 0.3));
          over(c, i, lerp3(PEARL_SHADE, PEARL, lit), p);
          c.hgt[i] = c.hgt[i] * (1 - p) + p * (1 + 2.2 * z);
          c.rough[i] = c.rough[i] * (1 - p) + p * 0.2;
          c.metal[i] *= 1 - p;
        }
      }
    }
  }
}

// Pleated festoon (decal on a fan): u runs across the fan, v from the rim
// (0) to the knot at the top (1). Twelve pleats, each ending in a scallop
// with a dark double edge line, as the white fans hang in the Lepakshi murals.
export const FESTOON_PLEATS = 12;
function genFestoon(c) {
  const { w, h } = c;
  const N = FESTOON_PLEATS;
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const u = (x + 0.5) / w;
      const f = u * N - Math.floor(u * N);
      const tri = 1 - Math.abs(2 * f - 1);
      const s = 2 * f - 1;
      const edge = 0.11 * (1 - Math.sqrt(clamp01(1 - s * s)));
      const dRim = (v - edge) * h; // > 0 inside the cloth
      c.alpha[i] = clamp01(dRim + 0.5);
      const fold = tri * (1 - 0.6 * v);
      setCol(c, i, C.white, 0.78 + 0.22 * fold);
      // Dark fold lines between pleats, fading towards the knot.
      over(c, i, C.black, lineCov(Math.min(f, 1 - f) * (w / N), 0.6) * 0.55 * (1 - v));
      // Double edge line along the scallops.
      over(c, i, C.black, lineCov(dRim - 1.5, 1.0) * 0.9);
      over(c, i, C.black, lineCov(dRim - 7, 0.7) * 0.7);
      // Gathered knot at the top.
      const knot = smooth(0.9, 0.93, v);
      over(c, i, C.yellowOchre, knot * 0.8);
      over(c, i, C.black, lineCov((v - 0.9) * h, 0.7) * 0.8);
      c.hgt[i] = fold * 1.0 + knot * 0.4;
      c.rough[i] = 0.9;
    }
  }
}

// Border band of roundels: on a dark band, circles with a beaded ochre rim, a
// cream field and a four-petal cross. One roundel per 24 cm.
function genBorderRoundels(c) {
  const { w, h } = c;
  const tone = fbmField(w, h, 4, 4, 3, 121);
  const cx = w / 2;
  const cy = h / 2;
  const s = w / 256;
  const RULES = [6 * s, 18 * s, h - 6 * s, h - 18 * s];
  const BEADS = [12 * s, h - 12 * s];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;
      setCol(c, i, DARK_BAND, 0.9 + 0.2 * tone[i]);
      let paint = 0;
      // Edge strips: ochre rules with a row of beads between.
      for (const yy of RULES) {
        const a = lineCov(y + 0.5 - yy, 1.3 * s);
        over(c, i, C.yellowOchre, a);
        paint = Math.max(paint, a);
      }
      for (const yy of BEADS) {
        const d = hyp(wrapD(x + 0.5, 10 * s), y + 0.5 - yy) - 2.3 * s;
        over(c, i, CREAM, cov(d));
      }
      const r = hyp(px, py);
      if (r > 108 * s) {
        c.hgt[i] = 0.3 * tone[i] + 0.3 * paint;
        c.rough[i] = 0.82;
        continue;
      }
      const ang = Math.atan2(py, px);
      // Beaded rim: sixteen ochre beads with dark outlines.
      const step = (Math.PI * 2) / 16;
      const ak = Math.round(ang / step) * step;
      const db = hyp(px - Math.cos(ak) * 90 * s, py - Math.sin(ak) * 90 * s) - 15 * s;
      over(c, i, C.yellowOchre, cov(db));
      over(c, i, C.black, lineCov(db, 0.8 * s) * 0.9);
      over(c, i, C.white, cov(hyp(px - Math.cos(ak) * 92 * s, py - Math.sin(ak) * 92 * s) - 3 * s) * 0.6);
      // Ring and cream field.
      over(c, i, C.yellowOchre, lineCov(r - 76 * s, 2.5 * s));
      over(c, i, C.black, lineCov(r - 72 * s, 0.8 * s));
      over(c, i, CREAM, cov(r - 71 * s));
      // Four-petal cross.
      let dP = 9e9;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const qx = px * Math.cos(a) + py * Math.sin(a);
        const qy = -px * Math.sin(a) + py * Math.cos(a);
        dP = Math.min(dP, sdEllipse(qx - 36 * s, qy, 25 * s, 11 * s));
        dP = Math.min(dP, hyp(qx - 60 * s, qy) - 6 * s);
      }
      over(c, i, C.yellowOchre, cov(dP));
      over(c, i, C.black, lineCov(dP, 1.0 * s));
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        over(c, i, C.black, cov(hyp(px - Math.cos(a) * 42 * s, py - Math.sin(a) * 42 * s) - 4.5 * s));
      }
      const dc = r - 10 * s;
      over(c, i, C.black, cov(dc));
      over(c, i, C.yellowOchre, cov(r - 5 * s));
      paint = Math.max(paint, cov(r - 98 * s));
      c.hgt[i] = 0.3 * tone[i] + 0.3 * paint;
      c.rough[i] = 0.82;
    }
  }
}

// Cartouche outline shared by both motifs: a cusped lobed shape, lobes at
// the top, sides and a pointed bottom lobe (hard union keeps the cusps).
const LOBES = [0, 54, 30, -58, 24, 30, 58, 24, 30, -38, -32, 28, 38, -32, 28, 0, -68, 22];
function sdCartouche(px, py, s) {
  let d = hyp(px, py) - 46 * s;
  for (let k = 0; k < LOBES.length; k += 3) d = Math.min(d, hyp(px - LOBES[k] * s, py - LOBES[k + 1] * s) - LOBES[k + 2] * s);
  return d;
}

// Border band of cartouches: cusped trefoil-ended cartouches filled black
// with white dot-flowers, alternating with ochre scrollwork cartouches, on a
// cream band. Two motifs per 60 cm.
function genBorderCartouche(c) {
  const { w, h } = c;
  const s = h / 256;
  const tone = fbmField(w, h, 8, 4, 3, 131);
  const florets = [[-40, 26], [40, 26], [0, 50], [-26, -30], [26, -30], [0, -60], [-62, 18], [62, 18], [-44, -6], [44, -6]];
  const RULES = [5 * s, 13 * s, h - 5 * s, h - 13 * s];
  const BEADS = [9 * s, h - 9 * s];
  const ROSETTES = [16 * s, h - 16 * s];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      setCol(c, i, CREAM, 0.94 + 0.1 * tone[i]);
      let paint = 0;
      // Edge rules and bead rows.
      for (const yy of RULES) over(c, i, C.yellowOchre, lineCov(y + 0.5 - yy, 1.6 * s));
      for (const yy of BEADS) {
        if (Math.abs(y + 0.5 - yy) < 3 * s) over(c, i, C.black, cov(hyp(wrapD(x + 0.5, 7 * s), y + 0.5 - yy) - 1.5 * s) * 0.8);
      }
      // Half rosettes on the rules between motifs.
      for (const yy of ROSETTES) {
        const dx = wrapD(x + 0.5, w / 2);
        const dy = y + 0.5 - yy;
        if (Math.abs(dx) > 18 * s || Math.abs(dy) > 18 * s) continue;
        const r = hyp(dx, dy);
        const d = r - 16 * s;
        if (d < 1) {
          over(c, i, DARK_BAND, cov(d));
          const ray = Math.abs(wrapD(Math.atan2(dy, dx), Math.PI / 6)) * r;
          over(c, i, CREAM, lineCov(ray, 0.9 * s) * cov(d + 3 * s) * (r > 4 * s ? 1 : 0));
        }
      }
      // Motif A: black cartouche.
      const ax = x + 0.5 - w / 4;
      const ay = y + 0.5 - h / 2;
      const dA = Math.abs(ax) < 104 * s && Math.abs(ay) < 108 * s ? sdCartouche(ax, ay, s) : 99;
      if (dA < 14 * s) {
        over(c, i, C.black, lineCov(dA - 11 * s, 0.8 * s));
        over(c, i, C.yellowOchre, cov(dA - 9.5 * s));
        over(c, i, C.black, cov(dA - 1.2 * s));
        if (dA < 0) {
          paint = 1;
          // Central flower: ochre disc, ring of white petals.
          const r = hyp(ax, ay);
          over(c, i, C.yellowOchre, cov(r - 9 * s));
          over(c, i, C.white, cov(r - 3.5 * s));
          const pa = Math.round(Math.atan2(ay, ax) / (Math.PI / 3)) * (Math.PI / 3);
          over(c, i, C.white, cov(hyp(ax - Math.cos(pa) * 16 * s, ay - Math.sin(pa) * 16 * s) - 4.6 * s));
          // White dot-flowers: five dots round a centre dot.
          for (const [fx, fy] of florets) {
            const qx = ax - fx * s;
            const qy = ay - fy * s;
            const fr = hyp(qx, qy);
            if (fr > 12 * s) continue;
            const fa = Math.round(Math.atan2(qy, qx) / (Math.PI * 0.4)) * (Math.PI * 0.4);
            over(c, i, C.white, cov(hyp(qx - Math.cos(fa) * 6 * s, qy - Math.sin(fa) * 6 * s) - 2.6 * s) * 0.95);
            over(c, i, C.yellowOchre, cov(fr - 2.4 * s));
          }
        }
        paint = Math.max(paint, cov(dA - 10 * s));
      }
      // Motif B: ochre scrollwork cartouche.
      const bx = x + 0.5 - (3 * w) / 4;
      const by = y + 0.5 - h / 2;
      const dB = Math.abs(bx) < 104 * s && Math.abs(by) < 108 * s ? sdCartouche(bx, by, s * 0.96) : 99;
      if (dB < 14 * s) {
        over(c, i, C.yellowOchre, cov(Math.abs(dB - 5 * s) - 4 * s));
        over(c, i, C.black, lineCov(dB - 0.5 * s, 0.7 * s) * 0.8);
        over(c, i, C.black, lineCov(dB - 10 * s, 0.7 * s) * 0.8);
        if (dB < 0) {
          // Paired spirals (C-scrolls) mirrored about the axis, and a flower.
          const mx = Math.abs(bx);
          const dS = Math.min(
            sdSpiral(mx - 30 * s, by - 14 * s, 3 * s, 3.4 * s, 26 * s),
            sdSpiral(mx - 24 * s, -(by + 30 * s), 3 * s, 2.8 * s, 20 * s),
          );
          over(c, i, C.yellowOchre, lineCov(dS, 2.2 * s));
          over(c, i, C.black, lineCov(Math.abs(dS) - 2.8 * s, 0.5 * s) * 0.7);
          const r = hyp(bx, by + 2 * s);
          const pa = Math.round(Math.atan2(by + 2 * s, bx) / (Math.PI / 4)) * (Math.PI / 4);
          const dPet = hyp(bx - Math.cos(pa) * 9 * s, by + 2 * s - Math.sin(pa) * 9 * s) - 5 * s;
          over(c, i, C.black, lineCov(dPet, 0.6 * s) * 0.8);
          over(c, i, C.yellowOchre, cov(r - 5 * s));
          paint = Math.max(paint, 0.6);
        }
      }
      c.hgt[i] = 0.3 * tone[i] + 0.25 * paint;
      c.rough[i] = 0.82;
    }
  }
}

// Gold leaf: 8 cm leaves laid in overlapping courses, hammered (Worley
// dimples), each leaf a slightly different tint and burnish; a little red
// bole shows in rare cracks.
function genGilding(c) {
  const { w, h } = c;
  const leaf = w / 4;
  const ham = worleyField(w, h, 20, 141);
  const wr = fbmField(w, h, 16, 16, 3, 142);
  const tone = fbmField(w, h, 4, 4, 3, 143);
  const rub = noiseField(w, h, 9, 112, 146);
  const bole = hex('#8a3a22');
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / leaf);
    const shift = Math.floor(hash2(row, 0, 144) * 4) * (leaf / 4);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const xs = (x + shift) % w;
      const col = Math.floor(xs / leaf);
      const lid = hash2(col, row, 145);
      const ex = (xs % leaf) + 0.5 + (wr[i] - 0.5) * 4;
      const ey = (y % leaf) + 0.5 + (wr[i] - 0.5) * 4;
      const dEdge = Math.min(ex, leaf - ex, ey, leaf - ey);
      const seam = lineCov(dEdge, 0.5) * 0.6;
      const dimple = ham.f1[i];
      const burnish = .18 + .40 * lid + .27 * tone[i] + .15 * rub[i];
      lerp3(GOLD_DEEP, GOLD_PALE, clamp01(0.35 + 0.35 * lid + 0.25 * (tone[i] - 0.5) + 0.3 * (0.5 - dimple)));
      setCol(c, i, S3, 1 - 0.12 * seam);
      const crack = smooth(0.82, 0.86, wr[i]) * smooth(0.6, 0.7, tone[i]);
      over(c, i, bole, crack * 0.8);
      c.hgt[i] = (1 - dimple * dimple) * 0.8 + seam * 0.35 + .072 * rub[i] + 0.2 * wr[i] - crack * 0.4;
      // A rubbed leaf reflects in broad patches. Exposed clay ground and
      // seams scatter instead of carrying the same sharp metallic lobe.
      c.rough[i] = .26 + .17*(1-burnish) + .085*dimple + .16*seam + .41*crack;
      c.metal[i] = 1 - crack*.91;
    }
  }
}

// Half-width of an upright pointed leaf at height t in [0, 1]: narrow stalk,
// widest at about a third, tapering to a point.
function leafProfile(t) {
  if (t < 0.32) return 0.25 + 0.75 * Math.sin((t / 0.32) * Math.PI * 0.5);
  return Math.pow(1 - (t - 0.32) / 0.68, 1.25);
}

// Carved, gilt foliage band: two upright leaves per 20 cm with turned-over
// tips whose undersides are painted red and blue in turn (Paes on the palace
// dance hall: "the reverses of the leaves in red and blue"), a smaller row of
// leaves behind, deep recesses, and a beaded fillet at the base.
function genGildingCarved(c) {
  const { w, h } = c;
  const ham = worleyField(w, h, 24, 151);
  const tone = fbmField(w, h, 4, 4, 3, 152);
  const recess = hex('#3a1a12');
  const under = [C.redOchre, C.indigo];
  const leafW = w / 2;
  const GILT = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const gilt = lerp3(GOLD_DEEP, GOLD_PALE, clamp01(0.4 + 0.3 * (tone[i] - 0.5) + 0.3 * (0.5 - ham.f1[i])), GILT);
      setCol(c, i, recess);
      let height = 0;
      let metal = 0;
      let rough = 0.8;
      // Back row (offset half a leaf, shorter), seen between the front leaves.
      const bxl = wrapD(x + 0.5, leafW);
      const bly = (y + 0.5 - 18) / (h * 0.62);
      if (bly > 0 && bly < 1) {
        const hw = leafW * 0.36 * leafProfile(bly);
        const d = Math.abs(bxl) - hw;
        const a = cov(d);
        if (a > 0) {
          setCol(c, i, lerp3(recess, gilt, a * 0.8));
          height = a * (0.35 + 0.3 * clamp01(-d / 10));
          metal = a;
          rough = 0.35;
        }
      }
      // Front row.
      const k = Math.floor((x + 0.5) / leafW);
      const lx = (x + 0.5) - (k + 0.5) * leafW;
      const ly = (y + 0.5 - 14) / (h - 24);
      if (ly > 0 && ly < 1) {
        const lobes = 1 + 0.05 * Math.abs(Math.sin(ly * Math.PI * 5));
        const hw = leafW * 0.44 * leafProfile(ly) * lobes;
        const d = Math.abs(lx) - hw;
        const a = cov(d);
        if (a > 0) {
          const curl = ly > 0.7;
          const dome = clamp01(-d / 14);
          if (curl) {
            const tipT = (ly - 0.7) / 0.3;
            setCol(c, i, under[k % 2], 0.85 + 0.15 * tone[i]);
            over(c, i, recess, (1 - a));
            // Gilt rim where the leaf turns over.
            const rim = lineCov((ly - 0.7) * (h - 24), 1.6);
            over(c, i, gilt, rim);
            height = Math.max(height, a * (1.2 + 0.4 * dome - 0.3 * tipT));
            metal = rim;
            rough = 0.75 * (1 - rim) + 0.3 * rim;
          } else {
            setCol(c, i, gilt);
            over(c, i, recess, 1 - a);
            const rib = lineCov(lx, 1.2) * (ly > 0.08 ? 1 : 0);
            const veins = lineCov(Math.abs(wrapD(Math.abs(lx) * 0.8 + ly * 60, 14)), 0.7) * 0.6;
            shade(c, i, 1 - 0.25 * rib - 0.15 * veins);
            height = Math.max(height, a * (0.7 + 0.6 * dome - 0.3 * rib - 0.15 * veins));
            metal = a;
            rough = 0.28 + 0.15 * ham.f1[i];
          }
        }
      }
      // Beaded fillet at the base.
      if (y < 14) {
        const d = hyp(wrapD(x + 0.5, 12), y + 0.5 - 7) - 5.5;
        const a = cov(d);
        setCol(c, i, lerp3(recess, gilt, a));
        height = a * (0.6 + 0.5 * clamp01(-d / 5.5));
        metal = a;
        rough = 0.3;
      }
      c.hgt[i] = height + 0.05 * ham.f1[i];
      c.metal[i] = metal;
      c.rough[i] = rough;
    }
  }
}

// Lime plaster: very white, smooth, with soft trowel arcs and fine sand.
function genLimePlaster(c) {
  const { w, h } = c;
  const mott = fbmField(w, h, 4, 4, 4, 161);
  const sand = noiseField(w, h, w, h, 162);
  const lime = noiseField(w, h, 39, 39, 164);
  const r = rng(163);
  const strokes = [];
  for (let k = 0; k < 34; k++) {
    strokes.push({
      x: r() * w, y: r() * h, rad: 40 + r() * 60, a0: r() * Math.PI * 2, span: 0.7 + r() * 1.4, width: 10 + r() * 18,
    });
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let ridge = 0;
      let smoothed = 0;
      for (const s of strokes) {
        const dx = wrapD(x + 0.5 - s.x, w);
        const lim = s.rad + s.width;
        if (dx > lim || dx < -lim) continue;
        const dy = wrapD(y + 0.5 - s.y, h);
        if (dy > lim || dy < -lim) continue;
        const rr = hyp(dx, dy);
        const t = (rr - s.rad) / s.width;
        if (t < -1 || t > 1) continue;
        let a = Math.atan2(dy, dx) - s.a0;
        a -= Math.PI * 2 * Math.floor(a / (Math.PI * 2));
        if (a > s.span) continue;
        const fade = Math.sin((a / s.span) * Math.PI);
        smoothed = Math.max(smoothed, fade * (1 - t * t));
        ridge += fade * Math.exp(-((t - 0.85) ** 2) * 40) * 0.6;
      }
      setCol(c, i, LIME, .846 + .164*mott[i] + .034*smoothed - .048*ridge + .055*sand[i]);
      const pore = smooth(.21, .025, sand[i]) * smooth(.43, .16, lime[i]) * (1 - smoothed);
      shade(c, i, 1 - .19 * pore + .068 * (lime[i] - .5));
      c.hgt[i] = .4 * mott[i] + ridge + .12 * sand[i] - .27 * pore;
      c.rough[i] = .89 - .15 * smoothed + .08 * (sand[i] - .5) + .08 * ridge;
    }
  }
}

// Red ochre painted field on lime: brushed, with the lime ground showing
// faintly where the paint thins.
function genPaintedWall(c) {
  const { w, h } = c;
  const brush = fbmField(w, h, 3, 24, 3, 171);
  const blot = fbmField(w, h, 6, 6, 5, 172);
  const sand = noiseField(w, h, w, h, 173);
  for (let i = 0; i < w * h; i++) {
    const thin = smooth(0.55, 0.9, blot[i]) * 0.1 + 0.05 * (1 - brush[i]);
    lerp3(C.redOchre, LIME, thin);
    setCol(c, i, S3, 0.9 + 0.14 * brush[i] - 0.04 * sand[i]);
    c.hgt[i] = 0.3 * brush[i] + 0.15 * sand[i];
    c.rough[i] = 0.88;
  }
}

// Timber: straight grain along v, dark oiled wood with latewood lines and
// sunk pores. Species and finish are not recorded (designed).
function genTimber(c) {
  const { w, h } = c;
  const warp = fbmField(w, h, 2, 1, 3, 181);
  const ringVar = fbmField(w, h, 6, 1, 2, 182);
  const tone = fbmField(w, h, 3, 6, 3, 183);
  const early = hex('#855433');
  const late = hex('#3a2312');
  const pore = hex('#1e120a');
  const fibre = noiseField(w, h, 168, 13, 187);
  // Slightly wandering fibres, with narrow bands of closely spaced
  // latewood where the board cuts obliquely through the growth rings.
  const curl = noiseField(w, h, 7, 3, 188);
  const cycles = 16;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // Grain diverges around a small knot, then closes downstream.
      const dx=wrapD(x-w*.42,w),dy=wrapD(y-h*.63,h)*.91;
      const knot=Math.exp(-dx*dx/1300-dy*dy/4800);
      const q = x + .5 + (warp[i] - .5) * 26 + (curl[i] - .5) * 5 - .78*dx*knot;
      const ph = (q * cycles) / w + (ringVar[i] - 0.5) * 2.4;
      const ring = ph - Math.floor(ph);
      const lateW = smooth(0.45, 0.85, ring) * (1 - smooth(0.88, 1.0, ring));
      const line = smooth(.11, .01, Math.abs(ring - .85)) * (.35 + .65 * curl[i]);
      lerp3(early, late, lateW * .65 + line * .32);
      setCol(c, i, S3, .69 + .29*tone[i] + .08*hash2(x,y,186) + .08*warp[i] + .17*fibre[i]);
      // Pores: sparse short dashes along the grain in the earlywood.
      const pcx = Math.floor(x / 4);
      const pcy = Math.floor(y / 16);
      let pd = 0;
      if (hash2(pcx, pcy, 184) > 0.9 && lateW < 0.2) {
        const ox = (x % 4) + .5 - 2 + (fibre[i] - .5) * 1.5;
        const oy = (y % 16) + .5 - 8 - (hash2(pcx, pcy, 185) - .5) * 6;
        pd = cov(sdEllipse(ox, oy, .57, 1.3 + 3 * fibre[i]));
      }
      over(c, i, pore, pd * .46);
      // Tight latewood takes the smoother finish. Interrupted medullary
      // streaks turn lighter across the grain and break up the dark rings.
      const ray=smooth(.70,.9,fibre[i])*smooth(.28,.67,curl[i])*(1-pd);
      const oil=smooth(.22,.74,.54*lateW+.46*warp[i])*(1-pd);
      shade(c,i,1+.19*ray-.054*oil-.46*smooth(.88,.99,knot));
      c.hgt[i]=.095*lateW+.048*line+.19*tone[i]-.38*pd+.081*fibre[i];
      c.rough[i]=.54-.16*oil+.31*pd+.079*(fibre[i]-.5)-.052*ray;
    }
  }
}

// Copper gilt: gold over copper, the copper showing redder where worn.
function genCopperGilt(c) {
  const { w, h } = c;
  const ham = worleyField(w, h, 10, 191);
  const wear = fbmField(w, h, 8, 8, 4, 192);
  const ox = hex('#6b3b25');
  for (let i = 0; i < w * h; i++) {
    const wm = smooth(0.64, 0.72, wear[i]) * 0.8;
    lerp3(GOLD_DEEP, GOLD_PALE, clamp01(0.45 + 0.4 * (0.5 - ham.f1[i])));
    lerp3(S3, C.copper, wm);
    setCol(c, i, S3);
    const tarnish=smooth(.7,.79,wear[i])*.33;
    over(c,i,ox,tarnish);
    c.hgt[i] = (1 - ham.f1[i] ** 2) * 0.6 - wm * 0.3;
    c.rough[i]=.29+.14*wm+.095*ham.f1[i]+.43*tarnish;
    c.metal[i]=1-tarnish;
  }
}

// Silver sheet: pale, with fine lengthwise scratches, hammer marks and a
// slight tarnish in patches.
function genSilver(c) {
  const { w, h } = c;
  const tarn = fbmField(w, h, 4, 4, 4, 201);
  const scratch = fbmField(w, h, 1, 64, 2, 202);
  const ham = worleyField(w, h, 8, 203);
  const tarnish = hex('#8c8576');
  for (let i = 0; i < w * h; i++) {
    const t = smooth(0.5, 0.85, tarn[i]) * 0.3;
    lerp3(C.silver, tarnish, t);
    setCol(c, i, S3, 0.95 + 0.08 * (scratch[i] - 0.5));
    c.hgt[i] = 0.4 * scratch[i] + 0.4 * (1 - ham.f1[i] ** 2);
    c.rough[i] = 0.22 + 0.25 * t + 0.12 * Math.abs(scratch[i] - 0.5);
    c.metal[i] = 1;
  }
}

// Damask (horse trappings): tone-on-tone ogee lattice with rosettes, the
// pattern in satin (smoother, slightly lighter) on a twill ground. Pale so
// that the instance colour sets the hue (designed).
function genDamask(c) {
  const { w, h } = c;
  const base = hex('#eee6d6');
  const colW = w / 2;
  const A = colW * 0.38;
  const k = (Math.PI * 2) / h;
  const motifs = [[colW / 2, h / 4, 1], [0, (3 * h) / 4, 1], [colW / 2, (3 * h) / 4, 0], [0, h / 4, 0]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const xc = (x % colW) + 0.5 - colW / 2;
      const s = A * Math.sin(k * (y + 0.5));
      const sl = Math.sqrt(1 + (A * k * Math.cos(k * (y + 0.5))) ** 2);
      const dCurve = Math.min(Math.abs(xc - s), Math.abs(xc + s)) / sl;
      let satin = cov(Math.abs(dCurve) - 3);
      for (const [mx, my, big] of motifs) {
        const dx = wrapD(x + 0.5 - mx, colW);
        const dy = wrapD(y + 0.5 - my, h);
        const r = hyp(dx, dy);
        const ang = Math.atan2(dy, dx);
        const R = big ? colW * 0.2 : colW * 0.1;
        const d = r - R * (0.65 + 0.35 * Math.abs(Math.cos(4 * ang)));
        satin = Math.max(satin, cov(d) * (r < R * 0.25 ? 0.4 : 1));
      }
      const tw = 0.5 + 0.5 * Math.sin(((x - y) * Math.PI * 2) / 4);
      const sf = 0.5 + 0.5 * Math.sin((x * Math.PI * 2) / 4);
      setCol(c, i, base, (0.88 + 0.06 * tw) * (1 - satin) + (0.98 + 0.03 * sf) * satin);
      c.hgt[i] = tw * 0.5 * (1 - satin) + (0.6 + 0.2 * sf) * satin;
      c.rough[i] = 0.72 * (1 - satin) + 0.34 * satin;
    }
  }
}

// Fringe of twisted silk of many colours: a woven heading at the top and
// cords hanging to uneven ends; the cut-out is in alpha.
function genSilkFringe(c) {
  const { w, h } = c;
  const colours = [C.madder, C.indigo, C.dyeYellow, hex('#2f6b45'), C.white, C.crimson, C.yellowOchre, hex('#5a2a6a')];
  const pitch = w / 32;
  const headTop = h * 0.82;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const yy = y + 0.5;
      if (yy > headTop) {
        plainWeave(x, y, 4, 211);
        const band = Math.floor(((yy - headTop) / (h - headTop)) * 4);
        setCol(c, i, band === 1 || band === 2 ? C.gold : C.madder, 0.85 + 0.15 * WEAVE.h);
        c.metal[i] = band === 1 || band === 2 ? 0.8 : 0;
        c.hgt[i] = WEAVE.h + 0.5;
        c.rough[i] = 0.5;
        c.alpha[i] = 1;
        continue;
      }
      const idx = Math.floor((x + 0.5) / pitch);
      const nIdx = idx % 32;
      const centre = (idx + 0.5) * pitch + 0.8 * Math.sin(yy * 0.07 + nIdx);
      const dx = x + 0.5 - centre;
      const end = h * (0.06 + 0.1 * hash2(nIdx, 0, 212));
      const halfW = pitch * 0.38 * (yy < end + 6 ? 1 + (end + 6 - yy) * 0.06 : 1);
      const inside = cov(Math.abs(dx) - halfW) * clamp01(yy - end + 0.5);
      const col = colours[Math.floor(hash2(nIdx, 1, 213) * colours.length)];
      const tw = 0.5 + 0.5 * Math.sin(dx * 1.4 + yy * 1.1);
      const prof = Math.sqrt(clamp01(1 - (dx / halfW) ** 2));
      setCol(c, i, col, 0.62 + 0.25 * prof + 0.13 * tw);
      c.alpha[i] = inside;
      c.hgt[i] = prof * 0.8 + tw * 0.3;
      c.rough[i] = 0.42;
    }
  }
}

// Caparison band: gold embroidery on velvet: twisted gold cords at the edges
// and a running chain of gold lozenges, each holding a four-petal flower.
function genCaparisonBand(base) {
  return (c) => {
    const { w, h } = c;
    const pile = noiseField(w, h, w / 2, h / 2, 221);
    const crush = fbmField(w, h, 2, 2, 3, 222);
    const CORDS = [h * 0.06, h * 0.94];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        setCol(c, i, base, 0.8 + 0.12 * crush[i] + 0.06 * (pile[i] - 0.5));
        c.hgt[i] = 0.4 * pile[i];
        c.rough[i] = 0.9;
        let g = 0;
        let ridge = 0;
        // Edge cords.
        for (const yy of CORDS) {
          const d = Math.abs(y + 0.5 - yy) - h * 0.035;
          const a = cov(d);
          if (a > g) {
            g = a;
            ridge = 0.5 + 0.5 * Math.sin((x + y) * 0.9);
          }
        }
        // Lozenges.
        const lx = wrapD(x + 0.5 - w / 4, w / 2);
        const ly = y + 0.5 - h / 2;
        const dl = (Math.abs(lx) / (w * 0.2) + Math.abs(ly) / (h * 0.3) - 1) * Math.min(w * 0.2, h * 0.3) * 0.75;
        const outline = cov(Math.abs(dl + 4) - 3.2);
        const r = hyp(lx, ly);
        const ang = Math.atan2(ly, lx);
        const dF = r - h * 0.13 * (0.55 + 0.45 * Math.abs(Math.cos(2 * ang)));
        const flower = cov(dF);
        const spangle = cov(hyp(wrapD(x + 0.5, w / 2), ly) - h * 0.035);
        const a = Math.max(outline, flower, spangle);
        if (a > g) {
          g = a;
          ridge = flower > outline ? 0.5 + 0.5 * Math.cos(ang * 24) : 0.5 + 0.5 * Math.sin((x - y) * 1.2);
        }
        if (g > 0) {
          over(c, i, lerp3(GOLD_DEEP, GOLD_PALE, 0.3 + 0.55 * ridge), g);
          c.hgt[i] = c.hgt[i] * (1 - g) + g * (1.1 + 0.4 * ridge);
          c.rough[i] = c.rough[i] * (1 - g) + g * (0.3 + 0.15 * (1 - ridge));
          c.metal[i] = g;
        }
      }
    }
  };
}

// Painted beast face for an elephant's forehead cloth (Paes, at the review:
// "painted faces of giants and other kinds of great beasts"). Drawing
// designed, in the mural palette: a kirtimukha-like mask on red ochre.
function genElephantFace(c) {
  const { w, h } = c;
  const s = w / 256;
  const tone = fbmField(w, h, 4, 4, 3, 231);
  const face = hex('#e9cf9e');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const px = (x + 0.5 - w / 2) / s;
      const py = (y + 0.5 - h / 2) / s;
      const ax = Math.abs(px);
      setCol(c, i, C.redOchre, 0.9 + 0.15 * tone[i]);
      // Border.
      const db = Math.min(x + 0.5, w - x - 0.5, y + 0.5, h - y - 0.5) / s;
      over(c, i, C.yellowOchre, cov(db - 12));
      over(c, i, C.black, lineCov(db - 12, 0.8));
      over(c, i, C.black, lineCov(db - 5, 0.7));
      if (ax > 116 || py > 116 || py < -112) {
        c.hgt[i] = 0.3 * tone[i];
        c.rough[i] = 0.8;
        continue;
      }
      const r = hyp(px, py + 4);
      const ang = Math.atan2(py + 4, px);
      // Flame mane.
      const dm = r - (98 + 10 * Math.cos(ang * 11)) ;
      over(c, i, C.yellowOchre, cov(dm * s));
      over(c, i, C.black, lineCov(dm * s, 0.9));
      // Horns.
      const hx = ax - 52 - (py - 70) * 0.35;
      const dh = sdEllipse(hx, py - 86, 9, 26);
      over(c, i, C.white, cov(dh * s));
      over(c, i, C.black, lineCov(dh * s, 0.8));
      // Face.
      const df = sdEllipse(px, py + 6, 74, 70);
      over(c, i, face, cov(df * s));
      over(c, i, C.black, lineCov(df * s, 1.0));
      // Brows: thick arcs curling outwards.
      const dbr = Math.abs(hyp(ax - 30, py - 4) - 34) - 5;
      const browMask = py > 22 && py < 50 ? 1 : 0;
      over(c, i, C.black, cov(dbr * s) * browMask);
      const curl = sdSpiral(ax - 66, py - 30, 2, 2.2, 12);
      over(c, i, C.black, lineCov(curl * s, 1.6) * (ax > 56 ? 1 : 0));
      // Eyes.
      const de = sdEllipse(ax - 32, py - 18, 19, 14);
      over(c, i, C.white, cov(de * s));
      over(c, i, C.redOchre, lineCov(de * s, 1.4));
      over(c, i, C.black, cov((hyp(ax - 32, py - 18) - 7.5) * s));
      // Nose.
      const dn = hyp(px, py + 12) - 14;
      over(c, i, C.yellowOchre, cov(dn * s));
      over(c, i, C.black, lineCov(dn * s, 0.9));
      over(c, i, C.black, cov((hyp(ax - 7, py + 16) - 3.5) * s));
      // Mouth with fangs and teeth.
      const dmo = sdEllipse(px, py + 46, 44, 17);
      over(c, i, hex('#4a0f0c'), cov(dmo * s));
      over(c, i, C.black, lineCov(dmo * s, 1.0));
      // Two fangs from the upper lip, tapering downwards.
      const dfang = Math.max(Math.abs(ax - 27) - 5.5 * clamp01((py + 58) / 24), -(py + 58), py + 33);
      over(c, i, C.white, cov(dfang * s));
      over(c, i, C.black, lineCov(dfang * s, 0.6) * 0.7);
      const teeth = Math.abs(wrapD(px, 9)) - 3.2;
      over(c, i, C.white, cov(Math.max(teeth, Math.abs(py + 33) - 3, dmo) * s));
      c.hgt[i] = 0.3 * tone[i] + 0.4 * cov(df * s) + 0.5 * cov(de * s);
      c.rough[i] = 0.8;
    }
  }
}

// Shield faces (decals on the front disc). Paes lists several kinds at the
// review; two are drawn: polished black ("you can see into them as into a
// mirror") and "many flowers of gold and silver". Rims, bosses and the
// flowered shield's ground colour are designed.
function genShield(kind) {
  return (c) => {
    const { w, h } = c;
    const s = w / 256;
    const lacquer = kind === 'black' ? hex('#0b0a09') : hex('#3c1810');
    const tone = fbmField(w, h, 4, 4, 3, 241);
    const ham = worleyField(w, h, 24, 242);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const px = (x + 0.5 - w / 2) / s;
        const py = (y + 0.5 - h / 2) / s;
        const r = hyp(px, py);
        setCol(c, i, lacquer, 0.95 + 0.1 * tone[i]);
        c.hgt[i] = 0.05 * tone[i];
        c.rough[i] = kind === 'black' ? 0.04 + 0.03 * tone[i] : 0.18;
        c.metal[i] = 0;
        const putMetal = (cover, rgb, rough, height) => {
          if (cover <= 0) return;
          over(c, i, rgb, cover);
          c.metal[i] = Math.max(c.metal[i], cover);
          c.rough[i] = c.rough[i] * (1 - cover) + cover * rough;
          c.hgt[i] = c.hgt[i] * (1 - cover) + cover * height;
        };
        const gold = lerp3(GOLD_DEEP, GOLD_PALE, clamp01(0.5 + 0.4 * (0.5 - ham.f1[i])), [0, 0, 0]);
        // Gilt rim and boss.
        putMetal(cov((Math.abs(r - 119) - 6) * s), gold, 0.3, 0.8);
        const db = r - 24;
        putMetal(cov(db * s), gold, 0.25, 0.6 + 1.2 * Math.sqrt(clamp01(1 - (r / 24) ** 2)));
        if (kind === 'flowers') {
          const flower = (cx, cy, R, metal, centreMetal) => {
            const qx = px - cx;
            const qy = py - cy;
            if (qx > R * 1.2 || qx < -R * 1.2 || qy > R * 1.2 || qy < -R * 1.2) return;
            const fr = hyp(qx, qy);
            if (fr > R * 1.2) return;
            const fa = Math.atan2(qy, qx);
            const pa = Math.round(fa / (Math.PI / 3)) * (Math.PI / 3);
            const dp = hyp(qx - Math.cos(pa) * R * 0.55, qy - Math.sin(pa) * R * 0.55) - R * 0.42;
            putMetal(cov(dp * s), metal, 0.3, 0.5 + 0.3 * clamp01(-dp / 4));
            over(c, i, GOLD_LINE, lineCov(dp * s, 0.6) * 0.5);
            putMetal(cov((fr - R * 0.25) * s), centreMetal, 0.3, 0.9);
          };
          const silv = C.silver;
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            flower(Math.cos(a) * 82, Math.sin(a) * 82, 17, k % 2 ? silv : gold, k % 2 ? gold : silv);
          }
          for (let k = 0; k < 6; k++) {
            const a = ((k + 0.5) / 6) * Math.PI * 2;
            flower(Math.cos(a) * 48, Math.sin(a) * 48, 12, k % 2 ? gold : silv, k % 2 ? silv : gold);
          }
        }
        if (r > 126) c.rough[i] = 0.6;
      }
    }
  };
}

// Flambeau head: cloth strips wound in a helix, oil-soaked and charred.
function genFlambeau(c) {
  const { w, h } = c;
  const soak = fbmField(w, h, 4, 4, 4, 251);
  const char = fbmField(w, h, 3, 3, 4, 252);
  const cloth = hex('#6d5638');
  const oily = hex('#2e2116');
  const soot = hex('#110e0c');
  const band = w / 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const t = (x + y * 0.5 + 0.5) % band / band; // across one wrap
      const lap = smooth(0.9, 1.0, t);
      plainWeave(x, y, 4, 253);
      lerp3(cloth, oily, clamp01(0.3 + 0.7 * soak[i]));
      setCol(c, i, S3, (0.85 + 0.15 * WEAVE.h) * (1 - 0.35 * lap));
      over(c, i, soot, smooth(0.5, 0.75, char[i]) * 0.85);
      c.hgt[i] = t * 1.2 + 0.4 * WEAVE.h;
      c.rough[i] = 0.75 - 0.2 * soak[i];
    }
  }
}

// Horsehair (the Brahmans' fans): long strands along v; pale so the plume
// colours (designed) come from instance tints.
function genHorsehair(c) {
  const { w, h } = c;
  const strands = noiseField(w, h, w / 2, 3, 261);
  const strands2 = noiseField(w, h, w, 6, 262);
  for (let i = 0; i < w * h; i++) {
    const s = 0.6 * strands[i] + 0.4 * strands2[i];
    setCol(c, i, C.white, 0.62 + 0.38 * s);
    c.hgt[i] = s;
    c.rough[i] = 0.42 + 0.2 * (1 - s);
  }
}

// Gold plate with seed-pearls (the throne: "plates of gold with many rubies
// and seed-pearls"): hammered gold with a border of seed-pearls and a ring
// of them round the setting where the ruby (geometry) sits.
function genJewelledPlate(c) {
  const { w, h } = c;
  const ham = worleyField(w, h, 12, 271);
  const s = w / 128;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      lerp3(GOLD_DEEP, GOLD_PALE, clamp01(0.45 + 0.45 * (0.5 - ham.f1[i])));
      setCol(c, i, S3);
      c.hgt[i] = (1 - ham.f1[i] ** 2) * 0.5;
      c.rough[i] = 0.25 + 0.12 * ham.f1[i];
      c.metal[i] = 1;
      const px = (x + 0.5) / s;
      const py = (y + 0.5) / s;
      const ex = Math.min(px, 128 - px);
      const ey = Math.min(py, 128 - py);
      // Beaded fillet and seed-pearl border.
      let dP = 9e9;
      if (ex < 16 || ey < 16) {
        const along = ex < ey ? py : px;
        const across = Math.min(ex, ey);
        dP = hyp(wrapD(along, 9), across - 10) - 3.6;
      }
      const rr = hyp(px - 64, py - 64);
      if (Math.abs(rr - 26) < 6) {
        const a = Math.atan2(py - 64, px - 64);
        const pa = Math.round(a / (Math.PI / 9)) * (Math.PI / 9);
        dP = Math.min(dP, hyp(px - 64 - Math.cos(pa) * 26, py - 64 - Math.sin(pa) * 26) - 3.6);
      }
      const p = cov(dP * s);
      if (p > 0) {
        const z = Math.sqrt(clamp01(-dP / 3.6));
        over(c, i, lerp3(PEARL_SHADE, PEARL, 0.4 + 0.6 * z), p);
        c.metal[i] = 1 - p;
        c.rough[i] = c.rough[i] * (1 - p) + p * 0.22;
        c.hgt[i] = c.hgt[i] * (1 - p) + p * (0.8 + 1.2 * z);
      }
      // Setting collar round the ruby.
      const dc = Math.abs(rr - 15) - 2.5;
      const a = cov(dc * s);
      c.hgt[i] += a * 0.6;
    }
  }
}

// =================================================================== stone
// Textures for the rebuilt platform and the arena (platform.js). All are
// neutral in colour so one texture serves granite and schist through the
// vertex tint. Block sizes, joints and the frieze drawings are designed; the
// subjects of the frieze follow secondary descriptions (sites/mahanavami-dibba/docs/MATERIALS.md).

// Coursed masonry: `rows` courses, about `perRow` blocks per course with
// jittered, staggered vertical joints. Tiles in both directions.
function genCourses({ rows, perRow, joint, tone, pillow, seed, base, tool, foliated = false, paving = false }) {
  return (c) => {
    const { w, h } = c;
    const rowH = h / rows;
    const mott = fbmField(w, h, 5, 5, 4, seed);
    const grain = noiseField(w, h, w / 2, h / 2, seed + 1);
    // Fractured grains on the granite, stretched bedding on the schist.
    // Resolve only grains large enough to survive a ~7.7 mm source texel.
    // The smaller inclusions are supplied by weatherSurface at close range.
    const minerals = foliated ? noiseField(w,h,12,96,seed+13) :
      worleyField(w,h,Math.round(w*.45),seed+13).id;
    // Keep level beds through a corner. Vary slab lengths within each
    // course and use different joint counts on adjacent beds.
    const beds = Array.from({length: rows + 1}, (_, r) => {
      const offset = paving && r && r < rows ? .28 * (hash2(r, 4, seed) - .5) : 0;
      return (r + offset) * rowH;
    });
    const spall = noiseField(w, h, w / 5, h / 5, seed + 22);
    // Joint positions per course (sorted, in pixels).
    const cuts = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      const count = perRow + (paving ? r%2 : Number(r===2 || r===5));
      const off = hash2(r, 3, seed) * (w / count);
      for (let k = 0; k < count; k++) row.push(off + (k + 0.25 + 0.5 * hash2(r, k, seed + 2)) * (w / count));
      // Solve each column once per course. Distances and the tint of
      // the block to the left of a joint hold for the full row height.
      const distance = new Float32Array(w), tint = new Float32Array(w);
      for (let x = 0; x < w; x++) {
        let dx = w, block = 0;
        for (let k = 0; k < count; k++) {
          const d = wrapD(x + .5 - row[k], w);
          if (Math.abs(d) < dx) {
            dx = Math.abs(d);
            block = d >= 0 ? k : (k + count - 1) % count;
          }
        }
        distance[x] = dx;
        tint[x] = 2 * hash2(r, block, seed + 5) - 1;
      }
      cuts.push({distance, tint});
    }
    let r = 0;
    for (let y = 0; y < h; y++) {
      if (y + .5 >= beds[r + 1]) r++;
      const dyJoint = Math.min(y + .5 - beds[r], beds[r + 1] - y - .5);
      const {distance, tint} = cuts[r];
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        // Corners lose more material than the middle of a dressed edge.
        const corner = smooth(6, 0, Math.max(distance[x], dyJoint));
        const chip = smooth(.24, .04, spall[i]) * (1.4 - grain[i]);
        const dj = Math.min(dyJoint, distance[x]) + .94 * (grain[i] - .5) - 1.6 * chip - 2.8 * corner;
        // Narrow cut at the bed, then a lightly dressed arris. Avoid
        // rounded, pillow-like block centres on the broad pavement.
        const face = .67 * smooth(0, joint, dj) + .33 * smooth(0, pillow, dj);
        const t = 1 + 1.47 * tone * tint[x];
        // On the west facing the fabric runs along layers. The warmer
        // granite has coarse feldspar grains and intermittent dark flecks.
        const pore=hash2(x,y,seed+71);
        // Mix fine matrix into individual crystals to interrupt cell borders.
        const mineral = foliated ? minerals[i] : .66*minerals[i]+.34*grain[i];
        const dark=smooth(.25,.075,mineral);
        const glint=smooth(.76,.96,mineral);
        const crystal=foliated ? .16*(minerals[i]-.5) :
          .18*(pore-.5)-dark*.29+glint*.18;
        const chisel = tool * smooth(.45, .72, mott[i]) *
          Math.sin(Math.PI*2*(Math.round(w*.264)*x/w +
            Math.round(h*(tint[x] > 0 ? .166 : -.124))*y/h) + 8*mott[i]);
        // Fine ochre dust catches in the ragged edge of the joint.
        const dust = smooth(pillow * 2, 0, dj) * (.27 + .73 * spall[i]);
        // Small feldspar clusters interrupt the darker host. Schist has
        // pale mica-rich laminae and a subtle shadow immediately beneath.
        const lamina = foliated ? smooth(.61,.80,mineral)*smooth(.18,.55,mott[i]) : 0;
        const inclusion = foliated ? 0 : smooth(.51,.77,spall[i])*glint;
        // Hand-dressed margins. Narrow parallel marks end at the joint,
        // coarser pecking remains on the bed of each stone.
        const margin=smooth(.65,2,dj)*smooth(6,3,dj);
        const strokes=smooth(.07,.42,Math.sin((distance[x]<dyJoint ? y/h*128:x/w*128)*Math.PI*2 + 1.6*mott[i]));
        const pick=margin*strokes*(.32+.68*spall[i]);
        const k = t * (.81 + .19*mott[i] + .17*grain[i] + .78*crystal + .14*inclusion + .115*lamina)
          * (.55 + .45*face) * (1 - .115*dust+.057*margin-.108*pick);
        setCol(c, i, base, k * (1 + .025 * chisel));
        // Subtle iron-warm feldspar and cooler seams in chloritic schist.
        c.col[i * 3 + 2] *= 1 - (foliated ? .025 : .046) * tint[x] - .09 * dust;
        c.col[i * 3] *= 1 + (foliated ? .014 : .026) * tint[x];
        if (!foliated) {
          c.col[i*3] *= 1 + .064*glint - .065*dark;
          c.col[i*3+2] *= 1 - .037*glint + .04*dark;
        }
        c.hgt[i]=face*(.75+.12*mott[i])+.05*grain[i]+.12*crystal+.052*chisel+.072*lamina-.117*pick;
        // Raised slab faces take a soft polish while the recessed
        // joint retains its dusty, matte surface.
        const wear = paving ? smooth(.19,.73,mott[i]) * face * (1 - dust) : 0;
        if (paving) {
          shade(c,i,1-.045*wear);
          c.hgt[i]-=.044*wear*(grain[i]-.5);
        }
        c.rough[i] = (foliated ? .71 : .87) + .13*dust - .10*glint + .08*(pore-.5) - .34*wear;
      }
    }
  };
}

const STONE = hex('#d8d2c6');

function sdSeg(px, py, ax, ay, bx, by, r) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const t = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-9));
  return hyp(pax - bax * t, pay - bay * t) - r;
}
const sdDisc = (px, py, cx, cy, r) => hyp(px - cx, py - cy) - r;
const sdEll = (px, py, cx, cy, a, b) => sdEllipse(px - cx, py - cy, a, b);

// A standing person for the frieze: x centre, optional raised arms.
function sdPerson(x, y, cx, arms) {
  let d = sdDisc(x, y, cx, 0.86, 0.05);
  d = Math.min(d, sdSeg(x, y, cx, 0.76, cx, 0.5, 0.05));
  d = Math.min(d, sdEll(x, y, cx, 0.36, 0.085, 0.13));
  d = Math.min(d, sdSeg(x, y, cx - 0.03, 0.28, cx - 0.06, 0.03, 0.026));
  d = Math.min(d, sdSeg(x, y, cx + 0.03, 0.28, cx + 0.07, 0.03, 0.026));
  for (const [ex, ey] of arms) d = Math.min(d, sdSeg(x, y, cx, 0.72, cx + ex, ey, 0.02));
  return d;
}

// Eight frieze subjects in a unit slot (x right, y up, feet near y = 0):
// elephant with mahout, horse and rider, two stick dancers, drummer, archer
// and deer, warrior with shield and spear, a second elephant, two walkers.
const FRIEZE_FIGURES = [
  (x, y) => {
    let d = sdEll(x, y, 0.45, 0.5, 0.3, 0.2);
    d = Math.min(d, sdEll(x, y, 0.76, 0.6, 0.13, 0.15));
    d = Math.min(d, sdEll(x, y, 0.68, 0.62, 0.07, 0.11));
    d = Math.min(d, sdSeg(x, y, 0.86, 0.55, 0.9, 0.3, 0.035));
    d = Math.min(d, sdSeg(x, y, 0.9, 0.3, 0.85, 0.16, 0.028));
    d = Math.min(d, sdSeg(x, y, 0.82, 0.47, 0.93, 0.41, 0.013));
    for (const lx of [0.24, 0.36, 0.56, 0.66]) d = Math.min(d, sdSeg(x, y, lx, 0.4, lx, 0.05, 0.055));
    d = Math.min(d, sdSeg(x, y, 0.16, 0.56, 0.1, 0.34, 0.015));
    d = Math.min(d, sdDisc(x, y, 0.6, 0.9, 0.045));
    d = Math.min(d, sdSeg(x, y, 0.59, 0.84, 0.57, 0.7, 0.04));
    return d;
  },
  (x, y) => {
    let d = sdEll(x, y, 0.47, 0.47, 0.24, 0.12);
    d = Math.min(d, sdSeg(x, y, 0.66, 0.52, 0.78, 0.74, 0.06));
    d = Math.min(d, sdSeg(x, y, 0.78, 0.75, 0.9, 0.67, 0.045));
    d = Math.min(d, sdSeg(x, y, 0.64, 0.42, 0.7, 0.05, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.6, 0.42, 0.55, 0.07, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.3, 0.42, 0.24, 0.07, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.34, 0.42, 0.39, 0.05, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.24, 0.52, 0.12, 0.34, 0.026));
    d = Math.min(d, sdSeg(x, y, 0.5, 0.6, 0.52, 0.8, 0.05));
    d = Math.min(d, sdDisc(x, y, 0.53, 0.9, 0.045));
    d = Math.min(d, sdSeg(x, y, 0.52, 0.76, 0.64, 0.68, 0.02));
    d = Math.min(d, sdSeg(x, y, 0.5, 0.58, 0.56, 0.4, 0.026));
    d = Math.min(d, sdSeg(x, y, 0.6, 0.5, 0.72, 0.99, 0.009));
    return d;
  },
  (x, y) => {
    let d = sdPerson(x, y, 0.27, [[0.16, 0.86], [-0.12, 0.6]]);
    d = Math.min(d, sdPerson(x, y, 0.73, [[-0.16, 0.86], [0.12, 0.6]]));
    d = Math.min(d, sdSeg(x, y, 0.43, 0.86, 0.57, 0.98, 0.011));
    d = Math.min(d, sdSeg(x, y, 0.57, 0.86, 0.43, 0.98, 0.011));
    return d;
  },
  (x, y) => {
    let d = sdPerson(x, y, 0.42, [[0.14, 0.58], [0.2, 0.52]]);
    d = Math.min(d, sdEll(x, y, 0.6, 0.52, 0.13, 0.075));
    d = Math.min(d, sdSeg(x, y, 0.42, 0.74, 0.5, 0.56, 0.012));
    return d;
  },
  (x, y) => {
    let d = sdPerson(x, y, 0.2, [[0.16, 0.74], [0.08, 0.66]]);
    d = Math.min(d, Math.max(Math.abs(hyp(x - 0.26, y - 0.72) - 0.17) - 0.012, 0.3 - x));
    d = Math.min(d, sdEll(x, y, 0.68, 0.4, 0.15, 0.075));
    d = Math.min(d, sdSeg(x, y, 0.8, 0.44, 0.87, 0.62, 0.035));
    d = Math.min(d, sdSeg(x, y, 0.87, 0.63, 0.94, 0.6, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.87, 0.66, 0.84, 0.84, 0.01));
    d = Math.min(d, sdSeg(x, y, 0.88, 0.66, 0.93, 0.82, 0.01));
    for (const lx of [0.57, 0.63, 0.75, 0.8]) d = Math.min(d, sdSeg(x, y, lx, 0.36, lx + 0.02, 0.05, 0.016));
    return d;
  },
  (x, y) => {
    let d = sdPerson(x, y, 0.45, [[-0.13, 0.6], [0.17, 0.66]]);
    d = Math.min(d, sdDisc(x, y, 0.3, 0.56, 0.13));
    d = Math.min(d, sdSeg(x, y, 0.63, 0.3, 0.63, 1.0, 0.011));
    return d;
  },
];
FRIEZE_FIGURES.push((x, y) => FRIEZE_FIGURES[0](1 - x, y));
FRIEZE_FIGURES.push((x, y) => Math.min(sdPerson(x, y, 0.3, [[0.1, 0.56], [-0.08, 0.52]]), sdPerson(x, y, 0.7, [[0.1, 0.56], [-0.08, 0.52]])));

// Carved frieze band, 6.4 m x 0.8 m per repeat: eight subjects in low relief
// between plain fillets. v spans the band exactly (clampV).
// Use the same silhouettes for the colour, normal map and actual stair relief.
export function friezeHeight(u,v) {
  const slot=u*8, index=Math.min(7,Math.floor(slot));
  const d=FRIEZE_FIGURES[index]((slot-index-.5)*1.25+.5,(v-.1)/.8);
  const bead=smooth(.003,.024,Math.min(v,1-v))*smooth(.083,.063,Math.min(v,1-v));
  return .021*bead+.039*smooth(.024,-.032,d)+.024*smooth(0,-.126,d);
}
function genFrieze(c) {
  const { w, h } = c;
  const slot = w / 8;
  const unit = h * 0.8; // one figure unit in pixels
  const mott = fbmField(w, h, 16, 2, 4, 311);
  const grain = noiseField(w, h, w / 2, h / 2, 312);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const fillet = v < 0.07 || v > 0.93 ? 1 : 0;
    const groove = (v >= 0.07 && v < 0.095) || (v > 0.905 && v <= 0.93) ? 1 : 0;
    const fy = (v - 0.1) / 0.8;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const s = Math.min(7, (x / slot) | 0);
      const fx = (x + 0.5 - (s + 0.5) * slot) / unit + 0.5;
      const dpx = FRIEZE_FIGURES[s](fx, fy) * unit;
      const raised = fillet ? 1 : smooth(2.2, -2.2, dpx);
      const crease = fillet ? 0 : clamp01(1 - Math.abs(dpx - 2) / 2.5);
      const k = (0.9 + 0.1 * mott[i] + 0.04 * grain[i]) * (0.8 + 0.2 * raised) * (1 - 0.22 * crease) * (1 - 0.35 * groove);
      setCol(c, i, STONE, k);
      c.hgt[i] = raised * (.57 - .45 * groove) + .33*smooth(0,-.105,dpx/unit) + .045*grain[i]+.046*mott[i];
      c.rough[i] = 0.9;
    }
  }
}

// Packed earth of the arena floor.
function genEarth(c) {
  const { w, h } = c;
  const big = fbmField(w, h, 3, 3, 5, 331);
  const fine = noiseField(w, h, w, h, 332);
  const peb = worleyField(w, h, 62, 333);
  const grit = worleyField(w,h,139,335);
  const fan = fbmField(w,h,17,23,4,337);
  const sweep = noiseField(w, h, 8, 38, 334);
  const base = hex('#b59a76');
  for (let i = 0; i < w * h; i++) {
    // Mixed rounded gravel in fans and pockets, with dust filling low spots.
    const patch=smooth(.26,.68,fan[i]+.44*(big[i]-.5));
    const d=peb.f1[i]+.085*(fine[i]-.5);
    const size=.105+.124*peb.id[i];
    const p=smooth(size+.048,.025,d)*patch;
    const edge=(smooth(size+.115,size,d)-smooth(size,.04,d))*patch;
    const chip=smooth(.29,.04,grit.f1[i])*smooth(.32,.67,fan[i]);
    const packed = smooth(.31, .71, .63 * big[i] + .37 * sweep[i]);
    setCol(c, i, base, .73 + .34*big[i] + .155*fine[i] + (.58*peb.id[i]-.18)*p
      + .16*chip-.16*edge + .135*(sweep[i] - .5));
    c.col[i * 3 + 2] *= .93 + .14 * packed;
    c.hgt[i] = .41*big[i]+.21*fine[i]+.6*p-.10*edge+.26*chip;
    c.rough[i] = .98 - .15 * packed;
  }
}

// =================================================================== Belur
// Surfaces for the Chennakeshava temple court at Belur (sites/belur-chennakeshava).
// The stone is grey-green soapstone; the towers are plaster over brick. The
// carved bands follow the ORDER AND SUBJECTS of the railed parapet's eight
// friezes as R. Narasimhachar lists them (1919, pp. 3-4); the drawings
// themselves are designed, simple low-relief figures, not copies of the carving.

const SOAPSTONE = hex('#949c9a');
const STUCCO_BASE = hex('#d3c8ae');

// Rain streaks, darker hollows and pale lichen over a finished texture.
function weather(c, seed, { streak = 0.16, patch = 0.1, lichen = 0.05 } = {}) {
  const { w, h } = c;
  const run = noiseField(w, h, 28, 3, seed);
  const blot = fbmField(w, h, 4, 4, 4, seed + 1);
  const spot = noiseField(w, h, 89, 89, seed + 2);
  const pale = [0.8, 0.82, 0.74];
  const runnels = noiseField(w,h,Math.round(w*.168),Math.max(2,Math.round(h*.012)),seed+3);
  for (let i = 0; i < w * h; i++) {
    const s = smooth(0.55, 0.9, run[i]);
    const b = smooth(0.5, 0.8, blot[i]);
    const trace = smooth(.61,.91,runnels[i]) * s;
    const damp = streak * (s * (.28 + .68 * b) + .68*trace) + patch * b;
    c.col[3*i+2] *= 1-.19*damp;
    c.hgt[i] -= .13*trace*streak;
    shade(c, i, 1 - damp);
    c.rough[i] -= .34 * damp;
    over(c, i, pale, lichen * smooth(0.2, 0.05, spot[i]) * (1 - b));
  }
}

// Dressed soapstone in fine courses, weathered.
function genSoapstone(c) {
  // Carved slabs have veins and mineral inclusions. Running brick joints
  // across a statue or a lathe-turned pillar breaks the apparent scale.
  const {w,h}=c;
  const veins=fbmField(w,h,5,11,5,401);
  const grain=noiseField(w,h,w,h,402);
  const fleck=fbmField(w,h,41,28,4,403);
  for(let i=0;i<w*h;i++){
    const band=smooth(.07,.006,Math.abs(veins[i]-.57));
    const pits=smooth(.19,.035,grain[i]),quartz=smooth(.81,.96,grain[i]);
    // Narrow pale seams break up in the granular areas. The intact
    // faces take a higher polish, with a cooler grey-green cast.
    const seam = smooth(.014, .002, Math.abs(veins[i] - .57)) * smooth(.3, .64, fleck[i]);
    const polish = smooth(.31, .69, veins[i]) * (1 - pits);
    // Interrupted, iron-dark threads alongside the pale vein. Shallow
    // negative relief catches dust where the vein breaks through the face.
    const split = smooth(.023,.004,Math.abs(veins[i]-.535)) *
      smooth(.48,.70,fleck[i]) * (.6+.4*grain[i]);
    setCol(c,i,SOAPSTONE,.736+.19*veins[i]+.19*fleck[i]+.084*grain[i]+.052*band-.089*pits+.065*quartz);
    shade(c, i, 1 + .175 * seam - .06 * polish - .17 * split);
    c.col[i*3] *= 1 + .092 * (fleck[i] - .5) - .04 * polish;
    // A honed face suppresses micro-relief as well as roughness. Leave
    // the broken seams recessed even where the surrounding face is smooth.
    c.hgt[i]=.48+(.084*(fleck[i]-.5)+.04*(grain[i]-.5))*(1-.56*polish)
      +.016*band-.043*pits-.055*split;
    c.rough[i]=.535+.195*fleck[i]+.085*pits-.035*band-.205*polish+.16*split;
  }
  weather(c, 411, { streak: 0.06, patch: 0.09, lichen: 0.012 });
}

// Lime plaster over brick, stained by rain, with a few places where the
// plaster has gone and the brick shows.
function genStucco(c) {
  const { w, h } = c;
  const big = fbmField(w, h, 3, 3, 5, 421);
  const fine = noiseField(w, h, w / 2, h / 2, 422);
  const lost = fbmField(w, h, 5, 5, 3, 423);
  const brick = hex('#96705c');
  const rowH = h / 24;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const edge = lost[i] + .083 * (fine[i] - .5);
      const gone = smooth(.832, .875, edge);
      const stain = smooth(.71, .85, edge) * (1 - gone);
      // Uneven edges of overlapping lime coats on intact plaster.
      const wash = smooth(.49,.51,lost[i]+.017*(fine[i]-.5))*(1-stain)*(1-gone);
      setCol(c, i, STUCCO_BASE, 0.9 + 0.12 * big[i] + 0.04 * fine[i]);
      c.hgt[i] = 0.6 + 0.25 * big[i] + 0.1 * fine[i];
      shade(c, i, 1 - .24 * stain + .044 * wash);
      c.hgt[i] += .071 * wash;
      c.rough[i] = .85 + .12 * fine[i] + .08 * stain;
      if (gone > 0) {
        const r = (y / rowH) | 0;
        const jx = wrapD(x + (r % 2 ? rowH : 0), rowH * 2.2);
        const joint = Math.min(Math.abs(jx), Math.min(y - r * rowH, (r + 1) * rowH - y)) < 1.2 ? 0.75 : 1;
        over(c, i, [brick[0] * joint, brick[1] * joint, brick[2] * joint], gone * 0.92);
        c.hgt[i] -= 0.45 * gone;
      }
    }
  }
  weather(c, 431, { streak: 0.16, patch: 0.11, lichen: 0.02 });
}

// One carved band: `slots` subjects per repeat between plain fillets.
// fig(s, x, y, aspect) is a signed distance in figure units (y 0..1 up the
// band's carved zone, x 0..aspect across one slot).
function carveBand(c, seed, slots, fig, { top = 0.08, bottom = 0.08, base = SOAPSTONE } = {}) {
  const { w, h } = c;
  const slot = w / slots;
  const inner = 1 - top - bottom;
  const unit = h * inner;
  const aspect = slot / unit;
  const mott = fbmField(w, h, 16, 2, 4, seed);
  const grain = noiseField(w, h, w / 2, h / 2, seed + 1);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const fillet = v < bottom || v > 1 - top ? 1 : 0;
    const edge = Math.min(Math.abs(v - bottom), Math.abs(v - (1 - top))) * h;
    const groove = !fillet && edge < 1.6 ? 1 : 0;
    const fy = (v - bottom) / inner;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const s = Math.min(slots - 1, (x / slot) | 0);
      const fx = (x + 0.5 - s * slot) / unit;
      const dpx = fillet ? -9 : fig(s, fx, fy, aspect) * unit;
      const raised = fillet ? 1 : smooth(1.8, -1.8, dpx);
      const crease = fillet ? 0 : clamp01(1 - Math.abs(dpx - 1.6) / 2.2);
      const k = (0.9 + 0.1 * mott[i] + 0.04 * grain[i]) * (0.87 + 0.13 * raised) * (1 - 0.16 * crease) * (1 - 0.22 * groove);
      setCol(c, i, base, k);
      // Rounded shoulders behind the crisp silhouette, with softer
      // reflected highlights on raised edges than inside recesses.
      const shoulder = fillet ? 1 : smooth(.5, -6, dpx);
      c.hgt[i] = (.62 * raised + .38 * shoulder) * (1 - .5 * groove) + .05 * grain[i] + .05 * mott[i];
      c.rough[i] = .83 - .19 * shoulder + .08 * groove + .08 * (grain[i] - .5);
    }
  }
}

// A person of height `sc` standing with feet at (cx, y0).
function sdFigure(x, y, cx, y0, sc, arms) {
  return sdPerson((x - cx) / sc, (y - y0) / sc, 0, arms) * sc;
}
const POSES = [
  [[0.16, 0.86], [-0.12, 0.6]], [[-0.16, 0.86], [0.12, 0.6]], [[0.14, 0.58], [-0.14, 0.58]],
  [[0.1, 0.95], [-0.1, 0.95]], [[0.18, 0.7], [-0.06, 0.5]], [[-0.18, 0.7], [0.06, 0.5]],
];

// An elephant walking to the right, filling a unit square.
function sdElephant(x, y) {
  let d = sdEll(x, y, 0.45, 0.52, 0.3, 0.22);
  d = Math.min(d, sdEll(x, y, 0.76, 0.62, 0.14, 0.17));
  d = Math.min(d, sdEll(x, y, 0.66, 0.66, 0.08, 0.13));
  d = Math.min(d, sdSeg(x, y, 0.87, 0.56, 0.92, 0.3, 0.04));
  d = Math.min(d, sdSeg(x, y, 0.92, 0.3, 0.86, 0.14, 0.03));
  d = Math.min(d, sdSeg(x, y, 0.83, 0.48, 0.95, 0.42, 0.014));
  for (const lx of [0.24, 0.36, 0.56, 0.67]) d = Math.min(d, sdSeg(x, y, lx, 0.42, lx, 0.05, 0.058));
  d = Math.min(d, sdSeg(x, y, 0.16, 0.58, 0.1, 0.34, 0.016));
  return d;
}

// 1. Elephants, trunk to tail.
function genBelurElephants(c) {
  carveBand(c, 441, 8, (s, x, y, a) => sdElephant(x - (a - 1) / 2, y));
}
// 2 and 4. Cornice with bead work; a lion's head at intervals.
function genBelurBead(c) {
  carveBand(c, 451, 16, (s, x, y, a) => {
    if (s % 8 === 3) {
      let d = sdDisc(x, y, a / 2, 0.5, 0.46);
      d = Math.min(d, sdDisc(x, y, a / 2 - 0.34, 0.86, 0.14));
      return Math.min(d, sdDisc(x, y, a / 2 + 0.34, 0.86, 0.14));
    }
    return sdDisc(x, y, a / 2, 0.5, 0.3);
  }, { top: 0.16, bottom: 0.16 });
}
// 3. Scroll work with a figure in every convolution.
function genBelurScroll(c) {
  carveBand(c, 461, 8, (s, x, y, a) => {
    const cx = a / 2;
    let d = Math.abs(hyp(x - cx, y - 0.5) - 0.38) - 0.045;
    d = Math.min(d, sdSeg(x, y, 0, s % 2 ? 0.86 : 0.14, cx - 0.3, s % 2 ? 0.76 : 0.24, 0.035));
    d = Math.min(d, sdSeg(x, y, cx + 0.3, s % 2 ? 0.24 : 0.76, a, s % 2 ? 0.14 : 0.86, 0.035));
    d = Math.min(d, sdEll(x, y, cx - 0.42, s % 2 ? 0.3 : 0.7, 0.09, 0.05));
    d = Math.min(d, sdEll(x, y, cx + 0.42, s % 2 ? 0.7 : 0.3, 0.09, 0.05));
    return Math.min(d, sdFigure(x, y, cx, 0.2, 0.6, POSES[s % POSES.length]));
  });
}
// 5. Small figures in projecting niches, with seated figures between.
function genBelurNiches(c) {
  carveBand(c, 471, 8, (s, x, y, a) => {
    const n = a * 0.6;
    let d = sdSeg(x, y, 0.07, 0.02, 0.07, 0.66, 0.035);
    d = Math.min(d, sdSeg(x, y, n - 0.07, 0.02, n - 0.07, 0.66, 0.035));
    d = Math.min(d, sdSeg(x, y, 0.0, 0.7, n, 0.7, 0.03));
    d = Math.min(d, sdSeg(x, y, 0.08, 0.8, n - 0.08, 0.8, 0.03));
    d = Math.min(d, sdSeg(x, y, n * 0.3, 0.9, n * 0.7, 0.9, 0.03));
    d = Math.min(d, sdDisc(x, y, n / 2, 0.97, 0.03));
    d = Math.min(d, sdFigure(x, y, n / 2, 0.02, 0.66, POSES[(s * 2 + 1) % POSES.length]));
    // The seated figure between two niches, turned inward.
    const yx = n + (a - n) / 2;
    d = Math.min(d, sdEll(x, y, yx, 0.2, 0.14, 0.17));
    d = Math.min(d, sdDisc(x, y, yx, 0.46, 0.075));
    d = Math.min(d, sdSeg(x, y, yx - 0.12, 0.08, yx + 0.12, 0.08, 0.05));
    return d;
  });
}
// 6. Figures, mostly female, between pilasters.
function genBelurPilasters(c) {
  carveBand(c, 481, 10, (s, x, y, a) => {
    let d = sdSeg(x, y, 0.06, 0.04, 0.06, 0.92, 0.036);
    d = Math.min(d, sdEll(x, y, 0.06, 0.94, 0.08, 0.035));
    d = Math.min(d, sdEll(x, y, 0.06, 0.05, 0.08, 0.035));
    const cx = 0.06 + (a - 0.06) / 2 + 0.03;
    d = Math.min(d, sdFigure(x, y, cx, 0.02, 0.92, POSES[(s * 5 + 2) % POSES.length]));
    // A fuller hip and a hanging girdle: the figures are mostly female.
    return Math.min(d, sdEll(x, y, cx, 0.4, 0.1, 0.11));
  });
}
// 7. Eaves: a thick creeper along the slope with small turrets.
function genBelurEave(c) {
  carveBand(c, 491, 12, (s, x, y, a) => {
    let d = sdSeg(x, y, 0, s % 2 ? 0.34 : 0.2, a, s % 2 ? 0.2 : 0.34, 0.07);
    d = Math.min(d, sdEll(x, y, a / 2, 0.42, 0.13, 0.07));
    if (s % 3 === 0) {
      d = Math.min(d, sdRoundBox(x - a / 2, y - 0.62, 0.16, 0.1, 0.02));
      d = Math.min(d, sdRoundBox(x - a / 2, y - 0.8, 0.1, 0.07, 0.02));
      d = Math.min(d, sdDisc(x, y, a / 2, 0.93, 0.05));
    }
    return d;
  }, { top: 0.06, bottom: 0.1 });
}
// 8. The rail: figures in panels between double columns, an ornamental band above.
function genBelurRail(c) {
  carveBand(c, 501, 8, (s, x, y, a) => {
    let d = sdSeg(x, y, 0.06, 0.02, 0.06, 0.98, 0.034);
    d = Math.min(d, sdSeg(x, y, 0.17, 0.02, 0.17, 0.98, 0.034));
    const x0 = 0.26;
    const pw = a - x0;
    d = Math.min(d, sdFigure(x, y, x0 + pw * 0.3, 0.03, 0.82, POSES[(s * 3) % POSES.length]));
    return Math.min(d, sdFigure(x, y, x0 + pw * 0.72, 0.03, 0.82, POSES[(s * 3 + 4) % POSES.length]));
  }, { top: 0.2, bottom: 0.06 });
}

// A pierced screen: stone bars with dark openings. kind 'star' is an
// eight-pointed star in each square; 'lattice' is a diagonal trellis with a
// rosette at each crossing. (The real geometric screens differ one from another.)
function genBelurScreen(kind) {
  return (c) => {
    const { w, h } = c;
    const grain = noiseField(w, h, w / 2, h / 2, 511);
    const mott = fbmField(w, h, 4, 4, 3, 512);
    const n = 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const u = (((x + 0.5) / w) * n) % 1 - 0.5;
        const v = (((y + 0.5) / h) * n) % 1 - 0.5;
        let open;
        if (kind === 'star') {
          const sq = Math.max(Math.abs(u), Math.abs(v)) - 0.27;
          const di = (Math.abs(u) + Math.abs(v)) / Math.SQRT2 - 0.27;
          open = Math.min(sq, di);
          const cu = Math.abs(u) - 0.5;
          const cv = Math.abs(v) - 0.5;
          open = Math.min(open, hyp(cu, cv) - 0.11);
        } else {
          const a = Math.abs(wrapD(u + v, 0.5)) - 0.075;
          const b = Math.abs(wrapD(u - v, 0.5)) - 0.075;
          const bars = Math.min(a, b);
          const ros = Math.min(hyp(u, v), hyp(Math.abs(u) - 0.5, Math.abs(v) - 0.5)) - 0.12;
          open = -Math.min(bars, ros);
        }
        const px = open * (w / n);
        const hole = smooth(1.5, -1.5, px);
        const bevel = smooth(0, 5, px);
        setCol(c, i, SOAPSTONE, (0.9 + 0.1 * mott[i] + 0.04 * grain[i]) * (1 - 0.2 * (1 - bevel) * (1 - hole)));
        over(c, i, [0.04, 0.04, 0.04], hole);
        c.hgt[i] = (1 - hole) * (0.5 + 0.5 * bevel) + 0.04 * grain[i];
        c.rough[i] = 0.9;
      }
    }
  };
}

// A screen carved with scenes, as ten of the twenty are: a framed slab in
// three panels. Top: a standing god between attendants. Middle: a seated
// king with his court. Bottom: lions. (The subjects of the first screens
// either side of the east door; drawing designed.)
function genBelurScreenScenes(c) {
  const { w, h } = c;
  const grain = noiseField(w, h, w / 2, h / 2, 521);
  const mott = fbmField(w, h, 3, 4, 4, 522);
  const asp = w / h;
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const u = ((x + 0.5) / w) * asp; // 0..asp, in units of the slab's height
      // Frame and the two bars between panels.
      const frame = Math.min(u, asp - u, v, 1 - v) < 0.035 || Math.abs(v - 0.3) < 0.014 || Math.abs(v - 0.66) < 0.014;
      let d = 9;
      if (!frame) {
        if (v > 0.66) {
          d = sdFigure(u, v, asp / 2, 0.68, 0.27, POSES[2]);
          for (const k of [-2, -1, 1, 2]) d = Math.min(d, sdFigure(u, v, asp / 2 + k * 0.115, 0.68, 0.19, POSES[(k + 6) % POSES.length]));
        } else if (v > 0.3) {
          d = sdEll(u, v, asp / 2, 0.4, 0.07, 0.06);
          d = Math.min(d, sdFigure(u, v, asp / 2, 0.41, 0.2, POSES[4]));
          for (const k of [-3, -2, -1, 1, 2, 3]) d = Math.min(d, sdFigure(u, v, asp / 2 + k * 0.09, 0.33, 0.2, POSES[(k + 7) % POSES.length]));
        } else {
          for (const k of [-1.5, -0.5, 0.5, 1.5]) {
            const cx = asp / 2 + k * 0.15;
            d = Math.min(d, sdEll(u, v, cx, 0.15, 0.055, 0.035));
            d = Math.min(d, sdDisc(u, v, cx + 0.055, 0.19, 0.035));
            d = Math.min(d, sdSeg(u, v, cx - 0.04, 0.13, cx - 0.04, 0.06, 0.012));
            d = Math.min(d, sdSeg(u, v, cx + 0.04, 0.13, cx + 0.04, 0.06, 0.012));
            d = Math.min(d, sdSeg(u, v, cx - 0.055, 0.16, cx - 0.085, 0.22, 0.008));
          }
        }
      }
      const dpx = d * h;
      const raised = frame ? 1 : smooth(1.6, -1.6, dpx);
      const crease = frame ? 0 : clamp01(1 - Math.abs(dpx - 1.5) / 2.2);
      setCol(c, i, SOAPSTONE, (0.88 + 0.1 * mott[i] + 0.04 * grain[i]) * (0.86 + 0.14 * raised) * (1 - 0.16 * crease));
      c.hgt[i] = raised + 0.05 * grain[i];
      c.rough[i] = 0.9;
    }
  }
}

// =================================================================== specs
// tile: metres per repeat [u, v]; null = decal (UV 0..1, clamped).
// alpha: colour map carries a cut-out (material uses alphaTest).
// clampV: repeat in u only (bands and fringes whose v spans the part exactly).
// Neutral reflectance fields. Preserve the per-instance skin and coat tones.
// The wider elephant creases break down into much smaller folds. The coat
// has fine directional hairs and lower roughness along the muscle planes.
function surface(kind) {
  return c=>{
    const {w,h}=c;
    const patch=fbmField(w,h,4,5,5,701);
    const grain=noiseField(w,h,w/2,h/2,703);
    const fibres=fbmField(w,h,kind==='coat'?21:47,kind==='coat'?183:54,3,707);
    const lines=kind==='elephant'?fbmField(w,h,11,46,3,719):null;
    const fissures=kind==='elephant'?worleyField(w,h,37,722,true):null;
    const grey=hex('#faf8f5');
    for(let i=0;i<w*h;i++){
      const p=patch[i],g=grain[i],f=fibres[i];
      let tone,height,rough;
      if(kind==='elephant'){
        const crease=smooth(.105,.013,Math.abs(lines[i]+.25*p-.66));
        const fine=smooth(.09,.012,Math.abs(f-.54));
        const crack=smooth(.112,.009,fissures.f2[i]-fissures.f1[i])*(.32+.68*p);
        tone=.8+.23*p+.135*g-.093*crease-.071*fine-.19*crack;
        height=.55+.19*f+.11*g-.195*crease-.14*fine-.205*crack;
        rough=.67+.12*crease+.16*g+.13*crack;
      }else if(kind==='coat'){
        const tuft=fibres[(i+Math.round(3*patch[i])*w)%(w*h)];
        tone=.69+.25*p+.21*f+.082*g+.09*tuft;
        height=.33*f+.054*g+.17*p;
        rough=.29+.27*p+.18*f-.064*tuft;
      }else{
        tone=.91+.09*p+.047*g;
        height=.19*g+.1*f;
        rough=.54+.16*p+.093*f;
      }
      setCol(c,i,grey,tone);
      c.hgt[i]=height;c.rough[i]=rough;
    }
  };
}

// Overlapping lance-shaped leaves, built in sprays. Paint across the
// tile boundaries and let the same silhouette drive colour, height and
// small canopy gaps. All detail is baked once, including the midrib.
function genFoliage(c) {
  const {w,h} = c, random = rng(742);
  const cluster = fbmField(w,h,5,6,4,749), black=[0,0,0];
  for (let i=0; i<w*h; i++) {
    setCol(c,i,[.67,.77,.67],.75+.35*cluster[i]);
    c.alpha[i]=smooth(.31,.52,cluster[i])*.65;
    c.hgt[i]=.2*cluster[i];
  }
  for (let spray=0; spray<225; spray++) {
    const x=random()*w, y=random()*h, theta=random()*Math.PI*2;
    const hue=random(), shade=.64+.32*random();
    for (let j=0; j<6; j++) {
      const a=theta+(j%2 ? 1 : -1)*(.36+j*.17+.23*random());
      const u=Math.cos(a), v=Math.sin(a), r=6+random()*6;
      const cx=x+u*r+j*2*Math.cos(theta), cy=y+v*r+j*2*Math.sin(theta);
      const width=r*(.29+.22*random()), tone=shade+.13*random();
      const color=[.8+.24*hue,1.02,.99-.29*hue];
      for(let yy=Math.floor(cy-r); yy<=cy+r; yy++) {
        for(let xx=Math.floor(cx-r); xx<=cx+r; xx++) {
          const dx=xx-cx, dy=yy-cy;
          const t=(dx*u+dy*v)/r, side=(dy*u-dx*v)/width+.16*t*t;
          const shape=1-t*t-Math.abs(side);
          if (shape<=0) continue;
          const i=((yy+h)%h)*w+(xx+w)%w;
          const rib=smooth(.23,0,Math.abs(side));
          const cover=smooth(0,.28,shape);
          const light=tone+.11*t+.13*side+.105*rib+.25*(cluster[i]-.5);
          over(c,i,lerp3(black,color,light),cover);
          c.hgt[i]+=cover*(.23+.23*shape+.1*t+.08*rib-c.hgt[i]);
          c.alpha[i]+=cover*(1-c.alpha[i]);
          c.rough[i]=.84-.22*shape;
        }
      }
    }
  }
}

export const SPECS = {
  foliage:{w:256,h:256,tile:[1.46,1.46],alpha:true,bump:1.75,basis:'Designed clusters of light and shade',gen:genFoliage},
  ripples:{w:256,h:256,tile:[2.2,2.9],bump:1.1,basis:'Assumed tank surface',gen(c){
    const n=fbmField(c.w,c.h,6,34,4,188);
    for(let i=0;i<n.length;i++){
      setCol(c,i,[.75,.92,.87],.69+.43*n[i]);
      c.hgt[i]=n[i]; c.rough[i]=.21+.06*n[i];
    }
  }},
  complexion:{w:128,h:128,tile:[.115,.115],bump:.71,basis:'Designed skin grain',gen:surface('skin')},
  coat:{w:256,h:256,tile:[.57,.48],bump:1.24,basis:'Designed directional coat',gen:surface('coat')},
  elephantSkin:{w:512,h:512,tile:[.86,.86],bump:1.68,basis:'Designed hide folds',gen:surface('elephant')},
  velvetCrimson: { w: 256, h: 256, tile: [0.28, 0.28], bump: 1.4, basis: 'Paes, festival', gen: genVelvet(C.crimson) },
  velvetGreen: { w: 256, h: 256, tile: [0.28, 0.28], bump: 1.4, basis: 'Paes, festival', gen: genVelvet(C.deepGreen) },
  cottonPlain: { w: 128, h: 128, tile: [0.073, 0.073], bump: 1.2, basis: 'Paes, festival (cotton)', gen: genCottonPlain },
  cottonChequer: { w: 256, h: 256, tile: [0.16, 0.16], bump: 1.2, basis: 'Paes (cotton) + Lepakshi pattern', gen: genCottonChequer },
  cottonLattice: { w: 256, h: 256, tile: [0.1, 0.1], bump: 1.2, basis: 'Lepakshi pattern', gen: genCottonLattice },
  cottonWavy: { w: 256, h: 256, tile: [0.12, 0.12], bump: 1.2, basis: 'Lepakshi pattern', gen: genCottonWavy },
  cottonDots: { w: 256, h: 256, tile: [0.08, 0.08], bump: 1.2, basis: 'Lepakshi pattern', gen: genCottonDots },
  quilted: { w: 256, h: 256, tile: [0.12, 0.12], bump: 0.9, basis: 'Paes, festival (quilted tunics); stitch pattern designed', gen: genQuilted },
  whiteGoldRoses: { w: 256, h: 256, tile: [0.2, 0.2], bump: 1.6, basis: 'Paes, festival', gen: genWhiteGoldRoses },
  brocade: { w: 256, h: 256, tile: [0.06, 0.08], bump: 1.4, basis: 'Paes, same court (brocade cap); cap form Lepakshi', gen: genBrocade },
  silk: { w: 128, h: 128, tile: [0.05, 0.05], bump: 0.6, basis: 'Paes, festival night (silk)', gen: genSilk },
  silkPearl: { w: 256, h: 256, tile: [0.08, 0.08], bump: 1.0, basis: 'Paes, festival night (pearl flowers on caps)', gen: genSilkPearl },
  festoon: { w: 256, h: 256, tile: null, alpha: true, bump: 3.0, basis: 'Lepakshi hangings', gen: genFestoon },
  borderRoundels: { w: 256, h: 256, tile: [0.24, 0.24], clampV: true, bump: 0.8, basis: 'Lepakshi border', gen: genBorderRoundels },
  borderCartouche: { w: 256, h: 128, tile: [0.6, 0.3], clampV: true, bump: 0.8, basis: 'Lepakshi border', gen: genBorderCartouche },
  gilding: { w: 256, h: 256, tile: [0.32, 0.32], bump: 1.0, basis: 'Paes, same court', gen: genGilding },
  gildingCarved: { w: 256, h: 256, tile: [0.2, 0.2], bump: 2.5, basis: 'Paes, same court (gilt, red and blue leaf undersides)', gen: genGildingCarved },
  limePlaster: { w: 256, h: 256, tile: [1.2, 1.2], bump: 0.7, basis: 'Paes, same court', gen: genLimePlaster },
  paintedWall: { w: 256, h: 256, tile: [1.0, 1.0], bump: 0.5, basis: 'Paes, same court (painted walls) + Lepakshi red ground', gen: genPaintedWall },
  timber: { w: 256, h: 512, tile: [0.25, 1.0], bump: 1.0, basis: 'designed', gen: genTimber },
  copperGilt: { w: 128, h: 128, tile: [0.16, 0.16], bump: 0.8, basis: 'Paes, same court', gen: genCopperGilt },
  silver: { w: 128, h: 128, tile: [0.08, 0.08], bump: 0.5, basis: 'Paes, festival night (silver canes)', gen: genSilver },
  damask: { w: 256, h: 256, tile: [0.24, 0.24], bump: 1.0, basis: 'Paes, same court (damask trappings)', gen: genDamask },
  silkFringe: { w: 256, h: 128, tile: [0.16, 0.12], clampV: true, alpha: true, bump: 1.5, basis: 'Paes, same court (fringes of twisted silk)', gen: genSilkFringe },
  caparisonCrimson: { w: 256, h: 256, tile: [0.25, 0.25], clampV: true, bump: 1.4, basis: 'Paes, same court (caparison of velvet and gold)', gen: genCaparisonBand(C.crimson) },
  caparisonGreen: { w: 256, h: 256, tile: [0.25, 0.25], clampV: true, bump: 1.4, basis: 'Paes, same court (caparison of velvet and gold)', gen: genCaparisonBand(C.deepGreen) },
  elephantFace: { w: 128, h: 128, tile: null, bump: 0.6, basis: 'Paes, same court (painted faces); drawing designed', gen: genElephantFace },
  shieldBlack: { w: 128, h: 128, tile: null, bump: 0.8, basis: 'Paes, same court', gen: genShield('black') },
  shieldFlowers: { w: 128, h: 128, tile: null, bump: 1.0, basis: 'Paes, same court', gen: genShield('flowers') },
  flambeau: { w: 128, h: 128, tile: [0.2, 0.2], bump: 1.0, basis: 'Paes, festival night', gen: genFlambeau },
  horsehair: { w: 128, h: 256, tile: [0.04, 0.3], bump: 1.0, basis: 'Paes, festival (horsetail plumes)', gen: genHorsehair },
  jewelledPlate: { w: 128, h: 128, tile: null, bump: 1.2, basis: 'Paes, festival (throne plates)', gen: genJewelledPlate },
  // Rebuilt platform and arena (platform.js).
  ashlar: { w: 512, h: 512, tile: [4, 4], bump: 2.2, basis: 'scan (stone); block size and dressing designed', gen: genCourses({ rows: 8, perRow: 3, joint: 2.2, tone: 0.07, pillow: 7, seed: 301, base: STONE, tool: 1 }) },
  cutSchist: { w: 512,h: 512,tile: [2.1,2.4],bump: 1.35,basis: 'Designed continuous worked stair slabs',gen(c){
    const {w,h}=c;
    const strata=fbmField(w,h,6,48,4,356), mass=fbmField(w,h,4,6,5,357);
    const grit=noiseField(w,h,256,256,358),base=hex('#ced6cf');
    for(let i=0;i<w*h;i++){
      const vein=smooth(.05,.008,Math.abs(.67-strata[i]));
      const cleave=smooth(.11,.014,Math.abs(strata[i]-.34))*smooth(.28,.65,mass[i]);
      setCol(c,i,base,.77+.17*mass[i]+.155*strata[i]+.092*grit[i]+.09*vein-.092*cleave);
      // Broad stone layers split along interrupted bedding planes. A few
      // parallel chisel cuts remain where the surface has escaped abrasion.
      const bed=smooth(.61,.87,mass[i])*smooth(.11,.008,Math.abs(strata[i]-.53));
      const grooves=smooth(.31,.72,strata[i])*smooth(.58,.83,mass[i])*
        Math.max(0,Math.sin(2*Math.PI*(78*(i%w)/w+43*Math.floor(i/w)/h)+mass[i]*5));
      shade(c,i,1-.26*bed-.11*grooves+.09*(grit[i]-.5));
      c.hgt[i]=.36+.16*strata[i]+.096*grit[i]+.045*vein-.108*cleave-.16*bed-.088*grooves;
      c.rough[i]=.52+.16*strata[i]+.08*grit[i]-.065*vein+.19*cleave+.17*bed;
    }
  } },
  schist: { w: 512, h: 512, tile: [3.6, 3.6], bump: 1.55, basis: 'Lower west facing, interpreted phase and finish', gen: genCourses({ rows: 8, perRow: 3, joint: 1.8, tone: .09, pillow: 4, seed: 306, base: hex('#c4c9c4'), tool: .45, foliated:true }) },
  flagstone: { w: 768, h: 768, tile: [5.8, 5.8], bump: 1.15, basis: 'Paes, festival ("paved with very good flagstones"); slab size designed', gen: genCourses({ rows: 5, perRow: 4, paving: true, joint: 1.85, tone: 0.066, pillow: 4.3, seed: 321, base: STONE, tool: 0.3 }) },
  frieze: { w: 1024, h: 128, tile: [6.4, 0.8], clampV: true, bump: 3.2, basis: 'secondary descriptions of the friezes; drawings designed', gen: genFrieze },
  earth: { w: 512, h: 512, tile: [7.2, 7.2], bump: 1.12, basis: 'designed', gen: genEarth },
  // Belur (sites/belur-chennakeshava). Band tiles are [repeat along, band height].
  soapstone: { w: 512, h: 512, tile: [3.2, 3.2], bump: 1.8, basis: 'Standing temple soapstone with designed mineral veining and weathering', gen: genSoapstone },
  stucco: { w: 512, h: 512, tile: [2.6, 2.6], bump: 1.4, basis: 'plaster over brick (1298 record: fallen bricks restored); weathering designed', gen: genStucco },
  belurElephants: { w: 1024, h: 128, tile: [3.2, 0.4], clampV: true, bump: 3.0, basis: 'Narasimhachar 1919, frieze 1 (elephants); drawing designed', gen: genBelurElephants },
  belurBead: { w: 512, h: 32, tile: [1.6, 0.1], clampV: true, bump: 2.4, basis: 'Narasimhachar 1919, friezes 2 and 4 (cornice with bead work and lion heads); drawing designed', gen: genBelurBead },
  belurScroll: { w: 1024, h: 128, tile: [2.4, 0.3], clampV: true, bump: 3.0, basis: 'Narasimhachar 1919, frieze 3 (scroll work with figures); drawing designed', gen: genBelurScroll },
  belurNiches: { w: 1024, h: 128, tile: [3.2, 0.34], clampV: true, bump: 3.0, basis: 'Narasimhachar 1919, frieze 5 (small figures in niches, seated figures between); drawing designed', gen: genBelurNiches },
  belurPilasters: { w: 1024, h: 128, tile: [3.0, 0.4], clampV: true, bump: 3.0, basis: 'Narasimhachar 1919, frieze 6 (figures between pilasters); drawing designed', gen: genBelurPilasters },
  belurEave: { w: 512, h: 64, tile: [1.6, 0.16], clampV: true, bump: 2.6, basis: 'Narasimhachar 1919, frieze 7 (eaves with a creeper and small turrets); drawing designed', gen: genBelurEave },
  belurRail: { w: 1024, h: 128, tile: [3.2, 0.4], clampV: true, bump: 3.0, basis: 'Narasimhachar 1919, frieze 8 (rail of panels between double columns); drawing designed', gen: genBelurRail },
  belurScreenStar: { w: 256, h: 256, tile: [0.56, 0.56], bump: 3.0, basis: 'Narasimhachar 1919 (screens "decorated with geometrical designs"); pattern designed', gen: genBelurScreen('star') },
  belurScreenLattice: { w: 256, h: 256, tile: [0.56, 0.56], bump: 3.0, basis: 'Narasimhachar 1919 (geometrical screens); pattern designed', gen: genBelurScreen('lattice') },
  belurScreenScenes: { w: 256, h: 384, tile: null, bump: 2.6, basis: 'Narasimhachar 1919 (screens sculptured with scenes, in panels); drawing designed', gen: genBelurScreenScenes },
};

export const TEXTURE_NAMES = Object.keys(SPECS);

// ------------------------------------------------------------------ pixels
// Builds the raw RGBA arrays for one spec (exported for offline checks).
export function buildPixels(name) {
  const spec = SPECS[name];
  const { w, h } = spec;
  const c = canvas(w, h, !!spec.alpha);
  spec.gen(c);
  // Uneven tension and dye uptake along the warp. Keep full-size folds
  // in the geometry so they do not repeat at the short textile period.
  if (/^(cotton|velvet|brocade|silk|damask|quilted|caparison)/.test(name)){
    // Avoid embossing the same deep crease over every textile motif.
    const cotton=name.startsWith('cotton'), silk=name.startsWith('silk');
    const depth=cotton ? .103 : silk ? .042 : .081;
    const seed=752+name.charCodeAt(name.length-1);
    const m=fbmField(w,h,5,2,4,seed), n=fbmField(w,h,17,4,3,seed+1);
    for(let i=0;i<w*h;i++){
      const crease = smooth(.14, .02, Math.abs(m[i] - .36));
      const slub = smooth(.64, .89, n[i]);
      shade(c, i, .977 + .085*n[i] - .077*crease + .052*slub);
      c.hgt[i] += depth*(m[i]-crease+slub);
      c.rough[i]=Math.min(1,c.rough[i]+.075*crease-.04*n[i]+(cotton ? .055 : 0)*slub);
    }
  }
  const wrapX = true;
  const wrapY = !(spec.tile === null || spec.clampV);
  const decal = spec.tile === null;
  const color = new Uint8Array(w * h * 4);
  const normal = new Uint8Array(w * h * 4);
  const orm = new Uint8Array(w * h * 4);
  const H = c.hgt;
  const k = spec.bump * 0.5;
  // Neighbour index tables (wrapped or clamped) so the loop has no modulo.
  const nb = (n, wrap, d) => {
    const a = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      let j = i + d;
      if (wrap) j = ((j % n) + n) % n;
      else j = j < 0 ? 0 : j >= n ? n - 1 : j;
      a[i] = j;
    }
    return a;
  };
  const wx = wrapX && !decal;
  const xm1 = nb(w, wx, -1);
  const xp1 = nb(w, wx, 1);
  const xm2 = nb(w, wx, -2);
  const xp2 = nb(w, wx, 2);
  const ym1 = nb(h, wrapY, -1);
  const yp1 = nb(h, wrapY, 1);
  const ym2 = nb(h, wrapY, -2);
  const yp2 = nb(h, wrapY, 2);
  const q = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
  const col = c.col;
  for (let y = 0; y < h; y++) {
    const r0 = y * w;
    const rm1 = ym1[y] * w;
    const rp1 = yp1[y] * w;
    const rm2 = ym2[y] * w;
    const rp2 = yp2[y] * w;
    for (let x = 0; x < w; x++) {
      const i = r0 + x;
      const j = i * 4;
      color[j] = q(col[i * 3]);
      color[j + 1] = q(col[i * 3 + 1]);
      color[j + 2] = q(col[i * 3 + 2]);
      color[j + 3] = c.alpha ? q(c.alpha[i]) : 255;
      const nx = -(H[r0 + xp1[x]] - H[r0 + xm1[x]]) * k;
      const ny = -(H[rp1 + x] - H[rm1 + x]) * k;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      normal[j] = q(nx * inv * 0.5 + 0.5);
      normal[j + 1] = q(ny * inv * 0.5 + 0.5);
      normal[j + 2] = q(inv * 0.5 + 0.5);
      // Pack wave elevation alongside slopes for distant water where
      // mip filtering suppresses the finer normal detail.
      normal[j + 3] = name === 'ripples' ? q(H[i]) : 255;
      // Occlusion from local cavity (lower than the surrounding ring).
      const ring = 0.25 * (H[r0 + xp2[x]] + H[r0 + xm2[x]] + H[rp2 + x] + H[rm2 + x]);
      orm[j] = q(1 - clamp01((ring - H[i]) * 0.9));
      orm[j + 1] = q(c.rough[i]);
      orm[j + 2] = q(c.metal[i]);
      orm[j + 3] = 255;
    }
  }
  return { w, h, color, normal, orm };
}

// Small equirectangular environment for the metals (gold, silver, copper
// gilt, polished black): sky above, warm stone and ground below. Metals need
// something to reflect; the app's lights alone leave them black. Designed.
function buildEnvPixels(w = 128, h = 64) {
  const data = new Uint8Array(w * h * 4);
  const zen = hex('#7d9cc8');
  const hor = hex('#e9e4da');
  const gnd = hex('#9a7a58');
  const deep = hex('#4a3a2c');
  for (let y = 0; y < h; y++) {
    const lat = ((y + 0.5) / h - 0.5) * Math.PI; // -pi/2 bottom .. +pi/2 top
    for (let x = 0; x < w; x++) {
      const lon = ((x + 0.5) / w) * Math.PI * 2;
      let rgb;
      if (lat > 0) rgb = lerp3(hor, zen, Math.pow(lat / (Math.PI / 2), 0.6), [0, 0, 0]);
      else rgb = lerp3(gnd, deep, Math.pow(-lat / (Math.PI / 2), 0.7), [0, 0, 0]);
      // A soft bright patch for the sun and a warm wall band at the horizon.
      const sun = Math.exp(-(((lon - 2.2) ** 2) / 0.1 + ((lat - 0.7) ** 2) / 0.05));
      const wall = Math.exp(-(lat * lat) / 0.01) * 0.15;
      const j = (y * w + x) * 4;
      data[j] = Math.round(clamp01(rgb[0] + sun * 0.6 + wall * 0.9) * 255);
      data[j + 1] = Math.round(clamp01(rgb[1] + sun * 0.55 + wall * 0.6) * 255);
      data[j + 2] = Math.round(clamp01(rgb[2] + sun * 0.45 + wall * 0.4) * 255);
      data[j + 3] = 255;
    }
  }
  return { w, h, data };
}

// ------------------------------------------------------------------ textures
const CACHE = new WeakMap();

function makeTexture(THREE, data, w, h, spec, srgb, label) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  const decal = spec.tile === null;
  t.wrapS = decal ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapT = decal || spec.clampV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  if (!decal) t.repeat.set(1 / spec.tile[0], 1 / spec.tile[1]);
  t.name = label;
  t.needsUpdate = true;
  return t;
}

// Returns { get(name) -> { map, normalMap, ormMap, spec }, env, timings }.
// Each texture set is generated on first request and cached per THREE.
export function createTextures(THREE) {
  if (CACHE.has(THREE)) return CACHE.get(THREE);
  const sets = {};
  const timings = {};
  let env = null;
  const lib = {
    get(name) {
      if (sets[name]) return sets[name];
      const spec = SPECS[name];
      if (!spec) throw new Error(`unknown texture ${name}`);
      const t0 = Date.now();
      const p = buildPixels(name);
      sets[name] = {
        spec,
        map: makeTexture(THREE, p.color, p.w, p.h, spec, true, `restoration ${name} colour`),
        normalMap: makeTexture(THREE, p.normal, p.w, p.h, spec, false, `restoration ${name} normal`),
        ormMap: makeTexture(THREE, p.orm, p.w, p.h, spec, false, `restoration ${name} orm`),
      };
      timings[name] = Date.now() - t0;
      return sets[name];
    },
    get env() {
      if (env) return env;
      const e = buildEnvPixels();
      env = new THREE.DataTexture(e.data, e.w, e.h, THREE.RGBAFormat, THREE.UnsignedByteType);
      env.mapping = THREE.EquirectangularReflectionMapping;
      env.magFilter = THREE.LinearFilter;
      env.minFilter = THREE.LinearFilter;
      env.generateMipmaps = false;
      if (THREE.SRGBColorSpace) env.colorSpace = THREE.SRGBColorSpace;
      env.name = 'restoration environment';
      env.needsUpdate = true;
      return env;
    },
    timings,
  };
  CACHE.set(THREE, lib);
  return lib;
}
