// Built elements: the hall on the platform, its pillars, cloth room, dais and
// throne, the cloth hangings, the eleven scaffolds, and the festival torches.
// Each builder returns a THREE.Group whose meshes carry userData.elementId.
// Hall elements are modelled in a hall-local frame (open front = local -Z)
// and placed with anchorHall(), which turns the front to face west (-X).
//
// Surfaces: UVs are in metres (kit.js), so every tiled texture sits at its
// real size. Which evidence each surface rests on is recorded in
// sites/mahanavami-dibba/evidence.json and sites/mahanavami-dibba/docs/EVIDENCE.md.

import { PALETTE as C, DYES } from '../../../src/restoration/kit.js';
import { perimeterPoints, hallToWorld } from './layout.js';
import * as distant from './elephant-distant.js';
import { polychrome, gilt } from './elephant-pillar.js';
import { person } from '../../../src/restoration/figures.js';

export function newGroup(THREE, id) {
  const g = new THREE.Group();
  g.name = id;
  g.userData.elementId = id;
  return g;
}

export function anchorHall(g, L) {
  g.rotation.y = L.hallRotY;
  g.position.set(L.hallCX, 0, L.hallCZ);
  return g;
}

// One carved face, with folded petals opening out of a recessed annulus.
// Paes's cross-timbers with flowers are a palace analogy. Neither the
// profile nor the distribution of these bosses is known for the summit.
export function flower(T,r,d,n=10) {
  const p=[],uv=[],indices=[];
  const sections=[[.001,.94,0],[.145,1,0],[.195,.76,0],[.213,.44,0],
    [.34,.53,.31],[.62,.37,.53],[.8,.16,.56],[.904,.08,0],
    [.932,.52,0],[1,.43,0],[1,0,0]];
  const m=n*4;
  for(const [j,[rad,h,ridge]] of sections.entries())for(let i=0;i<=m;i++){
    const t=i/m*Math.PI*2;
    const fold=Math.sin(t*n/2)**2;
    const a=rad+ridge*(fold-.5)*.18;
    const x=r*a*Math.cos(t), y=r*a*Math.sin(t);
    p.push(x,y,d*(h+ridge*fold));
    uv.push(x,y);
    if(i&&j){
      const k=j*(m+1)+i;
      indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function pillarPositions(L) {
  const out = [];
  const mid = (L.nx - 1) / 2;
  for (let i = 0; i < L.nx; i++) {
    for (let j = 0; j < L.nz; j++) {
      // Leave a clear central nave from the open front to the back row.
      if (j < L.nz - 1 && Math.abs(i - mid) < 0.75) continue;
      out.push({ x: -L.px + i * L.bayX, z: -L.pz + j * L.bayZ, i, j });
    }
  }
  return out;
}

const ROUNDEL_H = 0.24; // one roundel band repeat (textures.js borderRoundels)
const CARTOUCHE_H = 0.3; // cartouche band height (borderCartouche)

// A section hypothesis, in model metres. No surviving joinery is asserted.
// Rails and rafters use the same section so the textile heads remain seated.
const railOffset = 1.34, railY = .045, rafterDepth = .18;
const rafterHead = .58, rafterTail = .08;
const sideRot = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];

// ---------------------------------------------------------------- the hall
export function buildPavilion(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'timber-pavilion';
  const g = anchorHall(newGroup(THREE, id), L);
  const { mat, box } = kit;
  const W = 2 * L.px;
  const D = 2 * L.pz;
  const dt = L.deckTop;
  const H = L.pillarH;
  const ry = L.roofY;

  // White lime-plaster plinth under the deck (palace courtyards "very well
  // plastered"; analogy), with a timber moulding and deck boards on top.
  const pl = kit.builder();
  const lowTop = dt - 0.45;
  pl.add(box(W + 1.6, lowTop - L.deckBottom, D + 1.6), mat(0, (lowTop + L.deckBottom) / 2, 0), C.white);
  const tb = kit.builder();
  tb.add(box(W + 1.75, 0.16, D + 1.75), mat(0, dt - 0.37, 0), C.ochre);
  // A continuous dark bed under a replaceable wearing course. The joints
  // stop at the bed so a walk ray never falls through the deck. Butt joints
  // alternate by half a board and are independent of the texture repeat.
  const deckW = W + 1.5, deckD = D + 1.5;
  const rows = Math.ceil(deckW / .31), pitch = deckW / rows;
  const run = deckD / 5;
  tb.add(box(deckW,.276,deckD),mat(0,dt-.152,0),'#97735a');
  for(let i=0;i<rows;i++){
    const x = (i+.5)*pitch-deckW/2;
    for(let j=0;j<5+i%2;j++){
      const a = (j-.5*(i%2))*run;
      const lo = Math.max(0,a), hi = Math.min(deckD,a+run);
      const tint = ['#fffdf7','#eddec8','#fbf1e6','#f2e7df'][(i*7+j*11+i*j)%4];
      tb.add(box(pitch-.005,.014,hi-lo-.006),mat(x,dt-.007,(lo+hi-deckD)/2),tint);
    }
  }
  // A recessed fascia under the projecting boards. Return it at each
  // corner, leaving the front steps to cover the central section.
  for(const side of [-1,1]){
    tb.add(box(W+1.68,.078,.093),mat(0,dt-.075,side*(L.pz+.76)),C.ochre);
    tb.add(box(.093,.078,D+1.42),mat(side*(L.px+.76),dt-.075,0),C.ochre);
    tb.add(box(W+1.72,.045,.11),mat(0,dt-.236,side*(L.pz+.76)),'#a98266');
    tb.add(box(.11,.045,D+1.42),mat(side*(L.px+.76),dt-.236,0),'#a98266');
  }
  // Front stair down to the platform top, on the axis of the middle
  // staircase, its nosings covered with copper gilt (Paes, palace steps
  // "covered with copper gilded"; analogy).
  // Paes describes a stone approach. Echo that material in the three
  // model deck steps. The course breaks and metal trim are hypotheses.
  const cg = kit.builder(), stair = kit.builder();
  const frontZ = -(L.pz + 0.75);
  for (let k = 0; k < 3; k++) {
    const stepTop = dt * (1 - (k + 1) / 4);
    const h = stepTop - L.deckBottom;
    const z = frontZ - 0.275 - k * 0.55;
    const cuts = k%2 ? [-2.3,-1.45,-.15,1.28,2.3] : [-2.3,-.77,.84,2.3];
    stair.add(box(4.58,h-.065,.53),mat(0,stepTop-(h+.065)/2,z),'#aea18d');
    for(let j=1;j<cuts.length;j++){
      const left=cuts[j-1], right=cuts[j];
      stair.add(box(right-left-.006,.065,.548),mat((left+right)/2,stepTop-.0325,z),
        (k+j)%2 ? '#d9cbb2' : '#e2d8c3');
    }
    cg.add(box(4.62, 0.05, 0.1), mat(0, stepTop - 0.02, z - 0.24));
  }
  // Two-layer beam grid resting on the bracket capitals.
  for (let j = 0; j < L.nz; j++) {
    const z = -L.pz + j * L.bayZ;
    tb.add(box(W + 0.7, 0.45, 0.45), mat(0, ry + 0.225, z), C.teak);
  }
  for (let i = 0; i < L.nx; i++) {
    const x = -L.px + i * L.bayX;
    tb.add(box(0.4, 0.35, D + 0.7), mat(x, ry + 0.625, 0), C.teak);
  }
  tb.add(box(W + 0.9, 0.12, D + 0.9), mat(0, ry + 0.86, 0), '#816858');
  // Open side bays. A housed joist lies between each pair of longitudinal
  // girders. Its tenon shows at the outer plate. Board ends bear on joists.
  // All depths refer to the same bearing plane at ry + .80.
  for(const s of [-1,1])for(let i=1;i<3;i++){
    const x=s*(i+.5)*L.bayX, clear=L.bayX-.40;
    for(let j=0;j<L.nz-1;j++){
      const z=-L.pz+(j+.5)*L.bayZ;
      for(let k=0;k<10;k++){
        const u=x+(k-4.5)*clear/10;
        tb.add(box(clear/10-.009,.064,L.bayZ-.152),mat(u,ry+.768,z),
          ['#dbb089','#edc69b','#f2d7b5','#c8a480'][(k*3+j+i)%4]);
      }
      for(let k=-1;k<=2;k++){
        const v=z+k*L.bayZ/4;
        tb.add(box(clear,.172,.158),mat(x,ry+.65,v),'#d7b591');
        tb.add(box(clear,.037,.134),mat(x,ry+.547,v),'#e2bf96');
        for(const end of [-1,1]){
          const u=x+end*(clear/2-.119);
          tb.add(box(.242,.08,.205),mat(u,ry+.526,v),'#a68060');
          if(i===2 && end===s)
            tb.add(box(.076,.094,.106),mat(u+s*.548,ry+.62,v),'#b78759');
        }
      }
      for(const e of [-1,1]){
        const face=z+e*(L.bayZ/2-.225);
        tb.add(box(clear,.072,.061),mat(x,ry+.284,face-e*.019),'#e3c28c');
        tb.add(box(clear,.055,.046),mat(x,ry+.044,face-e*.018),'#b48360');
      }
    }
    for(const e of [-1,1]){
      tb.add(box(.074,.096,D+.15),mat(x+e*(clear/2-.026),ry+.483,0),'#dcb387');
    }
  }
  // Deep sloping eave (chajja) on cantilevered rafters.
  const slabTop = ry + 1.32;
  const eTopX = L.px + 0.65;
  const eTopZ = L.pz + 0.65;
  const k = (L.px + 2.1) / eTopX;
  tb.add(kit.squareFrustum(k, true), mat(0, slabTop - 0.75, 0, 0, 0, 0, eTopX, 0.8, eTopZ), C.teak);
  // Cut the underside separately. Back-face culling on the outer weather
  // skin used to let visitors see blue sky between the eave rafters.
  const lining=kit.squareFrustum(k,true);
  const ix=lining.index.array;
  for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
  lining.computeVertexNormals();
  tb.add(lining,mat(0,slabTop-.784,0,0,0,0,eTopX,.8,eTopZ),'#bb9466');
  // The painted cartouche strip needs a solid backing at the LOW edge
  // of the sloping roof. Tie it back into the beam grid at the soffit.
  const ex=eTopX*k, ez=eTopZ*k, lip=slabTop-1.15;
  for(const side of [-1,1]){
    for(const [depth,height,y,tint] of [[.19,.39,-.17,C.teak],[.25,.055,.018,C.ochre],[.225,.06,-.365,C.ochre]]){
      tb.add(box(2*ex+depth-.19,height,depth),mat(0,lip+y,side*(ez-.095)),tint);
      tb.add(box(depth,height,2*ez-.19-depth),mat(side*(ex-.095),lip+y,0),tint);
    }
    tb.add(box(W+.94,.25,.36),mat(0,ry+.66,side*(L.pz+.28)),C.teak);
    tb.add(box(.36,.25,D+.20),mat(side*(L.px+.28),ry+.66,0),C.teak);
  }
  const wallZ = L.pz + 0.35;
  tb.add(box(W+.3,.10,.3),mat(0,ry+.03,wallZ),C.teak);
  g.add(kit.mesh(tb.build(), mats.timber, id));
  g.add(kit.mesh(cg.build(), mats.copperGilt, id));
  g.add(kit.mesh(stair.build(), mats.stone, id));

  // The old inner and outer rafter ends were offset from their pitched
  // shaft. Use a unit run with plumb cuts and shear it down the *actual*
  // roof profile. The long and short faces have slightly different runs.
  const rb = kit.builder();
  rb.add(box(.155,rafterDepth,1),mat(0,-rafterDepth/2,.5),C.teak);
  rb.add(box(.182,.201,.054),mat(0,-.106,.975),C.ochre);
  const rafterM = [];
  const shoulders = [L.pz,L.px,L.pz,L.px];
  const extents = [ez,ex,ez,ex];
  const eaveY = (s,d) => lip+.8*(extents[s]-shoulders[s]-d)/(extents[s]-shoulders[s]-.65);
  const bracket = kit.builder();
  for(let s=0;s<4;s++){
    const across = shoulders[(s+1)%4];
    const bays = s%2 ? L.nz-1 : L.nx-1;
    const span = 2*across/bays;
    const place = mat(0,0,0,0,sideRot[s]);
    const end = extents[s]-shoulders[s]+rafterTail;
    const root = eaveY(s,rafterHead);
    const fall = root-eaveY(s,end);
    const railTop = eaveY(s,railOffset)-rafterDepth;
    // Timber edge plate below the eave. Its inner edge seats on the
    // perimeter beam and its outer edge receives the dropped rafter heels.
    const add=(w,h,d,x,y,z,tint=C.teak)=>bracket.add(box(w,h,d),
      place.clone().multiply(mat(x,y,shoulders[s]+z)),tint);
    add(2*across+(s%2?.68:1.38),.07,.35,0,ry+.82,.515);
    // A continuous rail spans the capitals and hangs from the sloping
    // timbers between them, including over the seven-metre opening.
    add(2*across, .10,.10,0,ry+railY,railOffset);
    for(let i=0;i<=4*bays;i++){
      const x=-across+span*i/4;
      rafterM.push(place.clone().multiply(new THREE.Matrix4().set(
        1,0,0,x, 0,1,-fall,root, 0,0,end-rafterHead,shoulders[s]+rafterHead, 0,0,0,1)));
      if(i%4===0){
        const lower = ry+railY+.05;
        add(.095,railTop-lower,.085,x,(railTop+lower)/2,railOffset,C.ochre);
        // Link the projecting rail back to the existing corbel tips.
        if(!(s===0 && i===2*bays))
          add(.16,.155,.26,x,ry-.03,1.19);
      }
    }
    // One hip per corner. Both adjacent faces share this same diagonal.
    const a = shoulders[s]+.65, c = across+.65;
    bracket.add(kit.segment(c,eaveY(s,.65)-.095,a,extents[(s+1)%4],lip-.095,
      extents[s],.13,.095,8),place,C.teak);
  }
  g.add(kit.instanced(rb.build(), mats.timber, id, rafterM));
  // Every omitted centre post leaves the same double span. Carry the
  // deeper lintel and haunches through the nave, stopping before the last
  // row where the central post returns. Pins cross the cheeks at the
  // haunch seats. These are exposed model joints, not surveyed fittings.
  for(let j=0;j<L.nz-1;j++){
    const z = -L.pz+j*L.bayZ;
    for(const d of [-1,1]){
      const seat = d*(L.bayX-1.45);
      bracket.add(box(.52,.275,.32),mat(seat,ry-.127,z),C.teak);
      bracket.add(kit.segment(d*(L.bayX-.44),ry-.405,z,
        d*(L.bayX-1.65),ry-.125,z,.13,.10,8),null,C.teak);
      for(const side of [-1,1]){
        bracket.add(box(.57,.168,.038),mat(seat,ry-.131,z+side*.177),C.ochre);
      }
      for(const offset of [-.15,.15]){
        bracket.add(kit.cyl(.034,.034,.415,8),mat(seat+offset,ry-.131,z,Math.PI/2),'#a5744c');
      }
    }
    bracket.add(box(2*(L.bayX-1.7),.24,.35),mat(0,ry-.12,z),C.teak);
  }
  // A splayed knee under the long lintels. The concave cut takes the
  // weight back to the square head. Opposed tongues seat in the lintel.
  const knee=new THREE.Shape();
  knee.moveTo(.22,-1.18);
  knee.lineTo(.4,-1.18);
  knee.bezierCurveTo(.51,-1.18,.48,-.93,.73,-.88);
  knee.bezierCurveTo(1.18,-.81,1.25,-.49,1.57,-.44);
  knee.lineTo(1.99,-.43);
  knee.lineTo(2.04,-.22);
  knee.lineTo(.22,-.22);
  knee.closePath();
  const wood=new THREE.ExtrudeGeometry(knee,{depth:.26,curveSegments:6,
    bevelSegments:1,bevelSize:.018,bevelThickness:.018}).translate(0,0,-.13);
  const paint=kit.builder();
  for(let j=0;j<L.nz-1;j++){
    const z=-L.pz+j*L.bayZ;
    for(const d of [-1,1]){
      const pose=mat(-d*L.bayX,ry,z,0,d===1?0:Math.PI);
      bracket.add(wood,pose,C.ochre);
      for(const side of [-1,1]){
        const at=(x,y,depth)=>pose.clone().multiply(mat(x,y,side*depth,Math.PI/2));
        paint.add(kit.cyl(.188,.188,.014,12),at(.645,-.691,.153),'#9f391e');
        paint.add(flower(THREE,.159,.051,8),pose.clone().multiply(
          mat(.645,-.691,side*.161,0,side<0?Math.PI:0)),'#d1974f','raw');
        for(const x of [1.58,1.84]){
          bracket.add(kit.cyl(.035,.035,.037,6),at(x,-.326,.156),'#975447');
        }
      }
    }
    // Side fillets capture a recessed underside. A braided red and
    // yellow edging distinguishes the aisle from the outer bays.
    for(const d of [-1,1]){
      bracket.add(box(2*L.bayX-2.12,.074,.092),mat(0,ry-.232,z+.164*d),'#f4c37d');
      paint.add(box(2*L.bayX-2.12,.057,.028),mat(0,ry-.163,z+.195*d),'#ac301c');
    }
  }
  g.add(kit.mesh(paint.build(),mats.paint,id));
  g.add(kit.mesh(bracket.build(),mats.timber,id));

  // Back wall (the hall is "all open in front"; the closed back is a
  // reading of that, designed): lime plaster, its inner face painted.
  pl.add(box(W + 0.3, H - .02, 0.3), mat(0, dt + (H - .02) / 2, wallZ), C.white);
  // Recess the wall head behind the timber plate and bracket arms.
  // Lime-plastered roof slab and parapet, with small kuta pavilionettes.
  // Stop the main slab at the inlets. Return the edge strips in pieces
  // so the trough floors can fall below roof level without a buried lip.
  pl.add(box(W+.6,.4,D+1.3),mat(0,slabTop-.2,0),C.white);
  const parH = 0.55;
  const pxp = L.px + 0.45;
  const pzp = L.pz + 0.45;
  pl.add(box(2 * pxp + 0.3, parH, 0.3), mat(0, slabTop + parH / 2, -pzp), C.white);
  pl.add(box(2 * pxp + 0.3, parH, 0.3), mat(0, slabTop + parH / 2, pzp), C.white);
  // Conjectural roof drainage. Pierced parapets on the flanks keep the
  // outlets off the approach. Each open trough bridges the sloping eave
  // and discharges beyond the fascia, with a downturned drip at the toe.
  const outlets = [-.4*pzp,.4*pzp], gap=.19;
  function flank(builder,side,width,height,y,tint,halfLength,axis=pxp) {
    let start=-halfLength;
    for(const stop of [outlets[0]-gap,outlets[1]-gap,halfLength]){
      builder.add(box(width,height,stop-start),mat(side*axis,y,(start+stop)/2),tint);
      start=stop+2*gap;
    }
  }
  const trough=kit.builder();
  for(const side of [-1,1]){
    flank(pl,side,.35,.4,slabTop-.2,C.white,pzp+.2,pxp+.025);
    flank(pl,side,.3,parH,slabTop+parH/2,C.white,pzp-.15);
    for(const z of outlets){
      pl.add(box(.35,.34,2*gap),mat(side*(pxp+.025),slabTop-.23,z),C.white);
      pl.add(box(.3,parH-.22,2*gap),mat(side*pxp,slabTop+(parH+.22)/2,z),C.white);
      const reach=ex+.38-(pxp-.15);
      const at=(x,y,d=0)=>mat(side*(pxp-.15+x),slabTop+y-.058*x,z+d,0,0,-side*.058);
      trough.add(box(reach,.042,.36),at(reach/2,-.018),'#b87c4b');
      for(const d of [-1,1]){
        trough.add(box(reach,.125,.033),at(reach/2,.06,d*.163),'#daac75');
        trough.add(box(reach,.025,.049),at(reach/2,.124,d*.163),'#eed09a');
      }
      trough.add(box(.045,.078,.36),at(reach-.019,-.073),'#a06645');
    }
  }
  g.add(kit.mesh(trough.build(),mats.copperGilt,id));
  g.add(kit.mesh(pl.build(), mats.plaster, id));

  const kb = kit.builder();
  kb.add(box(0.8, 0.7, 0.8), mat(0, 0.35, 0), C.white);
  kb.add(box(0.95, 0.1, 0.95), mat(0, 0.75, 0), '#f4ead6');
  kb.add(kit.squarePyramid(), mat(0, 0.8, 0, 0, 0, 0, 0.6, 0.55, 0.6), '#efe2c8');
  // Fewer parapet ornaments leave the principal beam bays visible.
  const kutaPts = perimeterPoints(pxp, pzp, 5.8);
  g.add(kit.instanced(kb.build(), mats.plaster, id, kutaPts.map((p) => mat(p.x, slabTop + parH, p.z))));

  const fascia=kit.builder(), edge=kit.builder();
  for(const side of [-1,1]){
    for(const [width,depth,y] of [[.46,.11,.54],[.38,.075,.14],[.59,.1,.02]]){
      // The long course passes through both corners. Returns stop at its inner edge.
      edge.add(box(2*pxp+width,depth,width),mat(0,slabTop+y,side*pzp),'#dec399');
      if(y<.22)flank(edge,side,width,depth,slabTop+y,'#dec399',pzp-width/2);
      else edge.add(box(width,depth,2*pzp-width),mat(side*pxp,slabTop+y,0),'#dec399');
    }
    fascia.add(kit.strip(2*ex-.04,.3),mat(0,lip-.02,side*(ez+.006),0,side>0?0:Math.PI,0));
    fascia.add(kit.strip(2*ez-.04,.3),mat(side*(ex+.006),lip-.02,0,0,side*Math.PI/2,0));
  }
  g.add(kit.mesh(fascia.build(),mats.borderCartouche,id));
  g.add(kit.mesh(edge.build(),mats.plaster,id));
  const braces=kit.builder();
  // Twin bearing blocks sit across the bracket head and receive the
  // longitudinal girder. Exposed dark shoulders separate beam from post.
  for(const {x,z,j} of pillarPositions(L)){
    braces.add(box(.78,.12,.78),mat(x,ry+.015,z),C.ochre);
    for(const side of [-1,1]){
      if((!j && side<0)||(j===L.nz-1 && side>0))continue;
      braces.add(box(.34,.45,.674),mat(x,ry+.225,z+side*.586),'#bc936e');
      braces.add(box(.426,.08,.825),mat(x,ry+.41,z+side*.639),'#e4bb81');
      braces.add(box(.416,.062,.72),mat(x,ry+.031,z+side*.606),'#efcb87');
      braces.add(box(.407,.104,.13),mat(x,ry+.215,z+side*.628),'#e1af78');
    }
  }
  g.add(kit.mesh(braces.build(),mats.timber,id));

  // Painted field on the wall's inner face (red ochre ground as at Lepakshi;
  // Paes saw painted walls in the palace), between a roundel dado band and a
  // cartouche frieze under the beam. Faces local -Z, towards the dais.
  const face = wallZ - 0.155;
  const dadoTop = dt + 1.2;
  const friezeTop = ry;
  const fieldH = friezeTop - CARTOUCHE_H - dadoTop;
  const pw = kit.builder();
  pw.add(new THREE.PlaneGeometry(W, fieldH), mat(0, dadoTop + fieldH / 2, face, 0, Math.PI, 0));
  g.add(kit.mesh(pw.build(), mats.paintedWall, id));
  const cb = kit.builder();
  cb.add(kit.strip(W, CARTOUCHE_H), mat(0, friezeTop, face - 0.002, 0, Math.PI, 0));
  g.add(kit.mesh(cb.build(), mats.borderCartouche, id));

  // Roundel bands: the dado on the wall, and on the outer faces of the
  // perimeter beams (lower beams front and back, upper beams at the sides).
  const rbands = kit.builder();
  rbands.add(kit.strip(W, ROUNDEL_H), mat(0, dadoTop, face - 0.002, 0, Math.PI, 0));
  const lowMid = ry + 0.225 + ROUNDEL_H / 2;
  rbands.add(kit.strip(W + 0.7, ROUNDEL_H), mat(0, lowMid, -(L.pz + 0.229), 0, Math.PI, 0));
  rbands.add(kit.strip(W + 0.7, ROUNDEL_H), mat(0, lowMid, L.pz + 0.229, 0, 0, 0));
  const upMid = ry + 0.625 + ROUNDEL_H / 2;
  rbands.add(kit.strip(D + 0.7, ROUNDEL_H), mat(L.px + 0.204, upMid, 0, 0, Math.PI / 2, 0));
  rbands.add(kit.strip(D + 0.7, ROUNDEL_H), mat(-(L.px + 0.204), upMid, 0, 0, -Math.PI / 2, 0));
  g.add(kit.mesh(rbands.build(), mats.borderRoundels, id));

  ctx.shared.slabTop = slabTop;
  return g;
}

// ----------------------------------------------------------- elephant pillars
// Paes describes elephant pillars. The relief, pose and pigments are design.
// Unpack the Blender carving once per material, preserving its indexed normals
// and baked crease shading. Source and binary layout in tools/elephant_pillar.py.
function carvedElephant(THREE, data) {
  const colors = [C.carvedGrey, '#907e70', '#211611', C.ivory, '#cfb89f', DYES.madder, '#ffffff']
    .map(hex => new THREE.Color(hex));
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const count = view.getUint16(0, true);
  const pos = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  let off = 2;
  for (let i = 0; i < count; i++, off += 8) {
    const x = view.getInt16(off, true) / 1000;
    const y = view.getInt16(off + 2, true) / 1000;
    const z = view.getInt16(off + 4, true) / 1000;
    pos.set([-x, y + 0.38, -z - 0.2], 3 * i);
    const color = colors[bytes[off + 6]];
    const light = bytes[off + 7] / 255;
    tint.set([color.r * light, color.g * light, color.b * light], 3 * i);
    uv.set([x + 0.45 * z, y + 0.3 * z], 2 * i);
  }
  const indices = new Uint16Array((bytes.length - off) / 2);
  for (let i = 0; i < indices.length; i++) indices[i] = view.getUint16(off + 2 * i, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

export function buildElephantPillars(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'elephant-pillars';
  const g = anchorHall(newGroup(THREE, id), L);
  const { mat, box, cyl } = kit;
  const H = L.pillarH;
  const tb = kit.builder();
  const cb = kit.builder();
  const gb = kit.builder();
  const RED = '#9b2c22';
  const BLUE = '#2c4a8a';

  // Moulded pedestal, with a step forward for the elephant's feet.
  const foot=kit.builder();
  const socket=kit.lathe([[.697,0],[.697,.089],[.661,.13],[.616,.132],[.616,.159],
    [.575,.18],[.558,.234],[.572,.265],[.633,.301],[.633,.345],[.583,.367],[.534,.38]],4).toNonIndexed();
  socket.computeVertexNormals();
  foot.add(socket,mat(0,0,0,0,Math.PI/4),'#cebea6');
  tb.add(box(.73,.036,.73),mat(0,.38,0),'#927869');
  tb.add(box(0.74, 0.38, 0.52), mat(0, 0.19, -0.6), C.teak);
  // Lower block; the elephant stands out of its front, facing the open side.
  tb.add(box(0.62, 1.3, 0.62), mat(0, 1.03, 0), C.teak);
  gb.add(box(0.67, 0.08, 0.67), mat(0, 1.72, 0));
  // Vase-shaped neck, then an eight-sided shaft with a gilt band half way.
  tb.add(kit.lathe([[0.29, 1.76], [0.34, 1.86], [0.31, 1.97], [0.2, 2.06], [0.25, 2.13], [0.23, 2.18]], 8), null, C.teak);
  const s0 = 2.18;
  const s1 = H - 1.5;
  // Alternate wide and narrow facets of a single shaft with
  // squared shoulders above a neck. Keep gilding to the raised rings.
  const mid=(s0+s1)/2;
  const shaft=kit.lathe([[.246,s0],[.271,s0+.043],[.273,s0+.134],
    [.239,s0+.182],[.225,mid-.135],[.229,mid+.144],[.207,s1-.234],
    [.251,s1-.147],[.295,s1-.09],[.292,s1]],16);
  const sp=shaft.attributes.position;
  for(let i=0;i<sp.count;i++){
    const a=Math.atan2(sp.getX(i),sp.getZ(i));
    const flute=.96+.055*Math.cos(8*a);
    sp.setXYZ(i,sp.getX(i)*flute,sp.getY(i),sp.getZ(i)*flute);
  }
  const turned=shaft.toNonIndexed();
  turned.computeVertexNormals();
  tb.add(turned,null,C.teak);
  for(const [y,r] of [[s0+.156,.258],[mid-.08,.242],[mid+.08,.242],[s1-.16,.255]]){
    gb.add(cyl(r,r,.042,12,true),mat(0,y,0));
  }
  cb.add(cyl(.241,.241,.12,12,true),mat(0,mid,0),RED);
  // Upper block with a gilt medallion on each face.
  tb.add(box(0.56, 0.55, 0.56), mat(0, s1 + 0.275, 0), C.teak);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const face=mat(Math.sin(a)*.282,s1+.275,Math.cos(a)*.282,0,a);
    cb.add(cyl(.212,.212,.018,16),face.clone().multiply(mat(0,0,.002,Math.PI/2)),'#762e20');
    // Follow the pierced rim with a pigmented relief. A mirror-metal
    // normal on the whole flower reflected a black horizon across its face.
    cb.add(flower(THREE,.193,.072,8),face.clone().multiply(mat(0,0,.01)),'#e9a04d','raw');
  }
  // Capital: a flaring lotus bell and a square abacus, carved and gilt, the
  // leaf undersides painted red and blue (Paes, palace dance hall; analogy).
  const c0 = s1 + 0.55;
  const bell=kit.lathe([[.22,c0],[.225,c0+.086],[.273,c0+.18],[.36,c0+.24],
    [.417,c0+.28],[.43,c0+.341],[.407,c0+.39],[.445,c0+.42]],48);
  const ring=bell.attributes.position;
  for(let i=0;i<ring.count;i++){
    const x=ring.getX(i),z=ring.getZ(i);
    const fold=.91+.086*Math.cos(12*Math.atan2(x,z));
    ring.setXYZ(i,x*fold,ring.getY(i),z*fold);
  }
  bell.computeVertexNormals();
  tb.add(bell,null,'#edb875');
  gb.add(cyl(.442,.433,.035,24,true),mat(0,c0+.412,0),'#e9ba73');
  cb.add(cyl(0.3, 0.215, 0.1, 10, true), mat(0, c0 + 0.14, 0), RED);
  gb.add(box(0.92, 0.1, 0.92), mat(0, c0 + 0.47, 0));
  // Bracket arms in four directions: two stepped corbels each, with a
  // hanging bud at the end (the usual South Indian form; designed here).
  const b0 = c0 + 0.52; // underside of the arms
  const armH = H - b0;
  // Through-seat at the post and a swept cheek under the projecting
  // beam end. The two shallow steps seat the painted soffit and bud.
  const profile = new THREE.Shape();
  profile.moveTo(.25,0);
  profile.lineTo(.59,0);
  profile.bezierCurveTo(.78,0,.74,.168,.976,.168);
  profile.lineTo(1.25,.168);
  profile.lineTo(1.25,armH);
  profile.lineTo(.25,armH);
  profile.closePath();
  const cheek = new THREE.ExtrudeGeometry(profile,{
    depth:.392,bevelEnabled:false,curveSegments:4
  }).translate(0,b0,-.196).rotateY(-Math.PI/2);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const R = mat(0, 0, 0, 0, a, 0);
    const put = (b, geo, m, color) => b.add(geo, R.clone().multiply(m), color);
    put(tb,cheek.clone(),mat(0,0,0),C.teak);
    put(cb,box(.363,.026,.24),mat(0,b0-.01,.505),k%2?RED:BLUE);
    put(cb,box(.344,.029,.27),mat(0,b0+.155,1.108),k%2?BLUE:RED);
    // Exposed locking key passing through both cheeks.
    put(tb,box(.46,.076,.081),mat(0,b0+.29,.61),'#c89059');
    put(gb,kit.lathe([[.001,-.302],[.063,-.217],[.083,-.125],
      [.047,-.062],[.071,-.038],[.071,0]],6),mat(0,b0+.151,1.126));
  }
  tb.add(box(0.5, armH, 0.5), mat(0, b0 + armH / 2, 0), C.teak);
  const positions = pillarPositions(L);
  const ms = positions.map((p) => mat(p.x, L.deckTop, p.z));
  // Turned and polished members have much less open grain relief than
  // the sawn edges of the floor boards and overhead beams.
  const turnedWood=mats.timber.clone();
  turnedWood.normalScale.setScalar(.29);
  g.add(kit.instanced(tb.build(), turnedWood, id, ms));
  g.add(kit.instanced(foot.build(),mats.cutSchist,id,ms));
  g.add(kit.instanced(cb.build(), mats.paint, id, ms));
  g.add(kit.instanced(gb.build(), mats.gildingCarved, id, ms));
  // Keep the grey pigment opaque over most of the timber. Its pores and
  // grain catch raking light through the paint. The pale map breaks up the wash.
  const paintedWood = mats.paint.clone();
  paintedWood.map = mats.plaster.map;
  paintedWood.normalMap = mats.timber.normalMap;
  paintedWood.normalScale.setScalar(0.38);
  // Keep two instanced materials per detail level. A close look at one
  // elephant should not switch all 43 carvings to their detailed meshes.
  const carvings = new THREE.LOD();
  function level(paint, gold, distance) {
    const batch = new THREE.Group();
    batch.add(kit.instanced(carvedElephant(THREE, paint), paintedWood, id, ms));
    batch.add(kit.instanced(carvedElephant(THREE, gold), mats.gildingCarved, id, ms));
    batch.visible = distance === 0;
    carvings.addLevel(batch, distance, .08);
  }
  level(polychrome, gilt, 0);
  level(distant.polychrome, distant.gilt, 32);
  // Three invokes LOD.update during scene traversal. Repack only when
  // a pillar changes level. Local distances work in the scaled AR scene too.
  const eye = new THREE.Vector3();
  const local = new THREE.Matrix4();
  const centres = ms.map(m => new THREE.Vector3(0,1,-.48).applyMatrix4(m));
  const near = new Uint8Array(ms.length).fill(1);
  carvings.update = function(camera) {
    local.copy(this.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(local);
    let changed = false;
    for(let i=0;i<ms.length;i++){
      const limit = (near[i] ? 11 : 9.5) * (camera.zoom || 1);
      const useNear = Number(eye.distanceToSquared(centres[i]) < limit*limit);
      if(near[i] !== useNear){ near[i] = useNear; changed = true; }
    }
    if(!changed) return;
    for(let j=0;j<2;j++){
      const batch = this.levels[j].object;
      let count=0;
      for(let i=0;i<ms.length;i++) if(near[i] === 1-j){
        for(const mesh of batch.children) mesh.setMatrixAt(count,ms[i]);
        count++;
      }
      batch.visible = count>0;
      for(const mesh of batch.children){
        mesh.count=count;
        mesh.instanceMatrix.needsUpdate=true;
        mesh.boundingBox=null;
        mesh.computeBoundingSphere();
      }
    }
  };
  g.add(carvings);
  return g;
}

// ------------------------------------------------------------ cloth hangings
export function buildClothHangings(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'cloth-hangings';
  const g = anchorHall(newGroup(THREE, id), L);
  const { mat } = kit;
  const H = L.pillarH;
  const dt = L.deckTop;

  // Ceiling cloth under the beams: the black-and-ochre chequer that hangs
  // as a canopy in the Lepakshi murals.
  const cb = kit.builder();
  const damask=kit.builder(), braid=kit.builder(), edging=kit.builder();
  // Each traverse supports a separate strip, with both edges captured
  // inside the transverse beams. An 11 cm fall keeps the underside clear
  // of the brackets instead of driving one rigid sheet through every post.
  for(let j=0;j<L.nz-1;j++){
    // Vary tension between adjacent suspension points. Keeping both
    // edges pinned also keeps cloth out of the post heads at every bay.
    const widths = 2*(L.nx-1);
    // Confine festive ceiling cloth to the nave. The outer bays expose roof construction.
    const cloth = new THREE.PlaneGeometry(2*L.bayX-.36,L.bayZ-.42,widths*4,10);
    const uv=cloth.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i), v=uv.getY(i);
      const gathered = Math.cos(Math.PI*widths*u)**2;
      cloth.attributes.position.setZ(i,(.11-.042*gathered)*4*v*(1-v));
    }
    cloth.computeVertexNormals();
    const z=-L.pz+(j+.5)*L.bayZ;
    // Alternate figured and checked lengths. The central canopy is a
    // separate piece suspended below them between the open nave beams.
    (j%2?cb:damask).add(cloth,mat(0,dt+H+.32,z,Math.PI/2),
      j%2?'#e3b394':'#e3986e');
    for(let side of [-1,1]){
      const beamZ=-L.pz+(j+(side===1?1:0))*L.bayZ;
      // Inner face of each traverse, stopping short of the capital.
      for(let i=0;i<L.nx-1;i++){
        braid.add(kit.strip(L.bayX-.67,.153),
          mat(-L.px+(i+.5)*L.bayX,dt+H+.176,beamZ-side*.229,0,side>0?Math.PI:0));
      }
    }
    if(j>=3)continue;
    const clothSpan=2*L.bayX-1.66;
    for(const [a,b,trim] of [[0,.055,true],[.055,.945,false],[.945,1,true]]){
      const canopy=new THREE.PlaneGeometry(1,1,trim?3:32,16);
      const {position,uv}=canopy.attributes;
      for(let i=0;i<position.count;i++){
        const t=a+(b-a)*uv.getX(i), v=uv.getY(i);
        const fall=Math.sin(Math.PI*v)*(.125+.238*Math.sin(Math.PI*t)**2+
          .046*Math.sin(16*Math.PI*t+v*2));
        position.setXYZ(i,(t-.5)*clothSpan,-fall,(.5-v)*(L.bayZ-.31));
      }
      canopy.computeVertexNormals();
      (trim?edging:damask).add(canopy,mat(0,dt+H-.047,z),trim?'#ffeeb5':'#bf5648');
    }
  }
  g.add(kit.mesh(cb.build(), mats.chequer, id));
  g.add(kit.mesh(edging.build(),mats.chequer,id));
  g.add(kit.mesh(damask.build(),mats.damask,id));
  g.add(kit.mesh(braid.build(),mats.borderRoundels,id));

  // Along the eaves: white pleated fan festoons alternating with bowed
  // patterned panels, as along the tops of the Lepakshi scenes.
  const fanItems = [];
  const panelItems = [[], []];
  const curtainItems = [[], []];
  const outward = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
  const hangY = dt + H + railY - .044;
  const inset = railOffset;
  const ties = kit.builder();
  const sides = [
    { side: 0, len: 2 * L.px, fixed: -L.pz - inset, along: 'x' },
    { side: 2, len: 2 * L.px, fixed: L.pz + inset, along: 'x' },
    { side: 1, len: 2 * L.pz, fixed: L.px + inset, along: 'z' },
    { side: 3, len: 2 * L.pz, fixed: -L.px - inset, along: 'z' },
  ];
  let slot = 0;
  for (const s of sides) {
    const n = Math.floor(s.len / 0.95);
    const step = s.len / n;
    for (let k = 0; k < n; k++) {
      const c = -s.len / 2 + (k + 0.5) * step;
      const pos = s.along === 'x' ? { x: c, z: s.fixed } : { x: s.fixed, z: c };
      const it = { ...pos, y: hangY, ry: outward[s.side], phase: slot * 0.7, amp: 0.05 };
      if (k % 2 === 0) fanItems.push(it);
      else panelItems[(slot >> 1) % 2].push(it);
      slot++;
    }
    // Tied curtains between the pillars on the two sides (the back now has
    // its painted wall, the front stays open).
    if (s.side === 1 || s.side === 3) {
      const nb = L.nz - 1;
      for (let k = 0; k < nb; k++) {
        const c = -L.pz + (k + 0.5) * L.bayZ;
        for (const end of [-1, 1]) {
          const off = end * L.bayZ * 0.33;
          // Four spaced textile loops secure the head at each pleat.
          const heading = dt + H - .62;
          const z = c + off, half = Math.min(L.bayX,L.bayZ)*.15;
          ties.add(kit.box(.055,.055,2*half+.036), mat(s.fixed,heading,z), C.teak);
          for(const u of [-1,-1/3,1/3,1]){
            const y0=heading+.025;
            ties.add(kit.box(.028,hangY-y0,.041),mat(s.fixed,(hangY+y0)/2,z+u*half),C.ochre);
          }
          curtainItems[(k + (end > 0 ? 1 : 0)) % 2].push({
            x: s.fixed, z: c + off, y: dt + H - 0.62, ry: outward[s.side], phase: k * 1.3 + end + s.side * 0.4, amp: 0.035,
          });
        }
      }
    }
  }
  g.add(kit.mesh(ties.build(),mats.timber,id));
  const toM = (it) => mat(it.x, it.y, it.z, 0, it.ry, 0);
  const fanGeo = kit.builder().add(kit.fan(0.42, undefined, 0.05), null, C.white, 'raw').build();
  const fans = kit.instanced(fanGeo, mats.festoon, id, fanItems.map(toM));
  g.add(fans);
  ctx.anim.sway.push({ mesh: fans, items: fanItems, axis: 'x' });
  const panelGeo = kit.builder().add(kit.swag(.52,.56,.092,.052,8), null, C.white).build();
  [mats.wavy, mats.dots].forEach((m, k) => {
    if (!panelItems[k].length) return;
    const p = kit.instanced(panelGeo, m, id, panelItems[k].map(toM));
    g.add(p);
    ctx.anim.sway.push({ mesh: p, items: panelItems[k], axis: 'x' });
  });
  // Draw the pleats together at waist height. Leave the hanging head
  // exactly on the batten and let the folds flare again towards the hem.
  const drop=kit.pleatedPanel(Math.min(L.bayX,L.bayZ)*.3,H-1.3,3,.09,10);
  const {position,uv}=drop.attributes;
  for(let i=0;i<position.count;i++){
    const t=1-uv.getY(i), gather=Math.exp(-((t-.6)**2)/.026);
    position.setX(i,position.getX(i)*(1-.61*gather));
    position.setZ(i,position.getZ(i)*(.28+.72*t)+.085*Math.sin(2*Math.PI*t));
  }
  drop.computeVertexNormals();
  const curtainGeo=kit.builder().add(drop,null,C.white).build();
  [mats.lattice, mats.dots].forEach((m, k) => {
    if (!curtainItems[k].length) return;
    const c = kit.instanced(curtainGeo, m, id, curtainItems[k].map(toM));
    g.add(c);
    ctx.anim.sway.push({ mesh: c, items: curtainItems[k], axis: 'x' });
  });
  return g;
}

// --------------------------------------------------------- cloth shrine room
export function buildClothShrineRoom(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'cloth-shrine-room';
  const g = anchorHall(newGroup(THREE, id), L);
  const { mat, box } = kit;
  // In a bay to one side of the nave, behind the front row (world: south side).
  const x = -L.px + 1.5 * L.bayX;
  const z = -L.pz + 1.45 * L.bayZ;
  const w = Math.max(1.8, L.bayX - 1.1);
  const d = Math.max(1.6, L.bayZ - 1.2);
  const h = Math.min(3.4, L.pillarH * 0.6);
  const y0 = L.deckTop;
  const top = y0 + h;
  // Walls of pleated cloth hung like a tent from a frame (lattice cotton).
  const wb = kit.builder();
  const panel = (len, px, pz, ryy) => wb.add(kit.pleatedPanel(len, h - 0.05, Math.max(3, Math.round(len / 0.3)), 0.06), mat(px, top, pz, 0, ryy, 0));
  panel(w, x, z + d / 2, 0); // back
  panel(d, x + w / 2, z, Math.PI / 2);
  panel(d, x - w / 2, z, -Math.PI / 2);
  const side = (w - 1.3) / 2;
  panel(side, x - w / 2 + side / 2, z - d / 2, Math.PI);
  panel(side, x + w / 2 - side / 2, z - d / 2, Math.PI);
  g.add(kit.mesh(wb.build(), mats.lattice, id));
  // A light, self-contained cloth room. The posts carry the eaves,
  // a short cross member and a central crown prop. The roof falls between
  // four straight hips and bows slightly in the middle of each free edge.
  const pb = kit.builder(), rb = kit.builder(), vb = kit.builder();
  const rise = 1.3;
  const corners = [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
  pb.add(box(w,.09,.08),mat(x,top-.061,z),C.teak);
  pb.add(kit.cyl(.035,.05,rise-.036,8),mat(x,top+rise/2-.033,z),C.teak);
  for(let i=0;i<4;i++){
    const [ax,az] = corners[i], [bx,bz] = corners[(i+1)%4];
    const mx = x+(ax+bx)/2, mz = z+(az+bz)/2;
    const len = Math.hypot(bx-ax,bz-az), yaw = -Math.PI*i/2;
    pb.add(box(.14,h,.14),mat(x+ax,y0+h/2,z+az),C.teak);
    pb.add(box(len,.095,.099),mat(mx,top-.05,mz,0,yaw),C.teak);
    pb.add(kit.segment(x+ax,top-.052,z+az,x,top+rise-.051,z,.041,.032,8),null,C.teak);
    // A separate panel per slope keeps a crisp fold over the hip.
    // Grid rows narrow towards the apex. Use triangular indexing so
    // there are no collapsed triangles, even at the crown.
    const N=10, vertices=[], uvs=[], index=[];
    for(let row=0;row<=N;row++){
      const offset = vertices.length/3;
      const t = row/N;
      for(let col=0;col<=row;col++){
        const u = row ? col/row : .5;
        const sag = .095*4*u*(1-u)*t*(1.45-t);
        vertices.push(t*(ax+u*(bx-ax)),rise*(1-t)-sag,t*(az+u*(bz-az)));
        uvs.push(.5+(u-.5)*t,1-t);
        if(col===row)continue;
        const p=offset+col;
        index.push(p-row,p+1,p);
        if(col+1<row)index.push(p-row,p-row+1,p+1);
      }
    }
    const panelRoof = new THREE.BufferGeometry();
    panelRoof.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    panelRoof.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    panelRoof.setIndex(index);
    panelRoof.computeVertexNormals();
    rb.add(panelRoof,mat(x,top,z));
    // Turn the dotted valance outwards, clear of the wall folds.
    vb.add(kit.pleatedPanel(len+.22,.35,8,.035,3),
      mat(mx+Math.sign(ax+bx)*.11,top-.01,mz+Math.sign(az+bz)*.11,0,yaw+Math.PI),C.white);
    pb.add(box(len+.22,.052,.068),
      mat(mx+Math.sign(ax+bx)*.085,top-.032,mz+Math.sign(az+bz)*.085,0,yaw),C.ochre);
  }
  g.add(kit.mesh(rb.build(), mats.chequer, id));
  g.add(kit.mesh(vb.build(), mats.dots, id));
  // Paes describes a closed doorway. Stagger the two folds and overlap
  // them by 12 cm at the centre instead of leaving a vertical slit.
  const db = kit.builder(), trim=kit.builder();
  for (const side of [-1,1]){
    const pose=mat(x+side*.32,top-.026,z-d/2-(side > 0 ? .083 : .024),0,Math.PI);
    const door=kit.pleatedPanel(.76,h-.065,4,.033,8);
    // Cut the contrasting silk selvedge from the same folded surface.
    // A narrow turn over the central overlap keeps the doorway closed.
    const seam=door.clone();
    const indices=[];
    const {widthSegments:cols,heightSegments:rows}=door.parameters;
    for(let row=0;row<rows;row++){
      const start=6*(row*cols+(side>0?cols-2:0));
      indices.push(...door.index.array.subarray(start,start+12));
    }
    seam.setIndex(indices);
    trim.add(seam.translate(0,0,.004),pose,C.silk);
    db.add(door,pose);
  }
  g.add(kit.mesh(trim.build(),mats.silk,id));
  g.add(kit.mesh(db.build(), mats.wavy, id));
  g.add(kit.mesh(pb.build(), mats.timber, id));
  return g;
}

// --------------------------------------------------------------- throne dais
// A seated lion about 0.7 m high, facing local +Z (pose designed).
function goldLion(kit, b, M) {
  const { mat, sphere } = kit;
  const at = (m) => M.clone().multiply(m);
  const ball = (P, r, sx = 1, sy = 1, sz = 1) => b.add(sphere(r, 7, 5), at(mat(P[0], P[1], P[2], 0, 0, 0, sx, sy, sz)));
  const seg = (A, B, ra, rb, n = 6) => b.add(kit.segment(A[0], A[1], A[2], B[0], B[1], B[2], ra, rb, n), M);
  ball([0, 0.17, -0.14], 0.17, 1.05, 1, 1.15); // haunches
  seg([0, 0.2, -0.1], [0, 0.42, 0.08], 0.15, 0.12, 7); // body rising to the chest
  ball([0, 0.48, 0.08], 0.18, 1, 1.05, 0.9); // mane
  ball([0, 0.56, 0.19], 0.105); // head
  ball([0, 0.52, 0.29], 0.06, 1.1, 0.85, 1); // muzzle
  for (const s of [-1, 1]) {
    ball([s * 0.075, 0.66, 0.15], 0.035, 1, 1, 0.5); // ear
    seg([s * 0.085, 0.38, 0.14], [s * 0.085, 0.05, 0.2], 0.05, 0.04);
    ball([s * 0.085, 0.035, 0.24], 0.05, 1, 0.7, 1.4); // forepaw
    ball([s * 0.15, 0.06, 0.0], 0.06, 1, 0.8, 1.9); // hind foot
  }
  seg([0.1, 0.08, -0.28], [0.22, 0.1, -0.1], 0.025, 0.02, 5); // tail round the flank
  ball([0.23, 0.11, -0.06], 0.035);
}

export function buildThroneDais(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'throne-dais';
  const g = anchorHall(newGroup(THREE, id), L);
  const { mat, box, cyl, sphere, torus } = kit;
  const z0 = L.daisZ;
  const y0 = L.deckTop;
  const dh = L.daisH;
  const hw = L.daisHalfW;
  const hd = L.daisHalfD;
  const ty = y0 + dh;
  const tz = z0 + 0.35;

  // The dais: a moulded timber platform with two front steps.
  const pb = kit.builder();
  pb.add(box(2 * hw + 0.24, 0.1, 2 * hd + 0.24), mat(0, y0 + 0.05, z0), C.ochre);
  pb.add(box(2 * hw, dh - 0.18, 2 * hd), mat(0, y0 + 0.1 + (dh - 0.18) / 2, z0), C.teak);
  pb.add(box(2 * hw + 0.16, 0.08, 2 * hd + 0.16), mat(0, ty - 0.04, z0), C.ochre);
  pb.add(box(1.8, dh * 0.66, 0.36), mat(0, y0 + dh * 0.33, z0 - hd - 0.18), C.teak);
  pb.add(box(1.8, dh * 0.33, 0.36), mat(0, y0 + dh * 0.165, z0 - hd - 0.54), C.teak);
  g.add(kit.mesh(pb.build(), mats.timber, id));
  // A cloth spread over the dais top (designed; madder-dyed damask).
  const cp = kit.builder();
  cp.add(box(2 * hw - 0.3, 0.02, 2 * hd - 0.3), mat(0, ty + 0.01, z0), DYES.madder);
  g.add(kit.mesh(cp.build(), mats.damask, id));

  // Throne: four-sided, flat, round top, hollow seat; its woodwork "all
  // covered with silk cloths" (Sewell queries the word: SOAJES). Silk colour
  // designed.
  const sb = kit.builder();
  sb.add(box(1.5, 0.74, 1.3), mat(0, ty + 0.53, tz), C.silk);
  sb.add(box(1.0, 0.12, 0.8), mat(0, ty + 0.93, tz - 0.05), DYES.madderRose);
  // Silk hanging in folds below the seat between the legs.
  for (const s of [-1, 1]) sb.add(kit.pleatedPanel(1.3, 0.2, 6, 0.03, 1), mat(s * 0.76, ty + 0.2, tz, 0, s * Math.PI / 2, 0), C.silk);
  sb.add(kit.pleatedPanel(1.5, 0.2, 7, 0.03, 1), mat(0, ty + 0.2, tz - 0.66, 0, Math.PI, 0), C.silk);
  g.add(kit.mesh(sb.build(), mats.silk, id));

  // Cushions at the front edge of the dais where the king sat (velvet and
  // colours designed): a seat cushion, a bolster behind it and one each side.
  const vc = kit.builder();
  vc.add(sphere(0.5, 10, 6), mat(0, ty + 0.12, z0 - 1.05, 0, 0, 0, 1.55, 0.26, 0.8));
  g.add(kit.mesh(vc.build(), mats.velvetCrimson, id));
  const vg = kit.builder();
  vg.add(cyl(0.16, 0.16, 1.5, 10), mat(0, ty + 0.26, z0 - 0.55, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) vg.add(cyl(0.13, 0.13, 0.6, 10), mat(s * 0.9, ty + 0.15, z0 - 1.05, Math.PI / 2, 0, 0));
  g.add(kit.mesh(vg.build(), mats.velvetGreen, id));

  const gb = kit.builder();
  // Bolster ends with gold bosses.
  for (const s of [-1, 1]) gb.add(sphere(0.07, 6, 4), mat(s * 0.76, ty + 0.26, z0 - 0.55, 0, 0, 0, 0.5, 1, 1));
  // Throne frame: turned legs, base rail, seat rail, corner posts with
  // finials, and the "round top": an arched back with a row of flame points.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const X = sx * 0.72;
      const Z = tz + sz * 0.62;
      gb.add(kit.lathe([[0.09, 0], [0.1, 0.03], [0.05, 0.07], [0.085, 0.12], [0.05, 0.16]], 8), mat(X, ty + 0.02, Z));
      gb.add(kit.lathe([[0.05, 0], [0.06, 0.02], [0.035, 0.06], [0.06, 0.11], [0.02, 0.16], [0, 0.2]], 8), mat(X, ty + 0.93, Z));
    }
  }
  gb.add(box(1.58, 0.06, 1.38), mat(0, ty + 0.19, tz));
  gb.add(box(1.58, 0.06, 1.38), mat(0, ty + 0.9, tz));
  const back = new THREE.CylinderGeometry(0.74, 0.74, 0.08, 20, 1, false, Math.PI / 2, Math.PI);
  gb.add(back, mat(0, ty + 0.93, tz + 0.6, Math.PI / 2, 0, 0));
  gb.add(new THREE.TorusGeometry(0.76, 0.05, 6, 20, Math.PI), mat(0, ty + 0.93, tz + 0.6));
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI;
    gb.add(kit.cone(0.045, 0.16, 5), mat(Math.cos(a) * 0.86, ty + 0.93 + Math.sin(a) * 0.86, tz + 0.6, 0, 0, a - Math.PI / 2));
  }
  // Gold lions at the front corners.
  for (const s of [-1, 1]) goldLion(kit, gb, mat(s * 1.08, ty + 0.02, tz - 0.6, 0, Math.PI, 0));
  // The gold idol in the chair (form designed, about 0.45 m): a small
  // seated figure on a lotus base with an arch behind it.
  const iz = tz + 0.05;
  gb.add(kit.lathe([[0.2, 0], [0.22, 0.03], [0.15, 0.06], [0.19, 0.1]], 10), mat(0, ty + 0.99, iz));
  const idol = person(kit, { seated: true, bareTorso: true, cap: 'kullayi', jewels: 'rich' });
  for (const part of [idol.skin, idol.garment, idol.cap, idol.gold]) if (part) gb.add(part, mat(0, ty + 1.09, iz, 0, Math.PI, 0, 0.36));
  gb.add(new THREE.TorusGeometry(0.24, 0.018, 5, 14, Math.PI), mat(0, ty + 1.12, iz + 0.12));
  // Head-dress "as high as a span" (about 0.22 m), round top, on one side;
  // anklet "of the thickness of a man's arm" on the other. Each on a cushion.
  const hx = -0.98;
  const hz = tz - 0.1;
  gb.add(kit.lathe([[0.1, 0], [0.105, 0.03], [0.085, 0.1], [0.095, 0.15], [0.06, 0.2], [0, 0.22]], 10), mat(hx, ty + 0.1, hz));
  gb.add(torus(0.12, 0.045, 6, 12), mat(0.98, ty + 0.14, hz, Math.PI / 2, 0, 0));
  // In front of the throne: a bowl of offerings (a Brahman carries "a bowl
  // with a cocoanut and some rice and flowers" at night) and two censers
  // (the king "perfumes" the idol; their form is designed).
  gb.add(kit.lathe([[0.06, 0], [0.07, 0.02], [0.03, 0.05], [0.035, 0.09], [0.15, 0.14], [0.17, 0.2]], 10), mat(0, ty + 0.02, tz - 0.95));
  for (const s of [-1, 1]) {
    gb.add(kit.lathe([[0.12, 0], [0.13, 0.03], [0.04, 0.08], [0.03, 0.4], [0.06, 0.46], [0.03, 0.52], [0.1, 0.6], [0.12, 0.7], [0.07, 0.76], [0.02, 0.86], [0, 0.9]], 8), mat(s * 1.75, ty + 0.02, z0 - 1.25));
  }
  g.add(kit.mesh(gb.build(), mats.gold, id));
  const ub = kit.builder();
  for (const x of [hx, 0.98]) ub.add(sphere(0.2, 8, 5), mat(x, ty + 0.06, hz, 0, 0, 0, 1, 0.3, 1));
  g.add(kit.mesh(ub.build(), mats.velvetCrimson, id));

  // "plates of gold with many rubies and seed-pearls" between the silk
  // cloths: hammered gold plates bordered with seed-pearls (texture), each
  // with a ruby or emerald set in the middle (geometry).
  const plates = kit.builder();
  for (let k = -1; k <= 1; k++) {
    plates.add(box(0.3, 0.42, 0.03), mat(k * 0.45, ty + 0.55, tz - 0.665), undefined, 'raw');
    plates.add(box(0.03, 0.42, 0.3), mat(-0.765, ty + 0.55, tz + k * 0.38), undefined, 'raw');
    plates.add(box(0.03, 0.42, 0.3), mat(0.765, ty + 0.55, tz + k * 0.38), undefined, 'raw');
  }
  g.add(kit.mesh(plates.build(), mats.jewelledPlate, id));

  // Rubies on each plate, pearls along the seat edge and on the arch, roses
  // and flowers round the idol and in the bowl, the pearl "as large as a nut"
  // on the head-dress.
  const jb = kit.builder();
  const oct = () => new THREE.OctahedronGeometry(0.05);
  for (let k = -1; k <= 1; k++) {
    jb.add(oct(), mat(k * 0.45, ty + 0.55, tz - 0.69), C.ruby);
    jb.add(oct(), mat(-0.79, ty + 0.55, tz + k * 0.38), k ? C.ruby : C.emerald);
    jb.add(oct(), mat(0.79, ty + 0.55, tz + k * 0.38), k ? C.ruby : C.emerald);
  }
  for (let k = 0; k < 9; k++) jb.add(sphere(0.04, 6, 4), mat(-0.72 + k * 0.18, ty + 0.96, tz - 0.66), C.pearl);
  for (let k = 1; k < 10; k++) {
    const a = (k / 10) * Math.PI;
    jb.add(sphere(0.035, 6, 4), mat(Math.cos(a) * 0.6, ty + 0.93 + Math.sin(a) * 0.6, tz + 0.555), k % 3 ? C.pearl : C.ruby);
  }
  const rose = (x, y, z, k) => jb.add(new THREE.OctahedronGeometry(0.05, 1), mat(x, y, z), k % 3 === 0 ? '#d23a4a' : k % 3 === 1 ? '#f6f0f0' : '#f0c24a');
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    rose(Math.cos(a) * 0.3, ty + 1.02, iz + Math.sin(a) * 0.26, k);
  }
  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * Math.PI;
    rose(Math.cos(a) * 0.3, ty + 1.12 + Math.sin(a) * 0.3, iz + 0.1, k + 1);
  }
  for (let k = 0; k < 5; k++) rose(Math.cos(k * 1.26) * 0.08, ty + 0.25, tz - 0.95 + Math.sin(k * 1.26) * 0.08, k);
  jb.add(sphere(0.085, 7, 5), mat(0, ty + 0.27, tz - 0.95, 0, 0, 0, 1, 1.15, 1), '#6b4a2c'); // coconut
  jb.add(sphere(0.03, 6, 4), mat(hx, ty + 0.33, hz), C.pearl);
  g.add(kit.mesh(jb.build(), mats.jewel, id));
  return g;
}

