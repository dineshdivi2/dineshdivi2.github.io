// People and animals of the festival, in Paes's recorded numbers (or a stated,
// modest number where he says "many"). All repeated figures are instanced.
// Counts, places and dress are documented per element in sites/mahanavami-dibba/docs/EVIDENCE.md.
// Hall-side groups are placed in the hall-local frame (front = local -Z) via
// anchorHall(); arena groups are placed directly in the site frame.

import { newGroup, anchorHall } from './architecture.js';
import { bareFoot, person, horse, elephant, faceY, handPos } from '../../../src/restoration/figures.js';
import { DYES } from '../../../src/restoration/kit.js';

// Skin tones and other unrecorded colours are designed.
import { ENCLOSURE, VERANDAH } from './platform.js';
const SKIN = ['#8a5a3c', '#9a6644', '#7a4e34', '#a87150', '#6e4630'];
const COATS = ['#5a3a22', '#7a4a2a', '#d9d2c4', '#3a2a1e', '#a0703e', '#efe9de'];
// Trapping cloth tints over the pale damask (the king's colours are not
// recorded; these are designed within the madder / indigo / yellow range).
const TRAPPINGS = [DYES.madder, DYES.saffron, DYES.indigo, DYES.madderRose];

// Split a matrix list into two alternating subsets (for materials that
// carry their colour in the texture, e.g. crimson and green velvet).
const alternate = (list) => [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)];

// No two people stand alike: each figure in a group is turned a little and
// made a little taller or shorter (designed). The change is worked out from
// where the figure stands, so every part of one figure (body, dress, cap,
// whatever it carries) gets the same change.
const _jit = new WeakMap();
function individual(kit, matrices) {
  if (matrices.length < 2) return matrices;
  if (_jit.has(matrices)) return _jit.get(matrices);
  const out = matrices.map((m) => {
    const e = m.elements;
    const h = Math.sin(e[12] * 12.9898 + e[14] * 78.233 + e[13] * 37.719) * 43758.5453;
    const r1 = h - Math.floor(h);
    const h2 = Math.sin(e[12] * 39.346 + e[14] * 11.135) * 24634.6345;
    const r2 = h2 - Math.floor(h2);
    const k = 0.955 + 0.09 * r2;
    return m.clone().multiply(kit.mat(0, 0, 0, 0, (r1 - 0.5) * 0.36, 0, k, k, k));
  });
  _jit.set(matrices, out);
  return out;
}

// Instances every part of a prototype with one matrix list.
// parts: [{ geo, mat, colors }]; returns the meshes.
function crowd(kit, g, id, parts, matrices) {
  const out = [];
  matrices = individual(kit, matrices);
  for (const p of parts) {
    if (!p.geo || matrices.length === 0) continue;
    const m = kit.instanced(p.geo, p.mat, id, matrices, p.colors);
    g.add(m);
    out.push(m);
  }
  return out;
}

// Standard person parts for a group.
function personParts(kit, mats, opts, garmentMat, garmentColors) {
  const p = person(kit, opts);
  // Courtiers' tall caps in pale figured cloth; only the king's is brocade.
  const capMat = opts.cap === 'turban' ? mats.cotton : mats.damask;
  return {
    frame: p.frame,
    parts: [
      { geo: p.skin, mat: mats.skin, colors: SKIN },
      { geo: p.garment, mat: garmentMat, colors: garmentColors },
      { geo: p.cap, mat: capMat, colors: opts.cap === 'turban' ? ['#ffffff', '#f0e2c4'] : ['#f6ead0', '#ffffff', '#ecd9ae'] },
      { geo: p.gold, mat: mats.gold },
    ],
  };
}

// Thin jewellery bands (collar, girdles, bracelets) as open cylinders.
function band(kit, b, r, y, h = 0.04) {
  b.add(kit.cyl(r, r, h, 8, true), kit.mat(0, y, 0));
}

const M = (kit, x, y, z, ry) => kit.mat(x, y, z, 0, ry, 0);

// Joint coordinates are in the prototype frame. Keep cuffs, fingers and
// hand-held objects in the same frame when composing the two rotations.
function bindArms(ctx,g,figure,ms,colors=SKIN){
  const {kit,mats}=ctx;
  const rotate=(pivot,angles)=>kit.mat(...pivot,...angles).multiply(kit.mat(...pivot.map(v=>-v)));
  const arms=figure.joints.map(({side,S,E,upper,fore,armlet,bracelet})=>{
    const limb=(geo,jewel)=>crowd(kit,g,g.name,[
      {geo,mat:mats.skin,colors},{geo:jewel,mat:mats.gold}
    ],ms);
    return {side,S,E,shoulder:limb(upper,armlet),elbow:limb(fore,bracelet)};
  });
  for(const arm of arms)for(const mesh of [...arm.shoulder,...arm.elbow]){
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(ctx.THREE.DynamicDrawUsage);
  }
  return (i,base,pose)=>{
    for(const {side,S,E,shoulder,elbow} of arms){
      const [a,b]=pose(side);
      const m=base.clone().multiply(rotate(S,a));
      for(const mesh of shoulder){mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;}
      m.multiply(rotate(E,b));
      for(const mesh of elbow){mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;}
    }
  };
}

