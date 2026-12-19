// The main temple on its platform, and the tower that stood over the sanctum
// until the later 19th century. Each builder returns a THREE.Group whose
// meshes carry userData.elementId.
//
// What rests on what (details in docs/EVIDENCE.md):
//   outline and platform  Plate II regularised in the scan frame
//   counts and order      R. Narasimhachar's 1919 description: a platform
//                         "about 3 feet high"; a railed parapet of eight carved
//                         bands round the hall; 20 pierced screens above it,
//                         10 each side of the east door as far as the north and
//                         south doors; 40 bracket figures on the pillars beside
//                         the screens; 80 large images on the walls beyond;
//                         three two-storey niches against the sanctum; two
//                         pavilions on the platform and two below at each door,
//                         and three more below opposite the niches
//   roof turrets          Neill 1856 (east), Plates I and III of 1919 (south)
//   tower shape           the photograph of about 1870 (KITLV 92157)
//   everything finer      designed: the carving itself is only suggested
// The inner shrine is not modelled: this is a living temple.

import { HALL, reflect, TEMPLE, JAGATI, edgesOf, offsetOutline, scaled, signedArea } from './layout.js';
import { addTracery, addScreen, addSculptures, addPortal } from './carvings.js';
import { newGroup, shapes, belurMats, SOAP, SOAP_DARK, STUCCO, STUCCO_DARK } from './court.js';
import { addTower } from './tower.js';

// A small pavilion about 3.4 m high with a stepped roof, as stands beside
// each flight of steps (form after Plates XIX and XX, simplified).
export function miniShrine(kit, b, M) {
  const { mat, box } = kit;
  const at = (m) => M.clone().multiply(m);
  const course=(size,y,h,tint=SOAP)=>b.add(box(size,h,size),at(mat(0,y,0)),tint);
  course(1.76,.09,.18);
  course(1.52,.245,.13,SOAP_DARK);
  course(1.66,.365,.11);
  // Deep front recess with a hood and turned supports. The lower
  // pavilions face back towards their companions on the platform.
  b.add(box(1.31,1.17,.91),at(mat(0,1,-.21)),SOAP_DARK);
  b.add(box(.84,1.13,.04),at(mat(0,1,.256)),'#524c42');
  for(const d of [-1,1]){
    b.add(box(.235,1.07,.91),at(mat(.55*d,.95,.2)),SOAP);
    b.add(kit.lathe([[.155,0],[.155,.12],[.092,.18],[.075,.69],[.127,.78],
      [.09,.89],[.145,.98],[.16,1.11]],8),at(mat(d*.525,.415,.642)),SOAP);
  }
  course(1.56,1.55,.13,SOAP_DARK);
  course(1.84,1.66,.09);
  for(let i=0;i<4;i++){
    const w=1.47-i*.267, y=1.707+i*.29;
    b.add(kit.squareFrustum(w/(w-.31)),at(mat(0,y+.108,0,0,0,0,(w-.31)/2,.216,(w-.31)/2)),SOAP_DARK);
    course(w-.17,y+.252,.077);
  }
  b.add(kit.lathe([[.16,0],[.24,.058],[.25,.15],[.13,.275],[.065,.3],[.1,.39],[0,.61]],10),
    at(mat(0,2.86,0)),SOAP);
}

// The three doors: where each is on the outline, which way it faces, and
// where its steps leave the platform.
const DOORS = [
  { name: 'east', x: HALL[0][0], z: HALL[0][1], dx: 1, dz: 0, stairAt: 25.8, across: HALL[0][1] },
  { name: 'north', x: HALL[6][0], z: HALL[6][1], dx: 0, dz: -1, stairAt: (625-780)/7.44, across: HALL[6][0] },
  { name: 'south', x: HALL[6][0], z: reflect(HALL[6])[1], dx: 0, dz: 1, stairAt: (625-454)/7.44, across: HALL[6][0] },
];
const run = HALL.map(p=>p.slice());
run[0][1] -= 1.58;
run[6][0] += 1.58;
const SCREEN_RUNS = [];
for (let i=0;i<6;i++) {
  const a=run[i].slice(), b=run[i+1].slice(), n=[1,2,2,2,2,1][i];
  // Leave space for both projecting pillar capitals at inside corners.
  const axis = i%2 ? 0 : 1;
  if (i===2 || i===4) a[axis] -= .54;
  if (i===1 || i===3) b[axis] += .54;
  SCREEN_RUNS.push([...b,...a,n,'north'], [...reflect(a),...reflect(b),n,'south']);
}

