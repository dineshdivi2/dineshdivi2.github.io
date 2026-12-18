// Layout of the Chennakeshava temple court at Belur, in the site frame of
// site.json: origin at the centre of the main temple on the courtyard floor,
// +Y up, metres, +X along the enclosure axis towards the gate tower ("temple
// east"), +Z "temple south".
//
// The enclosure and tank are OpenStreetMap ways (read 2026-11-15, (c) OpenStreetMap
// contributors, ODbL), turned into this frame by the same match that scaled
// the scan (tools/prepare_belur.py). Heights are medians read off the scan.
// Neither is surveyed. What is designed is said in docs/EVIDENCE.md.

// way 365145197: enclosure wall.
export const WALL = [[74.4, 6.5], [77.7, 49.9], [81.6, 49.7], [81.7, 51.7], [82.2, 70.3], [70.3, 71.8], [25.6, 73.0], [24.1, 72.8], [-44.9, 75.8], [-57.6, 7.9], [-63.8, -43.0], [-49.0, -43.0], [47.3, -43.0], [71.6, -42.9], [73.9, -4.0]];
// Plate II, hand traced at 1050 px wide. East points down. The scale is
// fitted to the gate in the existing site frame, independent of the scale bar.
// The plan's two sides are regularised about the line through the east steps.
const fromPlate = ([u,v]) => [(v-558)/7.44,(625-u)/7.44];
function symmetric(half) {
  return [...half, ...half.slice(1,-1).reverse().map(([u,v])=>[1234-u,v])].map(fromPlate);
}
export const JAGATI = symmetric([
  [617,382],[631,386],[637,395],[659,391],[663,412],[683,412],[683,432],
  [700,436],[693,455],[708,464],[715,487],[719,493],[719,527],[751,527],
  [751,560],[767,560],[767,572],[780,572],[780,620],[767,620],[767,631],
  [751,631],[751,665],[718,665],[718,698],[685,698],[685,732],[652,732],
  [652,750],[617,750]
]);
// The western star corners are interpolated where the ink closes up.
// The runs east of the neck below also drive the screen and doorway positions.
export const HALL = [[617,700],[655,700],[655,668],[688,668],[688,635],[722,635],[722,594]].map(fromPlate);
export const reflect = ([x,z]) => [x,16/7.44-z];
export const TEMPLE = symmetric([
  [617,423],[634,429],[634,439],[644,434],[648,444],[658,441],[657,453],
  [669,453],[664,464],[676,468],[668,478],[674,486],[663,492],[668,503],
  [655,507],[655,517],[645,517],[645,528],[688,528],[688,559],[722,559],
  [722,635],[688,635],[688,668],[655,668],[655,700],[617,700]
]);
// way 216815243: the tank in the north-east corner.
export const TANK = [[55.7, -33.3], [55.9, -31.0], [54.6, -30.9], [55.0, -23.7], [56.3, -23.8], [56.5, -20.7], [71.1, -21.5], [70.3, -34.1]];