// ------------------------------------------------------------ king and court
export function buildKingAndCourt(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'king-and-court';
  const g = anchorHall(newGroup(THREE, id), L);
  const z0 = L.daisZ;
  const daisTop = L.deckTop + L.daisH;
  const front = Math.PI; // local -Z: out of the open front, towards the arena

  // The king, seated on the cushions at the front edge of the dais, in
  // "white clothes all covered with (embroidery of) golden roses".
  const seatedKing=new THREE.Group();
  seatedKing.userData.modes=['festival'];
  const offering=new THREE.Group();
  offering.userData.modes=['glory'];
  g.add(seatedKing,offering);
  const standing=person(kit,{armMotion:[-1],offering:true,cap:'kullayi',jewels:'rich',arms:['raised','forward']});
  const kingBase=M(kit,0,L.deckTop,-L.pz+.18,front);
  const toss=bindArms(ctx,offering,standing,[kingBase]);
  crowd(kit,offering,id,[
    {geo:standing.skin,mat:mats.skin,colors:SKIN},{geo:standing.garment,mat:mats.roses},
    {geo:standing.cap,mat:mats.brocade},{geo:standing.gold,mat:mats.gold}
  ],[kingBase]);
  const priest=personParts(kit,mats,{garment:'dhoti',basket:true,bareTorso:true,arms:['forward','forward']},mats.cotton,['#fff8ef']);
  crowd(kit,offering,id,priest.parts,[M(kit,1.15,L.deckTop,-L.pz+.2,-Math.PI/2)]);
  kit.contact(offering,[M(kit,0,L.deckTop,-L.pz+.18,front),M(kit,1.15,L.deckTop,-L.pz+.2,-Math.PI/2)],.72,.6);
  const basket=kit.builder().add(kit.cyl(.27,.18,.19,24),kit.mat(.71,L.deckTop+1.02,-L.pz+.2),'#d29955');
  for(let i=0;i<=6;i++) basket.add(kit.torus(.18+.015*i,i===6?.012:.005,4,24),
    kit.mat(.71,L.deckTop+.925+.19*i/6,-L.pz+.2,Math.PI/2),i===6?'#f7c283':'#925628');
  offering.add(kit.mesh(basket.build(),mats.timber,id));
  const roses=[];
  for(let i=0;i<75;i++){
    const t=i/75;
    roses.push(kit.mat(.71+.214*Math.sqrt(t)*Math.cos(i*2.4),L.deckTop+1.16-.05*t,-L.pz+.2+.214*Math.sqrt(t)*Math.sin(i*2.4)));
  }
  const bloom=kit.builder();
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    bloom.add(kit.sphere(.016,5,3),kit.mat(.012*Math.cos(a),0,.012*Math.sin(a),.39,a,.33,1,.35,1.24),i%2?'#fff8ea':'#fffdf8');
  }
  bloom.add(kit.sphere(.009,5,3),kit.mat(0,.006,0),'#edce8b');
  const blooms=bloom.build();
  offering.add(kit.instanced(blooms,mats.paint,id,roses));
  const petals=kit.instanced(blooms.clone(),mats.paint,id,roses.slice(0,32));
  offering.add(petals);
  ctx.anim.actions.push((t,mode)=>{
    if(mode!=='glory')return;
    // Reach down, sweep up, release, then recover before the next handful.
    const cycle=(t*.31+.16)%1;
    const reach=THREE.MathUtils.smoothstep(cycle,.68,.99)-THREE.MathUtils.smoothstep(cycle,.02,.16)+1;
    toss(0,kingBase,()=>[[.28*reach,-.77*reach,1.75*reach],[.07*reach,0,0]]);
    for(let i=0;i<32;i++){
      const u=(t*.31+1-i*.002)%1;
      const f=Math.min(1,u*1.48);
      const y=L.deckTop+1.69+f*2.08-5.3*f*f;
      const z=-L.pz-.23-(2.4+.7*Math.sin(i*4))*f;
      petals.setMatrixAt(i,kit.mat(.24+Math.sin(i*2.4)*f*.94,y+.21*f*Math.cos(i),z,u*9,i,u*6,Math.max(0,Math.min(.87,9*(.69-u)))));
    }
    petals.instanceMatrix.needsUpdate=true;
  });
  petals.frustumCulled=false;
  petals.userData.moving=true;
  const king = person(kit, { seated: true, cap: 'kullayi', jewels: 'rich' });
  const kingM = [M(kit, 0, daisTop + 0.22, z0 - 1.05, front)];
  crowd(kit, seatedKing, id, [
    { geo: king.skin, mat: mats.skin, colors: ['#8a5a3c'] },
    { geo: king.garment, mat: mats.roses },
    // "a cap of brocade" (Paes at an audience; analogy for the festival).
    { geo: king.cap, mat: mats.brocade },
    { geo: king.gold, mat: mats.gold },
  ], kingM);
  const jb = kit.builder();
  band(kit, jb, 0.17, king.frame.shoulder - 0.05, 0.06);
  jb.add(new THREE.OctahedronGeometry(0.04), kit.mat(0, king.frame.shoulder - 0.1, 0.17));
  crowd(kit, seatedKing, id, [{ geo: jb.build(), mat: mats.gold }], kingM);

  // Three or four kings of his race (4 shown): Cumarvirya level with the king
  // on the other side of the dais, the rest behind him. Shown at night only
  // (Paes describes them in the afternoon session that runs into the night).
  const kin = personParts(kit, mats, { seated: true, garment: 'tunic', cap: 'kullayi' }, mats.cotton, ['#ffffff', '#f4ead6']);
  const kinM = [
    M(kit, 1.75, daisTop, z0 - 1.05, front),
    M(kit, 1.8, daisTop, z0 - 0.3, front),
    M(kit, 1.8, daisTop, z0 + 0.45, front),
    M(kit, 1.8, daisTop, z0 + 1.2, front),
  ];
  const kinGroup = new THREE.Group();
  kinGroup.userData.modes = ['festival'];
  g.add(kinGroup);
  crowd(kit, kinGroup, id, kin.parts, kinM);

  // Pages around him with his betel, his sword and other insignia (4 shown,
  // night only like the kings).
  const page = personParts(kit, mats, { arms: ['down', 'forward'], cap: 'turban' }, mats.cotton, ['#ffffff']);
  const pagePos = [[-1.5, z0 - 0.55], [-2.0, z0 + 0.1], [-2.0, z0 + 0.8], [-1.55, z0 + 1.35]];
  const pageM = pagePos.map(([x, z]) => M(kit, x, daisTop, z, faceY(0 - x, z0 - 1.05 - z)));
  const pageGroup = new THREE.Group();
  pageGroup.userData.modes = ['festival'];
  g.add(pageGroup);
  crowd(kit, pageGroup, id, page.parts, pageM);
  const hand = handPos(1, page.frame, 'forward');
  const betel = kit.builder().add(kit.box(0.2, 0.1, 0.15), kit.mat(hand.x - 0.1, hand.y + 0.06, hand.z)).build();
  const insignia = kit.builder().add(kit.cyl(0.02, 0.02, 0.9, 6), kit.mat(hand.x, hand.y + 0.3, hand.z)).add(kit.sphere(0.06, 6, 4), kit.mat(hand.x, hand.y + 0.78, hand.z)).build();
  const sword = kit.builder().add(kit.box(0.05, 0.85, 0.015), kit.mat(hand.x, hand.y + 0.4, hand.z)).add(kit.box(0.2, 0.04, 0.04), kit.mat(hand.x, hand.y, hand.z)).build();
  crowd(kit, pageGroup, id, [{ geo: betel, mat: mats.gold }], [pageM[0], pageM[3]]);
  crowd(kit, pageGroup, id, [{ geo: sword, mat: mats.silver }], [pageM[1]]);
  crowd(kit, pageGroup, id, [{ geo: insignia, mat: mats.gold }], [pageM[2]]);
  return g;
}