// ----------------------------------------------------------- velvet scaffolds
export function buildVelvetScaffolds(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'velvet-scaffolds';
  const g = newGroup(THREE, id);
  const { mat, box } = kit;
  const count = 11; // Paes: "there are eleven of them"
  const w = 2.2; // "narrow" (DESIGN)
  const d = 2.2;
  const Hs = 9.0; // DESIGN: lofty enough to see over an unknown wall height
  const base = L.groundY - 0.05;

  // Built facing local -Z; instances are turned to face the arena (south).
  const fb = kit.builder();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) fb.add(box(0.2, Hs, 0.2), mat(sx * w / 2, Hs / 2, sz * d / 2), C.teak);
  }
  for (const f of [0.38, 0.66, 0.93]) {
    fb.add(box(w + 0.2, 0.16, d + 0.2), mat(0, Hs * f, 0), C.teak);
    fb.add(box(w + 0.2, 0.08, 0.08), mat(0, Hs * f + 0.6, -d / 2), C.teak);
  }
  const diag = Math.atan2(Hs * 0.3, d);
  for (const sx of [-1, 1]) {
    for (const f of [0.2, 0.52]) fb.add(box(0.09, 0.09, Math.hypot(d, Hs * 0.3)), mat(sx * w / 2, Hs * f, 0, diag, 0, 0), C.teak);
  }
  const frameGeo = fb.build();

  // "covered at the top with crimson and green velvet": canopy and valances.
  const ab = kit.builder();
  ab.add(box(w + 0.6, 0.25, d + 0.6), mat(0, Hs + 0.12, 0));
  ab.add(kit.squarePyramid(), mat(0, Hs + 0.25, 0, 0, 0, 0, w / 2 + 0.3, 1.0, d / 2 + 0.3));
  for (const f of [0.38, 0.66, 0.93]) ab.add(box(w + 0.3, 0.45, 0.05), mat(0, Hs * f - 0.3, -d / 2 - 0.12));
  const canopyGeo = ab.build();
  // "other handsome cloths ... adorned from top to bottom", "of very fine
  // cotton": drapes in the four Lepakshi cotton patterns, in turn.
  const db = kit.builder();
  for (const sx of [-1, 1]) db.add(kit.pleatedPanel(0.8, Hs - 0.6, 2, 0.08, 6), mat(sx * (w / 2 - 0.2), Hs, -d / 2 - 0.16));
  const drapeGeo = db.build();

  // Row along the north side of the arena (Paes: "on the right side of the
  // open space"; read here as the king's right when facing west = north).
  const ms = [];
  const spacing = 2.9;
  const cx = -29.5;
  const z = -29;
  for (let k = 0; k < count; k++) ms.push(mat(cx + (k - (count - 1) / 2) * spacing, base, z, 0, Math.PI, 0));
  g.add(kit.instanced(frameGeo, mats.timber, id, ms));
  g.add(kit.instanced(canopyGeo, mats.velvetCrimson, id, ms.filter((_, k) => k % 2 === 0)));
  g.add(kit.instanced(canopyGeo.clone(), mats.velvetGreen, id, ms.filter((_, k) => k % 2 === 1)));
  const drapeMats = [mats.chequer, mats.lattice, mats.wavy, mats.dots];
  drapeMats.forEach((m, j) => {
    const sub = ms.filter((_, k) => k % 4 === j);
    if (sub.length) g.add(kit.instanced(j ? drapeGeo.clone() : drapeGeo, m, id, sub));
  });
  return g;
}

