// Writing in the 1520 scene: two banners, a set of copper plates beside a
// scribe, and a free-standing memorial stone by the gate.
//
// Rules kept here (sites/mahanavami-dibba/docs/EVIDENCE.md "Writing"):
//   - Nothing is written on the monument itself. Every piece of writing is on
//     a separate, added object.
//   - Only words that are attested in published records are written out. The
//     placing of each object, and its presence at the festival, is artistic.
//   - The letters are drawn with the device's modern Kannada font. Letter
//     shapes of about 1520 differ; matching them needs a published rubbing or
//     an epigraphist. Omissions are left blank.
//
// This is the one restoration module that draws with a 2D canvas (to set
// text). Without a DOM (Node checks) it falls back to plain colour.

import { newGroup, anchorHall } from './architecture.js';
import { person, faceY } from '../../../src/restoration/figures.js';
import { ENCLOSURE } from './platform.js';

// The texts. `text` is what is drawn; the rest feeds docs and the card.
export const WRITING = {
  signManual: {
    text: 'ಶ್ರೀ ವಿರೂಪಾಕ್ಷ',
    roman: 'Śrī Virūpākṣa',
    meaning: 'Holy Virupaksha (the god of Hampi, in whose name the kings signed)',
  },
  date: {
    lines: ['ಶಾಲಿವಾಹನ ಶಕ', 'ವರ್ಷ ೧೪೩೦', 'ಪಟ್ಟಾಭಿಷೇಕೋತ್ಸವ', 'ಪುಣ್ಯಕಾಲದಲು'],
    roman: 'Śālivāhana-śaka-varṣa 1430 ... paṭṭābhiṣēkōtsava-puṇyakāladalu',
    meaning: 'In the Shalivahana Shaka year 1430 ... at the holy time of the coronation festival',
  },
};

const KANNADA = '"Nirmala UI","Noto Sans Kannada","Noto Serif Kannada","Kannada Sangam MN","Kannada MN","Tunga",sans-serif';

function canvasTexture(THREE, w, h, paint, fallback) {
  if (typeof document === 'undefined') {
    const c = new THREE.Color(fallback);
    const data = new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]);
    const t = new THREE.DataTexture(data, 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Small seeded speckle so stone and metal are not flat colour.
function speckle(x, w, h, n, seed, colours, size = 2) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    x.fillStyle = colours[(rnd() * colours.length) | 0];
    x.globalAlpha = 0.15 + rnd() * 0.3;
    x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * size, 1 + rnd() * size);
  }
  x.globalAlpha = 1;
}

// One line of text fitted to a width; drawn cut-in (dark with a lit lower
// edge) when `light` is given.
function line(x, text, cx, cy, px, maxW, dark, light) {
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `${px}px ${KANNADA}`;
  const m = x.measureText(text).width;
  if (m > maxW) x.font = `${Math.floor((px * maxW) / m)}px ${KANNADA}`;
  if (light) {
    x.fillStyle = light;
    x.fillText(text, cx + 1.5, cy + 1.5);
  }
  x.fillStyle = dark;
  x.fillText(text, cx, cy);
}

// The dated excerpts do not establish a sun and moon emblem here.
function paintBanner(x, w, h) {
  const BG = '#8c1a24';
  const GOLD = '#ecc76a';
  x.fillStyle = BG;
  x.fillRect(0, 0, w, h);
  speckle(x, w, h, 2500, 7, ['#a3222e', '#74141c'], 3);
  x.strokeStyle = GOLD;
  x.lineWidth = 8;
  x.strokeRect(12, 12, w - 24, h - 24);
  x.lineWidth = 2;
  x.strokeRect(26, 26, w - 52, h - 52);
  const [a, b] = WRITING.signManual.text.split(' ');
  line(x, a, w / 2, h * 0.36, w * 0.42, w - 80, GOLD);
  line(x, b, w / 2, h * 0.56, w * 0.3, w - 70, GOLD);
  // A row of gold drops along the lower edge (design).
  x.fillStyle = GOLD;
  for (let i = 0; i < 7; i++) {
    x.beginPath();
    x.arc(44 + (i * (w - 88)) / 6, h - 60, 9, 0, Math.PI * 2);
    x.fill();
  }
}

function paintPlate(x, w, h) {
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#b9703f');
  g.addColorStop(0.5, '#a65c33');
  g.addColorStop(1, '#8c4a2a');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  speckle(x, w, h, 4000, 11, ['#c98454', '#7a3f24', '#5d6b4a'], 2);
  // Raised rim, and the ring hole near the top.
  x.strokeStyle = '#6e3a22';
  x.lineWidth = 6;
  x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = '#2a1a12';
  x.beginPath();
  x.arc(w / 2, 40, 13, 0, Math.PI * 2);
  x.fill();
  // The body of a real grant is Sanskrit verse in Nagari letters. It is not
  // reproduced: plain strokes stand for the lines.
  x.strokeStyle = '#4a2616';
  x.lineWidth = 2;
  for (let r = 0; r < 12; r++) {
    const y = 78 + r * 24;
    x.beginPath();
    x.moveTo(26, y);
    x.lineTo(w - 26, y);
    x.stroke();
  }
  // The sign-manual, "in very bold Kannada characters" at the end.
  line(x, WRITING.signManual.text, w / 2, h - 78, 58, w - 44, '#2b150c', '#d79a6c');
}