// ------------------------------------------------------------------ brahmans
export function buildBrahmans(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'brahmans';
  const g = anchorHall(newGroup(THREE, id), L);
  const z0 = L.daisZ;
  const tz = z0 + 0.35; // throne centre
  const daisTop = L.deckTop + L.daisH;
  const b = personParts(kit, mats, { garment: 'dhoti', bareTorso: true, arms: ['down', 'raised'] }, mats.cotton, ['#ffffff', '#f6eedc']);
  // "Many Brahmans stand round the throne": 8 shown, 3 on the dais behind
  // the throne and 5 on the floor round the dais.
  const pos = [
    [-0.9, daisTop, z0 + 1.35], [0, daisTop, z0 + 1.4], [0.9, daisTop, z0 + 1.35],
    [-2.75, L.deckTop, z0 - 0.3], [2.75, L.deckTop, z0 - 0.3],
    [-2.75, L.deckTop, z0 + 0.9], [2.75, L.deckTop, z0 + 0.9], [0, L.deckTop, z0 + 2.25],
  ];
  const ms = pos.map(([x, y, z]) => M(kit, x, y, z, faceY(0 - x, tz - z)));
  crowd(kit, g, id, b.parts, ms);
  // Horsetail plumes, coloured, with handles overlaid with gold.
  const h = handPos(1, b.frame, 'raised');
  const handle = kit.builder().add(kit.cyl(0.018, 0.018, 0.55, 6), kit.mat(h.x, h.y + 0.2, h.z)).build();
  // Plume: horsehair spreading from a gold cap at the handle's top.
  const plume = kit.builder()
    .add(kit.cyl(0.1, 0.03, 0.55, 10, true), kit.mat(h.x, h.y + 0.72, h.z))
    .add(kit.sphere(0.1, 10, 4), kit.mat(h.x, h.y + 1.0, h.z, 0, 0, 0, 1, 0.45, 1))
    .build();
  crowd(kit, g, id, [
    { geo: handle, mat: mats.gold },
    { geo: plume, mat: mats.horsehair, colors: ['#ffffff', DYES.madder, DYES.yellow, DYES.indigo] },
  ], ms);
  return g;
}

// Blend the horse's neck into the withers. Use the same rest-space weights
// for leather, flowers and hide so the bridle stays on the moving head.
function horseIdle(THREE,h){
  const smooth=THREE.MathUtils.smoothstep;
  const groups=[h.hide,h.gold,h.flowers].map(geo=>{
    const p=geo.attributes.position, rest=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const nod=smooth(z,.32,.83)*smooth(y,1.14,1.47);
      const swish=z<-.787?smooth(1.31-y,0,.97):0;
      if(nod||swish)rest.push({i,x,y,z,nod,swish});
    }
    p.setUsage(THREE.DynamicDrawUsage);
    return {p,rest};
  });
  let last;
  return t=>{
    if(last===t)return;
    last=t;
    // Irregular dips separated by quiet intervals. A small lateral turn
    // follows the head with the same neck weights as the bridle.
    const dip=smooth(Math.sin(1.23*t+.59*Math.sin(.7*t)),.14,1);
    const a=.016*Math.sin(1.87*t)+.081*dip;
    const turn=.052*Math.sin(.92*t+.67*Math.cos(.57*t));
    const c=Math.cos(a)-1,s=Math.sin(a);
    const flick=.22*Math.sin(3.51*t)*Math.pow(.5+.5*Math.sin(1.23*t),3);
    for(const {p,rest} of groups){
      for(const v of rest){
        const y=v.y-1.29,z=v.z-.48;
        p.setXYZ(v.i,v.x+v.swish*flick+turn*z*v.nod,v.y+(c*y-s*z)*v.nod,v.z+(s*y+c*z)*v.nod);
      }
      p.needsUpdate=true;
    }
  };
}

// ------------------------------------------------- the eleven morning horses
export function buildFestivalHorses(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'festival-horses';
  const g = newGroup(THREE, id);
  const h = horse(THREE, kit, { neckFlowers: false });

  // "on the ground, near the platform of the house, are eleven horses":
  // one row on the ground in front of the west stairs, facing the king.
  // Keep eleven stations, changing the leading hand, stance and wrap.
  const handlers=[
    {cap:'turban',arms:['down','forward'],look:.17},
    {cap:null,arms:['forward','down'],look:-.13,bareTorso:true},
    {cap:'turban',arms:['forward','forward'],look:.035,garment:'tunic'}
  ];
  // Allow passage from the landing relief to the foot of the stair.
  // Keep the handlers beside their horses and an opening on the gate axis.
  const rankX=-30.65;
  const stations=Array.from({length:11},(_,i)=>L.stairMidZ+(i<5?-10.4: -7.65)+i*1.94);
  const leads=stations.map(z=>M(kit,rankX+.56,L.groundY,z+.64,faceY(-.24,-1)));
  handlers.forEach((pose,j)=>{
    const figure=personParts(kit,mats,pose,mats.cotton,
      [['#eee2c8','#c8ab79'],['#d0c3a8','#e6d7b9'],['#b85838','#728388']][j]);
    crowd(kit,g,id,figure.parts,leads.filter((_,i)=>i%3===j));
  });
  kit.contact(g,leads,.89,.86);
  const ms = stations.map(z=>M(kit,rankX,L.groundY,z,faceY(1, 0)));
  // Split the moving hide and bridle into three idle cycles. All materials
  // use the original individual transforms so the saddle and fringe stay put.
  const mounts=individual(kit,ms);
  const cycles=[];
  for(let n=0;n<3;n++){
    const subset=mounts.filter((_,i)=>i%3===n);
    const shape=n===0?h:{hide:h.hide.clone(),gold:h.gold.clone(),flowers:h.flowers.clone()};
    cycles.push(horseIdle(THREE,shape));
    for(const [geo,material,colors] of [[shape.hide,mats.hide,COATS.slice(n).concat(COATS.slice(0,n))],
        [shape.gold,mats.gold],[shape.flowers,mats.jewel]]){
      if(geo)g.add(kit.instanced(geo,material,id,subset,colors));
    }
  }
  ctx.anim.actions.push((t,mode)=>{
    if(mode==='glory')cycles.forEach((idle,i)=>idle(t*(1+.071*i)+2.43*i));
  });
  crowd(kit,g,id,[
    {geo:h.trappings,mat:mats.damask,colors:TRAPPINGS},
    {geo:h.fringe,mat:mats.fringe}
  ],ms);
  kit.contact(g,individual(kit,ms),1.55,3.16);
  return g;
}

// Round shields with Paes's recorded faces (review, by analogy), alternating
// polished black and gold-and-silver flowers. `at` places the shield in the
// carrier's local frame; returns the meshes.
function shields(kit, mats, g, id, matrices, at) {
  const geo = () => kit.builder().add(kit.cyl(0.3, 0.3, 0.035, 20), at, undefined, 'raw').build();
  const [a, b] = alternate(matrices);
  const out = [];
  if (a.length) out.push(kit.instanced(geo(), mats.shieldBlack, id, a));
  if (b.length) out.push(kit.instanced(geo(), mats.shieldFlowers, id, b));
  for (const m of out) g.add(m);
  return out;
}

