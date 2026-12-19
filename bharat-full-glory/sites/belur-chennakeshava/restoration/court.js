// The court: floor, enclosure wall, tank, the other buildings (as plain
// masses), the gate tower and the lamp pillar. Each builder returns a
// THREE.Group whose meshes carry userData.elementId.

import {tankWater} from '../../../src/restoration/engine.js';
import { grade,BELUR } from '../../../src/restoration/ground.js';
import { WALL, TANK, edgesOf, offsetOutline, scaled } from './layout.js';
import { addTower } from './tower.js';
import { person } from '../../../src/restoration/figures.js';

// Tints over the shared stone and plaster textures (designed shades).
export const STONE = '#b9b3a6'; // grey granite of the wall and court (over the granite texture)
// The soapstone and plaster textures carry their own colour, so these are
// only light and shade over them.
export const SOAP = '#ffffff';
export const SOAP_DARK = '#d5d8d0';
export const STUCCO = '#ffffff';
export const STUCCO_DARK = '#e0d9c8';
export const GRANITE_DARK = '#a09a8e';

// Belur's own materials, made on first use: soapstone, plaster, the eight
// carved bands and the screens (textures in src/restoration/textures.js).
export function belurMats(ctx) {
  if (ctx.shared.belurMats) return ctx.shared.belurMats;
  const { THREE, mats } = ctx;
  const lib = mats.library;
  const make = (name, o = {}) => {
    const t = lib.get(name);
    const ns = o.normalScale ?? 1;
    delete o.normalScale;
    return new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(ns, ns),
      roughnessMap: t.ormMap, metalnessMap: t.ormMap, aoMap: t.ormMap, aoMapIntensity: 0.9,
      roughness: 1, metalness: 0, vertexColors: true, ...o,
    });
  };
  const decal = { polygonOffset: true, polygonOffsetFactor: -1, normalScale: 1.2, aoMapIntensity: 0.5 };
  const set = {
    soap: make('soapstone',{color:0xdce2e1,normalScale:.76,roughness:.92}),
    honed: make('soapstone',{color:0xd8dedb,normalScale:.42,roughness:.76}),
    carved: make('soapstone',{color:0xe2e4e1,normalScale:.26,roughness:.8}),
    stucco: make('stucco'),
    belurElephants: make('belurElephants', { ...decal }),
    belurBead: make('belurBead', { ...decal }),
    belurScroll: make('belurScroll', { ...decal }),
    belurNiches: make('belurNiches', { ...decal }),
    belurPilasters: make('belurPilasters', { ...decal }),
    belurEave: make('belurEave', { ...decal }),
    belurRail: make('belurRail', { ...decal }),
    screenStar: make('belurScreenStar', { normalScale: 1.5 }),
    screenLattice: make('belurScreenLattice', { normalScale: 1.5 }),
    screenScenes: make('belurScreenScenes', { normalScale: 1.4 }),
  };
  ctx.shared.belurMats = set;
  return set;
}

export function newGroup(THREE, id) {
  const g = new THREE.Group();
  g.name = id;
  g.userData.elementId = id;
  return g;
}