function paintStone(x, w, h) {
  x.fillStyle = '#c9c1b2';
  x.fillRect(0, 0, w, h);
  speckle(x, w, h, 7000, 3, ['#d8d0c2', '#a79f90', '#8d8577', '#e2dbce'], 3);
  const DARK = '#3d382f';
  const LIT = '#efe9dd';
  const L = WRITING.date.lines;
  L.forEach((t, i) => line(x, t, w / 2, 146 + i * 78 + (i >= 2 ? 56 : 0), 56, w - 70, DARK, LIT));
  // The rest of the face is ruled for lines that are not written out.
  x.strokeStyle = 'rgba(61,56,47,0.35)';
  x.lineWidth = 2;
  for (let y = 520; y < h - 60; y += 46) {
    x.beginPath();
    x.moveTo(40, y);
    x.lineTo(w - 40, y);
    x.stroke();
  }
}

export function buildInscriptions(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'inscriptions';
  const g = newGroup(THREE, id);
  // These records were found elsewhere. Retain the study for researchers
  // without presenting its placement in the court as a period observation.
  if (!globalThis.location || !new URLSearchParams(globalThis.location.search).has('inscriptionStudy')) return g;
  const hall = anchorHall(new THREE.Group(), L);
  g.add(hall);
  const { mat, box, cyl, sphere, torus } = kit;
  const flat = (tex, o = {}) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, ...o });

  // ---- 1. Two banners before the hall, either side of its front steps ----
  // Crimson cloth with the kings' sign-manual in gold.
  const bannerMat = flat(canvasTexture(THREE, 256, 768, paintBanner, '#8c1a24'));
  const bw = 0.8;
  const bh = 2.4;
  const poleH = 5.6;
  const bz = -(L.pz + 1.7);
  const by0 = L.topY;
  const pb = kit.builder();
  const gb = kit.builder();
  for (const s of [-1, 1]) {
    const x = s * 3.6;
    pb.add(cyl(0.05, 0.07, poleH, 8), mat(x, by0 + poleH / 2, bz), '#ffffff');
    pb.add(box(0.5, 0.3, 0.5), mat(x, by0 + 0.15, bz), '#f2dcb0');
    pb.add(cyl(0.025, 0.025, bw + 0.2, 6), mat(x, by0 + poleH - 0.35, bz - 0.09, 0, 0, Math.PI / 2), '#ffffff');
    gb.add(kit.lathe([[0.05, 0], [0.09, 0.08], [0.04, 0.16], [0.07, 0.24], [0, 0.42]], 8), mat(x, by0 + poleH, bz));
    for (const e of [-1, 1]) gb.add(sphere(0.04, 6, 4), mat(x + e * (bw / 2 + 0.1), by0 + poleH - 0.35, bz - 0.09));
  }
  hall.add(kit.mesh(pb.build(), mats.timber, id));
  // Front and back faces hang as one cloth: the back face swings the
  // opposite way in its own frame, which is the same way in the hall's.
  const clothGeo = kit.builder().add(kit.strip(bw, bh), null, '#ffffff', 'raw').build();
  const items = [];
  for (const s of [-1, 1]) {
    const base = { x: s * 3.6, y: by0 + poleH - 0.37, z: bz - 0.09, phase: s * 0.9 };
    items.push({ ...base, ry: Math.PI, amp: 0.035 });
    items.push({ ...base, z: base.z + 0.004, ry: 0, amp: -0.035 });
  }
  const cloth = kit.instanced(clothGeo, bannerMat, id, items.map((it) => mat(it.x, it.y, it.z, 0, it.ry, 0)));
  hall.add(cloth);
  ctx.anim.sway.push({ mesh: cloth, items, axis: 'x' });

  // ---- 2. A scribe with a set of copper plates, near the dais ----
  // Five plates about 0.18 m by 0.25 m with rounded tops on a ring, as the
  // Sangli Museum set of this king (1512). The last plate is propped up.
  const sx = -2.5;
  const sz = L.daisZ - 2.75;
  const kingZ = L.daisZ - 1.05;
  const ry = faceY(0 - sx, kingZ - sz);
  const dirX = Math.sin(ry);
  const dirZ = Math.cos(ry);
  const scribe = person(kit, { seated: true, garment: 'dhoti', bareTorso: true, arms: ['forward', 'forward'] });
  const sm = mat(sx, L.deckTop, sz, 0, ry, 0);
  for (const [geo, material, colour] of [[scribe.skin, mats.skin, '#8a5a3c'], [scribe.garment, mats.cotton, '#ffffff']]) {
    const m = kit.instanced(geo, material, id, [sm], [colour]);
    hall.add(m);
  }
  const tx = sx + dirX * 0.75;
  const tzz = sz + dirZ * 0.75;
  const stand = kit.builder();
  stand.add(box(0.6, 0.06, 0.4), mat(tx, L.deckTop + 0.3, tzz, 0, ry, 0), '#ffffff');
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) stand.add(cyl(0.025, 0.03, 0.28, 6), mat(tx + a * 0.24 * dirZ + b * 0.15 * dirX, L.deckTop + 0.14, tzz - a * 0.24 * dirX + b * 0.15 * dirZ), '#ffffff');
  }
  hall.add(kit.mesh(stand.build(), mats.timber, id));
  const pw = 0.18;
  const ph = 0.25;
  const top = L.deckTop + 0.33;
  const copper = new THREE.MeshStandardMaterial({ color: '#a8623a', roughness: 0.55, metalness: 0.6, envMap: mats.library.env, envMapIntensity: 0.35 });
  const cpb = kit.builder();
  // Four plates lying in a stack with the ring through them, a stylus, and
  // the back of the propped plate.
  for (let k = 0; k < 4; k++) cpb.add(box(pw, 0.004, ph), mat(tx - 0.16 * dirZ, top + 0.004 + k * 0.006, tzz + 0.16 * dirX, 0, ry + 0.1 * k, 0));
  cpb.add(torus(0.035, 0.006, 5, 10), mat(tx - 0.16 * dirZ + 0.1 * dirX, top + 0.03, tzz + 0.16 * dirX + 0.1 * dirZ, 0, ry, 0));
  cpb.add(cyl(0.004, 0.001, 0.16, 5), mat(tx - 0.02 * dirZ - 0.12 * dirX, top + 0.006, tzz + 0.02 * dirX - 0.12 * dirZ, Math.PI / 2, ry + 0.6, 0));
  // The propped plate leans back on a small rest and faces the open front of
  // the hall (local -Z) so it can be read from the steps.
  const px = tx + 0.14 * dirZ;
  const pz = tzz - 0.14 * dirX;
  const lean = 0.5;
  cpb.add(box(pw, ph, 0.004), mat(px, top + (ph / 2) * Math.cos(lean), pz + 0.004, lean, Math.PI, 0));
  cpb.add(box(0.03, 0.12, 0.03), mat(px, top + 0.06, pz + 0.07), undefined);
  hall.add(kit.mesh(cpb.build(), copper, id));
  const plateTex = canvasTexture(THREE, 360, 500, paintPlate, '#a65c33');
  const face = kit.builder().add(new THREE.PlaneGeometry(pw, ph), mat(px, top + (ph / 2) * Math.cos(lean), pz - 0.001, lean, Math.PI, 0), '#ffffff', 'raw').build();
  hall.add(kit.mesh(face, flat(plateTex, { roughness: 0.6, metalness: 0.35 }), id));
  hall.add(kit.mesh(gb.build(), mats.gold, id));

  // ---- 3. A memorial stone just inside the gate ----
  // A free-standing granite slab with a rounded top, of the kind set up to
  // record a gift. It carries the date phrase of the king's coronation
  // record at the Virupaksha temple; the real stone stands there, not here.
  const E = ENCLOSURE;
  const stX = E.x0 + 2.4;
  const stZ = E.gateZ + E.gateW / 2 + 2.6;
  const w = 0.9;
  const h = 1.5;
  const M = mat(stX, L.groundY, stZ, 0, Math.PI / 2, 0);
  const at = (m) => M.clone().multiply(m);
  const sb = kit.builder();
  sb.add(box(1.3, 0.3, 0.6), at(mat(0, 0.15, 0)), '#ffffff');
  sb.add(box(w + 0.1, h, 0.2), at(mat(0, 0.3 + h / 2, 0)), '#ffffff');
  sb.add(new THREE.CylinderGeometry((w + 0.1) / 2, (w + 0.1) / 2, 0.2, 16, 1, false, Math.PI / 2, Math.PI), at(mat(0, 0.3 + h, 0, Math.PI / 2, 0, 0)), '#ffffff');
  g.add(kit.mesh(sb.build(), mats.stone, id));
  const stoneTex = canvasTexture(THREE, 540, 900, paintStone, '#c9c1b2');
  const sf = kit.builder().add(new THREE.PlaneGeometry(w, h), at(mat(0, 0.3 + h / 2 + 0.02, 0.102)), '#ffffff', 'raw').build();
  g.add(kit.mesh(sf, flat(stoneTex, { roughness: 0.95 }), id));
  return g;
}