// ------------------------------------------------------------- the elephants
export function buildFestivalElephants(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'festival-elephants';
  const g = newGroup(THREE, id);
  const prototype=elephant(THREE,kit);
  const smooth=THREE.MathUtils.smoothstep;
  const animals=Array.from({length:4},(_,i)=>i===0?prototype:{
    ...prototype,hide:prototype.hide.clone(),gold:prototype.gold.clone()
  });
  const phases=[0,.33,.69,.14];
  function bindElephant(e,index){
    // The Blender body is continuous. Bind its lower vertices and the
    // anklets to the same four feet, with soft influence up to the shoulder.
    const legs=Array.from({length:4},()=>[]);
    const ears=[],trunk=[],tail=[];
    for(const geo of [e.hide,e.gold]){
      const p=geo.attributes.position;
      p.setUsage(THREE.DynamicDrawUsage);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(geo===e.hide){
          if(i>=e.earsBegin && i<e.earsEnd){
            ears.push({i,x,z,w:smooth(Math.abs(x),.44,1.08)});
            continue;
          }
          if(z>1.48 && y<1.88 && Math.abs(x)<.32){
            trunk.push({i,x,y,z,w:smooth(1.88-y,0,1.52),curl:smooth(2.19-z,0,.6)*smooth(1.2-y,0,.41)});
            continue;
          }
          if(z<-1.6 && Math.abs(x)<.09){
            tail.push({i,x,w:smooth(1.72-y,0,.88)});
            continue;
          }
        }
        // Exclude hanging bells, girth ropes and the belly between the legs.
        if(y>1.34 || (geo===e.gold && y>.55) || Math.abs(x)<.125 || Math.abs(Math.abs(z)-.935)>.431)continue;
        const weight=smooth(1.34-y,0,.84);
        const bend=smooth(y,.22,.75)*smooth(1.34-y,0,.59);
        legs[(x>0?2:0)+(z>0?1:0)].push({p,i,y,z,weight,bend});
      }
    }
    let lastTime,lastDistance;
    return (distance,clock)=>{
      const t=clock*(1+.034*index)+index*2.37;
      if(t===lastTime && distance===lastDistance)return;
      const p=e.hide.attributes.position;
      const swing=.159*Math.sin(1.31*t)+.061*Math.sin(.73*t);
      const reach=.174*Math.cos(1.31*t);
      const curlUp=.13*(1+Math.sin(1.56*t+.46));
      for(const v of trunk){
        p.setXYZ(v.i,v.x+swing*v.w,v.y+v.curl*curlUp+.04*v.w,
          v.z+v.w*reach+v.curl*.12*curlUp);
      }
      const swat=smooth(Math.sin(.86*t+.3*Math.cos(.41*t)),-.23,.94);
      const flick=(.037+.19*swat)*Math.sin(t*2.63+.63*Math.sin(t));
      for(const v of tail)p.setX(v.i,v.x+v.w*flick);
      const flap=3.4*t+.8*Math.sin(t);
      const fan=.18+.82*smooth(Math.cos(.93*t+.59*Math.sin(t)),-.46,.82);
      for(const v of ears){
        const a=v.w*fan*(.5+.5*Math.cos(flap+.48*Math.sign(v.x)));
        p.setX(v.i,v.x*(1-.084*a*a));
        p.setZ(v.i,v.z+.25*a);
      }
      p.needsUpdate=true;
      lastTime=t;
      if(lastDistance===distance)return;
      lastDistance=distance;
      const stride=7.3/5;
      // Plant each foot at the midpoint of its support interval. The first
      // and last contacts remain at the standing pose, even during the ramps.
      const anchor=k=>k<=0?0:k>=5?7.3:Math.min(7.3,k*stride);
      legs.forEach((vertices,j)=>{
        const offset=([0,.26,.5,.76][j]+phases[index])%1;
        const beat=distance/stride+offset*.61;
        const phase=beat-Math.floor(beat);
        const u=Math.max(0,(phase-.61)/.39);
        const foot=k=>k===0||k===5?anchor(k):anchor(k+.305-offset*.61);
        const k=Math.floor(beat);
        const advance=foot(k)+(foot(k+1)-foot(k))*u*u*(3-2*u)-distance;
        const lift=.125*Math.sin(Math.PI*u)**2;
        for(const {p,i,y,z,weight,bend} of vertices){
          p.setY(i,y+lift*weight);
          p.setZ(i,z+advance*weight+(j%2?1:-1)*lift*bend);
        }
      });
      e.gold.attributes.position.needsUpdate=true;
    };
  }
  const feet=animals.map(bindElephant);
  ctx.shared.stepElephants=(distance,t=0)=>feet.forEach(step=>step(distance,t));
  const e=prototype;
  ctx.anim.actions.push((t,mode)=>{if(mode==='glory')ctx.shared.stepElephants(0,t);});
  // Morning: "behind them are four beautiful elephants" (behind the horses,
  // further from the platform), facing the king.
  const morning = [-7.5, -2.5, 2.5, 7.5].map((dz) => M(kit, -35, L.groundY, L.stairMidZ + dz, faceY(1, 0)));
  // Afternoon and night: they "range themselves round the arena"; 4 shown,
  // two on each long side, facing inwards.
  const A = L.arena;
  const night = [
    M(kit, -31, L.groundY, A.zMin + 1, 0), M(kit, -38, L.groundY, A.zMin + 1, 0),
    M(kit, -31, L.groundY, A.zMax - 3, Math.PI), M(kit, -38, L.groundY, A.zMax - 3, Math.PI),
  ];
  // Retain one matrix per independently deforming body. Do not apply
  // the crowd's random scaling to attachments on a shared animal.
  animals.forEach((shape,i)=>{
    for(const [geo,material] of [[shape.hide,mats.elephantSkin],[shape.gold,mats.gold]]){
      const mesh=kit.instanced(geo,material,id,[morning[i]]);
      g.add(mesh);
      ctx.modeMatrices.push({mesh,glory:[morning[i]],festival:[night[i]]});
    }
  });
  const meshes = crowd(kit, g, id, [
    { geo: e.tusks, mat: mats.ivory },
    { geo: e.fringe, mat: mats.fringe },
    { geo: e.face, mat: mats.elephantFace },
  ], morning);
  meshes.push(kit.contact(g,morning,3.9,5.84));
  for (const m of meshes) ctx.modeMatrices.push({ mesh: m, glory: morning, festival: night });
  // Caparison of velvet and gold: crimson and green in turn, each with its
  // matching gold-embroidered band.
  const [mA, mB] = alternate(morning);
  const [nA, nB] = alternate(night);
  const pairs = [
    [mats.velvetCrimson, mats.caparisonCrimson, mA, nA],
    [mats.velvetGreen, mats.caparisonGreen, mB, nB],
  ];
  for (const [velvet, band, mm, nm] of pairs) {
    const sub = crowd(kit, g, id, [
      { geo: e.cloth.clone(), mat: velvet },
      { geo: e.band.clone(), mat: band },
    ], mm);
    for (const m of sub) ctx.modeMatrices.push({ mesh: m, glory: mm, festival: nm });
  }

  // Riders "armed with shields and javelins, and wearing quilted tunics"
  // (afternoon onwards, so night only).
  const r = person(kit, { seated: true, mounted:'elephant', garment: 'tunic', cap: 'turban', arms: ['forward', 'raised'] });
  const ridersGroup = new THREE.Group();
  ridersGroup.userData.modes = ['festival'];
  g.add(ridersGroup);
  const riderM = night.map((m) => m.clone().multiply(kit.mat(0, e.backY - 0.012, 0.34)));
  const hand = handPos(1, r.frame, 'raised');
  const gear = kit.builder();
  gear.add(kit.cyl(0.015, 0.015, 1.8, 5), kit.mat(hand.x, hand.y + 0.3, hand.z), '#5a3a20');
  gear.add(kit.cone(0.035, 0.18, 5), kit.mat(hand.x, hand.y + 1.29, hand.z), '#c8c8c8');
  crowd(kit, ridersGroup, id, [
    { geo: r.skin, mat: mats.skin, colors: SKIN },
    { geo: r.garment, mat: mats.quilted, colors: ['#ffffff', DYES.yellow] },
    { geo: r.cap, mat: mats.cotton },
    { geo: gear.build(), mat: mats.paint },
  ], riderM);
  // Keep each rider's seat and carried details in a common local frame.
  // The alternating attachments use two batches, each with just half the riders.
  const seats=riderM;
  const batches=ridersGroup.children.map(mesh=>({mesh,indices:[0,1,2,3]}));
  const alternateMeshes=shields(kit, mats, ridersGroup, id, seats, kit.mat(-0.3, 0.5, 0.25, Math.PI / 2, 0, 0));
  alternateMeshes.forEach((mesh,j)=>batches.push({mesh,indices:[j,j+2]}));
  for(const {mesh} of batches)mesh.frustumCulled=false;
  const poses=seats.map(m=>m.clone()), lean=new THREE.Matrix4();
  ctx.shared.seatRiders=distance=>{
    const cycle=distance/(7.3/5);
    // Small interpretive counter-motion about the seat. Envelope gives
    // identical stationary endpoints regardless of playback or scrubbing.
    const strength=smooth(distance,0,.55)*smooth(7.3-distance,0,.55);
    seats.forEach((rest,i)=>{
      const lag=.21+.08*i;
      const phase=2*Math.PI*(cycle+phases[i]*.61);
      lean.makeRotationFromEuler(new THREE.Euler(
        .033*strength*Math.sin(2*phase-lag),0,.059*strength*Math.sin(phase-lag)));
      const pose=poses[i].copy(rest).multiply(lean);
      pose.elements[14]-=Math.sign(rest.elements[14])*distance;
    });
    for(const {mesh,indices} of batches){
      indices.forEach((k,i)=>mesh.setMatrixAt(i,poses[k]));
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
  return g;
}

// ------------------------------------------------------------------ wrestlers
export function buildWrestlers(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'wrestlers';
  const g = newGroup(THREE, id);
  const w = personParts(kit, mats, { seated: true, garment: 'loin', bareTorso: true }, mats.lattice, ['#ffffff']);
  // "the wrestlers go close to the staircase which is in the middle",
  // "seat themselves on the ground": 10 shown, two rows on the ground
  // at the foot of the middle staircase, facing the arena.
  const ms = [];
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 5; k++) ms.push(M(kit, -28.7 - row * 1.1, L.groundY, L.stairMidZ - 1.8 + k * 0.9, faceY(-1, 0)));
  }
  crowd(kit, g, id, w.parts, ms);
  return g;
}