// Plan-outline geometry helpers: outlines are [[x, z], ...] in the site frame.
export function shapes(THREE) {
  const shapeOf = (pts, holes = []) => {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
    return s;
  };
  // A vertical prism over an outline from y0 to y1.
  const prism = (pts, y0, y1, holes) => {
    const g = new THREE.ExtrudeGeometry(shapeOf(pts, holes), { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  // A flat sheet over an outline at height y, facing up.
  const sheet = (pts, y, holes) => {
    const g = new THREE.ShapeGeometry(shapeOf(pts, holes));
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  };
  return { prism, sheet };
}

// ------------------------------------------------------------ court and wall
export function buildCourt(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'court-and-wall';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const { sheet, prism } = shapes(THREE);

  // Earth and paving share a boundary. Only the paving surrounds the tank.
  const far = [[-2000, -2000], [2000, -2000], [2000, 2000], [-2000, 2000]];
  const margin=[[-155,-120],[130,-120],[130,110],[-155,110]];
  const soil=kit.builder().add(sheet(far,0,[margin]),null,'#ffffff');
  ctx.shared.streetSurface = grade(THREE,sheet(margin,0,[WALL]),BELUR);
  soil.add(ctx.shared.streetSurface,null,'#ffffff','raw');
  g.add(kit.mesh(soil.build(),mats.earth,id));
  g.add(kit.mesh(kit.builder().add(sheet(WALL, 0, [TANK]), null, STONE).build(), mats.paving, id));

  // The outline starts and ends at the two jambs of the main gate.
  // Join each continuous course at the corners, leaving the gate open.
  const wb = kit.builder();
  const edges = edgesOf(WALL);
  for (const [width, lo, hi, color] of [
    [.9, 0, L.wallH-.04, STONE], [1.15, L.wallH-.04, L.wallH + .25, '#a59f93'],
  ]) {
    const outer = offsetOutline(edges, width / 2);
    const inner = offsetOutline(edges, -width / 2);
    wb.add(prism([...outer, ...inner.reverse()], lo, hi), null, color);
  }
  g.add(kit.mesh(wb.build(), mats.stone, id));
  return g;
}

// ---------------------------------------------------------------------- tank
export function buildTank(ctx) {
  const { THREE, kit, mats } = ctx;
  const id = 'tank';
  const g = newGroup(THREE, id);
  const { prism, sheet } = shapes(THREE);
  const c = [TANK.reduce((s, p) => s + p[0], 0) / TANK.length, TANK.reduce((s, p) => s + p[1], 0) / TANK.length];
  // Steps going down on all four sides: rings that narrow as they descend.
  const sb = kit.builder();
  const steps = 7;
  const depth = 3.6; // the scan's lowest points in the tank are about 3.8 m below the court
  for (let i = 0; i < steps; i++) {
    const outer = scaled(TANK, 1 - i * 0.075, c);
    const inner = scaled(TANK, 1 - (i + 1) * 0.075, c);
    const yTop = -(i * depth) / steps;
    sb.add(prism(outer, yTop - depth / steps, yTop, [inner]), null, STONE);
  }
  sb.add(sheet(scaled(TANK, 1 - steps * 0.075, c), -depth), null, '#8d887c');
  g.add(kit.mesh(sb.build(), mats.stone, id));
  // Water standing part of the way up the steps (level designed).
  // At -1.9 m the fourth riser meets the sheet at the inner
  // edge of its tread. Keep a millimetric overlap under the masonry.
  const plane=kit.builder().add(sheet(scaled(TANK,.701,c),-1.9),null,'#ffffff').build();
  g.add(kit.mesh(plane,tankWater(ctx,plane,0x395d52),id));
  return g;
}

// ------------------------------------------------------------ other buildings
// A turned stone pillar of height h standing at y = 0 (simplified).
function pillarGeo(kit, h, r = 0.22) {
  return kit.lathe([
    [r * 1.5, 0], [r * 1.5, 0.3], [r, 0.42], [r, h * 0.38], [r * 1.25, h * 0.44], [r * 0.85, h * 0.52],
    [r * 1.3, h * 0.64], [r * 0.8, h * 0.74], [r * 1.2, h * 0.86], [r * 1.6, h * 0.95], [r * 1.6, h],
  ], 8);
}

// An open pillared hall: plinth, a grid of pillars, a flat roof with a deep eave.
function openHall(kit, sb, pillars, b, plinth = 0.6) {
  const { mat, box } = kit;
  const w = b.x1 - b.x0;
  const d = b.z1 - b.z0;
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  // The Kalyana platform is a separate walkable element.
  if (!b.walkable) sb.add(box(w + 0.6, plinth, d + 0.6), mat(cx, plinth / 2, cz), SOAP_DARK);
  sb.add(box(w + 1.4, 0.2, d + 1.4), mat(cx, b.h - 0.32, cz), SOAP_DARK);
  sb.add(box(w + 0.4, 0.22, d + 0.4), mat(cx, b.h - 0.11, cz), SOAP);
  const ph = b.h - 0.42 - plinth;
  for (let i = 0; i < b.nx; i++) {
    for (let j = 0; j < b.nz; j++) {
      const x = b.x0 + 0.5 + (b.nx > 1 ? (i / (b.nx - 1)) * (w - 1.0) : (w - 1.0) / 2);
      const z = b.z0 + 0.5 + (b.nz > 1 ? (j / (b.nz - 1)) * (d - 1.0) : (d - 1.0) / 2);
      pillars.push({ m: mat(x, plinth, z, 0, 0, 0, 1, ph / 4, 1) });
    }
  }
}

export function buildOtherBuildings(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'other-buildings';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const sb = kit.builder();
  const gr = kit.builder();
  const BM = belurMats(ctx);
  const pillars = [];
  for (const b of L.buildings) {
    if (b.kind === 'hall') {
      openHall(kit, sb, pillars, b);
      continue;
    }
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const cx = (b.x0 + b.x1) / 2;
    const cz = (b.z0 + b.z1) / 2;
    const p = b.platform || 0;
    if (p) sb.add(box(w + 4, p, d + 4), mat(cx, p / 2, cz), SOAP_DARK); // its own platform
    sb.add(box(w + 0.5, 0.6, d + 0.5), mat(cx, p + 0.3, cz), SOAP_DARK); // plinth
    sb.add(box(w, b.h - 0.9 - p, d), mat(cx, p + 0.6 + (b.h - 0.9 - p) / 2, cz), SOAP);
    sb.add(box(w + 0.16, 0.5, d + 0.16), mat(cx, p + 1.5, cz), SOAP_DARK); // a moulded band
    sb.add(box(w + 1.1, 0.22, d + 1.1), mat(cx, b.h - 0.2, cz), SOAP_DARK); // eave
    sb.add(box(w + 0.2, 0.5, d + 0.2), mat(cx, b.h + 0.15, cz), SOAP); // parapet
    // Projecting feet, a shadow line and spaced engaged shafts break up
    // long flanks. Bay spacing is illustrative, not a measured shrine plan.
    for (const [y, projection, height, shade] of [
      [p+.15,.38,.18,SOAP], [p+.62,.28,.11,SOAP],
      [b.h-.59,.26,.17,SOAP_DARK], [b.h+.39,.21,.12,SOAP_DARK],
    ]) sb.add(box(w+2*projection,height,d+2*projection),mat(cx,y,cz),shade);
    for (const along of ['x','z']) {
      const span = along==='x' ? d : w;
      const bays = Math.max(1,Math.round((span-1)/3.4));
      for (const sign of [-1,1]) for (let i=0; i<=bays; i++) {
        const offset=(span-1)*(i/bays-.5);
        if (b.door===(sign>0?'+':'-')+along && Math.abs(offset)<1.55) continue;
        const x=cx+(along==='x'?sign*w/2:offset);
        const z=cz+(along==='x'?offset:sign*d/2);
        const high=b.h-.64, low=p+1.72;
        sb.add(box(.34,high-low,.34),mat(x,(high+low)/2,z),SOAP_DARK);
        sb.add(box(.53,.19,.53),mat(x,high-.1,z),SOAP);
      }
    }
    // Doorway and a two-pillared porch on the side the plan shows the entrance.
    const alongX = b.door[1] === 'x';
    const sgn = b.door[0] === '+' ? 1 : -1;
    const fx = alongX ? cx + sgn * (w / 2) : cx;
    const fz = alongX ? cz : cz + sgn * (d / 2);
    const ox = alongX ? sgn : 0;
    const oz = alongX ? 0 : sgn;
    sb.add(box(alongX ? 0.3 : 1.6, 2.4, alongX ? 1.6 : 0.3), mat(fx + ox * 0.05, p + 0.6 + 1.2, fz + oz * 0.05), '#2a2622');
    sb.add(box(alongX ? 2.6 : 4.4, 0.4 + p, alongX ? 4.4 : 2.6), mat(fx + ox * 1.3, (0.4 + p) / 2, fz + oz * 1.3), SOAP_DARK);
    const trim=(u,v,q,width,height,depth,shade)=>sb.add(
      box(alongX?depth:width,height,alongX?width:depth),
      mat(fx+ox*q+oz*u,v,fz+oz*q+ox*u),shade);
    for(const side of [-1,1]) {
      trim(side*.94,p+1.78,.14,.23,2.4,.26,SOAP);
      trim(side*1.13,p+1.78,.1,.1,2.4,.17,SOAP_DARK);
    }
    trim(0,p+3.04,.14,2.52,.15,.33,SOAP);
    const count=Math.ceil((p+.4)/.2);
    for(let i=1;i<count;i++) {
      const height=(p+.4)*(count-i)/count;
      trim(0,height/2,2.6+.32*(i-.5),2.34,height,.32,i%2?SOAP:SOAP_DARK);
    }
    // Stop a low shrine's porch below the projecting eave.
    const porchTop = Math.min(p + 3.51, b.h - .35);
    for (const s of [-1, 1]) pillars.push({ m: mat(fx + ox * 2.3 + oz * s * 1.8, p + 0.4, fz + oz * 2.3 + ox * s * 1.8, 0, 0, 0, 1, (porchTop - .22 - p - .4) / 4, 1) });
    sb.add(box(alongX ? 3.0 : 4.8, 0.22, alongX ? 4.8 : 3.0), mat(fx + ox * 1.3, porchTop - .11, fz + oz * 1.3), SOAP_DARK);
  }

  // The Elephant's Gate: a second gateway in the east wall, without a tower.
  const EG = L.elephantGate;
  const pier = (EG.w - EG.passW) / 2;
  for (const s of [-1, 1]) gr.add(box(EG.d, EG.h, pier), mat(EG.cx, EG.h / 2, EG.cz + s * (EG.passW / 2 + pier / 2)), STONE);
  gr.add(box(EG.d, EG.h - EG.passH, EG.passW), mat(EG.cx, (EG.h + EG.passH) / 2, EG.cz), STONE);
  gr.add(box(EG.d + 0.6, 0.35, EG.w + 0.6), mat(EG.cx, EG.h + 0.17, EG.cz), '#a59f93');

  // The tall four-pillared pavilion south of the south entrance.
  const SP = L.swingPavilion;
  sb.add(box(SP.size + 1.2, 0.5, SP.size + 1.2), mat(SP.x, 0.25, SP.z), SOAP_DARK);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pillars.push({ m: mat(SP.x + sx * SP.size / 2, 0.5, SP.z + sz * SP.size / 2, 0, 0, 0, 1.25, (SP.h - 1.3) / 4, 1.25) });
  sb.add(box(SP.size + 1.6, 0.3, SP.size + 1.6), mat(SP.x, SP.h - 0.65, SP.z), SOAP_DARK);
  sb.add(box(SP.size + 0.9, 0.5, SP.size + 0.9), mat(SP.x, SP.h - 0.25, SP.z), SOAP);

  g.add(kit.mesh(sb.build(), BM.soap, id));
  g.add(kit.mesh(gr.build(), mats.stone, id));
  const pg = kit.builder().add(pillarGeo(kit, 4), null, SOAP).build();
  g.add(kit.instanced(pg, BM.soap, id, pillars.map((p) => p.m)));

  // The Somanayaki sanctum's tower, standing today: the small twin of the lost one.
  const ST = L.somanayakiTower;
  const base = kit.builder();
  base.add(box(ST.r * 2.3, ST.baseY - .2, ST.r * 2.3), mat(ST.cx, (ST.baseY - .2) / 2, ST.cz), SOAP);
  base.add(box(ST.r * 2.5, 0.2, ST.r * 2.5), mat(ST.cx, ST.baseY - 0.1, ST.cz), SOAP_DARK);
  g.add(kit.mesh(base.build(), BM.soap, id));
  addTower(ctx, g, id, { cx: ST.cx, cz: ST.cz, baseY: ST.baseY, baseR: ST.r, height: ST.height, points: 12, tiers: 8, material: BM.stucco, light: STUCCO, dark: STUCCO_DARK });
  return g;
}

// ----------------------------------------------------------------- front hall
// The cross-shaped pillared hall that stood between the gate and the east
// steps: on the 1919 plan as "Naganaikan Mantapam", said in the text to have
// been there before 1667, and gone today (the scan shows open paving).
export function buildFrontHall(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'front-hall';
  const g = newGroup(THREE, id);
  const sb = kit.builder();
  const pillars = [];
  const F = L.frontHall;
  // One cross-shaped surface per course. The central bay belongs to
  // the axial arm, so only the outer ranks of the side arms need posts.
  const { prism } = shapes(THREE);
  const plinth = .6;
  for (const [overhang, lo, hi, shade] of [
    [.33,0,.12,SOAP_DARK], [.28,.12,.18,SOAP], [.21,.18,.41,'#b2aea6'],
    [.26,.41,.46,SOAP_DARK], [.3,.46,plinth-.009,SOAP_DARK],
    [.13,F.h-.51,F.h-.42,'#a29b8c'], [.36,F.h-.42,F.h-.34,SOAP_DARK],
    [.54,F.h-.34,F.h-.26,SOAP], [.7,F.h-.26,F.h-.13,SOAP_DARK],
    [.58,F.h-.13,F.h-.10,'#9a9487'], [.42,F.h-.10,F.h-.012,SOAP_DARK],
  ]) {
    const x = F.lenX / 2 + overhang, z = F.lenZ / 2 + overhang;
    const a = F.armX / 2 + overhang, b = F.armZ / 2 + overhang;
    const outline = [[-x,-b],[-a,-b],[-a,-z],[a,-z],[a,-b],[x,-b],
      [x,b],[a,b],[a,z],[-a,z],[-a,b],[-x,b]];
    sb.add(prism(outline, lo, hi), kit.mat(F.cx, 0, F.cz), shade);
  }
  // Bed separate covers on the roof and paving on the plinth. Keep the
  // walking plane at its surveyed-model elevation. Stagger alternate courses.
  for(const [height,lip,nx,nz] of [[plinth,.3,14,8],[F.h,.42,10,5]]){
    const end=F.lenX/2+lip, wing=F.armX/2+lip;
    const center=F.armZ/2+lip, edge=F.lenZ/2+lip;
    const pitch=2*end/nx;
    for(const [lo,hi,w,rows] of [[-center,center,end,nz],[-edge,-center,wing,4],[center,edge,wing,4]]){
      const step=(hi-lo)/rows;
      for(let j=0;j<rows;j++){
        const count=Math.round(2*w/pitch), seam=2*w/count;
        for(let k=0;k<count+j%2;k++){
          const a=Math.max(-w,-w+seam*(k-j%2*.5));
          const b=Math.min(w,-w+seam*(k+1-j%2*.5));
          sb.add(kit.box(b-a-.011,.027,step-.011),
            kit.mat(F.cx+(a+b)/2,height-.0135,F.cz+lo+(j+.5)*step),
            ['#e1dfd9','#f7f6f1','#ece7de','#edeeed'][(j*5+k*7+j*k)%4]);
        }
      }
    }
  }
  // At both ends use the bay aligned with the east gate, not the
  // geometric centre of the cross where a row of columns stands.
  for(const side of [-1,1]) for(let i=1;i<=3;i++) {
    const height=plinth*(1-i/4);
    const x=F.cx+side*(F.lenX/2+.3+.36*(i-.5));
    sb.add(kit.box(.36,height,2.54),kit.mat(x,height/2,L.gate.cz),i%2?SOAP:SOAP_DARK);
  }
  // A trabeated hall. The secondary beams end against the main beams,
  // and a transfer beam carries the roof where the wings change spacing.
  const {box,mat,lathe}=kit;
  const dx=(F.lenX-1)/6, dz=(F.armZ-1)/2;
  const wx=(F.armX-1)/3, wz=(F.lenZ-1)/2;
  const bearing=F.h-.85;
  function post(x,z) {
    pillars.push({m:mat(F.cx+x,plinth,F.cz+z)});
  }
  const beams=kit.builder();
  function beam(x,z,w,d) {
    beams.add(box(w,.265,d),mat(F.cx+x,bearing+.2075,F.cz+z),SOAP_DARK);
    beams.add(box(w,.069,d),mat(F.cx+x,bearing+.038,F.cz+z),SOAP);
  }
  for(let j=-1;j<=1;j++){
    beam(0,j*dz,F.lenX,.46);
    for(let i=-3;i<=3;i++) {
      post(i*dx,j*dz);
      if(j<1)beam(i*dx,(j+.5)*dz,.38,dz-.46);
    }
  }
  for(const side of [-1,1]){
    for(const z of [.6*wz,wz]){
      beam(0,side*z,F.armX,.46);
      const prev=z===wz?.6*wz:dz;
      for(let i=0;i<4;i++){
        const x=(i-1.5)*wx;
        post(x,side*z);
        beam(x,side*(z+prev)/2,.38,z-prev-.46);
      }
    }
  }
  const BM = belurMats(ctx);
  g.add(kit.mesh(sb.build(), BM.soap, id));

  // Naganaikan Mantapam is lost. The square dies, partly faceted
  // transition and quiet annular turning are an interpretation. The main
  // temple has much taller, more complicated, fully turned outer pillars.
  const tops=kit.builder(), coffers=[];
  const ceiling=F.h-.51;
  for(let i=-3;i<3;i++)for(let j=-1;j<=0;j++){
    const x=F.cx+(i+.5)*dx,z=F.cz+(j+.5)*dz;
    coffers.push(mat(x,ceiling,z,0,0,0,(dx-.38)/3.2,1,(dz-.46)/3.2));
  }
  // Recess the central field by stepping back towards the slab. Corners
  // turn from square to octagonal, leaving a pendant on the centre axis.
  for(const [side,drop,depth,w,yaw,c] of [
    [3.18,.124,.123,.112,0,SOAP_DARK],[2.965,.148,.058,.064,0,SOAP],
    [2.84,.093,.093,.12,0,SOAP_DARK],[2.59,.058,.054,.11,0,SOAP],
    [1.858,.096,.093,.102,Math.PI/4,SOAP_DARK],
    [1.664,.072,.072,.073,Math.PI/4,SOAP]
  ]){
    for(let k=0;k<4;k++)tops.add(box(side-w,depth,w),
      mat(0,0,0,0,yaw+k*Math.PI/2).multiply(mat(w/2,depth/2-drop,(side-w)/2)),c);
  }
  tops.add(lathe([[0,-.25],[.084,-.21],[.138,-.158],[.14,-.136],[.116,-.122],
    [.166,-.119],[.21,-.095],[.242,-.093],[.253,-.072],[.446,-.027],
    [.553,-.042],[.568,-.072],[.596,-.072],[.61,-.043],[.669,-.043],[.68,.006]],32),null,SOAP);
  for(let i=0;i<16;i++){
    const petal=new THREE.PlaneGeometry(1,1,4,7),p=petal.attributes.position;
    for(let k=0;k<p.count;k++){
      const t=Math.floor(k/5)/7,u=k%5/2-1;
      p.setXYZ(k,u*.094*Math.sin(Math.PI*t)**.73,-.086+.028*t-
        (.03+.06*(1-Math.abs(u)))*Math.sin(t*Math.PI),.143+.405*t);
    }
    petal.computeVertexNormals();
    tops.add(petal,mat(0,0,0,0,i*Math.PI/8),SOAP);
  }
  const soffit=kit.instanced(tops.build(),BM.soap,id,coffers);
  soffit.userData.overhead=true;
  g.add(soffit);
  const frame=kit.mesh(beams.build(),BM.soap,id);
  frame.userData.overhead=true;
  g.add(frame);
  const pb=kit.builder(), top=bearing-plinth;
  for(const [w,a,b,tint] of [
    [.86,0,.1,SOAP_DARK],[.802,.1,.143,SOAP],[.76,.143,.165,'#8d918c'],
    [.725,.165,.218,SOAP],[.665,.218,.27,SOAP_DARK],
    [.60,.27,.87,SOAP],[.652,.87,.918,SOAP_DARK],
    [.61,.918,.949,'#999c98'],[.691,.949,1,SOAP],
    [.647,1,1.072,SOAP_DARK],[.68,top-.46,top-.389,SOAP],
    [.723,top-.389,top-.348,SOAP_DARK],[.78,top-.348,top-.29,SOAP]
  ])pb.add(box(w,b-a,w),mat(0,(a+b)/2,0),tint);
  for(let k=0;k<4;k++){
    const side=mat(0,0,0,0,k*Math.PI/2);
    for(const d of [-1,1]){
      pb.add(box(.038,.572,.032),side.clone().multiply(mat(.247*d,.57,.302)),SOAP_DARK);
      pb.add(box(.463,.038,.039),side.clone().multiply(mat(0,.57+.247*d,.302)),SOAP);
    }
    // Curved stone brackets, shouldered into the bearing block above
    // the bell. Ends are rebated beneath each architrave.
    const section=new THREE.Shape([[-.18,0],[.29,0],[.366,.038],[.404,.096],
      [.509,.154],[.613,.179],[.652,.166],[.723,.194],[.77,.255],
      [.817,.255],[.817,.29],[-.18,.29]].map(([x,y])=>new THREE.Vector2(x,y)));
    const block=new THREE.ExtrudeGeometry(section,{depth:.352,bevelSegments:1,
      bevelThickness:.014,bevelSize:.014});
    pb.add(block,side.clone().multiply(mat(0,top-.29,-.176)),SOAP);
  }
  const stem=lathe([[.32,1.067],[.316,1.124],[.264,1.169],[.243,1.219],
    [.243,1.28],[.222,1.318],[.227,1.765],[.25,1.829],[.255,1.871]],12).toNonIndexed();
  stem.computeVertexNormals();pb.add(stem,null,SOAP);
  const turned=kit.builder();
  const profile=[[.245,1.866],[.272,1.872],[.273,1.893],[.26,1.9],
    [.262,1.933],[.208,1.945],[.207,1.964],[.256,1.976],[.263,1.997],
    [.26,2.023],[.242,2.037],[.221,2.124],[.211,2.217],[.229,2.224],
    [.232,2.247],[.201,2.258],[.201,2.288],[.239,2.307],[.276,2.352],
    [.306,2.421],[.325,2.466],[.326,2.487],[.349,2.493],[.348,2.53],
    [.263,2.541],[.246,2.567],[.254,2.591],[.295,2.612],
    [.32,2.624],[.331,2.649],[.328,top-.46]];
  turned.add(lathe(profile,32),null,SOAP);
  const positions=pillars.map(p=>p.m);
  g.add(kit.instanced(pb.build(),BM.soap,id,positions));
  g.add(kit.instanced(turned.build(),BM.honed,id,positions));
  return g;
}

// ---------------------------------------------------------------- gate tower
export function buildGateTower(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'gate-tower';
  const g = newGroup(THREE, id);
  const { mat, box, cyl } = kit;
  const G = L.gate;
  const M = mat(G.cx, 0, G.cz);
  const at = (m) => M.clone().multiply(m);

  // Stone base in two piers with the passage between, and a lintel course over it.
  const sb = kit.builder();
  const pierW = (G.w - G.passW) / 2;
  for (const s of [-1, 1]) {
    // Alternate through stones and half bond in the granite gate piers.
    // The heart remains solid. An inset backer darkens the open beds.
    const center=s*(G.passW+pierW)/2;
    sb.add(box(G.d-.15,G.baseH-.012,pierW-.15),at(mat(0,G.baseH/2,center)),GRANITE_DARK);
    for(let j=0;j<13;j++){
      const dh=G.baseH/13, count=j%2?4:3;
      const block=(x,z,w,d,k)=>{
        const c=['#9f998b','#b7af9e','#938e84','#b3a996'][(k+j*3+4)%4];
        sb.add(box(w-.012,dh-.011,d-.012),at(mat(x,(j+.5)*dh,z)),c);
      };
      for(const sign of [-1,1]){
        const depth=.34+.17*(j%2);
        for(let k=0;k<count;k++)
          block(sign*(G.d-depth)/2,center+(k+.5-count/2)*pierW/count,depth,pierW/count,k);
        const m=6+j%2, step=(G.d-2*depth)/m;
        for(let k=0;k<m;k++)
          block((k+.5-m/2)*step,center+sign*(pierW-.27)/2,step,.27,k);
      }
    }
    sb.add(box(G.d + 0.5, 0.5, pierW + 0.25), at(mat(0, 0.25, s * (G.passW / 2 + pierW / 2 + 0.1))), '#a59f93');
    // Door jambs standing a little into the passage.
    sb.add(box(0.5, G.passH, 0.3), at(mat(-G.d / 2 + 0.6, G.passH / 2, s * (G.passW / 2 - 0.15))), '#8f897d');
    sb.add(box(0.5, G.passH, 0.3), at(mat(G.d / 2 - 0.6, G.passH / 2, s * (G.passW / 2 - 0.15))), '#8f897d');
  }
  // Carried lintels above the passage, shouldered pilasters at both portals.
  for(const face of [-1,1]) {
    const frame=(depth,w,h,y,z,tint)=>sb.add(box(depth,h,w),
      at(mat(face*(G.d/2+depth*.43),y,z)),tint);
    for(const side of [-1,1]) for(const offset of [.46,pierW-.55]) {
      const z=side*(G.passW/2+offset);
      frame(.34,.59,G.passH-.68,G.passH/2,z,STONE);
      frame(.52,.83,.76,.38,z,GRANITE_DARK);
      frame(.52,.81,.3,G.passH-.37,z,GRANITE_DARK);
      frame(.65,1,.23,G.passH-.115,z,STONE);
    }
    // Raised torus and square fillet around the foot of each pier.
    for(const s of [-1,1]){
      const z=s*(G.passW+pierW)/2;
      for(const [v,w,d] of [[.64,.22,.44],[.83,.12,.51],[.96,.09,.32],[4.14,.18,.49],[4.31,.105,.57]])
        frame(d,pierW+.06,w,v,z,STONE);
      for(const off of [.46,pierW-.55]){
        const p=s*(G.passW/2+off);
        for(const [v,w,d] of [[1.09,.12,.48],[1.24,.1,.39],[3.54,.094,.42],[3.72,.16,.48]])
          frame(d,.68,w,v,p,GRANITE_DARK);
        const wedge=box(.99,.37,.58),q=wedge.attributes.position;
        for(let i=0;i<q.count;i++)if(q.getY(i)<0)q.setX(i,q.getX(i)*.52);
        wedge.computeVertexNormals();
        sb.add(wedge,at(mat(face*(G.d/2+.445),4.39,p)),STONE);
      }
    }
    frame(.47,G.w-.16,.32,G.passH+.16,0,GRANITE_DARK);
    frame(.58,G.passW+2.3,.21,G.passH+.425,0,STONE);
    frame(.51,G.w+.12,.17,G.baseH-.1,0,GRANITE_DARK);
  }
  sb.add(box(G.d, G.baseH - G.passH, G.passW), at(mat(0, (G.baseH + G.passH) / 2, 0)), STONE);
  sb.add(box(G.d + 0.7, 0.4, G.w + 0.7), at(mat(0, G.baseH + 0.2, 0)), '#a59f93');
  g.add(kit.mesh(sb.build(), mats.stone, id));

  // Seven storeys of brick and plaster, each smaller than the one below,
  // with a cornice, a row of niches on the long faces and a small pavilion
  // at each corner (the usual form; the count of seven is from the 1397 record).
  const pb = kit.builder();
  // Repeated architraves down the shaded passage and weathered plinths.
  for(const x of [-3.9,-2.1,0,2.1,3.9]){
    pb.add(box(.36,.26,G.passW),at(mat(x,G.passH-.12,0)),STUCCO_DARK);
    for(const d of [-1,1])pb.add(box(.28,G.passH-.25,.24),at(mat(x,(G.passH-.25)/2,d*(G.passW/2-.07))),STUCCO_DARK);
  }
  const storeys = 7;
  const nicheM = []; // where a plaster figure stands in a niche
  const roofH = 2.6;
  const finialH = 1.3;
  const stackH = G.topY - G.baseH - 0.4 - roofH - finialH;
  const weights = Array.from({ length: storeys }, (_, i) => 1 - i * 0.07);
  const wsum = weights.reduce((a, b) => a + b, 0);
  let y = G.baseH + 0.4;
  let top = null;
  for (let i = 0; i < storeys; i++) {
    const h = (stackH * weights[i]) / wsum;
    const t = i / (storeys - 1);
    const w = (G.w - 0.9) * (1 - 0.52 * t);
    const d = (G.d - 0.9) * (1 - 0.56 * t);
    // Stepped bays in plan, with broader end pavilions and a projecting
    // centre. Tripe c.1855 constrains massing, not the moulding sections.
    pb.add(box(d, h * 0.82, w), at(mat(0, y + h * 0.41, 0)), i % 2 ? STUCCO : STUCCO_DARK);
    for(const end of [-1,1]){
      const zz=end*(w/2-.08);
      for(const dx of [-.32,0,.32]){
        const x=d*dx;
        pb.add(box(d*.224,h*.74,.38),at(mat(x,y+.39*h,zz)),STUCCO);
        pb.add(box(d*.133,h*.45,.14),at(mat(x,y+.36*h,zz+end*.25)),STUCCO_DARK);
        pb.add(box(d*.26,h*.076,.57),at(mat(x,y+.66*h,zz)),STUCCO);
      }
    }
    for(const [offset,thick,depth] of [[.12,.05,.74],[.18,.055,.91],[.81,.04,.69],[.865,.057,1.08]])
      pb.add(box(d+depth,h*thick,w+depth),at(mat(0,y+offset*h,0)),STUCCO);
    for(const side of [-1,1]){
      for(let k=-7;k<=7;k++)pb.add(box(.34,.13,.19),at(mat(side*(d/2+.25),y+.774*h,k*w/15)),STUCCO_DARK);
    }
    pb.add(box(d + 0.55, h * 0.18, w + 0.55), at(mat(0, y + h * 0.91, 0)), STUCCO);
    for(const dh of [.055,.68,.765,.96])pb.add(box(d+.34,.075,w+.36),at(mat(0,y+h*dh,0)),STUCCO);
    const n = Math.max(3, 7 - Math.floor(i / 2));
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * (w / (n + 0.4));
      for (const s of [-1, 1]) {
        pb.add(box(0.22, h * 0.6, w / (n + 0.4) * 0.55), at(mat(s * (d / 2 + 0.1), y + h * 0.36, z)), STUCCO);
        pb.add(box(0.1, h * 0.42, w / (n + 0.4) * 0.3), at(mat(s * (d / 2 + 0.23), y + h * 0.3, z)), '#6a6154');
        const bay=w/(n+.4);
        pb.add(box(.53,.095,bay*.69),at(mat(s*(d/2+.21),y+h*.1-.0475,z)),STUCCO_DARK);
        pb.add(box(.46,.11,bay*.72),at(mat(s*(d/2+.19),y+h*.66,z)),STUCCO);
        // Projecting hoods and recessed reveals break the otherwise flat
        // tier lines. Tripe supplies the silhouette, not individual details.
        for(const edge of [-1,1]){
          pb.add(box(.23,.51*h,.09*bay),at(mat(s*(d/2+.24),y+.37*h,z+edge*.219*bay)),STUCCO_DARK);
        }
        const hood=kit.squareFrustum(1.76,false);
        pb.add(hood,at(mat(s*(d/2+.27),y+.73*h,z,0,0,0,.142,.14*h,bay*.186)),STUCCO_DARK);
        pb.add(kit.sphere(1,8,4),at(mat(s*(d/2+.22),y+.79*h,z,0,0,0,.214,.116*h,bay*.186)),STUCCO);
        const emphatic=k===0 || k===n-1 || Math.abs(z)<bay*.51;
        if(emphatic){
          // Curved pavilion hoods, rolled eaves and a central flower disc.
          pb.add(cyl(1,1,1,12),at(mat(s*(d/2+.3),y+.69*h,z,0,0,Math.PI/2,.155*h,.84,bay*.318)),STUCCO_DARK);
          pb.add(cyl(.125*h,.125*h,.11,12),at(mat(s*(d/2+.74),y+.69*h,z,0,0,Math.PI/2)),STUCCO);
          pb.add(kit.torus(.087*h,.023*h,4,12),at(mat(s*(d/2+.79),y+.69*h,z,0,Math.PI/2)),STUCCO_DARK);
          pb.add(box(.96,.083,bay*.79),at(mat(s*(d/2+.35),y+.66*h,z)),STUCCO);
          for(const e of [-1,1]){
            pb.add(cyl(.064,.085,.417*h,7),at(mat(s*(d/2+.495),y+.424*h,z+e*bay*.303)),STUCCO);
            for(const v of [.246,.599])pb.add(box(.22,.068*h,.216),at(mat(s*(d/2+.495),y+v*h,z+e*bay*.303)),STUCCO_DARK);
          }
        }
        const fs = Math.min((h * 0.4) / 1.6, 0.62);
        nicheM.push(at(mat(s * (d / 2 + 0.3), y + h * 0.1, z, 0, s * Math.PI / 2, 0, fs)));
      }
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const edge=at(mat(sx*(d/2-.1),y+h*1.18,sz*(w/2-.1)));
        pb.add(box(.96,.09,.96),edge,STUCCO_DARK);
        pb.add(box(.88,.08,.88),edge.clone().multiply(mat(0,.1,0)),STUCCO);
        pb.add(box(0.7, h * 0.5, 0.7), at(mat(sx * (d / 2 - 0.1), y + h * 0.25 + h * 0.82, sz * (w / 2 - 0.1))), STUCCO);
        pb.add(kit.squarePyramid(), at(mat(sx * (d / 2 - 0.1), y + h * 1.32, sz * (w / 2 - 0.1), 0, 0, 0, 0.42, 0.45, 0.42)), STUCCO_DARK);
      }
    }
    y += h;
    top = { w, d };
  }
  // Barrel roof along the long side, with horseshoe ends.
  // (A full cylinder laid along the long side; its lower half sits inside the top storey.)
  pb.add(cyl(1, 1, 1, 16), at(mat(0, y, 0, Math.PI / 2, 0, 0, top.d / 2 + 0.2, top.w + 0.4, roofH)), STUCCO);
  for (const s of [-1, 1]) {
    pb.add(cyl(1, 1, 0.16, 16), at(mat(0, y, s * (top.w / 2 + 0.26), Math.PI / 2, 0, 0, top.d / 2 + 0.55, 1, roofH + 0.3)), STUCCO_DARK);
    pb.add(cyl(1, 1, 0.2, 16), at(mat(0, y + 0.2, s * (top.w / 2 + 0.3), Math.PI / 2, 0, 0, top.d / 2 - 0.5, 1, roofH - 0.9)), '#b3a88f');
  }
  for(let k=-4;k<=4;k++){
    // Transverse torus ribs follow the curvature of the barrel.
    pb.add(kit.torus(1,.037,5,24),at(mat(0,y,k*top.w/9,0,0,0,top.d/2+.24,roofH+.04,1.4)),STUCCO_DARK);
  }
  g.add(kit.mesh(pb.build(), belurMats(ctx).stucco, id));
  // A plaster figure in every niche: Tripe's photograph of about 1855 shows
  // the tower covered with figures. One generic figure stands in for them.
  const nf0 = person(kit, { garment: 'dhoti', bareTorso: true, arms: ['forward', 'down'], jewels: 'plain', lite: true });
  const nfb = kit.builder();
  for (const part of [nf0.skin, nf0.garment]) nfb.add(part, null, '#cfc3a8');
  g.add(kit.instanced(nfb.build(), mats.paint, id, nicheM));
  // A row of gilt finials along the ridge (Belur 8: "a golden kalasa" on its summit).
  const gb = kit.builder();
  const nf = 5;
  for (let k = 0; k < nf; k++) {
    const z = (k - (nf - 1) / 2) * ((top.w + 0.2) / nf);
    gb.add(kit.lathe([[0.16, 0], [0.26, 0.2], [0.3, 0.42], [0.14, 0.62], [0.2, 0.74], [0.06, 0.92], [0, finialH]], 8), at(mat(0, y + roofH - 0.05, z)));
  }
  g.add(kit.mesh(gb.build(), mats.gold, id));
  // Timber door leaves standing open in the passage (designed).
  const tb = kit.builder();
  for (const side of [-1,1]) {
    const x=-G.d/2+1.69, height=G.passH-.34;
    const z=side*(G.passW/2-.37);
    for(let k=-2;k<=2;k++) tb.add(box(.374,height,.14),
      at(mat(x+k*.38,height/2,z)), k%2?'#d7b397':'#f1d6b0');
    for(const t of [.09,.34,.66,.91]) tb.add(box(1.92,.16,.08),
      at(mat(x,height*t,z-side*.105)),'#ac8767');
  }
  g.add(kit.mesh(tb.build(), mats.timber, id));
  return g;
}

// --------------------------------------------------------------- lamp pillar
export function buildLampPillar(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'lamp-pillar';
  const g = newGroup(THREE, id);
  const { mat, box, cyl } = kit;
  const P = L.lampPillar;
  const sb = kit.builder();
  // Round stepped platform, a square pedestal, and one tall shaft.
  sb.add(cyl(P.platformR, P.platformR + 0.15, 0.6, 24), mat(P.x, 0.3, P.z), STONE);
  sb.add(cyl(P.platformR - 0.8, P.platformR - 0.7, 0.5, 24), mat(P.x, 0.85, P.z), STONE);
  // A low railing of small balusters round the platform's edge (Plate I of 1919).
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    sb.add(cyl(0.07, 0.09, 0.5, 6), mat(P.x + Math.cos(a) * (P.platformR - 0.15), 0.85, P.z + Math.sin(a) * (P.platformR - 0.15)), STONE);
  }
  sb.add(kit.torus(P.platformR - 0.15, 0.07, 5, 28), mat(P.x, 1.12, P.z, Math.PI / 2, 0, 0), STONE);
  sb.add(box(1.7, 0.9, 1.7), mat(P.x, 1.55, P.z), STONE);
  sb.add(box(1.3, 0.5, 1.3), mat(P.x, 2.25, P.z), GRANITE_DARK);
  const base = 2.5;
  const shaftH = P.height - base - 1.0;
  sb.add(cyl(0.36, 0.52, shaftH, 16), mat(P.x, base + shaftH / 2, P.z), STONE);
  // Capital: a spreading cushion, a square slab, and the lamp bowl.
  sb.add(kit.lathe([[0.36, 0], [0.5, 0.15], [0.72, 0.32], [0.74, 0.42]], 12), mat(P.x, base + shaftH, P.z), GRANITE_DARK);
  sb.add(box(1.5, 0.16, 1.5), mat(P.x, base + shaftH + 0.5, P.z), STONE);
  sb.add(kit.lathe([[0.2, 0], [0.5, 0.18], [0.56, 0.34], [0.5, 0.42]], 12), mat(P.x, base + shaftH + 0.58, P.z), GRANITE_DARK);
  g.add(kit.mesh(sb.build(), mats.stone, id));
  return g;
}