// The eight carved bands of the railed parapet, bottom to top, as listed in
// the 1919 description: [height in metres, kind]. 'figures' bands carry the
// stand-in figure drawing; 'ledge' bands are plain projecting mouldings.
const RAIL_BANDS = [
  [0.4, 'figures', 'belurElephants'], // 1. elephants
  [0.1, 'ledge', 'belurBead'], // 2. cornice with bead work and lions' heads
  [0.3, 'figures', 'belurScroll'], // 3. scroll work with figures
  [0.1, 'ledge', 'belurBead'], // 4. another cornice with bead work
  [0.34, 'figures', 'belurNiches'], // 5. small figures in niches, seated figures between
  [0.4, 'figures', 'belurPilasters'], // 6. figures between pilasters
  [0.16, 'ledge', 'belurEave'], // 7. eaves with a creeper and small turrets
  [0.4, 'figures', 'belurRail'], // 8. a rail of panels between double columns
];
const RAIL_H = RAIL_BANDS.reduce((s, b) => s + b[0], 0); // 2.2 m

// ---------------------------------------------------------------- main temple
export function buildMainTemple(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'main-temple';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const { prism } = shapes(THREE);
  const J = L.jagatiH;
  const sb = kit.builder();
  const BM = belurMats(ctx);
  // One builder per band texture; each band is a strip the height of its texture.
  const bandB = {};
  const band = (name) => bandB[name] || (bandB[name] = kit.builder());
  const orient = signedArea(TEMPLE) > 0 ? 1 : -1;
  const normalOf = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    return { nx: (orient * (bz - az)) / len, nz: (-orient * (bx - ax)) / len, len };
  };
  const isHall = (e) => Math.max(e.ax, e.bx) >= -4.1;

  // The platform ("a terrace, about 3 feet high, which closely follows the
  // contour of the structure").
  // Constant offsets from Plate II keep the returns as deep as the points.
  // The courses are interpretive. The recessed neck casts a narrow shadow
  // under the coping without extending the walking surface past the stairs.
  const perimeter = edgesOf(JAGATI);
  for (const [reach, low, high, tint] of [
    [.14, 0, .135, SOAP_DARK], [.10, .135, .205, SOAP],
    [.044, .205, .258, SOAP_DARK], [0, .258, J-.225, SOAP],
    [.055, J-.225, J-.172, SOAP], [.018, J-.172, J-.118, SOAP_DARK],
    [.105, J-.118, J-.034, SOAP], [.082, J-.034, J, '#c2bfb3']
  ]) sb.add(prism(offsetOutline(perimeter, reach), low, high), null, tint);

  // The wall core behind everything, from the platform to the eave.
  sb.add(prism(TEMPLE, J, J+RAIL_H), null, SOAP_DARK);
  // Recess the dark backing so the pierced panels cast shadows onto it.
  sb.add(prism(scaled(TEMPLE, 0.97), J+RAIL_H, L.eaveY), null, '#b6b3a9');
  // One solid course per elevation, from the drip edge to the coping.
  // No underlying slab shares the upper face of the roof.
  for (const [scale, lo, hi, tint] of [
    [1.10,0,.12,SOAP_DARK], [1.082,.12,.211,SOAP], [1.06,.211,.26,SOAP_DARK],
    [1.054,.26,.38,SOAP_DARK], [1.038,.38,.446,SOAP], [1.03,.446,.611,'#b2afa2'],
    [1.045,.611,.688,SOAP], [1.027,.688,.878,SOAP_DARK], [1.04,.878,.983,SOAP],
    [1.031,.983,1.04,SOAP_DARK], [1.02,1.04,L.roofY-L.eaveY,SOAP_DARK],
  ]) sb.add(prism(scaled(TEMPLE,scale),L.eaveY+lo,L.eaveY+hi),null,tint);
  const edges = edgesOf(TEMPLE);
  const outlines = new Map();
  // Usable run for rectangular details between two mitre planes.
  function limits(e, back, front) {
    const project = ([x,z]) => ((x-e.ax)*(e.bx-e.ax)+(z-e.az)*(e.bz-e.az))/e.len;
    const [a,b] = face(e,back).map(project);
    const [c,d] = face(e,front).map(project);
    return [Math.max(a,c),Math.min(b,d)];
  }
  for(const edge of edges) {
    const [start,end] = limits(edge,-.05,.70);
    const n = end-start < .2 ? 0 : Math.ceil((end-start)/.68);
    for(let i=0;i<n;i++){
      const t=(start+(end-start)*(i+.5)/n)/edge.len;
      sb.add(box(.18,.32,.75),mat(edge.ax+(edge.bx-edge.ax)*t+edge.nx*.325,L.eaveY-.12,
        edge.az+(edge.bz-edge.az)*t+edge.nz*.325,0,Math.atan2(edge.nx,edge.nz)), SOAP);
    }
  }

  // Mitre the mouldings. Adjacent stones meet edge to edge even around
  // the star points. Centre complete carved panels between the corners.
  const hallEdges = edges.filter(isHall);
  const sanctumEdges = edges.filter(e => !isHall(e));
  function face(e, depth) {
    if (!outlines.has(depth)) outlines.set(depth, offsetOutline(edges, depth));
    const pts = outlines.get(depth), i = edges.indexOf(e);
    return [pts[i], pts[(i+1)%edges.length]];
  }
  function course(e, low, high, depth, color, back = 0) {
    const [a,b] = face(e, depth), [c,d] = face(e, back);
    sb.add(prism([a,b,d,c], low, high), null, color);
  }
  function frieze(e, y, h, depth, tex, tileH = h) {
    const [[ax,az],[bx,bz]] = face(e, depth + .01);
    const width = Math.hypot(bx-ax,bz-az);
    const panel = tex === 'belurElephants' ? .4 : 0;
    const repeat = panel ? Math.max(1,Math.round(width/panel))*panel : width*tileH/h;
    const m = mat((ax+bx)/2, y+h, (az+bz)/2, 0, Math.atan2(e.nx,e.nz));
    if (tex === 'belurRail') return rail(m,width,h);
    band(tex).add(kit.strip(width,h), m, SOAP, [repeat,tileH]);
  }
  // Double columns on the upper rail (1919, pp. 3–4). The turned
  // profile is designed. Each pair follows the texture's panel spacing.
  const pairs = [];
  function rail(m, width, height) {
    const n = Math.max(1, Math.round(width / .4));
    const pitch = width / n;
    for (let i=0; i<n; i++) {
      const x = (i+.09)*pitch - width/2;
      pairs.push(m.clone().multiply(mat(x,0,0,0,0,0,pitch/.4,height/.4,1)));
    }
    band('belurRail').add(kit.strip(width,height),m,SOAP,[n*.4,.4]);
  }
  let y = J;
  for (const [h, kind, tex] of RAIL_BANDS) {
    for (const e of hallEdges) {
      const depth = kind === 'figures' ? .4 : .55;
      course(e, y, y+h, depth, kind === 'figures' ? SOAP : SOAP_DARK);
      frieze(e, y, h, depth, tex);
    }
    y += h;
  }
  const railTop = J + RAIL_H;

  // Round the exposed star points with a fillet, a recessed neck and a
  // second weathering course. Butt joints stop short of the mitred corners.
  const reliefs=[],niches=[];
  for(const e of sanctumEdges){
    for(const [lo,hi,d,c] of [
      [0,.062,.455,SOAP],[.062,.425,.377,'#9a9a92'],[.425,.46,.421,SOAP_DARK],
      [.46,.498,.47,SOAP],[.498,.534,.445,SOAP_DARK],[.534,.591,.365,SOAP],
      [.591,.615,.383,'#888a84'],[.615,.651,.418,SOAP],
      [.651,1.195,.302,'#9a9b96'],[1.195,1.227,.384,SOAP_DARK],
      [1.227,1.267,.45,SOAP],[1.267,1.307,.398,SOAP_DARK],
      [1.307,1.37,.436,SOAP]
    ])course(e,J+lo,J+hi,d,c);
    const ry=Math.atan2(e.nx,e.nz);
    for(const [d,y,pitch,items] of [[.373,.068,.434,reliefs],[.305,.659,.397,niches]]){
      const [lo,hi]=limits(e,d,d+.095),count=Math.max(1,Math.round((hi-lo)/pitch));
      if(hi-lo<.18)continue;
      const step=(hi-lo)/count;
      for(let i=0;i<count;i++){
        const u=(lo+(i+.5)*step)/e.len;
        items.push(mat(e.ax+(e.bx-e.ax)*u+e.nx*d,J+y,e.az+(e.bz-e.az)*u+e.nz*d,
          0,ry,0,step/pitch,1,.93+.076*Math.sin(7*i+lo)));
        if(i>0&&i%3===0){
          const t=(lo+i*step)/e.len;
          sb.add(box(.011,.32,.013),mat(e.ax+(e.bx-e.ax)*t+e.nx*d,J+y+.18,
            e.az+(e.bz-e.az)*t+e.nz*d,0,ry),'#515452');
        }
      }
    }
  }
  // True relief in the lower registers. The recess runs between the legs
  // and under the trunk. Leave the existing narrative hall bands intact.
  const animal=kit.builder(),niche=kit.builder();
  function reliefPlate(builder,outline,z,depth,bevel,tint){
    const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel});
    builder.add(geo,mat(0,0,z),tint);
  }
  reliefPlate(animal,[[-.16,.038],[-.149,.119],[-.163,.194],[-.145,.257],
    [-.112,.285],[-.036,.29],[.044,.269],[.093,.287],[.138,.269],
    [.154,.222],[.153,.123],[.171,.087],[.184,.105],[.185,.066],[.149,.054],
    [.124,.092],[.11,.164],[.077,.148],[.074,.081],[.095,.037],[.036,.037],
    [.024,.13],[-.079,.116],[-.111,.073],[-.1,.037]],0,.044,.012,SOAP);
  for(const x of [-.061,.092])animal.add(kit.segment(x,.15,.021,x+.014,.024,.018,.031,.024,6),null,SOAP_DARK);
  reliefPlate(animal,[[.019,.251],[.058,.269],[.094,.241],[.071,.181],[.042,.174]],.049,.02,.01,SOAP);
  animal.add(kit.segment(.117,.181,.048,.19,.144,.041,.013,.002),null,SOAP);
  for(const [x,y,r] of [[-.046,.201,.041],[-.046,.199,.024]]){
    animal.add(kit.torus(r,.005,4,10),mat(x,y,.056),SOAP);
  }
  animal.add(kit.sphere(.009,6,4),mat(.124,.229,.057),'#565750');
  animal.add(kit.segment(-.158,.238,.021,-.189,.081,.02,.009,.006),null,SOAP_DARK);
  // Small anonymous standing reliefs, kept within narrow architectural bays.
  reliefPlate(niche,[[-.079,.039],[-.046,.137],[-.063,.2],[-.038,.27],
    [-.096,.297],[-.092,.328],[-.046,.367],[.04,.363],[.09,.281],
    [.061,.248],[.034,.279],[.052,.223],[.039,.155],[.073,.043],
    [.029,.047],[.007,.121],[-.014,.048]],0,.046,.01,SOAP);
  niche.add(kit.torus(.052,.009,4,10),mat(-.008,.347,.053,0,0,0,.73,1,1),SOAP);
  niche.add(kit.torus(.043,.008,4,10),mat(-.003,.22,.051,0,0,.28,1,.53,1),SOAP);
  niche.add(kit.sphere(1,8,6),mat(0,.406,.037,0,0,-.17,.042,.056,.052),SOAP);
  for(const d of [-1,1]){
    niche.add(kit.lathe([[.028,0],[.035,.056],[.019,.079],[.019,.373],
      [.026,.395],[.036,.42],[.032,.447]],6),mat(d*.153,0,.044),SOAP);
    niche.add(box(.396,.03,.113),mat(0,d<0?.015:.467,.048),SOAP_DARK);
  }
  niche.add(box(.255,.035,.135),mat(0,.504,.055),SOAP);
  // Soften the broad planes of the die, then raise the shallow carvings
  // out of the shadow of the cornice. No change to the ambient light.
  for(const [b,items] of [[animal,reliefs],[niche,niches]]){
    const relief=b.build(),{position,color,normal}=relief.attributes;
    for(let i=0;i<position.count;i++){
      const exposure=1+.82*THREE.MathUtils.smoothstep(position.getZ(i),.005,.068);
      color.setXYZ(i,color.getX(i)*exposure,color.getY(i)*exposure,color.getZ(i)*exposure);
      if(normal.getZ(i)>.99){
        const nx=position.getX(i)*1.47,ny=(position.getY(i)-.182)*2.1;
        const inv=1/Math.hypot(nx,ny,1);
        normal.setXYZ(i,nx*inv,ny*inv,inv);
      }
    }
    g.add(kit.instanced(relief,BM.soap,id,items));
  }

  // ---- screens, pillars and bracket figures ----
  // Twenty screens, each between two pillars; a bracket figure stands out
  // from each pillar's capital to carry the eave: forty in all.
  const pillarH = L.eaveY - railTop;
  const pb = kit.builder();
  // One continuous turned profile instead of intersecting capped
  // cylinders. The deep cuts under the capital remain visible from below.
  const profile=[
    [.24,0],[.24,.028],[.195,.036],[.225,.056],[.225,.075],[.163,.092],
    [.143,.273],[.205,.303],[.226,.314],[.226,.337],[.165,.35],
    [.254,.366],[.254,.382],[.177,.393],[.15,.435],[.234,.477],
    [.254,.485],[.254,.499],[.201,.51],[.254,.527],[.254,.55],
    [.178,.57],[.177,.596],[.235,.614],[.235,.631],[.14,.662],
    [.143,.701],[.22,.785],[.243,.796],[.243,.814],[.187,.827],
    [.239,.881],[.25,.899],[.203,.913],[.252,.932],[.252,.96]
  ];
  // Keep the turning continuous around its circumference. At the shoulder
  // of each cut an underside and a vertical face need independent normals.
  const turning=kit.lathe(profile.map(([r,t])=>[r,pillarH*t]),20).toNonIndexed();
  const p=turning.attributes.position, norm=turning.attributes.normal;
  turning.computeVertexNormals();
  for(let i=0;i<p.count;i++){
    const axial=norm.getY(i), radial=Math.sqrt(Math.max(0,1-axial*axial));
    const f=radial/Math.hypot(p.getX(i),p.getZ(i));
    norm.setXYZ(i,p.getX(i)*f,axial,p.getZ(i)*f);
  }
  pb.add(turning,null,SOAP);
  for(const [height,radius] of [[.114,.165],[.251,.15],[.583,.179],[.681,.142],[.842,.21]])
    pb.add(kit.torus(radius,.012,5,20),mat(0,pillarH*height,0,Math.PI/2),SOAP_DARK);
  pb.add(box(.54,pillarH*.043,.6),mat(0,pillarH*.98,0),SOAP_DARK);
  const pillarM = [];
  const bracketM = [];
  const bracketIds = [];
  const bays = [];
  const count = { north: 0, south: 0 };
  const tracery=new Map();
  let screens = 0;
  for (const [ax, az, bx, bz, n, side] of SCREEN_RUNS) {
    const { nx, nz, len } = normalOf(ax, az, bx, bz);
    const ry = Math.atan2(nx, nz);
    const span = len / n;
    // North runs are listed towards the east door, south runs away from it.

    const first = count[side];
    count[side] += n;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const mx = ax + (bx - ax) * t;
      const mz = az + (bz - az) * t;
      const w = span - .62;
      const number = first + (side === 'north' ? n - k : k + 1);
      const code=(side==='north'?'R':'L')+number;
      const M = mat(mx + nx * 0.21, railTop, mz + nz * 0.21, 0, ry, 0);
      addScreen(ctx, g, BM, M, code, w, pillarH, tracery);
      bays.push({ screen: code, positions: [code+'a',code+'b'] });
      screens++;
      for (const s of [-1, 1]) {
        const px = mx + ((bx - ax) / len) * s * (span / 2 - .31) + nx * 0.32;
        const pz = mz + ((bz - az) / len) * s * (span / 2 - .31) + nz * 0.32
          + (code==='L1' && s<0 ? .117 : 0);
        pillarM.push(mat(px, railTop, pz));
        bracketIds.push(code+(s<0?'a':'b'));
        const entrancePair=code==='L1';
        // The portal cornice projects 1.32 m from the wall. Bring the
        // carved faces past it, on successively projecting bearing stones.
        // Dimensions and joint positions are inferred for this model.
        const projection=entrancePair ? .696 : .2;
        if(entrancePair){
          const base=L.eaveY-1.08;
          for(const [w,lo,hi,reach,tint] of [
            [.34,-.319,-.23,.371,SOAP_DARK],
            [.403,-.23,-.184,.492,SOAP],
            [.363,-.184,-.141,.527,SOAP_DARK],
            [.435,-.141,-.085,.668,SOAP],
            [.411,-.085,-.028,.791,SOAP_DARK]
          ]){
            sb.add(box(w,hi-lo,reach),mat(px+nx*reach/2,base+(lo+hi)/2,pz+nz*reach/2,0,ry),tint);
          }
        }
        bracketM.push(mat(px+nx*projection,L.eaveY-1.08,pz+nz*projection,0,ry)
          .multiply(mat(0,0,0,.26,0,0,.6)));
      }
    }
  }
  // Geometry addresses only. The two losses recorded in 1919 cannot be
  // assigned to specific slots, nor backdated to the reconstruction date.
  g.userData.bays = bays;
  addTracery(ctx,g,BM,tracery);
  g.add(kit.instanced(pb.build(), BM.soap, id, pillarM));
  addSculptures(ctx,g,BM,bracketM,bracketIds,true);

  // Eighty large images on the walls beyond the parapet, standing apart,
  // shared out along the wall by length. The hall's western walls (between
  // the north and south doors and the sanctum) carry them too.
  const imageEdges = [...sanctumEdges, ...hallEdges.filter((e) => Math.max(e.ax, e.bx) < 1.0)].filter((e) => e.len > 1.0);
  const runs = imageEdges.map(e => {
    const [start,end] = limits(e,-.13,.34);
    return {e,start,length:end-start};
  });
  const total = runs.reduce((s, run) => s + run.length, 0);
  const IMAGES = 80;
  const imgM = [];
  const frame = kit.builder();
  let placed = 0;
  let acc = 0;
  for (const {e,start,length} of runs) {
    acc += length;
    const n = Math.max(0, Math.round((acc / total) * IMAGES) - placed);
    placed += n;
    const ry = Math.atan2(e.nx, e.nz);
    const yb = (isHall(e) ? railTop : J + 1.37) + 0.05;
    // A projecting upper zone to catch grazing light over the image niches.
    for(const [h,w] of [[5.1,.54],[5.3,.65],[5.52,.5],[6.86,.62],[7.14,.76]]) {
      course(e,h-.065,h+.065,w/2,SOAP,-w/2);
    }
    for (let k = 0; k < n; k++) {
      const t = (start + length * (k + .5) / n) / e.len;
      const x = e.ax + (e.bx - e.ax) * t + e.nx * 0.2;
      const z = e.az + (e.bz - e.az) * t + e.nz * 0.2;
      imgM.push(mat(x, yb + 0.1, z, 0, ry, 0, 0.82));
      // Keep canopies within their bay even on narrow star points.
      const scaleX = Math.min(1, (length/n-.02)/.84);
      const F = mat(x - e.nx * 0.1, yb, z - e.nz * 0.1, 0, ry, 0, scaleX, 1, 1);
      const put = (geo, m, c) => frame.add(geo, F.clone().multiply(m), c);
      for(const d of [-1,1]){
        put(kit.lathe([[.089,.095],[.089,.18],[.068,.213],[.078,.302],
          [.049,.344],[.054,1.233],[.078,1.331],[.074,1.374],[.055,1.405],
          [.089,1.459],[.096,1.547],[.103,1.569]],8),mat(d*.32,0,.12),SOAP);
        put(kit.cyl(.053,.067,.86,6),mat(d*.29,2.84,.12),SOAP_DARK);
      }
      for(let i=0;i<4;i++)put(box(.69-i*.09,.163,.4-i*.047),mat(0,2.16+i*.16,.06),SOAP);
      put(kit.sphere(.16,8,4),mat(0,2.88,.1),SOAP);
      put(box(.816,.043,.503),mat(0,.011,0),SOAP_DARK);
      put(box(.748,.075,.441),mat(0,.069,0),SOAP);
      put(box(.862,.058,.503),mat(0,1.538,0),SOAP_DARK);
      put(box(0.84, 0.12, 0.46), mat(0, 1.62, 0), SOAP);
      put(kit.squarePyramid(), mat(0, 1.68, 0, 0, 0, 0, 0.36, 0.4, 0.18), SOAP);
    }
  }
  addSculptures(ctx,g,BM,imgM,imgM.map((_,i)=>'W'+(i+1)),false);
  g.add(kit.mesh(frame.build(), BM.soap, id));
  g.userData.counts = { screens, brackets: bracketM.length, images: imgM.length };

  // ---- doors, steps and pavilions ----

  const pavilion=kit.builder(),placements=[];
  miniShrine(kit,pavilion,mat());
  for (const d of DOORS) {
    const ry = Math.atan2(d.dx, d.dz);
    addPortal(ctx,g,BM,mat(d.x,J,d.z,0,ry,0),d.name);
    // Five small niched shrine-fronts on the roof edge above the door (east:
    // Neill 1856; south: Plates I and III of 1919; north: assumed alike).
    for (let k = -2; k <= 2; k++) {
      placements.push(mat(d.x - d.dx * 0.6 + d.dz * k * 1.5, L.roofY, d.z - d.dz * 0.6 + d.dx * k * 1.5, 0, ry, 0, .77, k===0?.74:.64, .77));
    }
    // Steps from the court up to the platform.
    const nSteps = 5;
    const rise = J / nSteps;
    for (let k = 0; k < nSteps; k++) {
      const out = (k + 0.5) * 0.34;
      const h = J - (k + 1) * rise;
      if (h <= 0.01) continue;
      const px = d.dx ? d.stairAt + out : d.across;
      const pz = d.dz ? d.stairAt + d.dz * out : d.across;
      sb.add(box(d.dx ? 0.34 : 5.0, h, d.dx ? 5.0 : 0.34), mat(px, h / 2, pz), k % 2 ? SOAP : SOAP_DARK);
    }
    // "Two fine pavilions" on the platform at the head of the steps, "with
    // two more opposite to them at some distance on a lower level".
    for (const s of [-1, 1]) {
      // Seat the east pair on the broad shoulders of Plate II. The narrow
      // nose cannot support both full bases beside the five-metre stair.
      const ux = d.dx ? d.stairAt - 3.44 : d.across + s * 3.7;
      const uz = d.dz ? d.stairAt - d.dz * 1.5 : d.across + s * 5.85;
      placements.push(mat(ux, J, uz,0,ry));
      const lx = d.dx ? d.stairAt + 1.77 : d.across + s * 3.7;
      const lz = d.dz ? d.stairAt + d.dz * 3.0 : d.across + s * 3.7;
      placements.push(mat(lx, 0, lz,0,ry+Math.PI));
    }
  }
  // The three "car-like niches in two storeys" against the sanctum on the
  // north, west and south, each storey with its own railed parapet, and a
  // pavilion on the lower level opposite each (the 1919 description). One
  // niche shows in the photograph of about 1870.
  const S = L.sanctum;
  for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const x = S.cx + Math.cos(a) * (S.r + 0.9);
    const z = S.cz + Math.sin(a) * (S.r + 0.9);
    const ry = Math.atan2(Math.cos(a), Math.sin(a));
    const niche=mat(x,J,z,0,ry);
    // Each storey carries a railed parapet. Turn the rail round the
    // flanks as well as across the front (1919, description of Plate XVIII).
    for (const [w,depth,top,h] of [[2.8,2.4,.58,.36],[2.7,2.3,3.01,.33]]) {
      rail(niche.clone().multiply(mat(0,top,depth/2+.012)),w,h);
      for (const side of [-1,1])
        rail(niche.clone().multiply(mat(side*(w/2+.012),top,0,0,side*Math.PI/2)),depth,h);
    }
    for(const level of [0,2.55]){
      for(const d of [-1,1]){
        for(const u of [.69,1.04]){
          const k=level?.85:1;
          sb.add(kit.cyl(.085,.12,1.96,10),niche.clone().multiply(mat(d*u*k,1.51+level,1.1*k)),SOAP);
        }
      }
      for(let j=0;j<4;j++)sb.add(box((level?2.42:2.94)-j*.11,.087,(level?2.1:2.68)-j*.08),niche.clone().multiply(mat(0,level+2.39+j*.134,0)),j%2?SOAP_DARK:SOAP);
    }
    sb.add(box(2.8, 0.6, 2.4), mat(x, J + 0.3, z, 0, ry, 0), SOAP_DARK);
    sb.add(box(2.6, 1.9, 2.2), mat(x, J + 1.55, z, 0, ry, 0), SOAP);
    sb.add(box(3.0, 0.16, 2.6), mat(x, J + 2.58, z, 0, ry, 0), SOAP_DARK);
    sb.add(box(2.7, 0.36, 2.3), mat(x, J + 2.84, z, 0, ry, 0), SOAP);
    sb.add(box(2.2, 1.7, 1.8), mat(x, J + 3.87, z, 0, ry, 0), SOAP);
    sb.add(box(2.6, 0.16, 2.2), mat(x, J + 4.8, z, 0, ry, 0), SOAP_DARK);
    sb.add(box(2.3, 0.3, 1.9), mat(x, J + 5.03, z, 0, ry, 0), SOAP);
    sb.add(box(1.0, 1.4, 0.3), mat(x + Math.cos(a) * 1.05, J + 1.5, z + Math.sin(a) * 1.05, 0, ry, 0), '#3a3530');
    sb.add(box(0.8, 1.1, 0.3), mat(x + Math.cos(a) * 0.85, J + 3.8, z + Math.sin(a) * 0.85, 0, ry, 0), '#3a3530');
    placements.push(mat(S.cx + Math.cos(a) * (S.r + 10.6), 0, S.cz + Math.sin(a) * (S.r + 10.6), 0, ry+Math.PI, 0));
  }
  const columns = kit.builder();
  for (const x of [-.021,.021]) {
    columns.add(kit.lathe([[.02,-.38],[.02,-.347],[.012,-.333],[.013,-.175],
      [.018,-.154],[.013,-.13],[.02,-.102],[.02,-.078]],4),mat(x,0,0),SOAP);
  }
  g.add(kit.instanced(columns.build(),BM.soap,id,pairs));
  g.add(kit.instanced(pavilion.build(),BM.soap,id,placements));
  g.add(kit.mesh(sb.build(), BM.soap, id));
  for (const [name, b] of Object.entries(bandB)) g.add(kit.mesh(b.build(), BM[name], id));

  return g;
}

// ----------------------------------------------------------------- main tower
export function buildMainTower(ctx) {
  const { THREE, L } = ctx;
  const id = 'main-tower';
  const g = newGroup(THREE, id);
  const S = L.sanctum;
  const T = L.tower;
  addTower(ctx, g, id, { cx: S.cx, cz: S.cz, baseY: L.roofY, baseR: T.baseR, height: T.height, points: T.points, tiers: T.tiers, material: belurMats(ctx).stucco, light: STUCCO, dark: STUCCO_DARK });

  return g;
}