// ------------------------------------------------------------ dancing women
export function buildDancingWomen(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'dancing-women';
  const g = newGroup(THREE, id);
  const stageH = 0.6;
  const centres = [[-41.5, L.stairMidZ - 12.5], [-41.5, L.stairMidZ + 12.5]];
  // "Against the gates there were two circles": a low round timber gallery
  // at each gate (form designed), 12 women dancing on each (24 shown).
  const sb = kit.builder();
  sb.add(kit.cyl(2.8, 2.9, stageH, 16), kit.mat(0, stageH / 2, 0), '#ffffff');
  sb.add(kit.cyl(2.85, 2.85, 0.08, 16, true), kit.mat(0, stageH - 0.04, 0), '#f2dcb0');
  g.add(kit.instanced(sb.build(), mats.timber, id, centres.map(([x, z]) => M(kit, x, L.groundY, z, 0))));

  const d = person(kit, { armMotion:[-1,1], look:-.24, garment: 'skirt', arms: ['raised', 'forward'] });
  const ms = [];
  for (const [cx, cz] of centres) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const x = cx + Math.cos(a) * 2.0;
      const z = cz + Math.sin(a) * 2.0;
      ms.push(M(kit, x, L.groundY + stageH, z, faceY(-Math.sin(a), Math.cos(a))));
    }
  }
  // "collars of gold ... bracelets ... girdles below, and ... anklets".
  const bodies=crowd(kit, g, id, [
    { geo: d.skin, mat: mats.skin, colors: SKIN },
    { geo: d.garment, mat: mats.wavy, colors: [DYES.madderRose, DYES.saffron, DYES.indigoPale, '#ffffff'] },
    { geo: d.gold, mat: mats.gold },
  ], ms);
  const move=bindArms(ctx,g,d,ms);
  const bases=individual(kit,ms);
  // Designed choreography. The two rings answer one another in staggered pairs.
  ctx.shared.dance=t=>{
    bases.forEach((base,i)=>{
      const a=t*3.63+(i%12)*Math.PI/6+(i>=12?Math.PI:0);
      const wave=Math.sin(a),beat=Math.cos(2*a);
      const m=base.clone().multiply(kit.mat(0,0,0,.024*beat,.38*wave,.055*wave,1,.985+.015*beat,1));
      for(const mesh of bodies)mesh.setMatrixAt(i,m);
      move(i,m,side=>[
        [.43*side*wave,side*(.36+.28*Math.cos(a)),.19*wave],
        [-.49+.35*Math.sin(a-.65)*side,0,.24*side*beat]
      ]);
    });
    for(const mesh of bodies)mesh.instanceMatrix.needsUpdate=true;
  };
  ctx.anim.actions.push((t,mode)=>{if(mode==='glory')ctx.shared.dance(t);});
  return g;
}