// ----------------------------------------------------------- festival torches
export function buildTorches(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'festival-torches';
  const g = newGroup(THREE, id);
  const { mat, box, cyl } = kit;
  const poleH = 2.2; // REFERENCE.md size table (assumption)

  // (a) Lamp stands round the dais: turned brass, a wide dish at the top
  // holding the flame (form designed; Paes says only "torches").
  const standGeo = kit.builder().add(kit.lathe([
    [0.2, 0], [0.21, 0.04], [0.1, 0.09], [0.05, 0.16], [0.04, 0.5], [0.07, 0.56], [0.04, 0.62],
    [0.035, 1.2], [0.065, 1.26], [0.035, 1.32], [0.03, 1.95], [0.06, 2.02], [0.05, 2.08],
    [0.2, 2.2], [0.22, 2.3],
  ], 10), null).build();
  // (b) Arena flambeaux: a round pole in a stone socket, an iron basket at
  // the top, and "great flambeaux made of cloth": a fat head of oil-soaked
  // cloth strips wound round the pole.
  const tb = kit.builder();
  tb.add(cyl(0.05, 0.065, poleH, 8), mat(0, poleH / 2, 0), C.teak);
  const torchGeo = tb.build();
  const ib = kit.builder();
  const IRON = '#2b2622';
  ib.add(box(0.5, 0.22, 0.5), mat(0, 0.11, 0), '#8f8778');
  ib.add(cyl(0.24, 0.1, 0.3, 8, true), mat(0, poleH + 0.02, 0), IRON);
  ib.add(kit.torus(0.24, 0.02, 4, 10), mat(0, poleH + 0.17, 0, Math.PI / 2, 0, 0), IRON);
  for (const y of [0.7, 1.5]) ib.add(cyl(0.062, 0.062, 0.05, 8, true), mat(0, y, 0), IRON);
  const ironGeo = ib.build();
  const fb = kit.builder();
  fb.add(cyl(0.2, 0.15, 0.5, 10), mat(0, poleH + 0.3, 0));
  fb.add(kit.sphere(0.2, 8, 5), mat(0, poleH + 0.55, 0, 0, 0, 0, 1, 0.7, 1));
  const fgeo = fb.build();

  // (a) "the place where the king sits is all full of torches": a ring of
  // stands on the hall deck round the dais (hall-local, then to world).
  const daisPts = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    daisPts.push({ lx: Math.cos(a) * 3.0, lz: L.daisZ + Math.sin(a) * 2.5 });
  }
  const dais = daisPts.map((p) => ({ ...hallToWorld(L, p.lx, p.lz), y: L.deckTop, big: false }));
  // (b) "placed about the arena": cloth flambeaux on the north, south and far
  // west edges of the arena (the near side is left open towards the platform).
  const A = L.arena;
  const arena = [];
  for (let x = -29; x >= A.xFar; x -= 4.2) {
    arena.push({ x, z: A.zMin - 1.5, y: L.groundY, big: true });
    arena.push({ x, z: A.zMax - 0.5, y: L.groundY, big: true });
  }
  for (let z = -16; z <= 16; z += 4) if (Math.abs(z) > 6) arena.push({ x: A.xFar - 0.8, z, y: L.groundY, big: true });
  const all = [...dais, ...arena];
  const bigs = all.filter((p) => p.big);
  const toM = (p) => mat(p.x, p.y, p.z);
  g.add(kit.instanced(standGeo, mats.gold, id, dais.map(toM)));
  g.add(kit.instanced(torchGeo, mats.timber, id, bigs.map(toM)));
  g.add(kit.instanced(ironGeo, mats.paint, id, bigs.map(toM)));
  g.add(kit.instanced(fgeo, mats.flambeau, id, bigs.map(toM)));

  const flameItems = all.map((p, i) => ({
    x: p.x, y: p.y + poleH + (p.big ? 1.08 : 0.27), z: p.z, s: p.big ? 0.2 : 0.09, phase: i * 1.7,
  }));
  // A flame: a teardrop, widest low down and drawn up to a point.
  const flameGeo = kit.builder().add(kit.lathe([[0, -1], [0.6, -0.75], [0.8, -0.35], [0.6, 0.1], [0.28, 0.6], [0, 1]], 8), null, C.white).build();
  const flames = kit.instanced(flameGeo, mats.flame, id, flameItems.map((f) => mat(f.x, f.y, f.z, 0, 0, 0, f.s, f.s * 2, f.s)));
  g.add(flames);
  // A small, depth-tested amber falloff for each wick in one draw call.
  const sources=[...flameItems,...ctx.shared.battlementWicks];
  const dots=new THREE.BufferGeometry();
  dots.setAttribute('position',new THREE.Float32BufferAttribute(sources.flatMap(f=>[f.x,f.y,f.z]),3));
  dots.setAttribute('radius',new THREE.Float32BufferAttribute(sources.map(f=>f.s),1));
  const glow=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{clock:{value:0}},
    vertexShader:`
      attribute float radius;
      uniform float clock;
      varying float pulse;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        pulse=.93+.07*sin(clock*7.+position.x*4.+position.z);
        // Match angular spread to the view, including the narrower
        // framed views and the scale of a tabletop placement.
        float span=radius*length(modelViewMatrix[0].xyz)/max(.1,-p.z);
        gl_PointSize=clamp(2550.*span*projectionMatrix[1][1],2.,138.);
      }`,
    fragmentShader:`
      varying float pulse;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float halo=exp(-4.7*r)*max(0.,1.-r*r);
        gl_FragColor=vec4(1.,.38,.065,pulse*(.41*halo+.13*halo*halo));
      }`
  });
  const halo=new THREE.Points(dots,glow);
  halo.raycast=()=>{};
  halo.userData.decoration=true;
  g.add(halo);
  // Carried lamps share the same falloff. The procession updates the
  // centres from its vessel matrices so the halos follow turns and steps.
  const mobile=new THREE.BufferGeometry();
  const count=ctx.shared.lampCount;
  const centres=new THREE.BufferAttribute(new Float32Array(count*3),3);
  centres.setUsage(THREE.DynamicDrawUsage);
  mobile.setAttribute('position',centres);
  mobile.setAttribute('radius',new THREE.BufferAttribute(new Float32Array(count).fill(.34),1));
  const carried=new THREE.Points(mobile,glow);
  carried.frustumCulled=false;
  carried.raycast=()=>{};
  carried.userData.decoration=true;
  ctx.shared.lampGroup.add(carried);
  ctx.shared.wickPositions=centres;
  ctx.anim.actions.push(t=>{glow.uniforms.clock.value=t;});
  ctx.anim.flames.push({ mesh: flames, items: flameItems });

  // Six real lights at most (design intensities in userData.baseIntensity);
  // the rest of the glow is emissive.
  const kingSeat = hallToWorld(L, 0, L.daisZ - 1.0);
  const lightDefs = [
    // Two proxies for the ring of wicks. Offset the key away from
    // the ruler's crown so it lights a cheek and the side of the dais.
    [kingSeat.x-.65, L.deckTop + 2.66, kingSeat.z+1.7, 29, 12],
    [L.topMinX + 2.4, L.topY + 2.85, L.stairMidZ-1.6, 32, 13],
    [-37, L.groundY + 5.8, 0, 60, 18],
    [-36, L.groundY + 4.25, A.zMin + .4, 62, 17],
    [-36, L.groundY + 4.25, A.zMax - .5, 62, 17],
    [-29.5, L.groundY + 5.9, -24, 68, 18],
  ];
  for (const [x, y, z, inten, reach] of lightDefs) {
    const light = new THREE.PointLight('#ffa451', 0, reach, 2);
    light.userData.courtFalloff = true;
    light.position.set(x, y, z);
    light.userData.baseIntensity = inten;
    light.userData.elementId = id;
    g.add(light);
    ctx.anim.lights.push(light);
  }
  return g;
}