export function computeLayout(site) {
  const gate = site?.landmarks?.gateTower || { x: 71.7, z: 1.3, topY: 26.6 };
  return {
    // Heights above the courtyard floor, from the scan.
    wallH: 4.2, // enclosure wall (median 4.0 to 4.4 along the north side)
    // The text: "a terrace, about 3 feet high". The scan reads 1.6 m here, but it
    // smears the platform edge into the walls, so the measured description is used.
    jagatiH: 0.95,
    roofY: 8.6, // the temple's flat roof today (median 8.6 to 8.8)
    eaveY: 7.4, // DESIGN: where the eave sits under the parapet
    dadoH: 2.2, // DESIGN: height of the banded lower wall above the platform
    // The gate tower: plan from OpenStreetMap ways 365145199 and 365145200
    // (two blocks 9.0 m by 3.6 m either side of the passage), top from the scan.
    gate: { cx: 71.6, cz: 1.2, d: 9.0, w: 12.4, baseH: 6.0, passW: 4.2, passH: 4.6, topY: gate.topY },
    // The main tower stood over the sanctum (the star-shaped west end).
    sanctum: { cx: -10.6, cz: 1.08, r: 6.95 },
    // Tower proportions read off the c.1870 photograph: about 1.85 times the
    // wall height, base about 0.92 of the sanctum's width.
    tower: { height: 13.85, baseR: 6.35, points: 16, tiers: 5 },
    // ---- From the measured plan in the 1919 monograph (Plate II) ----
    // The plan was laid over this frame by matching the main temple's platform,
    // the gate and the north and south walls: 11.15 plan pixels per metre of this
    // frame (the plan's own scale bar gives 10.66, so this frame may be about 4%
    // small against the 1919 survey; see docs/EVIDENCE.md). Positions below are
    // centres and sizes read off the plan, good to a metre or two. Heights are
    // scan medians where the building stands today, otherwise DESIGN.
    //
    // The lamp pillar (1414): the stepped square on the plan south-east of the
    // temple. Both old photographs fit this spot (docs/EVIDENCE.md).
    lampPillar: { x: 36.7, z: 46.0, platformR: 3.2, height: 12.8 },
    // The hall in front of the east entrance (Naganayaka's mantapa, there
    // before 1667, on the 1919 plan, not in the scan today): cross-shaped.
    frontHall: { cx: 40.1, cz: 3.9, lenX: 22.4, lenZ: 17.9, armX: 12.5, armZ: 9.0, h: 4.6 },
    // The tall four-pillared pavilion south of the south entrance (Plates I and III).
    swingPavilion: { x: 4.5, z: 34.6, size: 3.6, h: 6.8 },
    // Closed buildings: kind 'shrine'. Open pillared ones: kind 'hall'.
    // door: which way the entrance faces (+x east, -x west, +z south, -z north).
    buildings: [
      { name: 'Kappe-Chennigaraya temple', kind: 'shrine', x0: -22, x1: 7, z0: 46, z1: 68, h: 6.6, door: '+x', platform: 1.0 },
      { name: 'Somanayaki temple (hall)', kind: 'shrine', x0: -36, x1: -7, z0: 29.5, z1: 39.5, h: 5.2, door: '+x' },
      { name: 'Vira-Narayana temple', kind: 'shrine', x0: -55.4, x1: -34.8, z0: -4.1, z1: 11.9, h: 6.7, door: '+x', platform: 0.8 },
      { name: 'Andal temple', kind: 'shrine', x0: -41.6, x1: -20.5, z0: -30.2, z1: -21.7, h: 7.0, door: '+x' },
      { name: 'Granary (1180)', kind: 'hall', x0: -58.6, x1: -51.0, z0: -39.6, z1: -14.9, h: 3.4, nx: 2, nz: 8 },
      { name: 'Vahana-mantapa', kind: 'hall', x0: -54.5, x1: -37.5, z0: 14.0, z1: 29.0, h: 6.0, nx: 5, nz: 4 },
      { name: 'Kalyana-mantapa (1638 to 1659)', kind: 'hall', walkable: true, x0: 22.6, x1: 39.6, z0: 15.1, z1: 23.6, h: 4.4, nx: 5, nz: 3 },
      { name: 'Storehouse, kitchen and fire-hall', kind: 'shrine', x0: 62.9, x1: 71.5, z0: 14.2, z1: 41.1, h: 4.7, door: '-x' },
      { name: 'Shrines of Jiyar, the Alvars, Narasimha and Rama', kind: 'shrine', x0: 10.5, x1: 51.7, z0: 61.5, z1: 73.0, h: 5.0, door: '-z' },
      { name: 'Shrines east of the Andal temple', kind: 'shrine', x0: 31.0, x1: 45.0, z0: -39.5, z1: -30.5, h: 4.5, door: '+z' },
      { name: 'Small shrine', kind: 'shrine', x0: 14.5, x1: 19.0, z0: -39.5, z1: -32.5, h: 4.0, door: '+z' },
      { name: 'Small shrine', kind: 'shrine', x0: 23.0, x1: 27.5, z0: -39.0, z1: -32.0, h: 4.0, door: '+z' },
      { name: 'Small star-shaped shrine', kind: 'shrine', x0: 30.0, x1: 35.8, z0: 25.7, z1: 31.5, h: 3.6, door: '+x' },
      { name: 'North cloister', kind: 'hall', x0: -35, x1: 7, z0: -42.2, z1: -39.0, h: 4.0, nx: 14, nz: 2 },
      { name: 'South-east cloister', kind: 'hall', x0: 53.0, x1: 68.5, z0: 62.5, z1: 73.5, h: 4.2, nx: 5, nz: 3 },
    ],
    // The goddess Somanayaki's sanctum with its tower, at the west end of her
    // temple: "exactly like" the main tower "only much larger" (the text); the
    // scan reaches about 13 m here.
    somanayakiTower: { cx: -40.5, cz: 34.5, r: 3.4, baseY: 5.4, height: 7.6 },
    // The Elephant's Gate: the second, towerless gate in the east wall.
    elephantGate: { cx: 71.8, cz: 52.1, d: 13.0, w: 9.4, h: 6.5, passW: 3.2, passH: 4.0 },
  };
}

// Signed area in (x, z): positive when the outward normal of edge (dx, dz) is (dz, -dx).
export function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % pts.length];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}

// Edges of an outline: [{ ax, az, bx, bz, len, nx, nz, mx, mz }] with outward normals.
export function edgesOf(pts) {
  const s = signedArea(pts) > 0 ? 1 : -1;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    out.push({ ax, az, bx, bz, len, nx: (s * dz) / len, nz: (-s * dx) / len, mx: (ax + bx) / 2, mz: (az + bz) / 2 });
  }
  return out;
}

// The outline scaled about a centre (a simple way to step a moulding in or out).
export function scaled(pts, k, c = [0, 0]) {
  return pts.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]);
}

// Intersect adjacent offset edges so that both courses meet on the same
// mitre, including at re-entrant corners of the star and stepped hall.
export function offsetOutline(edges, distance) {
  return edges.map(({ax, az, nx, nz}, i) => {
    const prev = edges[(i + edges.length - 1) % edges.length];
    const k = distance / (1 + nx * prev.nx + nz * prev.nz);
    return [ax + k * (nx + prev.nx), az + k * (nz + prev.nz)];
  });
}