// ------------------------------------------------------------------ captains
export function buildCaptains(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'captains';
  const g = newGroup(THREE, id);
  // The northern spectators must see between the temporary stands.
  // These offsets are illustrative, tested against the actual meshes in
  // tools/check_court.mjs. Target a person on the arena, not the distant roof.
  const rows = [
    [ENCLOSURE.z0+ENCLOSURE.wallT/2,1,[-.50,.10,.52,-.39,-.22,.23,.48,-.60]],
    [ENCLOSURE.z1-ENCLOSURE.wallT/2,-1,[.14,-.22,.25,-.15,-.38,.19,-.04,.31]]
  ];
  const poses = [['down','down'],['forward','down'],['down','forward']];
  for(const [pose,arms] of poses.entries()){
    const c=personParts(kit,mats,{seated:true,garment:'tunic',cap:'kullayi',arms,look:[0,-.079,.108][pose]},
      mats.cotton,['#fff4d7','#e6d7bb','#efe3cd']);
    const seats=[];
    for(const [zBack,d,offsets] of rows){
      for(const [i,offset] of offsets.entries()){
        if((i+(d<0?1:0))%3!==pose) continue;
        const x=ENCLOSURE.x0+3.9+3*(i+2)+offset;
        const z=zBack+d*(VERANDAH.inset+.12*Math.sin(i));
        seats.push(M(kit,x,L.groundY+VERANDAH.height,z,faceY(-30-x,L.stairMidZ-z)));
      }
    }
    crowd(kit,g,id,c.parts,seats);
  }
  return g;
}

// --------------------------------------------------------------------- guard
export function buildGuard(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'guard';
  const g = newGroup(THREE, id);
  const p = personParts(kit, mats, { garment: 'dhoti', bareTorso: true, arms: ['forward', 'down'], cap: 'turban', lite: true }, mats.dots, ['#ffffff']);
  // "captains of the troops ... with shields and spears ... stationed on the
  // ground around the arena in front of the elephants": 16 shown, a line in
  // front of each pair of elephants, facing in.
  const ms = [];
  for (let k = 0; k < 8; k++) {
    const x = -29.8 - k * 1.15;
    ms.push(M(kit, x, L.groundY, L.arena.zMin + 4.5, 0));
    ms.push(M(kit, x, L.groundY, L.arena.zMax - 6.5, Math.PI));
  }
  crowd(kit, g, id, p.parts, ms);
  const gear = kit.builder();
  gear.add(kit.cyl(0.016, 0.016, 2.3, 5), kit.mat(0.3, 1.15, 0.05), '#5a3a20'); // spear shaft
  gear.add(kit.cone(0.04, 0.22, 5), kit.mat(0.3, 2.41, 0.05), '#c8c8c8'); // spear head
  crowd(kit, g, id, [{ geo: gear.build(), mat: mats.paint }], ms);
  shields(kit, mats, g, id, individual(kit,ms), kit.mat(-0.28, 1.0, 0.36, Math.PI / 2, 0, 0));
  ctx.shared.guards=g.children.map(mesh=>{
    mesh.frustumCulled=false;
    const rest=Array.from({length:mesh.count},(_,i)=>{
      const m=new THREE.Matrix4();
      mesh.getMatrixAt(i,m);
      return m;
    });
    return {mesh,rest};
  });
  return g;
}

// ------------------------------------------------- night horses and the king's horse
function nightLayout(L) {
  const cz = L.stairMidZ;
  const lines = [];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 6; j++) lines.push({ x: -34.4 - i * 2.78, z: cz - 3.75 + j * 1.5 });
  }
  return { lines, kingHorse: { x: -31.5, z: cz }, cz };
}

export function buildNightHorseLines(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'night-horse-lines';
  const g = newGroup(THREE, id);
  const h = horse(THREE, kit, { neckFlowers: true, lite: true, moving:true });
  // "in five or six lines, one before the other ... all facing the king":
  // 5 lines of 6 (30 shown) in the middle of the arena.
  const ms = nightLayout(L).lines.map((p) => M(kit, p.x, L.groundY, p.z, faceY(1, 0)));
  crowd(kit, g, id, [
    { geo: h.hide, mat: mats.hide, colors: COATS },
    { geo: h.trappings, mat: mats.damask, colors: TRAPPINGS },
    { geo: h.fringe, mat: mats.fringe },
    { geo: h.gold, mat: mats.gold },
    { geo: h.flowers, mat: mats.jewel },
  ], ms);
  // One interpretive mounted figure among the ranks. The led state horse
  // remains riderless. Add before the articulated legs to keep limb ordering.
  const rider=personParts(kit,mats,{seated:true,mounted:'horse',cap:'turban',
    garment:'tunic',arms:['forward','forward']},mats.quilted,[DYES.madder]);
  const seat=kit.mat(0,1.49,-.02);
  // Light slack from the hands to the existing cheek straps. Both ends
  // are in the saddle frame, close to the pivot for the rider's lean.
  const reins=kit.builder();
  for(const side of [-1,1]){
    const hand=handPos(side,rider.frame,'forward');
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(hand.x,hand.y,hand.z),
      new THREE.Vector3(side*.29,.12,.624),
      new THREE.Vector3(side*.253,-.216,.82)
    ]);
    reins.add(new THREE.TubeGeometry(path,8,.009,5,false),null,'#623c22');
  }
  rider.parts.push({geo:reins.build(),mat:mats.hide});
  const mounted=crowd(kit,g,id,rider.parts,[ms[0].clone().multiply(seat)]);
  const rig=horseRig(ctx,g,h,ms,g.children.filter(mesh=>!mounted.includes(mesh)),mounted);
  rig.rider=mounted;
  for(const mesh of rig.rider){
    mesh.frustumCulled=false;
  }
  ctx.shared.ranks=rig;
  return g;
}

