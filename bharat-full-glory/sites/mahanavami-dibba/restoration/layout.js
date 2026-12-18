// Site layout for the restoration, in the site frame of sites/mahanavami-dibba/site.json:
// origin at the centre of the platform top, +Y up, metres,
// north = -Z, east = +X, south = +Z, west = -X (site.compass).
//
// Numbers below come from sites/mahanavami-dibba/docs/REFERENCE.md "Scan geometry" unless marked
// DESIGN. Every placement decision is explained in sites/mahanavami-dibba/docs/EVIDENCE.md.

export function computeLayout(site) {
  const top = site.platformTop || {};
  const topY = Number(top.y) || 0;
  const rough = Number(top.roughnessStd) || 0.5;

  // REFERENCE.md: top surface X about -18..+17, Z about -17..+17.
  const topMinX = -18;
  const topMaxX = 17;
  // REFERENCE.md: lowest tier steps out about 4 m beyond the top edge, so the
  // west face of the lowest tier is near X = -22; the two west stair
  // projections reach X = -26, centred near Z = -5 and Z = +4.
  const tierWestX = topMinX - 4;
  const stairFootX = -26;
  const stairZ = [-5, 4];
  const stairMidZ = (stairZ[0] + stairZ[1]) / 2; // -0.5: "the staircase in the middle"
  // REFERENCE.md: ground about y = -7.6 on the north, west and east sides.
  // (site.groundY = -7.88 is the older, lower estimate; the reference pack's
  // measured -7.6 is used so feet meet the scanned ground.)
  const groundY = -7.6;

  // --- Hall on the platform top (DESIGN: size and position). -------------
  // The hall is built in a local frame whose open front faces local -Z, then
  // rotated +90 degrees about Y so local -Z becomes world -X (west), towards
  // the main stairs. Local x maps to world -Z, local z maps to world +X.
  const hallCX = -2.5; // world X of the hall centre (shifted west, towards the stairs)
  const hallCZ = stairMidZ; // centred on the middle staircase
  const hallRotY = Math.PI / 2;
  const px = 10.5; // local half-width (world Z half-extent)
  const pz = 11.5; // local half-depth (world X half-extent)

  // Raised timber deck so the hall clears broken stone on the rough top.
  const deckTop = topY + Math.max(0.6, rough * 1.6);
  const deckBottom = topY - Math.max(0.6, rough * 1.6);
  const bayTarget = 3.7;
  const nx = Math.max(4, Math.round((2 * px) / bayTarget) + 1);
  const nz = Math.max(4, Math.round((2 * pz) / bayTarget) + 1);
  const bayX = (2 * px) / (nx - 1);
  const bayZ = (2 * pz) / (nz - 1);
  const pillarH = 5.4; // DESIGN
  const roofY = deckTop + pillarH;
  // Dais in the central nave, one bay in from the open front, "opposite the
  // staircase in the middle".
  const daisZ = -pz + bayZ * 0.85;
  const daisH = 0.45;
  const daisHalfW = 2.3;
  const daisHalfD = 1.7;

  // --- Arena: open ground west of the platform (REFERENCE.md reasoning). ---
  // DESIGN: its extent is unknown; kept within about 45 m of the origin.
  const arena = { xNear: -27, xFar: -45, zMin: -20, zMax: 20 };

  return {
    topY, topMinX, topMaxX, tierWestX, stairFootX, stairZ, stairMidZ, groundY,
    hallCX, hallCZ, hallRotY, px, pz, deckTop, deckBottom, nx, nz, bayX, bayZ,
    pillarH, roofY, daisZ, daisH, daisHalfW, daisHalfD, minHalf: Math.min(px, pz),
    edgeInset: 0.7, arena,
  };
}

// Hall-local (x, z) to world (x, z). Matches the group transform applied by
// anchorHall(): rotation +90 degrees about Y, then translation.
export function hallToWorld(L, lx, lz) {
  return { x: L.hallCX + lz, z: L.hallCZ - lx };
}

// Points along a rectangle's perimeter, spaced about `spacing` apart,
// starting at a corner, no duplicates. Returns [{x, z, side}].
export function perimeterPoints(halfX, halfZ, spacing) {
  const pts = [];
  const corners = [
    [-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ],
  ];
  for (let s = 0; s < 4; s++) {
    const [ax, az] = corners[s];
    const [bx, bz] = corners[(s + 1) % 4];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      pts.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, side: s });
    }
  }
  return pts;
}
