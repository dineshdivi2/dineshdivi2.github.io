// The tower form shared by the main temple (lost) and the Somanayaki shrine
// (standing): curved sides rising in rows of small shrine-shapes to a ribbed
// dome and a finial. The 1919 text reports the lost one as "exactly like"
// the Somanayaki tower "only much larger"; the shape itself is read off the
// photograph of about 1870 (KITLV 92157).

// A star-sectioned body of revolution: profile [[radius, y], ...] bottom to
// top, `points` outer points, inner radius = outer * `inner`.
export function starBody(THREE, profile, points, inner) {
  const n = points * 2;
  const pos = [];
  const uv = [];
  for (let i = 0; i < profile.length; i++) {
    const [r, y] = profile[i];
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * Math.PI * 2;
      const rr = r * (j % 2 ? inner : 1);
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
      uv.push(j / n, i / (profile.length - 1));
    }
  }
  const idx = [];
  const row = n + 1;
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * row + j;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Adds a tower to group g. o: { cx, cz, baseY, baseR, height, points, tiers,
// light, dark } (two plaster tints). Returns nothing; meshes carry `id`.
export function addTower(ctx, g, id, o) {
  const { THREE, kit, mats } = ctx;
  const plaster = o.material || mats.plaster;
  const { mat, box } = kit;
  const { cx, cz, baseY: y0, baseR, height } = o;
  const main = id === 'main-tower';
  // KITLV 92157, using the range of trial cameras in check_tower.mjs.
  // Keep the layout radius at the outer lip, inset the plaster core.
  // These are profile choices. The plate does not supply metric dimensions.
  const R0 = main ? baseR / 1.12 : baseR;
  const POINTS = o.points || 16;
  const TIERS = o.tiers || 12;
  const k = R0 / 5.6; // detail scales with the tower
  const bodyH = height * (main ? .75 : .74);
  const radiusAt = t => R0 * (main ? 1-.458*t-.116*t*t+.024*t*t*t : 1-.1*t-.5*t**2.6);
  const profile = Array.from({length:13},(_,i)=>[radiusAt(i/12),y0+i*bodyH/12]);
  const M = mat(cx,0,cz);
  const pb = kit.builder();
  pb.add(starBody(THREE,profile,POINTS,main ? .944 : .89),M,o.dark);
  // The broad lower ledges carry the first row. Close the underside
  // where the plaster projects beyond a return in the stone roof.
  if(main) pb.add(starBody(THREE,[
    [.01,-.18],[.9,-.18],[.98,-.12],[1.09,-.06],[1.12,.01],
    [1.12,.12],[1.04,.17],[1.08,.21],[1.08,.27],[.93,.32]
  ],POINTS,.935),mat(cx,y0,cz,0,0,0,R0,1,R0),o.light);
  const rTop = radiusAt(1), yTop = y0+bodyH;
  const neck = height*(main ? .044 : .05);
  const domeR = R0 * (main ? .44 : .36);
  const domeH = main ? height*.118 : domeR*1.05;
  // Continuous courses at the foot and shoulder only. The intermediate
  // shadows in the photograph break between clusters of miniature roofs.
  for(const [r,y] of [[R0,y0],[rTop,yTop]]){
    pb.add(starBody(THREE,[
      [r*.92,y-.11*k],[r*1.07,y],[r*1.07,y+.072*k],
      [r*1.015,y+.115*k],[r*1.045,y+.167*k],[r*.94,y+.24*k]
    ],POINTS,.915),M,o.light);
  }
  pb.add(kit.cyl(rTop*.87,rTop*.97,neck,32),mat(cx,yTop+neck/2,cz),'#b7a990');
  if(main) {
    pb.add(starBody(THREE,[
      [.81,0],[1,.18],[1.04,.27],[1.04,.33],[.947,.42],[.947,.58],
      [1.02,.62],[1.02,.7],[.97,.75],[.97,.82],[1.06,.91],[1.06,1]
    ],POINTS,.88),mat(cx,yTop,cz,0,0,0,rTop,neck,rTop),o.dark);
    // Pale projecting lip above the shadowed drum.
    pb.add(starBody(THREE,[
      [.91,.30],[1.09,.39],[1.09,.48],[.91,.54]
    ],POINTS,.88),mat(cx,yTop,cz,0,0,0,rTop,neck,rTop),o.light);
  }
  const crown = mat(cx,yTop+neck,cz,0,0,0,domeR,domeH,domeR);
  // The central crown folds dip between arrises in the plate. Carry the
  // fold through the overlapping skirts, fading into the finial's seat.
  if (main) {
    const tiles = [[.72,-.09],[1.06,0],[1.06,.035]];
    for(let i=1;i<=8;i++){
      // Recess the middle skirts and flatten the head beneath the pot.
      const a=i*Math.PI/18, y=Math.sin(a);
      const r=Math.cos(a)*(1-.082*Math.sin(2*a)+.16*y**6);
      tiles.push([r-.026,y-.033],[r+.026,y],[r+.026,y+.018]);
    }
    tiles.push([.16,.998],[.16,1.013],[0,1.013]);
    const cap = starBody(THREE,tiles,POINTS,.88);
    const pos = cap.attributes.position;
    const stride=2*POINTS+1;
    for(let i=0;i<pos.count;i++){
      const sector = i % stride;
      if(sector%2) pos.setY(i,pos.getY(i)-.055*(1-pos.getY(i)));
    }
    // Per-triangle normals preserve the creases in the merged geometry.
    cap.deleteAttribute('normal');
    pb.add(cap,crown,o.light);
  } else {
    pb.add(starBody(THREE,[
      [.72,-.09],[1.06,0],[1.06,.065],[.94,.145],[.91,.29],
      [.79,.52],[.62,.72],[.43,.86],[.23,.95],[.08,1]
    ],POINTS,.88),crown,o.light);
  }
  g.add(kit.mesh(pb.build(),plaster,id));

  // Group three stepped projections around each cardinal axis. The other
  // faces and exact count are interpretive. One open-backed profile is
  // shared by all the rows, with its back buried in the plaster core.
  const ab = kit.builder();
  const roof = [
    [.48,0],[.54,.055],[.54,.112],[.405,.156],[.39,.24],
    [.505,.29],[.505,.35],[.39,.405],[.45,.445],[.45,.49],
    [.345,.55],[.38,.604],[.38,.646],[.275,.7],[.31,.75],
    [.31,.795],[.205,.852],[.235,.9],[.235,.94],[.08,1]
  ];
  const shell = new THREE.LatheGeometry(roof.map(([r,y])=>new THREE.Vector2(r,y)),
    8,-Math.PI*.73,Math.PI*1.46);
  // Keep ledges crisp at grazing angles.
  shell.deleteAttribute('normal');
  ab.add(shell,mat(0,0,-.075),o.light);
  ab.add(box(.78,.16,.18),mat(0,.192,-.04),o.dark);
  for(const side of [-1,1])
    ab.add(box(.075,.15,.135),mat(side*.26,.202,.22),o.light);
  if(main){
    // A short, recessed drum and paired jambs separate one roof from
    // the next. The side bands meet behind the three projecting courses.
    ab.add(box(.89,.152,.126),mat(0,.198,.143),o.dark);
    ab.add(kit.cyl(.081,.168,.193,8),mat(0,.907,.02),o.dark);
    for(const side of [-1,1]){
      ab.add(box(.095,.17,.195),mat(side*.218,.193,.268),o.light);
      ab.add(box(.15,.03,.215),mat(side*.218,.262,.268),o.light);
    }
    for(const [y,w] of [[.115,1],[.325,.98],[.445,.862],[.61,.722],[.766,.566]]) {
      ab.add(box(w,.021,.28),mat(0,y,.021),o.light);
    }
    // A segmented central ridge breaks up the long horizontal shadows.
    for(const [y,z] of [[.32,.43],[.46,.39],[.625,.31],[.778,.237],[.906,.164]]){
      ab.add(box(.117,.078,.14),mat(0,y,z),o.light);
    }
  }
  // The five central eaves crowd closer toward the crown in KITLV 92157.
  // A modest contraction supplements perspective. Leave Somanayaki alone.
  const course = i => {
    const t = i / TIERS;
    return main ? t + .135*t*(1-t) : t;
  };
  const am = [];
  const ribs = kit.builder();
  for(let p=0;p<POINTS;p++){
    // The three central projections in the photograph occupy roughly
    // half the wall width at their foot. Keep broader bare diagonal fields.
    const a=p*Math.PI*2/POINTS + (main?[0,-.105,0,.105][p%4]:0);
    // Slender uninterrupted plaster fillets flank the broader diagonal ribs.
    for(const offset of main ? (p%4===2 ? [-.082,.082] : []) : [0]){
      const angle=a+offset;
      if(main) {
        // One continuous folded half-round per arris. Each bead returns
        // into the next rather than exposing the ends of hollow cylinders.
        const rolls = [[.034,0]];
        for(let i=0;i<TIERS;i++){
          const count = 8-i;
          const t=course(i), step=(course(i+1)-t)/count;
          for(let j=0;j<count;j++){
            const start=t+j*step;
            rolls.push([.057,start+.13*step],[.049,start+.81*step],[.034,start+step]);
          }
        }
        const rib = new THREE.LatheGeometry(rolls.map(([r,t])=>
          new THREE.Vector2(r*radiusAt(t),t*bodyH)),4,-Math.PI*.76,Math.PI*1.52);
        const pos=rib.attributes.position;
        for(let i=0;i<pos.count;i++){
          const t=pos.getY(i)/bodyH;
          pos.setZ(i,pos.getZ(i)+radiusAt(t)*.988);
        }
        rib.deleteAttribute('normal');
        ribs.add(rib,mat(cx,y0,cz,0,Math.PI/2-angle),o.light);
        continue;
      }
      const point=t=>[cx+radiusAt(t)*.952*Math.cos(angle),y0+t*bodyH,cz+radiusAt(t)*.952*Math.sin(angle)];
      for(let j=0;j<8;j++){
        const t=j/8,u=(j+1)/8;
        ribs.add(kit.segment(...point(t),...point(u),radiusAt(t)*.032,radiusAt(u)*.032,7),null,o.light);
      }
    }
    if(main && p%4===2)continue;
    for(let i=0;i<TIERS;i++){
      const t=course(i), next=course(i+1), r=radiusAt(t);
      const step=bodyH*(next-t);
      const m=mat(cx+r*Math.cos(a),y0+t*bodyH,cz+r*Math.sin(a),0,Math.PI/2-a);
      // Shear each row to follow the taper without tilting its cornices.
      // Adjacent projections are separated by pi/8 - .105 radians.
      // Keep their widest courses inside that sector even at the recessed
      // back edge. Retain radial depth independently of tangential width.
      const span = main ? r * (p%4===0 ? .258 : .242) : null;
      const size=main ? r*(p%4===0 ? .332 : .305)*(1-.36*t)
                      : r*(p%4===0 ? .404 : .36);
      m.multiply(new THREE.Matrix4().set(
        span ?? size,0,0,0, 0,step,0,0, 0,radiusAt(next)-r,size*.61,0, 0,0,0,1));
      am.push(m);
    }
  }
  g.add(kit.mesh(ribs.build(),plaster,id));
  g.add(kit.instanced(ab.build(),plaster,id,am));

  // Gold finial.
  const fy = yTop + neck + domeH;
  // The pot spans ~58 px at y=200. Scale its girth independently of
  // its height so the long spire above the two collars stays narrow.
  const bud = [[.22,0],[.32,.065],[.38,.148],[.375,.239],[.346,.297],
    [.24,.386],[.104,.425],[.128,.435],[.128,.459],[.088,.474],
    [.12,.49],[.122,.516],[.087,.532],[.121,.546],[.122,.6],
    [.081,.63],[.052,.705],[0,.823]];
  const smallBud = [[.2,0],[.34,.16],[.4,.4],[.18,.62],[.26,.76],[.08,.98],[0,1.25]];
  const width = main ? R0*.19 : k;
  const rise = main ? (y0+height-fy+.05)/.823 : k;
  const fin = kit.builder().add(kit.lathe(main ? bud : smallBud, main ? 16 : 10),
    mat(cx,fy-.05,cz,0,0,0,width,rise,width)).build();
  g.add(kit.mesh(fin, mats.gold, id));
}