function horseRig(ctx,g,h,ms,mounted=g.children,riders=[]){
  const {kit,mats,THREE}=ctx;
  const parts=g.children.filter(mesh=>!riders.includes(mesh)).map(mesh=>{
    const offsets=ms.map((m,i)=>{
      const raw=new THREE.Matrix4();
      mesh.getMatrixAt(i,raw);
      // The equerry and canopies move in the state horse's frame.
      return ms.length===1 ?
        m.clone().invert().multiply(raw) : kit.mat();
    });
    mesh.frustumCulled=false;
    return {mesh,offsets,rises:mounted.includes(mesh)};
  });
  const limb=geo=>{
    const mesh=kit.instanced(geo,mats.hide,g.name,ms,ms.length===1?['#efe9de']:COATS);
    mesh.frustumCulled=false;
    g.add(mesh);
    return mesh;
  };
  const legs=h.movingLegs.map(({geo,lower,pivot,knee,foot})=>{
    // A pitched hoof touches on its heel or toe. Cache the sagittal
    // profile once, avoiding per-frame traversal of duplicate vertices.
    const p=lower.attributes.position;
    const profile=new Map();
    for(let i=0;i<p.count;i++){
      const dy=p.getY(i)-foot[1],dz=p.getZ(i)-foot[2];
      profile.set(dy+','+dz,[dy,dz]);
    }
    return {mesh:limb(geo),cannon:limb(lower),pivot,knee,foot,profile:[...profile.values()]};
  });
  return {parts,legs,ms,idle:horseIdle(THREE,h)};
}

export function buildKingsHorse(ctx) {
  const { THREE, kit, mats, L } = ctx;
  const id = 'kings-horse';
  const g = newGroup(THREE, id);
  const { kingHorse: p } = nightLayout(L);
  const h = horse(THREE, kit, { neckFlowers: true, moving:true });
  const m = [M(kit, p.x, L.groundY, p.z, faceY(1, 0))];
  const mounted=crowd(kit, g, id, [
    { geo: h.hide, mat: mats.hide, colors: ['#efe9de'] },
    { geo: h.trappings, mat: mats.velvetCrimson },
    { geo: h.fringe, mat: mats.fringe },
    { geo: h.gold, mat: mats.gold },
    { geo: h.flowers, mat: mats.jewel },
  ], m);
  // "a horse with two state-umbrellas of the king": two umbrellas on poles
  // carried either side of the horse (bearers not shown; form designed).
  // Gilded and covered with crimson velvet, as Paes saw the king's two
  // umbrellas of state at the review (analogy).
  const ub = kit.builder();
  const gb = kit.builder();
  for (const s of [-1, 1]) {
    const x = s * 0.89;
    gb.add(kit.cyl(0.03, 0.035, 2.9, 6), kit.mat(x, 1.45, -0.1));
    ub.add(kit.cone(0.85, 0.4, 16, true), kit.mat(x, 3.08, -0.1));
    gb.add(kit.cyl(0.85, 0.86, 0.18, 16, true), kit.mat(x, 2.82, -0.1));
    gb.add(kit.sphere(0.08, 6, 4), kit.mat(x, 3.33, -0.1));
  }
  crowd(kit, g, id, [{ geo: ub.build(), mat: mats.velvetCrimson }, { geo: gb.build(), mat: mats.gold }], m);
  // "one of the lesser equerries leads it by the bridle".
  const eq = personParts(kit, mats, { garment: 'dhoti', arms: ['forward', 'down'], cap: 'turban' }, mats.cotton, ['#ffffff']);
  crowd(kit, g, id, eq.parts, [M(kit, p.x + 1.45, L.groundY, p.z + 0.45, faceY(1, 0))]);
  ctx.shared.leader=horseRig(ctx,g,h,m,mounted);
  return g;
}

// ------------------------------------------------------- the night procession
// Rounded-rectangle loop round the horse lines; walkers are animated along it.
export function processionPath(L) {
  const cz = L.stairMidZ;
  const x0 = -48.3;
  const x1 = -28.85;
  const z0 = cz - 7;
  const z1 = cz + 7;
  const r = 3.2;
  const segs = [];
  const W = x1 - x0 - 2 * r;
  const H = z1 - z0 - 2 * r;
  // Straights and quarter circles, anticlockwise seen from above.
  segs.push({ type: 'line', len: W, ax: x0 + r, az: z1, dx: 1, dz: 0 });
  segs.push({ type: 'arc', len: (Math.PI / 2) * r, cx: x1 - r, cz: z1 - r, a0: Math.PI / 2, da: -1 });
  segs.push({ type: 'line', len: H, ax: x1, az: z1 - r, dx: 0, dz: -1 });
  segs.push({ type: 'arc', len: (Math.PI / 2) * r, cx: x1 - r, cz: z0 + r, a0: 0, da: -1 });
  segs.push({ type: 'line', len: W, ax: x1 - r, az: z0, dx: -1, dz: 0 });
  segs.push({ type: 'arc', len: (Math.PI / 2) * r, cx: x0 + r, cz: z0 + r, a0: -Math.PI / 2, da: -1 });
  segs.push({ type: 'line', len: H, ax: x0, az: z0 + r, dx: 0, dz: 1 });
  segs.push({ type: 'arc', len: (Math.PI / 2) * r, cx: x0 + r, cz: z1 - r, a0: Math.PI, da: -1 });
  const total = segs.reduce((s, q) => s + q.len, 0);
  function at(d) {
    let t = ((d % total) + total) % total;
    for (const q of segs) {
      if (t <= q.len) {
        if (q.type === 'line') return { x: q.ax + q.dx * t, z: q.az + q.dz * t, dx: q.dx, dz: q.dz };
        const a = q.a0 + (q.da * t) / r;
        // Tangent for decreasing angle (anticlockwise in the x-z view used here).
        return { x: q.cx + Math.cos(a) * r, z: q.cz + Math.sin(a) * r, dx: Math.sin(a), dz: -Math.cos(a) };
      }
      t -= q.len;
    }
    return { x: x0, z: z1, dx: 1, dz: 0 };
  }
  return { total, at };
}

function walkers(ctx, meshes, startIndex, count, slotSpacing) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const k = startIndex + i;
    items.push({ d: -Math.floor(k / 2) * slotSpacing, lat: k % 2 ? 0.35 : -0.35 });
  }
  return { meshes, items };
}

function placeWalkers(kit, path, w, offset) {
  const ms = [];
  for (const it of w.items) {
    const p = path.at(it.d + offset);
    // Lateral offset to the walker's left/right (normal = (dz, -dx)).
    ms.push(kit.mat(p.x + p.dz * it.lat, it.y, p.z - p.dx * it.lat, 0, faceY(p.dx, p.dz), 0));
  }
  return ms;
}

function buildProcessionGroup(ctx, id, groups) {
  const { THREE, kit, L } = ctx;
  const g = newGroup(THREE, id);
  const path = ctx.shared.path || (ctx.shared.path = processionPath(L));
  const total = 120; // 30 doorkeepers, 4 attendants, 6 musicians, 20 porters, 60 maids
  const spacing = path.total / Math.ceil(total / 2);
  for (const grp of groups) {
    const w = walkers(ctx, [], grp.start, grp.count, spacing);
    w.items.forEach((it) => { it.y = L.groundY; });
    const ms = placeWalkers(kit, path, w, 0);
    w.meshes = crowd(kit, g, id, grp.parts, ms);
    const feet=[-1,1].map(side=>{
      const shape=kit.builder();
      bareFoot(kit,shape,side,true);
      const foot=shape.build();
      const mesh=kit.instanced(foot,ctx.mats.skin,id,ms,SKIN);
      g.add(mesh);
      return mesh;
    });
    const calves=[-1,1].map(side=>{
      const geo=kit.builder().add(kit.segment(.085*side,.043,0,.085*side,.455,0,.032,.052,6)).build();
      const mesh=kit.instanced(geo,ctx.mats.skin,id,ms,SKIN);
      g.add(mesh);
      return mesh;
    });
    for(const mesh of [...w.meshes,...feet,...calves])mesh.frustumCulled=false;
    ctx.anim.walkers.push({ ...w, path, feet, calves, start:grp.start });
  }
  return g;
}

export function buildPalaceWomen(ctx) {
  const { kit, mats } = ctx;
  const id = 'palace-women-procession';
  // "twenty-five or thirty female doorkeepers, with canes in their hands and
  // whips on their shoulders" (30 shown).
  const dk = person(kit, { garment: 'skirt', walking:true, lite: true });
  const h = handPos(1, dk.frame, 'down');
  const dkGear = kit.builder();
  dkGear.add(kit.cyl(0.015, 0.015, 1.2, 5), kit.mat(h.x + 0.04, 0.62, h.z + 0.08), '#5a3a20');
  dkGear.add(kit.cyl(0.012, 0.012, 0.8, 5), kit.mat(-0.1, dk.frame.shoulder + 0.05, -0.12, 0, 0, 1.1), '#2a1a10');
  // "some twenty women-porters, with canes in their hands all covered with silver".
  const pt = person(kit, { garment: 'skirt', walking:true, lite: true });
  const ptCane = kit.builder().add(kit.cyl(0.018, 0.018, 1.25, 6), kit.mat(h.x + 0.04, 0.65, h.z + 0.08)).build();
  const attendant=personParts(kit,mats,{garment:'tunic',walking:true,lite:true},mats.cotton,[DYES.saffron,DYES.madder]);
  const musicians=personParts(kit,mats,{garment:'skirt',arms:['forward','forward'],walking:true,lite:true},mats.damask,[DYES.green,DYES.madder]);
  const drum=kit.builder();
  drum.add(kit.cyl(.194,.194,.44,12),kit.mat(0,1.09,.42,0,0,Math.PI/2),'#a04a28');
  for(const side of [-1,1]) drum.add(kit.cyl(.202,.202,.025,12),kit.mat(side*.226,1.09,.42,0,0,Math.PI/2),'#f0cf91');
  return buildProcessionGroup(ctx, id, [
    { start: 0, count: 30, parts: [
      { geo: dk.skin, mat: mats.skin, colors: SKIN },
      { geo: dk.garment, mat: mats.chequer, colors: ['#ffffff'] },
      { geo: dkGear.build(), mat: mats.paint },
    ] },
    { start:30, count:4, parts:attendant.parts },
    { start:34, count:6, parts:[...musicians.parts,{geo:drum.build(),mat:mats.paint}] },
    { start: 40, count: 20, parts: [
      { geo: pt.skin, mat: mats.skin, colors: SKIN },
      { geo: pt.garment, mat: mats.cotton, colors: ['#ffffff', DYES.indigoPale] },
      { geo: ptCane, mat: mats.silver },
    ] },
  ]);
}

export function buildMaidsOfHonour(ctx) {
  const { THREE, kit, mats } = ctx;
  const id = 'maids-of-honour-procession';
  // "in all perhaps sixty women", in "very rich and fine silk cloths", "high
  // caps which they call COLLAES" with "flowers made of large pearls", gold
  // collars, girdles "almost as far down as half the thigh", anklets, each
  // carrying a gold vessel "as large as a small cask" with "a lighted lamp".
  const m = person(kit, { garment: 'skirt', arms: ['forward', 'forward'], cap: 'collae', vessel:true, walking:true, lite: true });
  const f = m.frame;
  const gold = kit.builder();
  band(kit, gold, 0.17, f.shoulder - 0.04, 0.06);
  band(kit, gold, 0.18, f.hip + 0.05, 0.05);
  band(kit, gold, 0.2, f.hip - 0.05, 0.05);
  band(kit, gold, 0.22, f.hip - 0.15, 0.05);
  band(kit, gold, 0.27, 0.05, 0.04);
  const vy = f.shoulder - 0.2;
  const vessel=kit.lathe([[.001,-.15],[.106,-.15],[.123,-.137],[.101,-.116],
    [.139,-.068],[.151,.011],[.14,.065],[.107,.109],[.106,.128],
    [.151,.143],[.15,.157],[.133,.157],[.104,.128],[.001,.122]],14);
  gold.add(vessel,kit.mat(0,vy,.42));
  const pearls = kit.builder();
  pearls.add(new THREE.OctahedronGeometry(0.05), kit.mat(0, f.head + 0.2, 0.1), '#f4efe4');
  pearls.add(new THREE.OctahedronGeometry(0.035), kit.mat(0.05, f.head + 0.14, 0.11), '#f4efe4');
  pearls.add(new THREE.OctahedronGeometry(0.035), kit.mat(-0.05, f.head + 0.14, 0.11), '#f4efe4');
  // Drawn wick with a low bright heart and a thin, swept tip. Retain
  // the same centre for the existing procession rig and lamp proxies.
  const wick=kit.lathe([[.002,-.122],[.029,-.099],[.044,-.062],[.036,-.028],
    [.024,.013],[.011,.064],[.001,.122]],8);
  const p=wick.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=(p.getY(i)+.122)/.244;
    p.setX(i,p.getX(i)+.051*t*t-.015*Math.sin(t*Math.PI*2));
  }
  const flame=kit.builder().add(wick,kit.mat(0,vy+.25,.42),undefined,'raw').build();
  const g = buildProcessionGroup(ctx, id, [
    { start: 60, count: 60, parts: [
      { geo: m.skin, mat: mats.skin, colors: SKIN },
      { geo: m.garment, mat: mats.silk, colors: [DYES.madderRose, DYES.saffron, DYES.indigoPale, DYES.green, '#ffffff'] },
      { geo: m.cap, mat: mats.silkPearl },
      { geo: gold.build(), mat: mats.gold },
      { geo: pearls.build(), mat: mats.jewel },
      { geo: flame, mat: mats.flame },
    ] },
  ]);
  ctx.shared.lampGroup=g;
  ctx.shared.lampCount=60;
  ctx.shared.wick=new THREE.Vector3(0,vy+.25,.42);
  return g;
}
